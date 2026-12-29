import {openwork,latticeTest} from './rail-finish.js'
import * as T from 'three'
import {MirrorGrove} from './mirror-grove.js'
import {waterLevel} from './mirror-surface.js'
import {worldVert} from './shaders.js'

// Riverside solids, bridges, low-detail trees and banks share layer 2.
// A transparent background leaves the animated sky to the water shader.
const mirrorFragment=`
precision highp sampler2DArray;
uniform sampler2DArray tiles;
varying vec2 st;
varying vec3 wp;
varying vec3 norm;
varying vec3 albedo;
flat in int kind;
uniform vec3 sunDir,sunColor,ambient,horizon;
uniform sampler2D land;
uniform float day,mirrorLevel;
${openwork}
void main(){
 ${latticeTest}
 if(wp.y<mirrorLevel+.024||kind==21||kind==26||kind==49)discard;
 vec3 n=normalize(norm);
 vec3 col=albedo;
 float d=distance(wp,cameraPosition);
 if(kind>=35&&kind<=42||kind==104){
   vec4 a=texture(tiles,vec3(st,float(kind==104?(textureSize(tiles,0).z>40?80:30):kind-15)));
   if(a.a<.32)discard;
   col*=a.rgb/a.a;
   col*=ambient*(.684+.341*st.y)+sunColor*(.423+.231*st.y);
   gl_FragColor=vec4(mix(col,horizon,1.-exp(-d*.00071)),1.);
   return;
 }
 if(kind==98&&st.x>.39)discard;
 if(kind==50||kind==98){
   vec3 tex=texture(land,(wp.xz+vec2(12288.,17408.))/vec2(28672.,32768.)).rgb;
   float valid=1.-smoothstep(.461,.5,max(abs(wp.x-2048.)/28672.,abs(wp.z+1024.)/32768.));
   col=mix(col,tex,kind==50?.65*valid:st.y);
 }else if(kind==7||kind==8||kind==6||kind==11||kind==53||kind==54)col=vec3(.238,.303,.35);
 if(kind==15)col*=1.35;
 else col*=ambient*.92+sunColor*max(0.,dot(n,sunDir))*.78;
 float haze=1.-exp(-d*(kind==50?.00013:.00043));
 gl_FragColor=vec4(mix(col,horizon,haze),1.);
}`
export class Reflection{
  cam=new T.PerspectiveCamera()
  last=-Infinity
  position=new T.Vector3()
  rotation=new T.Quaternion()
  constructor(g){
    this.g=g
    this.cam.layers.set(2)
    const u=g.uniforms
    this.material=new T.ShaderMaterial({vertexShader:worldVert,fragmentShader:mirrorFragment,defines:{WATER_MIRROR:1},
      uniforms:{mirrorLevel:u.mirrorLevel,tiles:u.tiles,sunDir:u.sunDir,sunColor:u.sunColor,ambient:u.ambient,horizon:u.horizon,land:u.land,time:u.time,day:u.day},
      side:T.DoubleSide})
    this.target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
    u.mirrorTex.value=this.target.texture
    this.clear=new T.Color()
  }
  attach(world){
    this.world=world
    const detail=world.meadow.detail
    this.material.uniforms.scatterRange=detail.radius
    this.reeds=detail.meshes.filter(mesh=>mesh.userData.rush).map(mesh=>({mesh,geo:mesh.geometry}))
    this.grove=new MirrorGrove(this.g,this.material)
    this.reset()
  }
  reset(){
    this.g.uniforms.mirrorOn.value=0
    this.treesChanged=true
    this.water=null;this.last=-Infinity
  }
  draw(t,alt,dirty){
    const g=this.g,{renderer:r,scene,camera,uniforms:u}=g
    const p=camera.position,q=camera.quaternion
    const still=p.distanceToSquared(this.position)<.09&&1-Math.abs(q.dot(this.rotation))<.00005
    if(!dirty&&!this.treesChanged&&this.mode===g.mode&&still&&this.fov===camera.fov&&this.w===g.canvas.width&&this.h===g.canvas.height)return
    if(!g.cpu&&!dirty&&!this.treesChanged&&this.mode===g.mode&&t-this.last<.074)return
    this.mode=g.mode;this.fov=camera.fov;this.last=t
    this.w=g.canvas.width;this.h=g.canvas.height
    this.position.copy(p);this.rotation.copy(q)
    const v=camera.matrixWorld.elements
    const site=waterLevel(this.world.city,this.world.cells,p,-v[8],-v[10],alt,this.water)
    const refresh=!this.water||this.water.level!==site?.level
    this.water=site
    if(!site){
      u.mirrorOn.value=0;this.treesChanged=false;return
    }
    const level=u.mirrorLevel.value=site.level
    u.waterClass.value=site.type
    if(this.treesChanged||refresh){
      this.grove.update(g.trees.points,p,level,g.qualityIndex)
      this.treesChanged=false
    }
    const size=[300,540,770][g.qualityIndex]
    const scale=Math.min(.57,size/Math.max(g.canvas.width,g.canvas.height))
    const w=Math.max(2,Math.floor(g.canvas.width*scale)),h=Math.max(2,Math.floor(g.canvas.height*scale))
    const cam=this.cam,rt=this.target
    cam.position.set(p.x,2*level-p.y,p.z)
    cam.quaternion.set(-q.x,q.y,-q.z,q.w)
    cam.aspect=camera.aspect
    cam.fov=Math.min(127,camera.fov*1.14)
    cam.near=.25;cam.far=10400
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const color=r.getClearColor(this.clear),alpha=r.getClearAlpha(),original=scene.overrideMaterial
    const prev=r.getRenderTarget()
    try{
      rt.setSize(w,h)
      r.setRenderTarget(rt);r.setClearColor(0x000000,0)
      for(const {mesh} of this.reeds)mesh.geometry=mesh.userData.rush
      scene.overrideMaterial=this.material
      r.render(scene,cam)
      u.mirrorOn.value=1
    }finally{
      for(const {mesh,geo} of this.reeds)mesh.geometry=geo
      scene.overrideMaterial=original
      r.setRenderTarget(prev);r.setClearColor(color,alpha)
    }
  }
}
