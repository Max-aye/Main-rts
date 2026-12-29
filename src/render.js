import * as T from 'three'
import {ActorShadows} from './actor-shadows.js'
import {QuickPath} from './quick.js'
import {Glazing} from './glass.js'
import {Reflection} from './reflection.js'
import {Lens} from './post.js'
import {assetURL,binary,clamp,RAD} from './geo.js'
import {paneFrag,worldVert,depthFrag,skyVert,skyFrag,worldFrag,groundFrag,farFrag,riverFrag,horizonFrag} from './shaders.js'
import {Lettering} from './signs.js'

async function getImage(path,small=false){
  const img=new Image()
  img.src=assetURL(path);await img.decode()
  if(!small)return img
  const cv=document.createElement('canvas')
  cv.width=img.width/2;cv.height=img.height/2
  const ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true})
  ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,cv.width,cv.height)
  return cv
}
// These arrays never change in place. On quality or context changes the
// compressed local assets are decoded anew. Only release the upload buffer
// once WebGL has consumed it; an invisible mesh may upload several frames later.
function releasePixels(tex){
  tex.image.data=null
  tex.onUpdate=null
}
async function arrayTextures(room=false,fast=false,small=false){
  const s=small?256:512,w=room?2*s:s,n=room?9:small?36:86
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=s
  const ctx=cv.getContext('2d',{willReadFrequently:true})
  const data=new Uint8Array(w*s*4*n)
  await Promise.all(Array.from({length:n},async (_,i)=>{
    const image=await getImage((room?'art/room':'art/tiles/')+(small&&!room&&i>=29?i+50:i)+'.webp')
    ctx.clearRect(0,0,w,s)
    ctx.setTransform(1,0,0,-1,0,s)
    ctx.drawImage(image,0,0,w,s)
    const pixels=ctx.getImageData(0,0,w,s).data
    // Filter thin leaves in premultiplied space. Otherwise a blade shorter
    // than a pixel blends with transparent black as mip levels change.
    if(!room&&(i>=12&&i<=14||i>=20&&i<=28||i>=63&&i<=65||i===74||i===80||i===85)){
      for(let j=0;j<pixels.length;j+=4){
        const alpha=pixels[j+3]/255
        pixels[j]*=alpha;pixels[j+1]*=alpha;pixels[j+2]*=alpha
      }
    }
    data.set(pixels,w*s*4*i)
  }))
  const tex=new T.DataArrayTexture(data,w,s,n)
  tex.onUpdate=releasePixels
  tex.generateMipmaps=true
  tex.anisotropy=fast?1:4
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
  return tex
}
const schemes=[
  {sun:[1.02,.918,.78],base:[.60,.66,.747],haze:[.767,.843,.931],az:76,alt:42,day:1,night:0},
  {sun:[1.07,.59,.274],base:[.55,.55,.649],haze:[1,.801,.665],az:285,alt:16,day:.76,night:0},
  {sun:[.18,.215,.296],base:[.232,.286,.406],haze:[.207,.258,.355],az:118,alt:35,day:.2,night:1},
  {sun:[.397,.341,.266],base:[.718,.769,.832],haze:[.724,.753,.791],az:76,alt:23,day:.81,night:.038,rain:1},
]
export const qualities=[
 {name:'Экономия',ratio:1,pixels:1060000,shadow:1024,radius:290,detail:84,ground:768,trees:.55,range:520},
 {name:'Баланс',ratio:1.35,pixels:2470000,shadow:2048,radius:450,detail:118,ground:1536,trees:.78,range:720},
 {name:'Высокая',ratio:1.75,pixels:5260000,shadow:3072,radius:565,detail:160,ground:2048,trees:1,range:1040},
]
function material(uniforms,fragmentShader,opts={}){
  return new T.ShaderMaterial({uniforms,vertexShader:worldVert,fragmentShader,side:T.DoubleSide,...opts})
}
const v=value=>({value})
export class Graphics {
  static async create(canvas,quality){
    const graphics=new Graphics(canvas,quality)
    await graphics.load()
    return graphics
  }
  constructor(canvas,quality){
    this.canvas=canvas
    const probe=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'})
    if(!probe)throw Error('WebGL 2 unavailable')
    const info=probe.getExtension('WEBGL_debug_renderer_info')
    this.cpu=!!(info&&/swiftshader|llvmpipe|software|basic render/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)))
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    const engine=this.renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false})
    engine.setClearColor(0x9ab8cf)
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(60,1,.09,56000)
    this.camera.rotation.order='YXZ'
    this.camera.layers.enable(1)
    this.sun=new T.OrthographicCamera(-100,100,100,-100,1,440)
    this.sun.layers.set(1)
    this.lettering=new Lettering(quality===0||engine.capabilities.maxTextureSize<4096)
    this.uniforms={
      valleyMap:v(null),valleyFrame:v(new T.Vector4()),
      trafficClock:v(0),microDetail:v(0),land:v(null),meadowRange:v(16),time:v(0),sunDir:v(new T.Vector3()),sunColor:v(new T.Vector3()),ambient:v(new T.Vector3()),horizon:v(new T.Vector3()),
      day:v(1),night:v(0),rain:v(0),sky:v(null),skyOffset:v(0),tiles:v(null),rooms:v(null),writing:v(this.lettering.texture),
      quickReflect:v(0),mirrorOn:v(0),mirrorLevel:v(0),waterClass:v(5),mirrorTex:v(null),mirrorVP:v(new T.Matrix4()),
      shade:v(null),lightVP:v(new T.Matrix4()),shadowStep:v(0),fogDensity:v(.0015),nearRadius:v(195)
    }
    this.actorShadows=new ActorShadows(this)
    if(this.cpu)this.quick=new QuickPath(this)
    this.solid=material(this.uniforms,worldFrag)
    this.pane=material(this.uniforms,paneFrag,{defines:{FOUNTAIN:1},transparent:true,depthWrite:false,forceSinglePass:true})
    this.far=material(this.uniforms,farFrag)
    this.horizon=material(this.uniforms,horizonFrag)
    this.water=material(this.uniforms,riverFrag)
    this.depth=material({tiles:this.uniforms.tiles,time:this.uniforms.time,microDetail:this.uniforms.microDetail},depthFrag,{colorWrite:false})
    this.qualityIndex=-1
    this.ratio=1
    this.setQuality(quality)
    this.lens=new Lens(this)
    this.reflection=new Reflection(this)
    this.glass=new Glazing(this)
  }
  get screenRatio(){
    const q=this.quality
    return Math.min(q.ratio,window.devicePixelRatio||1,Math.sqrt(q.pixels/Math.max(1,innerWidth*innerHeight)),
      this.renderer.capabilities.maxTextureSize/Math.max(1,innerWidth,innerHeight))
  }
  setQuality(index){
    this.qualityIndex=index
    this.lens?.setQuality(index)
    this.quality=qualities[index]
    this.ratio=this.screenRatio
    const size=this.quality.shadow
    this.target?.dispose()
    const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
    depth.compareFunction=T.LessEqualCompare
    depth.minFilter=depth.magFilter=T.LinearFilter
    const target=this.target=new T.WebGLRenderTarget(size,size,{depthTexture:depth,depthBuffer:true})
    this.uniforms.shade.value=target.depthTexture
    this.uniforms.shadowStep.value=1/size
    this.resize()
    this.dirty=true
  }
  async load(){
    const small=this.qualityIndex===0||this.renderer.capabilities.maxTextureSize<4096
    this.uniforms.microDetail.value=small?0:this.qualityIndex
    if(this.small===small)return
    if(this.small!=null){
      this.lettering.texture.dispose()
      this.lettering=new Lettering(small)
      this.uniforms.writing.value=this.lettering.texture
      for(const tex of [this.uniforms.tiles.value,this.uniforms.rooms.value,this.uniforms.land.value,...this.skies])tex.dispose()
    }
    const fast=this.cpu||small
    const [herbs,surface,tiles,rooms,...skies]=await Promise.all([
      this.herbs||binary('art/herbs.bin'),getImage('art/land.webp',small),arrayTextures(false,fast,small),arrayTextures(true,fast,small),...[0,1,2,3].map(async i=>{
      const tex=new T.Texture(await getImage('art/sky'+i+'.webp',small))
      tex.wrapS=T.RepeatWrapping
      tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
      tex.needsUpdate=true
      return tex
    })])
    this.herbs=herbs
    this.uniforms.tiles.value=tiles;this.uniforms.rooms.value=rooms
    this.small=small
    this.ortho=small?null:surface
    const tex=new T.Texture(surface)
    tex.flipY=false
    tex.needsUpdate=true
    this.uniforms.land.value=tex
    this.skies=skies
    this.setTime(this.mode??0)
    if(this.skyPlane)return
    const sky=this.skyPlane=new T.Mesh(new T.PlaneGeometry(2,2),material(this.uniforms,skyFrag,{vertexShader:skyVert,depthWrite:false,side:T.FrontSide}))
    sky.renderOrder=100;sky.frustumCulled=false
    this.scene.add(sky)
  }
  setTime(i){
    this.mode=i
    const u=this.uniforms,p=schemes[i],a=p.az*RAD,h=p.alt*RAD
    u.day.value=p.day;u.night.value=p.night;u.rain.value=p.rain||0;u.sky.value=this.skies[i]
    u.skyOffset.value=.597-a/Math.PI*.5
    u.sunDir.value.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h))
    u.sunColor.value.fromArray(p.sun);u.ambient.value.fromArray(p.base);u.horizon.value.fromArray(p.haze)
    this.dirty=true
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.ratio=Math.min(this.ratio,this.screenRatio)
    this.renderer.setDrawingBufferSize(Math.max(w,1),Math.max(h,1),this.ratio)
    this.camera.aspect=w/h
    this.camera.fov=(this.fov||62)+clamp((1.2-w/h)*24,0,23)
    this.camera.updateProjectionMatrix()
  }
  terrain(layout,ao,wet=true){
    return material({...this.uniforms,layoutTex:v(layout),aoTex:v(ao),wetTile:v(wet?1:0)},groundFrag,{defines:{ROAD_GROUND:1}})
  }
  shadows(now){
    const pos=this.camera.position
    if(!this.dirty&&this.prevLight&&this.prevLight.distanceToSquared(pos)<10*10)return
    if(this.lastShadow&&now-this.lastShadow<.17)return
    const light=this.sun, u=this.uniforms
    this.prevLight=pos.clone()
    const alt=this.heightAboveGround
    const radius=(this.qualityIndex===0?78:109)+Math.min(690,alt*2.7)
    const focus=pos.clone().addScaledVector(this.camera.getWorldDirection(new T.Vector3()),Math.min(28+alt*1.35,380))
    focus.y=pos.y-alt
    light.near=.1;light.far=radius*3+168
    light.left=light.bottom=-radius;light.right=light.top=radius;light.updateProjectionMatrix()
    light.position.copy(focus).addScaledVector(u.sunDir.value,light.far*.493)
    light.lookAt(focus)
    light.updateMatrixWorld()
    u.lightVP.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
    const r=this.renderer
    r.setRenderTarget(this.target)
    this.trees?.remote?.depth(true)
    this.scene.overrideMaterial=this.depth
    r.render(this.scene,light)
    this.scene.overrideMaterial=null
    this.trees?.remote?.depth(false)
    r.setRenderTarget(null)
    this.dirty=false;this.lastShadow=now
  }
  drawFast(t,alt){
    this.uniforms.actorStep.value=0
    this.quick||=new QuickPath(this)
    this.ridges?.select(this.camera,true)
    this.patches?.all()
    this.quick.draw(t,alt)
  }
  draw(t,alt=0){
    this.heightAboveGround=alt
    this.uniforms.time.value=t
    this.uniforms.nearRadius.value=this.quality.radius-28+Math.min(alt*1.77,375)
    this.uniforms.fogDensity.value=(this.qualityIndex===0?.00278:.00173)/clamp(1+alt*.009,1,3.8)
    const {x,z}=this.camera.position
    if(Math.hypot(x-1640,z-8430)<2100||x>-300&&Math.abs(z+.81*x-3250)<487)this.uniforms.fogDensity.value*=.71
    this.ridges?.select(this.camera)
    this.skyline?.focus(this.camera)
    this.forest?.focus(this.camera,alt)
    this.valley?.update(this.camera,alt)
    this.patches?.focus(this.camera)
    this.lawn?.focus(this.camera)
    this.reflection.draw(t,alt,this.dirty)
    if(this.mode===3)this.uniforms.fogDensity.value*=1.53
    const refresh=this.dirty
    this.shadows(t)
    this.actorShadows.draw(alt)
    this.streetProbe?.draw(t,alt,refresh)
    this.glass.draw(t,alt,refresh)
    if(this.lens&&!this.plain)this.lens.draw()
    else this.renderer.render(this.scene,this.camera)
  }
}
