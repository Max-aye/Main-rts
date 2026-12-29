import {hash,along,clamp,dist2,edge} from './geo.js'
import {frame,local,pos,M} from './mesh.js'
import {residence,garden} from './yards.js'

// Distribution-line details in residential streets. A small drop connects
// each service to the pole on its own side, not through the roof opposite.
const poles=new WeakMap()
const spans=new WeakMap()
function buildPole(o,city){
  const q=garden(city,o)
  if(!q.f||q.street.k>4||!q.street.name||!q.gas&&hash(o.id*472)%5===0)return null
  const side=q.gate<0?q.high-1.11:q.low+.912
  const dist=q.gas?.51:1.04
  const [x,z]=along(q.f,side,dist)
  if(city.blocked(x,z)||city.nearestLine(x,z,1.694,o=>o.k===0&&o.w>1.3))return null
  const t=city.nearestLine(x,z,10,l=>l.k<=6)
  if(t&&t.d<t.o.w*.5+.517)return null
  const f=local(q.f,side,dist)
  const e=edge(o.rings[0],q.front)
  const terminal=pos(e,.669,city.height(o.x,o.z)+Math.max(2.72,o.h-o.rise)-.43,.373)
  return {x,z,f,y:city.height(x,z),type:q.street.name,o,terminal}
}
function pole(o,city){
  if(!poles.has(o))poles.set(o,buildPole(o,city))
  return poles.get(o)
}
function neighbors(p,city){
  if(spans.has(p))return spans.get(p)
  let next=null,prev=null,min=55**2,back=min
  for(const o of city.buildings.query(p.x,p.z,59)){
    if(!residence(o)||p.o===o)continue
    const a=pole(o,city)
    if(!a||p.type!==a.type||p.f.u*a.f.u+p.f.v*a.f.v<.85)continue
    const x=a.x-p.x,z=a.z-p.z
    if(Math.abs(x*p.f.v-z*p.f.u)>8.4)continue
    const d=x*x+z*z
    if(d<9)continue
    if(x*p.f.u+z*p.f.v>0){
      if(d<min){next=a;min=d}
    }else if(d<back){prev=a;back=d}
  }
  const ends={next,prev}
  spans.set(p,ends)
  return ends
}
function cable(b,a,c,slack,radius,color){
  const count=clamp(Math.round(Math.hypot(a[0]-c[0],a[2]-c[2])/5.7),3,10)
  let p=a
  for(let j=1;j<=count;j++){
    const t=j/count
    const e=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t-4*t*(1-t)*slack,a[2]+(c[2]-a[2])*t]
    b.rod(p,e,radius,color,M.wire,3)
    p=e
  }
}
function insulator(b,f,y,d){
  b.pole(f,0,y,d,.019,.247,0x53504b,M.metal,4)
  b.pole(f,0,y+.116,d,.052,.102,0x506969,M.metal,6)
  b.pole(f,0,y+.142,d,.071,.036,0x738686,M.metal,6)
}
export function lineService(b,city,o,lod){
  const p=pole(o,city)
  if(!p)return
  const {next,prev}=neighbors(p,city)
  if(!next&&!prev)return
  const {f,y,terminal}=p
  const wire=0x342f2c,bracket=0x5c5148
  const h=7.49
  const old=hash(o.id*331)%4===0
  b.pole(f,0,y-.29,0,old?.153:.156,h+.5,old?0x746556:0xa59c8d,old?M.bark:M.concrete,7,.087)
  b.pole(f,0,y-.133,0,.187,1.126,0x857a6b,M.concrete,7,.154)
  b.box(f,0,y+h-.332,.01,.101,.108,1.457,bracket,M.metal,1)
  b.contacts?.circle(f.x,f.z,.164)
  if(lod===0){
    for(const d of [-.587,0,.587])insulator(b,f,y+h-.264,d)
    for(const z of [.99,3.54,5.63])b.pole(f,0,y+z,0,.156-.007*z,.043,bracket,M.metal,6)
    b.box(f,.018,y+1.482,.143,.174,.32,.053,0x82715c,M.metal,1)
  }
  if(next){
    const len=Math.sqrt(dist2(p.x,p.z,next.x,next.z))
    for(const d of [-.587,0,.587]){
      cable(b,pos(f,0,y+h-.071,d),pos(next.f,0,next.y+h-.071,d),len*(.014+.002*d),.014,wire)
    }
    if(!old)cable(b,pos(f,0,y+h-1.156),pos(next.f,0,next.y+h-1.156),len*.025,.024,0x343338)
  }
  if(lod===0){
    const p0=pos(f,0,y+h-1.817,-.116)
    cable(b,p0,terminal,.289,.016,0x383633)
    if(!next||!prev)b.rod(pos(f,0,y+h-2.158),pos(f,prev?1.116:-1.116,y-.092,-.069),.091,0x817567,M.concrete,6)
  }
}
// Local industrial poles follow the nodes of mapped distribution lines.
export function powerPosts(b,city,o,x,z){
  const p=o.p
  for(let i=0;i<p.length;i+=2){
    const X=p[i],Z=p[i+1]
    if(Math.round(X/192)*192!==x||Math.round(Z/192)*192!==z||city.blocked(X,Z))continue
    const j=i+2<p.length?i+2:i-2
    if(j<0)continue
    const L=Math.hypot(p[j]-X,p[j+1]-Z)
    if(L<5)continue
    const f=frame(X,Z,(p[j]-X)/L,(p[j+1]-Z)/L)
    const y=city.height(X,Z)
    b.pole(f,0,y-.365,0,.208,13.54,0x90897d,M.concrete,7,.101)
    b.box(f,0,y+12.701,0,.153,.133,2.96,0x675e57,M.metal,1)
    for(const d of [-1.21,1.21])insulator(b,f,y+12.82,d)
    b.contacts?.circle(X,Z,.222)
  }
}
