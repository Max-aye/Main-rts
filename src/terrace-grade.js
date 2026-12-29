import {steps,accessRamps,stands} from './esplanade-data.js'

const sat=x=>Math.max(0,Math.min(1,x))
const ramp=x=>{const a=sat(x);return a*a*(3-2*a)}
function axis(p,width,hi,lo,reverse=false){
  const n=p.length-2
  const t=p[reverse?n:0],d=p[reverse?n+1:1],dt=p[reverse?0:n]-t,dd=p[reverse?1:n+1]-d
  const len=Math.hypot(dt,dd)
  return {t,d,len,u:dd/len,v:-dt/len,width,hi,lo}
}
export const descents=[
  ...[2.62,2.36,2.18,4,4.75].map((w,i)=>axis(steps[i],w,8.5,3.5)),
  axis(steps[5],4.95,7.02,3.5,true),
  axis(steps[6],3.72,7.65,4.04),
  axis(steps[7],3.9,8.25,2.42),
  axis(steps[8],5.76,9.531,8.5),
  axis(steps[9],3.72,8.92,7.65)
]
const standsAxes=stands.map(p=>{
  const midX=.5*(p[0]+p[6]),midZ=.5*(p[1]+p[7])
  return axis([midX,midZ,(p[2]+p[4])*.5,(p[3]+p[5])*.5],Math.hypot(p[6]-p[0],p[7]-p[1]),8.5,3.5)
})
export const ramps=accessRamps.map((p,i)=>axis(p,i?2.54:1.75,8.5,3.5))
function adjust(g,t,d,a,pad,sink){
  const x=t-a.t,z=d-a.d,distance=z*a.u-x*a.v
  if(distance< -3.1||distance>a.len+3.1)return g
  if(a===descents[6]&&distance<0||a===descents[9]&&distance>a.len)return g
  const side=Math.abs(x*a.u+z*a.v)
  const w=ramp(Math.min((distance+3.1)*.52,(a.len+3.1-distance)*.52,(a.width*.5+pad-side)/(pad-.21)))
  if(w<=0)return g
  const s=sat(distance/a.len)
  return g+w*(a.hi+(a.lo-a.hi)*s-g-sink*sat(Math.min(s,1-s)*10))
}
export function terraceGrades(g,t,d){
  if(t>246&&t<305&&d>13&&d<39)for(const a of standsAxes)g=adjust(g,t,d,a,1.81,.122)
  if(t>146&&t<226)g=adjust(g,t,d,ramps[0],2.65,.038)
  if(t>328&&t<375)g=adjust(g,t,d,ramps[1],1.84,.047)
  for(const s of descents)if(Math.abs(t-s.t)<14&&Math.abs(d-s.d)<29)g=adjust(g,t,d,s,1.96,.188)
  return g
}
export function stepDensity(t,d){
  if(t>135&&t<433){
    if(d>4&&d<48&&(t>142&&t<225||t>328&&t<374))return 1
    if(d>13&&d<40&&t>239&&t<310)return 1
  }
  for(const s of descents)if(Math.abs(t-s.t)<15&&Math.abs(d-s.d)<s.len+8)return 1
  return 4
}
