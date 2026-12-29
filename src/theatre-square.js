import {frame,local,pos,M} from './mesh.js'
import {along,random,inArea} from './geo.js'
import {emitter} from './lighting.js'
import {spot} from './ground.js'

// Local plan. +t runs to the NW, +d away from the building. A double
// line of mature trees follows the wide verge of Alleya Truda. Positions
// within the lawns are estimates, filtered by seasonal vegetation.
const axis=frame(274.40,1656.20,-.67910911363,-.73403733677)
function coordinate(x,z){
  const u=x-axis.x,v=z-axis.z
  return [u*axis.u+v*axis.v,v*axis.u-u*axis.v]
}
function nearby(data){
  return Math.abs(data.x-axis.x)<247&&Math.abs(data.z-axis.z)<247
}
export function theatreTrees(city,data,plant){
  if(!nearby(data))return
  const patches=data.areas.filter(o=>o.type==='grass'&&o.id>=208548467&&o.id<=208548475)
  if(!patches.length)return
  const r=random(5609401)
  function grow(t,d,k,s,limit){
    const [x,z]=along(axis,t,d)
    if(!patches.some(a=>inArea(x,z,a)))return
    const canopy=city.vegetation(x,z,true),vigour=city.vegetation(x,z)
    if(canopy<limit||vigour<.262)return
    plant(x,z,k,s)
  }
  for(let i=0;i<20;i++){
    const d=-68.6+7.13*i
    grow(83.16+r()*1.04,d+1.6*r(),r()<.664?1:0,1.235+r()*.431,.28)
    grow(90.67+r()*.863,d+2.617+1.5*r(),i%4===2||i%4===3?3:2,1.018+.528*r(),.344)
  }
  for(let i=0;i<5;i++){
    for(let j=0;j<4;j++){
      const t=43.043+7.256*j,d=10.832+i*7.472
      grow(t+.953*r(),d+1.16*r(),i===1&&j>1?3:j%2===1?2:0,1.01+.43*r(),.365)
    }
  }
  for(let i=0;i<6;i++)for(const s of [-1,1]){
    grow((17+i*6.367)*s,60.076+r(),s>0?2:0,.713+.314*r(),.174)
    grow((17+i*6.257)*s,71.906+r(),2,.567+.178*r(),.239)
  }
}
function lamp(b,f,y,near){
  const c=0x383c3a,brass=0x777264
  const n=near?8:6,h=5.516
  b.contacts?.circle(f.x,f.z,.161)
  b.pole(f,0,y-.213,0,.196,.771,c,M.rail,n,.151)
  b.pole(f,0,y+.54,0,.113,h-.51,c,M.rail,n,.053)
  for(const a of [.397,.569,4.817,5.044])
    b.pole(f,0,y+a,0,a<1?.191:.108,.089,brass,M.metal,n)
  function globe(t,d,z){
    b.pole(f,t,y+z,d,.097,.192,c,M.rail,n,.155)
    const [x,v]=along(f,t,d)
    b.ball(x,y+z+.353,v,.213,.222,.213,0xffe6bb,M.light,n,near?6:4)
  }
  globe(0,0,h)
  for(const s of [-1,1]){
    b.rod(pos(f,0,y+h-.746),pos(f,.514*s,y+h-.454),.045,c,M.rail,5)
    b.rod(pos(f,.514*s,y+h-.454),pos(f,.622*s,y+h-.312),.046,c,M.rail,5)
    globe(.623*s,0,h-.332)
    if(near)b.rod(pos(f,0,y+h-.345),pos(f,.613*s,y+h-.345),.026,brass,M.metal,4)
  }
  emitter(b,pos(f,0,y+h+.187),13.56,1.134)
}
function barrier(b,f,y,near){
  const c=0xbeb9b1
  b.contacts?.rect(f,0,0,2.184,.588)
  b.box(f,0,y-.107,0,2.22,.216,.639,0x928e84,M.formed,4)
  b.box(f,0,y+.075,0,2.176,.298,.511,c,M.formed,4)
  b.box(f,0,y+.335,0,2.129,.25,.313,0xcac8c0,M.formed,4)
  if(near){
    for(const s of [-1,1]){
      b.box(f,.671*s,y+.584,0,.024,.062,.1,0x574e46,M.metal,4)
      b.box(f,.949*s,y+.362,.157,.068,.17,.007,0xa9a399,M.flat)
    }
  }
}
export function theatreGround(b,city,data,lod,ao){
  if(!nearby(data)||lod>1)return
  const {x,z}=data
  function stand(t,d,fn){
    const f=local(axis,t,d)
    if(f.x<x-96||f.x>=x+96||f.z<z-96||f.z>=z+96)return
    const y=city.height(f.x,f.z)
    fn(b,f,y,lod===0)
    spot(ao,f.x,f.z,fn===lamp?.663:1.824,.615,.487,Math.atan2(f.v,f.u))
  }
  for(const [t,d] of [[-25,17.4],[24.6,17.4],[-25.05,46.94],[25.27,46.94],
    [46.58,-5.098],[41.745,-32.77],[73.481,-4.687],[73.614,-43.57],[29.24,75.2],[-29.2,75.2]])
    stand(t,d,lamp)
  // The gaps are intentionally wide enough to cross the square on foot.
  for(const t of [-11.716,-7.612,-3.228,2.717,7.836,12.673])stand(t,82.48,barrier)
}
export function theatreSeating(f){
  if(Math.abs(f.x-260)>112||Math.abs(f.z-1622)>82)return false
  const [t,d]=coordinate(f.x,f.z)
  if((Math.abs(d-54)<2&&t< -22&&t> -56)||(t>45&&t<68&&d>0&&d<6)){
    f.u=-axis.u;f.v=-axis.v;return true
  }
  if((t>36&&t<41&&d>9&&d<45)||(t>5&&t<9&&d>65&&d<81)||(t>71&&t<77&&d< -24&&d> -67)){
    f.u=-axis.v;f.v=axis.u
    return true
  }
  return false
}
