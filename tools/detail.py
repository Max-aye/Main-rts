"""Pack real tangent normals, roughness and recessed height for WebGL.
Use the same CC0 material names and UVs as the base-colour layers.
"""
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
from textures import tiles,base,download,target,raw,webp,sky

# Array layers from 29. Their normal is in UV space. Keep the low digits of
# alpha free: premultiplied browser canvas would otherwise destroy chroma.
channels=[6,7,8,9,10,11,15,18,19,0,1,2,3,4,16,17]
additional=['concrete_pavers_02','forest_ground_04','grass_path_2','road_damaged_2']
flora=['grass_medium_01','grass_medium_02','dandelion_01','weed_plant_02','nettle_plant']

def bundle(pair):
    slot,index=pair
    name=(tiles+additional)[index]
    if index>=len(tiles):
        file=f'{name}_diff_1k.jpg'
        source=download(f'{base}Textures/jpg/1k/{name}/{file}',raw/file)
        webp(source,target/'tiles'/f'{slot-1}.webp')
    def band(code):
        file=f'{name}_{code}_1k.jpg'
        source=download(f'{base}Textures/jpg/1k/{name}/{file}',raw/file)
        return np.array(Image.open(source).convert('RGB').resize((512,512),Image.Resampling.LANCZOS),np.float32)/255
    normal=band('nor_gl')[:,:,:2]
    arm=band('arm')
    disp=band('disp')[:,:,0]
    # Remove sub-degree file biases but keep the slope of individual stones.
    normal=(normal-normal.mean((0,1)))*2
    normal=np.clip(.5+normal*.777,.024,.98)
    lo,hi=np.percentile(disp,[3,97])
    h=np.clip((disp-lo)/max(hi-lo,.01),0,1)
    cavity=np.clip(.54*h+.46*np.clip((arm[:,:,0]-.53)*2.1,0,1),0,1)
    # Sixteen discrete alpha steps are enough to distinguish a cracked joint
    # from a tile top at walking distance. Mip generation filters the steps.
    alpha=.507+np.rint(cavity*15)*.032
    out=np.dstack((normal,arm[:,:,1],alpha))
    file=target/'tiles'/f'{slot}.webp'
    Image.fromarray((out*255+.5).astype(np.uint8)).save(file,quality=87,method=5,exact=True)
    print(slot,name,file.stat().st_size,flush=True)

if __name__=='__main__':
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(bundle,[(46+i*2,len(tiles)+i) for i in range(len(additional))]))
        list(pool.map(bundle,enumerate(channels,29)))
    assets=tiles+sky+additional+flora
    refs=['https://polyhaven.com/a/'+name for name in assets if name not in ['bark','ash','oak','pine']]
    old=(target/'../licences/polyhaven.txt').read_text().splitlines()
    extra=[url for url in old if url.startswith('https://polyhaven.com/a/') and url not in refs]
    (target/'../licences/polyhaven.txt').write_text('Textures, vegetation and skies, Poly Haven (CC0)\nhttps://polyhaven.com/license\n\n'+'\n'.join(refs+extra)+'\n')
