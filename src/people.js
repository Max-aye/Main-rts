import * as T from 'three'
import {Batch,tint} from './mesh.js'
import {TAU,clamp,dist2,hash,random,mix,closestOnPath} from './geo.js'

// Rest pose, in metres. Bilateral joints use positive and negative IDs.
// Each mesh is drawn in one call for the whole neighbourhood.
class Figure extends Batch {
  joints=[]
  joint=0
  vertex(...args){super.vertex(...args);this.joints.push(this.joint)}
  loft(c,points,count=8,cloth=0){
    const first=this.count
    for(let i=0;i<points.length;i++){
      const [y,rx,rz,x=0,z=0,dye=1]=points[i]
      const prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)]
      const slope=(prev[1]-next[1]+prev[2]-next[2])*.5/Math.max(.025,next[0]-prev[0])
      for(let j=0;j<count;j++){
        const a=TAU*(j+.5)/count,dx=Math.sin(a),dz=Math.cos(a)
        this.vertex([x+dx*rx,y,z+dz*rz],[dx,slope,dz],tint(c,dye),cloth,j/count,i)
        if(i){
          const a=first+(i-1)*count+j,b=first+(i-1)*count+(j+1)%count
          this.i.push(a,b,b+count,a,b+count,a+count)
        }
      }
    }
    const last=first+(points.length-1)*count
    for(let i=2;i<count;i++)this.i.push(first,first+i,first+i-1,last,last+i-1,last+i)
  }
  finish(){
    const geo=this.geometry()
    geo.setAttribute('joint',new T.Int8BufferAttribute(this.joints,1))
    return geo
  }
}
function model(index,far=false){
  const b=new Figure()
  const slim=index===1||index===3||index===5
  const hat=index===0||index===5
  const pack=index===3||index===4
  const short=index===1||index===4
  const skin=[0xc4916e,0xecc0a3,0xe0aa84,0xebba94,0xcca083,0xe1b293][index]
  const hair=[0x302520,0x714124,0x53504c,0x352823,0x251e1a,0xac8056][index]
  const pant=[0x394d66,0x46414a,0x383c46,0x65768d,0x9a8673,0x333743][index]
  const shoe=[0x332d2b,0xe1ded2,0x312c29,0xf5eddf,0x44464f,0x59545b][index]
  const seam=0xa9a59e,black=0x282827
  const chest=slim?.178:.212,arm=slim?.195:.221
  const n=far?5:9
  b.joint=0
  b.loft(pant,[[.814,.117,.077],[.888,.164,.119],[.993,.145,.093]],n)
  b.joint=1
  b.loft(0xffffff,far?[
    [.91,.162,.116,0,0,.83],[1.13,slim?.131:.174,.118],[1.37,chest,.123],[1.489,.083,.086]
  ]:[
    [.904,.174,.123,0,.006,.73],[.932,.168,.126],[.956,.172,.12,0,0,.94],
    [1.01,.165,.118],[1.136,slim?.136:.169,.119,0,-.004,.91],
    [1.258,chest*.94,.127,0,-.009],[1.345,chest,.131,0,-.009],
    [1.409,chest,.111,0,.003],[1.452,chest*.76,.089,0,.002,.96],[1.49,.079,.077,0,.003,.77]
  ],n,1)
  if(!far){
    if(!short){
      b.rod([0,.931,-.119],[0,1.355,-.142],.005,seam,0,4)
      b.rod([0,1.355,-.139],[0,1.47,-.082],.005,seam,0,4)
    }
    b.column(0,1.46,0,.087,.033,0xaaa7a2,1,8,.072)
    if(pack){
      b.loft(0x393d43,[[1.026,.117,.056,0,.15],[1.09,.162,.094,0,.166],[1.34,.151,.078,0,.16],[1.432,.094,.069,0,.161]],8)
      b.ball(0,1.177,.23,.143,.112,.059,0x55535a,0,7,5)
      for(const s of [-1,1]){
        b.rod([s*.147,1.132,-.068],[s*.121,1.433,-.089],.021,0x252731)
        b.rod([s*.121,1.433,-.089],[s*.138,1.459,.099],.023,0x242631)
      }
    }
  }
  b.joint=2
  b.column(0,1.449,-.015,.064,.125,skin,0,far?5:9,.052)
  b.loft(skin,far?[[1.522,.045,.086,0,-.041],[1.611,.092,.098,0,-.026],[1.704,.083,.106,0,-.019]]:[
    [1.517,.033,.039,0,-.085,.84],[1.543,.068,.084,0,-.047,.86],
    [1.613,.083,.096,0,-.035],[1.675,.081,.099,0,-.03],[1.735,.071,.089,0,-.018],[1.755,.036,.05,0,-.016]
  ],n)
  b.loft(hair,[[1.546,.072,.062,0,.019],[1.631,.092,.091,0,.006],[1.701,.093,.122,0,-.018],[1.75,.074,.09,0,-.022],[1.775,.029,.035,0,-.02]],n)
  if(slim&&index!==3)b.loft(hair,[[1.39,.096,.058,0,.082],[1.52,.109,.065,0,.055],[1.642,.096,.089,0,.014]],n)
  if(index===3)b.ball(0,1.702,.083,.056,.055,.062,hair,0,7,5)
  if(hat){
    b.loft(index===0?0x29354a:0xdfd5bd,[[1.682,.1,.132,0,-.024],[1.75,.089,.111,0,-.02],[1.79,.042,.053,0,-.018]],n)
    b.ball(0,1.694,-.151,.092,.009,.078,index===0?0x353c47:0xbdaa8e,0,7,4)
  }
  if(!far){
    b.ball(0,1.607,-.132,.014,.025,.02,tint(skin,.92),0,6,4)
    b.ball(0,1.568,-.129,.026,.004,.004,0x88473d,0,6,3)
    for(const s of [-1,1]){
      b.ball(s*.082,1.605,-.017,.014,.03,.021,skin,0,5,4)
      b.rod([s*.023,1.651,-.129],[s*.055,1.652,-.104],.004,hair,0,4)
      b.ball(s*.033,1.639,-.123,.013,.006,.008,0x483a35,0,6,3)
    }
    if(index===0||index===3){
      b.rod([-.057,1.635,-.133],[.057,1.635,-.133],.006,black)
      for(const s of [-1,1])b.ball(s*.04,1.634,-.132,.037,.023,.014,0x333437,0,6,4)
    }
  }
  for(const s of [-1,1]){
    let x=.089*s
    b.joint=s*3
    b.loft(pant,far?[[.458,.058,.06,x],[.94,.085,.106,x]]:[[.439,.056,.069,x],[.493,.061,.071,x],[.685,.075,.09,x],[.839,.085,.113,x],[.933,.079,.11,x]],n)
    b.joint=s*4
    b.loft(pant,far?[[.082,.049,.052,x],[.471,.061,.067,x]]:[[.087,.052,.054,x],[.12,.057,.061,x,0,.77],[.149,.05,.058,x],[.302,.062,.074,x,.01],[.391,.056,.068,x],[.491,.061,.065,x]],n)
    b.joint=s*5
    b.loft(shoe,[[.017,.061,.146,x,-.067],[.069,.061,.14,x,-.067],[.104,.056,.078,x,-.016],[.132,.047,.061,x]],n)
    if(!far)b.loft(0xccc9be,[[.004,.063,.149,x,-.067],[.026,.063,.149,x,-.067]],7)
    x=s*arm
    b.joint=s*6
    b.loft(0xf8f8f8,[[short?1.204:1.088,.055,.057,x*1.12,.024],[1.362,.069,.077,x],[1.414,.066,.073,x*.96],[1.447,.038,.045,x*.87]],n,1)
    if(short)b.rod([x*1.103,1.264,.016],[x*1.116,1.075,.019],.05,skin,0,n,.041)
    b.joint=s*7
    b.loft(short?skin:0xe9e9e9,[[.848,.039,.037,x*1.12,-.037],[1.004,.051,.056,x*1.14,.005],[1.114,.049,.057,x*1.108,.019]],n,short?0:1)
    b.ball(x*1.12,.803,-.047,.038,.087,.047,skin,0,far?5:7,far?3:5)
    if(!far)b.ball(x*1.067,.806,-.085,.021,.051,.015,tint(skin,.89),0,5,4)
  }
  return b.finish()
}
const walkingVert=`
 attribute float joint;
 attribute vec4 style;
 attribute vec2 walk;
 uniform vec3 sunColor,sunDir,ambient,horizon;
 uniform float day,fogDensity;
 varying vec3 color0;
 varying vec3 wp;
 varying vec3 norm;
 mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
 void main(){
   vec3 p=position,n=normal;
   float t=walk.x,m=walk.y;
   float k=abs(joint),s=sign(joint);
   float swing=s*cos(t)*m;
   float bend=max(.0,-s*sin(t))*m;
   float ty=sin(t*2.-.42)*.006*m-cos(2.*t)*.019*m;
   float torso=.107*cos(t+.28)*m;
   if(k>=3.&&k<=5.){
     float thigh=.391*swing+.055+.144*bend;
     float knee=-.123-.835*bend;
     if(k==5.){
       mat2 r=rot(-thigh-knee+.08*swing-.39*bend);
       p.yz=r*(p.yz-vec2(.115,.0))+vec2(.115,.0);n.yz=r*n.yz;
     }
     if(k>=4.){
       mat2 r=rot(knee);
       p.yz=r*(p.yz-vec2(.47,.0))+vec2(.47,.0);n.yz=r*n.yz;
     }
     mat2 r=rot(thigh);
     p.yz=r*(p.yz-vec2(.902,.0))+vec2(.902,.0);n.yz=r*n.yz;
   }
   if(k==6.||k==7.){
     if(k==7.){
       mat2 r=rot(.163+.102*bend);
       p.yz=r*(p.yz-vec2(1.09,.02))+vec2(1.09,.02);n.yz=r*n.yz;
     }
     mat2 sh=rot(-.313*swing-.132);
     p.yz=sh*(p.yz-vec2(1.37,.0))+vec2(1.37,.0);n.yz=sh*n.yz;
   }
   if(k==1.||k>=6.){p.xz=rot(torso)*p.xz;n.xz=rot(torso)*n.xz;}
   if(k==2.){
     mat2 head=rot(.14*cos(t*.5)+.071*torso);
     p.xz=head*p.xz;n.xz=head*n.xz;
   }
   p.x+=.018*m*sin(t);
   p.y+=ty-.014*m;
   wp=(instanceMatrix*vec4(p,1.)).xyz;
   norm=mat3(instanceMatrix)*n;
   float q=style.w>.5?1.:0.;
   color0=style.rgb/255.*mix(vec3(1.),instanceColor,q);
   color0*=mix(.72,1.,smoothstep(.0,.56,p.y));
   gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
 }`
const walkingFrag=`
 precision highp sampler2DShadow;
 varying vec3 color0,wp,norm;
 uniform vec3 sunColor,ambient,sunDir,horizon;
 uniform float fogDensity;
 uniform mat4 lightVP;
 uniform sampler2DShadow shade;
 void main(){
   vec3 q=(lightVP*vec4(wp,1.)).xyz*.5+.5;
   float shadow=1.;
   if(max(abs(q.x-.5),abs(q.y-.5))<.491)shadow=texture(shade,q-vec3(.0,.0,.00048));
   vec3 n=normalize(norm);
   float s=dot(n,sunDir);
   vec3 c=color0*(ambient*(.87+.17*n.y)+sunColor*shadow*(.08+.81*max(.0,s)));
   float d=distance(wp,cameraPosition);
   c=mix(horizon,c,exp(-d*fogDensity));
   gl_FragColor=vec4(c,1.);
 }`
function contact(){
  const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI*.5)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*((instanceMatrix*vec4(position,1.)).xyz-cameraPosition),1.);}`,
    fragmentShader:`varying vec2 st;
      void main(){float a=1.-smoothstep(.06,.48,length(st-.5));gl_FragColor=vec4(.086,.069,.061,.64*a);}`})
  const obj=new T.InstancedMesh(geo,mat,130)
  obj.count=0;obj.frustumCulled=false;obj.renderOrder=10
  return obj
}

const fabrics=[0x697e8c,0x293d54,0xe9e5d7,0xb67544,0xdac6bc,0xf1eddd,0x7d8263,0xf5ebda,0x9caabb,0x4c4947,0x354354,0xaf4740,0x715365,0xc0ad99,0x2f5354,0x849eac,0x365782,0x3a3837,0xcf8e5e]
const pin=(x,z)=>Math.round(x*10)*1e6+Math.round(z*10)
function trail(o){
  const a=o.p,n=a.length,ts=[0],head=[]
  for(let i=2;i<n;i+=2){
    const dx=a[i]-a[i-2],dz=a[i+1]-a[i-1]
    ts.push(ts.at(-1)+Math.hypot(dx,dz))
    head.push(Math.atan2(-dx,-dz))
  }
  return {a,o,ts,head,total:ts.at(-1),first:pin(a[0],a[1]),last:pin(a.at(-2),a.at(-1))}
}
function locate(t,path,dir,side){
  let j=0
  while(j<path.ts.length-2&&t>path.ts[j+1])j++
  let r=(t-path.ts[j])/(path.ts[j+1]-path.ts[j]||1)
  const yaw=path.head[j]+(dir===1?0:Math.PI),i=j*2
  return {x:mix(path.a[i],path.a[i+2],r)+Math.cos(yaw)*side,
    z:mix(path.a[i+1],path.a[i+3],r)-Math.sin(yaw)*side,yaw}
}
const max=45
export class People{
  groups=[]
  list=[]
  paths=new Map()
  junctions=new Map()
  enabled=true
  constructor(city,g){
    this.city=city;this.g=g
    const mat=new T.ShaderMaterial({uniforms:g.uniforms,vertexShader:walkingVert,fragmentShader:walkingFrag,side:T.DoubleSide})
    for(let i=0;i<12;i++){
      const geometry=model(i%6,i>=6)
      const gait=new T.InstancedBufferAttribute(new Float32Array(max*2),2)
      geometry.setAttribute('walk',gait)
      const mesh=new T.InstancedMesh(geometry,mat,max)
      mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
      mesh.setColorAt(0,new T.Color(1,1,1))
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);gait.setUsage(T.DynamicDrawUsage)
      mesh.renderOrder=1;this.groups.push(mesh)
      if(i<6)g.actorShadows.add(mesh,geometry,walkingVert,g.uniforms)
      g.scene.add(mesh)
    }
    const add=(k,item)=>{
      const a=this.junctions.get(k)
      if(!a)this.junctions.set(k,[item])
      else a.push(item)
    }
    for(const o of city.ways){
      if(o.k!==0&&o.k!==1||o.p.length<4||o.flags&2)continue
      const t=trail(o)
      if(t.total<5)continue
      this.paths.set(o,t);add(t.first,[t,1]);add(t.last,[t,-1])
    }
    this.shadows=contact()
    g.scene.add(this.shadows)
    this.clear()
  }
  clear(){this.list=[];this.anchor=null;this.elapsed=0;this.next=0}
  possible(x,z){
    if(this.city.blocked(x,z))return false
    const road=this.city.nearestLine(x,z,11,o=>o.k>=3&&o.k<=6)
    return !road||road.d>=road.o.w*.5+.2
  }
  populate(p){
    this.next=this.elapsed+4
    this.anchor={x:p.x,z:p.z}
    const near=this.city.lines.query(p.x,p.z,139).filter(o=>this.paths.has(o))
    const sorted=near.map(o=>({o,hit:closestOnPath(p.x,p.z,o.p)})).sort((a,b)=>a.hit.d-b.hit.d)
    for(const {o,hit} of sorted){
      if(hit.d>139)continue
      const path=this.paths.get(o),center=path.ts[hit.edge]+hit.t*(path.ts[hit.edge+1]-path.ts[hit.edge])
      const r=random(o.id*8192+89771)
      const spacing=(o.k===0?24:63)*(.85+r()*.42)
      const count=Math.floor(path.total/spacing+r())
      if(!count)continue
      const start=Math.max(0,Math.floor((center-150)/spacing))
      for(let j=start;j<count&&j*spacing<center+150;j++){
        if(this.list.length>=max)return
        const randomGuy=random(hash(o.id*6571+j*47))
        const dist=clamp((j+.2+.57*randomGuy())*spacing,1,path.total-1)
        const dir=randomGuy()<.5?1:-1
        const side=clamp(o.w*.23*(randomGuy()-.13),-.26,.57)
        const a=locate(dist,path,dir,side)
        const d=dist2(p.x,p.z,a.x,a.z)
        if(d>139**2||d<(this.elapsed>1?77**2:7**2))continue
        if(!this.possible(a.x,a.z)||this.list.some(q=>dist2(q.x,q.z,a.x,a.z)<2.78))continue
        const pair=o.k===0&&randomGuy()<.245&&o.w>=1.8
        const speed=(.98+randomGuy()*.64)*(pair?.9:1)
        for(let i=0;i<(pair?2:1)&&this.list.length<max;i++){
          const variant=Math.floor(randomGuy()*6)
          const scale=(variant%2?.925:.98)+randomGuy()*.086
          const color=fabrics[Math.floor(randomGuy()*fabrics.length)]
          const step=i?-.78+side:side
          const q=i?locate(dist,path,dir,step):a
          this.list.push({...q,path,t:dist,dir,side:step,goal:speed,speed,scale,phase:randomGuy()*TAU,color,variant,check:0})
        }
      }
    }
  }
  advance(o,dt,p){
    if(dist2(o.x,o.z,p.x,p.z)>159**2)return false
    if(!dt)return true
    let speed=o.goal
    if(!p.alt){
      const dx=p.x-o.x,dz=p.z-o.z
      if(dx*dx+dz*dz<2.1&&dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw)<0)speed=0
    }
    o.speed=mix(o.speed,speed,Math.min(1,dt*4))
    const ds=dt*o.speed
    o.phase=(o.phase+ds*4.48/o.scale)%TAU
    o.t+=o.dir*ds
    if(o.t<0||o.t>o.path.total){
      const k=o.t<0?o.path.first:o.path.last
      const choices=this.junctions.get(k).filter(([dest])=>dest!==o.path)
      if(choices.length){
        const [next,dir]=choices[0]
        o.dir=dir;o.path=next
        o.t=dir===1?.01:next.total-.01
      }else{o.dir*=-1;o.t=clamp(o.t,0,o.path.total);o.side=-o.side}
    }
    const q=locate(o.t,o.path,o.dir,o.side)
    if((o.check-=ds)<=0){
      o.check=.71
      if(!this.possible(q.x,q.z)){
        o.t=clamp(o.t-o.dir*.96,.05,o.path.total-.05)
        o.dir*=-1;o.side=-o.side
        return true
      }
    }
    const diff=q.yaw-o.yaw
    o.yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*6.2)
    o.x=q.x;o.z=q.z
    return true
  }
  update(p,dt){
    if(!this.anchor||this.elapsed>this.next||dist2(this.anchor.x,this.anchor.z,p.x,p.z)>53**2)this.populate(p)
    this.elapsed+=dt
    this.list=this.list.filter(o=>this.advance(o,dt,p))
    const g=this.g,sun=g.uniforms.sunDir.value
    const tmp=new T.Object3D(),color=new T.Color()
    const shade=this.shadows
    for(const m of this.groups)m.count=0
    shade.count=0
    for(const o of this.list){
      const d=dist2(o.x,o.z,p.x,p.z)+p.alt*p.alt
      if(d<.49||d>(g.preview?48:g.qualityIndex===0?77:126)**2)continue
      if(d>10&&Math.sin(p.yaw)*(o.x-p.x)-Math.cos(p.yaw)*(o.z-p.z)<(g.preview?.42*Math.sqrt(d)-1:-3)&&p.alt<3)continue
      const y=this.city.walkHeight(o.x,o.z)+.007
      const m=this.groups[o.variant+(d<(g.preview?9:32)**2?0:6)]
      const h=o.scale
      tmp.position.set(o.x,y,o.z)
      tmp.rotation.set(0,o.yaw,0)
      tmp.scale.set(h,h,h)
      tmp.updateMatrix()
      m.setMatrixAt(m.count,tmp.matrix)
      const c=o.color
      color.setRGB((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
      m.setColorAt(m.count,color)
      m.geometry.attributes.walk.setXY(m.count++,o.phase,Math.min(1,o.speed))
      tmp.scale.set(.85,1,1.02)
      tmp.position.y=y+.026;tmp.updateMatrix()
      shade.setMatrixAt(shade.count++,tmp.matrix)
      const len=Math.min(3.9,1.78/Math.max(.15,sun.y))
      tmp.rotation.y=Math.atan2(sun.x,sun.z)
      tmp.position.x-=sun.x*len*.44;tmp.position.z-=sun.z*len*.44
      tmp.scale.set(.88,1,len*1.07);tmp.updateMatrix()
      shade.setMatrixAt(shade.count++,tmp.matrix)
    }
    for(const m of this.groups){
      m.visible=!!m.count
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
      m.geometry.attributes.walk.needsUpdate=true
    }
    shade.instanceMatrix.needsUpdate=true
  }
}
