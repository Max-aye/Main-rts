"""Pack complementary CC0 facade maps. Channels are linear coefficients."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
import detail
from textures import base,download,raw,target

names=['dirty_concrete','peeling_painted_wall','cracked_concrete']
def read(name):
    key=f'{name}_diff_1k.jpg'
    file=download(f'{base}Textures/jpg/1k/{name}/{key}',raw/key)
    return np.array(Image.open(file).convert('RGB'),np.float32)

def weather():
    dirt,paint,stone=map(read,names)
    def soft(a,r):
        return gaussian_filter(a,r,mode='wrap')
    # Structural staining, missing paint and the occluded core of a fissure.
    stain=(151-soft(dirt[:,:,1],.81))*.0099
    peel=(39-(paint[:,:,0]-paint[:,:,1]))*.031
    fracture=(soft(stone[:,:,1],8.2)-soft(stone[:,:,1],.71)-7)*.021
    damage=np.stack([stain,peel,fracture],axis=2)
    a=np.clip(damage,0,1).reshape(512,2,512,2,3).mean(axis=(1,3))
    Image.fromarray((a*255+.5).astype(np.uint8)).save(target/'tiles/67.webp',quality=96,method=6)

if __name__=='__main__':
    weather()
    # Reuse the standard normal, roughness and height packing routine.
    masonry='painted_worn_brick'
    detail.additional.append(masonry)
    detail.bundle((69,len(detail.tiles)+len(detail.additional)-1))
    refs=Path('public/licences/polyhaven.txt')
    lines=refs.read_text().splitlines()
    for name in names+[masonry]:
        link='https://polyhaven.com/a/'+name
        if link not in lines:lines.append(link)
    refs.write_text('\n'.join(lines)+'\n')
