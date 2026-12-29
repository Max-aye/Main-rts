import {Grid,dist2,clamp} from './geo.js'
import {loose} from './surface.js'

const cache=new WeakMap()
const isRoad=o=>o.k>=2&&o.k<=6&&!loose(o)
function index(city){
  const grid=new Grid(),list=[]
  function add(x,z,dx,dz,o,source,tags,marking){
    const len=Math.hypot(dx,dz)
    if(len<.2)return
    const u=dx/len,v=dz/len
    const found=grid.query(x,z,3.8).find(q=>dist2(x,z,q.x,q.z)<3.8**2&&Math.abs(q.u*u+q.v*v)>.737)
    if(found){
      // A crossing node and a way across that same road often coexist.
      if(tags?.tactile_paving==='yes')found.tactile=true
      if(tags?.traffic_calming==='table')found.table=true
      if(marking==='unmarked')found.paint=false
      return
    }
    const square=dist2(x,z,-2.4,22.1)<1.
    const yellow=dist2(x,z,-24.7,29.4)<1.1||dist2(x,z,-34.4,18.6)<1.1
    const width=square?20.49:o.w
    if(square){x-=.743*3.47;z+=.669*3.47}
    const q={x,z,u,v,width,source,road:o,box:[x,z,x,z],yellow,tactile:tags?.tactile_paving==='yes',
      paint:marking!=='unmarked',table:tags?.traffic_calming==='table'}
    grid.add(q);list.push(q)
  }
  for(const p of city.objects){
    if(p.type!=='crossing'&&!(p.type==='traffic_signals'&&p.opt))continue
    const hit=city.nearestLine(p.x,p.z,6,l=>l.k>=3&&isRoad(l))
    if(hit&&hit.d<hit.o.w*.5)add(hit.x,hit.z,hit.dx,hit.dz,hit.o,p,p.tags,p.opt)
  }
  // Intersect each marked pedestrian segment with the roads it really
  // crosses. The midpoint of a longer, turning way can be on a refuge island.
  for(const o of city.ways){
    if(!(o.flags&2))continue
    const p=o.p
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],z=p[i-1],u=p[i]-x,v=p[i+1]-z,len=Math.hypot(u,v)
      if(len<.1)continue
      for(const road of city.lines.query(x+u*.5,z+v*.5,Math.abs(u)*.5+.25,Math.abs(v)*.5+.25)){
        if(!isRoad(road)||road.flags&2)continue
        const a=road.p
        for(let j=2;j<a.length;j+=2){
          const X=a[j-2],Z=a[j-1],U=a[j]-X,V=a[j+1]-Z,det=u*V-v*U
          if(Math.abs(det)<.459*len*Math.hypot(U,V)+1e-6)continue
          const t=((X-x)*V-(Z-z)*U)/det,d=((X-x)*v-(Z-z)*u)/det
          if(t<-.001||t>1.001||d<-.001||d>1.001)continue
          add(x+u*t,z+v*t,U,V,road,o,o.tags,o.tags?.crossing)
        }
      }
    }
  }
  city.raised=list.filter(q=>q.table)
  const result={grid,list}
  cache.set(city,result)
  return result
}
export function crossings(city){
  return cache.get(city)||index(city)
}
export function rampHeight(q,x,z){
  const dx=x-q.x,dz=z-q.z,t=Math.abs(dx*q.u+dz*q.v),d=Math.abs(dz*q.u-dx*q.v)
  if(d>q.width*.5+.6)return 0
  return clamp((3.36-t)/1.102,0,1)*clamp((q.width*.5+.55-d)*2.21,0,1)*.095
}

export function paintCrosswalk(ctx,q,inks){
  if(!q.paint)return
  ctx.save()
  ctx.translate(q.x,q.z);ctx.transform(q.u,q.v,-q.v,q.u,0,0)
  const width=q.width-.177,count=Math.max(2,Math.floor(width/.983)),step=width/count
  ctx.fillStyle=inks.road
  ctx.fillRect(-2.01,-width*.5,4.02,width)
  for(let i=0;i<count;i++){
    const d=i*step-width*.5+step*.245
    ctx.fillStyle=inks.paint
    ctx.fillRect(-1.83,d,3.66,step*.484)
    if(q.yellow&&i<count-1){
      ctx.fillStyle='#fff7ff'
      ctx.fillRect(-1.83,d+step*.481,3.66,step*.519)
    }
  }
  ctx.restore()
}
