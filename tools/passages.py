"""Ground-level footprints for mapped passages through a building.

Keep the roof polygon untouched. A wall is only opened where a projected
road explicitly tagged as covered or a building passage crosses that wall.
"""
from collections import defaultdict
import re
import shapely as S
import numpy as np
from geo import parts, flat, rings
from route_geometry import footprint

def portals(city):
    houses=city['buildings']
    polygons=[footprint(b[5]) for b in houses]
    obstacles=S.STRtree(polygons)
    channels=defaultdict(list)
    for i,road in enumerate(city['lines']):
        if road[0]>3 or len(road)<8:continue
        tags=road[7]
        if tags.get('covered')!='yes' and tags.get('tunnel') not in ('building_passage','passage'):continue
        axis=S.LineString(np.asarray(road[2]).reshape(-1,2)/10)
        pedestrian=road[0]<2
        w=max(2.12 if pedestrian else 3.64,min(7.5,road[1]+(.37 if pedestrian else .167)))
        for j in obstacles.query(axis,predicate='intersects'):
            b=houses[j]
            if b[13]>1.2 or b[1]=='canopy' or b[2]<4.0:continue
            g=polygons[j]
            section=axis.intersection(g)
            if section.length<2:continue
            p=np.asarray(axis.coords)
            # Mappers usually place nodes on the two walls. Extend both ends
            # enough to cope with decimetre rounding and oblique approaches.
            first=p[0]-p[1];last=p[-1]-p[-2]
            if min(np.linalg.norm(first),np.linalg.norm(last))<.021:continue
            p[0]+=first/np.linalg.norm(first)*2.527
            p[-1]+=last/np.linalg.norm(last)*2.527
            slot=S.LineString(p).buffer(w/2,cap_style='flat',join_style='mitre')
            remaining=g.difference(slot)
            if remaining.is_empty or remaining.area<.23*g.area:continue
            h=3.12 if pedestrian else 3.285
            if 'maxheight' in tags:
                m=re.search(r'[0-9]+(?:[.,][0-9]+)?',tags['maxheight'])
                if m:h=float(m[0].replace(',','.'))+.14
            # The round clearance sign on the photographed eastern portal of
            # 24 Prospekt Pobedy shows 3.0 metres. Leave margin above it.
            if b[0]==71869414:h=3.166
            channels[int(j)].append((i,w,round(min(b[2]-.532,max(2.45,h)),2),slot))
    out=[]
    for j,cuts in sorted(channels.items()):
        g=polygons[j];mask=S.union_all([c[3] for c in cuts])
        clipped=[rings(q) for q in parts(g.difference(mask)) if q.area>.06]
        if not clipped:continue
        detail=[]
        for i,w,h,slot in cuts:
            # Sides of the cut are only built along the wall thickness. This
            # also handles a covered parking lane with a bend.
            sides=slot.boundary.intersection(g)
            liners=[flat(s.coords) for s in parts(sides,'LineString') if s.length>.28]
            ceilings=[rings(q) for q in parts(g.intersection(slot)) if q.area>.1]
            detail.append([i,round(w,3),h,ceilings,liners])
        out.append([j,clipped,detail])
    print('buildings with portals',len(out),'covered ways',sum(len(q[2]) for q in out),flush=True)
    return out
