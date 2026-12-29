import {theatreSeating} from './theatre-square.js'
import {closestOnPath,clamp} from './geo.js'
import {local,M,pos} from './mesh.js'
import {depth,longitudinal,quay} from './quay-profile.js'
import {highWalk} from './esplanade.js'
import {emitter} from './lighting.js'
import {bedIds} from './terraces.js'

const iron=0x303536,bronze=0x705038
function location(f){
  const t=longitudinal(f.x,f.z),d=depth(f.x,f.z)
  return d< -21||d>146||t< -802||t>761?null:{t,d}
}
function facing(f,a){
  const u=1/Math.hypot(1,a)
  f.u=u*(quay.u-a*quay.v);f.v=u*(quay.v+a*quay.u)
}
export function benchDirection(f,city){
  if(theatreSeating(f))return
  const q=location(f)
  if(q){
    const {t,d}=q
    if(t>130&&t<328&&d>21)for(const o of city.buildings.query(f.x,f.z,2.4)){
      if(!bedIds.includes(o.id))continue
      const hit=closestOnPath(f.x,f.z,o.rings[0],true)
      if(hit.d>1.92||hit.d<.005)continue
      f.u=(f.z-hit.z)/hit.d;f.v=(hit.x-f.x)/hit.d
      return
    }
    facing(f,t<0?-.098:t>439?.218:(highWalk(t+4)-highWalk(t-4))*.125)
    if(t>119&&t<420&&d>highWalk(t)+13){
      const hit=city.nearestLine(f.x,f.z,6,l=>l.tags?.barrier==='cable_barrier')
      if(hit&&hit.d<2.8){f.u=-f.u;f.v=-f.v}
    }
    return
  }
  const hit=city.nearestLine(f.x,f.z,27,l=>l.k<=1)
  if(hit&&hit.d>.1){f.u=(hit.z-f.z)/hit.d;f.v=(f.x-hit.x)/hit.d}
}
export function seating(b,f,y,p,bench,near){
  const stone=p.tags?.material==='concrete',back=p.tags?.backrest!=='no'
  if(!stone&&back&&!(p.tags?.seats>=4)){
    bench(b,f,y)
    return
  }
  const seats=clamp(Number(p.tags?.seats)||3,2,7)
  const w=.482*seats
  b.contacts?.rect(f,0,0,w,.557)
  if(stone){
    b.box(f,0,y-.097,0,w-.21,.248,.412,0x645e58,M.wash,4)
    b.box(f,0,y+.142,0,w,.302,.536,0xc3b9a7,M.formed,4)
    b.box(f,0,y+.438,0,w+.006,.037,.542,0xded3ba,M.concrete)
    if(near)for(const s of [-1,1])b.box(f,w*.441*s,y+.111,0,.098,.073,.482,0x323535,M.rail)
    return
  }
  const dark=0x3e3732,wood=0x88532f
  for(const s of [-1,1]){
    const a=w*.394*s
    b.box(f,a,y-.115,0,.079,.539,.464,dark,M.rail,4)
    if(back)b.rod(pos(f,a,y+.35,-.181),pos(f,a,y+.933,-.309),.039,iron,M.metal,4)
  }
  if(near){
    for(let i=0;i<5;i++)b.box(f,0,y+.406,(i-2)*.108,w,.062,.1,wood,M.wood,4)
    if(back)for(let i=0;i<4;i++)b.box(f,0,y+.528+i*.11,-.197-i*.022,w,.097,.076,wood,M.wood)
  }else{
    b.box(f,0,y+.41,0,w,.051,.502,wood,M.wood,4)
    if(back)b.box(f,0,y+.547,-.238,w,.397,.05,wood,M.wood)
  }
}
function lanterns(b,f,y,h,near){
  const r=y+h-1.08
  b.pole(f,0,y-.384,0,.115,h-.224,iron,M.rail,7,.055)
  b.pole(f,0,y+.01,0,.185,.88,iron,M.metal,7,.131)
  if(near){
    b.pole(f,0,y+.879,0,.144,.165,iron,M.rail,7,.094)
    b.pole(f,0,r-.754,0,.099,.063,bronze,M.metal,7)
    b.pole(f,0,r+.274,0,.083,.237,iron,M.rail,7,.012)
  }
  for(const s of [-1,1]){
    const t=.715*s
    b.rod(pos(f,0,r-.316,0),pos(f,t,r+.079,0),.044,iron,M.rail)
    b.pole(f,t,r,0,.071,.241,iron,M.metal,6,.178)
    b.pole(f,t,r+.231,0,.176,.52,0xffd791,M.light,6,.268)
    b.pole(f,t,r+.746,0,.307,.227,iron,M.rail,6,.037)
    if(near){
      for(const a of [-1,1])b.rod(pos(f,t+.156*a,r+.207,0),pos(f,t+.242*a,r+.781,0),.022,iron,M.rail,4)
      b.pole(f,t,r+.975,0,.053,.105,iron,M.metal,6,.011)
      b.rod(pos(f,t,r+.083,0),pos(f,0,r+.059,0),.026,iron,M.rail,4)
    }
  }
  emitter(b,pos(f,0,r+.433,0),15,1.31)
}
export function mappedLight(b,f,y,p,near){
  const q=location(f),h=p.h||6.33
  if(q)facing(f,q.t<0?-.102:q.t>429?.212:.139)
  b.contacts?.circle(f.x,f.z,.15)
  const led=p.tags?.lamp_type==='led',mounted=p.tags?.lamp_mount==='wall'
  if(!led&&q&&q.d<highWalk(q.t)+6&&q.t<433)return lanterns(b,f,y,h,near)
  const n=Number(p.tags?.['light:count']||p.tags?.['lamp:count'])||1
  const head=mounted?local(f,0,0,0,1):f
  b.pole(f,0,y-.39,0,.114,h+.234,iron,M.rail,6,.056)
  if(near){
    b.pole(f,0,y-.116,0,.173,.341,iron,M.rail,7,.134)
    b.pole(f,0,y+.171,0,.139,.04,0x6f7072,M.metal,7)
    b.pole(f,0,y+h-.42,0,.078,.093,0x636462,M.rail,7)
  }
  for(let k=0;k<n;k++){
    const s=k===1?1:-1,t=(led?.472:.601)*s
    b.rod(pos(head,0,y+h-.338,0),pos(head,t,y+h-.124,0),.039,iron,M.rail,5)
    b.box(head,t,y+h-.182,0,.469,.12,.27,iron,M.rail)
    b.box(head,t,y+h-.199,0,.413,.023,.228,led?0xe1e7de:0xffe6bc,M.light)
    if(near)b.box(head,t,y+h-.064,0,.337,.043,.245,0x455356,M.metal,4)
  }
  emitter(b,pos(f,0,y+h-.211,0),14,n===1?.96:1.13)
}
