import {blossom} from './bloom.js'
import {cobble,driftwood,bulrush,ripple} from './strand-shapes.js'
import {tuft,fern,umbel} from './herbage.js'
// Pebbles, dry leaves, twigs and grass blades in a moving window. A handful
// of instanced geometries and a single program serve the entire foreground.
import * as T from 'three'
import {baseHeight,streetOffset} from './road-profile.js'
import {Batch,tint} from './mesh.js'
import {hash,random,TAU,clamp} from './geo.js'
import {Land} from './surface.js'
import {common} from './shaders.js'

// Exact height of the actual 8 m ground triangle. Sampling only the bilinear
// DEM is enough for trees but can suspend a centimetre-sized stone in mid-air.
export function height(city,x,z){
  return baseHeight(city,x,z)+streetOffset(city,x,z)
}

const vertex=`
attribute vec4 style;
varying vec3 wp;
varying vec3 norm;
varying vec2 st;
varying vec3 albedo;
flat out int kind;
uniform float time;
uniform float scatterRange;
void main(){
  kind=int(style.w+.5);
  vec3 center=instanceMatrix[3].xyz;
  float radius=kind==4?scatterRange*.62:kind==5?scatterRange*.823:kind>=6?scatterRange*.938:scatterRange;
  if(kind==8||kind==9)radius=scatterRange*1.059;
  if(kind==10||kind==11)radius=scatterRange*2.568;
  float f=1.-smoothstep(.72*radius,.968*radius,distance(center.xz,cameraPosition.xz));
  wp=center+mat3(instanceMatrix)*position*f;
  vec3 N=normal;
  if(kind==8||kind==9){
    mat3 m=mat3(instanceMatrix);
    N/=max(vec3(.00001),vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
  }
  norm=normalize(mat3(instanceMatrix)*N);
  st=uv;
  albedo=style.rgb/255.;
  if(kind!=13)albedo*=instanceColor;
  if(kind>=4&&kind!=8&&kind!=9&&kind!=12){
    float breeze=sin(center.x*.77+center.z*.83+time*2.)+.5*sin(center.x*1.7+time*2.7);
    float sway=kind>=6?min(1.973,length(instanceMatrix[1].xyz)*1.51):1.;
    wp.xz+=breeze*vec2(.023,.011)*uv.y*uv.y*f*sway;
  }
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`
const fragment=common+`
void main(){
 if(kind==12){
   vec2 q=st-.5;
   float t=length(q);
   if(t>.5)discard;
   float seed=albedo.g*17.96;
   float noise=tx(18,wp.xz*1.516+time*vec2(.02,.05)).r;
   float wave=sin(t*53.4-time*5.427+seed+noise*1.529);
   float glint=pow(.5+.5*wave,5.);
   float alpha=(.269*glint+.116*pow(.5-.5*wave,3.)+.192*(1.-smoothstep(.0,.244,t)))*(1.-smoothstep(.1,.49,t));
   if(alpha<.017)discard;
   gl_FragColor=vec4(mix(vec3(.063,.078,.073),vec3(.692,.765,.753),glint)*(.425+.575*day),alpha);
   return;
 }
 if(kind==0){
   float coverage=1.-smoothstep(.261,.5,length(st-.5));
   if(coverage<.04)discard;
   gl_FragColor=vec4(.036,.024,.016,coverage*.217);
   return;
 }
 vec3 n=normalize(norm);
 if(n.y<0.)n=-n;
 float shade=shadow(wp,vec3(0.,1.,0.));
 vec3 base=albedo;
 vec3 c;
 if(kind==4){
   float top=smoothstep(.04,.72,st.y);
   c=base*(.64+.39*top)*(ambient+sunColor*(.47+.21*abs(dot(n,sunDir)))*shade);
 }else if(kind==8||kind==9){
   vec3 view=normalize(cameraPosition-wp);
   vec2 grain=kind==8?wp.xz*2.24+wp.y*vec2(1.53,.653):st*vec2(1.73,.79);
   vec3 noise=tx(10,grain);
   float dark=smoothstep(.02,.746,st.y);
   if(kind==8){
     float mica=tx(3,wp.xz*3.921+wp.y).r;
     float stria=sin(wp.x*41.51+wp.z*85.3+wp.y*74.1+noise.b*2.186);
     base*=.917+.124*smoothstep(.842,.98,stria);
     float quartz=smoothstep(.49,.558,.82*noise.g+.41*mica);
     base*=.629+.466*noise.r+.329*mica;
     base=mix(base,vec3(.711,.691,.636),.158*quartz);
     base*=.598+.427*dark;
     n=normalize(n+(noise-.511)*vec3(.19,.084,.173));
   }else{
     float strip=tx(5,grain*vec2(2.346,1.)).r;
     float fibre=sin(st.x*154.+noise.r*2.275+st.y*4.29);
     base*=.594+.258*noise.g+.379*strip+.104*fibre;
   }
   c=light(base,n,shade);
   float sheen=max(0.,dot(n,normalize(sunDir+view)));
   if(kind==8){
     c+=sunColor*shade*(.097+.228*rain)*pow(sheen,21.);
     c+=.071*skySample(reflect(-view,n))*pow(1.-sat(dot(view,n)),3.);
   }
 }else if(kind>=6){
   float scatter=sat(dot(sunDir,normalize(wp-cameraPosition)));
   float softness=.543+.381*clamp(st.y,0.,1.);
   float wrap=.22+.78*shade;
   float tips=(.369+.209*abs(n.y)+scatter*scatter*.21)*wrap;
   c=base*(ambient*.981+sunColor*tips);
   c*=kind==7?1.013:softness+.327*smoothstep(.329,.893,st.y);
   if(kind==11)c*=.654+.342*tx(18,wp.xz*4.26+wp.y*2.18).g;
   if(kind==10)c*=.855+.07*smoothstep(.3,.441,abs(.5-st.x))+.135*tx(10,wp.xz*.78+wp.y).r;
   c*=1.-.092*rain;
 }else if(kind==5){
   float scatter=sat(dot(sunDir,normalize(wp-cameraPosition)));
   c=base*(ambient*.956+sunColor*shade*(.469+.191*n.y+.142*scatter));
 }else{
   if(kind==1){
     base*=.775+.342*tx(10,wp.xz*1.784).r;
   }else if(kind==2){
     float rib=abs(st.x-.5);
     base*=.71+.28*smoothstep(.04,.319,rib)+.23*(1.-smoothstep(.0,.06,rib));
     base+=vec3(.039,.025,.01)*sin(72.*(st.y-.48*rib));
   }
   c=light(base,n,shade);
   c+=.079*sunColor*shade*pow(max(0.,dot(n,normalize(sunDir+normalize(cameraPosition-wp)))),19.);
 }
 gl_FragColor=vec4(finishColor(c,normalize(wp-cameraPosition),length(wp-cameraPosition)),1.);
}`
function footprint(b,x,z){
  b.quad([-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],0xffffff,0,null,[0,1,0])
}
function stones(){
  const b=new Batch(),r=random(84721),n=7
  const p=[],q=[]
  for(let i=0;i<n;i++){
    const a=TAU*(i+r()*.26)/n,t=.71+r()*.34
    p.push([Math.cos(a)*t,-.08,Math.sin(a)*t])
    q.push([Math.cos(a+.14)*t*.72,.41+r()*.47,Math.sin(a+.14)*t*.694])
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    const gray=tint(0xffffff,.701+r()*.22)
    b.quad(p[i],q[i],q[j],p[j],gray,1)
    b.tri(q[i],[.124,1.,-.176],q[j],tint(0xffffff,.914+r()*.081),1)
  }
  footprint(b,1.331,1.392)
  return b.geometry()
}
function leaf(){
  const b=new Batch()
  const step=[.014,.66,.957,.874,.58,.023]
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const section=k=>{
        const z=k*.394-.971,u=z*z*.45+.046
        return [[z*.081,u,z],[step[k]*s+.121*z,u+.041+step[k]*(.19+.108*s),z-.164*step[k]]]
      }
      const [a,e]=section(i),[B,f]=section(i+1)
      b.quad(a,e,f,B,i===0?0xc0ad8e:0xf9eed5,2,[.5,i*.2,.5+.5*s,(i+1)*.2])
    }
  }
  b.rod([-.039,.306,-.647],[-.273,.378,-1.27],.034,0x897456,3,3,.017)
  footprint(b,1.17,1.25)
  return b.geometry()
}
function twig(){
  const b=new Batch()
  const a=[-.133,.158,-.987],j=[.184,.26,-.357],e=[.104,.198,.84]
  b.rod(a,j,.22,0x9f907c,3,5,.173)
  b.rod(j,e,.184,0xe2dfd4,3,4,.111)
  b.rod(j,[-.653,.257,.231],.129,0xc3b89f,3,3,.057)
  footprint(b,.65,1.281)
  return b.geometry()
}
function blades(){
  const b=new Batch(),r=random(82312)
  for(let i=0;i<23;i++){
    const a=r()*TAU,u=Math.cos(a),v=Math.sin(a)
    const w=.009+r()*.021,h=.52+.527*r(),reach=.054+r()*.414,t=r()*.55
    const x=t*u,z=t*v
    const point=(k,y,f=0)=>[x+u*k*reach-v*w*f,h*y,z+v*k*reach+u*w*f]
    const shade=r()<.128?0xb7a66e:0x9eb359
    const A=point(.29,.612,-.72),B=point(.29,.612,.72)
    b.quad(point(0,-.071,-1),point(0,-.071,1),B,A,0x445125,4,[0,0,1,.62],[u,.39,v],tint(shade,.68))
    b.tri(A,B,point(1,.928+r()*.176),tint(shade,.721+.232*r()),4,[u,.54,v],[0,.62,1,.62,.5,1])
  }
  return b.geometry()
}
const transform=new T.Matrix4(),color=new T.Color()
const stoneColor=[0x747067,0x887665,0x93887c,0xa69b85,0x544e42,0x8c8473,0x524a45,0xc0b29e,0x564f45]
const leafColor=[0x926130,0x855535,0xad6d27,0xc49644,0x745a31,0xb87e22,0x887435,0x5c6828,0x70552b]
export function dirty(mesh){
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges()
    if(mesh.count)attr.addUpdateRange(0,mesh.count*attr.itemSize)
    attr.needsUpdate=true
  }
}
function createMesh(g,geometry,mat,n){
  const mesh=new T.InstancedMesh(geometry,mat,n)
  mesh.count=0
  mesh.setColorAt(0,color)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.userData.detail=true;mesh.renderOrder=5
  g.scene.add(mesh)
  return mesh
}
// The near rosettes retain their real triangles and vertex colours. Only
// compact quantized positions and colours are needed, no per-plant texture.
function herbShapes(data){
  const view=new DataView(data)
  let a=0
  const species=[]
  for(let k=0;k<3;k++){
    const b=new Batch(),n=view.getUint16(a,true)
    a+=2
    for(let i=0;i<n;i++){
      const index=b.count
      for(let j=0;j<3;j++){
        const x=view.getUint8(a)/255-.5,z=view.getUint8(a+1)/255-.5,y=view.getUint8(a+2)/255
        const hue=(view.getUint8(a+3)<<16)|(view.getUint8(a+4)<<8)|view.getUint8(a+5)
        b.vertex([x,y,z],[x*.852,.72,z*.88],hue,5,.5,y)
        a+=6
      }
      b.i.push(index,index+1,index+2)
    }
    footprint(b,.44,.47)
    species.push(b.geometry())
  }
  return species
}
export class Underfoot{
  constructor(city,g){
    this.g=g;this.city=city
    this.radius={value:13}
    const mat=new T.ShaderMaterial({uniforms:{...g.uniforms,scatterRange:this.radius},vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthWrite:true,forceSinglePass:true,side:T.DoubleSide})
    this.meshes=[createMesh(g,stones(),mat,3500),createMesh(g,leaf(),mat,1100),
      createMesh(g,twig(),mat,334),createMesh(g,blades(),mat,2640),
      ...herbShapes(g.herbs).map((geo,i)=>createMesh(g,geo,mat,[151,115,74][i])),
      createMesh(g,tuft(false),mat,548),createMesh(g,tuft(true),mat,548),
      createMesh(g,fern(),mat,158),createMesh(g,umbel(),mat,128),
      createMesh(g,cobble(false),mat,324),createMesh(g,cobble(true),mat,313),
      createMesh(g,driftwood(),mat,69),createMesh(g,bulrush(false),mat,731),createMesh(g,bulrush(true),mat,317),
      createMesh(g,ripple(),mat,185),createMesh(g,blossom(0),mat,387),createMesh(g,blossom(1),mat,387)]
    for(const m of this.meshes.slice(0,3))m.userData.debris=true
    for(const m of this.meshes.slice(11,14))m.userData.debris=true
    for(let i=14;i<16;i++){
      const m=this.meshes[i]
      m.userData.rush=bulrush(i===15,true)
      m.layers.enable(2)
    }
  }
  begin(p){
    this.p=p;this.q=this.g.qualityIndex
    this.radius.value=[7.2,12.7,16.3][this.q]
    for(const mesh of this.meshes)mesh.count=0
  }
  add(id,x,z,rx,ry,rz,a,col,brightness=1,planted=null){
    const mesh=this.meshes[id]
    if(mesh.count>=mesh.instanceMatrix.count)return
    const city=this.city,h=planted??height(city,x,z)
    const u=Math.cos(a),v=Math.sin(a),s=Math.max(rx,rz)
    let ix=0,iz=0
    if(id!==3&&planted===null){
      ix=(height(city,x+s,z)-h)/s
      iz=(height(city,x,z+s)-h)/s
    }
    const lift=id===16?.016:id===3?-.006:id>=11&&id<=13?.00083:id>=4?-.004:.00142
    transform.set(rx*u,0,-rz*v,x,(u*ix+v*iz)*rx,ry,(u*iz-v*ix)*rz,h+lift,
                  rx*v,0,rz*u,z,0,0,0,1)
    color.setRGB((col>>16)/255*brightness,((col>>8)&255)/255*brightness,(col&255)/255*brightness)
    mesh.setMatrixAt(mesh.count,transform)
    mesh.setColorAt(mesh.count++,color)
  }
  shoots(i,j,seed,habitat,index,d2,canopy,damp,vigor){
    const q=this.q,radius=this.radius.value
    if(d2>=radius*radius*.771)return
    const r=random(hash(seed^0x67831f))
    const a=r(),b=r(),code=habitat[index+(a>.5?1:0)+(b>.5?384:0)]
    const soil=code&15,cover=code&192
    const x=i+a,z=j+b
    if(soil===Land.root){
      // A broken carpet rather than a solid ring around every tree.
      for(let jx=0;jx<(q?9:4);jx++){
        const sx=x+.96*(r()-.5),sz=z+.96*(r()-.5)
        if(r()<.181)this.add(2,sx,sz,.017,.021,.154*r()+.029,TAU*r(),0x634932)
        else if(r()<.751){
          const h=.046+.049*r()
          this.add(1,sx,sz,h*.476,h*.173,h,TAU*r(),leafColor[Math.floor(r()*leafColor.length)],.553+.313*r())
        }else this.add(0,sx,sz,.036*r(),.022,.031,TAU*r(),0x615342,.686+.416*r())
      }
      return
    }
    if(!soil||soil>Land.margin)return
    const marsh=cover===Land.marsh,field=cover===Land.tall
    const shaded=soil===Land.wood||canopy>.712
    const wild=marsh||field
    const edge=soil===Land.margin||!!(code&Land.edge)
    const cut=cover===Land.short
    const moisture=clamp(.758*damp+.267*vigor,0,1)
    const form=marsh?.833:field?.781:cut?.093:shaded?.274:edge?.375:.203
    const rich=clamp(.486+1.23*(vigor-.29),.175,1)
    if(r()>rich*form*(.47+moisture)*(q?1:.768))return
    const spread=.65+.853*r()
    const size=.53+.494*moisture+.41*r()
    const angle=r()*TAU
    const drying=.744*moisture+.316*r()
    if(shaded&&!wild&&!cut&&r()<.614){
      const size=.215+.176*r()+moisture*.068
      if(soil!==Land.margin)this.add(9,x,z,size,size*(.71+.371*r()),size,angle,0xeaf0cb,.897+.26*r())
      return
    }
    const flower=!marsh&&r()<(field?.137:edge?.194:.082)
    const h=(marsh?.987:field?.64:cut?.226:edge?.341:.393)*size*(soil===Land.margin?.637:1)
    const w=spread*(wild?.548:cut?.173:.235)
    const col=drying<.431?0xf9cd82:drying<.569?0xecefad:0xc2dfa1
    this.add(flower?10:marsh?8:7,x,z,w,h,w*(.771+r()*.376),angle,
      flower?(r()<.932?0xfffcd3:0xf7baa6):col,.857+.206*r())
  }
  scatter(i,j,seed,habitat,index,d2,canopy,damp,vigor){
    const radius=this.radius.value,q=this.q
    if(d2>radius*radius)return
    this.shoots(i,j,seed,habitat,index,d2,canopy,damp,vigor)
    const r=random(hash(seed^0x52f117))
    const count=Math.floor((q?7:4)+r()*4)
    if(d2<radius*radius*.75){
      const picks=random(hash(seed^0x75b1))
      const a=picks(),b=picks()
      const root=habitat[index+(a>.5?1:0)+(b>.5?384:0)]
      if((root&15)>0&&(root&15)<=Land.margin){
        const rate=.048+.24*canopy+.193*damp+(root&Land.edge?.139:0)
        if(picks()<rate){
          const species=picks()<(canopy>.65?.44:.183)?1:picks()<.344?2:0
          const size=(.757+.617*picks())*((root&15)===Land.margin?.795:1)
          const width=[.252,.17,.22][species]*size
          this.add(4+species,i+a,j+b,width,[.082,.27,.169][species]*size,width*1.056,
            TAU*picks(),0xd1e4bc,.897+picks()*.227)
        }
      }
    }
    if((habitat[index]&15)===Land.gravel&&d2<(q?32:11)){
      const chips=random(hash(seed^824103))
      for(let l=0;l<(q?15:7);l++){
        const a=chips(),b=chips()
        if((habitat[index+(a>.5?1:0)+(b>.5?384:0)]&15)!==Land.gravel)continue
        const R=.016+.044*chips()
        const color=chips()<.247?0x493832:chips()<.69?0x64615c:0x858073
        this.add(0,i+a,j+b,R*(.954+.386*chips()),R*(.394+.562*chips()),R*(.727+.23*chips()),TAU*chips(),color,.736+.466*chips())
      }
    }
    if(q&&d2<63){
      // A broken edge scatters small angular flakes onto the solid road.
      const damaged=((habitat[index]&15)===Land.pothole)||((habitat[index+1]&15)===Land.pothole)||
        ((habitat[index+384]&15)===Land.pothole)||((habitat[index+385]&15)===Land.pothole)
      if(damaged){
        const chips=random(hash(seed^4571))
        for(let l=0;l<37;l++){
          const x=i+chips(),z=j+chips(),profile=streetOffset(this.city,x,z)
          if(profile===0&&chips()<.78||profile<-.026&&chips()<.633)continue
          const R=.009+.031*chips()**2
          const col=chips()<.86?0x494740:0x9a958c
          this.add(0,x,z,R*(1+chips()),R*(.31+.337*chips()),R*(.44+.51*chips()),TAU*chips(),col,.676+chips()*.542)
        }
      }
    }
    for(let jx=0;jx<count;jx++){
      const a=r(),b=r()
      const sample=habitat[index+(a>.5?1:0)+(b>.5?384:0)]
      if(!(sample&15))continue
      const type=sample&15,edge=!!(sample&Land.edge),green=!!(sample&Land.softEdge)
      const x=i+a,z=j+b
      if(type<=3&&d2<(.64*radius+1)**2){
        const growing=type!==Land.margin
        const rate=growing?.821:.321
        if(r()<rate*(.67+damp*.68)){
          const mode=sample&192
          const length=mode===Land.tall?1.46:mode===Land.marsh?1.91:mode===Land.short?.513:growing?.883:.516
          const size=(.093+.259*r())*length*(.422+canopy*.526+damp*.88)
          const width=.141+.163*r()+(mode===Land.tall||mode===Land.marsh?.093:0)
          const sun=.672+.26*r()+.131*damp
          this.add(3,x,z,width,size,width,TAU*r(),r()<.21?0xffdda3:0xf3ffd9,sun)
        }
      }
      const lane=type===Land.road||type===Land.walk
      const trees=type===Land.wood||canopy>.57
      const leafRate=(trees?.17:.016+canopy*.13)*(edge?1.234:lane?.178:.793)*(.63+.65*damp)
      const stones=type===Land.gravel?.915:type===Land.dirt?.408:type===Land.margin?.278:
        type===Land.yard?.123:type===Land.beach?.122:type===Land.pothole?.48:
        lane?(edge?.166:.008):edge?.086:.015
      const mark=r()
      if(mark<stones){
        const roadSize=lane&&!green?.751:1
        const h=clamp(.008+.039*r()**3+(type===Land.gravel||type===Land.beach?.02*r():0),.007,.085)*roadSize
        this.add(0,x,z,h*(.752+.476*r()),h*(.276+.739*r()),h*(.74+.486*r()),TAU*r(),
          stoneColor[Math.floor(r()*stoneColor.length)],.821+r()*.245)
      }else if(mark<stones+leafRate){
        const t=.027+.06*r()
        if(r()<.143)this.add(2,x,z,t*.34,t*.31,t*2.116,TAU*r(),0x634632,.74+.34*r())
        else this.add(1,x,z,t*(.344+.33*r()),t*.219,t,TAU*r(),leafColor[Math.floor(r()*leafColor.length)],.696+.356*r())
      }
    }
  }
  end(){for(const mesh of this.meshes)dirty(mesh)}
}
