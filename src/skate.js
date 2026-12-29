import {M,local,tint,pos} from './mesh.js'
import {random} from './geo.js'

const cement=0xbbb5a9,edge=0xd4cfc5,cheek=0x837f77,steel=0x4c5558,orange=0xad5830
function lip(b,f,t,d,h,w){
  b.rod(pos(f,t-w*.5,h,d),pos(f,t+w*.5,h,d),.043,steel,M.metal,6)
}
// A quarter pipe is tessellated radially. The tangent at the bottom of the
// arc is horizontal, with separate cheek walls, coping and platform.
function quarter(b,f,h,w,r,near){
  const n=near?14:7,half=w*.5,deck=1.4
  b.box(f,0,h-.065,-deck*.5,w,r+.065,deck,cement,M.formed,4)
  lip(b,f,0,.02,h+r+.013,w+.058)
  b.contacts?.rect(f,0,(r-deck)*.5,w,deck+r-.114)
  for(let i=0;i<n;i++){
    const a=i*Math.PI*.5/n,j=(i+1)*Math.PI*.5/n
    const u=r*(1-Math.cos(a)),v=r*(1-Math.cos(j)),y=h+r*(1-Math.sin(a)),z=h+r*(1-Math.sin(j))
    const p=(s,k)=>pos(f,s*half,k?z:y,k?v:u)
    b.quad(p(-1,1),p(1,1),p(1,0),p(-1,0),cement,M.formed)
    for(const s of [-1,1]){
      b.quad(p(s,0),p(s,1),pos(f,s*half,h-.044,v),pos(f,s*half,h-.044,u),cheek,M.formed)
      if(near)b.rod(p(s,0),p(s,1),.029,orange,M.rail,4)
    }
  }
  if(r<1.34)return
  const posts=Math.ceil(w/1.49)
  for(let i=0;i<=posts;i++)b.pole(f,w*(i/posts-.5),h+r,-1.318,.036,1.022,steel,M.rail,5)
  for(const d of [1.01,.59])b.rod(pos(f,-half,h+r+d,-1.318),pos(f,half,h+r+d,-1.318),.032,steel,M.rail,6)
}
function bank(b,f,h,w,r,len,plateau,near){
  const a=-w/2,c=w/2,u=-plateau*.5,v=plateau*.5
  const top=h+r
  b.box(f,0,h-.067,0,w,r+.067,plateau,cheek,M.formed,4)
  b.flat(f,0,top+.011,0,w,plateau,edge,M.formed)
  for(const d of [1,-1]){
    const face=d===1?f:local(f,0,0,-1,0)
    const p=(t,i)=>pos(face,t,i?h:top+.011,i?v+len:v)
    b.quad(p(a,1),p(c,1),p(c,0),p(a,0),cement,M.formed)
    for(const t of [a,c]){
      b.tri(p(t,0),p(t,1),pos(face,t,h-.028,v),cheek,M.formed)
      if(near)b.rod(p(t,0),p(t,1),.023,steel,M.metal,4)
    }
    lip(b,face,0,v,top,w)
  }
  b.contacts?.rect(f,0,0,w,.892*len*2+v-u)
}
function rail(b,f,h,len){
  const n=Math.max(2,Math.round(len/1.7))
  for(let j=0;j<=n;j++){
    const t=len*(j/n-.5)
    b.pole(f,t,h-.035,0,.049,.497,steel,M.metal,6)
    b.box(f,t,h,0,.202,.045,.244,steel,M.metal)
  }
  lip(b,f,0,0,h+.467,len+.189)
  b.contacts?.rect(f,0,0,len+.16,.094)
}
export function skatePark(b,f,y,w,l,near){
  const h=y+.061
  const rand=random(14906)
  b.contacts?.stairs(f,0,-l*.5,w,0,l,h,h)
  b.box(f,0,y-.123,0,w,.161,l,0x6a6561,M.formed,4)
  const nx=near?10:1,nz=near?7:1
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=w*((i+.5)/nx-.5),d=l*((j+.5)/nz-.5)
    b.flat(f,a,h,d,w/nx-.018,l/nz-.018,tint(cement,.974+rand()*.054),M.formed)
  }
  quarter(b,local(f,-w*.5+2,-5,0,-1),h,10,1.921,near)
  quarter(b,local(f,-w*.5+2,6,0,-1),h,5.61,1.113,near)
  quarter(b,local(f,w*.5-2,4.2,0,1),h,11.38,1.607,near)
  bank(b,local(f,1.53,-3.18,0,1),h,5.32,.914,2.68,1.79,near)
  bank(b,local(f,12,-7.12,0,1),h,4.61,.564,1.909,1.36,near)
  rail(b,local(f,-8.156,-8.54),h,4.6)
  rail(b,local(f,3.8,5.33),h,5.6)
  for(const [x,z,len] of [[-7.89,6.055,4.31],[-.07,10.48,6.49],[6.79,-10.141,4.138]]){
    b.box(f,x,h,z,len,.37,.721,cement,M.formed,4)
    b.box(f,x,h+.372,z,len+.015,.056,.758,steel,M.metal)
    b.contacts?.rect(f,x,z,len,.738)
  }
}
