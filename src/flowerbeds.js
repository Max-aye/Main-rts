// Only the planters and garden outlines are surveyed. Cultivars, plant
// positions, curb heights and individual stones are a summer reconstruction.
import {TAU,along,edge,inArea,random} from './geo.js'
import {M,tint,frame,local,pos} from './mesh.js'
import {spot} from './ground.js'
import {baseHeight} from './road-profile.js'
import {troughs} from './planters.js'
import {stationWell,besideStation} from './station-frame.js'
import {Land} from './surface.js'

const belongs=(data,x,z)=>x>=data.x-96&&x<data.x+96&&z>=data.z-96&&z<data.z+96
function clump(env,x,z,y,w,h,kind,r,outline=null){
  const {b,near,anchors}=env
  const a=r()*TAU
  const sx=.5*(kind%2),sy=.5*(kind>>1)
  const uv=[sx+.006,sy+.006,sx+.494,sy+.494]
  const n=near?3:2
  for(let i=0;i<n;i++){
    const angle=a+i*Math.PI/n,c=Math.cos(angle),s=Math.sin(angle)
    const f=frame(x,z,c,s),u=w*(.416+r()*.123),v=h*(.815+.17*r())
    const t=i===2?u*.931:.185*u
    const l=i===2?y+v*.367:y-.045
    const color=tint(0xc0b596,.734+.167*r())
    b.quad(pos(f,-u,l,-t),pos(f,u,l,-t),pos(f,u,y+v,t),pos(f,-u,y+v,t),color,M.floret,uv,
      [-s*.677,.738,c*.677],tint(0xfffdf6,.877+.192*r()))
  }
  if(near){
    anchors.push([x,z,y,h*(.881+r()*.234),a,kind])
    if(r()<.59){
      const X=x+w*.188*Math.cos(a),Z=z+w*.188*Math.sin(a),t=h*(.771+r()*.339)
      if(!outline||inArea(X,Z,outline))anchors.push([X,Z,y,t,a+1.98,kind])
    }
  }
}
function trough(env,record){
  const [id,x,z,u,v,length,width]=record
  const {data,b,city,ao}=env
  if(!belongs(data,x,z))return
  const f=frame(x,z,u,v),r=random(id),y=city.height(x,z)
  const lvl=.239,lip=.08
  spot(ao,x,z,length*.8+.17,width*.983,.741,Math.atan2(v,u))
  b.box(f,0,y-.123,0,length,.124+lvl,width,0x948879,M.concrete,4)
  b.box(f,0,y+lvl,0,length-lip,.02,width-lip,0x47372b,M.loam,4)
  for(const s of [-1,1]){
    b.box(f,0,y+lvl-.03,s*(width-lip)*.5,length,.111,lip,0xd4c4a8,M.formed,4)
    b.box(f,s*(length-lip)*.5,y+lvl-.03,0,lip,.111,width-.153,0xd4c4a8,M.formed,4)
  }
  b.contacts?.rect(f,0,0,length,width)
  const nx=Math.round((length-.18)/.25),nz=Math.round((width-.16)/.247)
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const [X,Z]=along(f,((i+.35+.3*r())/nx-.5)*(length-.18),((j+.352+.3*r())/nz-.5)*(width-.16))
    clump(env,X,Z,y+lvl+.003,.365+.165*r(),.261+.233*r(),j%2?2:i%11===0?1:0,r)
  }
}
function trim(env,o,p){
  const {city,b,data,ao}=env
  for(let i=0;i<p.length/2;i++){
    const e=edge(p,i),n=Math.ceil(e.len/.994),w=e.len/n
    if(e.len<.041)continue
    for(let j=0;j<n;j++){
      const f=local(e,(j+.5)*w)
      if(!belongs(data,f.x,f.z))continue
      const y=baseHeight(city,f.x,f.z)
      const color=o.id===-24753233?0xd4d0b6:0xb1a397
      b.box(f,0,y-.126,0,w-.008,.239,.116,color,M.formed,4)
      spot(ao,f.x,f.z,.931,.421,.38,Math.atan2(f.v,f.u))
    }
  }
}
function mass(env,o){
  const {data,city,ao,near}=env
  const [x0,z0,x1,z1]=o.box,r=random(o.id)
  const step=near?.368:.55
  if(near)for(const ring of o.rings)trim(env,o,ring)
  for(let i=x0;i<x1;i+=step)for(let j=z0;j<z1;j+=step){
    const x=i+(.19+.62*r())*step,z=j+(.19+.62*r())*step
    if(!belongs(data,x,z)||!inArea(x,z,o))continue
    const band=Math.sin(.614*x+.157*z+Math.sin(z*.37)*1.786)
    const kind=band<-.61?2:band<.103?3:band>.919?1:0
    const y=baseHeight(city,x,z)
    clump(env,x,z,y-.022,step*(1.71+.402*r()),.294+r()*.153+.061*band,kind,r,o)
    if(r()<.299)spot(ao,x,z,1.116,1.038,.311)
  }
}
function stationBorders(env){
  const {data,city,near,ao}=env
  const plots=data.areas.filter(o=>o.id===-24753233&&o.type==='grass')
  const r=random(84159)
  const step=near?.309:.517
  // Small borders follow the inner curve of the lawns on the square.
  for(let i=0;i<8;i++){
    for(let d=15.173;d<17.01;d+=step)for(let u=.161;u<.879;u+=step/12.36){
      const a=(i+u+.007*r())*TAU/8,ring=d+step*.574*r()
      const [x,z]=along(stationWell,Math.sin(a)*ring,Math.cos(a)*ring)
      if(!belongs(data,x,z)||!plots.some(o=>inArea(x,z,o)))continue
      const k=d<15.73?2:d<16.11?0:i%3===0?0:1
      clump(env,x,z,baseHeight(city,x,z)-.028,step*(1.768+.391*r()),.262+.113*r()+.042*(d-15),k,r)
      if(r()<.37)spot(ao,x,z,.851,.83,.452)
    }
  }
  if(!near)return
  for(const o of plots){
    const pts=o.rings[0]
    let min=1e5
    for(let j=0;j<pts.length;j+=2)min=Math.min(min,Math.hypot(pts[j]-stationWell.x,pts[j+1]-stationWell.z))
    if(min<16.89)trim(env,o,pts)
  }
}
function actualPlant(env,x,z){
  const {data,habitat}=env
  if(!belongs(data,x,z))return false
  if(!habitat)return true
  const i=Math.floor((x-data.x+96)*2)+Math.floor((z-data.z+96)*2)*384
  const k=habitat[i]&15
  return k===Land.lawn||k===Land.margin||k===Land.wood
}
function boulder(b,f,y,w,h,r){
  const c=tint(r()<.351?0x948d79:r()<.46?0xb59e8a:0x74746b,.739+r()*.387)
  const n=6+Math.floor(4*r()),as=.483+.336*r(),dx=(r()-.5)*w*.58
  const start=r()*TAU
  const base=[],girdle=[],cap=[]
  for(let j=0;j<n;j++){
    const angle=start+(j+.299*r())*TAU/n
    const u=w*Math.cos(angle)*(.864+r()*.215),v=w*Math.sin(angle)*as
    base.push(pos(f,u*.774,y-.134-h*.594,v*.723))
    girdle.push(pos(f,u,y+h*(.087+.402*r()),v))
    cap.push(pos(f,u*(.288+.325*r())+dx,y+h*(.736+.253*r()),v*(.337+.279*r())))
  }
  const p=pos(f,dx,y+h,0)
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    b.quad(base[j],base[k],girdle[k],girdle[j],tint(c,.451),M.boulder,null,null,tint(c,.729))
    b.tri(girdle[j],girdle[k],cap[j],tint(c,.817),M.boulder)
    b.tri(cap[j],girdle[k],cap[k],tint(c,.933),M.boulder)
    b.tri(cap[j],cap[k],p,c,M.boulder)
  }
}
function rockGarden(env,o){
  const {b,city,ao,near}=env,r=random(o.id)
  const [x0,z0,x1,z1]=o.box
  // Sample an irregular set of groups, independently of visibility and the
  // cell boundaries. Never block a footpath, including a terrace stair.
  for(let k=0;k<806;k++){
    const x=x0+(x1-x0)*r(),z=z0+(z1-z0)*r()
    if(!inArea(x,z,o))continue
    const g=random(k*8137+38514)
    for(let j=0;j<5;j++){
      const a=g()*TAU,d=j?g()*1.27:0
      const X=x+d*Math.cos(a),Z=z+d*Math.sin(a)
      const h=g(),w=j?.118+h*.26:.274+h*.536
      const u=g()*TAU,f=frame(X,Z,Math.cos(u),Math.sin(u))
      if(!actualPlant(env,X,Z)||!inArea(X,Z,o))continue
      if(!near&&j>0)continue
      const y=baseHeight(city,X,Z)
      const s=random(k*691+j*473+71)
      if(j>=3&&h<.58){
        clump(env,X,Z,y-.037,.458+.279*s(),.316+.277*s(),j===3?3:2,s,o)
        continue
      }
      if(near&&(!actualPlant(env,X+w,Z)||!actualPlant(env,X-w,Z)||!actualPlant(env,X,Z+w)||!actualPlant(env,X,Z-w)))continue
      boulder(b,f,y,w,w*(.553+.483*s()),s)
      if(w>.554)b.contacts?.circle(X,Z,w*.681)
      spot(ao,X,Z,w*1.874,w*1.469,.66,u)
    }
  }
}
export function flowerbeds(b,city,data,lod,ao,habitat){
  if(lod>1)return
  const env={data,city,b,ao,habitat,near:lod===0,anchors:[]}
  if(besideStation(data.x,data.z))stationBorders(env)
  for(const rec of troughs)trough(env,rec)
  for(const o of data.areas){
    if(o.tags?.landuse==='flowerbed')mass(env,o)
    if(o.id===1563941186)rockGarden(env,o)
  }
  return env.anchors.length?env.anchors:null
}
