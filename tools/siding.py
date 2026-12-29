"""CC0 surface albedos for planks, corrugated roofs, timber and old walls."""
from textures import raw,target,base,download,webp
from PIL import Image
names=['weathered_plank_siding','old_planks_02','green_rough_planks','blue_painted_planks',
       'corrugated_iron_03','damaged_plaster','bark_brown_02','pine_bark','distressed_painted_planks','concrete_panels']
if __name__=='__main__':
    refs=target/'../licences/polyhaven.txt'
    existing=refs.read_text().splitlines()
    for i,name in enumerate(names,53):
        file=f'{name}_diff_1k.jpg'
        source=download(f'{base}Textures/jpg/1k/{name}/{file}',raw/file)
        dest=target/'tiles'/f'{i}.webp'
        webp(source,dest)
        print(i,name,Image.open(dest).resize((1,1)).getpixel((0,0)))
        url=f'https://polyhaven.com/a/{name}'
        if url not in existing:existing.append(url)
    refs.write_text('\n'.join(existing)+'\n')
