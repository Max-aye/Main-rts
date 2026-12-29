import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../src/fleet.js'
import {bodyShape} from '../src/car-body.js'
import {cabinShape} from '../src/car-cabin.js'
import {vehicleModel} from '../src/cars.js'
import {V,diff,length} from '../src/coachwork.js'

test('the sill, glass, pillars and crown share the same boundaries',()=>{
  function seam(a,b,label){assert.ok(length(diff(a,b))<1e-6,label)}
  for(const c of fleet){
    const b=bodyShape(c),k=cabinShape(b)
    for(let i=0;i<=40;i++){
      const u=i/40,q=2*u-1
      const div=k.dividers(k.lights(u))
      for(let j=1;j<div.length;j++)assert.ok(div[j]-div[j-1]>.032,c.name)
      for(const s of [-1,1]){
        seam(k.screen(s,q,0),b.deck(s,q,1),c.name+' cowl')
        seam(k.screen(s,q,1),k.roof(q,(s+1)*.5),c.name+' roof')
        for(const sg of [-1,1]){
          seam(k.screen(s,sg,u),k.pillar(sg,k.top(s,u),u),c.name+' corner')
          seam(b.apron(s,sg,u),b.cheek(sg,b.edge(s),b.height(b.edge(s),u)),c.name+' bumper')
        }
      }
      for(const z of c.axles){
        const dz=q*c.tyre
        const tread=c.tyre+Math.sqrt(Math.max(0,c.tyre**2-dz*dz))
        assert.ok(b.arch(z+dz)>tread+.02,c.name)
        assert.ok(b.arch(z+dz)<b.belt(z+dz),c.name)
      }
    }
  }
})

test('vehicle LODs preserve four wheel pivots, valid indices and a limited geometry budget',()=>{
  for(let t=0;t<fleet.length;t++){
    const counts=[]
    for(let l=0;l<=2;l++){
      const all=vehicleModel(t,l)
      assert.equal(all.length,l?1:2)
      const shell=all[0]
      const ids=new Set(shell.attributes.joint.array)
      for(let j=1;j<=4;j++)assert.ok(ids.has(j))
      if(!l)assert.ok(Array.from(all[1].attributes.plating.array).some((v,i)=>i%4===3&&v===V.glass))
      let triangles=0
      for(const g of all){
        const n=g.attributes.position.count
        assert.ok(n<65535)
        assert.ok(g.index.array.every(v=>v<n))
        assert.equal(g.index.count%3,0)
        for(const a of Object.values(g.attributes)){
          assert.equal(a.count,n);assert.ok(a.array.every(Number.isFinite))
        }
        triangles+=g.index.count/3
      }
      assert.ok(triangles<[57000,15000,2750][l],fleet[t].name+' '+l+' '+triangles)
      counts.push(triangles)
    }
    assert.ok(counts[0]>counts[1]*2&&counts[1]>counts[2]*2)
  }
})

import * as T from 'three'
import {setChassis,roadSurface} from '../src/car-ground.js'
import {trackHalf} from '../src/fleet.js'
test('tyre height and cross slope agree with the road plane and raised deck',()=>{
 const target=new T.Object3D()
 for(const slope of [[0,0],[.072,-.04],[-.103,.045]]){
   const city={height:(x,z)=>31+slope[0]*x+slope[1]*z}
   for(let type=0;type<fleet.length;type++)for(const yaw of [-2,-1,.21,1,1.53,2.4]){
     const car={type,yaw,x:-72,z:23.1}
     setChassis(city,target,car,true)
     const def=fleet[type]
     for(const side of [-1,1])for(const axle of def.axles){
       const pt=new T.Vector3(side*trackHalf(def),0,axle).applyMatrix4(target.matrix)
       const gap=pt.y-city.height(pt.x,pt.z)
       assert.ok(Math.abs(gap)<.009,def.name+' gap '+gap)
     }
   }
 }
 assert.equal(roadSurface({height:()=>9,bridge:{sample:()=>18}},0,0),18)
})

import {routes,boardPhase,nextCall} from '../src/transit.js'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'

test('bus destinations only follow connected OSM ways in their permitted direction',()=>{
 const {lines}=JSON.parse(gunzipSync(readFileSync('public/data/city.bin')))
 assert.equal(new Set(routes.map(r=>r[1])).size,25)
 assert.equal(routes.length,50)
 let stops=0
 for(const [id,ref,from,to,chains] of routes){
   assert.ok(id&&ref&&from&&to&&chains.length)
   for(const [seq,platforms] of chains){
     let last
     const lengths=[]
     for(const edge of seq){
       const [k,w,p,,,oneway]=lines[Math.abs(edge)-1]
       assert.ok(k>=3&&k<=6&&w>=4.8)
       assert.ok(!oneway||edge>0)
       const a=p.slice(0,2),b=p.slice(-2)
       if(last)assert.deepEqual(last,edge>0?a:b)
       last=edge>0?b:a
       let len=0
       for(let j=2;j<p.length;j+=2)len+=.1*Math.hypot(p[j]-p[j-2],p[j+1]-p[j-1])
       lengths.push(len)
     }
     for(const [segment,t] of platforms){
       assert.ok(t>=0&&t<lengths[segment]+.11)
       stops++
     }
   }
 }
 assert.equal(stops,1056)
 const service={calls:[],w:{len:90},next:{calls:[15,21],w:{len:250}}}
 assert.equal(nextCall({t:81,service,sinceStop:70}),24)
 assert.equal(nextCall({t:85,service,sinceStop:0}),Infinity)
 assert.equal(boardPhase(0,5),0)
 assert.equal(boardPhase(5,5),0)
 assert.equal(boardPhase(2,5),1)
})

import {makeWay,initialise,drive,laneOffset,safeSpeed} from '../src/driving.js'
import {phase,signalSpeed} from '../src/signals.js'
import {clearance,footprint} from '../src/priority.js'
import {City} from '../src/geo.js'
import {Traffic} from '../src/traffic.js'

function synthetic(type,service=false){
  const w=makeWay({p:[0,0,0,-94,124,-94],lanes:2,w:6.68},false)
  if(!service)w.signals=[{t:51,axis:1}]
  const c={type,w,service:service?{id:2,w,calls:[48]}:null,t:4,lane:0,speed:9,vel:10,offset:laneOffset(w,0)}
  initialise(c)
  return c
}
test('vehicles stop behind the line and accelerate on green without jumping lanes',()=>{
  const c=synthetic(0)
  let rotating=false,turn=false,stopped=false
  for(let i=0;i<580;i++){
    const clock=i*.061,angle=c.spin
    const px=c.x,pz=c.z,s=c.speed
    if(!drive(c,.061,Math.min(signalSpeed(c,clock),c.vel)))break
    assert.ok(Math.hypot(c.x-px,c.z-pz)<.622)
    if(s>2&&c.spin!==angle)rotating=true
    if(c.t>87&&c.t<100&&Math.abs(c.steer)>.163)turn=true
    if(clock>9&&clock<14)assert.ok(c.speed<.18&&c.t<41.53)
    if(clock>9&&clock<13&&c.brake>.969)stopped=true
  }
  assert.ok(rotating&&turn&&stopped)
  assert.ok(c.x>30)
  for(let t=0;t<70;t+=.05)assert.ok(phase(0,t)>0||phase(1,t)>0)
})
test('right-hand passenger doors open only during a call, then close before departure',()=>{
  const c=synthetic(4,true)
  let opened=0,after=false
  for(let i=0;i<675;i++){
    if(!drive(c,.059,c.vel))break
    if(c.door>0){
      assert.equal(c.speed,0)
      assert.ok(Math.abs(c.t-48)<.51)
      opened++
    }else if(c.speed>2&&opened)after=true
  }
  assert.ok(opened>50&&after)
})
test('the braking envelope protects a walker in front of the vehicle',()=>{
  for(let type=0;type<fleet.length;type++){
    const c=synthetic(type)
    const p={x:c.x,z:c.z-22,alt:0}
    for(let i=0;i<110;i++)drive(c,.069,safeSpeed(c,p))
    assert.ok(c.z-fleet[type].l*.5>p.z+1)
    assert.equal(c.speed,0)
    assert.equal(c.brake,1)
  }
})
test('Lenin Square and the Prospekt Mira signal clear after merges with bus traffic',()=>{
  const get=k=>gunzipSync(readFileSync('public/data/'+k+'.bin'))
  const t=get('terrain'),city=new City(JSON.parse(get('city')),t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength))
  const tr=new Traffic(city,{scene:new T.Scene()})
  let board=0
  for(const [x,z] of [[11,10],[751,280]]){
    const player={x,z,alt:0}
    tr.clear()
    tr.populate(player,true)
    assert.ok(tr.cars.length>=24)
    let moved=0,records=0
    for(let i=0;i<845;i++){
      tr.step(player,.073)
      if(tr.refill>3.5)tr.populate(player)
      if(i%6)continue
      const poses=tr.cars.map(c=>footprint(c,0))
      for(let j=0;j<poses.length;j++){
        const c=tr.cars[j]
        if(c.door>.693)board++
        if(c.speed>1)moved++
        records++
        for(let l=j+1;l<poses.length;l++)assert.ok(clearance(poses[j],poses[l])>-.19)
      }
    }
    assert.ok(moved/records>.58)
  }
  assert.ok(board>0)
})
