"""Fetch Poly Haven materials and encode compact browser textures."""
from pathlib import Path
import requests, subprocess, concurrent.futures, json
from shutil import copyfile
from tarfile import open as taropen
raw=Path('raw');target=Path('public/art')
(target/'tiles').mkdir(exist_ok=True,parents=True)
base='https://dl.polyhaven.org/file/ph-assets/'
def download(url,dest):
 if not dest.exists():
  r=requests.get(url,timeout=140);r.raise_for_status();dest.write_bytes(r.content)
 return dest
def webp(src,dest,sky=False,leaf=False):
 opts=['-define','jpeg:size=4096x2048'] if sky else []
 change=['-resize','4096x2048','-crop','4096x1024+0+0','+repage'] if sky else ['-resize','512x512!']
 subprocess.run(['convert',*opts,str(src),*change,'-quality','90' if sky or leaf else '86',str(dest)],check=True)
tiles=['grey_plaster','yellow_brick','red_bricks_04','concrete_wall_005','concrete_wall_003','bark','grass_ground','asphalt_02','concrete_pavement_02','grass_path_3','gravel_floor_02','sparse_grass','ash','oak','pine','pavement_05','factory_brick','white_bricks','asphalt_04','sandy_gravel_02']
sky=['kloofendal_48d_partly_cloudy_puresky','evening_road_01_puresky','qwantani_dusk_1_puresky','overcast_soil_puresky']
def tile(job):
 i,n=job;dest=target/'tiles'/f'{i}.webp'
 if n in ['ash','oak','pine','bark']:
  src=raw/'package/src/lib/assets'/('bark/birch_color_1k.jpg' if n=='bark' else 'leaves/'+n+'_color.png')
 else:
  file=n+'_diff_1k.jpg'
  src=download(base+'Textures/jpg/1k/'+n+'/'+file,raw/file)
 webp(src,dest,leaf=12<=i<=14)
def sky_tex(job):
 i,n=job;dest=target/f'sky{i}.webp'
 src=download(base+'HDRIs/extra/Tonemapped%20JPG/'+n+'.jpg',raw/(n+'.jpg'))
 if i==3:
  subprocess.run(['convert','-define','jpeg:size=2560x1280',str(src),'-resize','3072x1536','-crop','3072x768+0+0','+repage','-quality','91',str(dest)],check=True)
 else:webp(src,dest,True)
def ez():
 f=download('https://registry.npmjs.org/@dgreenheck/ez-tree/-/ez-tree-1.1.0.tgz',raw/'dgreenheck-ez-tree-1.1.0.tgz')
 with taropen(f) as t:
  for name in ['package/LICENSE','package/src/lib/assets/bark/birch_color_1k.jpg']+['package/src/lib/assets/leaves/'+n+'_color.png' for n in ('ash','oak','pine')]:
   dest=raw/name
   dest.parent.mkdir(exist_ok=True,parents=True)
   dest.write_bytes(t.extractfile(name).read())
 copyfile(raw/'package/LICENSE','public/licences/ez-tree.txt')
if __name__=='__main__':
 ez()
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  list(pool.map(tile,enumerate(tiles)))
  list(pool.map(sky_tex,enumerate(sky)))
 Path('public/licences/polyhaven.txt').write_text('Textures & skies, Poly Haven (CC0)\nhttps://polyhaven.com/license\n\n'+'\n'.join('https://polyhaven.com/a/'+n for n in tiles+sky if n not in ['bark','ash','oak','pine'])+'\n')
