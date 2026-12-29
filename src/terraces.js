import {jets,fountainFrame} from './fountain.js'
import {rotunda} from './rotunda.js'
import {along,edge,inside,random} from './geo.js'
import {M,local,pos,frame,tint} from './mesh.js'
import {roofSurface} from './buildings.js'
import {depth,longitudinal,quay} from './quay-profile.js'
import {stringer} from './quay-steps.js'
import {lower,upper} from './esplanade.js'
import {descents} from './terrace-grade.js'
import {stands,terraces} from './esplanade-data.js'

const concrete=0xc6beb1,cap=0xd6d2c9,chrome=0x9fabad,steel=0x344047
export const bedIds=[1469761311,1469761312,1469761314]
export function lawnBed(b,g,city,o,lod){
  const y=lower,level=y+.523
  const p=o.rings[0],rand=random(o.id)
  roofSurface(b,o.rings,level,0x69763f,M.turf)
  for(let i=0;i<p.length/2;i++){
    const f=edge(p,i),w=f.len
    b.face(f,w*.5,y-.23,0,w,.753,0x948f88,M.formed)
    b.box(f,w*.5,level-.06,0,w+.071,.108,.218,cap,M.concrete,4)
    if(lod===0){
      b.face(f,w*.5,y+.01,.011,w,.081,0x534c3e,M.formed)
      for(let j=1.48;j<w;j+=1.48)b.face(f,j,y,.014,.017,.452,0x716b68)
    }
  }
  if(lod!==0)return
  const [a,d,c,e]=o.box
  for(let i=0;i<236;i++){
    const x=a+rand()*(c-a),z=d+rand()*(e-d)
    if(!inside(x,z,p)||!inside(x+.2,z-.21,p)||!inside(x-.2,z+.21,p))continue
    const h=.085+rand()*.16,k=rand()*6.28
    const f=frame(x,z,Math.sin(k),Math.cos(k))
    const col=tint(0x788548,.778+rand()*.32)
    for(let j=0;j<4;j++){
      const n=(j-1.6)*.05
      b.tri(pos(f,n-.018,level,n),pos(f,n+.02,level,n),pos(f,n*2,level+h*(.6+rand()*.4),-n),col,M.plain,[0,1,0])
    }
  }
}
function actual(p){
  const w=[]
  for(let i=0;i<p.length;i+=2)w.push(...along(quay,p[i],p[i+1]))
  return w
}
function owns(data,f){
  return f.x>=data.x-96&&f.x<data.x+96&&f.z>=data.z-96&&f.z<data.z+96
}
function retaining(b,p,near){
  const level=upper+.207
  roofSurface(b,[p],level,0x757b48,M.turf)
  for(let i=0;i<p.length/2;i++){
    const f=edge(p,i),w=f.len
    // Continuous plinth behind individually set slabs. The sloping access
    // routes and the ground surface hide the buried portion.
    b.contacts?.rect(f,w*.5,0,w,.201)
    b.face(f,w*.5,lower-.33,-.007,w+.026,level-lower+.331,0x807d75,M.formed)
    const n=near?Math.max(1,Math.round(w/2.63)):1,s=w/n
    for(let j=0;j<n;j++){
      const a=s*(j+.5)
      const col=tint(concrete,.933+.028*((i+j*3)%5))
      b.face(f,a,lower-.083,.012,s-.016,level-lower+.074,col,M.formed)
      if(!near)continue
      for(const d of [-.143,.143]){
        const v=a+s*d*2.7
        for(let l=0;l<3;l++)b.face(f,v,lower+.86+l*1.54,.034,.023,.023,0x686660)
      }
    }
    b.box(f,w*.5,level-.078,0,w+.121,.147,.311,cap,M.concrete,4)
    if(!near)continue
    b.face(f,w*.5,lower,.049,w,.185,0x676059,M.formed)
    b.face(f,w*.5,level-.193,.047,w,.03,0x6d6960)
    b.box(f,w*.5,level-.079,.107,w,.047,.107,0x86867e,M.formed)
  }
}
function stairs(b,f,s,near,i){
  const {width:w,hi,lo,len}=s
  const h=hi+.057,l=lo+.018,steps=Math.max(2,Math.round((h-l)/.155))
  const run=len/steps,rise=(h-l)/steps
  b.contacts?.stairs(f,0,-.388,w,.409,len+.416,l,h)
  b.flat(f,0,h,-.204,w,.417,cap,M.concrete)
  b.flat(f,0,l,len+.161,w,.33,concrete,M.formed)
  const rand=random(71918+i)
  for(let j=0;j<steps;j++){
    const d=j*run,y=h-j*rise
    const shade=.91+rand()*.13
    b.flat(f,0,y,d+run*.5,w+.018,run+.009,tint(0xbdb7ac,shade),M.formed)
    b.face(f,0,y-rise-.007,d+run,w+.018,rise+.007,tint(0xaca497,shade),M.formed)
    if(!near)continue
    b.face(f,0,y-.027,d+run+.007,w,.026,tint(cap,shade),M.concrete)
    if(j===0||j===steps-1)b.flat(f,0,y+.004,d+run-.085,w,.061,0xd7b64f,M.plastic)
  }
  for(const sign of [-1,1]){
    const t=sign*(w*.5+.099)
    stringer(b,f,t,.231,-.217,len+.145,h-.782,l-.721,1.008,0xb7af9f,M.formed)
    stringer(b,f,t,.274,-.236,len+.166,h+.222,l+.283,.089,cap,M.concrete)
    b.contacts?.rect(f,t,len*.5,.221,len+.443)
    const n=Math.max(2,Math.round(len/1.53))
    for(let j=0;j<=n;j++){
      const d=j*len/n,y=h+(l-h)*j/n
      b.pole(f,t,y+.206,d,.036,.876,steel,M.rail,5)
      if(near)b.pole(f,t,y+.289+j*.061/n,d,.064,.05,chrome,M.metal,6)
    }
    for(const a of [1.079,.717])b.rod(pos(f,t,h+a),pos(f,t,l+a,len),.033,chrome,M.metal,6)
    if(near)for(const d of [0,len]){
      const e=d===0?-.3:len+.3,y=(d===0?h:l)+1.079
      b.rod(pos(f,t,y,d),pos(f,t,y,e),.034,chrome,M.metal,6)
      b.pole(f,t,y-.215,e,.034,.219,chrome,M.metal,6)
    }
  }
}
function bleachers(b,f,p,near){
  const len=Math.hypot(p[0]-p[2],p[1]-p[3])
  const width=Math.hypot(p[0]-p[6],p[1]-p[7])
  const rows=12,tread=len/rows,h=upper+.067,rise=(h-lower-.013)/rows
  const rand=random(88048)
  b.contacts?.rect(f,width*.5,len*.5,width,len)
  for(let j=0;j<rows;j++){
    const d=tread*(j+.5),y=h-j*rise
    const col=tint(0xb7b2a7,.914+rand()*.151)
    b.box(f,width*.5,lower-.224,d,width,y-lower+.224,tread+.008,col,M.formed,4)
    if(!near)continue
    b.face(f,width*.5,y-.039,d+tread*.5+.013,width,.039,0xdbd6c6,M.concrete)
    for(let i=0;i<6;i++){
      const a=width*(i+.5)/6
      b.flat(f,a,y+.008,d,width/6-.026,tread-.025,tint(cap,.855+rand()*.129),M.formed)
      if(i>0)b.face(f,width*i/6-.009,y-rise,d+tread*.5+.011,.019,rise,0x827561,M.formed)
    }
  }
}
export function tiers(b,data,lod){
  if(lod>1||Math.abs(longitudinal(data.x,data.z)-416)>449||Math.abs(depth(data.x,data.z)-52)>212)return
  if(owns(data,fountainFrame))jets(b,lod===0)
  if(owns(data,local(quay,616.46,74.2)))rotunda(b,lod===0)
  for(const row of terraces){
    const p=actual(row)
    if(owns(data,{x:(p[0]+p[4])/2,z:(p[1]+p[5])/2}))retaining(b,p,lod===0)
  }
  for(const p of stands){
    const len=Math.hypot(p[0]-p[6],p[1]-p[7])
    const f=local(quay,p[0],p[1],(p[6]-p[0])/len,(p[7]-p[1])/len)
    if(owns(data,f))bleachers(b,f,p,lod===0)
  }
  descents.forEach((s,i)=>{
    const f=local(quay,s.t,s.d,s.u,s.v)
    if(owns(data,f))stairs(b,f,s,lod===0,i)
  })
}
