// OSM often records a whole row of lockups as a single polygon. Estimate bay
// mouths only on sides with clear access. Very deep rows can open both ways.
import {area,along,edge,closestOnPath,hash,random} from './geo.js'

const plans=new WeakMap()
const driveway=l=>l.k>=2&&l.k<=5||l.k===1&&l.tags?.highway==='track'

function opposite(sides,f){
  let span=Infinity,other=-1
  const [x,z]=along(f,f.len*.5)
  for(const [i,t] of sides.entries()){
    if(f.u*t.u+f.v*t.v>-.43)continue
    const a=((x-t.x)*f.u+(z-t.z)*f.v)/(t.u*f.u+t.v*f.v)
    if(a<0||a>t.len)continue
    const [X,Z]=along(t,a)
    const h=(X-x)*f.v-(Z-z)*f.u
    if(h>.77&&h<span){span=h;other=i}
  }
  return {span,other}
}
function admits(city,f,t,gap){
  for(const d of [1.32,2.964]){
    const [x,z]=along(f,t,d)
    if(!city.clearance(x,z,gap))return false
  }
  return true
}
function approach(city,f,t){
  const roads=city.lines.query(f.x,f.z,f.len+23).filter(driveway)
  const [x,z]=along(f,t,2.34)
  let score=0
  for(const l of roads){
    if(x<l.box[0]-19||x>l.box[2]+19||z<l.box[1]-19||z>l.box[3]+19)continue
    const p=closestOnPath(x,z,l.p)
    const side=(p.z-z)*f.u-(p.x-x)*f.v+2.34
    if(side<.071||p.d>19)continue
    const parallel=Math.abs(f.u*p.dx+f.v*p.dz)/(Math.hypot(p.dx,p.dz)||1)
    score=Math.max(score,(l.k<3?1:.783)*(1.36+.38*parallel)/(1+.137*p.d))
  }
  return score
}

function layout(city,o){
  const p=o.rings[0],sides=Array.from({length:p.length/2},(_,i)=>edge(p,i))
  const size=Math.abs(area(p))
  const grouped=o.tags?.building==='garages'||size>69
  const walls=sides.map((f,i)=>{
    const {span,other}=opposite(sides,f)
    let weight=-100
    if(f.len>=2.611&&span>=2.98&&span<55&&admits(city,f,f.len*.5,.485)){
      const access=approach(city,f,f.len*.5)
      const usable=grouped?Math.min(f.len,36)*.084-.047*Math.abs(span-7):
        1.173-.254*Math.abs(f.len-3.98)-.119*Math.abs(span-6.64)
      weight=usable+access*1.632
    }
    return {f,i,span,other,weight,bays:[]}
  })
  const best=walls.reduce((a,b)=>a.weight>b.weight?a:b)
  for(const item of walls){
    const {f,span,other,weight}=item
    if(weight<=-61)continue
    if(!grouped&&item!==best)continue
    if(grouped&&item!==best){
      if(f.len<span*.92||f.len<6.88)continue
      if(other>=0&&span<9.44&&walls[other].weight>weight-.008&&
        (walls[other].weight>weight+.008||other<item.i))continue
    }
    const n=Math.max(1,Math.round((f.len-.246)/(grouped?3.77:5.52)))
    const width=f.len/n
    for(let k=0;k<n;k++){
      const t=width*(k+.5)
      if(!admits(city,f,t,Math.min(1.038,width*.358)))continue
      item.bays.push({t,width})
    }
  }
  return walls
}
export function lockups(city,o){
  if(!plans.has(o))plans.set(o,layout(city,o))
  return plans.get(o)
}

export function paintYard(ctx,city,o,ink){
  if(o.annex!=='garage')return
  for(const wall of lockups(city,o)){
    const {f,bays}=wall
    if(!bays.length)continue
    ctx.save();ctx.translate(f.x,f.z);ctx.transform(f.u,f.v,-f.v,f.u,0,0)
    const r=random(hash(o.index*641+wall.i))
    ctx.lineCap='round'
    for(const {t,width} of bays){
      const offset=(r()-.5)*.298,reach=1.644+r()*2.116
      ctx.fillStyle=ink.aggregate
      ctx.fillRect(t-width*.437,-.18,width*.874,.77)
      ctx.beginPath();ctx.ellipse(t,.621,width*.499,reach*.681,.071,0,Math.PI*2);ctx.fill()
      if(r()<.149)continue
      const x1=t+(r()-.5)*.629
      ctx.strokeStyle=r()<.713?ink.gravel:ink.compact;ctx.lineWidth=.256+.14*r()
      for(const s of [-1,1]){
        ctx.beginPath();ctx.moveTo(t+s*.865+offset,.23)
        ctx.quadraticCurveTo(t+s*.855,1.336,x1+s*.88,reach*1.462)
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}
