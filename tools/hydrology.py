"""Hydrologic conditioning of the walkable 16 m grid.

The satellite classification measures inundation, not water height. Estimate
the still-water surface from the inner DEM pixels and preserve a longitudinal
profile on the Silinka. This is a relative datum for rendering only.
"""
import json
import numpy as np
import rasterio as rio
from rasterio.features import rasterize
import shapely as S
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from scipy.optimize import isotonic_regression
from geo import W,N

STEP=16
grid=rio.Affine(STEP,0,W-STEP/2,0,STEP,N-STEP/2)

def bodies(data):
    classes={}
    with open('raw/local.ndjson',encoding='utf-8') as stream:
        for line in stream:
            if '"water"' not in line:continue
            ty,i,t,*_=json.loads(line)
            classes[-i if ty=='a' else i]=t.get('water','')
    for k,rings,name,i,*_ in data['polys']:
        if k!='water' or len(rings[0])<6:continue
        parts=[np.asarray(r).reshape(-1,2)/10 for r in rings if len(r)>=6]
        g=S.Polygon(parts[0],parts[1:])
        if g.area>=250:yield i,name,classes.get(i,''),g

def silinka(data,dem):
    # The OSM way direction runs downstream. Join the measured stretches
    # backwards from the mouth, bridging only short gaps between endpoints.
    parts=[np.asarray(p).reshape(-1,2)/10 for k,w,p,name,*_ in data['lines'] if k==8 and name=='Силинка']
    channel=parts.pop(int(np.argmax([S.LineString(p).length for p in parts])))
    while parts:
        d=[np.linalg.norm(p[-1]-channel[0]) for p in parts]
        if min(d)>640:break
        channel=np.vstack((parts.pop(int(np.argmin(d))),channel))
    line=S.LineString(channel)
    s=np.linspace(0,line.length,1+int(line.length/10))
    pts=S.get_coordinates(S.line_interpolate_point(line,s))
    heights=ndi.map_coordinates(dem,[(pts[:,1]-N)/16,(pts[:,0]-W)/16],order=1,mode='nearest')
    # Remove tree canopies & bridge crowns from the profile. A mild
    # one-sided constraint lets a reach be level but never flow uphill.
    low=ndi.percentile_filter(heights,30,size=27,mode='nearest')
    grade=ndi.gaussian_filter1d(low,10,mode='nearest')
    grade=np.maximum(0,grade-.29)
    grade*=np.clip((s[-1]-s)/280,0,1)
    grade=isotonic_regression(grade,increasing=False).x
    assert np.max(np.diff(grade))<1e-5
    print('Silinka channel',round(line.length),len(pts),np.round(grade[::max(1,len(pts)//7)],2))
    return pts,grade

def settle(data,dem,town,buildings):
    waters=list(bodies(data))
    index=rasterize([(g,j+1) for j,(*_,g) in enumerate(waters)],out_shape=dem.shape,transform=grid,fill=0,dtype='uint16')
    core=ndi.distance_transform_edt(index>0)
    boxes=ndi.find_objects(index)
    steps=np.full(len(waters)+1,np.nan,dtype='f')
    total=0.
    for j,(i,name,kind,g) in enumerate(waters,1):
        if name=='Амур':
            steps[j]=0
            continue
        if kind in ('river','stream','drain','canal','lock') or g.area<1250:continue
        # Narrow, unclassified oxbows can be side channels. Avoid changing
        # them unless explicitly classified as a lake, pond or reservoir.
        if not kind and (2*g.area/g.length<25 or g.area<12500):continue
        box=boxes[j-1] if j<=len(boxes) else None
        if box is None:continue
        mask=index[box]==j
        if np.count_nonzero(mask)<5:continue
        dist=core[box][mask];elev=dem[box][mask]
        samples=elev[dist>=min(4,np.max(dist)*.59)]
        if np.percentile(samples,92)-np.percentile(samples,8)>6.5:continue
        if g.area<10000 and np.ptp(elev)>3.6:continue
        steps[j]=np.round(np.percentile(samples,38),1)
        total+=g.area
    z=steps[index]
    print('Level basins',np.isfinite(steps).sum()-2,round(total/1e6,2),'sq. km')
    channel,gradient=silinka(data,dem)
    axis=rasterize([(S.LineString(np.asarray(p).reshape(-1,2)/10),1)
                    for k,w,p,name,*_ in data['lines'] if k==8 and name=='Силинка'],
                   out_shape=dem.shape,transform=grid,all_touched=True,dtype='uint8')
    # Fit the wetted channel, including side bends within the waterway
    # polygon. Keep the Amur datum unchanged where the streams meet.
    reach=[j for j,(i,name,kind,g) in enumerate(waters,1) if i==-5796287]
    row,col=np.nonzero(((axis>0)|np.isin(index,reach))&~np.isfinite(z))
    dist,nearest=cKDTree(channel).query(np.column_stack((W+col*16,N+row*16)))
    use=(dist<152)&((np.abs(gradient[nearest]-dem[row,col])<7.8)|(index[row,col]>0))
    z[row[use],col[use]]=gradient[nearest[use]]
    known=np.isfinite(z)
    distance,indices=ndi.distance_transform_edt(~known,return_indices=True)
    reference=z[indices[0],indices[1]]
    # Ease transitions where the falloffs from two basins meet. Avoid
    # spreading a flat surface through a housing block near a small pond.
    smooth=ndi.gaussian_filter(reference,1.3)
    mix=np.clip((distance-1)*.52,0,1)
    target=reference+mix*(smooth-reference)
    # Resolve broad waterways and avoid cutting steep slopes with a
    # large, flat shelf. Keep the footprints and road beds at their
    # pre-existing heights. A bridge does not define the level of a river.
    ways=[(S.LineString(np.asarray(p).reshape(-1,2)/10).buffer(w*.5),1)
          for k,w,p,name,lanes,oneway,flags,*_ in data['lines']
          if 2<=k<=7 and not flags&1 and len(p)>=4]
    occupied=rasterize(ways,out_shape=dem.shape,transform=grid,dtype='uint8',all_touched=True)
    protected=ndi.distance_transform_edt((buildings==0)&(occupied==0))
    keep=np.clip((protected-.67)/2.75,0,1)
    keep=keep*keep*(3.-2.*keep)
    factor=np.clip((distance-1.28)/(3.92-2.31*town),0,1)
    factor=factor*factor*(3.-2.*factor)
    influence=keep*(1.-factor)
    decline=np.abs(dem-target)
    influence*=np.minimum(1,6.6/np.maximum(.05,decline))
    # Do not lift dry valleys to the level of a nearby elevated reservoir.
    up=np.clip((target-dem-.3)/3,0,1)
    influence*=1-up*np.clip(distance-1,0,1)
    influence[known]=1.
    # Preserve the pavement where the hydrological mask is coarser than
    # an engineered border. The current building and road masks win there.
    influence[(buildings>0)|(occupied>0)]=0
    conditioned=dem+(target-dem)*influence
    return np.maximum(conditioned,0)
