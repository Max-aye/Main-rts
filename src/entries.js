import {edge,along,clamp} from './geo.js'

// An OSM entrance node often splits an otherwise straight wall. Allow the
// door to span the two runs, but pull it inward at a real corner.
function place(e){
  const {f,t,o,ring,index}=e
  const p=o.rings[ring],n=p.length/2
  const extra=s=>{
    const a=edge(p,(index+n+s*f.sign)%n,f.sign)
    return a.u*f.u+a.v*f.v>.983?a.len:0
  }
  const left=extra(-1),right=extra(1)
  const half=Math.min(1.256,(left+f.len+right)*.476)
  const center=clamp(t,half-left,right+f.len-half)
  return {center,half}
}
export function measuredDoor(o,f){
  const list=[]
  for(const slot of o.portals||[]){
    const p=slot.road.p
    for(const j of [0,p.length-2]){
      const dx=p[j]-f.x,dz=p[j+1]-f.z
      const t=dx*f.u+dz*f.v
      const n=j===0?2:p.length-4
      const ax=p[n]-p[j],az=p[n+1]-p[j+1],len=Math.hypot(ax,az)
      const u=(f.u*az-f.v*ax)/len
      if(Math.abs(u)<.365||Math.abs(dx*f.v-dz*f.u)>1.43)continue
      const half=.13+slot.width*.5/Math.abs(u)
      if(t< -half||t>f.len+half)continue
      list.push({t,half,opening:true,draw:false})
    }
  }
  for(const e of o.entries||[]){
    const original=e.f
    const has=original.x===f.x&&original.z===f.z&&original.u===f.u&&original.v===f.v
    if(!e.mount)e.mount=place(e)
    const p=along(original,e.mount.center)
    const dx=p[0]-f.x,dz=p[1]-f.z
    const t=dx*f.u+dz*f.v
    if(!has&&(Math.abs(f.u*original.u+f.v*original.v)<.842||Math.abs(dx*f.v-dz*f.u)>.415||
        t< -1.952||t>f.len+1.952))continue
    list.push({e,t,half:e.mount.half,draw:has})
  }
  return list
}
export function doorRef(e){
  return e?.ref&&/^\d{1,3}([A-Za-zА-яЁё]|[/-]\d{1,3})?$/.test(e.ref)?e.ref:''
}
