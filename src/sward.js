import * as T from 'three'
import {Land} from './surface.js'
import {height} from './underfoot.js'
import {hash,random} from './geo.js'
import {common} from './shaders.js'

// Low ribbon clumps bridge close, fully modelled blades and the distant
// optical ground cover. Their width increases gradually towards the horizon.
// Each stand has a fixed world azimuth, folded silhouette and height profile.
const vertex=`
attribute vec4 point,stem;
uniform float time;
uniform float range,lift;
varying vec3 wp,norm,albedo;
varying vec2 st;
flat out int kind;
void main(){
  vec3 from=point.xyz;
  vec3 delta=cameraPosition-from;
  float r=max(.001,length(delta.xz));
  float tilt=clamp(delta.y/max(.01,length(delta)),0.,1.);
  float phase=stem.w*39.62;
  vec2 face=vec2(cos(phase),sin(phase));
  vec2 side=vec2(-face.y,face.x);
  float nearEdge=1.087+stem.w*1.129;
  float approach=.54*smoothstep(nearEdge,nearEdge+2.173,r)+.46*smoothstep(2.861,8.231,r);
  approach=mix(approach,1.,smoothstep(1.7,6.,lift));
  float distanceFade=1.-smoothstep(range*(.455+.194*stem.w),range-6.1,r);
  float fade=approach*distanceFade*(1.-smoothstep(4.,21.,lift));
  float arc=1.03-1.566*position.x*position.x;
  float ripples=sin(23.41*position.x+phase*1.89);
  float blade=arc*(.996+.332*ripples);
  float bend=.157+(.134+.159*tilt)*ripples;
  float y=(uv.y-.18)*point.w*fade*blade;
  float wind=.083*sin(time*1.73+dot(from.xz,vec2(.73,.38)))+.036*sin(time*2.7+from.z*.661);
  wp=from;
  float width=stem.x*min(1.,fade*1.417);
  wp.xz+=side*(position.x*width+wind*y*uv.y)+face*(width*.108*ripples+bend*y);
  wp.y+=y*sqrt(1.-bend*bend);
  st=vec2((.024+.952*uv.x+mod(stem.y,2.))*.5,(.025+.95*uv.y+3.-floor(stem.y*.5))*.25);
  albedo=vec3(stem.z,uv.y,fade);
  norm=vec3(face.x,.61,face.y);
  kind=0;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`
const fragment=common+`
void main(){
  vec4 blade=texture(tiles,vec3(st,74.));
  float edge=smoothstep(.018,.158,.5-abs(fract(st.x*2.)-.5));
  float thin=blade.a*(.362+.638*edge)*min(1.,albedo.z*2.082);
  if(thin<.402)discard;
  vec3 ray=wp-cameraPosition;
  float d=length(ray);
  ray/=max(.001,d);
  float soft=shadow(wp,vec3(0.,1.,0.));
  float t=albedo.y;
  vec3 stems=blade.rgb/max(.219,blade.a);
  vec3 ground=vec3(.277,.327,.122);
  vec3 rgb=mix(ground,stems,clamp(.298+.732*t,.11,1.));
  rgb=mix(ground,rgb,albedo.z*.576+.281);
  float variation=.074*sin(wp.x*.467+1.6*sin(.714*wp.z))+.063*cos(.272*wp.z-.62*wp.x);
  rgb*=albedo.x*(.818+variation-.084*rain)*(.752+.361*smoothstep(.129,.719,t));
  rgb*=vec3(.967,1.012,.975);
  float shine=sat(dot(sunDir,ray));
  vec3 c=rgb*(ambient*.899+sunColor*(.521+.192*t+.254*shine*shine)*soft);
  float match=(1.-albedo.z*.924)+.339*(1.-smoothstep(.428,.766,thin));
  c=mix(c,ground*(ambient+sunColor*(.738*soft)),sat(match));
  gl_FragColor=vec4(finishColor(c,ray,d),1.);
}`
// Counting sort keeps the patch list ordered from closest to farthest.
// The terrain sampling pass for low grass shares this array.
let offsets=null
export function ringOffsets(){
  if(offsets)return offsets
  const ends=new Uint32Array(104*104)
  for(let j=-103;j<=103;j++)for(let i=-103;i<=103;i++){
    const d=i*i+j*j
    if(d<ends.length)ends[d]+=3
  }
  for(let k=1;k<ends.length;k++)ends[k]+=ends[k-1]
  offsets=new Int16Array(ends.at(-1))
  for(let j=103;j>=-103;j--)for(let i=103;i>=-103;i--){
    const d=i*i+j*j
    if(d>=ends.length)continue
    const a=ends[d]-3
    offsets[a]=d;offsets[a+1]=i;offsets[a+2]=j
    ends[d]=a
  }
  return offsets
}
const capacity=5400
export class Sward{
  constructor(city,g){
    this.g=g;this.city=city
    const base=new T.PlaneGeometry(1,1,6,1)
    const geo=new T.InstancedBufferGeometry()
    geo.index=base.index
    geo.setAttribute('position',base.getAttribute('position'))
    geo.setAttribute('uv',base.getAttribute('uv'))
    for(const name of ['point','stem']){
      const attr=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4)
      this[name]=attr;attr.setUsage(T.DynamicDrawUsage)
      geo.setAttribute(name,attr)
    }
    geo.instanceCount=0
    this.range={value:74};this.lift={value:0}
    this.mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...g.uniforms,range:this.range,lift:this.lift},
      vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.mesh.visible=false
    this.mesh.userData.field=true
    g.scene.add(this.mesh)
  }
  clear(){
    this.mesh.geometry.instanceCount=0;this.mesh.visible=false
    this.last=null;this.lookup?.clear()
  }
  update(cells,p,force){
    const q=this.g.qualityIndex
    this.lift.value=p.alt
    if(!q||this.g.small||p.alt>23){this.clear();return}
    if(!force&&this.last&&(p.x-this.last.x)**2+(p.z-this.last.z)**2<4.2**2)return
    this.last={x:p.x,z:p.z}
    const R=this.range.value=q===2?104:76
    const originX=Math.floor(p.x),originZ=Math.floor(p.z)
    let count=0
    const lookup=this.lookup??=new Map()
    lookup.clear()
    for(const [key,c] of cells.entries())if(c.habitat&&c.habitat.rushes!==false){
      const [x,z]=key.split(':').map(Number)
      lookup.set(x*4096+z,c.habitat)
    }
    if(lookup.size){
      const rings=ringOffsets()
      for(let t=0;t<rings.length&&count<capacity;t+=3){
        const d2=rings[t]
        if(d2>=R*R)break
        const i=originX+rings[t+1],j=originZ+rings[t+2]
        const a=Math.round(i/192),b=Math.round(j/192)
        const habitat=lookup.get(a*4096+b)
        if(!habitat)continue
        const k=2*(i-a*192+96)+2*(j-b*192+96)*384
        if(!(habitat[k]&128))continue
        const r=random(hash(i*100057+j+0xc154a))
        const type=r()
        const max=type<.163?R:type<.334?42:type<.886?19:0
        if(d2>max*max)continue
        const dx=r(),dz=r(),root=habitat[k+(dx>.5?1:0)+(dz>.5?384:0)]
        const mode=root&192
        if(mode!==Land.tall&&mode!==Land.marsh)continue
        const X=i+dx,Z=j+dz
        const vigour=this.city.vegetation(X,Z)
        if(vigour<.071)continue
        const wet=mode===Land.marsh
        const patch=hash(Math.floor(X*.152)*29837+Math.floor(Z*.152))*(1/4294967296)
        const h=(wet?1.146:.827)*(.697+.464*r())*(.477+.394*vigour+.428*patch)
        const spread=(type<.163?2.614:type<.334?1.993:1.432)*(.719+.563*r())
        const wide=(r()<.5?1:-1)*spread
        this.point.setXYZW(count,X,height(this.city,X,Z)-.014,Z,h)
        this.stem.setXYZW(count,wide,Math.floor(r()*4)+(wet?4:0),.84+.24*r()+.074*patch,r())
        count++
      }
    }
    this.mesh.geometry.instanceCount=count
    this.mesh.visible=count>0
    if(count)for(const attr of [this.point,this.stem]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*4);attr.needsUpdate=true
    }
  }
}
