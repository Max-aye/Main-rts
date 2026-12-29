import {signalGLSL} from './signals.js'
import {openwork,latticeTest} from './rail-finish.js'
import {splitPlaza} from './theatre-paving.js'
import {air} from './valley.js'
import {distantWater} from './distant-water.js'
import {ridgeLight} from './ridge-light.js'
import {quickWater,quickBank} from './quick-water.js'
import {quayCut} from './shore-material.js'
import {paintDistance} from './paint.js'
// Alternate materials for interactive movement on software WebGL. All positions,
// UVs, decals and the camera are shared with the full-resolution pass.
import * as T from 'three'
import {worldVert} from './shaders.js'
const base=`
precision highp sampler2DArray;
precision highp sampler2DShadow;
varying vec3 wp;
varying vec3 norm;
varying vec2 st;
varying vec3 albedo;
flat in int kind;
uniform sampler2DArray tiles;
uniform sampler2D sky;
uniform vec3 sunDir, sunColor, ambient, horizon;
uniform float day,night,rain,skyOffset,fogDensity;
uniform mat4 lightVP;
uniform sampler2DShadow shade;
uniform float shadowStep;
float visibility(vec3 n){
  vec3 p=(lightVP*vec4(wp+n*.048,1.)).xyz*.5+.5;
  if(max(abs(p.x-.5),abs(p.y-.5))>.498)return 1.;
  return texture(shade,p-vec3(0.,0.,shadowStep*.73));
}
vec3 skyColor(vec3 d){
  return mix(horizon,texture(sky,vec2(atan(d.x,-d.z)*.15915494+skyOffset,asin(clamp(d.y,0.,1.))*.63661977)).rgb*(1.-night*.68),smoothstep(.0,.13,d.y));
}
${air}
vec3 haze(vec3 c){
  float d=distance(wp,cameraPosition);
  return valleyMix(c,(wp-cameraPosition)/max(.001,d),d);
}
`
const build=base+signalGLSL+`
uniform sampler2D writing;
uniform sampler2DArray rooms;
${openwork}
void main(){
 ${latticeTest}
  vec3 n=normalize(norm);
  vec3 col=albedo;
  float l=max(dot(n,sunDir),0.);
  if(kind==73&&length(st-.5)>.48||kind==76&&st.y>.398)discard;
  if(kind>=39&&kind<=42||kind==104){
    vec4 leaf=texture(tiles,vec3(st,float(kind==104?(textureSize(tiles,0).z>40?80:30):kind-15)));
    if(leaf.a<.32)discard;
    col*=leaf.rgb/max(.32,leaf.a);
  }
  if(kind==107){
    float etching=texture(tiles,vec3(st,float(textureSize(tiles,0).z>40?81:31))).r;
    col=mix(vec3(.051,.055,.061),col,smoothstep(.086,.861,etching));
  }
  if(kind==79){
    float seam=min(abs(st.x-.5),min(.5-abs(st.x-.5),.5-abs(st.y-.5)));
    col*=.691+.598*texture(tiles,vec3(st,3.)).r-.33*step(seam,.013);
  }
  if(kind==74&&abs(st.x)<1.827&&abs(fract(st.y)-.5)<.242)col=vec3(.8);
  if(kind==9||kind==31){
    vec4 ink=texture(writing,st);
    if(ink.a<.32)discard;
    col=ink.rgb;
  }else if(kind==1||kind==16||kind==2||kind==24||kind==3||kind==4||kind==22||kind==34||kind==51||kind==52||kind==55||kind>=56&&kind<=64||kind>=83&&kind<=90||kind==93||kind==110){
    vec2 uv=abs(n.y)>.65?wp.xz:vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
    vec3 surface=texture(tiles,vec3(uv*.238,kind==22?7.:3.)).rgb;
    col*=mix(vec3(1.),surface*vec3(2.42,2.63,2.87),.64);
    if(kind==2||kind==24||kind==85||kind==84||kind==90){
      vec3 brick=texture(tiles,vec3(uv*.72,(kind==2||kind==85)?16.:1.)).rgb;
      col*=mix(vec3(1.),brick*vec3(1.7,2.04,2.46),.72);
    }
    if(kind>=56&&kind<=64&&kind!=61){
      float t=kind<=58?uv.y*5.31:st.x*7.52;
      col*=1.-.211*step(.914,fract(t))*(1.-smoothstep(.3,1.,fwidth(t)));
    }
    if(kind==16||kind==4||kind==51||kind==52)col*=1.-.165*step(.481,max(abs(fract(st.x)-.5),abs(fract(st.y)-.5)));
  }
  vec3 value=col*(ambient+sunColor*l*visibility(n))*.942;
  if(kind==7||kind==30||kind==8||kind==6||kind==11||kind==53||kind==54||kind==88||kind==109){
    float salt=fract(col.r*6.37+col.g*12.51+col.b*4.77);
    vec3 pane=vec3(.18,.22,.248)*(.32+.68*day)+salt*.105;
    pane+=vec3(.06,.099,.14)*smoothstep(0.,15.,wp.y-cameraPosition.y);
    pane+=night*step(.59,fract(salt*13.93))*vec3(.65,.38,.16);
    float u=kind==54?fract(st.x):kind==53?abs(st.x):st.x;
    float ed=min(.5-abs(st.y-.5),min(.5-abs(u-.5),abs(u-.5)*1.6));
    vec3 r=normalize(wp-cameraPosition);
    float side=dot(r,vec3(n.z,0.,-n.x));
    if(kind==8){
      float i=floor(albedo.r*255.+.5)-1.;
      i=i>=0.&&i<9.?i:mod(i,4.);
      float offset=i==0.?.72:i==1.?.53:i==2.?.47:i==3.?.77:.50;
      vec2 uv=vec2(offset+(st.x-.5)*.064*albedo.b+side*.162+(albedo.g-.5)*.081,.5+(st.y-.5)*.141+r.y*.32);
      pane=texture(rooms,vec3(uv,i)).rgb*(.45+.36*night);
    }
    vec3 reflection=skyColor(reflect(r,n));
    float spec=1.-abs(dot(n,r));
    pane=mix(pane,reflection,.115+.25*spec*spec);
    value=kind==7||kind==30||kind==53||kind==54?mix(vec3(.823,.79,.78)*day,pane,step(.033,ed)):pane;
  }else if(kind==23){
    vec2 k=abs(fract(st)-.5);
    if(k.x<.265&&k.y<.3)value=vec3(.23,.257,.293)*day;
  }else if(kind==15)value+=col*.58;
  else if(kind>=117&&kind<=124)value=junctionLight(kind,value);
  gl_FragColor=vec4(haze(value),1.);
}`
const ground=base+quickWater+paintDistance+`
varying vec2 bankClimate;
uniform sampler2D layoutTex;
uniform sampler2D aoTex;
uniform float wetTile;
void main(){
  vec3 surface=texture(layoutTex,st).rgb;
  vec4 groundSky=texture(aoTex,st);
  if(wetTile>.5){
  ${quayCut.replaceAll('mask.','surface.')}
  if(surface.b>.84&&surface.g<.12&&surface.r<.1){
    gl_FragColor=vec4(waterColor(groundSky.a*7.65)*(.7+.3*visibility(norm)),1.);
    return;
  }
  }
  if(surface.r>.91)surface.b=markings(surface,length(wp-cameraPosition)).r;
  vec3 grass=mix(vec3(.283,.399,.18),vec3(.44,.385,.32),step(.18,surface.b));
  vec3 pavement=mix(vec3(.544,.521,.491),vec3(.653,.55,.44),surface.b);
  vec3 road=mix(vec3(.288,.299,.319),vec3(.81),surface.b);
  vec3 p=mix(mix(grass,pavement,surface.g),road,surface.r);
  // One close surface sample plus a coarse stain breaks repeating colours.
  float idx=surface.r>.5?7.:surface.g>.5?(surface.b>.48?15.:surface.b>.142?18.:8.):surface.b>.319?9.:6.;
  vec2 uv=vec2(dot(wp.xz,vec2(.744,-.668)),dot(wp.xz,vec2(.668,.744)));
  vec3 tex=texture(tiles,vec3(uv*(idx==7.?.155:idx==6.?.29:idx==9.?.327:.395),idx)).rgb;
  vec3 grain=texture(tiles,vec3(wp.xz*.099,3.)).rgb*vec3(2.42,2.63,2.87);
  vec3 base=idx==7.?tex*vec3(.91,.922,.985):idx==6.?tex*vec3(.741,.948,.744):idx==9.?tex*vec3(1.,.98,.923):idx==18.?tex*.76:tex*vec3(1.098,1.172,1.231);
  p=mix(p,base,(1.-smoothstep(.0,.8,surface.b)*surface.r)*.81)*mix(vec3(1.),grain,.33);
  if(idx==18.&&surface.b<.358&&surface.g>.942){
    float age=clamp((surface.b-.174)*6.522,0.,1.);
    float layer=textureSize(tiles,0).z>40?84.:34.;
    vec2 weave=vec2(dot(wp.xz,vec2(.78,.626)),dot(wp.xz,vec2(-.626,.78)));
    vec4 aged=texture(tiles,vec3(weave*.321+.05,layer));
    float crack=smoothstep(.22,.733,aged.r)*(.054+.312*age);
    p=p*(1.-crack)+.124*(aged.g-.531)+.076*(aged.b-.476)-.011;
  }
  if(surface.g>.933&&surface.b>.424&&surface.b<.454&&abs(wp.x-274.)<146.&&abs(wp.z-1656.)<146.){
    ${splitPlaza}
    p=mix(vec3(.515,.498,.476),vec3(.546,.347,.279),red)*(.726+.261*grain.r);
  }
  if(surface.g>.933&&surface.b>.457&&surface.b<.486&&abs(wp.x+1270.)<92.&&abs(wp.z+195.)<94.){
    p=texture(tiles,vec3(wp.xz*.389,15.)).rgb*vec3(1.126,.83,.797);
  }
  if(surface.g>.933&&surface.b>.65&&surface.b<.84){
    float idx0=surface.b/surface.g;
    bool radial=idx0>.74&&idx0<.839&&abs(wp.x+735.5)<16.&&abs(wp.z-710.)<16.;
    if(radial||idx0>.661&&idx0<.697){
      vec2 turn=radial?vec2(-.924,-.383):vec2(.744,-.668);
      vec2 stoneUV=transpose(mat2(turn,vec2(-turn.y,turn.x)))*wp.xz*(radial?.436:.415);
      float layer=textureSize(tiles,0).z>40?82.:32.;
      p=vec3(1.,.945,.907)*texture(tiles,vec3(stoneUV,layer+(radial?0.:1.))).r;
    }
  }
  if(surface.b>.636&&surface.b<.804&&surface.r+surface.g<.21){
    float tide=bankClimate.y*(1.-bankClimate.x*.716);
    p=texture(tiles,vec3(wp.xz*.36,19.)).rgb*vec3(1.094,1.208,1.334)*(.864+.127*grain.r)*(1.-.267*tide);
  }
  if(wetTile>.5){
  ${quickBank}
  }
  vec3 data=groundSky.rgb;
  vec3 color=p*(ambient+sunColor*sunDir.y*visibility(norm))*data.r;
  color+=(.12+p)*vec3(1.,.73,.46)*night*(2.*data.r-data.g-data.b);
  if(rain>.0){
    vec3 r=normalize(wp-cameraPosition);
    float shiny=clamp(surface.r+surface.g,0.,1.);
    float f=pow(clamp(1.+r.y,0.,1.),3.);
    vec3 sky=skyColor(reflect(r,vec3(0.,1.,0.)));
    color=mix(color*(.857-.13*shiny),sky,(.053+.329*f)*shiny*smoothstep(.566,1.34,grain.r));
  }
  gl_FragColor=vec4(haze(color),1.);
}`
const far=base+'uniform sampler2D land;'+ridgeLight+`
void main(){
  vec3 ray=wp-cameraPosition;
  if(dot(ray.xz,ray.xz)<nearRadius*nearRadius)discard;
  float d=length(ray);
  gl_FragColor=vec4(ridgeLight(ray/d,d),1.);
}`
const river=base+`uniform float nearRadius,waterClass;`+distantWater+`
void main(){
  vec3 ray=wp-cameraPosition;
  float d=length(ray);
  if(kind==23&&d<nearRadius*.86)discard;
  vec3 colour=distantWater(ray/d,d);
  gl_FragColor=vec4(mix(horizon,colour,exp(-d*fogDensity*.061)),1.);
}`
const tree=base+`
uniform float microDetail;
void main(){
 bool bark=kind==5||kind==65||kind==66;
 vec3 n=normalize(norm);
 vec3 c;
 if(bark){
   int id=kind==5||microDetail<.5?5:kind==65?59:60;
   vec3 base=albedo*texture(tiles,vec3(st,float(id))).rgb*(id==5?1.58:2.05);
   c=base*(ambient*.94+sunColor*(.083+max(0.,dot(n,sunDir))*visibility(n)));
 }else{
   int id=kind>=67?kind-(microDetail<.5?55:4):kind>=40?kind-15:kind;
   vec4 leaf=texture(tiles,vec3(st,float(id)));
   if(leaf.a<.374)discard;
   float shade=.149+.851*visibility(n);
   c=(leaf.rgb/leaf.a)*albedo*(ambient+sunColor*(.628+.185*abs(dot(n,sunDir)))*shade);
 }
 gl_FragColor=vec4(haze(c),1.);
}`
const clumps=base+`
void main(){
  vec4 leaf=texture(tiles,vec3(st,28.));
  if(leaf.a<.361)discard;
  float t=fract(st.y*4.);
  vec3 c=mix(vec3(.303,.35,.142),albedo*leaf.rgb*(1.337/leaf.a),.416+.499*t);
  c*=ambient+sunColor*.634*visibility(vec3(0.,1.,0.));
  gl_FragColor=vec4(c,1.);
}`
function create(uniforms,fragmentShader){
 const out=new T.ShaderMaterial({uniforms,vertexShader:worldVert,fragmentShader,side:T.DoubleSide})
 return out
}
function simplify(geo,limit,where,dir,previous){
  const pos=geo.attributes.position.data.array
  const indices=geo.index.array
  const slim=previous||new T.BufferGeometry()
  if(!previous){
    for(const [name,attr] of Object.entries(geo.attributes))slim.setAttribute(name,attr)
    slim.setIndex(new T.BufferAttribute(geo.index.array.slice(),1).setUsage(T.DynamicDrawUsage))
    slim.boundingSphere=geo.boundingSphere
    geo.addEventListener('dispose',()=>slim.dispose())
  }
  let count=0
  const ids=slim.index.array
  const u=where.x,v=where.y,w=where.z
  const dx=dir.x,dy=dir.y,dz=dir.z
  for(let i=0;i<indices.length;i+=3){
    const j=indices[i]*8,k=indices[i+1]*8,h=indices[i+2]*8
    const a=pos[k]-pos[j],b=pos[k+1]-pos[j+1],c=pos[k+2]-pos[j+2]
    const x=pos[h]-pos[j],y=pos[h+1]-pos[j+1],z=pos[h+2]-pos[j+2]
    const area=(b*z-c*y)**2+(c*x-a*z)**2+(a*y-b*x)**2
    if(area<=limit)continue
    const t=pos[j]+(a+x)*.333-u,s=pos[j+1]+(b+y)*.333-v,r=pos[j+2]+(c+z)*.333-w
    const size=a*a+b*b+c*c+x*x+y*y+z*z
    const range=t*t+s*s+r*r
    if(area<.000000006*range*range)continue
    if(dx*t+dy*s+dz*r<.36*Math.sqrt(range)-.51*Math.sqrt(size)-13)continue
    if(pos[j+3]*t+pos[j+4]*s+pos[j+5]*r>11&&Math.abs(pos[j+4])<.8)continue
    ids[count++]=indices[i];ids[count++]=indices[i+1];ids[count++]=indices[i+2]
  }
  slim.setDrawRange(0,count)
  slim.index.clearUpdateRanges();slim.index.addUpdateRange(0,count);slim.index.needsUpdate=true
  return {geo:slim,pos:where.clone(),dir:dir.clone()}
}
export class QuickPath {
  constructor(g){
    this.g=g
    this.build=create(g.uniforms,build);this.foliage=create(g.uniforms,tree)
    this.canopy=new Canopy(g)
    this.nearby=new Nearby(g,this.foliage)
    this.clumps=create(g.uniforms,clumps)
    this.clumps.defines={SHORT_GRASS:1}
    this.far=create(g.uniforms,far);this.river=create(g.uniforms,river)
  }
  // Only a narrow cone of the grass within walking distance is visible at
  // this resolution. Filter the original stable instances before the vertex
  // stage, preserving their species, colour and exact world coordinates.
  localGrass(source,p,dir){
    let target=this.blades
    if(!target){
      target=this.blades=new T.InstancedMesh(source.geometry,this.clumps,720)
      target.instanceMatrix.setUsage(T.DynamicDrawUsage)
      target.setColorAt(0,new T.Color())
      target.instanceColor.setUsage(T.DynamicDrawUsage)
      target.frustumCulled=false;target.visible=false;target.renderOrder=3
      this.g.scene.add(target)
    }
    const a=source.instanceMatrix.array
    let j=0
    for(let i=0;i<source.count&&j<720;i+=2){
      const offset=16*i+12
      const x=a[offset]-p.x,z=a[offset+2]-p.z
      const d=x*x+z*z
      if(d<.318||d>77.44)continue
      const y=a[offset+1]-p.y
      if(x*dir.x+y*dir.y+z*dir.z<.392*Math.sqrt(d+y*y)-.623)continue
      target.instanceMatrix.copyAt(j,source.instanceMatrix,i)
      target.instanceColor.copyAt(j,source.instanceColor,i)
      j++
    }
    target.count=j
    if(j){
      target.visible=true
      target.instanceMatrix.needsUpdate=target.instanceColor.needsUpdate=true
    }
  }
  draw(t,alt){
    const g=this.g,r=g.renderer
    const direction=g.camera.getWorldDirection(this.dir||(this.dir=new T.Vector3()))
    const where=g.camera.position
    this.nearby.begin()
    this.canopy.update(g.trees.points,where,direction,this.nearby)
    this.nearby.show()
    const materials=[],geometries=[],hidden=[]
    let field=null,rushes=0
    const refl=g.reflection
    const weight=refl.water&&refl.mode===g.mode?Math.max(0,1-where.distanceToSquared(refl.position)/90):0
    g.uniforms.quickReflect.value=weight
    g.uniforms.time.value=t
    g.uniforms.fogDensity.value=(g.qualityIndex===0?.00278:.00173)/Math.min(3.8,1+alt*.009)
    g.uniforms.nearRadius.value=235
    if(alt>=47)g.skyline?.focus(g.camera)
    if(alt>28)g.forest?.focus(g.camera,alt,true)
    else if(g.forest)g.forest.mesh.visible=false
    for(const obj of g.scene.children){
      if(!obj.visible)continue
      const m=obj.material,data=obj.userData
      if(!m)continue
      if(data.grass)this.localGrass(obj,where,direction)
      if(data.field){
        field=obj.geometry; rushes=field.instanceCount
        field.instanceCount=Math.min(168,rushes)
      }
      if(data.rush&&obj.count){
        geometries.push([obj,obj.geometry])
        obj.geometry=data.rush
      }
      if(data.lakeDistance>1350+14*alt||data.horizon&&alt<47||data.tree||data.grass||data.close||data.detail&&!data.rush&&(!data.debris||obj.count>246)||m===g.far&&alt<25&&!refl.water||data.amur&&Math.abs(where.z+.803*where.x-3235)>1470&&alt<55&&Math.abs(where.z-8400)>1720){
        hidden.push(obj);obj.visible=false;continue
      }
      let short
      if(m===g.solid){
        if(!obj.isInstancedMesh&&data.zone!=null){
          const {x,z}=obj.geometry.boundingSphere.center
          const d=Math.hypot(x-g.camera.position.x,z-g.camera.position.z)
          if(d>(alt>65?660:330)){hidden.push(obj);obj.visible=false;continue}
          if(data.zone<2){
            const cached=data.slim
            if(!cached||cached.dir.dot(direction)<.946||cached.pos.distanceToSquared(where)>11**2){
              data.slim=simplify(obj.geometry,data.zone===0?.031:1.58,where,direction,cached?.geo)
            }
            geometries.push([obj,obj.geometry]);obj.geometry=data.slim.geo
          }
        }
        short=this.build
      }else if(m===g.water)short=this.river
      else if(m===g.far){
        if(data.outer){geometries.push([obj,obj.geometry]);obj.geometry=data.outer}
        short=this.far
      }
      else if(m.uniforms?.layoutTex){
        if(!data.flat){
          data.flat=create(m.uniforms,ground)
          data.flat.defines={...m.defines}
          m.addEventListener('dispose',()=>data.flat.dispose())
        }
        short=data.flat
      }
      if(short){materials.push([obj,m]);obj.material=short}
    }
    try{r.render(g.scene,g.camera)}
    finally{
      if(field)field.instanceCount=rushes
      if(this.blades)this.blades.visible=false
      this.canopy.mesh.visible=false;this.nearby.hide()
      for(const [obj,m] of materials)obj.material=m
      for(const [obj,geo] of geometries)obj.geometry=geo
      for(const obj of hidden)obj.visible=true
    }
  }
}

// Do not put an eye-level tree on a rotating plane, even while moving on a
// CPU. Reuse its original trunk, crown geometry and exact instance transform.
// A maximum of eight trees per species can enter this very small inner ring.
class Nearby{
  constructor(g,mat){
    this.g=g
    this.mat=mat
    this.meshes=[]
  }
  begin(){
    for(const mesh of this.meshes)if(mesh)mesh.count=0
  }
  collect(t){
    const j=t.model
    const src=this.g.trees.groups[j]
    if(!src||j>=10)return false
    let mesh=this.meshes[j]
    if(!mesh){
      mesh=this.meshes[j]=new T.InstancedMesh(src.geometry,this.mat,8)
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.setColorAt(0,new T.Color())
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=1
      this.g.scene.add(mesh)
    }
    const i=mesh.count
    if(i===mesh.instanceMatrix.count)return false
    mesh.instanceMatrix.copyAt(i,src.instanceMatrix,t.instance)
    mesh.instanceColor.copyAt(i,src.instanceColor,t.instance)
    mesh.count++
    return true
  }
  show(){
    for(const mesh of this.meshes)if(mesh&&mesh.count){
      mesh.visible=true;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    }
  }
  hide(){
    for(const mesh of this.meshes)if(mesh)mesh.visible=false
  }
}
class Canopy{
  constructor(g){
    const model=new T.PlaneGeometry(1,1)
    const shape=this.shape=new T.InstancedBufferGeometry()
    shape.index=model.index
    shape.attributes.position=model.attributes.position
    shape.attributes.uv=model.attributes.uv
    const attr=(name,k)=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(1500*k),k)
      shape.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
      return a
    }
    this.info=attr('sizeInfo',4)
    this.xyz=attr('place',3)
    const m=new T.ShaderMaterial({uniforms:g.uniforms,side:T.DoubleSide,
      vertexShader:`
      attribute vec4 sizeInfo;
      attribute vec3 place;
      varying vec3 leafUV;
      varying vec3 col;
      varying float mist;
      uniform vec3 ambient,sunColor;
      uniform float fogDensity;
      void main(){
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 axis=cameraPosition-place;
        float range=length(axis.xz);
        float tilt=clamp(axis.y/max(.01,length(axis)),0.,1.);
        vec3 view=vec3(axis.x,0.,axis.z)/max(.001,range);
        float base=sizeInfo.z>23.5?.24:.55;
        float t=position.y+.47-base;
        vec3 pt=place+position.x*right*sizeInfo.x+
            (vec3(0.,base+t*sqrt(1.-tilt*tilt),0.)-tilt*t*view)*sizeInfo.y;
        leafUV=vec3(uv,sizeInfo.z);
        if(sizeInfo.z>=23.&&sizeInfo.z<23.5)leafUV=vec3(uv.x*.5+step(23.1,sizeInfo.z)*.5,uv.y,23.);
        col=(ambient*.82+sunColor*.536)*sizeInfo.w;
        mist=exp(-length(pt-cameraPosition)*fogDensity);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(pt-cameraPosition),1.);
      }`,
      fragmentShader:`
      precision highp sampler2DArray;
      varying vec3 leafUV,col;
      varying float mist;
      uniform sampler2DArray tiles;
      uniform vec3 horizon;
      void main(){
        vec4 c=texture(tiles,leafUV);
        if(c.a<.32)discard;
        gl_FragColor=vec4(mix(horizon,c.rgb/max(.32,c.a)*col,mist),1.);
      }`})
    this.mesh=new T.Mesh(shape,m)
    this.mesh.visible=false;this.mesh.frustumCulled=false;this.mesh.renderOrder=2
    g.scene.add(this.mesh)
  }
  update(list,where,dir,nearby){
    let n=0
    for(const t of list){
      const x=t.x-where.x,z=t.z-where.z,y=t.y+5-where.y
      const d=x*x+z*z+y*y
      if(x*dir.x+z*dir.z+y*dir.y<.45*Math.sqrt(d)-10||d>238**2)continue
      if(x*x+z*z<9.3**2&&nearby.collect(t))continue
      const size=t.scale*13.2
      this.xyz.setXYZ(n,t.x,t.y,t.z)
      this.info.setXYZW(n,size*t.wide*(t.k===4?.55:t.k===3?.5:1),size*(t.k===4?.64:1),20+t.k+(t.pine?.25:0),t.tone)
      if(++n===1500)break
    }
    this.mesh.visible=n>0;this.shape.instanceCount=n
    for(const attr of [this.info,this.xyz])if(n){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,n*attr.itemSize)
      attr.needsUpdate=true
    }
  }
}
