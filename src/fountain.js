import {TAU,random} from './geo.js'
import {Batch,local,M,pos} from './mesh.js'
import {fountain} from './esplanade-data.js'
import {quay} from './quay-profile.js'

const circle=fountain[0]
let t=0,d=0
for(let i=0;i<circle.length;i+=2){t+=circle[i];d+=circle[i+1]}
t*=2/circle.length;d*=2/circle.length
export const fountainFrame=local(quay,t,d)
const level=7.02,deck=level+.034
const steel=0x9ea5a1
// A walk-through fountain. In the full shader the slab joints and drain slots
// use the same local metres as the nozzles, without extra mesh draw calls.
function pad(b,f){
  const n=96,r=16.09
  const p=a=>pos(f,r*Math.cos(a),deck,r*Math.sin(a))
  for(let i=0;i<n;i++){
    const a=TAU*i/n,k=TAU*(i+1)/n
    const x=p(a),z=p(k)
    b.tri(pos(f,0,deck),z,x,0xbfb5ac,M.fountain,[0,1,0],[0,0,r*Math.cos(k),r*Math.sin(k),r*Math.cos(a),r*Math.sin(a)])
    b.quad([x[0],level-.144,x[2]],[z[0],level-.144,z[2]],z,x,0x645d56,M.formed)
  }
}
function spray(b,f,radius,h,reach,near,rand){
  const water=b.panes??=new Batch()
  const n=near?11:7
  const salt=rand()*255|0
  const wave=(salt<<16)|0xacd3
  const angle=rand()*.36-.18
  const src=radius
  function arc(u){
    const y=h*4*u*(1-u)
    return [u*reach*angle,deck+y,src-reach*u]
  }
  for(let k=0;k<n;k++){
    const u=k/n,v=(k+1)/n
    const [x,y,z]=arc(u),[X,Y,Z]=arc(v)
    const w=.054+.128*u,q=.054+.128*v
    water.quad(pos(f,x-w,y,z),pos(f,x+w,y,z),pos(f,X+q,Y,Z),pos(f,X-q,Y,Z),wave,M.jet,[0,u,1,v])
    if(near){
      water.quad(pos(f,x,y,z-w),pos(f,x,y,z+w),pos(f,X,Y,Z+q),pos(f,X,Y,Z-q),wave,M.jet,[0,u,1,v])
    }
  }
  if(near){
    const [a,y,d]=arc(1)
    const jetH=.273+.119*rand()
    for(const s of [-1,1]){
      const A=pos(f,a-.27,y,d-.249*s),C=pos(f,a+.27,y,d+.249*s)
      const D=pos(f,a+.455,y+jetH,d+.406*s),E=pos(f,a-.455,y+jetH,d-.406*s)
      water.quad(A,C,D,E,wave,M.jet,[0,2,1,3])
    }
    b.pole(f,0,deck-.012,radius,.16,.026,steel,M.metal,10)
    b.pole(f,0,deck+.014,radius,.081,.017,0x232b30,M.rail,9)
    b.pole(f,0,deck+.029,radius,.044,.014,0x759ea8,M.light,7)
  }
}
export function jets(b,near){
  const f=fountainFrame,rand=random(17981)
  pad(b,f)
  for(const [r,n,h,len] of [[2.88,10,3.54,1.97],[6.68,16,2.38,1.15],[10.61,24,1.54,1.138]]){
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      spray(b,local(f,0,0,Math.cos(a),Math.sin(a)),r,h*(.877+.134*rand()),len,near,rand)
    }
  }
}
