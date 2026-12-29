"""CC0 small river stones and damp sand, plus a periodic ripple spectrum."""
from pathlib import Path
import numpy as np
from PIL import Image
import detail

def waves():
    n=512
    period=13.6
    rng=np.random.default_rng(10838)
    freq=np.fft.fftfreq(n,period/n)*2*np.pi
    x,y=freq[None,:],freq[:,None]
    k2=np.maximum(x*x+y*y,1e-4)
    k=np.sqrt(k2)
    # Phillips-type spectrum: wind-driven waves with short-fetch damping.
    # A weaker, oblique group breaks up very straight wavefronts.
    shape=(.624*x+.781*y)**2/k2+.158*(.984*x-.175*y)**2/k2
    spectrum=shape**2*np.exp(-1/(.292**2*k2)-k2*.023**2)/(k2*k2)
    spectrum[0,0]=0
    z=np.fft.fft2(rng.standard_normal((n,n)))*np.sqrt(spectrum)
    fields=[]
    for op in [1j*x,1j*y,1.,k]:
        a=np.fft.ifft2(z*op).real
        fields.append(np.clip(a/np.std(a),-3.1,3.1))
    pixels=np.moveaxis(np.asarray(fields),0,-1)
    pixels[:,:,:3]=128+pixels[:,:,:3]*36.2
    pixels[:,:,3]=190+pixels[:,:,3]*17.7
    img=Image.fromarray(np.rint(pixels).astype('uint8'),'RGBA')
    img.save('public/art/tiles/79.webp',quality=92,method=6)

if __name__=='__main__':
    refs=Path('public/licences/polyhaven.txt')
    lines=refs.read_text().splitlines()
    for slot,name in [(76,'river_small_rocks'),(78,'damp_beach_sand_02')]:
        detail.additional.append(name)
        detail.bundle((slot,len(detail.tiles)+len(detail.additional)-1))
        link='https://polyhaven.com/a/'+name
        if link not in lines:lines.append(link)
    refs.write_text('\n'.join(lines)+'\n')
    waves()
