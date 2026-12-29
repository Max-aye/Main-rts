import {along,random} from './geo.js'
import {local,M,pos,tint} from './mesh.js'
import {quay,crest,foreshore,flights,recesses} from './quay-profile.js'

const cement=0xcebfb0,chalk=0xe6e1d7
const cold=0xe6e4dc,shadow=0x9b9d99,teal=0x277591,iron=0x344452
// Solid sides of a sloping flight. Only the ends, top and outside faces
// need triangles, allowing long continuous weathered coping stones.
export function stringer(b,f,t,width,d1,d2,y1,y2,height,color,mat=M.stucco){
  const s=width*.5
  const p=pos(f,t-s,y1,d1),q=pos(f,t+s,y1,d1)
  const r=pos(f,t-s,y2,d2),s0=pos(f,t+s,y2,d2)
  const raise=([x,y,z])=>[x,y+height,z]
  const P=raise(p),Q=raise(q),R=raise(r),S=raise(s0)
  b.quad(r,s0,S,R,color,mat)
  b.quad(q,p,P,Q,color,mat)
  b.quad(p,r,R,P,color,mat)
  b.quad(s0,q,Q,S,color,mat)
  b.quad(R,S,Q,P,tint(color,1.035),mat)
  b.quad(p,q,s0,r,tint(color,.66),mat)
}
function quayFlight(b,row,near,seed){
  const [a,i,c,j,w]=row,dx=c-a,dz=j-i,run=Math.hypot(dx,dz),steps=32
  const f=local(quay,a,i,dz/run,-dx/run)
  const top=crest+.09,bottom=foreshore+.009,rise=(top-bottom)/steps,step=run/steps
  b.contacts?.stairs(f,0,-.56,w,.65,run+.56,bottom,top)
  const rand=random(3447+seed),wear=seed===1||seed===3
  const w2=w*.5,stain=wear?0x7db0b4:0xbdb9af
  b.flat(f,0,top,-.181,w,.369,cement,M.concrete)
  for(let k=0;k<steps;k++){
    const d=k*step,y=top-k*rise
    const light=rand()*.21+.86
    b.flat(f,0,y,d+step*.5,w,step,tint(wear?0x9ab2af:cement,light),M.wash)
    b.face(f,0,y-rise-.005,d+step,w,rise+.005,tint(stain,light),M.wash)
    if(!near)continue
    b.face(f,0,y-.025,d+step+.014,w,.025,tint(cement,light),M.concrete)
  }
  for(const s of [-1,1]){
    const t=s*(w2+.226)
    stringer(b,f,t,.494,-.19,run+.053,top-.62,bottom-.694,.934,chalk,M.wash)
    stringer(b,f,t,.517,-.203,run+.087,top+.304,bottom+.234,.084,0xd4cdbc,M.concrete)
    b.box(f,t,top-.326,-.482,.55,.749,.74,chalk,M.wash)
    b.box(f,t,bottom-.29,run+.351,.55,.583,.719,chalk,M.wash)
    b.contacts?.rect(f,t,run*.5,.414,run+1.23)
    if(near)for(let k=0;k<8;k++){
      const d=(k+.5)*run/8-.058,y=top+(bottom-top)*d/run
      b.face(local(f,t,0,0,s),s*d,y-.014,.253,.023,.29,0x928879,M.concrete)
    }
  }
}
function gardenEdge(b,city,t,d,width,thick){
  const f=local(quay,t,d)
  const side=(a,w)=>{
    const count=Math.ceil(w/2.2)
    for(let k=0;k<count;k++){
      const i=w*k/count-w*.5,j=w*(k+1)/count-w*.5-.008
      const u=city.height(...along(a,i))+.149,v=city.height(...along(a,j))+.149
      stringer(b,local(a,0,0,0,-1),0,.237,i,j,u-.318,v-.318,.318,k%8===0?0xc0baae:chalk,M.wash)
    }
  }
  for(const s of [-1,1]){
    side(local(f,0,s*thick*.5),width+.23)
    side(local(f,s*width*.5,0,0,1),thick)
  }
}
function pierLight(b,city,t,d){
  const f=local(quay,t,d)
  const y=city.height(f.x,f.z),iron=0x2d3536
  b.pole(f,0,y-.13,0,.191,.66,iron,M.metal,9,.148)
  b.pole(f,0,y+.524,0,.103,4.52,iron,M.metal,9,.067)
  b.pole(f,0,y+4.49,0,.112,.187,0x886332,M.metal,10)
  b.contacts?.circle(f.x,f.z,.15)
  for(let k=-1;k<=1;k++){
    const Y=y+(k===0?5.27:4.91),t=k*.557
    const [x,z]=along(f,t)
    if(k){
      b.rod(pos(f,0,y+4.08,0),pos(f,t,y+4.58,0),.044,iron,M.metal,6)
      b.pole(f,t,y+4.555,0,.042,.217,iron,M.metal,6)
    }
    b.pole(f,t,Y-.264,0,.051,.172,iron,M.metal,8,.159)
    b.ball(x,Y,z,.245,.238,.245,0xffedc9,M.light,9,6)
  }
}
function serviceArch(b,t,wide,near){
  const f=local(quay,t),depth=25.932,outer=35.169
  const head=crest-.187,h=foreshore,back=depth+.451
  b.box(f,0,h-.154,back,wide+.486,head-h,.243,0x151a1b,M.concrete,5)
  b.box(f,0,head-1.153,depth+1.411,wide+.854,1.14,2.473,cement,M.wash)
  b.box(f,0,h-.184,31,wide+.571,.241,10.994,0x857867,M.concrete)
  b.face(f,0,h+.153,back+.269,wide-.576,2.841,0x222627,M.metalSkin)
  b.box(f,0,h+1.549,back+.371,.116,3.015,.082,iron,M.metal)
  b.contacts?.rect(f,0,depth+.227,wide+.764,1.844)
  const half=wide*.5+.193
  for(const s of [-1,1]){
    const x=half*s
    b.box(f,x,h-.223,depth+1.351,.495,head-h+.318,2.716,cold,M.wash)
    stringer(b,f,x,.453,depth+2.434,outer,h-.152,h-.1,.327,shadow,M.wash)
    const p=(u,v,d)=>pos(f,x+u,v,d)
    const d=depth+2.435
    for(const a of [-.241,.241])b.quad(p(a,h-.13,d),p(a,h-.13,outer),p(a,h+.34,outer),p(a,head-.117,d),cement,M.wash)
    stringer(b,f,x,.524,d,outer+.067,head-.165,h+.257,.193,cold,M.wash)
    b.box(f,x,h-.106,outer,.493,.553,.194,cold,M.wash)
    b.contacts?.rect(f,x,(depth+outer)*.5,.497,outer-depth)
    if(near){
      b.rod(p(0,head+.02,depth+2),p(0,head+.823,depth+2),.034,teal,M.rail)
      b.box(f,x*.5,head+.794,depth+2,half,.064,.053,teal,M.metal)
      b.box(f,x*.5,head+.381,depth+2,half,.043,.039,iron,M.metal)
    }
  }
  b.contacts?.rect(f,0,depth+2.022,wide,.127)
}
export function lowerWalk(b,city,lod){
  if(lod>=2)return
  for(const [t,w] of recesses)serviceArch(b,t,w,lod===0)
  flights.forEach((v,i)=>quayFlight(b,v,lod===0,i))
  for(const [t,d] of [[-40,34.65],[-10,34.2],[27,35.35],[61.8,35.75]])pierLight(b,city,t,d)
  gardenEdge(b,city,-45.79,42.44,15.92,3.88)
  gardenEdge(b,city,-12,42.71,38,3.7)
  gardenEdge(b,city,16.68,44.415,17.1,4.37)
}
