import {collide} from './contacts.js'
import {Queue} from './walking.js'
import {bearing,clamp,closestOnPath} from './geo.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const circle=Math.PI*2

// The city graph knows about streets, buildings and bridges. Actual street
// furniture, parked vehicles and trees appear as the player comes closer.
function clear(world,x,z){
  return !collide(world,x,z,.415)&&world.city.clearance(x,z,.49)
}
export function lineOpen(world,a,b){
  const n=Math.max(Math.ceil(distance(a,b)/.32),1)
  for(let i=1;i<=n;i++){
    const t=i/n
    if(!clear(world,a.x*(1-t)+b.x*t,a.z*(1-t)+b.z*t))return false
  }
  return true
}
function simplify(world,start,points){
  const out=[]
  for(let i=0;i<points.length;){
    let j=points.length-1
    while(j>i&&!lineOpen(world,start,points[j]))j--
    start=points[j];out.push(start);i=j+1
  }
  return out
}
function localPath(world,start,points,extended=false){
  const end=points.at(-1),d=distance(start,end)
  if(d<.24)return [end]
  if(points.length<2&&lineOpen(world,start,end))return [end]
  if(points.every((p,i)=>lineOpen(world,i?points[i-1]:start,p)))return simplify(world,start,points)
  const cell=extended?.75:.55,half=extended?49:37,size=2*half+1
  const queue=new Queue(),from=new Int32Array(size*size)
  const score=new Float64Array(from.length).fill(Infinity),flags=new Int8Array(from.length)
  const x0=start.x-cell*half,z0=start.z-cell*half,origin=half*(size+1)
  const path=[start.x,start.z]
  for(const p of points)path.push(p.x,p.z)
  const valid=(id,x,z)=>{
    if(!flags[id])flags[id]=clear(world,x,z)?1:-1
    return flags[id]===1
  }
  flags[origin]=1
  score[origin]=0;queue.put(origin,0,d)
  const steps=[1,-1,size,-size,size-1,size+1,-size-1,-size+1]
  let best=Infinity,nearest=-1,limit=extended?7100:2300
  while(queue.a.length&&limit-->0){
    const {id,g}=queue.pop()
    if(g>score[id])continue
    const ix=id%size,iz=Math.floor(id/size)
    const x=x0+ix*cell,z=z0+iz*cell
    const e=Math.hypot(x-end.x,z-end.z)
    if(e<best){
      best=e;nearest=id
      if(e<.62*cell||(e<2.1&&lineOpen(world,{x,z},end)))break
    }
    if(!ix||!iz||ix>=size-1||iz>=size-1)continue
    for(let i=0;i<steps.length;i++){
      const n=id+steps[i],cost=g+(i<4?cell:cell*Math.SQRT2)
      if(cost>=score[n]||flags[n]<0)continue
      const X=x0+n%size*cell,Z=z0+Math.floor(n/size)*cell
      if(!valid(n,X,Z))continue
      if(i>=4&&!clear(world,(x+X)/2,(z+Z)/2))continue
      const delta=closestOnPath(X,Z,path).d
      const extra=.041*Math.min(delta,6)+(world.city.streetMargin(X,Z)<-.35?.17:0)
      if(cost+extra>=score[n])continue
      score[n]=cost+extra;from[n]=id
      queue.put(n,score[n],score[n]+Math.hypot(X-end.x,Z-end.z))
    }
    if(best<1.6&&g>d+7)break
  }
  if(best>2.65||nearest===origin)return null
  const nodes=[]
  for(let i=nearest;i!==origin;i=from[i])nodes.push({x:x0+i%size*cell,z:z0+Math.floor(i/size)*cell})
  nodes.reverse()
  if(distance(nodes.at(-1),end)>.06&&lineOpen(world,nodes.at(-1),end))nodes.push(end)
  return simplify(world,start,nodes)
}

// Split by walked distance so the local solver never needs the entire city.
export function section(route,offset,length){
  const out=[],end=Math.min(route.length,offset+length)
  let a=route.points[0]
  for(let i=1;i<route.points.length;i++){
    const b=route.points[i],at=route.length-b.after
    if(at>end){
      const t=clamp((end-route.length+a.after)/Math.max(a.after-b.after,.001),0,1)
      out.push({x:a.x*(1-t)+b.x*t,z:a.z*(1-t)+b.z*t})
      break
    }
    if(at>offset+.05)out.push(b)
    a=b
  }
  if(!out.length)out.push(route.points.at(-1))
  return out
}
export class Stroll {
  path=[]
  offset=0
  pending=0
  stalled=0
  last=Infinity
  retries=0
  constructor(world,route){
    this.world=world;this.route=route
  }
  plan(p){
    for(const n of [14.2,28,8]){
      const points=section(this.route,this.offset,n)
      const path=localPath(this.world,p,points,n>20)
      if(!path)continue
      this.path=path
      this.pending=Math.min(this.route.length,this.offset+n)
      this.next=section(this.route,this.pending,2)[0]
      this.last=Infinity;this.stalled=0
      return true
    }
    return false
  }
  step(p,dt,fast,freeLook){
    if(!this.path.length&&!this.plan(p))return null
    while(distance(p,this.path[0])<.42){
      this.path.shift();this.last=Infinity
      this.stalled=0;this.retries=0
      if(!this.path.length){
        this.offset=this.pending
        if(this.offset>=this.route.length-.05)return {done:true}
        if(!this.plan(p))return null
      }
    }
    const a=this.path[0],d=distance(p,a)
    if(this.last-d<.01*dt)this.stalled+=dt
    else this.stalled=0
    this.last=d
    if(this.stalled>1.3){
      if(this.retries++>=2||!this.plan(p))return null
      return {x:0,z:0}
    }
    const speed=Math.min(fast?5.83:2.16,d/Math.max(.06,dt))
    const dx=(a.x-p.x)/d,dz=(a.z-p.z)/d
    if(!freeLook){
      const b=this.path[1]||this.next
      const k=clamp((3.45-d)/3.45,0,1)
      const yaw=bearing(a.x-p.x+(b.x-a.x)*k,a.z-p.z+(b.z-a.z)*k)
      const delta=yaw-p.yaw
      const turn=delta-circle*Math.round(delta/circle)
      p.yaw+=clamp(turn*(1-Math.exp(-dt*5.3)),-dt*2,dt*2)
      p.pitch+=(.037-p.pitch)*(1-Math.exp(-dt*2.35))
    }
    return {x:dx*speed,z:dz*speed}
  }
}
