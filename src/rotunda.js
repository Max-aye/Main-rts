import {along} from './geo.js'
import {Batch,frame,M,pos} from './mesh.js'
import {quay} from './quay-profile.js'
import {colonnade} from './esplanade-data.js'
import {emitter} from './lighting.js'

const pearl=0xe6e5df,aluminium=0xb6b9b8,chrome=0x9ca8af
const curb=0x7d7772,nose=0xaea698,tile=0xbfb5ac,slate=0x394550
function sample(line){
  let total=0
  const p=[]
  for(const [x,z] of line){
    if(p.length){
      const a=p.at(-1)
      total+=Math.hypot(x-a.x,z-a.z)
    }
    p.push({x,z,len:total})
  }
  return u=>{
    const v=u*total
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i]
      if(v>b.len&&i!==p.length-1)continue
      const t=(v-a.len)/(b.len-a.len)
      return [a.x+t*(b.x-a.x),a.z+t*(b.z-a.z)]
    }
  }
}
// Interpolate the inner and outer arcs separately. They do not have a
// common centre, and the river side of the mapped canopy is much longer.
function sections(){
  const p=colonnade[0],points=[]
  for(let i=0;i<p.length;i+=2)points.push(along(quay,p[i],p[i+1]))
  const outer=sample(points.slice(0,13)),inner=sample(points.slice(13).reverse())
  return u=>{
    const [x,z]=inner(u),[X,Z]=outer(u)
    const w=Math.hypot(x-X,z-Z)
    return {...frame(x,z,(Z-z)/w,(x-X)/w),w,u0:u}
  }
}
export const rib=sections()
const height=8.25,deck=height+.529
function platform(b,a,c,near){
  const far=(q,v)=>pos(q,0,v,q.w+.14)
  const p=(q,v,d)=>pos(q,0,v,d)
  b.quad(far(a,deck),far(c,deck),p(c,deck,0),p(a,deck,0),tile,M.formed)
  b.quad(far(a,height-.181),far(c,height-.181),far(c,deck),far(a,deck),curb,M.formed)
  const S=4,step=.339,rise=(deck-height-.012)/S
  for(let j=0;j<S;j++){
    const d=-j*step,y=deck-rise*j
    b.quad(p(c,y-rise-.007,d),p(a,y-rise-.007,d),p(a,y,d),p(c,y,d),curb,M.formed)
    b.quad(p(a,y-rise,d),p(c,y-rise,d),p(c,y-rise,d-step),p(a,y-rise,d-step),nose,M.formed)
    if(near){
      b.rod(p(a,y+.003,d-.008),p(c,y+.003,d-.008),.013,chrome,M.metal,4)
      b.rod(p(a,y-rise,d-.004),p(c,y-rise,d-.004),.016,slate,M.rail,4)
    }
  }
  if(near)b.rod(p(a,deck+.001,.05),far(a,deck+.001),.007,curb,M.concrete,4)
}
function pillar(b,f,end,near){
  const z=f.w*(end?.554:.713),radius=end?.324:.243
  const [x,v]=along(f,0,z)
  b.contacts?.circle(x,v,radius+.082)
  const segments=[
    [.0,radius+.09,0],[.12,radius+.046,0],[.43,radius,.015],
    [2.41,radius*.842,.049],[2.91,radius*.975,.042],
    [3.29,radius*1.341,.021],[3.58,radius*1.985,-.017],[3.76,radius*2.347,-.058]
  ]
  const detail=near?10:6
  for(let j=1;j<segments.length;j++){
    const [y,r,d]=segments[j-1],[a,s,u]=segments[j]
    b.pole(f,0,deck+y,z+(d+u)*.5,r,a-y+.003,j===1?chrome:pearl,j===1?M.rail:M.plastic,detail,s)
  }
  b.box(f,0,deck+3.683,f.w*.5,.442,.259,f.w+.34,pearl,M.plastic,4)
  if(end){
    b.box(f,0,deck+.014,z+.073,1.076,.267,1.055,pearl,M.formed,4)
    b.box(f,0,deck+.079,z-.344,.639,3.669,.527,pearl,M.plastic)
    b.contacts?.rect(f,0,z-.312,.652,.551)
  }
  if(near){
    b.pole(f,0,deck+3.382,z,.392,.071,chrome,M.rail,detail,.431)
    b.pole(f,0,deck+3.737,.482,.149,.111,0xf4eccf,M.light,9)
    emitter(b,pos(f,0,deck+3.648,.48),7,.514)
  }
}
function arc(f,k){
  // Rolled edges curl both ends of each transverse aluminium rib.
  const [h,d]=[
    [3.541,.135],[3.601,-.156],[3.737,-.303],[3.983,-.417],[4.225,-.364],[4.433,-.163],[4.502,.124],
    [4.526,f.w*.5],[4.511,f.w-.13],[4.42,f.w+.149],[4.184,f.w+.316],[3.927,f.w+.336],[3.697,f.w+.233],[3.554,f.w-.022]
  ][k]
  return pos(f,0,deck+h+.245*Math.sin(Math.PI*f.u0),d)
}
function canopy(b,f,g,near,corner){
  const pane=b.panes??=new Batch()
  const a=near?1:2
  for(let k=0;k<13;k+=a){
    const j=Math.min(13,k+a)
    const i=arc(f,k),p=arc(f,j),q=arc(g,j),r=arc(g,k)
    if(corner){
      b.rod(i,p,.104,pearl,M.rail,8)
      if(near)b.rod(i,p,.122,aluminium,M.rail,6)
    }
    if(k>4&&k<8){
      b.quad(i,r,q,p,pearl,M.metal,[0,0,1,1],[0,1,0])
      b.rod(p,q,.049,aluminium,M.rail,6)
    }else{
      pane.quad(i,r,q,p,0x7091ad,M.pane)
      if(k===0||k===4||k===8||k===12)b.rod(i,r,.047,aluminium,M.rail,6)
    }
  }
  if(!corner)return
  b.rod(arc(f,0),arc(f,13),.089,pearl,M.metal,6)
  if(near)b.rod(arc(f,6),arc(f,8),.093,pearl,M.rail,6)
}
export function rotunda(b,near){
  const n=8,div=near?4:2
  const sections=Array.from({length:n*div+1},(_,i)=>rib(i/(n*div)))
  if(b.contacts){
    const front=sections.flatMap(f=>[f.x,f.z])
    const back=sections.slice().reverse().flatMap(f=>along(f,0,f.w+.14))
    b.contacts.apron(front.concat(back),front,1.356,height,deck)
  }
  for(let i=0;i<sections.length-1;i++){
    const f=sections[i],g=sections[i+1]
    platform(b,f,g,near)
    canopy(b,f,g,near,i%div===0)
  }
  for(let i=0;i<=n;i++)pillar(b,sections[i*div],i===0||i===n,near)
  for(const f of [sections[0],sections.at(-1)]){
    for(let k=0;k<13;k++)b.rod(arc(f,k),arc(f,k+1),.124,pearl,M.rail,8)
    b.box(f,0,height-.075,f.w*.5,.156,.613,f.w+.103,curb,M.formed,4)
    b.contacts?.rect(f,0,f.w*.5,.148,f.w+.097)
    for(let k=0;k<4;k++)b.box(f,0,height-.069,-.182-.339*k,.138,.481-.133*k,.346,nose,M.formed,4)
  }
}
