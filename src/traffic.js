import {Obstacles} from './contacts.js'
import {centreCars} from './centre.js'
const central=centreCars()
import * as T from 'three'
import {assignPriority} from './priority.js'
import {contacts,setChassis,addContact} from './car-ground.js'
import {Vehicles} from './cars.js'
import {makeWay,laneOffset,lanePoint,bestExit,initialise,safeSpeed,drive} from './driving.js'
import {attachSignals,signalSpeed} from './signals.js'
import {attachRoutes} from './transit.js'
import {dist2,random,closestOnPath,inArea} from './geo.js'

const colors=[0xf3f1ea,0xe4e4e6,0x29323a,0x7d8388,0xbec5ce,0x3e4951,0x9ca3a9,0xc3bfb9,0x204063,0x292c2f,0x963c2b,0x5d6670,0x35312f,0x9c9b8e,0x2d5454,0xe9e9e9,0xbb3632]
const carAt=(rnd,bus)=>{
  let r=rnd()
  const type=bus&&r<.068?4:r<.109?3:r<.276?2:r<.513?1:r<.706?5:r<.808?6:0
  const paint=rnd()
  let color=paint<.091?0xf0f0eb:paint<.163?0xb8bec4:colors[Math.floor(paint*colors.length)]
  if(type===4)color=[0x3e9466,0x387798,0xf4eee5,0xc96a32][rnd()*4|0]
  if(type===3&&rnd()<.65)color=0xdbdddf
  return {type,color}
}
export class Traffic {
  cars=[]
  fixed=[]
  ways=new Map()
  graph=new Map()
  moving=true
  constructor(city,g){
    this.city=city;this.g=g
    const {graph,ways}=this
    for(const o of city.ways){
      if(o.k<3||o.k>6||o.w<4.8)continue
      const valid=[makeWay(o,false)]
      if(!o.oneway)valid.push(makeWay(o,true))
      ways.set(o.id,valid)
      for(const path of valid){
        if(!graph.has(path.from))graph.set(path.from,[])
        graph.get(path.from).push(path)
      }
    }
    for(const arr of ways.values())for(const w of arr)w.next=bestExit(w,graph)
    this.lines=attachRoutes(ways)
    attachSignals(city,ways)
    this.vehicles=new Vehicles(g)
    this.batches=this.vehicles.batches
    this.blobs=contacts()
    g.scene.add(this.blobs)
  }
  clear(){this.cars.length=0;this.fixed.length=0;this.anchor=null;this.elapsed=0;this.refill=0;this.rank=0}
  populate(p,reset=false){
    const {city,cars,fixed}=this
    const reach=reset?183:225
    const roads=city.lines.query(p.x,p.z,reach)
    for(const line of roads){
      const arr=this.ways.get(line.id)
      if(!arr)continue
      for(const w of arr){
        const rnd=random(14+w.o.id*6361+(w.reverse?53:0)+Math.floor(this.elapsed*.41))
        const dist=closestOnPath(p.x,p.z,w.p)
        const center=w.starts[dist.edge]+dist.t*(w.starts[dist.edge+1]-w.starts[dist.edge])
        const spacing=w.o.k>=5?26:w.o.k===4?47:83
        const begin=Math.max(0,center-reach),end=Math.min(w.len,center+reach)
        for(let t=begin+5+rnd()*spacing;t<end-4;t+=(.47+rnd()*.86)*spacing){
          if(cars.length>=64)break
          const options=this.lines.get(w)
          const laneSeed=rnd()
          const model=carAt(rnd,options?.length>0)
          const service=model.type===4?options[Math.floor(laneSeed*options.length)]:null
          const lane=service?0:Math.floor(laneSeed*w.count)
          const [x,z]=lanePoint(w,t,laneOffset(w,lane))
          const range=dist2(p.x,p.z,x,z)
          if(range<(reset?205:15000)||range>reach**2)continue
          if(cars.some(c=>dist2(x,z,c.x,c.z)<(c.type===4||service?152:74)))continue
          const vel=(w.o.k>=4?8.7:6.1)+rnd()*(service?1.52:3.91)
          const car={...model,x,z,w,t,lane,vel,speed:vel,offset:laneOffset(w,lane),service,rank:this.rank++}
          initialise(car)
          if(car.lamps.some(q=>Math.abs(q.d-car.distance)<12))continue
          car.speed=Math.min(car.speed,signalSpeed(car,this.elapsed))
          if(cars.some(c=>dist2(car.x,car.z,c.x,c.z)<(c.type===4||service?152:74)))continue
          cars.push(car)
        }
      }
    }
    if(!this.anchor||dist2(this.anchor.x,this.anchor.z,p.x,p.z)>52**2){
      fixed.length=0
      const square=random(1532)
      for(const q of central){
        const car=carAt(square,false)
        if(car.type===3&&fixed.at(-1)?.type===3){car.type=2;car.color=0xd4d3cd}
        if(dist2(q.x,q.z,p.x,p.z)<180**2)fixed.push({...car,...q})
      }
      for(const a of city.areas.query(p.x,p.z,145)){
        if(a.type!=='parking')continue
        const rnd=random(a.id),[l,t,r,b]=a.box
        if(r-l>215||b-t>185)continue
        for(let X=l+2.34;X<r-.7;X+=2.68)for(let Z=t+3.5;Z<b;Z+=13){
          const x=X+rnd()*.25-.125,z=Z+rnd()*.58-.29
          if(rnd()<.48||!inArea(x,z,a)||city.blocked(x,z)||dist2(x,z,p.x,p.z)>155**2||fixed.length>=72)continue
          const hit=city.nearestLine(x,z,7,o=>o.k>=2&&o.k<=6)
          if(hit&&hit.d<hit.o.w*.5+.7)continue
          fixed.push({...carAt(rnd,false),x,z,yaw:rnd()<.5?0:Math.PI})
        }
      }
      this.parked=new Obstacles()
      for(const car of fixed)this.parked.car(car)
      this.anchor={x:p.x,z:p.z}
    }
    this.refill=0
  }
  step(p,dt,walkers=[]){
    if(dt<=0)return
    const steps=Math.ceil(dt/.078),ds=dt/steps
    for(let i=0;i<steps;i++){
      this.elapsed+=ds;this.refill+=ds
      for(const c of this.cars)c.desired=Math.min(signalSpeed(c,this.elapsed),safeSpeed(c,p,walkers))
      assignPriority(this.cars)
      let n=0
      for(const c of this.cars){
        if(!drive(c,ds,c.desired)||dist2(c.x,c.z,p.x,p.z)>240**2)continue
        this.cars[n++]=c
      }
      this.cars.length=n
    }
  }
  update(p,dt,walkers){
    if(!this.anchor){this.clear();this.populate(p,true)}
    if(this.moving)this.step(p,dt,walkers)
    if(this.refill>3.5||dist2(this.anchor.x,this.anchor.z,p.x,p.z)>52**2)this.populate(p)
    const v=new T.Object3D(),col=new T.Color()
    this.g.uniforms.trafficClock.value=this.elapsed
    this.vehicles.begin()
    this.blobs.count=0
    const lights=this.g.lights
    lights.begin()
    for(const c of [...this.cars,...this.fixed]){
      const {x,z,yaw}=c
      const dist=dist2(p.x,p.z,x,z)
      if(dist>(this.g.preview?99:this.g.qualityIndex===0?122:187)**2||p.alt>260)continue
      if(dist>100&&Math.sin(p.yaw)*(x-p.x)-Math.cos(p.yaw)*(z-p.z)<(this.g.preview?.39*Math.sqrt(dist)-4:-11)&&p.alt<8)continue
      const h=setChassis(this.city,v,c,dist<42**2)
      const dx=Math.sin(yaw),dz=Math.cos(yaw)
      col.setRGB((c.color>>16)/255,((c.color>>8)&255)/255,(c.color&255)/255)
      this.vehicles.add(c,v.matrix,col,dist+p.alt*p.alt)
      addContact(this.blobs,c,v,col)
      if(lights.cars.visible&&c.w&&dist<141**2)lights.vehicle(c,h,p,v,dx,dz)
    }
    lights.end()
    this.vehicles.end()
    this.blobs.instanceMatrix.needsUpdate=this.blobs.instanceColor.needsUpdate=true
  }
}
