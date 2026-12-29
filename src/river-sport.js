import {along,inside} from './geo.js'
import {local} from './mesh.js'
import {depth,longitudinal,quay} from './quay-profile.js'
import {sandCourts,skate,fitness} from './esplanade-data.js'
import {equipment,volley} from './sport.js'
import {skatePark} from './skate.js'

export function courtAxes(row){
  const [a,d,i,j,c,k,e,l]=row
  const w=Math.hypot(i-a,j-d),h=Math.hypot(e-a,l-d)
  const f=local(quay,(a+c)*.5,(d+k)*.5,(i-a)/w,(j-d)/w)
  return [f,w,h]
}
export const exercise=[
  [352.6,51,0],[358.42,50.96,1],[362.79,51.3,1],[367.162,51.83,2],[371.8,51.98,2],
  [376.7,60,2],[382.63,60.09,2],[389.24,60.41,0],[395.52,60.705,1],[400.28,60.851,1],[405.54,60.87,0],[410.28,60.893,2]
]
function owns(data,f){
  return f.x>=data.x-96&&f.x<data.x+96&&f.z>=data.z-96&&f.z<data.z+96
}
export function recreation(b,city,data,lod){
  if(lod>=2||Math.abs(longitudinal(data.x,data.z)-309)>246||Math.abs(depth(data.x,data.z)-40)>181)return
  const near=lod===0
  for(const p of sandCourts){
    const [f]=courtAxes(p)
    if(owns(data,f))volley(b,f,city.height(f.x,f.z),near)
  }
  for(const p of skate){
    const [f,w,h]=courtAxes(p)
    if(owns(data,f))skatePark(b,f,city.height(f.x,f.z),w,h,near)
  }
  for(const [x,z,v] of exercise){
    const side=z<55?0:1
    const f=local(quay,x,z,side?-.99942:.99942,side?-.034:.034)
    if(!owns(data,f)||!inside(x,z,fitness[side]))continue
    equipment(b,f,city.height(...along(f,0)),v,near)
  }
}
