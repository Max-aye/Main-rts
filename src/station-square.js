import {stationAxis,stationWell,besideStation} from './station-frame.js'
import {local,frame,pos,M,tint} from './mesh.js'
import {spot} from './ground.js'
import {emitter} from './lighting.js'
import {TAU,random,along} from './geo.js'

const iron=0x323532,post=0x53544e
const inCell=({x,z},f)=>f.x>=x-96&&f.x<x+96&&f.z>=z-96&&f.z<z+96
function lantern(b,f,y,near,three=true){
  b.contacts?.circle(f.x,f.z,.138)
  b.pole(f,0,y-.089,0,.142,.581,iron,M.metal,8,.117)
  b.pole(f,0,y+.467,0,.119,.413,iron,M.rail,8,.08)
  b.pole(f,0,y+.834,0,.082,2.52,post,M.metal,8,.057)
  if(near){
    for(const h of [.112,.441,.867,2.95])b.pole(f,0,y+h,0,h<1?.136:.093,.057,0x646251,M.metal,8)
    if(three)for(const s of [-1,1]){
      const elbow=pos(f,.37*s,y+3.095,0)
      b.rod(pos(f,0,y+3.073),elbow,.041,iron,M.metal,6)
      b.rod(elbow,pos(f,.515*s,y+3.318),.037,iron,M.metal,6)
      b.rod(pos(f,0,y+2.914),pos(f,.343*s,y+3.063),.022,post,M.metal,5)
    }
  }
  for(const s of three?[-1,0,1]:[0]){
    const x=.515*s,h=y+(s?3.311:3.413)
    b.pole(f,x,h-.056,0,.089,.129,iron,M.metal,6,.11)
    b.pole(f,x,h+.073,0,.083,.392,0xf1dfb5,M.light,6,.179)
    b.pole(f,x,h+.46,0,.227,.157,iron,M.rail,6,.053)
    if(near){
      b.pole(f,x,h+.61,0,.053,.077,0x958565,M.metal,5,.029)
      for(let j=0;j<6;j++){
        const a=j*TAU/6,u=Math.sin(a),v=Math.cos(a)
        b.rod(pos(f,x+.087*u,h+.073,.087*v),pos(f,x+.183*u,h+.47,.183*v),.009,iron,M.rail,4)
      }
    }
  }
  emitter(b,pos(f,0,y+3.61,.024),three?10.3:7.7,three?.886:.592)
}
function seat(b,f,y,near){
  b.contacts?.rect(f,0,0,1.953,.546)
  for(const s of [-1,1]){
    const x=s*.834
    for(const d of [-.187,.187])b.box(f,x,y-.071,d,.083,.561,.073,iron,M.metal,4)
    b.box(f,x,y+.383,0,.127,.065,.601,iron,M.rail,4)
    if(near){
      for(let j=0;j<10;j++){
        const at=i=>pos(f,x,y+.388+.435*Math.sin(i*Math.PI/10),-.248*Math.cos(i*Math.PI/10))
        b.rod(at(j),at(j+1),.027,iron,M.rail,5)
      }
      b.rod(pos(f,x,y+.098,-.163),pos(f,x,y+.421,.171),.033,iron,M.metal,5)
      b.rod(pos(f,x,y+.098,.163),pos(f,x,y+.421,-.171),.033,iron,M.metal,5)
    }
  }
  for(let i=0;i<5;i++)b.box(f,0,y+.441,(i-2)*.106,1.986,.048,.095,tint(0x825c40,.936+.096*(i%2)),M.wood,4)
  const t=-1.52
  b.box(f,t,y-.061,0,.416,.712,.432,0x414640,M.rail,4)
  b.box(f,t,y+.649,0,.445,.069,.454,iron,M.rail)
  b.flat(f,t,y+.723,0,.35,.36,0x161918)
  if(near)for(let k=-2;k<=2;k++)b.box(f,t+k*.083,y+.022,.219,.026,.606,.02,iron,M.metal,1)
  const [x,z]=along(f,t)
  b.contacts?.rect(frame(x,z),0,0,.454,.45)
}
function hedge(b,city,f,length,seed,near){
  const rand=random(seed)
  const width=1.173,n=Math.ceil(length/.561)
  const h=city.height(f.x,f.z),root=h-.244
  b.contacts?.rect(f,0,0,length,width*.906)
  b.box(f,0,root,0,length-.11,1.107,width-.177,0x384323,M.hedge,4)
  if(!near)return
  for(let i=0;i<=n;i++){
    const t=-length*.5+i*length/n
    for(const sign of [-1,1]){
      const g=local(f,t,sign*(.469+rand()*.07),sign)
      const w=.937+.221*rand()
      const v=.842+.224*rand()
      const c=tint(0xe0d483,.797+.24*rand())
      b.face(g,0,h-.078,.0,w,v,c,40)
      const x=.308*rand()
      b.quad(pos(g,-w*.49,h+.802,.055),pos(g,w*.5,h+.834,.055),pos(g,w*.54,h+.91,-.781-x),pos(g,-w*.336,h+.929,-.781-x),c,40,null,[0,1,0])
    }
  }
}
function kerb(b,city,f,width){
  const n=Math.ceil(width/1.316),w=width/n
  for(let i=0;i<n;i++){
    const a=local(f,(i+.5)*w-width*.5)
    b.box(a,0,city.height(a.x,a.z)-.04,0,w-.017,.167,.148,0xe3d8c6,M.concrete,4)
  }
}
const lights=Array.from({length:8},(_,k)=>(k+.689)*Math.PI/4)
const seats=Array.from({length:8},(_,k)=>(k+.293)*Math.PI/4)
function radial(angle,distance){
  const s=Math.sin(angle),c=Math.cos(angle)
  return local(stationWell,s*distance,c*distance,-c,s)
}
export function courtyardFurniture(b,city,data,lod,ao){
  if(lod>1||!besideStation(data.x,data.z))return
  const near=lod===0
  spot(ao,stationWell.x,stationWell.z,8.65,8.65,.49)
  for(const a of lights){
    const f=radial(a,13.474)
    spot(ao,f.x,f.z,.64,.64,.66)
    if(inCell(data,f))lantern(b,f,city.height(f.x,f.z),near)
  }
  for(const a of seats){
    const f=radial(a,13.132)
    spot(ao,f.x,f.z,1.92,.887,.643,Math.atan2(f.v,f.u))
    if(inCell(data,f))seat(b,f,city.height(f.x,f.z),near)
  }
  for(const [x,z,w] of [[-21.92,28.749,23.93],[20.854,28.382,23.659],[-21.812,19.249,23.75],[20.688,18.825,23.829]]){
    const f=local(stationAxis,x,z)
    if(inCell(data,f))hedge(b,city,f,w,Math.round((x+44)*z*93),near)
    if(near){
      const curb=local(f,0,z>22?1.203:-1.288)
      if(inCell(data,curb))kerb(b,city,curb,w+1.18)
    }
  }
  for(const t of [-33.862,-9.991,8.885,32.958]){
    const f=local(stationAxis,t,23.737,0,1)
    if(inCell(data,f))hedge(b,city,f,8.655,Math.floor(t*23.4),near)
  }
  for(const [x,z] of [[-7.345,25.824],[6.582,25.795],[-24.974,44.972],[24.51,44.697],[-41.334,26.832],[39.784,30.798]]){
    const f=local(stationAxis,x,z)
    spot(ao,f.x,f.z,.64,.64,.66)
    if(inCell(data,f))lantern(b,f,city.height(f.x,f.z),near,Math.abs(x)<10)
  }
  for(let k=0;k<8;k++){
    const t=-47.733+k*1.704,pt=local(stationAxis,t,21.826)
    if(!inCell(data,pt))continue
    b.pole(pt,0,city.height(pt.x,pt.z)-.033,0,.224,.267,0xd19637,M.concrete,9,.163)
    b.contacts?.circle(pt.x,pt.z,.204)
  }
}
