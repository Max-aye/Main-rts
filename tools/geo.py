"""Coordinates used in the client. x eastwards, z southwards, metres."""
import numpy as np
import shapely as S
import json, gzip, pathlib
from functools import lru_cache

W,N,E,SOUTH=-12288,-17408,16384,15360
AABB=S.box(W,N,E,SOUTH)
O=[137.008,50.55,70885,111240]
def to_world(lon,lat):return (lon-O[0])*O[2],(O[1]-lat)*O[3]
def to_geo(x,z):return x/O[2]+O[0],O[1]-z/O[3]
def project(shape):
 return S.transform(shape,to_world,interleaved=False)
def parts(p,typ='Polygon'):
 if p.is_empty:return
 if p.geom_type==typ: yield p
 elif hasattr(p,'geoms'):
  for part in p.geoms:yield from parts(part,typ)
def flat(coords):
 return np.rint(np.asarray(coords)*10).astype(np.int32).ravel().tolist()
def rings(f):return [flat(f.exterior.coords[:-1])]+[flat(i.coords[:-1]) for i in f.interiors if S.Polygon(i).area>1]
def compress(filename,raw):
 result=gzip.compress(raw,compresslevel=8,mtime=0)
 pathlib.Path('public/data/'+filename+'.bin').write_bytes(result)
 print(filename, len(raw),'→',len(result),'bytes')
def save(filename,content):
 compress(filename,json.dumps(content,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode())
def read():
 for line in open('raw/local.ndjson',encoding='utf-8'):
  typ,id,t,g=json.loads(line)
  if typ=='n':
   p=S.Point(*to_world(*g))
  elif typ=='w':
   if len(g)<2:continue
   p=project(S.LineString(g))
  else:
   if not ('building' in t or 'building:part' in t or 'natural' in t or 'landuse' in t or 'amenity' in t or 'leisure' in t or 'highway' in t or 'water' in t or 'place' in t or 'tourism' in t or id==3577623):continue
   p=project(S.MultiPolygon([S.Polygon(part[0],part[1:]) for part in g]))
  if not p.intersects(AABB):continue
  yield typ,id,t,p
def polygon(g):
 if g.geom_type=='LineString':
  if len(g.coords)<4 or not g.is_closed:return None
  g=S.Polygon(g)
 if g.is_empty or g.geom_type not in ('Polygon','MultiPolygon'):return None
 if not g.is_valid:g=S.make_valid(g)
 if not AABB.contains(g):g=g.intersection(AABB)
 return g
