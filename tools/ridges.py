"""Outer terrain reference for the skyline only. Does not extend walkable bounds."""
import io
import concurrent.futures
import math
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
import tifffile
import rasterio as rio
from rasterio.warp import reproject,Resampling
from geo import to_geo,compress
from terrain import sample
from surface import grab,source

root=Path('raw/macro')
W=40960
delta=80
n=2*W//delta+1
bounds=(*to_geo(-W-delta/2,W+delta/2),*to_geo(W+delta/2,-W-delta/2))
target=rio.transform.from_bounds(*bounds,n,n)

def load(job):
    day,region,band=job
    name,url=source(day,region,band)
    dst=root/(name+'-'+band+'.npy')
    if dst.exists():
        return np.load(dst)
    header=root/(name+'-'+band+'.head')
    if not header.exists():
        header.write_bytes(grab(url,0,65535))
    # Read only one 80-m COG overview, including its entire valid footprint.
    with tifffile.TiffFile(io.BytesIO(header.read_bytes())) as tif:
        p=tif.pages[2 if band=='SCL' else 3]
        tile=p.tilewidth
        sx,sy=p.imagewidth,p.imagelength
        ox,oy=tif.pages[0].geotiff_tags['ModelTiepoint'][3:5]
        start=min(p.dataoffsets)
        end=max(a+b for a,b in zip(p.dataoffsets,p.databytecounts))
        body=grab(url,start,end-1)
        cols=math.ceil(sx/tile)
        out=np.zeros((math.ceil(sy/tile)*tile,cols*tile,p.samplesperpixel),p.dtype)
        for k,(off,length) in enumerate(zip(p.dataoffsets,p.databytecounts)):
            j,i=divmod(k,cols)
            buf=p.decode(body[off-start:off-start+length],k)[0]
            out[j*tile:(j+1)*tile,i*tile:(i+1)*tile]=buf[0]
    tile=out[:sy,:sx].transpose(2,0,1)
    src=rio.transform.from_bounds(ox,oy-109800,ox+109800,oy,sx,sy)
    dest=np.zeros((tile.shape[0],n,n),np.uint8)
    reproject(tile,dest,src_transform=src,src_crs='EPSG:32653',src_nodata=0,
              dst_transform=target,dst_crs='EPSG:4326',
              resampling=Resampling.nearest if band=='SCL' else Resampling.bilinear)
    np.save(dst,dest)
    return dest

def summer():
    days=['20260830','20260724']
    jobs=[(d,r,b) for d in days for r in ['PR','PS'] for b in ['TCI','SCL']]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        source=dict(zip(jobs,pool.map(load,jobs)))
    layers=[]
    for day in days:
        def combine(b):
            a,c=(source[day,r,b] for r in ['PR','PS'])
            return np.where(c[0]>0,c,a)
        rgb=combine('TCI').astype(np.float32).transpose(1,2,0)
        scl=combine('SCL')[0]
        ok=np.isin(scl,[4,5,6])&(rgb.min(axis=2)>0)
        print(day,round(100*ok.mean(),3),'% valid',np.unique(scl,return_counts=True))
        layers.append((rgb,scl,ok))
    (aug,tag,good),(jul,other,ok)=layers
    swap=~good&ok
    mask=good|ok
    rgb=np.where(swap[:,:,None],jul*np.float32([.944,.929,.938]),aug)
    tag=np.where(swap,other,tag)
    # Precise ground colours are not recoverable in the remaining cloudy cells.
    v,u=ndi.distance_transform_edt(~mask,return_distances=False,return_indices=True)
    rgb=rgb[v,u]
    tag=tag[v,u]
    print('July replacement',round(100*swap.mean(),3),'nearest valid',round(100*(~mask).mean(),3))
    return rgb,tag

def elevations():
    # Keep narrow ridges present even when they fall between two output posts.
    x=np.arange(-W,W+1,32,dtype=np.float32)
    lon,lat=to_geo(x[None,:].astype(np.float64),x[:,None].astype(np.float64))
    y=np.where(lon>=137,sample('dem',lon,lat),sample('demwest',lon,lat)).astype(np.float32)
    y=ndi.gaussian_filter(y,1.56)
    return y[::4,::4]-11.5

def write(elev,rgb,tag):
    # Height samples are spaced by 128 m in this outer band. The central
    # city uses the separate 16 m field, which has buildings filtered out.
    grid=np.arange(len(elev))*128/80
    coord=np.meshgrid(grid,grid,indexing='ij')
    t=ndi.map_coordinates(tag,coord,order=0)
    r,g=(ndi.map_coordinates(ndi.gaussian_filter(rgb[:,:,i],.63),coord,order=1) for i in [0,1])
    c=np.clip((g-29)//5,0,12).astype('uint8')
    c[t==6]=13
    c[t==5]=14
    c[(t==5)&(r>117)]=15
    q=np.round(elev).astype('<i2')
    d=np.diff(q,axis=1,prepend=np.zeros((len(q),1),dtype=q.dtype))
    print('Outer elevations',q.shape,q.min(),q.max())
    compress('ridges',d.tobytes()+c.tobytes())

if __name__=='__main__':
    root.mkdir(exist_ok=True,parents=True)
    rgb,tag=summer()
    write(elevations(),rgb,tag)
