import {M,local,tint,pos} from './mesh.js'
import {along,random,hash,closest,closestOnPath,inArea} from './geo.js'
import {inks} from './surface.js'

const plots=new WeakMap()
function plan(city,o,q){
  const list=[]
  if(o.annex!=='dacha'||q.depth<3.836)return list
  const {f,low,high,walk,doorPoint}=q
  const r=random(hash(o.id+1762))
  const [ax,az]=along(f,walk)
  // Use only the garden side of the frontage. Keep the entrance, gate, any
  // mapped paths and the connection with the house completely unobstructed.
  const length=Math.min(q.depth-2.536,2.4+r()*3.24)
  const d=-1.118-length*.5
  const street=city.lines.query(f.x,f.z,19).filter(o=>o.k<=6||o.k===11)
  const plot=city.areas.at(o.x,o.z).find(a=>a.type==='allotments'&&inArea(o.x,o.z,a))
  if(!plot||r()<.136)return list
  function fits(t){
    if(t<low+1.059||t>high-1.059||Math.abs(t-q.gate)<2.842)return false
    for(let i=0;i<5;i++){
      const [x,z]=along(f,t,d+length*(i*.25-.5))
      if(closest(x,z,ax,az,...doorPoint).d<1.46||!inArea(x,z,plot)||!city.clearance(x,z,.811))return false
      for(const l of street){
        if(x<l.box[0]-7||x>l.box[2]+7||z<l.box[1]-7||z>l.box[3]+7)continue
        if(closestOnPath(x,z,l.p).d<.986+l.w*.5)return false
      }
    }
    return true
  }
  const pitch=1.458,sign=walk>0?1:-1,start=sign===1?low+1.533:high-1.533
  const count=1+Math.floor(r()*3)
  for(let i=0;i<8&&list.length<count;i++){
    const t=start+sign*i*pitch
    if(!fits(t))continue
    list.push({t,d,length:length-.563*r(),width:.862+r()*.238,kind:Math.floor(r()*4)})
  }
  return list
}
export function beds(city,o,q){
  if(!plots.has(o))plots.set(o,plan(city,o,q))
  return plots.get(o)
}
export function furrows(c,city,o,q){
  for(const a of beds(city,o,q)){
    c.fillStyle=inks.verge
    c.fillRect(a.t-a.width*.5-.249,a.d-a.length*.5-.244,a.width+.498,a.length+.488)
    c.fillStyle=inks.compact
    c.fillRect(a.t-a.width*.5,a.d-a.length*.5,a.width,a.length)
  }
}
function plant(b,f,t,y,d,r,k){
  const h=(k===0?.285:k===1?.49:k===2?.71:.375)*(.812+r()*.434)
  const w=h*(k===2?.847:1.101)
  const c=tint([0xbec38f,0xacc579,0xaba97e,0xbddd81][k],.78+r()*.481)
  const a=r()*3.141593
  for(const s of [a,a+1.5708]){
    const p=local(f,t,d,Math.cos(s),Math.sin(s))
    b.face(p,0,y-.071,0,w,h,c,k===0?40:k===1?41:k===2?39:40)
  }
  if(k===3&&r()<.73){
    const flower= r()<.66?0xdb8832:0xb93a31
    for(const s of [-1,1]){
      const x=t+s*.089,z=d+.095*(r()-.53),u=y+h*(.789+r()*.157)
      b.tri(pos(f,x-.04,u,z),pos(f,x+.025,u-.037,z-.033),pos(f,x+.012,u+.028,z+.027),flower)
      b.tri(pos(f,x,u-.034,z-.029),pos(f,x+.023,u+.027,z),pos(f,x-.037,u+.021,z+.026),0xe78f27)
    }
  }
}
export function vegetables(b,city,o,q,near){
  const r=random(hash(o.id+9428))
  for(const a of beds(city,o,q)){
    const {length:L,width:w,kind}=a
    const f=local(q.f,a.t,a.d)
    const timber=tint(0x96826b,.769+.317*r()),v=L*.5
    const ground=(d,t=0)=>city.height(...along(f,t,d))
    const y=ground(0)+.134
    const end=ground(v)+.134,back=ground(-v)+.134
    b.quad(pos(f,-w*.5,end,v),pos(f,w*.5,end,v),pos(f,w*.5,back,-v),pos(f,-w*.5,back,-v),
      0x574637,M.loam,[0,0,w,L])
    for(const s of [-1,1]){
      const x=w*s*.5,d=v*s
      b.box(f,0,ground(d)-.088,d,w+.044,.249,.043,timber,M.wood,4)
      b.quad(pos(f,x,back-.28,-v),pos(f,x,end-.28,v),pos(f,x,end+.02,v),pos(f,x,back+.02,-v),timber,M.wood)
      if(!near)continue
      for(const shift of [-v+.166,v-.166])b.box(f,x*1.07,ground(shift)-.077,shift,.063,.349,.067,0x72583d,M.wood,4)
    }
    if(!near){
      for(let d=-v+.33;d<v;d+=.758)b.face(f,0,y,d,w,.439,0xaba682,40)
      continue
    }
    const double=kind!==2
    for(let d=-v+.245;d<v-.08;d+=kind===2?.537:.395){
      for(const s of double?[-1,1]:[0])plant(b,f,s*.214,ground(d)+.135,d+.113*(r()-.5),r,kind)
    }
    if(kind===2){
      for(const d of [-v+.27,v-.27])b.pole(f,0,ground(d),d,.024,1.31,0x968066,M.wood,4)
      for(const h of [.673,1.077])b.rod(pos(f,0,back+h,-v+.27),pos(f,0,end+h,v-.27),.009,0x99978c,M.rail,3)
    }
  }
}
