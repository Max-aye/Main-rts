"""Periodic granite setts. Pack height-derived slopes and albedo in one array slice."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur

def generate(fan):
    scale=2
    n=512*scale
    rng=np.random.default_rng(815134 if fan else 12572)
    def noise(s):
        a=blur(rng.normal(size=(n,n)).astype('f'),s*scale,mode='wrap')
        return a/(a.std()+1.e-6)
    def random(z):
        return rng.random((z,z)).astype('f')
    def edge(v):
        q=np.clip(v,0,1)
        return q*q*(3-2*q)
    y,x=(np.indices((n,n),dtype='f')+.5)/n
    x+=.00063*noise(1.4)+.00147*noise(14)+.00031*noise(.51)
    y+=.00061*noise(1.3)+.00141*noise(13)+.00032*noise(.43)
    if fan:
        # Sweep the joints through repeated segmental arches.
        u=(x*2+.5)%1-.5
        arch=12*(np.sqrt(.556-u**2)-.563)
        bend=2.91*u**3-.733*u
        rows=y*22+arch
        j=np.floor(rows).astype(int)
        col=x*22+bend+.5*(j%2)
        nx,ny=22,22
    else:
        nx,ny=16,22
        rows=y*ny+.028*noise(25)
        j=np.floor(rows).astype(int)
        col=x*nx+.5*(j%2)+rng.uniform(-.135,.135,ny)[j%ny]
    z=np.floor(col).astype(int)
    wc=(col-z-.50)
    # Opposite sides share the same displacement, avoiding overlapping blocks.
    def key():
        return random(32)[j%ny,z%nx]-.5
    rim=random(32)-.5
    wc-=.177*((.5-wc)*rim[j%ny,z%nx]+(.5+wc)*rim[j%ny,(z+1)%nx])
    v=rows-j-.5
    v+=.043*key()*wc+.02*key()
    a=np.abs(wc)
    b=np.abs(v)
    # Irregular joints, chips near corners, then the domed, worn centre.
    distance=.50-np.maximum(a,b)-.207*np.maximum(.0,np.minimum(a,b)-.248)
    texture=noise(.55)
    granite=noise(1.48)
    matte=noise(4)
    d=distance+.018*granite+.014*texture-.018-.033*key()
    d-=.093*np.maximum(.0,granite-1.11)*edge(.99-distance*4)
    stone=edge((d+.025)*17)
    domed=edge((d+.017)*6.66)
    height=.27+.14*stone+.32*domed+.11*key()*domed+(.13*key()*wc+.14*key()*v)*stone
    height+=.011*granite+.014*texture+.026*matte-.26*np.maximum(.0,b*b+.88*a*a-.1)*stone
    height=blur(height,.642*scale,mode='wrap')
    shade=.499+.235*key()+.032*granite+.037*texture+.025*matte+.035*noise(13)
    shade+=.054*np.maximum(.0,texture-1.63)-.09*np.maximum(.0,granite-1.72)
    colour=shade*(.31+.25*stone+.44*domed)+.074*(1.-stone)
    def grad(axis):
        return .5+(.817*scale)*(np.roll(height,1,axis)-np.roll(height,-1,axis))
    a=np.dstack((colour,grad(1),grad(0)))
    a=a.reshape(512,scale,512,scale,3).mean(axis=(1,3))
    im=Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5))
    im.save('public/art/tiles/'+('82' if fan else '83')+'.webp',quality=95,method=6)
if __name__=='__main__':
    generate(True)
    generate(False)
