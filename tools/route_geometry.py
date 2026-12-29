"""Resolve walk-network conflicts without changing the displayed survey.
A correction [way, start, x0, z0, ...] replaces a straight pedestrian
edge with a short local detour. An empty detour suppresses that edge.
Coordinates are in decimetres, like the rest of the city database.
"""
from geo import *
from collections import defaultdict
from heapq import heappush,heappop
import math

def footprint(rings):
 v=[np.asarray(p).reshape(-1,2)/10 for p in rings]
 g=S.Polygon(v[0],v[1:])
 return g if g.is_valid else g.buffer(0)

def bypass(start,end,obstacles,near,waters):
 # Vertices of slightly inflated buildings are candidate turning points.
 # Validate every graph edge with a smaller, still conservative body radius.
 polys=[obstacles[j] for j in near]
 if len(polys)>10:return []
 solid=S.union_all([g.buffer(.466,quad_segs=2) for g in polys])
 S.prepare(solid)
 if S.intersects(solid,S.Point(start)) or S.intersects(solid,S.Point(end)):return []
 vertices=[tuple(start),tuple(end)]
 for shape in polys:
  expanded=shape.convex_hull.buffer(.96,join_style='mitre',mitre_limit=1.5).simplify(.22)
  if expanded.geom_type!='Polygon':continue
  for x,y in expanded.exterior.coords[:-1]:
   p=(round(x,1),round(y,1))
   if S.intersects(solid,S.Point(p)):continue
   if math.dist(start,p)+math.dist(end,p)>math.dist(start,end)+26:continue
   vertices.append(p)
 n=len(vertices)
 if n>44 or n<3:return []
 a,b=np.triu_indices(n,1)
 v=np.array(vertices)
 e=S.linestrings(np.stack([v[a],v[b]],axis=1))
 ok=~S.intersects(solid,e)
 if waters is not None:
  bad=waters.query(e,predicate='intersects')[0]
  ok[bad]=False
 paths=defaultdict(list)
 for i,j in zip(a[ok],b[ok]):
  w=math.dist(vertices[i],vertices[j])
  paths[i].append((w,j));paths[j].append((w,i))
 queue=[(0,0,[])]
 seen=set()
 while queue:
  d,i,way=heappop(queue)
  if i in seen:continue
  seen.add(i)
  if i==1:return flat([vertices[j] for j in way[1:]]) if len(way)>1 and d<math.dist(start,end)+26 else []
  for w,j in paths[i]:
   if j not in seen:heappush(queue,(d+w,j,way+[i]))
 return []

def repairs(city):
 ground={idx:pieces for idx,pieces,_ in city.get('portals',[])}
 homes=[footprint(p) for i,b in enumerate(city['buildings']) if b[13]<1.92 and b[1]!='canopy' for p in ground.get(i,[b[5]])]
 water=[footprint(t[1]) for t in city['polys'] if t[0]=='water']
 obstacles=S.STRtree(homes)
 rivers=S.STRtree(water)
 ids=[];ends=[];roads=city['lines']
 for i,l in enumerate(roads):
  if l[0]>5 or l[6]&16:continue
  points=np.asarray(l[2]).reshape(-1,2)/10
  for j,(a,b) in enumerate(zip(points[:-1],points[1:])):
   if not np.all(a==b):ids.append((i,j));ends.append((a,b))
 edges=S.linestrings(ends)
 conflict=set(obstacles.query(edges,predicate='dwithin',distance=.465)[0])
 a,b=rivers.query(edges)
 wet=set()
 for j in np.unique(b):
  e=a[b==j]
  S.prepare(water[j])
  for k in e[S.intersects(water[j],edges[e])]:
   if not roads[ids[k][0]][6]&1:wet.add(k)
 result=[]
 for k in sorted(conflict|wet):
  i,j=ids[k]
  middle=[]
  if k not in wet:
   neighbours=obstacles.query(edges[k],predicate='dwithin',distance=6)
   middle=bypass(*ends[k],homes,neighbours,rivers)
  result.append([i,j]+middle)
 print('walk edges',len(ids),'building conflicts',len(conflict),'water conflicts',len(wet),'detours',sum(len(a)>2 for a in result),flush=True)
 return result
if __name__=='__main__':
 path=pathlib.Path('public/data/city.bin')
 data=json.loads(gzip.decompress(path.read_bytes()))
 data['repairs']=repairs(data)
 save('city',data)
