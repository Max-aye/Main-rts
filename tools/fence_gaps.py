"""Small breaks in fences implied by intersecting public, at-grade ways.

These are a rendering assumption, separate from actual mapped gates. In
particular, never turn a restricted gate into a passage on this evidence.
"""
import numpy as np
import shapely as S
import math

def fence_gaps(city):
 fences=[];paths=[];fid=[];pid=[]
 for i,rec in enumerate(city['lines']):
  if rec[0]==11 and not (rec[6]&8 or (rec[7] if len(rec)>7 else {}).get('barrier') in ('cable_barrier','guard_rail')):
   fences.append(S.LineString(np.asarray(rec[2]).reshape(-1,2)*.1));fid.append(i)
  elif rec[0]<=5 and rec[6]&17==0:
   paths.append(S.LineString(np.asarray(rec[2]).reshape(-1,2)*.1));pid.append(i)
 gates=S.STRtree([S.Point(o[1]*.1,o[2]*.1) for o in city['props'] if o[0]=='gateway'])
 matches=S.STRtree(fences).query(paths,predicate='intersects')
 cuts=set()
 def direction(seg,t):
  a=seg.interpolate(max(0,t-.65));b=seg.interpolate(t+.65)
  return math.atan2(b.y-a.y,b.x-a.x)
 for i,j in matches.T:
  way=paths[i];f=fences[j]
  for p in S.get_parts(way.intersection(f)):
   if p.geom_type!='Point':continue
   u=f.project(p)
   t=way.project(p)
   if min(u,f.length-u)<.48 and not f.is_closed:continue
   if min(t,way.length-t)<.1:continue
   wd=city['lines'][pid[i]][1]
   angle=abs(math.sin(direction(way,t)-direction(f,u)))
   if angle<.22:continue
   r=min(6.,(wd*.5+.26)/max(.55,angle))
   if gates.query(p,predicate='dwithin',distance=max(3.43,r+1.54)).size:continue
   cuts.add((fid[j],pid[i],round(u*100),round(r*100)))
 print('inferred fence openings',len(cuts))
 return sorted(cuts)
