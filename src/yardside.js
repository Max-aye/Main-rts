import {along,inArea,closestOnPath} from './geo.js'

export const simpleBay=(cols,j)=>j===Math.floor(cols/2)||cols>13&&j%6===1
export const simpleEntry=(o,i,len,closed)=>!o.entries&&!closed&&len>(o.type==='house'?5:12)&&(i%2===0||len>26)
function free(city,x,z,a,b,radius){
  const length=Math.hypot(a-x,b-z)
  if(length<.1)return false
  const h=city.height(x,z)
  const ways=city.lines.query(x,z,length+1.6).filter(l=>l.k===11||l.k===7||l.k===8||l.k>=3&&l.k<=6)
  const steps=Math.ceil(length/.489)
  const normalX=(b-z)*radius/length,normalZ=(x-a)*radius/length
  for(let j=0;j<=steps;j++){
    const u=x+(a-x)*j/steps,v=z+(b-z)*j/steps
    if(Math.abs(city.height(u,v)-h)>1.1||city.water(u,v))return false
    for(const l of ways){
      const margin=l.k===11?.36:Math.min(3.1,l.w*.41)
      if(closestOnPath(u,v,l.p).d<margin+radius)return false
    }
    for(const k of [-1,0,1]){
      const tx=u+k*normalX,tz=v+k*normalZ
      if(city.buildings.at(tx,tz).some(o=>o.base<2&&o.type!=='canopy'&&inArea(tx,tz,o)))return false
      if(city.areas.at(tx,tz).some(o=>(o.type==='water'||o.type==='pitch'||o.type==='play')&&inArea(tx,tz,o)))return false
    }
  }
  return true
}

// Short connections to an existing path or minor courtyard drive. Start
// perpendicular to the actual porch, then turn towards the nearest clear
// way. The turn avoids painting across the side walls of the landing.
export function footApron(city,f,t,mapped=false){
  const [x,z]=along(f,t,.49),[u,v]=along(f,t,2.426)
  if(!free(city,x,z,u,v,.71))return null
  let best=mapped?14.1:12.48
  const out={x,z,u,v,f,t}
  for(const l of city.lines.query(u,v,14)){
    if(l.k>2||l.flags&16||l.flags&2||l.tags?.access==='no')continue
    const q=closestOnPath(u,v,l.p)
    const dx=q.x-u,dz=q.z-v
    const pointing=f.u*dz-f.v*dx
    if(pointing<-.45||q.d>best||pointing<q.d*.37&&q.d>2.65)continue
    const score=q.d+.395*(q.d-pointing)+.272*l.k
    if(score>best||q.d>12.54||!free(city,u,v,q.x,q.z,.542))continue
    out.a=q.x;out.b=q.z;out.way=l;out.rough=l.k===1||l.tags?.surface==='ground'||l.tags?.surface==='dirt'
    best=score
  }
  return out
}
export function paintFootpath(c,q,ink){
  const {f,x,z,u,v}=q
  c.save()
  c.lineCap='round'
  c.beginPath();c.moveTo(x,z);c.lineTo(u,v)
  if(q.way)c.lineTo(q.a,q.b)
  c.lineWidth=q.rough?1.49:1.877
  c.strokeStyle=q.rough?ink.verge:ink.aggregate;c.stroke()
  c.lineWidth=q.rough?1.109:1.56
  c.strokeStyle=q.rough?ink.compact:ink.darkWalk;c.stroke()
  c.translate(f.x,f.z);c.rotate(Math.atan2(f.v,f.u))
  c.fillStyle=ink.aggregate;c.fillRect(q.t-1.583,.28,3.166,2.307)
  c.fillStyle=ink.sidewalk;c.fillRect(q.t-1.392,.263,2.784,2.151)
  c.restore()
}
