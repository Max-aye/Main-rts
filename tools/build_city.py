"""Consolidate and classify the real features. No network calls at runtime."""
from geo import *
from collections import Counter, defaultdict
from shapely.ops import nearest_points
from math import hypot,atan2,pi,cos,sin
import re,random,sys,os

def n(value,default=0):
 try: return float(re.search(r'-?\d+(?:\.\d+)?',str(value).replace(',','.'))[0])
 except (TypeError,ValueError): return default
def word(t,key):return (t.get(key) or '').strip()
def address(t):
 return ', '.join(filter(None,[word(t,'addr:street') or word(t,'addr:place'),word(t,'addr:housenumber')]))
def name(t):
 s=(word(t,'name:ru') or word(t,'name') or word(t,'brand') or word(t,'official_name')).replace('  ',' ').strip()
 if s.startswith(chr(34)) and s.endswith(chr(34)):s=s[1:-1]
 return re.sub(r'"([^"]+)"',r'«\1»',s)
def simple(s):
 s=re.sub('магазин|кафе|пункт выдачи|супермаркет|ресторан','',s.casefold().replace('ё','е'))
 return re.sub('[^0-9а-яa-z]','',s)
def facility(t):
 a=t.get('amenity');s=t.get('shop');h=t.get('highway');l=t.get('leisure');tr=t.get('tourism')
 if s and s not in ['no','vacant','closed','disused','abandoned']:return 'shop'
 if a in ['cafe','restaurant','fast_food','food_court','pub','bar','biergarten','ice_cream','canteen']:return 'food'
 if t.get('healthcare') or a in ['pharmacy','veterinary','hospital','clinic','dentist','doctors','blood_donation']:return 'health'
 if h=='bus_stop' or t.get('railway') in ('station','halt') or a in ['bus_station','ferry_terminal']:return 'stop'
 if t.get('historic') or tr in ['museum','gallery','artwork','attraction','viewpoint','theme_park','zoo'] or a in ['place_of_worship','theatre','arts_centre','community_centre','cinema','library','fountain','clock','townhall'] or t.get('place')=='square' or (h=='pedestrian' and t.get('area')=='yes'):return 'sight'
 if l in ['park','garden','nature_reserve'] or t.get('natural') in ('beach','peak'):return 'park'
 if l or t.get('sport'):return 'sport'
 if a in ['university','college','school','kindergarten','language_school','music_school','driving_school']:return 'school'
 if tr in ('hotel','hostel','motel','guest_house','apartment','camp_site'):return 'hotel'
 if t.get('office') or t.get('craft') or a in ['bank','post_office','post_box','parcel_locker','fuel','marketplace','car_wash','public_building','police','courthouse','fire_station','childcare','taxi','public_bath','social_facility','beauty_salon','vehicle_inspection','studio']:return 'service'
 if t.get('building') and name(t):return 'other'

def area_type(t,relation=False):
 natu=t.get('natural');lu=t.get('landuse');le=t.get('leisure');a=t.get('amenity')
 if natu=='water' or t.get('waterway')=='riverbank' or lu in ('reservoir','basin'):return 'water'
 if a=='parking' or t.get('parking')=='surface':return 'parking'
 # Multipolygons with pedestrian semantics are areas even where the mapper
 # did not add area=yes. Preserve every inner lawn instead of painting a box.
 if relation and t.get('area')!='no' and t.get('highway') in ('pedestrian','footway'):return 'plaza'
 if t.get('area')=='yes' and t.get('highway') or t.get('place')=='square' or t.get('man_made') in ['pier','quay'] or t.get('aeroway') in ['apron','helipad']:return 'plaza'
 if natu in ['wood','scrub'] or lu=='forest':return 'forest'
 if natu in ['beach','sand','shoal'] or t.get('beach'):return 'sand'
 if le in ('park','garden','nature_reserve') or lu in ['recreation_ground','village_green','cemetery']:return 'park'
 if le in ('pitch','stadium','track'):return 'pitch'
 if le in ('playground','fitness_station'):return 'play'
 if lu in ['grass','meadow','orchard','farmland','flowerbed'] or natu in ('heath','grassland','wetland','shrubbery'):return 'grass'
 if lu in ['industrial','garages','brownfield','commercial','construction','quarry','railway']:return 'hard'
 if lu in ['residential','allotments']:return lu

high_kind={'footway':0,'bridleway':1,'pedestrian':0,'steps':0,'path':1,'cycleway':0,'track':1,'service':2,'living_street':2,'residential':3,'unclassified':3,'road':3,'tertiary':4,'secondary':4,'primary':5,'trunk':5,'motorway':6,'primary_link':4,'motorway_link':5,'tertiary_link':3,'trunk_link':4,'secondary_link':3}
def road_spec(t):
 hw=t.get('highway','');k=high_kind.get(hw)
 oneway=int(t.get('oneway') in ['yes','1','true','-1'] or t.get('junction')=='roundabout')
 if k is None:
  if t.get('railway') in ['rail','light_rail','tram','narrow_gauge']:return 7,3.7,1,0
  if t.get('waterway') in ['ditch','canal','drain','stream','river']:return 8,min(30,n(t.get('width'),7 if t.get('waterway')=='river' else 1.8)),1,0
  if t.get('aeroway') in ['runway','taxiway']:return 9,min(100,n(t.get('width'),45 if t.get('aeroway')=='runway' else 18)),1,0
  if t.get('power') in ['line','minor_line']:return 10,0,1,0
  if t.get('barrier') in ['fence','retaining_wall','wall','hedge','guard_rail','handrail','cable_barrier']:return 11,min(3,n(t.get('height'),1.7 if t['barrier'] in ['fence','wall','hedge'] else 1)),1,0
  if t.get('natural')=='tree_row':return 12,0,1,0
  return None
 lanes=min(8,max(1,int(n(t.get('lanes'),1 if k<3 or oneway else (4 if k>=5 else 2)))))
 surf=t.get('surface','')
 if k==1 and surf in ('paved','asphalt','paving_stones'): k=2 if hw=='track' else 0
 if k==0 and surf in ['earth','dirt','ground','unpaved','grass']:k=1
 w={0:4.2 if hw=='pedestrian' else 2.45 if t.get('footway')=='sidewalk' else 1.85,1:3.0 if hw=='track' else 1.35,2:4.3 if t.get('service')!='driveway' else 3.35}.get(k,(3.25 if k>3 else 3.0)*lanes+.72)
 if k>=2 and surf in ['earth','dirt','ground','unpaved','gravel','sand']:k=1
 if hw=='steps':w=2.7
 return k,round(min(28,max(.6,n(t.get('width'),w))),1),lanes,oneway

def get_building(i,t,p):
 size=p.area;kind=word(t,'building') or word(t,'building:part')
 mat=word(t,'building:material');roof=word(t,'roof:shape')
 levels=int(n(t.get('building:levels')))
 h=n(t.get('height'));rh=n(t.get('roof:height'))
 if (levels<0 or t.get('location')=='underground' or kind in ['no','ruins','demolished'] or size<3):return
 if kind in ('detached','house','bungalow','semidetached_house','farm','cabin','hut','terrace'):typ='house'
 elif kind in ('apartments','residential','dormitory','hotel'):typ='block'
 elif kind in ('garages','garage','shed','farm_auxiliary','service','outbuilding','transformer_tower','barn'):typ='shed'
 elif kind in ('factory','industrial','manufacture','warehouse','hangar','greenhouse','transportation'):typ='plant'
 elif kind in ('office','commercial','retail','supermarket','kiosk','shop','marketplace','mall') or t.get('shop') or facility(t)=='food':typ='shop'
 elif kind in ('church','cathedral','chapel','temple','mosque') or t.get('amenity')=='place_of_worship':typ='church'
 elif kind in ('storage_tank','silo','tank','chimney','tower','water_tower'):typ='tank'
 elif kind in ('roof','carport','canopy'):typ='canopy'
 elif kind in ('school','kindergarten','college','university','public','train_station','hospital','sports_hall','civic','stadium') or facility(t) in ('school','health','sight'):typ='civic'
 elif levels>=3:typ='block'
 elif size<=38:typ='shed'
 elif size<215 and levels<3 and h<10:typ='house' if t.get('addr:housenumber') or mat=='wood' or levels==2 else 'shed'
 elif size>1250 and levels<3 and not t.get('addr:housenumber'):typ='plant'
 elif levels==2:typ='block' if size>270 else 'house'
 else:typ='misc'
 known=int(levels>0)
 if h>97 or h<1:h=0
 if not levels:
  if h:levels=max(1,int(round((h-rh)/(3.1 if typ not in ('plant','tank') else 6))))
  elif typ=='block':levels=5 if size>420 else 3
  elif typ in ('shop','civic'):levels=2 if size>660 else 1
  elif typ=='misc' and size>430 and t.get('addr:housenumber'):levels=2
  else:levels=1
 levels=min(levels,32)
 if not h:
  s={'plant':6.2,'civic':3.7,'shop':3.9,'shed':2.8,'canopy':3.6,'tank':7,'church':8}.get(typ,3.05 if levels>5 else 3.28)
  h=levels*s+(.5 if typ not in ('shed','house') else .24)
 colors=[t.get('building:colour',''),t.get('roof:colour','')]
 colors=[c if re.fullmatch(r'#?[\da-fA-F]{6}',c or '') else '' for c in colors]
 addr=address(t)
 serial=[i,typ,round(h,1),levels,known,rings(p.simplify(.14)),addr,mat,roof,colors[0],colors[1],round(min(rh,h*.5),1),name(t),round(n(t.get('min_height'),n(t.get('building:min_level'))*3.1),1)]
 return serial

# Optional tag groups used for locally accurate surface and prop rendering.
# Avoid copying general-purpose feature metadata into the browser download.
def tagged(record,t,keys):
 tags={key:t[key] for key in keys if t.get(key)}
 if tags:record.append(tags)
 return record

surface_keys=('surface','smoothness','tracktype','sidewalk','footway','highway','kerb','crossing:island','tactile_paving','crossing','traffic_calming','lit','step_count','cycleway','tunnel','covered','maxheight','layer','service','parking:both','parking:left','parking:right','railway')
barrier_keys=('barrier','material','fence_type','colour','height')
leaf_keys=('leaf_type','species','genus','height','circumference','diameter_crown')
cover_keys=('landuse','leisure','natural','surface','sport','leaf_type','wetland','parking','parking:orientation','orientation','access','fence_type','lit','hoops','barrier','playground','surface:colour')
fixture_keys=('material','colour','height','direction','shelter','bench','bin','lamp_type','lamp_mount','light:count','lamp:count','armrest','covered','traffic_calming','tactile_paving','crossing:island','kerb','backrest','seats','ref')

def collect():
 entrances=[]; kerbs=[]; gates=[]; polys=[]; lines=[]; rawb=[]; poi=[]; props=[]; labels=[]; boundary=None; buildings=[]; meta={};shops=[];localities=[]
 for ty,id,t,p in read():
  i=-id if ty=='a' else id
  if id==3577623 and ty=='a':
   boundary=rings(max(parts(p),key=lambda q:q.area).simplify(10))
  if ty=='a' and t.get('place') in ('town','village','hamlet','suburb','quarter','neighbourhood') and name(t):
   for patch in parts(polygon(p)):
    if patch.area>5500:localities.append([t['place'],name(t),rings(patch.simplify(4))])
  if 'boundary' in t: continue
  building='building' in t or 'building:part' in t
  at=area_type(t,ty=='a') if ty!='n' and not building else None
  if building and ty!='n':
   poly=polygon(p)
   if poly is not None:
    for piece in parts(poly):
     rawb.append([i,t,piece])
  elif at:
   poly=polygon(p)
   if poly is not None:
    for piece in parts(poly):
     if piece.area<2:continue
     simp=piece.simplify(1.0 if piece.area>1e5 else .22)
     polys.append(tagged([at,rings(simp),name(t),i],t,cover_keys))
  if ty=='w' and not (at in ('plaza','parking') and t.get('area')=='yes') and t.get('tunnel')!='yes' and not building:
   spec=road_spec(t)
   if spec:
    k,w,lanes,oneway=spec
    if k==8 and name(t) in ['Амур','Амурская протока']:continue
    for line in parts(p.intersection(AABB),'LineString'):
     if line.length<.35:continue
     # Keep shared way nodes on straight segments for offline pathfinding.
     g=line if k<=6 else line.simplify(.18 if k!=8 else .8)
     if t.get('oneway')=='-1':g=g.reverse()
     fl=(1 if t.get('bridge','no')!='no' else 0)+(2 if t.get('footway')=='crossing' else 0)+(4 if t.get('surface')=='paving_stones' else 0)+(8 if t.get('barrier') in ['wall','retaining_wall'] else 0)
     if k<=6:
      if t.get('foot') in ('no','private','use_sidepath') or (t.get('access') in ('no','private','customers','permit','delivery','military') and t.get('foot') not in ('yes','designated','permissive')) or t.get('highway') in ('motorway','motorway_link'):fl|=16
      if t.get('sidewalk') in ('both','right','left','yes'):fl|=32
     keys=surface_keys if k<=6 else barrier_keys if k==11 else leaf_keys if k==12 else ('railway','electrified','usage') if k==7 else ()
     lines.append(tagged([k,w,flat(g.coords),name(t),lanes,oneway,fl],t,keys))
  if ty=='n':
   if t.get('entrance') not in (None,'no'):
    entrances.append([*flat([[p.x,p.y]]),word(t,'entrance'),word(t,'ref')])
   if t.get('barrier') in ('entrance','wicket_gate','swing_gate','bump_gate','lift_gate','gate'):
    attrs={k:word(t,k) for k in ('access','foot','motor_vehicle','locked','width','material') if word(t,k)}
    attrs['ref']=id
    gates.append(['gateway',*flat([[p.x,p.y]]),'',n(t.get('height')),t['barrier'],attrs])
   if t.get('barrier')=='kerb':
    kerbs.append(tagged(['kerb',*flat([[p.x,p.y]]),'',0,''],t,fixture_keys))
   kind=next((v for v in [t.get('highway'),t.get('amenity'),t.get('natural'),t.get('barrier'),t.get('man_made'),t.get('historic'),t.get('power')] if v in ['traffic_signals','bus_stop','crossing','street_lamp','bench','waste_basket','fountain','tree','shrub','bollard','monument','memorial','statue','tower','mast','chimney','pole','fire_hydrant','flagpole','post_box','drinking_water']),None)
   if kind:props.append(tagged([kind,*flat([[p.x,p.y]]),name(t),n(t.get('height')),word(t,'crossing')],t,leaf_keys if kind in ('tree','shrub') else fixture_keys))
   if t.get('place') in ('suburb','quarter','neighbourhood','village','hamlet','city','town','locality') and name(t):labels.append([t['place'],name(t),*flat([[p.x,p.y]])])
  plaza=ty=='a' and at=='plaza' and t.get('highway')=='pedestrian'
  category='sight' if plaza else facility(t)
  if category and (name(t) or category=='shop'):
   point=p if ty=='n' else p.centroid
   if ty=='w' and p.is_closed and len(p.coords)>3:point=S.Polygon(p).representative_point()
   if plaza and not p.contains(point):point=p.representative_point()
   if not AABB.contains(point):continue
   subtype=next((word(t,key) for key in ['shop','amenity','tourism','historic','leisure','office','craft','highway','railway','building'] if word(t,key)),'')
   poi.append([name(t),category,*flat([(point.x,point.y)]),address(t),subtype,0,i if building else 0])
  if ty=='n' and not category and t.get('addr:housenumber') and t.get('addr:street'):labels.append(['address',address(t),*flat([[p.x,p.y]])])
 print('features',len(rawb),len(polys),len(lines),len(poi))
 # OSM outlines can enclose explicitly modelled building parts. Keep the finer
 # geometry and avoid double walls. The Lenin Ave ensemble has its own mesh.
 separate=[r[2] for r in rawb if 'building:part' in r[1] and not r[1].get('building:min_level')]
 spatial=S.STRtree(separate)
 parents=[r for r in rawb if 'building:part' not in r[1] and (address(r[1]) or name(r[1])) and r[2].area>20]
 outlines=S.STRtree([r[2] for r in parents])
 inherited=0
 for i,t,g in rawb:
  if i in [-8510483,-8510501] or 267046927<=i<=267046982 and 'building:part' in t:continue
  if i==-8510477:continue
  if 'building:part' not in t and g.area>20:
   ids=spatial.query(g,predicate='intersects')
   if len(ids) and sum(g.intersection(separate[j]).area for j in ids)>.72*g.area:continue
  parent=None
  if 'building:part' in t:
   # The enclosing building often carries the address and the parts only
   # have a height. Do not copy metadata between merely adjacent buildings.
   for j in sorted(outlines.query(g.representative_point(),predicate='within'),key=lambda j:parents[j][2].area):
    pid,tags,outer=parents[j]
    if address(t) and address(tags) and address(t)!=address(tags):continue
    if outer.intersection(g).area<.92*g.area:continue
    t=t.copy()
    if not address(t) and address(tags):inherited+=1
    for key in ('addr:street','addr:place','addr:housenumber','name','building:material','building:colour','roof:colour'):
     if tags.get(key):t.setdefault(key,tags[key])
    if t['building:part']=='yes' and tags.get('building'):t.setdefault('building',tags['building'])
    parent=pid
    break
  res=get_building(i,t,g)
  if res:
   if parent is not None:res.append(parent)
   attrs={k:t[k] for k in ('roof:material','roof:orientation','roof:direction','roof:levels','building:architecture','start_date','building:condition','abandoned','construction','architectural_style','building:roof:shape') if t.get(k)}
   if t.get('building') and t['building']!='yes':attrs['building']=t['building']
   for key in ('house','power','roof:angle','man_made','addr2:street','addr2:housenumber'):
    if t.get(key):attrs[key]=t[key]
   if attrs:
    if parent is None:res.append(None)
    res.append(attrs)
   buildings.append((res,g))
 print('addressed parts',inherited)
 print('buildings',len(buildings))
 return buildings,lines,polys,poi,props+kerbs+gates,labels,boundary,localities,entrances

def additional(poi):
 # AllThePlaces is contributed under CC0. Discard low-quality listings and
 # duplicate businesses near the corresponding OSM shop.
 import pyarrow.parquet as pq
 for row in pq.read_table('raw/place.parquet').to_pylist():
  if row['sources'][0]['dataset']!='AllThePlaces':continue
  q=project(S.from_wkb(row['geometry']))
  if not AABB.contains(q):continue
  nm=row['names']['primary'];sub=row['basic_category'] or ''
  if not nm:continue
  cls='service' if sub in ['bank_or_credit_union','post_office','gas_station'] else 'sight' if sub in ['library','museum'] else 'shop'
  ad=(row['addresses'] or [{}])[0].get('freeform') or ''
  ad=re.sub('^([Гг] )?Комсомольск-на-Амуре,? *','',ad)
  poi.append([nm,cls,*flat([(q.x,q.y)]),ad,sub,1,0])

def attach(buildings,poi,lines):
 tree=S.STRtree([g for b,g in buildings])
 roads=[S.LineString(np.array(line[2]).reshape(-1,2)/10) for line in lines if line[0] in [3,4,5,6]]
 streets=S.STRtree(roads)
 result=[];checked=defaultdict(list)
 for rec in poi:
  nm,cat,x,z,ad,sub,source,bi=rec
  key=simple(nm)
  if key and cat!='stop' and any(hypot(x-a,z-b)<(800 if source else 120) for a,b in checked[key]):continue
  checked[key].append((x,z))
  pt=S.Point(x/10,z/10)
  candidates=tree.query(pt,predicate='dwithin',distance=16)
  if not len(candidates) or cat in ('stop','park') or sub in ['monument','memorial','artwork','statue','viewpoint','fountain','pedestrian']:
   result.append(rec[:7]+[-1]);continue
  def rank(j):
   b,g=buildings[j];dist=g.distance(pt)
   return dist+(6 if b[1] in ('tank','shed','canopy') and cat!='other' else 0)-(8 if ad and simple(ad)==simple(b[6]) else 0)-(99 if b[0]==bi else 0)
  j=int(min(candidates,key=rank));b,g=buildings[j]
  if g.distance(pt)>9 and b[0]!=bi:result.append(rec[:7]+[-1]);continue
  if not ad or source:rec[4]=b[6] or ad
  # The observed POI location is retained for the map. Project the sign and
  # the entrance to a plausible exterior wall, normally the one facing a road.
  pts=np.array(b[5][0]).reshape(-1,2)/10
  cand=[]
  for k,a in enumerate(pts):
   e=pts[(k+1)%len(pts)]
   size=np.linalg.norm(e-a)
   if size<1.6:continue
   d=(e-a)/size;v=np.array([d[1],-d[0]])
   f=min(size-.8,max(.8,np.dot(np.array([pt.x,pt.y])-a,d)))
   pos=a+d*f
   if g.contains(S.Point(*(pos+v*.45))):v=-v
   if not bi:dist=pt.distance(S.Point(*pos))
   else:dist=0
   r=S.Point(*pos)
   rd=roads[streets.nearest(r)]
   road=nearest_points(rd,r)[0]
   facing=v[0]*(road.x-pos[0])+v[1]*(road.y-pos[1])
   adj=0 if g.exterior.distance(pt)<2 and not bi else (.16 if not bi else 1)
   score=(dist+adj*(min(48,rd.distance(r))+(12 if facing<0 else 0))+max(0,5-size)*.9)
   cand.append([score,k,int(round((f if not bi else size/2)*10))])
  fac=min(cand)[1:] if cand else []
  result.append(rec[:7]+[j]+fac)
 return result

if __name__=='__main__':
 buildings,lines,polys,poi,props,labels,boundary,localities,entrances=collect()
 additional(poi)
 poi=attach(buildings,poi,lines)
 print('places',Counter(o[1] for o in poi),'extra',sum(o[6] for o in poi))
 out={'origin':O,'bounds':[W,N,E,SOUTH],'date':'2026-12-28','buildings':[b for b,g in buildings],'lines':lines,'polys':polys,'places':poi,'props':props,'labels':labels,'boundary':boundary,'localities':localities,'entries':entrances}
 from passages import portals
 out['portals']=portals(out)
 from fence_gaps import fence_gaps
 out['fenceGaps']=fence_gaps(out)
 from route_geometry import repairs
 out['repairs']=repairs(out)
 save('city',out)
