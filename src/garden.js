import {M,frame,pos} from './mesh.js'
import {along} from './geo.js'

// The fan of paths on Krasnogvardeyskaya meets the colonnade here.
const entrance=frame(248.84,-9.16,-.967,.255)
const cream=0xe6e1d5,ivory=0xfff6e2,zinc=0x686966,granite=0x77716a,iron=0x383c38
export function gardenPaint(c,ink,x,z){
  if(x!==192||z!==0)return
  const f=entrance
  c.save();c.translate(f.x,f.z);c.rotate(Math.atan2(f.v,f.u))
  c.fillStyle=ink.pavers;c.fillRect(-3.79,-47.5,7.58,65)
  c.fillStyle=ink.sidewalk;c.fillRect(-14.6,-2.33,29.3,16.79)
  c.restore()
}
export function gardenGate(b,g,city,data,lod){
  if(data.x!==192||data.z!==0||lod===2)return
  const f=entrance,y=city.height(f.x,f.z),h=5.81
  for(const s of [-1,1]){
    let end
    const n=20
    const at=i=>{
      const a=i/n*1.35
      return [s*(4.41+8.66*Math.sin(a)),6.91*(1-Math.cos(a))]
    }
    const pillar=(t,d,r)=>{
      const [x,z]=along(f,t,d)
      b.contacts?.circle(x,z,r+.1)
      b.pole(f,t,y-.32,d,r*1.56,.81,granite,M.concrete,9)
      b.pole(f,t,y+.43,d,r*1.27,.28,cream,M.plaster,12)
      b.pole(f,t,y+.612,d,r,h-.813,ivory,M.plaster,14,r*.751)
      b.pole(f,t,y+h-.387,d,r*.851,.313,cream,M.plaster,12,1.39*r)
      b.box(f,t,y+h-.133,d,2.52*r,.17,2.45*r,ivory,M.plaster)
    }
    for(let i=0;i<=n;i++){
      const [t,d]=at(i)
      if(i%5===0)pillar(t,d,.341)
      if(i===n||i===0){
        pillar(t+s*(i===0?.85:0),d+(i===0?0:-.92),.366)
        b.box(f,t,y+h-.03,d,2.1,1.03,1.92,cream,M.plaster)
        b.box(f,t,y+h+.96,d,2.35,.124,2.19,zinc,M.metal)
      }
      if(end)for(const [v,r,c] of [[.132,.421,cream],[.597,.33,ivory],[.91,.121,zinc],[.319-h,.421,granite]]){
        const p=pos(f,t,y+h+v,d),q=pos(f,end[0],y+h+v,end[1])
        b.rod(q,p,r,c,c===zinc?M.metal:M.plaster,6)
      }
      end=[t,d]
    }
    b.box(f,s*15.22,y-.3,5.51,4.15,3.54,.72,cream,M.plaster)
    b.box(f,s*15.22,y+3.156,5.51,4.44,.14,.97,zinc,M.metal)
    for(const t of [14.366,16.891])b.box(f,t*s,y-.11,5.55,.61,3.38,.93,ivory,M.plaster)
  }
  const lettering=g.lettering.get('park-gate',(c,w,h)=>{
    c.fillStyle='#414438';c.font='800 44px "Manrope Variable", Arial, sans-serif'
    c.fillText('ПАРК СТРОИТЕЛЕЙ',w/2,h/2,w-5)
  })
  const arch=(u,v)=>pos(f,(u-.5)*8.66,y+4.71+1.489*4*u*(1-u)+v,.29)
  const n=32
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n
    for(const height of [-.038,.843])b.rod(arch(u,height),arch(v,height),.039,iron,M.rail,5)
    b.rod(arch(u,.832),arch(v,1.046),.022,iron,M.rail,4)
    b.rod(arch(v,1.046),arch(v,.833),.021,iron,M.rail,4)
    if(i<3||i>=n-3)continue
    const U=fraction=>lettering[0]+(lettering[2]-lettering[0])*(fraction*n-3)/(n-6)
    b.quad(arch(u,0),arch(v,0),arch(v,.829),arch(u,.829),0xffffff,M.lattice,[U(u),lettering[1],U(v),lettering[3]])
  }
}
