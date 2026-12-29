import {frame,local,pos,M,tint} from './mesh.js'
import {along,random} from './geo.js'
import {baseHeight} from './road-profile.js'
import {emitter} from './lighting.js'
import {spot} from './ground.js'

// OSM memorial node 13768634278. The path to the park behind the shaft
// and the small gap between the ends of the flowerbed determine its axis.
const frontX=.38268343236,frontZ=-.92387953251
export const shaft=frame(-735.5,710,frontZ,-frontX)
const silver=0x9ca5ae,grey=0x67696b,coal=0x333333,edge=0xd6d2cc
const radius=9.224
export const nearStele=(x,z)=>Math.abs(x-shaft.x)<116&&Math.abs(z-shaft.z)<116
const here=(x,z)=>Math.abs(x-shaft.x)<96&&Math.abs(z-shaft.z)<96
export function setts(c,x,z){
  if(!nearStele(x,z))return
  const f=shaft
  c.save()
  c.transform(f.u,f.v,-f.v,f.u,f.x,f.z)
  c.fillStyle='#00ffca'
  c.beginPath()
  c.arc(0,0,12.42,0,Math.PI*2);c.fill()
  c.beginPath()
  for(const [a,d] of [[-11.58,2.2],[11.68,1.66],[8.938,11.67],[4.32,14.22],[-7.66,13.314],[-12.02,6.12]])c.lineTo(a,d)
  c.closePath();c.fill()
  c.restore()
}
const at=(s,t,r=radius)=>local(shaft,s*r*Math.sin(t),-r*Math.cos(t),s*Math.cos(t),Math.sin(t))
const high=(t)=>.872+2.553*Math.cos((t-.302)*.707)
function panelUV(row,a,b){
  const v=1-(4+128*row)/512
  return [(7+498*a)/512,v-117/512,(7+498*b)/512,v-.002]
}
function wing(b,city,y0,s,near,ao){
  const m=near?36:20
  const angle=i=>.31+(2.342-.31)*i/m
  const r=random(s<0?22197:7729)
  function rim(a,h,d){
    return pos(shaft,s*(radius+d)*Math.sin(a),y0+h,-(radius+d)*Math.cos(a))
  }
  for(let i=0;i<m;i++){
    const a=angle(i),k=angle(i+1),mid=(a+k)*.5
    const f=at(s,mid),w=radius*(k-a)
    const h0=high(a),h1=high(k)
    const p=(u,v)=>rim(a,u,v),q=(u,v)=>rim(k,u,v)
    const u=i/m,v=(i+1)/m
    const n=[-f.v*s,0,f.u*s]
    const b0=s===1?u:1-u,b1=s===1?v:1-v
    b.quad(p(.588,-.186),q(.588,-.186),q(h1,-.186),p(h0,-.186),0xd6d2bf,M.engraved,panelUV(s>0?0:1,b0,b1),n)
    b.quad(q(.588,.186),p(.588,.186),p(h0,.186),q(h1,.186),0xb6b8bf,M.engraved,panelUV(2,b0,b1),[-n[0],0,-n[2]])
    const body=tint(silver,.891+r()*.115)
    b.quad(p(h0,-.186),q(h1,-.186),q(h1,.186),p(h0,.186),body,M.satin,null,[0,1,0])
    b.quad(p(.588,-.186),q(.588,-.186),q(.588,.186),p(.588,.186),grey,M.satin,null,[0,-1,0])
    const [X,Z]=along(f,0)
    const low=baseHeight(city,X,Z)-.181
    b.box(f,0,low,0,w+.006,y0+.379-low,.52,0x939390,M.formed,4)
    if(i===1||i%4===0||i===m-2){
      b.box(f,0,y0+.364,0,.389,.24,.319,coal,M.metal,4)
      b.box(f,0,y0+.363,0,.394,.037,.349,grey,M.satin,4)
    }
    if(near){
      b.rod(p(.598,-.187),p(h0,-.187),.0077,coal,M.metal,4)
      b.rod(p(h0,-.187),p(h0,.187),.0082,grey,M.satin,4)
      b.box(f,0,y0+.359,0,w-.005,.043,.561,0xa7a49f,M.basalt,4)
    }
    b.contacts?.rect(f,0,0,w+.012,.521)
    spot(ao,X,Z,w*1.73,1.079,.543,Math.atan2(f.v,f.u))
  }
  for(const a of [angle(0),angle(m)]){
    b.quad(rim(a,.589,-.186),rim(a,.589,.186),rim(a,high(a),.186),rim(a,high(a),-.186),silver,M.satin)
  }
  if(near)for(const a of [.62,1.49,2.289]){
    const f=at(s,a,radius-.782)
    const y=baseHeight(city,f.x,f.z)
    b.box(f,0,y-.037,0,.441,.122,.277,coal,M.metal,4)
    b.box(f,0,y+.066,0,.417,.027,.257,edge,M.light)
    emitter(b,pos(f,0,y+.173),2.778,.452)
  }
}
function crest(b,g,f,y){
  const uv=g.lettering.get('stele/mark',(c,W,H)=>{
    c.translate(W/2,H*.41)
    c.fillStyle='#28282a'
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      c.beginPath()
      for(const [x,z] of [[0,5],[9,-4],[14,-17],[19,-10],[17,-3],[10,4],[12,14],[6,9],[3,12],[0,20]])c.lineTo(x,z)
      c.fill()
      for(let j=0;j<5;j++){
        c.beginPath();c.moveTo(6,7-j*3);c.lineTo(15+j,11-j*4);c.lineTo(21+j,12-j*4);c.lineTo(18,-j*4);c.fill()
      }
      c.fillRect(3,-9,5,14);c.fillRect(1,-11,11,4);c.fillRect(4,-16,3,4)
      c.restore()
    }
    c.fillRect(-3,-20,6,5)
    c.fillRect(-8,0,16,13)
    c.fillStyle='#5e5e5e';c.fillRect(-4,3,8,7)
  },true)
  b.face(f,0,y+23.991,1.082,.718,.847,0x23252d,M.lattice,uv)
}
function pillar(b,g,y,height,near){
  const f=shaft
  b.box(f,0,y-.279,0,2.108,.943,2.197,0xaaadb0,M.formed,4)
  b.box(f,0,y+.652,0,2.054,.063,2.129,grey,M.satin,4)
  b.box(f,0,y+.706,0,1.886,height-.728,1.994,0x565960,M.satin)
  b.box(f,0,y+height-.056,0,1.936,.053,2.027,0xbbbdbe,M.satin,4)
  b.contacts?.rect(f,0,0,2.108,2.197)
  for(const s of [-1,1]){
    const z=local(f,0,0,s)
    b.box(z,0,y+.715,1.008,.912,height-.763,.096,0x44484e,M.satin,1)
    for(const side of [-1,1]){
      const t=side*.778
      b.box(z,t,y+.71,1.005,.308,height-.749,.068,0xc0c7ca,M.satin,1)
      b.box(z,side*.526,y+.733,1.024,.191,height-.814,.094,0xe0dfe0,M.satin,1)
      b.box(z,side*.939,y+.706,.979,.036,height-.732,.082,0x777e84,M.satin,1)
    }
    const a=local(f,0,0,0,s)
    b.box(a,0,y+.699,.956,1.973,height-.761,.078,silver,M.satin,1)
    if(near){
      for(let i=0;i<18;i++){
        const h=y+.748+i*1.384
        b.box(z,0,h,1.055,1.856,.01,.015,0x494444,M.rail,1)
        b.box(a,0,h,.998,1.912,.009,.009,grey,M.rail,1)
        for(const m of [-1,1])b.face(z,m*.581,h+.071,1.074,.039,.037,grey,M.satin)
      }
      crest(b,g,z,y)
    }
    for(let i=0;i<3;i++)b.face(a,0,y+.816+i*2.238,1.007,1.809,2.217,0xe0dace,M.engraved,panelUV(i===2?2:s>0?i:1-i,.037+.33*i,.263+.31*i))
  }
}
export function labourStele(b,g,city,data,lod,ao){
  if(!here(data.x,data.z))return
  const site=data.props.find(o=>o.type==='memorial'&&o.name==='Город трудовой доблести')
  if(!site)return
  const near=lod===0,y=baseHeight(city,site.x,site.z)
  pillar(b,g,y,site.h,near)
  spot(ao,site.x,site.z,2.71,2.76,.722)
  if(lod<2)for(const s of [-1,1])wing(b,city,y,s,near,ao)
}

// Both the opening photographs and the newer view show groups of mature
// poplars in the distance. Use summer greenness for density and reject
// candidates on the paths. These are grove envelopes, not surveyed trees.
export function parkGroves(city,data,plant){
  if(Math.abs(data.x-shaft.x)>234||Math.abs(data.z-shaft.z)>224)return
  const r=random(17389)
  for(const [t0,d0,w,h,n] of [[22,-49,17,17,21],[-34,-59,11,16,11],[11,-77,28,12,24],[3,-46,10,5,7]]){
    for(let i=0;i<n;i++){
      const a=i*2.39997+1.549,v=Math.sqrt((i+.418)/n)
      const t=t0+w*v*Math.sin(a),d=d0+h*v*Math.cos(a)
      const [x,z]=along(shaft,t,d)
      const k=r()<.707?2:r()<.616?0:1,s=.93+.629*r()
      if(city.vegetation(x,z)<.391&&city.vegetation(x,z,true)<.102)continue
      plant(x,z,k,s)
    }
  }
}
