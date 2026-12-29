import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {City,inside,inArea,area,closestOnPath,edge,along} from '../src/geo.js'
const get=k=>gunzipSync(readFileSync('public/data/'+k+'.bin'))
const t=get('terrain')
const city=new City(JSON.parse(get('city')),t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength))
test('city coverage and projection',()=>{
 assert.ok(city.houses.length>36000)
 assert.ok(city.points.length>3000)
 for (const [x,z] of [[0,0],[1067.3,112],[-4500,6214]]){
  let [u,v]=city.world(...city.toLonLat(x,z))
  assert.ok(Math.hypot(u-x,v-z)<1e-6)
 }
 assert.ok(city.height(0,0)>10)
 assert.equal(city.water(...city.world(137.022,50.526)),true)
 assert.equal(city.water(0,0),false)
 assert.ok(city.nearestLine(0,0,50,o=>o.name==='проспект Ленина'))
})
test('building edge facing, spatial index, shop anchors',()=>{
 for (const r of [[0,0,10,0,10,10,0,10],[0,0,0,10,10,10,10,0]]){
  assert.equal(inside(5,5,r),true)
  assert.equal(Math.abs(area(r)),100)
  assert.equal(closestOnPath(5,5,r,true).d,5)
  for(let i=0;i<4;i++){
   const f=edge(r,i)
   assert.equal(inside(...along(f,5,1),r),false)
   assert.equal(inside(...along(f,5,-1),r),true)
  }
 }
 const b=city.houses.find(o=>o.id===-8510485)
 assert.match(b.address,/Ленина, 21/)
 assert.ok(b.stores?.length>0)
 assert.equal(city.blocked(b.x,b.z),true)
 const results=city.areas.query(0,0,1500)
 assert.equal(results.length,new Set(results).size)
 assert.equal(results.length,city.shapes.filter(o=>o.box[0]<=1500&&o.box[2]>=-1500&&o.box[1]<=1500&&o.box[3]>=-1500).length)
})

import {Catalogue,stops,normalized} from '../src/places.js'
import {frontage} from '../src/frontage.js'
import {Obstacles,avoid} from '../src/contacts.js'
import {movePlayer} from '../src/motion.js'
const catalogue=new Catalogue(city)
test('Russian street variants, real signs and shop frontage match',()=>{
  const results=q=>catalogue.search(q,'all',stops[0]).map(r=>r.o)
  assert.equal(normalized('ул. Гагарина, д. 11Б'),'гагарина 11б')
  for(const name of ['пр-т Ленина 21','проспект Ленина, 21','Ленина 21']){
    const hits=results(name)
    assert.equal(hits[0].name,'проспект Ленина, 21')
    assert.ok(hits.some(o=>o.name==='Людмила'))
  }
  assert.equal(results('Пятерочка')[0].name,'Пятёрочка')
  const shop=results('Аптека 25')[0]
  assert.equal(shop.building.address,'проспект Ленина, 34')
  const pose=catalogue.pose(shop),anchor=frontage(shop.building).byItem.get(shop)
  const angle=Math.atan2(anchor.x-pose.x,pose.z-anchor.z)
  assert.ok(Math.cos(angle-pose.yaw)>.99)
})
test('every searchable street, address and business has a safe initial position',()=>{
  let count=0
  for(const o of catalogue.all){
    if(o.type==='district')continue
    const pose=catalogue.pose(o)
    const name=o.name||o.address||o.uid
    assert.ok(pose,String(name))
    for(const k of ['x','z','yaw','pitch','alt'])assert.ok(Number.isFinite(pose[k]),name+' '+k)
    if(!pose.alt){
      assert.ok(city.clearance(pose.x,pose.z,.4),name+' intersects land obstacle')
      assert.ok(city.streetMargin(pose.x,pose.z)>.1,name+' lands on carriageway')
    }
    count++
  }
  assert.ok(count>16000)
})
test('walking, wall sliding, flight and oriented obstacles',()=>{
  const b=city.houses.find(o=>o.id===-8510485)
  const p=b.rings[0],f=edge(p,3),[x,z]=along(f,f.len*.5,2)
  const state={x,z}
  movePlayer(city,state,f.v*3+f.u*2,-f.u*3+f.v*2)
  assert.ok(!city.blocked(state.x,state.z))
  assert.ok(closestOnPath(state.x,state.z,p,true).d>.39)
  movePlayer(city,state,f.v*4,-f.u*4,true)
  assert.ok(city.blocked(state.x,state.z))
  const grid=new Obstacles()
  grid.circle(1,1,.25)
  const result=avoid(1.03,1,grid.at(1,1))
  assert.ok(Math.abs(result[0]-1.585)<.001)
  grid.car({x:20,z:20,yaw:Math.PI*.25,type:0})
  assert.ok(avoid(20,20,grid.at(20,20)))
  assert.equal(avoid(25,25,grid.at(25,25)),null)
})
test('accelerated shoreline containment agrees with direct crossings',()=>{
  const poly=city.shapes.find(o=>o.type==='water'&&o.name==='Амур').rings[0]
  for(let i=0;i<poly.length;i+=48){
    const x=poly[i]+1.64,z=poly[i+1]+.037
    let r=false
    for(let k=0,j=poly.length-2;k<poly.length;j=k,k+=2){
      const X=poly[k],Z=poly[k+1],A=poly[j],B=poly[j+1]
      if((Z>z)!==(B>z)&&x<(A-X)*(z-Z)/(B-Z)+X)r=!r
    }
    assert.equal(inside(x,z,poly),r)
  }
})
test('the highway and railway share the piers and stay above the Amur',()=>{
  const bridge=city.bridge
  assert.ok(bridge.road.elevated&&bridge.rail.elevated)
  assert.ok(bridge.f.len>1400&&bridge.f.len<1500)
  const {f}=bridge
  for(const t of [40,355,620,960,1260,1400]){
    const center=along(f,t,bridge.roadAxis(t))
    assert.ok(city.walkHeight(...center)>24)
    assert.equal(city.water(...center),false)
    assert.equal(city.water(...along(f,t)),false)
    assert.ok(Math.abs(city.walkHeight(...center)-bridge.datum(t))<.1)
  }
  const [x,z]=along(f,630,bridge.roadAxis(630))
  const p={x,z}
  movePlayer(city,p,-f.v*13,f.u*13)
  assert.ok(Math.hypot(x-p.x,z-p.z)<5.2)
  assert.ok(city.walkHeight(p.x,p.z)>24)
  assert.equal(city.water(...along(f,630,31)),true)
})

import {Guide} from '../src/walking.js'
test('a building and its curated view list the same named tenants',()=>{
  const address=catalogue.search('Ленина 21','address',stops[0])[0].o
  const stores=catalogue.tenants(address)
  assert.ok(stores.length>=5)
  assert.deepEqual(catalogue.tenants(stops[0]),stores)
  const business=stores.find(o=>o.name==='Людмила')
  assert.ok(business)
  assert.ok(!catalogue.tenants(business).includes(business))
  assert.ok(catalogue.tenants(business).some(s=>s.note))
  assert.deepEqual(catalogue.tenants(stops[1]),[])
})

test('pedestrian graph respects restrictions, and central walks avoid water and walls',()=>{
  const guide=new Guide(city,catalogue)
  const p=catalogue.pose(stops[0])
  for(const place of stops.filter(o=>!o.height)){
    guide.set(p,place)
    const path=guide.route
    assert.ok(path&&Number.isFinite(path.length),place.key)
    assert.ok(path.length+.4>=Math.hypot(guide.goal.x-p.x,guide.goal.z-p.z))
    for(let i=1;i<path.points.length;i++){
      const a=path.points[i-1],b=path.points[i]
      const n=Math.max(Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2),1)
      for(let j=1;j<=n;j++){
        const k=j/n
        const at={x:a.x*(1-k)+b.x*k,z:a.z*(1-k)+b.z*k}
        assert.equal(city.blocked(at.x,at.z),false,place.key)
        assert.ok(Number.isFinite(guide.follow(at).meters))
      }
    }
    assert.ok(guide.follow(guide.goal).meters<2,place.key)
  }
  assert.ok(guide.graph.nodes>65000&&guide.graph.arcs>145000)
  assert.ok(guide.graph.nodes<=guide.graph.x.length&&guide.graph.arcs<=guide.graph.to.length)
  for(const o of city.ways)if(o.flags&16||o.k>5)assert.equal(guide.graph.ids.has(o),false)
})

test('route follows a detour, falls back to heading in flight and resets on landing',()=>{
  const guide=new Guide(city,catalogue),start=catalogue.pose(stops[0])
  guide.set(start,stops[1])
  const initial=guide.route,other=catalogue.pose(stops[3])
  assert.ok(initial.length>2500&&initial.length<4100)
  guide.follow(other)
  assert.ok(guide.route&&guide.route!==initial)
  const flying={...other,alt:24}
  assert.equal(guide.follow(flying).next,guide.goal)
  assert.equal(guide.route,null)
  guide.follow(other)
  assert.ok(guide.route)
  guide.clear()
  assert.equal(guide.follow(other),null)
})

import {Stroll} from '../src/stroll.js'
import {Itinerary} from '../src/walking.js'
test('a facade tap on the spire keeps the approach on the side facing the square',()=>{
  const facade={x:-8.28,z:52.527},building=city.houses.find(o=>o.id===-8510485)
  const p=catalogue.pose({x:building.x,z:building.z,type:'facade',building,facade})
  assert.ok(Math.hypot(p.x-facade.x,p.z-facade.z)<13)
  assert.ok(city.clearance(p.x,p.z))
  const guide=new Guide(city,catalogue)
  guide.set(catalogue.pose(stops[0]),{x:p.x,z:p.z,pose:p})
  assert.ok(guide.route.length<80)
})
test('walking assistance finds a detour around a parked vehicle without cutting through it',()=>{
  const obstacles=new Obstacles()
  obstacles.rect({x:5,z:0,u:1,v:0},0,0,4.7,2.1)
  obstacles.circle(1,0,.2)
  const flat={clearance:()=>true,streetMargin:()=>1}
  const walk=new Stroll({city:flat,cells:new Map(),traffic:{parked:obstacles}},new Itinerary([{x:0,z:0},{x:14,z:0}]))
  const p={x:0,z:0,yaw:0,pitch:0},dt=.12
  let done=false
  for(let i=0;i<180;i++){
    const step=walk.step(p,dt,false,false)
    assert.ok(step)
    if(step.done){done=true;break}
    p.x+=dt*step.x;p.z+=dt*step.z
    assert.ok(!avoid(p.x,p.z,obstacles.at(p.x,p.z),.33))
  }
  assert.ok(done&&Math.hypot(p.x-14,p.z)<.5)
})
test('assisted walks reach every ground-level view from Lenin Square',()=>{
  const guide=new Guide(city,catalogue),world={city,cells:new Map(),traffic:{}}
  for(const stop of stops.slice(1).filter(o=>!o.height)){
    const p=catalogue.pose(stops[0])
    guide.set(p,stop)
    const walk=new Stroll(world,guide.route)
    let done=false
    for(let i=0;i<26000;i++){
      const dt=i%2?.141:.181
      const step=walk.step(p,dt,i%7!==0,false)
      assert.ok(step,stop.key)
      if(step.done){done=true;break}
      movePlayer(city,p,dt*step.x,dt*step.z,false,world)
      assert.equal(city.blocked(p.x,p.z),false,stop.key)
    }
    assert.ok(done&&Math.hypot(p.x-guide.goal.x,p.z-guide.goal.z)<2.8,stop.key)
  }
})
test('shared building outlines and identical street names in adjacent towns stay distinct',()=>{
 const list=catalogue.search('Красногвардейская 35','address',stops[0]).map(r=>r.o)
 const a=list[0],b=list.find(o=>o.address==='Хурба')
 assert.equal(a.building.id,-27972141)
 assert.ok(a.building.siblings.length>=2)
 assert.equal(a.address,'Комсомольск-на-Амуре')
 assert.ok(b)
 const p=catalogue.pose(a),q=catalogue.pose(b)
 assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>10000)
 assert.ok(catalogue.tenants(a).some(t=>t.name==='Дом Культуры Строителей'))
})

import {readCoordinates,formatCoordinates} from '../src/coordinates.js'
test('a pasted point or long map link resolves locally in either coordinate order',()=>{
 const center=[137.008,50.55]
 for(const q of ['50.55, 137.008','137.008° 50.55°','50,55 137,008','137,008; 50,55',
     'https://yandex.ru/maps/?ll=136.883%2C50.6&whatshere%5Bpoint%5D=137.008%2C50.55',
     'https://www.google.com/maps/@50.55,137.008,18z',
     'https://www.google.com/maps/place/test/@50.54,136.98,15z/data=!3d50.55!4d137.008',
     'https://2gis.ru/komsomolsk?m=137.008%2C50.55%2F17','geo:50.55,137.008']){
   assert.deepEqual(readCoordinates(q),center,q)
   const results=catalogue.search(q,'hot',stops[0])
   assert.equal(results.length,1)
   const o=results[0].o
   assert.equal(o.type,'pin')
   assert.ok(Math.hypot(o.x,o.z)<.00001)
   assert.equal(formatCoordinates(city,o),'50.550000, 137.008000')
 }
 for(const q of ['Ленина, 21','1, 21','21/3','50 лет Октября, 35',' ','12.6, 451','https://bad/%xx'])assert.equal(readCoordinates(q),null)
 assert.equal(catalogue.search('55.75, 37.61','hot',stops[0]).length,0)
})
test('coordinates inside a house show the address and a usable approach',()=>{
 const b=city.houses.find(o=>o.id===-8510485)
 const q=formatCoordinates(city,b)
 const o=catalogue.search(q,'all',stops[0])[0].o
 assert.equal(o.building,b)
 assert.match(o.name,/Ленина, 21/)
 const p=catalogue.pose(o)
 assert.ok(p&&!city.blocked(p.x,p.z))
 assert.ok(Math.hypot(p.x-b.x,p.z-b.z)<120)
})
test('seasonal vegetation samples keep the river, paved squares and forest distinct',()=>{
  for(const [x,z] of [[-20,34],[280,1640],[1852,3240]]){
    assert.ok(city.vegetation(x,z)<.14)
    assert.ok(city.vegetation(x,z,true)<.1)
  }
  assert.equal(city.getCover(1852,3240),80)
  for(const [x,z] of [[204,104],[2203,-1966],[-8100,-4050]]){
    assert.ok(city.vegetation(x,z)>.65)
    assert.ok(city.vegetation(x,z,true)>.61)
  }
  assert.equal(city.cover.length,2688*3072)
  assert.equal(city.cx,2688)
  assert.equal(city.cz,3072)
  assert.equal(city.coverScale,3/32)
  for(const p of city.cover)if(p!==255&&(p>>4)>12)assert.fail('vegetation packing')
  for(const woody of [true,false]){
    const mean=(city.vegetation(-16/3,0,woody)+city.vegetation(16/3,0,woody))*.5
    assert.ok(Math.abs(mean-city.vegetation(0,0,woody))<1e-8)
  }
})

test('the conifer grove at the House of Youth and the mixed woodland at Silinka are distinct',async()=>{
  const {plantingAreas}=await import('../src/planting.js')
  const cover=(x,z)=>plantingAreas(city.areas.at(x,z))(x,z)
  assert.equal(cover(1385,1850).type,'needleleaved')
  assert.equal(cover(2203,-1966).type,'mixed')
  assert.ok(city.vegetation(2203,-1966,true)>.61)
})

test('surveyed entrances are projected onto the correct walls and retail bays leave room for stairwells',async()=>{
  const {measuredDoor,doorRef}=await import('../src/entries.js')
  const {frontage}=await import('../src/frontage.js')
  assert.ok(city.entries.length>=1248)
  let numbers=0
  for(const e of city.entries){
    assert.ok(e.gap<.21,e.o.address)
    const door=measuredDoor(e.o,e.f).find(q=>q.e===e&&q.draw)
    assert.ok(door)
    assert.ok(door.t>=0&&door.t<=e.f.len)
    if(!doorRef(e))continue
    numbers++
    for(const shop of frontage(e.o).sides.get(e.index)||[]){
      if(shop.w)assert.ok(Math.abs(shop.t-door.t)>=shop.w*.5+door.half,e.o.address)
    }
  }
  assert.ok(numbers>=1042)
  const long=city.houses.find(o=>o.id===71869414)
  assert.deepEqual(long.entries.filter(doorRef).map(d=>Number(d.ref)).sort((a,b)=>a-b),
    Array.from({length:16},(_,i)=>i+1))
})

test('all covered streets can be walked along the mapped centreline',()=>{
  assert.equal(city.portals.length,38)
  assert.equal(new Set(city.portals.map(q=>q.o)).size,31)
  for(const gate of city.portals){
    const p=gate.road.p
    const state={x:p[0],z:p[1],alt:0}
    for(let j=2;j<p.length;j+=2){
      movePlayer(city,state,p[j]-state.x,p[j+1]-state.z)
      assert.ok(Math.hypot(state.x-p[j],state.z-p[j+1])<.1,gate.o.address)
    }
  }
})

test('covered alleys are visually open at eye height across all three levels of detail',async()=>{
  const {CellBatch,WorkBuffers}=await import('../src/stream-buffer.js')
  const work=new WorkBuffers()
  const {building}=await import('../src/buildings.js')
  const {specialBuildings}=await import('../src/landmarks.js')
  const {pierce}=await import('../src/passages.js')
  const {Raycaster,MeshBasicMaterial,DoubleSide,Vector3}=await import('three')
  const uv=()=>[0,0,1,1]
  const g={lettering:{get:uv,label:uv,icon:uv,decal:uv}}
  for(const o of new Set(city.portals.map(q=>q.o)))for(let lod=0;lod<3;lod++){
    const b=new CellBatch(work)
    if(specialBuildings.has(o.id))specialBuildings.get(o.id)(b,g,city,o,lod)
    else building(b,g,city,o,lod)
    pierce(b,g,city,o,lod,0)
    const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}))
    for(const slot of o.portals){
      const p=slot.road.p
      for(let i=2;i<p.length;i+=2){
        const from=new Vector3(p[i-2],city.height(p[i-2],p[i-1])+1.668,p[i-1])
        const to=new Vector3(p[i],city.height(p[i],p[i+1])+1.668,p[i+1])
        const dir=to.clone().sub(from).normalize()
        for(const f of [-.36,0,.36]){
          const start=from.clone().add(new Vector3(-dir.z,0,dir.x).multiplyScalar(slot.width*f))
          const r=new Raycaster(start.addScaledVector(dir,-.315),dir,0,from.distanceTo(to)+.613)
          assert.equal(r.intersectObject(mesh).length,0,o.address+' / '+slot.road.id)
        }
      }
    }
    mesh.geometry.dispose();mesh.material.dispose()
  }
})

test('street crossing nodes and marked ways share a single aligned deck',async()=>{
  const {crossings,rampHeight}=await import('../src/crossings.js')
  const {list,grid}=crossings(city)
  assert.ok(list.length>=600)
  assert.equal(list.filter(q=>!q.paint).length,11)
  assert.ok(list.filter(q=>q.tactile).length>=6)
  assert.equal(list.filter(q=>q.yellow).length,2)
  assert.equal(city.raised.length,11)
  const junction=grid.query(871,620,19).filter(q=>q.table)
  assert.equal(junction.length,4)
  for(const q of junction){
    assert.ok(rampHeight(q,q.x,q.z)>.08)
    assert.equal(rampHeight(q,...along(q,4)),0)
    assert.equal(rampHeight(q,...along(q,0,q.width)),0)
    const parallel=grid.query(q.x,q.z,3).filter(a=>Math.abs(a.u*q.u+a.v*q.v)>.92)
    assert.equal(parallel.length,1)
  }
})

test('stop markers, surveyed shelters and boarding pads follow the traffic edge',async()=>{
 const {platform}=await import('../src/platform.js')
 let stops=0,canopies=0,benches=0,inside=0
 for(const p of city.objects){
   if(p.type!=='bus_stop')continue
   const f=platform(city,p)
   if(!f){
     assert.ok(!city.clearance(p.x,p.z,.01),p.name)
     inside++
     continue
   }
   assert.equal(platform(city,p),f)
   assert.ok(Math.abs(Math.hypot(f.u,f.v)-1)<1e-5,p.name)
   assert.equal(f.canopy,p.tags?.shelter==='yes')
   assert.equal(f.tactile,p.tags?.tactile_paving==='yes')
   assert.equal(f.bench,p.tags?.bench==='yes')
   assert.equal(f.bin,p.tags?.bin==='yes')
   assert.ok(city.streetMargin(f.x,f.z)>.41)
   if(f.canopy){
     for(const a of [-2.32,0,2.32]){
       const [x,z]=along(f,a)
       assert.ok(city.clearance(x,z,1.25)&&city.streetMargin(x,z)>1.25,p.name)
     }
     canopies++
   }
   if(f.bench)benches++
   if(p.id===299)assert.ok(f.v<-.93&&!f.canopy&&f.bench)
   if(p.id===83)assert.ok(f.curved&&f.tactile)
   if(p.id===69)assert.ok(f.canopy&&!f.curved)
   stops++
 }
 assert.deepEqual([stops,inside,canopies,benches],[494,1,162,72])
})

test('cinema doors and entrance steps rise continuously even across cell boundaries',async()=>{
 const {specialBuildings}=await import('../src/landmarks.js')
 const {Obstacles,stepHeight}=await import('../src/contacts.js')
 const {Batch}=await import('../src/mesh.js')
 const b=new Batch(),uv=()=>[0,0,1,1]
 const g={lettering:{get:uv,label:uv,icon:uv,decal:uv}}
 const o=city.houses.find(o=>o.id===481364351)
 b.contacts=new Obstacles()
 specialBuildings.get(o.id)(b,g,city,o,0)
 const world={cells:new Map([['near',{}],['foyer',{contacts:b.contacts}]])}
 const f=edge(o.rings[0],2)
 const floor=d=>{
   const [x,z]=along(f,f.len*.5,d)
   return stepHeight(world,x,z,city.height(x,z))
 }
 assert.ok(b.v.every(isFinite))
 assert.ok(floor(.86)-floor(4)>.71)
 let prev=floor(4)
 for(let d=3.98;d>.43;d-=.02){
   const h=floor(d)
   assert.ok(Math.abs(h-prev)<.023)
   prev=h
 }
 const [x,z]=along(f,-2,.67)
 assert.equal(stepHeight(world,x,z,12),12)
 world.cells.clear()
 assert.ok(floor(.86)-floor(4)<.06)
})

test('allotment models follow recorded land use and preserve the way to the door',async()=>{
 const {garden,residence}=await import('../src/yards.js')
 const {beds}=await import('../src/allotments.js')
 const {closest,inArea}=await import('../src/geo.js')
 let planted=0
 const summer=city.houses.filter(o=>o.annex==='dacha')
 assert.ok(summer.length>10500)
 for(let i=0;i<summer.length;i+=34){
   const o=summer[i]
   assert.ok(city.areas.at(o.x,o.z).some(a=>a.type==='allotments'&&inArea(o.x,o.z,a)))
   assert.ok(!o.tags?.building)
   if(!residence(o))continue
   const q=garden(city,o)
   if(!q.f)continue
   for(const a of beds(city,o,q)){
     const [x,z]=along(q.f,a.t,a.d)
     assert.ok(closest(x,z,...along(q.f,q.walk),...q.doorPoint).d>1.45)
     assert.ok(city.clearance(x,z,.8))
     planted++
   }
 }
 assert.ok(planted>100)
})

test('garage roofs follow concave perimeters without spanning open courtyards',async()=>{
 const {garages}=await import('../src/garage.js')
 const {lockups}=await import('../src/garage-plan.js')
 const {M,Batch}=await import('../src/mesh.js')
 let tested=0,bays=0
 for(const o of city.houses){
   if(o.annex!=='garage')continue
   const b=new Batch()
   garages(b,city,o,2)
   let cover=0
   for(let j=0;j<b.i.length;j+=3){
     const m=b.c[b.i[j]*4+3]
     if(m!==M.felt&&m!==M.tin)continue
     const A=b.i[j]*8,B=b.i[j+1]*8,C=b.i[j+2]*8
     const x=b.v[A],z=b.v[A+2],x1=b.v[B],z1=b.v[B+2],x2=b.v[C],z2=b.v[C+2]
     const a=Math.abs((x1-x)*(z2-z)-(z1-z)*(x2-x))*.5
     if(a>.0001)assert.ok(inside((x+x1+x2)/3,(z+z1+z2)/3,o.rings[0]),'roof escapes '+o.id)
     cover+=a
   }
   const expected=Math.abs(area(o.rings[0]))-o.rings.slice(1).reduce((s,p)=>s+Math.abs(area(p)),0)
   assert.ok(Math.abs(cover-expected)<.025,'roof '+o.id+' covers '+cover.toFixed(3)+' vs '+expected.toFixed(3))
   for(const side of lockups(city,o)){
     for(const bay of side.bays){
       const [x,z]=along(side.f,bay.t,1.32)
       assert.ok(city.clearance(x,z,.81))
       bays++
     }
   }
   tested++
 }
 assert.ok(tested>=1400&&bays>30000)
})
test('the approach faces the real corner shopfront even for an adjoining OSM part',()=>{
  const front=city.houses.find(o=>o.id===-8510485)
  const wing=front.returnShop
  assert.equal(wing.name,'Винлаб')
  for(const name of ['STATUS','МЕТОД','Винлаб']){
    const shop=name===wing.name?wing:front.stores.find(o=>o.name===name)
    const p=catalogue.pose(shop),q=frontage(shop.building).byItem.get(shop)
    assert.ok(q)
    const range=Math.hypot(q.x-p.x,q.z-p.z)
    assert.ok(range>3&&range<11)
    assert.ok(Math.cos(Math.atan2(q.x-p.x,p.z-q.z)-p.yaw)>.98)
    if(shop===wing)assert.ok(Math.hypot(q.x-2.77,q.z-60.68)<.04)
    else assert.ok(shop.note)
  }
  for(const name of ['Людмила','Букет','Банк Уссури']){
    const mapped=front.stores.find(o=>o.name===name)
    assert.ok(mapped.note)
    assert.equal(frontage(front).byItem.has(mapped),false)
  }
})
test('inferred entrances leave survey points intact and approaches meet existing ways',async()=>{
  const {inferredBays}=await import('../src/door-sides.js')
  const {inferredApproaches}=await import('../src/approaches.js')
  let buildings=0,aprons=0,connections=0
  for(const o of city.houses){
    if(o.type!=='block')continue
    if(o.entries){
      assert.equal(inferredBays(city,o).size,0)
      assert.equal(inferredApproaches(city,o).length,0)
      continue
    }
    const paths=inferredApproaches(city,o)
    if(!paths.length)continue
    buildings++
    assert.equal(inferredApproaches(city,o),paths)
    for(const q of paths){
      aprons++
      assert.ok(q.t>0&&q.t<q.f.len&&!city.blocked(q.u,q.v))
      if(!q.way)continue
      connections++
      assert.ok(q.way.k<=2&&closestOnPath(q.a,q.b,q.way.p).d<.01)
      assert.ok(Math.hypot(q.a-q.u,q.b-q.v)<12.55)
      for(let j=0;j<=8;j++){
        const x=q.u+(q.a-q.u)*j/8,z=q.v+(q.b-q.v)*j/8
        assert.ok(!city.water(x,z))
        assert.ok(!city.buildings.at(x,z).some(b=>b.type!=='canopy'&&b.base<2&&inArea(x,z,b)))
      }
    }
  }
  assert.ok(buildings>1580&&aprons>4800&&aprons<6500&&connections>3500)
})
test('real survey wall materials are selected before generic variants',async()=>{
  const {elevationMaterial}=await import('../src/masonry.js')
  const {M}=await import('../src/mesh.js')
  for(const [mat,kind] of [['glass',M.curtainWall],['ceramic',M.ceramic],['concrete',M.precast],['metal',M.metalSkin],['plaster',M.stucco]]){
    const o=city.houses.find(o=>o.mat===mat)
    assert.equal(elevationMaterial(o,M.plaster),kind)
  }
})

test('river station has two walkable levels and four mapped stair descents',async()=>{
 const {riverTerminal}=await import('../src/terminal.js')
 const {quay,crest,foreshore,flights}=await import('../src/quay-profile.js')
 const {gallery,galleryHeight}=await import('../src/gallery.js')
 const {Batch,local}=await import('../src/mesh.js')
 const {Obstacles,stepHeight}=await import('../src/contacts.js')
 const {movePlayer}=await import('../src/motion.js')
 const o=city.houses.find(o=>o.id===74446283)
 const b=new Batch()
 b.contacts=new Obstacles()
 riverTerminal(b,{lettering:{get:()=>[0,0,1,1]}},city,o,0)
 const cell={contacts:b.contacts}
 const world={cells:new Map([['7:11',cell]]),traffic:{}}
 assert.ok(b.v.every(isFinite))
 for(const [a,i,c,j] of flights){
   const ends=[along(quay,a,i),along(quay,c,j)]
   for(const [x,z] of ends)assert.ok(city.nearestLine(x,z,1,q=>q.tags?.highway==='steps'))
   let prev=crest+.21
   for(let k=0;k<=100;k++){
     const [x,z]=along(quay,a+(c-a)*k*.01,i+(j-i)*k*.01)
     const h=stepHeight(world,x,z,city.walkHeight(x,z))
     assert.ok(h<=prev+.021&&h>=prev-.157)
     prev=h
   }
   assert.ok(Math.abs(foreshore-prev)<.082)
 }
 const f=local(quay,0,-10.51,-1,0)
 const {start,end,lane,flight,landing,height}=gallery
 const low=start-2*flight-landing,high=end+2*flight+landing
 for(const sign of [-1,1]){
   const [x,z]=along(f,sign===1?low-.57:high+.57,lane)
   const p={x,z},step=sign*.12
   let last=crest,max=crest
   for(let k=0;k<Math.floor((high-low+1.14)/.12);k++){
     movePlayer(city,p,f.u*step,f.v*step,false,world)
     const h=p.gallery?galleryHeight(p.x,p.z):city.walkHeight(p.x,p.z)
     assert.ok(Math.abs(last-h)<.12)
     last=h;max=Math.max(max,h)
   }
   assert.ok(!p.gallery)
   assert.ok(max>=crest+height)
   assert.ok(Math.hypot(p.x-x,p.z-z)>high-low+.62)
 }
 const [x,z]=along(f,.37,9.52)
 const p={x,z}
 for(let k=0;k<38;k++){
   movePlayer(city,p,f.v*.173,-f.u*.173,false,world)
   assert.ok(!p.gallery)
 }
 assert.ok(Math.hypot(p.x-x,p.z-z)>5.6)
})

test('summer lake surfaces are level in open water and seasonal bank data align to the DEM',()=>{
  assert.equal(city.banks.length,city.elev.length)
  let active=0,wet=0,clear=0
  for(const q of city.banks){
    if(q)active++
    if(q>>4>=12)wet++
    if((q&15)>10)clear++
  }
  assert.ok(active>200000&&wet>30000&&clear>1900)
  for(const [x,z] of [[504,2713],[773,3641],[-7210,110],[15870,-11096]]){
    const u=Math.floor((x+12288)/16),v=Math.floor((z+17408)/16)
    assert.equal(city.waterCycle(u*16-12288,v*16-17408),city.banks[v*city.nx+u])
  }
  for(const name of ['Мылка','Хорпы','Рудниковское','озеро Пивань','Галичное']){
    const o=city.shapes.filter(o=>o.type==='water'&&o.name===name)
      .sort((a,b)=>Math.abs(area(b.rings[0]))-Math.abs(area(a.rings[0])))[0]
    const heights=[]
    for(let x=o.box[0]+37;x<o.box[2]-37;x+=61)for(let z=o.box[1]+37;z<o.box[3]-37;z+=61){
      if(!inArea(x,z,o)||!inArea(x-34,z,o)||!inArea(x+34,z,o)||!inArea(x,z+34,o)||!inArea(x,z-34,o))continue
      heights.push(city.height(x,z))
    }
    heights.sort((u,v)=>u-v)
    assert.ok(heights.length>55&&heights[Math.floor(heights.length*.97)]-heights[Math.floor(heights.length*.03)]<.11,name)
  }
})

test('the eastern quay keeps its steps and accessible walks connected',async()=>{
 const {tiers}=await import('../src/terraces.js')
 const {recreation}=await import('../src/river-sport.js')
 const {quay}=await import('../src/quay-profile.js')
 const {descents,ramps}=await import('../src/terrace-grade.js')
 const {Batch,local}=await import('../src/mesh.js')
 const {Obstacles,collide,stepHeight}=await import('../src/contacts.js')
 const world={city,cells:new Map(),traffic:{}}
 for(let i=7;i<=10;i++)for(let j=9;j<=12;j++){
   const b=new Batch(),data={x:i*192,z:j*192}
   b.contacts=new Obstacles()
   tiers(b,data,0)
   recreation(b,city,data,0)
   if(b.count){
     assert.ok(b.v.every(isFinite))
     assert.ok(!b.panes||b.panes.v.every(isFinite))
     world.cells.set(i+':'+j,{contacts:b.contacts})
   }
 }
 assert.equal(descents.length,10)
 for(const s of descents.concat(ramps)){
   const f=local(quay,s.t,s.d,s.u,s.v)
   let prev=s.hi+.19
   for(let j=0;j<=100;j++){
     const [x,z]=along(f,0,s.len*j*.01)
     if(!j||j===100)assert.ok(city.nearestLine(x,z,1.31,l=>l.tags?.highway===(ramps.includes(s)?'pedestrian':'steps')))
     const h=stepHeight(world,x,z,city.walkHeight(x,z))
     assert.ok(h<=prev+.025&&h>=prev-.245,'inconsistent stair rise at '+[s.t,j,h,prev])
     assert.ok(!collide(world,x,z))
     assert.ok(!city.water(x,z))
     prev=h
   }
   assert.ok(Math.abs(prev-s.lo)<.09)
 }
})

test('the skate park, beach nets, exercise equipment and round fountain follow the mapped sites',async()=>{
 const {courtAxes,exercise}=await import('../src/river-sport.js')
 const {fountainFrame}=await import('../src/fountain.js')
 const {fountain,sandCourts,skate,fitness}=await import('../src/esplanade-data.js')
 const {quay,depth,longitudinal}=await import('../src/quay-profile.js')
 const {waterfront}=await import('../src/quayside.js')
 for(const p of sandCourts.concat(skate)){
   const [f,w,d]=courtAxes(p)
   assert.ok(w>23&&d>11)
   assert.ok(inside(longitudinal(f.x,f.z),depth(f.x,f.z),p))
   for(const a of [-1,0,1])for(const i of [-1,0,1]){
     const [x,z]=along(f,a*w*.481,i*d*.481)
     assert.ok(Math.abs(city.height(x,z)-3.5)<.087)
   }
 }
 for(const [t,d] of exercise){
   assert.ok(fitness.some(p=>inside(t,d,p)))
   assert.ok(!city.water(...along(quay,t,d)))
 }
 for(let i=0;i<fountain[0].length;i+=2){
    const p=along(quay,fountain[0][i],fountain[0][i+1])
    assert.ok(Math.abs(Math.hypot(fountainFrame.x-p[0],fountainFrame.z-p[1])-16.11)<.24)
    assert.ok(Math.abs(city.height(...p)-7.02)<.041)
 }
 const barriers=city.lines.query(1267,2172,1190).filter(p=>p.tags?.barrier==='cable_barrier')
 assert.equal(barriers.length,17)
 assert.ok(barriers.every(waterfront))
})

test('rotunda deck and curved steps have no gaps between the eight spans',async()=>{
 const {Batch}=await import('../src/mesh.js')
 const {Obstacles,stepHeight}=await import('../src/contacts.js')
 const {rib,rotunda}=await import('../src/rotunda.js')
 const b=new Batch()
 b.contacts=new Obstacles()
 rotunda(b,true)
 const world={cells:new Map([['9:10',{contacts:b.contacts}]])}
 const level=(f,d)=>{
   const [x,z]=along(f,0,d)
   return stepHeight(world,x,z,city.walkHeight(x,z))
 }
 for(let i=2;i<=198;i++){
    const f=rib(i/200)
    for(const d of [.3,1.31,1.94])assert.ok(Math.abs(level(f,d)-8.779)<.01)
 }
 for(const i of [1,2,3,4,5,6,7]){
    const f=rib(i/8)
    let h=8.25
    for(let j=0;j<=60;j++){
      const v=level(f,(j-50)*.033)
      assert.ok(v>=h-.001&&v<h+.045)
      h=v
    }
 }
})

import {lakeDatum} from '../src/basins.js'
test('the extended lake meshes preserve modeled levels and skip variable watercourses',()=>{
 const water=city.shapes.filter(o=>o.type==='water')
 const level=name=>lakeDatum(city,water.find(o=>o.name===name))
 assert.equal(level('Мылка'),2.2)
 assert.equal(level('Хорпы'),2)
 assert.equal(level('Амур'),undefined)
 assert.equal(lakeDatum(city,water.find(o=>o.id===-5796287)),undefined)
})

import {Batch,M} from '../src/mesh.js'
import {stepHeight} from '../src/contacts.js'
import {station} from '../src/station.js'
import {stationFountain} from '../src/station-well.js'
import {courtyardFurniture} from '../src/station-square.js'
import {stationWell,wellRadius,hallT,hallW,frontStation,platformCoordinates,stationLevel} from '../src/station-frame.js'
import {flowerbeds} from '../src/flowerbeds.js'
import {troughs} from '../src/planters.js'
import {blossom} from '../src/bloom.js'

const dry={
  save(){},translate(){},rotate(){},scale(){},fillRect(){},restore(){},
  createRadialGradient(){return {addColorStop(){}}}
}
const letterbox={lettering:{get(){return [0,0,1,1]},label(){return [0,0,1,1]}}}
test('station and clock hall follow both mapped outlines and the steps meet the landing',()=>{
  const shell=city.houses.find(o=>o.id===71277726)
  const hall=city.houses.find(o=>o.id===255380919)
  function extents(o){
    const p=o.rings[0],x=[],z=[]
    for(let i=0;i<p.length;i+=2){
      const [t,d]=platformCoordinates(p[i],p[i+1])
      x.push(t);z.push(d)
    }
    return [Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]
  }
  for(const [o,w,offset] of [[shell,66.32,0],[hall,hallW,hallT]]){
    const [a,b,c,d]=extents(o)
    assert.ok(Math.abs(a-offset+w/2)<.16&&Math.abs(b-offset-w/2)<.16)
    assert.ok(Math.abs(c+11.9)<.1&&Math.abs(d-11.9)<.1)
  }
  const b=new Batch()
  b.contacts=new Obstacles()
  station(b,letterbox,city,shell)
  assert.ok(b.count>2500&&b.v.every(Number.isFinite))
  const world={cells:new Map([[0,b]])}
  const ground=city.height(shell.x,shell.z)
  let previous=ground
  for(let i=50;i>1;i--){
    const [x,z]=along(frontStation,0,i*.1)
    const h=stepHeight(world,x,z,ground)
    assert.ok(h>=previous-.001&&h<previous+.054)
    previous=h
  }
  assert.ok(Math.abs(previous-ground-1.084)<.001)
})
test('station basin is on the surveyed point, with a clear walk around the parapet',()=>{
  const f=stationWell,b=new Batch()
  const data={x:-1344,z:-192}
  const surveyed=city.props.query(f.x,f.z,2).find(p=>p.type==='fountain')
  assert.ok(Math.hypot(surveyed.x-f.x,surveyed.z-f.z)<.001)
  b.contacts=new Obstacles()
  for(const x of [-1344,-1152]){
    stationFountain(b,letterbox,city,{...data,x},0)
    courtyardFurniture(b,city,{...data,x},0,dry)
  }
  assert.ok(b.basin.count===216&&b.basin.c[3]===M.pool)
  for(let i=1;i<b.basin.v.length;i+=8)assert.equal(b.basin.v[i],stationLevel(city))
  const free=(x,z)=>!avoid(x,z,b.contacts.at(x,z))
  assert.ok(!free(f.x,f.z))
  const q=stops.find(o=>o.key==='rail')
  assert.ok(free(q.x,q.z))
  for(let i=0;i<180;i++){
    const a=2*Math.PI*i/180
    for(const d of [wellRadius+.5,9,10,11])assert.ok(free(...along(f,d*Math.sin(a),d*Math.cos(a))))
  }
  assert.equal(b.lamps.length,14)
})
test('flowerbed, exposed stones and planters use the mapped shapes',()=>{
  assert.equal(troughs.length,4)
  const garden=city.shapes.find(o=>o.id===1520395442)
  assert.equal(city.props.query(garden.x,garden.z,22).filter(o=>o.type==='shrub'&&inArea(o.x,o.z,garden)).length,39)
  const rock=city.shapes.find(o=>o.id===1563941186)
  const habitat=new Uint8Array(384*384)
  for(const o of [garden,rock]){
    const x=Math.round(o.x/192)*192,z=Math.round(o.z/192)*192
    const data={x,z,areas:[o]},b=new Batch()
    habitat.fill(1)
    const blooms=flowerbeds(b,city,data,0,dry,habitat)
    assert.ok(b.count>1000&&b.v.every(Number.isFinite))
    assert.ok(blooms?.length>10&&blooms.every(([a,c])=>inArea(a,c,o)))
    if(o===rock){
      habitat.fill(8)
      const block=new Batch()
      assert.equal(flowerbeds(block,city,data,0,dry,habitat),null)
      assert.equal(block.count,0)
    }
  }
  for(const v of [0,1]){
    const g=blossom(v)
    assert.ok(g.index.count>180&&g.index.count<500)
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    g.dispose()
  }
})

import {labourStele,shaft} from '../src/stele.js'
import {baseHeight as surveyDatum} from '../src/road-profile.js'
test('steel memorial preserves height, circular walkway and the view from the park entrance',()=>{
  const props=city.props.query(shaft.x,shaft.z,2)
  const o=props.find(o=>o.name==='Город трудовой доблести')
  assert.ok(Math.hypot(o.x-shaft.x,o.z-shaft.z)<.01)
  assert.equal(o.h,25.8)
  const ring=city.lines.query(o.x,o.z,2).find(w=>w.k===0&&w.p.length===40&&w.p[0]===w.p.at(-2))
  assert.ok(ring)
  const b=new Batch()
  b.contacts=new Obstacles()
  labourStele(b,letterbox,city,{x:-768,z:768,props},0,dry)
  assert.ok(b.count>1000&&b.v.every(Number.isFinite))
  const y=surveyDatum(city,o.x,o.z)
  const high=Math.max(...b.v.filter((v,i)=>i%8===1))
  assert.ok(Math.abs(high-y-o.h)<.009)
  const free=(x,z)=>!avoid(x,z,b.contacts.at(x,z))
  assert.ok(!free(o.x,o.z))
  const p=ring.p
  for(let i=2;i<p.length;i+=2)for(let f=0;f<=1;f+=.05){
    const x=p[i-2]+(p[i]-p[i-2])*f,z=p[i-1]+(p[i+1]-p[i-1])*f
    assert.ok(free(x,z),'Blocked at '+x+', '+z)
  }
  for(const s of [-1,1])for(let t=2;t<=13;t+=.1)assert.ok(free(...along(shaft,0,s*t)))
  const pose=catalogue.pose(city.points.find(o=>o.name==='Город трудовой доблести'))
  assert.ok(free(pose.x,pose.z)&&Math.hypot(pose.x-o.x,pose.z-o.z)>20)
  assert.ok(Math.abs((pose.yaw-Math.atan2(o.x-pose.x,pose.z-o.z))%(2*Math.PI))<.092)
})

import {outerBlock,selectHouses} from '../src/horizon.js'
import {Frustum,Plane,Vector3} from 'three'
test('a skyline block never duplicates a live owner, and restores indices after a turn',()=>{
 const mesh=outerBlock(city,null,0,0)
 const {spans}=mesh.userData,geo=mesh.geometry
 const start=geo.index.array.slice()
 assert.ok(spans.length>13)
 assert.equal(spans[0].first,0)
 assert.equal(spans.at(-1).end,start.length)
 const live=new Set(spans.map(({key})=>key))
 selectHouses(mesh,live)
 assert.equal(mesh.visible,false)
 assert.equal(geo.drawRange.count,0)
 live.delete(spans[3].key)
 selectHouses(mesh,live)
 const {first,end}=spans[3]
 assert.equal(geo.drawRange.count,end-first)
 assert.deepEqual(geo.index.array.subarray(0,end-first),start.subarray(first,end))
 const plane=new Plane(new Vector3(1,0,0),-505)
 const view=new Frustum(plane,plane,plane,plane,plane,plane)
 live.clear()
 selectHouses(mesh,live,view)
 const n=geo.drawRange.count
 assert.ok(n>0&&n<start.length)
 const stamp=geo.index.version
 selectHouses(mesh,live,view)
 assert.equal(geo.index.version,stamp)
 selectHouses(mesh,live)
 assert.equal(geo.drawRange.count,start.length)
 assert.deepEqual(geo.index.array,start)
 mesh.geometry.dispose()
})

test('pedestrian multipolygons retain the forecourt, planted islands and covered ways',()=>{
 const plaza=city.shapes.find(o=>o.id===-5609401)
 assert.equal(plaza.type,'plaza')
 assert.equal(plaza.rings.length,8)
 assert.ok(inArea(321,1613,plaza))
 for(const [x,z] of [[307,1589],[345,1632],[215,1626]])assert.equal(inArea(x,z,plaza),false)
 for(const id of [-5926877,-4103849])assert.ok(city.shapes.some(s=>s.id===id&&s.rings.length>2&&s.type==='plaza'))
})

import {stoneBasin,theatreBasins} from '../src/built-water.js'
import {pumpLocations,rimFrames} from '../src/square-basins.js'
test('fountain walls close at bends and use surveyed pump sites at the theatre',()=>{
 const bowls=city.shapes.filter(stoneBasin)
 assert.equal(bowls.length,7)
 const locations=[]
 for(const o of bowls){
  const frames=rimFrames(o.rings[0])
  for(let i=0;i<frames.length;i++){
   const a=frames[i],b=frames[(i+1)%frames.length]
   for(const d of [-.176,.199,.472]){
    const [x,z]=along(a,a.len+a.skew1*d,d),[u,v]=along(b,b.skew0*d,d)
    assert.ok(Math.hypot(u-x,v-z)<1e-6)
   }
  }
  for(const p of pumpLocations(city,o)){
   assert.equal(inArea(p.x,p.z,o),true)
   if(o.id===theatreBasins)locations.push(p)
  }
 }
 assert.equal(locations.length,3)
 assert.ok(locations.every(f=>f.type==='fountain'))
})
test('a square is distinct from a street of the same name and the theatre approaches the public entrance',()=>{
 const first=q=>catalogue.search(q,'all',stops[0])[0].o
 for(const name of ['площадь Ленина','площадь Юности','площадь Гагарина','площадь Макарова']){
   const o=first(name)
   assert.equal(o.name.toLowerCase(),name.toLowerCase())
   assert.equal(o.sub,'pedestrian')
   assert.ok(city.areas.at(o.x,o.z).some(a=>a.type==='plaza'&&inArea(o.x,o.z,a)))
 }
 assert.equal(first('Бульвар Юности').type,'street')
 assert.equal(first('улица Гагарина').type,'street')
 assert.equal(first('Театральная площадь').key,'drama')
 const view=catalogue.pose(first('проспект Первостроителей 11'))
 assert.deepEqual(view,catalogue.pose(first('Драматический театр Комсомольска-на-Амуре')))
 assert.ok(Math.hypot(view.x-321,view.z-1613)<24)
})

import {footAccess,solidRuns} from '../src/access-ways.js'
import {enclosure,gateway} from '../src/enclosures.js'
import {northGate,parkPortico} from '../src/gagarin.js'
import {frame as fenceFrame} from '../src/mesh.js'

test('surveyed gates, pedestrian exceptions and cuts shared by adjoining tiles',()=>{
  const permission=tags=>footAccess({tags})
  assert.equal(permission({foot:'yes',access:'private'}),true)
  assert.equal(permission({foot:'no',access:'yes'}),false)
  assert.equal(permission({locked:'yes'}),false)
  assert.equal(footAccess({tags:{}},{flags:16}),false)
  const fence={gaps:[{a:1,b:3},{a:2,b:5},{a:9,b:10},{a:17,b:23}]},runs=[]
  for(const [a,b,base] of [[0,2,0],[2,13,0],[0,10,13]])
    solidRuns(fence,a,b,base,(l,r)=>runs.push([l+base,r+base]))
  assert.deepEqual(runs,[[0,1],[5,9],[10,13],[13,17]])
  for(const o of city.ways)for(const gap of o.gaps||[]){
    assert.ok(gap.a>=0&&gap.b>gap.a)
    if(!gap.site){
      const road=city.ways[gap.road]
      assert.equal(road.flags&17,0)
      assert.ok(road.k<=5&&o.k===11&&!(o.flags&8))
    }
  }
  assert.ok(city.gates.length>800&&city.gates.filter(o=>o.wall).length>645)
  assert.ok(city.ways.reduce((n,o)=>n+(o.stops?.size||0),0)>400)
})
test('actual fence panels and leaves respect pedestrian access at the opening',()=>{
  const contacts=new Obstacles()
  for(const o of city.ways){
    if(o.k!==11||!o.gaps)continue
    const b=new Batch();b.contacts=contacts
    for(let i=2,base=0;i<o.p.length;i+=2){
      const x=o.p[i-2],z=o.p[i-1],u=o.p[i]-x,v=o.p[i+1]-z,len=Math.hypot(u,v)
      if(!len)continue
      if(o.gaps.some(a=>a.b>=base-1&&a.a<base+len+1))
        enclosure(b,city,o,fenceFrame(x,z,u/len,v/len),0,len,base,true)
      base+=len
    }
    assert.ok(b.v.every(Number.isFinite))
  }
  for(const g of city.gates)if(g.frame){
    const b=new Batch();b.contacts=contacts;gateway(b,city,g,true,null)
    assert.ok(b.v.every(Number.isFinite))
  }
  for(const g of city.gates)if(g.frame&&g.site!==4364214655){
    for(const d of g.open?[-.668,0,.668]:[0]){
      const [x,z]=along(g.frame,0,d)
      assert.equal(!!avoid(x,z,contacts.at(x,z),.369),!g.open,'gate '+g.site+' at '+d)
    }
  }
})
test('three open bays and the two wings on Sovetskaya share a navigable apron',()=>{
  const stop=stops.find(o=>o.key==='gagarin')
  assert.equal(catalogue.search('Парк Гагарина','all',stop)[0].o,stop)
  const park=city.points.find(o=>o.name==='Парк Культуры и Отдыха им. Ю.А. Гагарина')
  assert.deepEqual(catalogue.pose(park),catalogue.pose(stop))
  for(const near of [false,true]){
    const b=new Batch(),contacts=b.contacts=new Obstacles()
    parkPortico(b,null,city,near)
    assert.ok(b.count>900&&b.v.every(Number.isFinite))
    for(const t of [-5.47,-3.1,-2.05,0,2.05,3.1,5.47]){
      const [x,z]=along(northGate,t,0)
      assert.equal(!!avoid(x,z,contacts.at(x,z)),Math.abs(t)===5.47||Math.abs(t)===2.05)
    }
  }
})
