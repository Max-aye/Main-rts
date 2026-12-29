"""Periodic glass roughness and runoff at two physical scales.

A packed scalar field, not a photograph. Red stores a film of fine dust
disturbed by wiping, green is a droplet height map with long trails, blue
is the dry residue. The shader differentiates the height only in rainy light.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image

def window_film(seed=194):
    n=1024
    rng=np.random.default_rng(seed)
    y,x=np.mgrid[0:n,0:n].astype(np.float32)
    def f(sx,sy):
        z=gaussian_filter(rng.normal(size=x.shape).astype(np.float32),(sy,sx),mode='wrap')
        return (z-z.mean())/z.std()
    dusty=.35*f(27,11)+.24*f(8,9)+.33*f(82,42)+.45*f(1.2,1.4)+.32*f(3,3)
    # Large arcs left by a cloth, plus vertical streaks on shaded panes.
    for i in range(12):
        dx=(x+rng.uniform(0,n))%n-n*.5
        dy=(y+rng.uniform(0,n))%n-n*.5
        radius=rng.uniform(80,309)
        r=np.sqrt(dx**2+dy**2)
        profile=np.exp(-((r-radius)/rng.uniform(23,51))**2)
        dusty+=profile*(.18*np.sin(r*.78+.11*np.sin(r*.36))-.36+.1*np.sin(r*.13))
    runoff=f(3,71)*.4+f(.7,21)*.26+f(33,28)*.38
    runoff=map_coordinates(runoff,[y,x+2.17*f(36,54)],order=1,mode='grid-wrap')
    film=np.zeros_like(dusty)
    residue=np.zeros_like(dusty)
    for i in range(3400):
        ox,oy=rng.integers(0,n,2)
        r=rng.uniform(1,2.4) if i<2260 else rng.uniform(2.2,5.4)
        scale=1.+rng.random()*.37
        tail=(i>3312)
        py,px=np.mgrid[-9:(rng.integers(45,241) if tail else 10),-9:10]
        yy,xx=(oy+py)%n,(ox+px)%n
        t=np.sqrt((px/r)**2+(py/(r*scale))**2)
        peak=np.maximum(1.-t*t,0.)**.77
        if tail:
            streak=(np.maximum(0.,1.-(px-np.sin(py*.046)*1.6)**2/(r*.78)**2)*np.clip(1.-py/py.max(),0,1))**.35
            peak=np.maximum(peak,streak*.36*(py>0))
        film[yy,xx]=np.maximum(film[yy,xx],peak)
        residue[yy,xx]+=np.exp(-((t-.97)*4.3)**2)*rng.uniform(.26,.65)
    a=np.stack([.5+.213*dusty,.025+film,.443+.212*runoff+residue*.815],axis=2)
    a=a.reshape(n//2,2,n//2,2,3).mean(axis=(1,3))
    return np.clip(a*255+.5,0,255).astype(np.uint8)

if __name__=='__main__':
    target=Path('public/art/tiles/66.webp')
    Image.fromarray(window_film()).save(target,quality=95,method=6)
