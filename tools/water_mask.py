"""Summarise exposed sediment and inundation from four 2026 Sentinel-2 scenes."""
import numpy as np
from scipy import ndimage as ndi

def bank_cover(decode,shape):
    # Dry and high-water views. Ignore clouds, shadows, snow and invalid
    # observations. NDVI alone cannot distinguish silt-laden water from sand.
    dates=('20260724','20260830','20260919','20261009')
    valid=np.zeros(shape,np.float32)
    wet=np.zeros_like(valid)
    exposed=np.zeros_like(valid)
    land=np.zeros_like(valid)
    for day in dates:
        sample=lambda name:decode(day,name,height=shape[0]-1,width=shape[1]-1)
        classes=sample('SCL')
        red=sample('B04').astype('f')
        ir=sample('B08').astype('f')
        ndvi=(ir-red)/np.maximum(red+ir,1)
        usable=(red+ir>0)&np.isin(classes,[4,5,6])
        water=usable&(((classes==6)&(ndvi<.24))|((ir<595)&(ndvi<-.09)))
        autumn=day=='20261009'
        bare=np.clip(((.328 if autumn else .7)-ndvi)/(.178 if autumn else .38),0,1)
        reflect=np.clip((red-422)/1164,0,1)
        dry=usable&~water
        weight=.472 if autumn else 1.
        for dest,source in ((valid,usable),(wet,water),(exposed,bare*reflect*dry*weight),(land,dry*weight)):
            dest[:-1,:-1]+=source
    freq=wet/np.maximum(valid,1)
    sand=exposed/np.maximum(land,.1)
    # Sample centre to DEM vertex shift, then favour sediment evidence
    # from the visible drawdown zone when an adjacent sample was submerged.
    freq=ndi.uniform_filter(freq,2)
    sand=ndi.uniform_filter(sand,2)
    return freq,sand

def encode_banks(decode,water):
    freq,sand=bank_cover(decode,water.shape)
    submerged=water>0
    d=ndi.distance_transform_edt(~submerged)
    depth=ndi.distance_transform_edt(submerged)
    strip=(d<5)&(depth<2.1)
    # Limit storage to a narrow strip at the mapped edge. 4 bits per field.
    code=(np.rint(freq*15).astype('uint8')<<4)|np.rint(sand*15).astype('uint8')
    code[~strip]=0
    print('Shore field',np.count_nonzero(code),'in',strip.sum(),'shore samples')
    return code
