"""Download the original glTF bundles used by herbs.py."""
import json,concurrent.futures,sys
from textures import *
def fetch(name):
 f=download('https://api.polyhaven.com/files/'+name,raw/(name+'.json'))
 data=json.load(open(f))
 key='gltf'
 if key not in data:print(name,list(data)[:9],flush=True);return
 v=data[key].get('1k') or list(data[key].values())[0]
 entry=v.get(key) or v['gltf']
 d=raw/'herbs'/name
 d.mkdir(parents=True,exist_ok=True)
 download(entry['url'],d/(name+'.gltf'))
 print(name, list(data)[:6],len(entry.get('include',{})),flush=True)
 for dest,val in entry.get('include',{}).items():
  p=d/dest
  if d.resolve() not in p.resolve().parents:continue
  p.parent.mkdir(parents=True,exist_ok=True)
  download(val['url'],p)
with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(fetch,['grass_medium_01','grass_medium_02','dandelion_01','weed_plant_02','nettle_plant']))
