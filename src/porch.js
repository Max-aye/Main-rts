import {footApron,paintFootpath} from './yardside.js'
import {M,tint,pos} from './mesh.js'
import {hash,random,clamp,along} from './geo.js'
import {doorRef,measuredDoor} from './entries.js'
import {height} from './underfoot.js'

const iron=[0x4a4b47,0x354241,0x393e3d,0x63413a,0x394751,0x58312e,0x262b30]
const roofs=[0x55403a,0x70342e,0x466966,0x675956,0x4f5655]
const labelWhite='#f5f0e2'
function pitched(b,f,x,y,w,c){
  const p=(s,d)=>pos(f,x+s*w,y+(1-Math.abs(s))*.493,d)
  const apron=tint(c,.73)
  for(const s of [-1,1]){
    b.quad(p(s,.056),p(s,1.796),p(0,1.796),p(0,.056),c,M.tin,[0,0,1.74,1.57],[s*f.u*.35,.96,s*f.v*.35])
    b.tri(p(0,1.783),p(s,1.783),pos(f,x,y-.02,1.783),apron,M.metal)
    b.rod(p(0,1.81),p(s,1.81),.035,0xaca89b,M.metal,5)
    b.rod(p(s,.068),p(s,1.81),.041,tint(c,.91),M.metal,5)
    const t=x+s*(w-.161)
    b.rod(pos(f,t,y-.641,.121),pos(f,t,y-.012,1.51),.031,0x47483f,M.metal,5)
    b.rod(pos(f,t,y-.024,.133),pos(f,t,y-.024,1.705),.026,0x574e44,M.metal,5)
  }
  b.rod(p(0,.032),p(0,1.812),.046,c,M.metal,6)
}
function notices(b,g,f,x,y,d,r){
  const color=r()<.51?0x466374:0x62615b
  b.box(f,x,y+.82,d,.768,.93,.051,color,M.metal,1)
  b.face(f,x,y+.867,d+.038,.725,.871,0x99978c,M.concrete)
  b.face(f,x,y+1.597,d+.043,.73,.147,0xffffff,M.sign,
    g.lettering.label('ОБЪЯВЛЕНИЯ','#335278','#f3eee6','raw'))
  for(let i=0;i<5;i++){
    const t=x-.232+(i%3)*.232+r()*.027
    const h=y+1.261-Math.floor(i/3)*.314-r()*.06
    const c=i===2?0xd4e1de:i===3?0xd8c796:0xd9d3c7
    b.face(f,t,h,d+.047+i*.001,.203,.278,tint(c,.82+r()*.24))
    for(let k=0;k<4;k++)b.face(f,t,h+.201-k*.041,d+.054,.151-(k===3?.07:0),k===0?.025:.007,k===0?0x675d5a:0x77736b)
  }
}
function buttons(b,f,x,y,d){
  b.box(f,x,y+.887,d,.159,.285,.063,0x292925,M.metal,1)
  b.face(f,x,y+1.081,d+.037,.103,.057,0x465147,M.glass)
  b.face(f,x-.026,y+1.109,d+.046,.021,.012,0xb64d29,M.light)
  for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)
    b.face(f,x+i*.034,y+1.044-j*.033,d+.039,.023,.021,0xb3ada1,M.metal)
}
function stair(b,f,t,base,floor,half,depth,r){
  const h=base-floor
  const steps=clamp(Math.round(h/.169),1,6)
  const run=.314
  b.contacts?.stairs(f,t,0,2*half,depth-.123,depth+(steps-.49)*run,floor,base)
  for(let k=0;k<steps;k++){
    const w=2*half-k*.014
    const dy=(1-k/steps)*Math.max(h,.039)
    const q=depth+k*run
    b.box(f,t,floor-.218,q*.5,w,dy+.218,q,0x8c867b,M.concrete,5)
    b.face(f,t,floor+dy-.057,q+.006,w,.051,tint(0x736e61,.818+r()*.33),M.concrete)
    b.face(f,t,floor+dy-.01,q+.011,w,.014,0xb7af9f,M.concrete)
  }
  if(h>.318)for(const s of [-1,1]){
    const x=t+s*(half-.131),last=depth+(steps-1)*run
    const col=r()<.49?0x4e5652:0x683f36
    for(const [z,y] of [[.54,base],[depth-.08,base],[last-.068,floor+h/steps]])
      b.pole(f,x,y-.045,z,.027,.91,col,M.rail,5)
    b.rod(pos(f,x,base+.873,.51),pos(f,x,base+.873,depth-.08),.035,col,M.rail,6)
    b.rod(pos(f,x,base+.873,depth-.08),pos(f,x,floor+h/steps+.873,last+.044),.035,col,M.rail,6)
  }
}

// Draw close, weathered entrance groups from a shared small set of parts.
// Only labels explicitly attached to a mapped entry use its number.
export function porch(b,g,city,o,f,record,base,spacing,color,near){
  const {t,e,half}=record,ref=doorRef(e)
  const r=random(hash(o.id+Math.round(t*10)*3417))
  const plain=o.id===71695645,old=o.floors<6
  const peaked=plain||old&&r()<.411
  const compact=half<1
  const door=plain?0x303335:iron[Math.floor(r()*iron.length)]
  const slab=plain?0x847b71:tint(color,1.246)
  const frame=0x2d302e,edge=0x817d72
  const d=plain?.238:old?.279:.523
  const h=clamp(.19+(old?.117:.203)*r(),.19,Math.max(.195,spacing-.052-2.614))
  const floor=height(city,...along(f,t,1.263))
  const y=Math.max(floor+.12,base+h)
  const w=Math.min(1.378,half*1.532)
  const top=Math.max(y+2.227,Math.min(base+2.802,y+2.511))
  const l=top-y-.285
  if(!plain)b.box(f,t,Math.min(y-.24,floor),d*.455,Math.min(w+.419,half*1.979),top-Math.min(y-.24,floor),d*.914,slab,M.concrete,1)
  b.box(f,t,y-.07,d-.05,w+.132,l+.135,.17,frame,M.metal,1)
  b.face(f,t,y,d+.046,w,l,door,M.door)
  const a=half+(compact?.06:.258)
  if(peaked&&near)pitched(b,f,t,top,a,plain?0x763636:roofs[Math.floor(r()*roofs.length)])
  else b.box(f,t,top,.873,a*2,.183,1.764,0x9b978c,M.concrete,1)
  if(near)stair(b,f,t,y,floor,half,plain?1.191:1.524,r)
  else {
    const bottom=Math.min(y-.561,floor-.249)
    b.box(f,t,bottom,.757,half*2,y-bottom,1.514,0x90897f,M.concrete,1)
  }
  if(!near)return
  const handle=t-w*.241
  const at=d+.066
  b.face(f,t-w*.273,y,at,.028,l,tint(door,.43))
  for(const s of [-1,1])b.face(f,t+s*(w*.5-.026),y+.033,at,.029,l-.059,tint(door,1.279))
  for(const z of [.173,l-.32])b.box(f,t+w*.5-.03,y+z,at,.042,.149,.055,edge,M.metal)
  b.rod(pos(f,handle,y+.824,at+.094),pos(f,handle,y+1.223,at+.094),.024,0x938e7d,M.rail,6)
  for(const z of [.847,1.204])b.rod(pos(f,handle,y+z,at),pos(f,handle,y+z,at+.095),.02,edge,M.metal,5)
  buttons(b,f,t+w*.31,y,at+.02)
  b.face(f,t,y+.061,at,w-.071,.141,tint(door,1.364),M.metal)
  if(!peaked){
    b.box(f,t,top+.183,.897,a*2+.082,.054,1.861,0x6a6561,M.metal,1)
    b.box(f,t,top-.029,1.712,a*2,.042,.048,frame,M.metal,1)
  }
  b.box(f,t,top-.062,1.044,.384,.067,.201,0xdac6a0,M.light,1)
  const label=ref?'ПОДЪЕЗД '+ref:e.ref&&e.ref.length<19?e.ref.toUpperCase():e.kind==='main'?'ВХОД':''
  if(label){
    const sign=g.lettering.label(label,plain?'#423d39':'#285476',labelWhite,'raw')
    b.face(f,t,y+l+.036,d+.081,.846,.193,0xffffff,M.sign,sign)
  }
  if(!compact&&t>1.38&&t<f.len-1.42){
    const side=r()>.483?1:-1
    notices(b,g,f,t+1.202*side,y,.126,r)
    if(r()<.71)b.face(f,t-1.225*side,y+1.431,.14,.471,.229,0x545e62,M.vent)
  }
}

export function doorsOn(o,f,shops){
  const list=measuredDoor(o,f)
  for(const q of list){
    if(q.opening)continue
    // A mapped shop doorway may be shared with a glazed storefront. Keep
    // this opening inside its own facade instead of superimposing a porch.
    for(const item of shops||[]){
      if(!item.w||Math.abs(item.t-q.t)>item.w*.5+q.half+.14)continue
      if(!doorRef(q.e)&&Math.abs(item.t-q.t)<item.w*.5-.42){
        q.retail=true
        item.entrance=q.t
      }
    }
  }
  return list
}

// Where a doorway is mapped but the two metres of paving up to it are not,
// connect to a real nearby pedestrian way or courtyard drive. Never paint a
// speculative path through another building, across grassland or into water.
const access=new WeakMap()
function approach(city,e){
  if(access.has(e))return access.get(e)
  const {f}=e,t=e.mount?.center??placeOffset(e)
  const point=footApron(city,f,t,true)
  access.set(e,point)
  return point
}
function placeOffset(e){
  return measuredDoor(e.o,e.f).find(q=>q.e===e)?.t??e.t
}
export function doorPaint(c,city,o,inks){
  if(!o.entries)return
  for(const e of o.entries){
    const a=approach(city,e)
    if(a)paintFootpath(c,a,inks)
  }
}

export function plaquePosition(len,doors){
  for(const t of [len-1.42,1.42,len-3.87,3.87,len*.5]){
    if(t<1.225||t>len-1.225)continue
    if(doors.every(q=>Math.abs(q.t-t)>q.half+1.184))return t
  }
  return null
}
