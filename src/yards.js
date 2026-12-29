// Derive a likely frontage for a small house. Keep surveyed fences, paths
// and cadastral outlines intact. The garden strips and unmarked boundaries
// are illustrative. No new links are inserted into the street network.
import {along,edge,hash,random,clamp,inArea,closestOnPath} from './geo.js'
import {M,frame,pos,tint,local} from './mesh.js'
import {vegetables,furrows} from './allotments.js'
import {inks} from './surface.js'

const plots=new WeakMap()
const shutters=[0x797265,0x966d57,0x707561,0x8c8672,0x786357,0x929486,0x796c5b,0x877861,0x5c6562]
const sheet=[0x397068,0x626b61,0x773e36,0x8c4232,0x827765,0x427287,0x59645b,0x5c3430,0x999693]
const doors=[0x984737,0x695a4d,0x7d7169,0x507578,0x486873,0x485a49,0x833e39]
const pick=(all,r)=>all[Math.floor(r()*all.length)]
const survey=new Map([
  [207003818,{front:'Московский проспект',setback:7.34,a:-11.58,b:9.55,gate:-7.9,h:1.867,wood:0x6b6660,iron:0x88473c,gas:true}],
  [206992090,{front:'Профсоюзная улица',setback:10.87,a:-15.53,b:13.21,gate:10.4,h:1.981,wood:0x889179,iron:0x806454}]
])
const projected=(x,z,f)=>(x-f.x)*f.u+(z-f.z)*f.v
const normalDist=(x,z,f)=>(z-f.z)*f.u-(x-f.x)*f.v
function isRoad(l){return l.k>=1&&l.k<=5&&l.w>2.32}
export function residence(o){
  return (o.type==='house'||o.annex==='dacha')&&o.roof!=='flat'&&!o.base&&o.floors<4&&!o.stores?.length&&!o.siblings&&
    o.box[2]-o.box[0]<38&&o.box[3]-o.box[1]<38
}
function plan(city,o){
  const found=survey.get(o.id),p=o.rings[0]
  const road=found?city.nearestLine(o.x,o.z,39,l=>l.name===found.front):
    city.nearestLine(o.x,o.z,41,l=>isRoad(l)&&l.name&&o.address?.startsWith(l.name))||
    city.nearestLine(o.x,o.z,35,isRoad)
  let front=-1,best=Infinity,w=0
  for(let i=0;i<p.length/2;i++){
    const f=edge(p,i)
    if(f.len<2.71)continue
    const [x,z]=along(f,f.len*.5)
    let score=-f.len
    if(road){
      const offset=normalDist(road.x,road.z,f)
      if(offset<.3)continue
      score=Math.hypot(x-road.x,z-road.z)+Math.abs(projected(road.x,road.z,f)-f.len*.5)*.216-f.len*.24
    }
    if(score<best){best=score;front=i;w=f.len}
  }
  const plan={front,w,street:road?.o}
  const gardenHouse=o.annex==='dacha'
  if(!road||front<0||road.d<6.4||road.d>35||w<3.51||!o.address&&!found&&!gardenHouse)return plan
  if(!found&&city.areas.at(o.x,o.z).some(a=>['hard','plaza','parking','park'].includes(a.type)&&inArea(o.x,o.z,a)))return plan
  const roadLength=Math.hypot(road.dx,road.dz)
  if(roadLength<.05)return plan
  let u=road.dx/roadLength,v=road.dz/roadLength
  if((road.z-o.z)*u-(road.x-o.x)*v<0){u=-u;v=-v}
  const rx=road.x-o.x,rz=road.z-o.z
  const distance=rz*u-rx*v
  if(distance<6.51||Math.abs(rx*u+rz*v)>8)return plan
  const r=random(hash(o.id+7365)),l=road.o
  const corner=frame(o.x,o.z,u,v)
  let a=0,b=0,depth=0
  for(let i=0;i<p.length;i+=2){
    const t=projected(p[i],p[i+1],corner)
    a=Math.min(a,t);b=Math.max(b,t);depth=Math.max(depth,normalDist(p[i],p[i+1],corner))
  }
  const setback=found?.setback??(l.w*.5+(l.k>3?3.452:l.k>1?2.22:1.274)+.52*r())
  if(distance-depth-setback<1.064||distance-depth-setback>18.36)return plan
  const f=local(corner,0,distance-setback)
  if(!found&&city.nearestLine(f.x,f.z,6.6,o=>o.k===11))return plan
  let low=a-(2.53+r()*3.43),high=b+2.92+r()*3.96
  // Meet adjacent plots near the middle of the free space, never cross the
  // next house or a surveyed driveway. Short frontage at street corners.
  const neighbors=city.buildings.query(o.x,o.z,29)
  for(const h of neighbors){
    if(h===o||!residence(h)||Math.abs(normalDist(h.x,h.z,corner))>14)continue
    const t=projected(h.x,h.z,corner)
    if(t<a)low=Math.max(low,(t*.5)+.07)
    if(t>b)high=Math.min(high,(t*.5)-.07)
  }
  low=found?.a??Math.max(-15.27,low);high=found?.b??Math.min(15.27,high)
  if(high-low<7.64)return plan
  const gate=found?.gate??(r()<.5?low+2.431:high-2.437)
  const hand=gate>0?-1:1,walk=gate+hand*2.412
  const slat=!!found?.wood||r()<(gardenHouse?.84:.61)
  const height=found?.h??(slat?(gardenHouse?.924:1.392):1.689)+.419*r()
  const color=found?.wood??pick(slat?shutters:sheet,r)
  const door=found?.iron??pick(doors,r)
  const pieces=[]
  const surroundings=city.lines.query(f.x,f.z,41).filter(q=>q.k<=6||q.k===11)
  const clearAt=(frame,t)=>{
    const [X,Z]=along(frame,t)
    if(city.blocked(X,Z))return false
    for(const o of surroundings){
      const clearance=o.k===11?1.77:o.w*.5+(o.k===0?.518:.694)
      if(X<o.box[0]-clearance||Z<o.box[1]-clearance||X>o.box[2]+clearance||Z>o.box[3]+clearance)continue
      if(closestOnPath(X,Z,o.p).d<clearance)return false
    }
    for(const h of neighbors){
      if(h.type==='canopy')continue
      const gap=.472
      if(X<h.box[0]-gap||Z<h.box[1]-gap||X>h.box[2]+gap||Z>h.box[3]+gap)continue
      if(closestOnPath(X,Z,h.rings[0],true).d<gap)return false
    }
    return true
  }
  const segment=(lo,hi,solid,kind)=>{
    if(hi-lo<.151)return
    const n=Math.max(1,Math.ceil((hi-lo)/.642))
    let open=null
    for(let i=0;i<n;i++){
      const left=lo+(hi-lo)*i/n,right=lo+(hi-lo)*(i+1)/n
      const clear=clearAt(f,(left+right)*.5)
      if(!clear){open=null;continue}
      if(!open){open={a:left,b:right,solid,kind};pieces.push(open)}
      else open.b=right
    }
  }
  const gateA=gate-1.727,gateB=gate+1.727
  segment(low,Math.min(walk-.631,gateA),true,'fence')
  segment(gateA,gateB,true,'gate')
  segment(Math.max(walk+.631,gateB),high,true,'fence')
  for(let i=pieces.length-1;i>=0;i--)if(pieces[i].b-pieces[i].a<.677)pieces.splice(i,1)
  if(!pieces.length)return plan
  const sideRuns=[]
  for(const [t,i] of [[low,-1],[high,1]]){
    const near=neighbors.some(b=>b!==o&&residence(b)&&Math.abs(normalDist(b.x,b.z,f))<21&&
      i*projected(b.x,b.z,corner)>0&&Math.abs(projected(b.x,b.z,corner)-t)<11)
    if(near&&i<0)continue
    if(!pieces.some(p=>Math.min(Math.abs(p.a-t),Math.abs(p.b-t))<.32))continue
    const toBack=local(f,t,.021,0,-1)
    let len=0
    const distance=Math.min(25,normalDist(f.x,f.z,corner)+depth+2.37)
    while(len<distance&&clearAt(toBack,len+.298))len+=.581
    if(len>2.067)sideRuns.push({f:toBack,pieces:[{a:0,b:len,kind:'fence',solid:true}]})
  }
  const entrance=edge(p,front)
  Object.assign(plan,{f,low,high,gate,walk,hand,slat,height,color,door,pieces,sideRuns,gas:found?.gas,
    depth:distance-depth-setback,post:r()>.55?0x766c5f:0x514b44,
    doorPoint:along(entrance,entrance.len*(1-.5/Math.max(1,Math.floor((entrance.len+.415)/(gardenHouse?2.933:entrance.len<6.45?2.505:2.706))))),setback})
  return plan
}
export function garden(city,o){
  let g=plots.get(o)
  if(!g){g=plan(city,o);plots.set(o,g)}
  return g
}
export function yardPaint(c,city,o){
  const q=garden(city,o)
  if(!q.f)return
  const {f,low:a,high:b,street,gate,walk,doorPoint}=q
  const width=q.setback-street.w*.5
  c.save()
  c.translate(f.x,f.z);c.transform(f.u,f.v,-f.v,f.u,0,0)
  c.fillStyle=inks.forest
  c.fillRect(a,-.943,b-a,width+1.12)
  c.fillStyle=inks.verge
  c.fillRect(a,-.088,b-a,.24)
  c.fillRect(gate-1.823,-1.082,3.713,width+1.23)
  for(const shift of [-1.025,1.025]){
    c.fillStyle=inks.compact
    c.fillRect(gate+shift-.366,-1.094,.637,width+1.27)
  }
  // An internal approach, deliberately not a public routing edge.
  c.beginPath();c.moveTo(walk,width+.211);c.lineTo(walk,-.121)
  c.lineTo(projected(...doorPoint,f),normalDist(...doorPoint,f))
  c.strokeStyle=inks.compact;c.lineWidth=.987;c.stroke()
  if(o.annex==='dacha')furrows(c,city,o,q)
  c.restore()
}
const dark=0x5a4d40
function fencing(b,city,q,detail){
  const {f,slat,color,door,height,post}=q
  for(const piece of q.pieces){
    const {a,b:end}=piece,gate=piece.kind==='gate'
    const step=gate?(end-a):Math.min(2.943,(end-a)/Math.ceil((end-a)/2.94))
    if(piece.solid&&detail)b.contacts?.rect(f,(a+end)*.5,0,end-a,.108)
    for(let t=a;t<end-.036;t+=step){
      const e=Math.min(t+step,end),mid=(t+e)*.5
      const y=city.height(...along(f,t)),z=city.height(...along(f,e))
      const top=height+(gate?.039:0),thick=gate?.062:.04
      const body=gate?door:color,material=gate||!slat?M.fenceSheet:M.paling
      b.quad(pos(f,t,y+.052),pos(f,e,z+.052),pos(f,e,z+top),pos(f,t,y+top),tint(body,.649),
        material,[t,0,e,top],[-f.v,0,f.u],body)
      if(detail){
        b.rod(pos(f,t,y+top,-.02),pos(f,e,z+top,-.02),thick,gate?tint(body,.738):tint(color,1.163),M.metal,4)
        b.pole(f,t,y-.143,.022,gate?.078:.058,top+.276,post,M.metal,5)
        if(e>end-.066||gate)b.pole(f,e,z-.143,.013,gate?.081:.058,top+.266,post,M.metal,5)
        if(gate){
          const yy=(z+y)*.5
          b.box(f,mid,yy+.063,.047,.061,top-.062,.074,tint(door,.842),M.metal,1)
          b.box(f,mid,yy+.828,.076,.24,.055,.086,dark,M.metal,1)
          for(const j of [.27,top-.235]){
            b.box(f,t+.138,y+j,.044,.248,.075,.09,dark,M.metal,1)
            b.box(f,e-.138,z+j,.044,.248,.075,.09,dark,M.metal,1)
          }
        }else if(slat){
          for(const h of [.322,top-.183])b.rod(pos(f,t,y+h,-.044),pos(f,e,z+h,-.044),.061,0x786452,M.wood,4)
        }
      }
    }
  }
}
function gasRun(b,q,city){
  const {f,low,high}=q,col=0xc5a435
  const y=city.height(f.x,f.z)
  const t=.716
  for(const j of [low+.27,t,high-.27]){
    const z=city.height(...along(f,j,.856))
    b.pole(f,j,z-.087,.856,.068,y-z+3.995,0x907751,M.metal,7)
    b.pole(f,j,z-.083,.856,.165,.437,0x8e8477,M.concrete,5,.099)
    b.rod(pos(f,j,y+3.946,.61),pos(f,j,y+3.946,1.159),.045,0x75654c,M.metal,6)
    b.contacts?.circle(...along(f,j,.856),.092)
  }
  b.rod(pos(f,low-.18,y+4.039,.904),pos(f,high+.11,y+4.039,.904),.093,col,M.metal,8)
  for(const t of [low+.24,high-.17])
    b.rod(pos(f,t,y+4.039,.903),pos(f,t,y+4.039,-q.depth-2.8),.05,col,M.metal,6)
}
export function domesticFence(b,g,city,o,lod){
  const q=garden(city,o),detail=lod===0
  if(!q.f||lod>1)return
  fencing(b,city,q,detail)
  for(const run of q.sideRuns)fencing(b,city,{...q,...run,height:q.height*.963},detail)
  if(q.gas)gasRun(b,q,city)
  if(o.annex==='dacha')vegetables(b,city,o,q,detail)
  if(!detail)return
  const f=q.f,y=city.height(...along(f,q.walk))
  const clear=q.pieces.some(piece=>Math.min(Math.abs(piece.a-q.walk),Math.abs(piece.b-q.walk))<.819)
  if(clear){
    // Wicket swung into the garden. There is still a usable walking gap.
    const half=local(f,q.walk+.59*q.hand,-.092,.237*q.hand,-.972)
    b.box(half,.527,y+.048,0,1.026,q.height-.159,.061,q.door,M.fenceSheet)
    b.box(half,.924,y+.863,.046,.039,.166,.064,0x5e4d3e,M.metal,1)
    const t=clamp(q.walk+q.hand*1.196,q.low+.44,q.high-.44)
    if(o.address&&q.pieces.some(s=>s.a<t&&s.b>t)){
      const yz=city.height(...along(f,t))
      b.box(f,t,yz+.955,.106,.363,.282,.136,0x475559,M.metal,1)
      b.face(f,t,yz+1.146,.179,.257,.027,0x242420)
      const number=o.address.split(',').pop().trim().slice(0,9)
      const label=g.lettering.label(number,'#26416a','#eceada','raw')
      b.face(f,t,yz+q.height-.347,.112,.418,.224,0xffffff,M.sign,label)
    }
  }
}
