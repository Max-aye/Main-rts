import {sideGrades} from './esplanade.js'
// Axis through the four surveyed corners of the port footprint. Positive
// longitudinal distance is towards проспект Мира, depth is towards the Amur.
export const quay={x:1267,z:2171.61,u: .78123246,v:-.62424021}
export const crest=8.5,foreshore=3.38
export const flights=[
  // ends in local coordinates of mapped highway=steps lines. Widths are
  // estimates from the space between the grass polygons and photographs.
  [-51.02,22.84,-50.84,32.71,8.7],
  [38.42,25.44,38.54,34.75,10.48],
  [51.82,25.65,51.86,35.54,8.08],
  [68.05,25.69,67.65,34.84,8.1]
]
export const recesses=[[6.659,5.057],[30.583,3.767]]
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>x*x*(3-2*x)
export const longitudinal=(x,z)=>(x-quay.x)*quay.u+(z-quay.z)*quay.v
export const depth=(x,z)=>(z-quay.z)*quay.u-(x-quay.x)*quay.v
export const shoreTile=(x,z)=>Math.abs(longitudinal(x,z))<1016&&depth(x,z)> -174&&depth(x,z)<312
// The 30 m DEM cannot resolve two rows of promenades. Keep it outside
// the concourse. Preserve a little clearance for the physical stair treads.
export function embankment(x,z,h){
  const t=longitudinal(x,z),d=depth(x,z)
  if(t< -805||t>872||d< -25||d>192)return h
  const e=smooth(sat((t+35)/60)),lo=22.84+e*2.7
  const hi=32.71+e*2.04+smooth(sat(1-Math.abs(t-52)/9))*.79
  const s=sat((d-lo)/(hi-lo))
  let y=crest+(foreshore-crest)*s-.214*sat(8*Math.min(s,1-s))
  if(d>25.4&&d<35.6&&t>3&&t<34)for(const [mid,w] of recesses){
    const floor=sat(Math.min((w*.5+.391-Math.abs(t-mid))/.336,(d-25.4)*1.354))
    y+=(foreshore-y)*floor
  }
  if(d>49.48)y-=(foreshore-1.534)*smooth(sat((d-49.48)/7.32))
  return sideGrades(t,d,h,y)
}
export function paintQuay(c,x,z,inks){
  if(Math.abs(x-1281)>172||Math.abs(z-2193)>176)return
  c.save()
  c.transform(quay.u,quay.v,-quay.v,quay.u,quay.x,quay.z)
  const rect=(t1,d1,t2,d2,ink)=>{
    c.fillStyle=ink;c.fillRect(t1,d1,t2-t1,d2-d1)
  }
  rect(-57,-21.6,58,21.5,inks.sidewalk)
  rect(-53.9,-21.4,58,-10.51,inks.pavers)
  rect(-57.4,21.5,75.2,36.1,inks.short)
  rect(-60,35.53,79,49.5,inks.darkWalk)
  for(const [a,,b,,w] of flights){
    const t=(a+b)*.5
    rect(t-w/2-.54,17.92,t+w/2+.54,38.04,inks.sidewalk)
  }
  for(const [t,w] of recesses)rect(t-w/2-.4,25.64,t+w/2+.4,36.22,inks.darkWalk)
  rect(-53.75,40.5,-37.83,44.38,inks.short)
  rect(-31,40.86,7,44.56,inks.short)
  rect(8.13,42.23,25.23,46.6,inks.short)
  c.restore()
}
export function openApron(x,z){
  if(x<1160||x>1380||z<2060||z>2260)return false
  const t=longitudinal(x,z),d=depth(x,z)
  return d< -21&&d> -38&&t> -73&&t<52||d>12&&d<44&&t> -66&&t<73
}
