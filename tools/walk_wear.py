"""Pack four independent, periodic asphalt ageing fields into one texture.

Larger patterns use the aerial and damaged floor samples, while two smaller
crack networks drive both surface darkening and the loss of loose chips.
The stains aren't an assertion of surveyed damage at any coordinate.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur,minimum_filter,maximum_filter
from textures import raw,target,base,download

def sat(x):return np.clip(x,0.,1.)
def soft(a,width):return blur(a,width,mode='wrap')
def resized(a):
 return np.asarray(Image.fromarray(a.astype('f')).resize((512,512),Image.Resampling.LANCZOS))
def signal(name):
 file=f'{name}_diff_1k.jpg'
 src=download(f'{base}Textures/jpg/1k/{name}/{file}',raw/file)
 link='https://polyhaven.com/a/'+name
 if link not in credits:credits.append(link)
 return np.asarray(Image.open(src).convert('L'),dtype='f')/255.
def flaws(image,radius,offset,mul):
 # A morphological closing captures the shadow of a fissure relative to its
 # own neighbourhood without baking a slope from the photograph into it.
 p=soft(image,.73)
 ridge=minimum_filter(maximum_filter(p,size=radius,mode='wrap'),size=radius,mode='wrap')
 bias=soft(image,21)
 return sat((.79*ridge+.21*bias-p-offset)*mul)
if __name__=='__main__':
 path=Path('public/licences/polyhaven.txt')
 credits=path.read_text().splitlines()
 macro=signal('aerial_asphalt_01')
 pattern=signal('cracked_concrete')
 crazing=signal('cracked_concrete_02')
 dusty=signal('concrete_floor_damaged_01')
 # R = large rifts. G = mottled aggregate and crazing. B = faded binder.
 r=flaws(pattern,18,.024,6.12)
 r=sat(.683*r+.443*soft(r,3.8))
 g=sat(.531+1.91*(crazing-soft(crazing,33))-.658*flaws(crazing,11,.016,9.3))
 b=sat(.513+2.536*(macro-soft(macro,55))+.881*(soft(macro,39)-.381))
 # A is quantised, biased above 0.5 to retain RGB precision in Canvas.
 a=sat(.517+5.23*(dusty-soft(dusty,107))+.637*(soft(dusty,69)-.263))
 packed=np.stack([sat(resized(v)) for v in (r,g,b,a)],axis=-1)
 packed[:,:,3]=.514+np.rint(packed[:,:,3]*27)*.0179
 out=target/'tiles/84.webp'
 Image.fromarray((sat(packed)*255+.5).astype('uint8')).save(out,quality=91,method=6,exact=True)
 print(out,out.stat().st_size)
 path.write_text('\n'.join(credits)+'\n')
