import {segmentalVault} from './october.js'
import {cutOpening} from './cut.js'
import {M,frame,pos,tint,local} from './mesh.js'
import {random,hash} from './geo.js'
import {roofSurface} from './buildings.js'

function run(p,j){
  const u=p[j]-p[j-2],v=p[j+1]-p[j-1],len=Math.hypot(u,v)
  const f=frame(p[j-2],p[j-1],u/len,v/len)
  return {f,len}
}
function clearance(g){
  return g.lettering.get('round/3m',c=>{
    c.fillStyle='#be271c';c.beginPath();c.arc(30,30,29.8,0,Math.PI*2);c.fill()
    c.fillStyle='#e7e5d7';c.beginPath();c.arc(30,30,24.6,0,Math.PI*2);c.fill()
    c.fillStyle='#201f21';c.font='bold 20px Arial';c.fillText('3,0',30,29)
    c.font='bold 12px Arial';c.fillText('м',30,43)
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(26,30+22*s);c.lineTo(34,30+22*s);c.lineTo(30,30+15*s);c.fill()
    }
  },true)
}

function paper(g,variant){
  return g.lettering.get('torn/flyer'+variant,(c,w,h)=>{
    c.fillStyle=variant?'#cbc6b4':'#c3c0b9'
    c.fillRect(0,0,w,h)
    c.fillStyle='#484846'
    const lines=variant?['ВЫКУП','АВТО','ДОРОГО']:['СРОЧНЫЙ','ВЫКУП АВТО']
    for(const [j,label] of lines.entries()){
      c.font='900 '+(j===2?12:18)+'px Arial'
      c.fillText(label,w/2,13+j*18,w-4)
    }
    if(!variant)for(let k=0;k<8;k++)c.fillRect(4+k*7,46,3,7-k%3)
    c.clearRect(0,0,9,3);c.clearRect(52,57,9,4)
  },true)
}

function lip(b,g,slot,top){
  const p=slot.road.p
  const {f,len}=run(p,2)
  const w=slot.width
  const k=slot.o.id===71869414
  for(const s of [1,-1]){
    const axis=local(f,s===1?0:len,0,0,s)
    b.box(axis,0,top-.026,.055,w+.417,.243,.376,0x897d6d,M.concrete,1)
    b.box(axis,0,top+.128,.057,w+.51,.059,.426,0x666762,M.metal,1)
    if(!k)continue
    // Klyushka courtyard. The yellow pipe, slung cable, clearance disc and
    // the dark red base follow the street-level observation at this opening.
    const x=s>0?2.379:1.381
    b.rod(pos(axis,-6.43,top+.238,.486),pos(axis,6.426,top+.238,.486),.076,0xbb974e,M.metal,10)
    for(let i=0;i<2;i++){
      const point=t=>pos(axis,-2.02+4.074*t,top+.178-.225*Math.sin(Math.PI*t)+.042*i,.282+i*.06)
      for(let j=0;j<7;j++)b.rod(point(j/7),point((j+1)/7),.029,0x29292c,M.rubber,5)
    }
    for(const z of [-2.121,2.139]){
      b.box(axis,z,top+.031,.167,.077,.482,.389,0x6a6457,M.metal,1)
      if(s>0){
        for(let i=0;i<2;i++){
          const label=paper(g,i)
          b.face(axis,z+Math.sign(z)*.414,top-.761+i*.387,.367,.429,.355,0xffffff,M.sign,label)
        }
      }
    }
    if(s>0){
      const lining=[0x3f679c,0x535f55,0x6a6e60,0x626055]
      for(let j=0;j<4;j++){
        const y=top+.708+j*3.13
        b.box(axis,0,y,.617,4.16,.183,1.357,0x948b78,M.concrete,1)
        b.box(axis,0,y+.146,1.222,4.089,1.166,.149,lining[j],M.balcony,1)
        if(!j)b.face(axis,-.843,y+.164,1.328,.778,1.104,0x997662,M.board)
        b.face(axis,0,y+1.273,1.133,4.083,1.844,0x686967,M.veranda,[0,0,6,1])
        for(const v of [-1,1])b.box(axis,v*2.013,y+.122,.716,.079,2.973,1.097,0x737573,M.metal,1)
        b.box(axis,0,y+1.238,1.179,4.192,.076,.238,0x888579,M.metal,1)
      }
    }
    b.box(axis,x,top+.214,.287,.057,.612,.069,0x686460,M.rail,1)
    b.face(axis,x,top+.323,.532,.748,.748,0xffffff,M.sign,clearance(g))
  }
}

function lining(b,g,city,slot,top,lod){
  const o=slot.o,origin=city.height(o.x,o.z)
  const lime=o.id===71869414,stone=lime?0xb6a28b:o.type==='block'?0x999181:0x9a9186
  const vaulted=o.id===-8510487
  const sock=lime?0x632f29:vaulted?0x914f3e:0x69554b
  const wall=lime||o.mat==='brick'||o.type==='block'&&o.floors<6?M.whiteBrick:M.concrete
  if(vaulted){
    const {f,len}=run(slot.road.p,2)
    segmentalVault(b,f,len,slot.width,top,lod)
  }else for(const cap of slot.ceilings)roofSurface(b,cap.rings,top,0x81796e,M.concrete)
  for(const path of slot.liners)for(let j=2;j<path.length;j+=2){
    const {f,len}=run(path,j)
    if(!Number.isFinite(f.u)||len<.031)continue
    const a=origin-1.42,h=top-a
    // An occlusion gradient along both interior walls, darkest midway.
    const n=Math.max(2,Math.ceil(len/2.1))
    for(let i=0;i<n;i++){
      const shade=q=>.687+.316*(1-Math.sin(q*Math.PI))**2
      const x=len*i/n,y=len*(i+1)/n
      const col=k=>tint(stone,shade(k))
      const uv=(t,u)=>[x,t,y,u]
      const k=b.count
      b.quad(pos(f,x,a),pos(f,y,a),pos(f,y,top),pos(f,x,top),
        col(i/n),wall,uv(0,h),[-f.v,0,f.u])
      for(const index of [k+1,k+2])for(let q=0;q<3;q++)
        b.c[index*4+q]=(col((i+1)/n)>>(16-8*q))&255
    }
    if(lod>=2)continue
    const sign=slot.ceilings.some(q=>{
      const dx=q.x-f.x,dz=q.z-f.z
      return dx*(-f.v)+dz*f.u>0
    })?1:-1
    const end=origin+.626
    b.face(f,len*.5,a,sign*.028,len,end-a,sock,M.plinth,[0,-1.42,len,.626])
    b.box(f,len*.5,end,sign*.03,len,.053,.133,0xb1a190,M.concrete,1)
    if(lod>0||len<1.6||vaulted)continue
    b.box(f,len*.5,top-.184,sign*.096,len,.19,.181,0x665d54,M.concrete,1)
    b.rod(pos(f,.018,top-.227,sign*.138),pos(f,len-.018,top-.227,sign*.138),.033,0x433d37,M.metal,5)
    const r=random(hash(Math.round(f.x*3156+f.z*854)))
    for(let i=0;i<Math.floor(len*1.516);i++){
      const x=r()*len,y=origin+.763+r()*1.073
      b.face(f,x,y,.048*sign,.056+r()*.283,.082+r()*.201,tint(0xb3a38e,.49+r()*.683),M.concrete)
    }
  }
  if(lod>0||vaulted)return
  const p=slot.road.p
  for(let j=2;j<p.length;j+=2){
    const {f,len}=run(p,j)
    if(!Number.isFinite(f.u))continue
    for(let x=2.53;x<len-.46;x+=3.752){
      b.box(f,x,top-.09,0,.196,.146,slot.width,0x6f655e,M.concrete,1)
      b.box(f,x,top-.133,0,.279,.098,.886,0x453e37,M.metal,1)
      b.box(f,x,top-.143,0,.191,.047,.773,0xd4c09c,M.light,1)
    }
  }
  if(p.length===4)lip(b,g,slot,top)
}

export function pierce(b,g,city,o,lod,first){
  const ceilings=[]
  for(const slot of o.portals){
    const p=slot.road.p
    let floor=-Infinity
    for(let i=0;i<p.length;i+=2)floor=Math.max(floor,city.height(p[i],p[i+1]))
    const top=floor+(o.id===-8510487?5.66:slot.h)
    ceilings.push(top)
    for(let i=2;i<p.length;i+=2){
      const {f,len}=run(p,i)
      if(len<.031)continue
      cutOpening(b,first,f,len,slot.width*.5+.011,top)
    }
  }
  for(const [i,slot] of o.portals.entries())lining(b,g,city,slot,ceilings[i],lod)
}
