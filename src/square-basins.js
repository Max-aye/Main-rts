import {M,Batch,frame,local,tint,pos} from './mesh.js'
import {inArea,edge,area,closestOnPath,random,clamp,TAU} from './geo.js'
import {roofSurface} from './buildings.js'
import {theatreBasins,roundBasins,stoneBasin} from './built-water.js'
import {spot} from './ground.js'

// Offset the consecutive wall faces along their common bisector. The same
// corner is shared by the fascia, chamfer, coping and dark line at the water.
export function rimFrames(path){
  const n=path.length/2,ring=[]
  for(let i=0,sign=area(path)<0?1:-1;i<n;i++){
    const j=sign>0?i:n-1-i
    ring.push(path[j*2],path[j*2+1])
  }
  const spans=Array.from({length:n},(_,i)=>edge(ring,i,1))
  for(let i=0;i<n;i++){
    const f=spans[i],a=spans[(i+n-1)%n],b=spans[(i+1)%n]
    const bisector=p=>clamp((f.u*p.v-f.v*p.u)/Math.max(.15,1+f.u*p.u+f.v*p.v),-2.23,2.23)
    f.skew0=-bisector(a)
    f.skew1=-bisector(b)
  }
  return spans
}
function parapet(b,city,o,level,near,ao){
  const round=roundBasins.has(o.id),theatre=o.id===theatreBasins
  const frames=rimFrames(o.rings[0]),r=random(o.id)
  const stone=theatre?0x9e7664:round?0xa78a76:0x988679
  const edgeY=level+(round?.179:.195),out=round?.472:.411
  const joints=[
    [out,edgeY-1.822,.411],[out,edgeY-.372,.786],
    [out,edgeY-.32,.921],[out,edgeY-.217,.89],
    [out-.212,edgeY-.026,1.27],[out-.233,edgeY,1.23],
    [-.14,edgeY,1.18],[-.176,edgeY-.035,1.07],[-.176,level-.136,.61]
  ]
  const cross=near?joints:[joints[0],joints[3],joints[4],joints[6],joints[8]]
  for(let i=0;i<frames.length;i++){
    const f=frames[i],len=f.len
    const n=near?(round?2:Math.round(len/1.26)||1):1
    const point=(t,k,drop=0)=>{
      const [d,y]=cross[k]
      return pos(f,t*len+(f.skew0+t*(f.skew1-f.skew0))*d,y-drop,d)
    }
    const rect=(a,c,k,col,drop,m)=>{
      const p=point(a,k,drop),q=point(c,k,drop),v=point(c,k+1,drop),w=point(a,k+1,drop)
      b.quad(p,q,v,w,col,m,null,null,tint(col,.93+.07*cross[k+1][2]))
    }
    const w=round&&i%2===1
    b.contacts?.rect(f,len*.5,.146,len+.093,.563)
    if(near){
      const X=f.x+f.u*.5*len,Z=f.z+f.v*.5*len
      spot(ao,X,Z,len*.895,1.224,.487,Math.atan2(f.v,f.u))
      spot(ao,f.x,f.z,.982,.982,.534)
    }
    for(let j=0;j<n;j++){
      const c=tint(stone,.899+.174*r())
      const a=j/n,v=(j+1)/n
      for(let k=0;k<cross.length-1;k++)rect(a,v,k,tint(c,cross[k][2]),0,M.basalt)
      if(!near)continue
      // Thin, dark stone joints offset outwards to keep them distinct
      // from the polished face under shallow sunlight.
      const offset=(u,k)=>{
        const [d,y]=cross[k],t=d+(k<=3?.007:k>=6?-.006:0)
        return pos(f,u*len+(f.skew0+u*(f.skew1-f.skew0))*t,y+.006,t)
      }
      const gap=.012/len
      for(let k=0;k<cross.length-1;k++)
        b.quad(offset(a,k),offset(a+gap,k),offset(a+gap,k+1),offset(a,k+1),0x554843,M.plain)
    }
    if(w){
      const p=local(f,len*.5)
      b.box(p,0,edgeY-1.118,.557,.607,.833,.519,0x89715e,M.basalt,5)
      const l=-.327,q=.327
      const top=(t,d,h)=>pos(p,t,edgeY+h,d)
      b.quad(top(l,.847,-.318),top(q,.847,-.318),top(q,.115,.171),top(l,.115,.171),0xbc9e88,M.basalt)
      for(const s of [l,q])b.quad(top(s,.847,-.318),top(s,.115,.171),top(s,.115,-.41),top(s,.847,-.41),0x8e7563,M.basalt)
      b.box(p,0,edgeY-.137,.071,.656,.308,.135,0xba9d85,M.basalt,4)
      b.contacts?.rect(p,0,.528,.621,.601)
    }
  }
}

function infill(o){
  if(inArea(o.x,o.z,o))return {x:o.x,z:o.z}
  const [x0,z0,x1,z1]=o.box
  let best=0,result
  for(let i=1;i<13;i++)for(let j=1;j<13;j++){
    const x=x0+(x1-x0)*i/13,z=z0+(z1-z0)*j/13
    if(!inArea(x,z,o))continue
    const d=closestOnPath(x,z,o.rings[0],true).d
    if(d>best){best=d;result={x,z}}
  }
  return result
}
export function pumpLocations(city,o){
  const r=Math.max(o.box[2]-o.x,o.box[3]-o.z)+1
  const fixed=city.props.query(o.x,o.z,r).filter(p=>p.type==='fountain'&&inArea(p.x,p.z,o))
  if(fixed.length||o.id===theatreBasins)return fixed
  const p=infill(o)
  return p?[p]:[]
}
function spray(b,p,level,near,rand){
  const water=b.panes??=new Batch()
  const nozzle=frame(p.x,p.z)
  const n=near?13:7,steps=near?10:6
  for(let i=0;i<n;i++){
    const a=TAU*(i/n+rand()*.044)
    const f=local(nozzle,0,0,Math.cos(a),Math.sin(a))
    const h=(i===0?2.799:i%2?1.54:1.946)+rand()*.293
    const radius=i===0?0:.299+.114*rand()
    const drift=i===0?.261:.723+.311*rand()
    const slope=rand()*.258-.14
    const color=(rand()*255<<16)|0xa5bc
    const centre=(u,s,cross)=>{
      const w=(.047+.137*u*u+.069*u)*s
      const x=u*drift*slope,d=radius+u*drift
      return pos(f,x+(cross?0:w),level-.012+h*4*u*(1-u),d+(cross?w:0))
    }
    for(let k=0;k<steps;k++){
      const u=k/steps,v=(k+1)/steps
      for(let j=0;j<(near?2:1);j++){
        water.quad(centre(u,-1,j),centre(u,1,j),centre(v,1,j),centre(v,-1,j),color,M.plume,[0,u,1,v])
      }
    }
    if(!near)continue
    b.pole(f,0,level-.066,radius,.089,.092,0x535553,M.metal,6,.053)
    const d=radius+drift,w=.313+.164*rand(),L=level+.199+.347*rand()
    for(const s of [-1,1]){
      const A=pos(f,-w,level-.022,d-.32*s),B=pos(f,w,level-.022,d+.32*s)
      water.quad(A,B,pos(f,w*1.6,L,d+.38*s),pos(f,-w*1.6,L,d-.38*s),color,M.plume,[0,2,1,3])
    }
  }
}

export function squareBasins(b,city,data,cell,ao){
  const near=cell.lod===0
  for(const o of data.areas){
    if(!stoneBasin(o)||o.x<cell.x-96||o.x>=cell.x+96||o.z<cell.z-96||o.z>=cell.z+96)continue
    const points=pumpLocations(city,o)
    const lift=o.id===theatreBasins?.479:roundBasins.has(o.id)?.582:.429
    const level=city.height(o.x,o.z)+lift
    const surfaces=cell.pools??=[]
    surfaces.push({x:o.x,z:o.z,level})
    parapet(b,city,o,level,near,ao)
    const water=b.basin??=new Batch()
    roofSurface(water,o.rings,level,0x629686,M.poolRim)
    if(cell.lod>1)continue
    const rand=random(o.id)
    for(const p of points)spray(b,p,level,near,rand)
  }
}
