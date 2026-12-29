import {Obstacles} from './contacts.js'
import {centreCars} from './centre.js'
const central=centreCars()
import * as T from 'three'
import {vehicleModel} from './cars.js'
import {dist2,clamp,mix,random,closestOnPath,inArea} from './geo.js'

const colors=[0xf3f1ea,0xe4e4e6,0x29323a,0x7d8388,0xbec5ce,0x3e4951,0x9ca3a9,0xc3bfb9,0x204063,0x292c2f,0x963c2b,0x5d6670,0x35312f,0x9c9b8e,0x2d5454,0xe9e9e9,0xbb3632]
const carAt=(rnd,bus)=>{
  let r=rnd()
  const type=bus&&r<.057?4:r<.128?3:r<.34?2:r<.62?1:0
  let color=colors[Math.floor(rnd()*colors.length)]
  if(type===4)color=[0x3e9466,0x387798,0xf4eee5,0xc96a32][rnd()*4|0]
  if(type===3&&rnd()<.65)color=0xdbdddf
  return {type,color}
}
const key=(x,z)=>Math.round(x*10)+':'+Math.round(z*10)
function lanePoint(way,t,offset){
  const n=way.p.length
  let j=0
  while(j<n-4&&way.starts[j/2+1]<t)j+=2
  const p=way.p,s=way.starts
  const frac=(t-s[j/2])/(s[j/2+1]-s[j/2]||1)
  const u=way.u[j/2],v=way.v[j/2]
  return [mix(p[j],p[j+2],frac)-v*offset,mix(p[j+1],p[j+3],frac)+u*offset]
}
function mkWay(o,reverse){
  const p=o.p.slice()
  if(reverse)for(let k=0;k<p.length/2-1;k+=2){
    let j=p.length-2-k
    const a=p[k],b=p[k+1]
    p[k]=p[j];p[k+1]=p[j+1];p[j]=a;p[j+1]=b
  }
  const starts=[0],u=[],v=[]
  let total=0
  for(let i=2;i<p.length;i+=2){
    const norm=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
    u.push((p[i]-p[i-2])/(norm||1));v.push((p[i+1]-p[i-1])/(norm||1))
    starts.push(total+=norm)
  }
  const count=o.oneway?o.lanes:Math.max(1,o.lanes>>1)
  return {p,starts,u,v,len:total,o,count,reverse,from:key(p[0],p[1]),to:key(p.at(-2),p.at(-1))}
}
const laneOffset=(w,i)=>w.o.w*.5-(Math.min(w.count-1,i)+.5)*w.o.w/w.o.lanes
function nextWay(way,graph){
  const next=graph.get(way.to)
  let best=null,high=-.08
  if(!next)return null
  for(const candidate of next){
    if(way.o===candidate.o)continue
    let alignment=way.u.at(-1)*candidate.u[0]+way.v.at(-1)*candidate.v[0]
    if(way.o.name&&way.o.name===candidate.o.name)alignment+=.18
    if(alignment>high){high=alignment;best=candidate}
  }
  return best
}
function castShadows(){
  const geometry=new T.PlaneGeometry(1,1)
  geometry.rotateX(-Math.PI*.5)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    uniforms:{},
    vertexShader:`
      varying vec2 st;
      void main(){
       st=uv;
       gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*((instanceMatrix*vec4(position,1.)).xyz-cameraPosition),1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        vec2 p=abs(st-.5)*2.;
        float d=length(max(p-vec2(.4,.60),vec2(.0)));
        float a=1.-smoothstep(.052,.51,d);
        gl_FragColor=vec4(.055,.058,.066,a*.65);
      }`
  })
  const mesh=new T.InstancedMesh(geometry,mat,280)
  mesh.frustumCulled=false;mesh.renderOrder=10;mesh.count=0
  return mesh
}
export class Traffic {
  cars=[]
  fixed=[]
  ways=new Map()
  graph=new Map()
  moving=true
  constructor(city,g){
    this.city=city;this.g=g
    const {graph,ways}=this
    for(const o of city.ways){
      if(o.k<3||o.k>6||o.w<4.8)continue
      const valid=[mkWay(o,false)]
      if(!o.oneway)valid.push(mkWay(o,true))
      ways.set(o.id,valid)
      for(const path of valid){
        if(!graph.has(path.from))graph.set(path.from,[])
        graph.get(path.from).push(path)
      }
    }
    for(const arr of ways.values())for(const w of arr)w.next=nextWay(w,graph)
    this.batches=[0,1,2,3,4].map(type=>{
      const mesh=new T.InstancedMesh(vehicleModel(type),g.solid,144)
      mesh.frustumCulled=false;mesh.count=0;mesh.setColorAt(0,new T.Color(1,1,1))
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      g.scene.add(mesh);return mesh
    })
    this.blobs=castShadows()
    g.scene.add(this.blobs)
  }
  clear(){this.cars.length=0;this.fixed.length=0;this.anchor=null;this.elapsed=0;this.refill=0}
  populate(p,reset=false){
    const {city,cars,fixed}=this
    const reach=reset?183:225
    const roads=city.lines.query(p.x,p.z,reach)
    for(const line of roads){
      const arr=this.ways.get(line.id)
      if(!arr)continue
      for(const w of arr){
        const rnd=random(14+w.o.id*6361+(w.reverse?53:0)+Math.floor(this.elapsed*.41))
        const dist=closestOnPath(p.x,p.z,w.p)
        const center=w.starts[dist.edge]+dist.t*(w.starts[dist.edge+1]-w.starts[dist.edge])
        const spacing=w.o.k>=5?26:w.o.k===4?47:83
        const begin=Math.max(0,center-reach),end=Math.min(w.len,center+reach)
        for(let t=begin+5+rnd()*spacing;t<end-4;t+=(.47+rnd()*.86)*spacing){
          if(cars.length>=64)break
          const lane=Math.floor(rnd()*w.count)
          const [x,z]=lanePoint(w,t,laneOffset(w,lane))
          if(dist2(p.x,p.z,x,z)<(reset?205:15000))continue
          if(cars.some(c=>dist2(x,z,c.x,c.z)<(c.type===4?124:72)))continue
          const model=carAt(rnd,w.o.k>=4)
          const vel=(w.o.k>=4?8.7:6.1)+rnd()*3.91
          const car={...model,x,z,w,t,lane,vel,speed:vel,offset:laneOffset(w,lane)}
          this.startPose(car)
          cars.push(car)
        }
      }
    }
    if(!this.anchor||dist2(this.anchor.x,this.anchor.z,p.x,p.z)>52**2){
      fixed.length=0
      const square=random(1532)
      for(const q of central){
        const car=carAt(square,false)
        if(car.type===3&&fixed.at(-1)?.type===3){car.type=2;car.color=0xd4d3cd}
        if(dist2(q.x,q.z,p.x,p.z)<180**2)fixed.push({...car,...q})
      }
      for(const a of city.areas.query(p.x,p.z,145)){
        if(a.type!=='parking')continue
        const rnd=random(a.id),[l,t,r,b]=a.box
        if(r-l>215||b-t>185)continue
        for(let X=l+2.34;X<r-.7;X+=2.68)for(let Z=t+3.5;Z<b;Z+=13){
          const x=X+rnd()*.25-.125,z=Z+rnd()*.58-.29
          if(rnd()<.48||!inArea(x,z,a)||city.blocked(x,z)||dist2(x,z,p.x,p.z)>155**2||fixed.length>=72)continue
          const hit=city.nearestLine(x,z,7,o=>o.k>=2&&o.k<=6)
          if(hit&&hit.d<hit.o.w*.5+.7)continue
          fixed.push({...carAt(rnd,false),x,z,yaw:rnd()<.5?0:Math.PI})
        }
      }
      this.parked=new Obstacles()
      for(const car of fixed)this.parked.car(car)
      this.anchor={x:p.x,z:p.z}
    }
    this.refill=0
  }
  startPose(c){
    const a=lanePoint(c.w,c.t,c.offset),b=lanePoint(c.w,c.t+1,c.offset)
    c.x=a[0];c.z=a[1];c.yaw=Math.atan2(a[0]-b[0],a[1]-b[1])
  }
  advance(c,dt,p){
    const len=c.type===4?11.2:6.31
    let stop=0
    const ax=-Math.sin(c.yaw),az=-Math.cos(c.yaw)
    for(const q of this.cars){
      if(c===q)continue
      const dx=q.x-c.x,dz=q.z-c.z,head=dx*ax+dz*az,lateral=Math.abs(-dx*az+dz*ax)
      if(head<=0||head>len+9||lateral>2.13)continue
      const dot=Math.cos(q.yaw-c.yaw)
      if(dot>.6)stop=Math.max(stop,clamp((len+6-head)/6,0,1))
      else if(Math.abs(dot)<.6&&head<6)stop=1
    }
    const px=p.x-c.x,pz=p.z-c.z,pd=px*ax+pz*az
    if(p.alt<3&&pd>0&&pd<13&&Math.abs(-px*az+pz*ax)<1.86)stop=Math.max(stop,clamp((12-pd)/7,0,1))
    c.speed=mix(c.speed,c.vel*(1-stop),Math.min(1,dt*(stop>0?4:1.55)))
    c.t+=dt*c.speed
    if(c.t>=c.w.len){
      if(!c.w.next)return false
      c.t-=c.w.len;c.w=c.w.next
      c.lane=Math.min(c.w.count-1,c.lane)
    }
    c.offset=mix(c.offset,laneOffset(c.w,c.lane),Math.min(1,dt*1.6))
    const [x,z]=lanePoint(c.w,c.t,c.offset)
    let [bx,bz]=c.w.next&&c.t+2.1>c.w.len?lanePoint(c.w.next,c.t+2.1-c.w.len,laneOffset(c.w.next,c.lane)):lanePoint(c.w,c.t+2.1,c.offset)
    const target=Math.atan2(x-bx,z-bz)
    c.yaw+=Math.atan2(Math.sin(target-c.yaw),Math.cos(target-c.yaw))*Math.min(1,dt*6.9)
    c.x=x;c.z=z
    return dist2(c.x,c.z,p.x,p.z)<240**2
  }
  update(p,dt){
    if(!this.anchor){this.clear();this.populate(p,true)}
    if(this.moving){
      this.elapsed+=dt;this.refill+=dt
      this.cars=this.cars.filter(c=>this.advance(c,dt,p))
    }
    if(this.refill>3.5||dist2(this.anchor.x,this.anchor.z,p.x,p.z)>52**2)this.populate(p)
    const v=new T.Object3D(),col=new T.Color(),groups=this.batches
    for(const m of groups)m.count=0
    this.blobs.count=0
    const lights=this.g.lights
    lights.begin()
    const sun=this.g.uniforms.sunDir.value
    for(const c of [...this.cars,...this.fixed]){
      const group=groups[c.type]
      const {x,z,yaw}=c
      const dist=dist2(p.x,p.z,x,z)
      if(dist>(this.g.preview?99:this.g.qualityIndex===0?122:187)**2||p.alt>260)continue
      if(dist>100&&Math.sin(p.yaw)*(x-p.x)-Math.cos(p.yaw)*(z-p.z)<(this.g.preview?.39*Math.sqrt(dist)-4:-11)&&p.alt<8)continue
      const h=this.city.walkHeight(x,z)
      const dx=Math.sin(yaw),dz=Math.cos(yaw)
      const slope=(this.city.walkHeight(x-dx*1.78,z-dz*1.78)-this.city.walkHeight(x+dx*1.78,z+dz*1.78))/3.56
      v.position.set(x,h+.033,z)
      v.rotation.set(slope,yaw,0,'YXZ')
      v.scale.set(1,1,1);v.updateMatrix()
      col.setRGB((c.color>>16)/255,((c.color>>8)&255)/255,(c.color&255)/255)
      group.setColorAt(group.count,col)
      group.setMatrixAt(group.count++,v.matrix)
      const length=c.type===4?10.3:c.type===2?4.4:5.09
      v.position.y=h+.049
      v.scale.set(c.type===4?3.7:2.79,1,length*1.17)
      v.updateMatrix();this.blobs.setMatrixAt(this.blobs.count++,v.matrix)
      v.position.x-=sun.x*.85;v.position.z-=sun.z*.85
      v.scale.x+=.52;v.scale.z*=1.08;v.updateMatrix()
      this.blobs.setMatrixAt(this.blobs.count++,v.matrix)
      if(lights.cars.visible&&c.w&&dist<141**2)lights.vehicle(c,h,p,v,dx,dz)
    }
    lights.end()
    for(const m of groups){
      m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
      m.visible=m.count>0
    }
    this.blobs.instanceMatrix.needsUpdate=true
  }
}
