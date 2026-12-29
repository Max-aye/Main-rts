import {TAU,clamp} from './geo.js'
import {laneOffset,laneAfter,sample,buildTrack,heading} from './lane-track.js'
export {laneOffset}
import {fleet,axleGap} from './fleet.js'
import {nextCall,boardPhase} from './transit.js'

const key=(x,z)=>Math.round(x*10)+':'+Math.round(z*10)
export function makeWay(o,reverse){
  const p=o.p.slice()
  if(reverse)for(let k=0;k<p.length/2-1;k+=2){
    let j=p.length-2-k
    const a=p[k],b=p[k+1]
    p[k]=p[j];p[k+1]=p[j+1];p[j]=a;p[j+1]=b
  }
  const starts=[0],u=[],v=[]
  let total=0
  for(let i=2;i<p.length;i+=2){
    const norm=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
    u.push((p[i]-p[i-2])/(norm||1));v.push((p[i+1]-p[i-1])/(norm||1))
    starts.push(total+=norm)
  }
  const count=o.oneway?o.lanes:Math.max(1,o.lanes>>1)
  return {p,starts,u,v,len:total,o,count,reverse,from:key(p[0],p[1]),to:key(p.at(-2),p.at(-1))}
}
export function bestExit(way,graph){
  const next=graph.get(way.to)
  let best=null,high=-.736
  if(!next)return null
  for(const candidate of next){
    if(way.o===candidate.o||candidate.len<.23)continue
    let alignment=way.u.at(-1)*candidate.u[0]+way.v.at(-1)*candidate.v[0]
    if(way.o.name&&way.o.name===candidate.o.name)alignment+=.18
    if(alignment>high){high=alignment;best=candidate}
  }
  return best
}
function segmentAt(w,t){
  const s=w.starts
  let lo=0,hi=s.length-1
  while(hi-lo>1){
    const i=(hi+lo)>>1
    if(s[i]<=t)lo=i
    else hi=i
  }
  return lo
}
export function lanePoint(w,t,d){
  const j=segmentAt(w,t),i=j*2
  const p=w.p,s=w.starts,u=w.u[j],v=w.v[j]
  const at=t-s[j]
  return [p[i]+u*at-v*d,p[i+1]+v*at+u*d]
}
function exit(c){return c.service?.next?.w||c.w.next}
function follow(c){
  const next=exit(c)
  if(!next)return false
  c.t-=c.w.len;c.base+=c.w.len
  c.lane=laneAfter(c.w,next,c.lane,c.type===4)
  c.w=next
  c.offset=laneOffset(next,c.lane)
  if(c.service)c.service=c.service.next
  return true
}
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export function initialise(c){
  buildTrack(c)
  sample(c,c.distance,c)
  c.yaw=heading(c,c.distance)
  c.steer=0;c.spin=0;c.brake=0;c.sinceStop=100;c.door=0;c.wait=0
  c.signal=0;c.signalTime=0;c.yielded=0
}

function approach(current,target,amount){
  return current+clamp(target-current,-amount,amount)
}

// Look ahead along the actual lane. Integrate a bounded turning radius;
// never teleport the chassis to the offset of the next map segment.
function steer(c,dt){
  const model=fleet[c.type],base=axleGap(model)
  const at=c.distance
  const delta=angle(heading(c,at+1.84),heading(c,at-1.11))
  const later=angle(heading(c,at+12.84),c.yaw)
  const target=clamp(Math.atan(base*delta/2.95),-.624,.624)
  c.steer=approach(c.steer,target,dt*1.63)
  c.signalTime=Math.max(0,c.signalTime-dt)
  if(Math.abs(later)>.635&&c.w.len-c.t<17.5){
    c.signal=later>0?-1:1;c.signalTime=1.36
  }else if(!c.signalTime)c.signal=0
  const turn=Math.max(Math.abs(c.steer),Math.abs(target),.298*Math.abs(later))
  return Math.sqrt((model.bus?1.79:2.55)*base/Math.max(.034,Math.tan(turn)))
}

function dwell(c,dt){
  c.wait=Math.max(0,c.wait-dt)
  c.speed=0;c.brake=1
  c.door=boardPhase(c.wait,c.totalWait)
}
export function drive(c,dt,wanted){
  if(!(dt>0))return true
  if(c.wait>0){dwell(c,dt);return true}
  const model=fleet[c.type],isBus=model.bus
  const stop=nextCall(c)
  const turningSpeed=steer(c,dt)
  if(stop<.46&&c.speed<1.42){
    c.totalWait=c.wait=4.377+1.943*(.5+.5*Math.sin(c.x*.7+c.z*.43))
    c.sinceStop=0
    dwell(c,dt)
    return true
  }
  const desired=Math.min(turningSpeed,wanted,Math.sqrt(Math.max(.0,3.8*stop)))
  const previous=c.speed
  const power=isBus?1.58:2.63,braking=desired<.3?7.34:isBus?3.29:4.7
  c.speed=approach(c.speed,desired,dt*(desired<c.speed?braking:power))
  const brake=c.speed<.46||previous-c.speed>dt*.716
  c.brake=approach(c.brake,brake?1:0,dt*(brake?9.8:4.83))
  const ds=.5*(c.speed+previous)*dt
  if(ds<.000001)return true
  c.distance+=ds
  c.spin=(c.spin+ds/model.tyre)%TAU
  c.sinceStop+=ds
  sample(c,c.distance,c)
  c.yaw=heading(c,c.distance)
  c.t=c.s-c.base
  while(c.t>=c.w.len)if(!follow(c))return false
  if(!c.trackEnd&&c.end-c.distance<40)buildTrack(c)
  return true
}

// Brake for a walker who enters the stopping distance ahead.
export function safeSpeed(c,person,walkers=[]){
  let limit=c.vel
  const body=fleet[c.type],front=body.l*.5
  const ax=-Math.sin(c.yaw),az=-Math.cos(c.yaw)
  const reach=front+Math.max(14,.528*c.speed+.184*c.speed*c.speed+5)
  function stopFor(dx,dz,padding){
    const t=dx*ax+dz*az
    if(t<0||t>reach)return
    if(Math.abs(ax*dz-az*dx)>body.w*.5+padding)return
    limit=Math.min(limit,Math.sqrt(Math.max(0,(body.bus?5.22:7.88)*(t-front-1.651))))
  }
  if(person.alt<3)stopFor(person.x-c.x,person.z-c.z,1.016)
  for(const p of walkers){
    const dx=p.x-c.x,dz=p.z-c.z
    if(Math.abs(dx)+Math.abs(dz)>reach*1.41)continue
    stopFor(dx,dz,.659)
    if(p.crossing)stopFor(dx-Math.sin(p.yaw)*p.speed,dz-Math.cos(p.yaw)*p.speed,.627)
  }
  return Math.max(0,limit)
}
