import * as T from 'three'
import {clamp} from './geo.js'
import {depthFrag} from './shaders.js'
import {distantFoliage} from './foliage.js'

// 24 exact integer bits in the last channel. Centres keep their original
// world precision, including near the edge of the survey.
export function crownStyle(tree){
  const k=tree.pine?5:tree.k,shrub=k===4
  const w=clamp(Math.round(tree.scale*tree.wide*(shrub?.55:1)*72),1,255)
  const h=clamp(Math.round(tree.scale*(shrub?.62:1)*96),1,255)
  const tone=clamp(Math.round((tree.tone-.751)*28),0,15)
  return w+(h<<8)+(k<<16)+(tone<<19)+(Math.cos(tree.a)<0?8388608:0)
}
const vertex=`
uniform sampler2D crownPixels;
varying vec3 wp;
varying vec3 norm;
varying vec2 st;
varying vec3 albedo;
flat out int kind;
void main(){
  int i=gl_VertexID/6;
  int corner=gl_VertexID-i*6;
  vec4 item=texelFetch(crownPixels,ivec2(i&255,i>>8),0);
  int style=int(item.w),k=(style>>16)&7;
  bool high=k==5;
  kind=35+(high?3:k);
  vec3 axis=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):cameraPosition-item.xyz;
  float range=length(axis.xz);
  vec2 face=range>.001?axis.xz/range:vec2(0.,1.);
  float slope=clamp(axis.y/max(.001,length(axis)),0.,1.);
  vec2 side=vec2(-face.y,face.x)*(style>=8388608?-1.:1.);
  norm=vec3(side.x,.01,side.y);
  float centre=k==4?3.53:7.818;
  float vx=corner>=1&&corner<=3?.498:-.498;
  float h=corner>=2&&corner<=4?.998:.004;
  float u=kind==38?vx*.5:vx;
  float y=h*13.2-.42;
  float across=u*13.2*float(style&255)/72.;
  float lift=float((style>>8)&255)/96.;
  wp=item.xyz;
  wp.xz+=across*side-lift*(y-centre)*slope*face;
  wp.y+=lift*(centre+(y-centre)*sqrt(1.-slope*slope));
  st=vec2(u+(kind==38?(high?.75:.25):.5),h);
  albedo=(.751+float((style>>19)&15)/28.)*vec3(.964,.885,.857);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`

// WebGL2 vertex pulling for the software renderer. This keeps lighting,
// the depth pass and the distinct spruce and pine silhouettes in sync.
export class CrownSheet{
  count=0
  constructor(g){
    this.data=new Float32Array(256*132*4)
    this.texture=new T.DataTexture(this.data,256,132,T.RGBAFormat,T.FloatType)
    const uniforms={...g.uniforms,crownPixels:{value:this.texture}}
    const common={uniforms,vertexShader:vertex,side:T.DoubleSide}
    this.live=new T.ShaderMaterial({...common,fragmentShader:distantFoliage})
    this.shadow=new T.ShaderMaterial({...common,fragmentShader:depthFrag,colorWrite:false})
    this.shadow.allowOverride=false
    const geo=new T.BufferGeometry()
    geo.setDrawRange(0,0)
    geo.boundingSphere=new T.Sphere(new T.Vector3(),1)
    const m=this.mesh=new T.Mesh(geo,this.live)
    m.frustumCulled=false
    m.matrixAutoUpdate=false
    m.layers.enable(1)
    m.renderOrder=3
    m.userData.tree=true
    g.scene.add(m)
  }
  write(tree){
    const q=this.count*4
    this.data[q]=tree.x
    this.data[q+1]=tree.y
    this.data[q+2]=tree.z
    this.data[q+3]=crownStyle(tree)
    this.count++
  }
  finish(){
    this.mesh.visible=this.count>0
    this.mesh.geometry.setDrawRange(0,6*this.count)
    if(this.count)this.texture.needsUpdate=true
    this.count=0
  }
  depth(on){
    this.mesh.material=on?this.shadow:this.live
  }
}
