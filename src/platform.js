// One arrangement serves the surface mask, the objects and collision. A bus
// stop point can be on the kerb, on the lane or at the back of a platform.
import {along,closestOnPath,dist2,clamp} from './geo.js'
import {frame,local} from './mesh.js'
import {footColor} from './surface.js'

const memo=new WeakMap()
function road(city,p){
  let cost=Infinity,best
  for(const l of city.lines.query(p.x,p.z,85)){
    if(l.k<2||l.k>6||l.flags&2)continue
    const a=closestOnPath(p.x,p.z,l.p)
    if(a.d>85)continue
    const s=Math.hypot(a.dx,a.dz)
    if(!s)continue
    const off=(a.z-p.z)*(a.dx/s)-(a.x-p.x)*(a.dz/s)
    const penalty=l.k===2?9:l.k===3&&!l.name?2:0
    const score=a.d-l.w*.35+penalty+Math.max(0,a.d-Math.abs(off)-.4)*1.8
    if(score>=cost)continue
    const sign=off<0?-1:1
    best={u:a.dx*sign/s,v:a.dz*sign/s,l,gap:Math.abs(off)-l.w*.5}
    cost=score
  }
  return best
}
function available(city,f,width,depth){
  for(const t of [-1,0,1]){
    const [x,z]=along(f,width*t)
    if(!city.clearance(x,z,depth)||city.streetMargin(x,z)<depth)return false
  }
  return true
}
function plan(city,p){
  const r=road(city,p)
  if(!r)return null
  const q=p.tags||{},canopy=q.shelter==='yes',hasBench=q.bench==='yes'
  const f0=frame(p.x,p.z,r.u,r.v)
  const target=canopy?2.45:hasBench?1.86:.98
  // Keep the seat and any wind screens outside a side road at junctions.
  let f,edge
  const width=canopy?2.32:hasBench?1.18:.09
  const depth=canopy?1.255:hasBench?.87:.42
  for(const d of [0,.79,-.67,1.63,-1.7,2.77,-2.8,4.15,-3.92,-5.24,-6.8,-8.32]){
    for(const t of [0,-1.7,1.7,-3.45,3.45,-4.95,4.95]){
      const shift=Math.max(target-r.gap,0)+d
      if(r.gap+shift<depth+.46)continue
      const next=local(f0,t,-shift)
      if(!available(city,next,width,depth))continue
      f=next;edge=r.gap+shift
      break
    }
    if(f)break
  }
  if(!f)return null
  const near=city.props.query(f.x,f.z,6).filter(o=>o!==p&&dist2(f.x,f.z,o.x,o.z)<26)
  // Two closely spaced stop positions can refer to the very same platform.
  if(near.some(o=>o.id<p.id&&o.type==='bus_stop'&&o.name===p.name&&dist2(f.x,f.z,o.x,o.z)<10))return null
  const bench=hasBench&&!near.some(o=>o.type==='bench')
  const bin=q.bin==='yes'&&!near.some(o=>o.type==='waste_basket')
  let side=1
  const arm=canopy?2.98:bench?1.85:0
  for(const s of [1,-1,0]){
    const [x,z]=along(f,s*arm,canopy?.74:.38)
    side=s
    if(city.clearance(x,z,.26)&&city.streetMargin(x,z)>.16)break
  }
  let access
  if(bench||canopy){
    const l=city.nearestLine(f.x,f.z,8.4,o=>o.k===0&&!(o.flags&2))
    if(l&&l.d>1.3&&city.clearance((l.x+f.x)*.5,(l.z+f.z)*.5,.87)){
      access={x:l.x,z:l.z,col:footColor(l.o)}
    }
  }
  return {...f,access,edge:clamp(edge,.5,10.5),p,canopy,bench,bin,arm:arm*side,
    curved:canopy&&(['Кинотеатр «Факел»','Школа № 1'].includes(p.name)||p.name!=='ДК ЗЛК'&&p.id%4===0),
    tactile:q.tactile_paving==='yes'}
}
export function platform(city,p){
  if(!memo.has(p))memo.set(p,plan(city,p))
  return memo.get(p)
}
export function platformPaint(c,city,data,inks){
  const stops=data.platforms=[]
  for(const p of data.props){
    if(p.type!=='bus_stop')continue
    const f=platform(city,p)
    if(!f)continue
    stops.push(f)
    if(!f.canopy&&!f.bench&&!f.tactile)continue
    const left=f.canopy?4.6:3.75,back=f.canopy?1.52:1.04
    c.save()
    if(f.access){
      // A short apron between recorded pedestrian pavement and seating.
      c.beginPath();c.moveTo(f.x,f.z);c.lineTo(f.access.x,f.access.z)
      c.strokeStyle=f.access.col;c.lineWidth=f.canopy?4.986:3.18;c.stroke()
    }
    c.translate(f.x,f.z);c.transform(f.u,f.v,-f.v,f.u,0,0)
    c.fillStyle=f.tactile||p.name==='Площадь Ленина'?inks.pavers:inks.darkWalk
    // Slight flare towards the kerb.
    c.beginPath()
    c.moveTo(-left,-back);c.lineTo(left,-back);c.lineTo(left,f.edge*.46)
    c.lineTo(left+.86,f.edge+.26);c.lineTo(-left-.86,f.edge+.26)
    c.lineTo(-left,f.edge*.46);c.closePath();c.fill()
    c.restore()
  }
}
