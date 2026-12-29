"""Generate summer land and vegetation information from Sentinel-2 L2A COGs.
Keep temporary rasters and calibration checks outside the release.
"""
import concurrent.futures
import io
import math
from pathlib import Path
import numpy as np
import rasterio as rio
from rasterio.warp import reproject, Resampling
import tifffile
import requests
from geo import W,N,E,SOUTH,to_geo
from scipy import ndimage as ndi

box=(*to_geo(W,SOUTH),*to_geo(E,N))
target=rio.transform.from_bounds(*box,2688,3072)
left,bottom,right,top=rio.warp.transform_bounds('EPSG:4326','EPSG:32653',*box)

def grab(url,first,last):
    r=requests.get(url,headers={'Range':f'bytes={first}-{last}'},timeout=120)
    r.raise_for_status()
    if r.status_code!=206 or len(r.content)!=last-first+1:raise IOError('COG range missing')
    return r.content

def source(day,region,band):
    sat,index={
        '20260105':('B',0),'20260724':('B',0),'20260830':('A',1),
        '20260919':('A',1),'20261009':('A',1),'20261208':('A',1)
    }[day]
    scene=f'S2{sat}_53U{region}_{day}_{index}_L2A'
    url=f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/53/U/{region}/{day[:4]}/{int(day[4:6])}/{scene}/{band}.tif'
    return scene,url

def crop(day,region,band):
    scene,url=source(day,region,band)
    name=Path('raw')/(scene+'-'+band+'.tif')
    if name.is_file():return name
    header=grab(url,0,65535)
    with tifffile.TiffFile(io.BytesIO(header)) as dataset:
        p=dataset.pages[0]
        size=p.tilewidth
        stride=math.ceil(p.imagewidth/size)
        resolution=p.tags['ModelPixelScaleTag'].value[0]
        x0,y0=p.tags['ModelTiepointTag'].value[3:5]
        c0=max(0,int((left-x0)/resolution//size));c1=min(stride,math.ceil((right-x0)/resolution/size))
        r0=max(0,int((y0-top)/resolution//size));r1=min(math.ceil(p.imagelength/size),math.ceil((y0-bottom)/resolution/size))
        arr=np.zeros(((r1-r0)*size,(c1-c0)*size,p.samplesperpixel),p.dtype)
        def row(j):
            first=j*stride+c0;last=j*stride+c1-1
            start=p.dataoffsets[first];end=p.dataoffsets[last]+p.databytecounts[last]
            block=grab(url,start,end-1)
            for i in range(c0,c1):
                k=j*stride+i
                a=p.dataoffsets[k]-start
                values=p.decode(block[a:a+p.databytecounts[k]],k)[0]
                arr[(j-r0)*size:(j-r0+1)*size,(i-c0)*size:(i-c0+1)*size]=values[0]
        with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(row,range(r0,r1)))
        transform=rio.Affine(resolution,0,x0+c0*size*resolution,0,-resolution,y0-r0*size*resolution)
        with rio.open(name,'w',driver='GTiff',width=arr.shape[1],height=arr.shape[0],count=p.samplesperpixel,dtype=arr.dtype,crs='EPSG:32653',transform=transform,nodata=0) as f:
            f.write(np.moveaxis(arr,2,0))
    print(name.name,arr.shape, np.percentile(arr,[5,50,95]),flush=True)
    return name

def raster(day,band,regions=('PR','PS'),height=3072,width=2688):
    count=3 if band=='TCI' else 1
    dst=np.zeros((count,height,width),np.uint8 if band in ['SCL','TCI'] else np.uint16)
    for region in regions:
        with rio.open(crop(day,region,band)) as f:
            reproject(source=rio.band(f,list(range(1,count+1))),destination=dst,
                      dst_transform=target*rio.Affine.scale(2688/width,3072/height),
                      dst_crs='EPSG:4326',src_nodata=0,init_dest_nodata=False,num_threads=2,
                      resampling=Resampling.nearest if band=='SCL' else Resampling.bilinear)
    return np.moveaxis(dst,0,-1) if count==3 else dst[0]

def main():
    from canopy import observations,build_cover
    august=observations('0830',raster)
    midsummer=observations('0724',raster)
    label=august[3];other=midsummer[3]
    clouds=~august[2]|(label==11)
    bad=~midsummer[2]|(other==11)
    summer=raster('20260830','TCI').astype(np.float32)
    july=raster('20260724','TCI').astype(np.float32)
    # Blend only near flagged clouds and their margins. Avoid July water-level
    # changes along the exposed shoals and midsummer floods of the Amur.
    margins=ndi.maximum_filter(clouds,size=13)
    weight=ndi.gaussian_filter(margins.astype(np.float32),sigma=2.1)
    weight*=~ndi.maximum_filter(bad,size=5)
    weight[(label==6)|((other==6)&~clouds)]=0
    print('Aug cloudy and margin %, July replacement %',round(100*clouds.mean(),3),round(100*weight.mean(),3))
    summer+=(july*np.float32([.944,.929,.938])-summer)*weight[:,:,None]
    # Scale the display composite separately from the quantitative bands.
    display=np.clip(np.power(summer/255,.919)*263,0,255).astype(np.uint8)
    with rio.open('public/art/land.webp','w',driver='WEBP',dtype='uint8',width=2688,height=3072,count=3,quality=81) as f:
        f.write(np.moveaxis(display,-1,0))
    build_cover(lambda day: august if day=='0830' else midsummer if day=='0724' else observations(day,raster))

if __name__=='__main__':main()
