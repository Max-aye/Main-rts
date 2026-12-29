"""Reproduce the vegetation sanity check, without using the OSM stand prior.

Agreement with land-cover tags is a proxy. Mapped lawns may contain trees.
SCL=4 excludes flooded grassland, roofs, bare soil and water. A one pixel
erosion avoids a tree/building boundary being counted as a pure class.
"""
import gzip
import json
import numpy as np
from shapely import geometry as S
from scipy import ndimage as ndi
import rasterio.features
from canopy import candidate,observations,shadows,shape,grid,sat
from surface import raster

def landuse(data):
    areas=[]
    for typ,coords,name,idx,*extra in data['polys']:
        tags=(extra[0] if extra else None) or {}
        nat,use=tags.get('natural'),tags.get('landuse')
        cat=0
        if typ=='forest' and nat not in ('scrub','shrubbery'):cat=1
        if typ=='grass' and (nat=='grassland' or use in ('meadow','farmland')):cat=2
        if typ=='grass' and use=='grass' or typ=='pitch':cat=3
        rings=[np.asarray(r).reshape(-1,2)/10 for r in coords if len(r)>5]
        if rings:areas.append((S.Polygon(rings[0],rings[1:]),cat))
    areas.sort(key=lambda t:-t[0].area)
    buildings=[(S.Polygon(np.asarray(r[5][0]).reshape(-1,2)/10),0) for r in data['buildings']
        if len(r[5][0])>=6 and not r[13]]
    raw=rasterio.features.rasterize(areas+buildings,out_shape=shape,transform=grid,dtype='uint8')
    return np.where(ndi.maximum_filter(raw,3)==ndi.minimum_filter(raw,3),raw,0)

def main():
    with gzip.open('public/data/city.bin') as f:data=json.load(f)
    zones=landuse(data)
    roof,covered=shadows(data)
    august=observations('0830',raster)
    # Earlier single-season approximation at the same optical resolution.
    red,infrared,good,scl=august
    summer=raster('20260830','TCI').astype(np.float32)
    ndvi=(infrared-red)/np.maximum(1,infrared+red)
    shade=sat((89-summer[:,:,1])*.020)
    tall=sat((4420-infrared)/1570)
    baseline=sat((ndvi-.359)/.508)**.78*(.3+.38*shade+.32*tall)
    _,new=candidate(roof,covered,lambda d:august if d=='0830' else observations(d,raster))
    valid=good&(scl==4)
    for name,r in [('mixed woodland and forest',1),('grassland, meadow, farmland',2),('lawns and pitches',3)]:
        sel=(zones==r)&valid
        # The client treats codes 9 and above as a dense stand if there is
        # no local classification. Test the same quantized score here.
        old=np.rint(baseline[sel]*12)>=9
        now=np.rint(new[sel]*12)>=9
        print(name,sel.sum(),'vegetated pixels; fraction classified as dense woodland',
            round(old.mean(),3),'->',round(now.mean(),3))
if __name__=='__main__':main()
