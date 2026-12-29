import {clamp,mix} from './geo.js'

export function laneOffset(w,i){
  const n=w.o.oneway?w.o.lanes:Math.max(w.o.lanes,2)
  return w.o.w*.5-(Math.min(w.count-1,i)+.5)*w.o.w/n
}

// Keep the closest lane instead of cutting across the entire carriageway
// when OSM switches between a dual road and a one-way divided segment.
export function laneAfter(old,next,i,bus=false){
  if(bus||next.count===1)return 0
  if(old.count===next.count)return i
  return Math.min(next.count-1,Math.floor(i*next.count/old.count))
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const interpolate=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),s:mix(a.s,b.s,t)})
const add=(array,v)=>{
  const p=array.at(-1),d=p?distance(p,v):0
  if(p&&d<.035)return
  v.d=p?p.d+d:0
  array.push(v)
}
function vertex(point,from,to){
  const m=point.hold??point.in,n=point.hold??point.out
  const cos=from.u*to.u+from.v*to.v
  const scale=(m+n)*.5/Math.max(.88,1+cos)
  return {x:point.x-(from.v+to.v)*scale,z:point.z+(from.u+to.u)*scale,s:point.s}
}
function bevels(points){
  const output=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],left=points[i-1],right=points[i+1]
    const from=left||p,to=right?p:left
    const cross=Math.abs(p.in-p.out)
    if(cross>.365&&left&&right){
      // Change lateral offset over a run, not at a single coordinate.
      const reach=12.8+Math.min(14,cross*2)
      const l=Math.min(.488*(p.s-left.s),reach)
      const r=Math.min(.488*(right.s-p.s),reach)
      if(l>1.3)add(output,{x:p.x-left.u*l-left.v*p.in,z:p.z-left.v*l+left.u*p.in,s:p.s-l})
      add(output,vertex(p,from,to))
      if(r>1.3)add(output,{x:p.x+p.u*r-p.v*p.out,z:p.z+p.v*r+p.u*p.out,s:p.s+r})
    }else add(output,vertex(p,from,to))
  }
  return output
}
function soften(points,bus){
  const path=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[i-1],b=points[i+1]
    if(!a||!b){add(path,{...p});continue}
    const l=distance(a,p),r=distance(p,b)
    const dot=clamp(((p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z))/(l*r),-1,1)
    if(dot>.999){add(path,{...p});continue}
    const tangent=Math.sqrt((1-dot)/Math.max(.05,1+dot))
    const offset=Math.min(bus?10:7.6,.865+(bus?8:5.7)*tangent)
    const lo=interpolate(p,a,Math.min(.488,offset/l))
    const hi=interpolate(p,b,Math.min(.488,offset/r))
    const count=Math.max(3,Math.ceil((distance(lo,p)+distance(hi,p))/.89))
    for(let k=0;k<=count;k++){
      const t=k/count
      add(path,interpolate(interpolate(lo,p,t),interpolate(p,hi,t),t))
    }
  }
  return path
}
function find(path,value,axis){
  let a=0,b=path.length-1
  while(b-a>1){
    const j=(a+b)>>1
    if(path[j][axis]>value)b=j
    else a=j
  }
  return a
}
function valueAt(path,n,from,to){
  const j=find(path,n,from),p=path[j],q=path[j+1]
  return mix(p[to],q[to],(n-p[from])/(q[from]-p[from]||1))
}
export function buildTrack(c){
  let lane=c.lane,w=c.w,service=c.service,total=0
  const points=[],bus=c.type===4,lamps=[]
  // Tracks cross several map ways. Use two distances, one for the road
  // centreline (stops) and one for the offset, rounded tyre path (motion).
  for(let k=0;k<110&&w;k++){
    const off=laneOffset(w,lane)
    if(w.signals)for(const {t,axis} of w.signals){
      if(!lamps.length||total+t-lamps.at(-1).s>24)lamps.push({s:total+t,axis})
    }
    for(let i=0;i<w.starts.length;i++){
      const last=points.at(-1)
      if(i===0&&last){
        if(!!w.o.oneway!==!!last.oneway)last.hold=w.o.oneway?last.in:off
        last.out=off;last.u=w.u[0];last.v=w.v[0]
        continue
      }
      if(last&&total+w.starts[i]-last.s<.041)continue
      points.push({x:w.p[2*i],z:w.p[2*i+1],s:total+w.starts[i],in:off,out:off,oneway:w.o.oneway,u:w.u[i],v:w.v[i]})
    }
    total+=w.len
    if(total>c.t+821)break
    const next=service?.next?.w||w.next
    if(!next)break
    lane=laneAfter(w,next,lane,bus)
    w=next;service=service?.next
  }
  const track=soften(bevels(points),bus)
  c.track=track;c.base=0
  c.lamps=lamps.map(({s,axis})=>({axis,d:valueAt(track,s,'s','d')}));c.atLamp=0
  c.distance=valueAt(track,c.t,'s','d')
  c.end=track.at(-1).d
  c.trackEnd=!w?.next&&!service?.next
}
export function sample(c,d,out={}){
  const p=c.track,i=find(p,d,'d'),a=p[i],b=p[i+1],t=(d-a.d)/(b.d-a.d||1)
  out.x=mix(a.x,b.x,t);out.z=mix(a.z,b.z,t)
  out.s=mix(a.s,b.s,t)
  return out
}
const p0={},p1={}
export function heading(c,at){
  const half=c.type===4?2.283:1.021
  sample(c,at-half,p0);sample(c,at+half,p1)
  return Math.atan2(p0.x-p1.x,p0.z-p1.z)
}
