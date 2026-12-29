import {crest,quay,depth,longitudinal} from './quay-profile.js'

export const gallery={
  start:-15.3,end:44.2,inner:3.26,outer:7.81,
  lane:6.024,width:3.11,flight:4.03,landing:1.28,height:4.38
}
const {start,end,inner,outer,lane,width,flight,landing,height}=gallery
const run=flight*2+landing,half=width*.5-.395
const dc=10.51
function frame(t,d){
  return [quay.x-quay.u*t+quay.v*(d+dc),quay.z-quay.v*t-quay.u*(d+dc)]
}
export function galleryHeight(x,z){
  const t=-longitudinal(x,z)
  const r=Math.max(0,start-t,t-end)
  const s=Math.min(flight,r)+Math.min(flight,Math.max(0,r-flight-landing))
  return crest+.041+height*(1-s/(2*flight))
}
// The broad pedestrian gallery is open underneath. The player can enter the
// upper surface only by crossing the bottom edge of either flight, never by
// walking across its vertical projection in the shadow of the colonnade.
export function onGallery(p,x,z){
  if(!(x>1200&&x<1320&&z>2118&&z<2220)){
    p.gallery=false
    return false
  }
  let t=-longitudinal(x,z),d=-depth(x,z)-dc
  const dt=t+longitudinal(p.x,p.z)
  const outside=t<start-run||t>end+run
  if(!p.gallery){
    if(outside||Math.abs(d-lane)>half)return false
    if(!(t<start-run+.38&&t-dt<=start-run&&dt>0||t>end+run-.38&&t-dt>=end+run&&dt<0))return false
  }
  if(Math.abs(d-lane)>half&&Math.abs(-depth(p.x,p.z)-dc-lane)>half){
    t=Math.min(end-.43,Math.max(start+.43,t))
  }
  if(t>start+.429&&t<end-.429)d=Math.max(inner+.366,Math.min(outer-.426,d))
  else d=Math.max(lane-half,Math.min(lane+half,d))
  p.gallery=!outside
  ;[p.x,p.z]=frame(t,d)
  return true
}
export function galleryExit(p){
  const t=-longitudinal(p.x,p.z)
  const lo=t<(start+end)*.5
  const [x,z]=frame(lo?start-run-.85:end+run+.85,lane)
  const [u,v]=frame(t,lane)
  return Math.abs(-depth(p.x,p.z)-dc-lane)>.69?{x:u,z:v}:{x,z}
}
