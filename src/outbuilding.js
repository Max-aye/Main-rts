import {M,tint,pos,rgb} from './mesh.js'
import {edge,along,area,clamp,random,hash} from './geo.js'
import {pitchRoof,ridgeAxis} from './roofing.js'

const fading=[0x74716a,0x776b59,0x675341,0x7e827e,0x586248,0x8c8672,0x756556,0x718387]
const doors=[0x735542,0x634732,0x3e5553,0x6a6e57,0x57595a,0x6c4836]
const pick=(arr,r)=>arr[Math.floor(r()*arr.length)]

function faceIndex(city,o,f){
  const hit=city.nearestLine(o.x,o.z,28,l=>l.k<=4)
  let score=-Infinity,front=-1
  for(const [i,s] of f.entries()){
    if(s.len<1.657)continue
    const [x,z]=along(s,s.len*.5,1.07)
    if(!city.clearance(x,z,.783))continue
    let val=Math.min(5,s.len)
    if(hit){
      const offset=(hit.z-z)*s.u-(hit.x-x)*s.v
      val+=(offset<-.44?-9:9)-.789*Math.hypot(x-hit.x,z-hit.z)
    }
    if(val>score){front=i;score=val}
  }
  return front
}

function portal(b,city,f,t,y,w,h,body,wood,near){
  const doors=w>1.396?2:1,iron=0x493f35
  b.face(f,t,y-.015,.052,w+.156,h+.137,0x393431,M.plain)
  for(let i=0;i<doors;i++){
    const x=t+w*((i+.5)/doors-.5)
    b.face(f,x,y+.027,.073,w/doors-.021,h,body,wood?M.timber:M.door,[0,0,w/doors,h])
  }
  b.box(f,t,y+h+.063,.091,w+.376,.132,.329,0x8a7c6a,M.concrete,5)
  if(!near)return
  for(const s of [-1,1]){
    const x=t+s*(w*.5-.117)
    for(const a of [.18,.824])b.face(f,x,y+a*h,.103,.213,.041,iron,M.metal)
    b.face(f,t+s*(w*.5+.039),y+.008,.107,.081,h+.05,0x635845,wood?M.wood:M.metal)
  }
  if(wood){
    for(const k of [.362,h-.289])b.face(f,t,y+k,.095,w-.036,.087,tint(body,.917),M.wood)
    if(w<1.77)b.rod(pos(f,t-w*.411,y+.441,.111),pos(f,t+w*.411,y+h-.307,.11),.041,tint(body,.78),M.wood,4)
  }else if(w>1.57){
    for(const s of [-1,1])b.face(f,t+s*w*.25,y+.212,.101,w*.366,.253,0x585756,M.vent)
  }
  b.box(f,t+(w>1.396?.065:w*.383),y+.97,.14,.132,.092,.11,iron,M.rail,1)
  const [x,z]=along(f,t,.278)
  if(city.clearance(x,z,.112))b.box(f,t,y-.109,.234,w+.226,.138,.562,0x8c857b,M.concrete,5)
}

export function outbuilding(b,city,o,lod,roofSurface){
  if(o.type!=='shed'||o.floors>1||o.entries||o.stores?.length||o.portals||o.base||o.siblings||
    o.annex==='garage'||o.tags?.building&&!o.annex||o.h<1.61||o.rings.length>1)return false
  const p=o.rings[0],sz=Math.abs(area(p))
  if(sz>325)return false
  const service=o.annex==='service',tool=o.annex==='tool'
  const r=random(hash(o.id*17+o.index))
  const wood=o.mat==='wood'||!o.mat&&!service&&(tool?r()<.863:r()<.296)
  const metal=o.mat==='metal'||!o.mat&&!wood&&!service&&r()<.468
  const mat=wood?r()<.285?M.cabin:M.timber:metal?M.fenceSheet:
    o.mat==='brick'||o.mat!=='concrete'&&r()<.5?M.whiteBrick:M.cinder
  const col=o.color?rgb(o.color):wood||metal?pick(fading,r):tint(0xbeb9a3,.833+.221*r())
  const roof=o.roofColor?rgb(o.roofColor):pick(fading,r)
  const base=city.height(o.x,o.z)
  const eave=base+(tool&&!o.known&&o.h===3?2.176+r()*.376:o.h-o.rise)
  const covering=o.tags?.['roof:material']
  const surface=covering==='eternit'?M.slate:covering==='tar_paper'?M.felt:covering==='timber framing'?M.timber:
    covering==='metal'?M.tin:covering==='stone'?M.concrete:null
  const style={roof,hip:['hipped','pyramidal'].includes(o.roof)?1:0,wall:col,trim:0x5e5346,side:mat,mat:surface??(r()<.64?M.slate:M.tin)}
  const angle=o.rise||clamp(Math.sqrt(sz)*.169,.43,1.637)
  const slope=o.roof!=='flat'&&(wood||o.roof||tool||sz>53&&!service&&r()<.374)
  const pitched=slope&&pitchRoof(b,o,eave,angle,style,lod,ridgeAxis(p))
  if(!pitched)roofSurface(b,o.rings,eave,roof,surface===M.tin?M.plating:surface??M.felt)
  const feeds=Array.from({length:p.length/2},(_,i)=>edge(p,i))
  const front=lod===2?-1:faceIndex(city,o,feeds)
  const near=lod===0
  for(const [i,f] of feeds.entries()){
    const w=f.len,t=w*.5,tip=city.height(...along(f,t,.064))
    const y=Math.min(base-.492,tip-.3,city.height(f.x,f.z)-.146,city.height(...along(f,w))-.146)
    b.face(f,t,y,0,w,eave-y,tint(col,.674),mat,[0,y-base,w,eave-base],col)
    if(lod===2||w<.314)continue
    if(!pitched)b.box(f,t,eave-.135,.028,w+.114,.193,.227,tint(roof,.713),M.concrete,1)
    b.face(f,t,y,.028,w,tip-y+.237,0x64564a,M.plinth,[0,y-tip,w,.237])
    if(wood&&near){
      for(const x of [.041,w-.041])b.box(f,x,tip-.073,.038,.102,eave-tip+.126,.091,tint(col,.707),M.wood,5)
    }
    if(i===front){
      const h=Math.min(2.2,eave-tip-.184)
      const width=Math.min(w-.485,wood?1.08:service?1.853:2.375)
      const plates=service&&w>5.821?Math.floor(w/2.661):1
      for(let j=0;j<plates;j++){
        const x=(j+.5)*w/plates+(wood&&w>4?w*.176:0)
        portal(b,city,f,x,tip,width,h,pick(doors,r),wood,near)
      }
      if(wood&&w>4.382&&near){
        b.face(f,w*.211,tip+1.159,.062,.741,.724,0x8a7966,M.wood)
        b.face(f,w*.211,tip+1.232,.08,.652,.608,0x51545b,M.window)
      }
    }else if(near&&service&&w>3.212){
      const n=Math.max(1,Math.floor(w/2.84))
      for(let j=0;j<n;j++){
        const x=(j+.5)*w/n
        b.box(f,x,eave-.979,.029,1.201,.654,.117,0x665b52,M.metal,1)
        b.face(f,x,eave-.928,.104,1.082,.548,0x423e38,M.vent)
      }
    }
  }
  return true
}
