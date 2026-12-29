import {sunlight,glare} from './sunlight.js'
import {rainReflections} from './weather.js'
import * as T from 'three'

// Screen-space contact shading with a compact depth pyramid substitute. The
// kernel footprint is in metres, so the look remains stable as FOV changes.
const vertexShader=`
varying vec2 uv0;
void main(){
  uv0=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`
const common=`
varying vec2 uv0;
uniform sampler2D beauty,field;
uniform highp sampler2D depth;
uniform vec2 pixel,cone;
uniform float zNear,zFar,day,night,rain;
float sat(float v){return clamp(v,0.,1.);}
float distanceZ(vec2 uv){
  float value=texture2D(depth,uv).r;
  return zNear/(1.-value+zNear/zFar*value);
}
vec3 viewPosition(vec2 uv){
  return vec3((uv*2.-1.)*cone,-1.)*distanceZ(uv);
}
float noise(vec2 p){return fract(52.982*.99996*fract(dot(p,vec2(.06711056,.00583715))));}
`
const contacts=common+sunlight+`
void main(){
  vec3 p=viewPosition(uv0);
  float z=-p.z;
  vec3 a=dFdx(p),b=dFdy(p);
  if(abs(a.z)+abs(b.z)>.071*z&&z<91.){
    vec2 u=vec2(2.*pixel.x,.0),v=vec2(.0,2.*pixel.y);
    vec3 l=p-viewPosition(uv0-u),r=viewPosition(uv0+u)-p;
    vec3 d=p-viewPosition(uv0-v),t=viewPosition(uv0+v)-p;
    a=abs(l.z)<abs(r.z)?l:r;
    b=abs(d.z)<abs(t.z)?d:t;
  }
  vec3 norm=normalize(cross(a,b)+vec3(0.,0.,1e-10));
  float jitter=noise(gl_FragCoord.xy);
  vec3 light=texture2D(beauty,uv0).rgb;
  float bloom=smoothstep(.72,1.05,max(light.r,light.g)*.55+light.b*.18+light.g*.27);
  float amount=0.;
  if(z<180.){
    float angle=jitter*6.2831853;
    vec2 dir=vec2(cos(angle),sin(angle));
    float radius=clamp(.24+.038*z,.28,2.1);
    float span=clamp(.5*radius/(cone.y*z),pixel.y*3.,.123);
    for(int i=0;i<12;i++){
      float k=float(i)/12.+.049;
      vec2 uv=uv0+dir*vec2(cone.y/cone.x,1.)*(span*k*k+pixel.y*1.1);
      vec3 v=viewPosition(uv)-p;
      float l2=dot(v,v)+.0001;
      float limit=1.-sat(l2/(radius*radius));
      float contact=max(0.,dot(norm,v)*inversesqrt(l2)-.112);
      amount+=contact*limit;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
  }
  float detail=sunContact(p,norm,z,jitter);
  gl_FragColor=vec4(1.-clamp(amount*.166+detail*.224,0.,.665),bloom,
      clamp(log2(1.+z)/10.,0.,1.),illuminatedAir(p,jitter));
}`
const composite=common+rainReflections+`
uniform float exposure;
uniform vec3 flare;
uniform float grain;
${glare}
float luma(vec3 x){return dot(x,vec3(.269,.626,.105));}
vec3 smoothEdges(vec2 uv){
  vec3 c=texture2D(beauty,uv).rgb;
  vec2 h=pixel*.69;
  vec3 nw=texture2D(beauty,uv-h).rgb;
  vec3 ne=texture2D(beauty,uv+h*vec2(1.,-1.)).rgb;
  vec3 sw=texture2D(beauty,uv+h*vec2(-1.,1.)).rgb;
  vec3 se=texture2D(beauty,uv+h).rgb;
  vec4 L=vec4(luma(nw),luma(ne),luma(sw),luma(se));
  float l=luma(c);
  float lo=min(l,min(min(L.x,L.y),min(L.z,L.w)));
  float hi=max(l,max(max(L.x,L.y),max(L.z,L.w)));
  if(hi-lo<max(.04,hi*.11))return c;
  vec2 d=vec2((L.w+L.z)-(L.x+L.y),(L.x+L.z)-(L.y+L.w));
  d/=min(abs(d.x),abs(d.y))+.023+dot(L,vec4(.023));
  d=clamp(d,vec2(-5.),vec2(5.))*pixel;
  vec3 pair=(texture2D(beauty,uv-d*.181).rgb+texture2D(beauty,uv+d*.181).rgb)*.5;
  vec3 wide=.5*pair+.25*(texture2D(beauty,uv-.5*d).rgb+texture2D(beauty,uv+.5*d).rgb);
  vec3 color=luma(wide)<lo||luma(wide)>hi?pair:wide;
  return mix(c,color,.79);
}
void main() {
  vec2 uv=uv0;
  #ifdef FXAA
    vec3 c=smoothEdges(uv);
  #else
    vec3 c=texture2D(beauty,uv).rgb;
  #endif
  float a=1.,glow=0.,rays=0.;
  #ifdef CONTACTS
    vec4 f=texture2D(field,uv);
    rays=f.a*1.41;
    float sum=f.x*1.4,w=1.4;
    glow=f.y;
    for(int i=0;i<8;i++){
      float angle=float(i)*.7853982;
      vec2 dir=vec2(cos(angle),sin(angle));
      vec4 v=texture2D(field,uv+dir*pixel*2.83);
      rays+=v.a;
      float gate=1.-smoothstep(.004,.051,abs(f.z-v.z));
      sum+=v.x*gate;w+=gate;
      glow+=v.y*.49+texture2D(field,uv+dir*pixel*8.6).y*.24;
    }
    a=sum/w;
    glow*=.146;
    if(rain>.0){
      float wet=1.-texture2D(beauty,uv).a;
      if(wet>.12){
        vec4 mirror=puddle(uv,wet,1.-wet);
        c=mix(c,mirror.rgb,mirror.a);
      }
    }
    c*=mix(vec3(.26,.33,.41),vec3(1.),a);
  #endif
  vec2 rel=(uv-.5)*vec2(cone.x/cone.y,1.);
  vec2 sun=(uv-flare.xy)*vec2(cone.x/cone.y,1.);
  float lowSun=sat((1.-day)*4.);
  vec3 rayTint=mix(vec3(1.,.92,.814),vec3(1.,.646,.314),lowSun);
  float facing=exp(-dot(sun,sun)*3.9);
  c+=rayTint*rays*(.009+.009*lowSun)*(.73+.779*facing)*(1.-.52*c);
  c+=flare.z*rayTint*sunlightVisibility()*(.132*facing*facing+.012);
  c+=vec3(1.,.905,.753)*glow*(.091+night*.23);
  float brightness=luma(c);
  c*=vec3(1.011,1.003,.99);
  c+=vec3(.004,.012,.024)*max(0.,1.-brightness*1.8);
  c=mix(vec3(brightness),c,.98);
  c=(c-.4)*1.043+.391;
  c*=exposure*(1.-smoothstep(.25,1.3,dot(rel,rel))*.051);
  if(rain>.0){
    c=mix(c,vec3(luma(c)),.058);
    c*=vec3(.974,.999,1.023);
    c=mix(c,c*vec3(.941,.958,.993),smoothstep(.47,.86,brightness));
  }
  c+=(noise(gl_FragCoord.xy)-.5)*grain;
  gl_FragColor=vec4(c,1.);
}`
const value=v=>({value:v})
function pass(uniforms,fragmentShader,defines={}){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines,depthWrite:false,depthTest:false})
}
export class Lens{
  constructor(g){
    this.g=g
    this.scene=new T.Scene()
    this.camera=new T.Camera()
    const tri=new T.BufferGeometry()
    tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
    const {day,night,rain,shade}=g.uniforms
    this.u={beauty:value(null),field:value(null),depth:value(null),cone:value(new T.Vector2()),pixel:value(new T.Vector2()),
      flare:value(new T.Vector3()),zNear:value(g.camera.near),zFar:value(g.camera.far),day,night,
      towardsSun:value(new T.Vector3()),shade,sunFromView:value(new T.Matrix4()),
      exposure:value(1),grain:value(.009),rain,up:value(new T.Vector3()),worldFromView:value(g.camera.matrixWorld)}
    this.occlusion=pass(this.u,contacts)
    this.surface=new T.Mesh(tri,this.occlusion)
    this.surface.frustumCulled=false
    this.scene.add(this.surface)
    this.dir=new T.Vector3()
    this.setQuality(g.qualityIndex)
  }
  setQuality(index){
    this.output?.dispose();this.rt?.dispose();this.ao?.dispose()
    const g=this.g,aa=g.cpu||index===0||g.renderer.capabilities.maxSamples<2
    const rt=this.rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:aa?0:index===2?4:2})
    this.u.beauty.value=rt.texture
    this.u.depth.value=rt.depthTexture
    this.contacts=index!==0
    const ao=this.ao=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    this.u.field.value=ao.texture
    this.output=pass(this.u,composite,{...(aa?{FXAA:1}:{}),...(this.contacts?{CONTACTS:1}:{})})
  }
  draw(){
    const g=this.g,r=g.renderer,camera=g.camera,u=this.u,rt=this.rt
    const w=g.canvas.width,h=g.canvas.height
    const span=Math.tan(camera.fov*Math.PI/360)
    u.pixel.value.set(1/w,1/h);u.cone.value.set(span*camera.aspect,span)
    u.up.value.set(0,1,0).transformDirection(camera.matrixWorldInverse)
    this.dir.copy(g.uniforms.sunDir.value)
    this.dir.transformDirection(camera.matrixWorldInverse)
    u.towardsSun.value.copy(this.dir)
    u.sunFromView.value.multiplyMatrices(g.uniforms.lightVP.value,camera.matrixWorld)
    const z=Math.max(.01,-this.dir.z)
    const x=.5+.5*this.dir.x/(u.cone.value.x*z),y=.5+.5*this.dir.y/(u.cone.value.y*z)
    u.flare.value.set(x,y,Math.max(0,1.42*z-.49)*(1-u.night.value)*(1-.91*u.rain.value))
    rt.setSize(w,h)
    r.setRenderTarget(rt)
    r.render(g.scene,camera)
    if(this.contacts){
      this.ao.setSize(Math.ceil(w/2),Math.ceil(h/2))
      r.setRenderTarget(this.ao)
      this.surface.material=this.occlusion
      r.render(this.scene,this.camera)
    }
    r.setRenderTarget(null)
    this.surface.material=this.output
    r.render(this.scene,this.camera)
  }
}
