"""Relative woody cover at the scale of a Sentinel-2 pixel.

Separate open herbaceous ground from trees using 2026 red and NIR values
and snow reflectance. Do not equate this with individual tree detections,
a census, an observed tree height, or a calibrated absolute probability.
"""
import gzip
import json
import numpy as np
from shapely import geometry as S
import rasterio as rio
import rasterio.features
from scipy import ndimage as ndi
from geo import W,N

shape=(3072,2688)
scale=32/3
grid=rio.Affine(scale,0,W,0,scale,N)

def observations(day,raster):
    s=raster('2026'+day,'SCL')
    b=raster('2026'+day,'B04').astype(np.float32)
    n=raster('2026'+day,'B08').astype(np.float32)
    good=~np.isin(s,[0,1,3,8,9,10])&((b+n)>0)
    return b,n,good,s
def shadows(c):
    k=3
    scale=32/(3*k)
    grid=rio.Affine(scale,0,W,0,scale,N)
    shape=(3072*k,2688*k)
    urban=sorted(((S.Polygon(np.asarray(r[5][0]).reshape(-1,2)/10),min(77,max(1,round(r[2])))) for r in c['buildings'] if len(r[5][0])>=6 and not r[13]),key=lambda row:row[1])
    h=rio.features.rasterize(urban,out_shape=shape,transform=grid,dtype='uint8')
    y,x=np.nonzero(h)
    height=h[y,x]
    summarise=lambda a: a.reshape(3072,k,2688,k).mean(axis=(1,3),dtype=np.float32)
    roof=summarise(h>0)
    # Model the low winter sun on 8 December from Sentinel-2 metadata.
    # January imagery is used only at cells flagged as obscured.
    azimuth=np.deg2rad(170.5)
    elevation=np.deg2rad(16.73)
    steps=np.ceil(height/(scale*np.tan(elevation))).astype(np.int32)
    for i in range(1,int(steps.max())+1):
        inside=(steps>=i)
        if i%6==0:
            x=x[inside];y=y[inside];steps=steps[inside];inside=slice(None)
        cols=np.clip(x[inside]-round(i*np.sin(azimuth)),0,shape[1]-1)
        rows=np.clip(y[inside]+round(i*np.cos(azimuth)),0,shape[0]-1)
        h[rows,cols]=1
    covered=summarise(h>0)
    return roof,covered

def sat(t):
    return np.clip(t,0,1)

def candidate(roof,shadow,load):
    # Red, near infrared and classification at the dates of maximum foliage,
    # late summer, early autumn and the first visible snow pack.
    jul=load('0724');aug=load('0830');sep=load('0919')
    dec=load('1208');jan=load('0105')
    def index(a):
        return (a[1]-a[0])/np.maximum(1,a[1]+a[0])
    j,a,s=map(index,(jul,aug,sep))
    # Avoid floodwater on the later images replacing the July signal from a
    # genuine meadow or woodland. Disregard pixels with cloud or shadow flags.
    def summer(v,m):
        return np.where((m[2]&(m[3]!=6))|(~jul[2])|(j<.24),v,j)
    s=summer(s+.048,sep)
    a=summer(a+.01,aug)
    j=np.where(jul[2],j,.5*(a+s))
    green=sat((.38*j+.461*a+.159*s-.184)/.702)
    # The outlines of buildings and the shadows they cast account for part of
    # the low red reflectance above otherwise bright snow.
    use=~dec[2]&jan[2]
    red=np.where(use,jan[0]*.91,dec[0])
    nir=np.where(use,jan[1]*.924,dec[1])
    snow=sat((nir-red)/np.maximum(1,nir+red))
    dark=sat((6940-red)/4910)
    shade=ndi.gaussian_filter(np.maximum(0,shadow-roof),.485)
    occluded=sat(1.63*shade+.371*roof)
    height=sat((dark-.573*shade-.11*roof)/np.maximum(.413,1.-.431*shade))
    win=sat((snow-.032)/.115)
    # Deciduous vegetation is bright relative to conifers but its branch
    # network leaves an observable signal over snow.
    woody=sat(.804*height+.35*win-.137)
    woody=sat(.68*woody+.32*ndi.gaussian_filter(woody,.651))
    uniform=sat((np.maximum(j,a)-.43)/.498)
    city=sat((green-.224)/.698)
    prior=uniform*(.278+.363*sat((4250-aug[1])/1617)+.359*sat((410-aug[0])/214))
    coverage=.942-.81*occluded
    score=city**.71*(.085+.915*woody)
    out=np.where(jan[2]|dec[2],score*coverage+prior*(1-coverage),prior)
    # In a mixed pixel the canopy can cover just a narrow strip between
    # flat surfaces. Soften the suppression at the urban fringe only where
    # vegetation AND winter contrast agree. Keep the two signals separate.
    fraction=1.-sat((green-.721)/.24)
    blend=.223*fraction*sat(woody*1.7)
    out+=blend*(green-out)
    return green,sat(out)

def mapped_wood(data,green,woody):
    # A mapped stand is extra evidence for low or mixed growth. Do not
    # populate an area with no vegetation signal just because of a polygon.
    polygons=[]
    for typ,coords,name,idx,*extra in data['polys']:
        tags=(extra[0] if extra else None) or {}
        if typ!='forest' or tags.get('natural') in ('scrub','shrubbery'):continue
        rings=[np.asarray(r).reshape(-1,2)/10 for r in coords if len(r)>5]
        if rings:polygons.append(S.Polygon(rings[0],rings[1:]))
    stand=rio.features.rasterize(polygons,out_shape=shape,transform=grid,default_value=1,dtype='uint8')
    return np.maximum(woody,stand*.873*green**.862)

def build_cover(load):
    with gzip.open('public/data/city.bin') as f:data=json.load(f)
    roofs,covered=shadows(data)
    green,woody=candidate(roofs,covered,load)
    eco=mapped_wood(data,green,woody)
    lower=np.rint(15*green).astype(np.uint8)
    higher=np.rint(12*eco).astype(np.uint8)
    np.save('raw/vegetation.npy',lower+16*higher)
    print('NDVI grid',green.shape,'vitality',np.bincount(lower.ravel()),'canopy',np.bincount(higher.ravel()))
