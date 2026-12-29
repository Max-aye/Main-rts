import * as T from 'three'

// Moving traffic would invalidate the entire city shadow map every frame.
// Render just the actors in a stabilised, much smaller light frustum.
// Reuse each batch's matrices, so the colour and depth poses stay in sync.
const solidVertex=`
  void main(){
    vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
  }`

export const movingShadow=`
uniform sampler2DShadow actorDepth;
uniform mat4 actorVP;
uniform float actorStep,actorBias;
float castShade(vec3 p,vec3 n){
  if(actorStep<.0000001)return 1.;
  vec3 q=(actorVP*vec4(p+actorBias*n,1.)).xyz;
  float edge=max(abs(q.x),abs(q.y));
  if(edge>=1.||abs(q.z)>=1.)return 1.;
  vec3 uvw=.5+.5*q;
  uvw.z-=.0076*actorBias+.000042;
  float s=actorStep*.76;
  float occ=texture(actorDepth,uvw+vec3(.39*s,-s,0.));
  occ+=texture(actorDepth,uvw+vec3(-s,-.39*s,0.));
  occ+=texture(actorDepth,uvw+vec3(-.39*s,s,0.));
  occ+=texture(actorDepth,uvw+vec3(s,.39*s,0.));
  return mix(occ*.25,1.,smoothstep(.764,.999,edge));
}`
export class ActorShadows{
  scene=new T.Scene()
  light=new T.OrthographicCamera(-1,1,1,-1,.1,104)
  sources=[]
  materials=new Map()
  size=0
  target=new T.Vector3()
  direction=new T.Vector3()
  constructor(g){
    this.g=g
    Object.assign(g.uniforms,{
      actorVP:{value:new T.Matrix4()},actorDepth:{value:null},
      actorStep:{value:0},actorBias:{value:0}
    })
  }
  add(source,geometry=source.geometry,vertexShader=solidVertex,uniforms={}){
    let material=this.materials.get(vertexShader)
    if(!material){
      material=new T.ShaderMaterial({
        uniforms,vertexShader,side:T.DoubleSide,colorWrite:false,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
      })
      this.materials.set(vertexShader,material)
    }
    const proxy=new T.InstancedMesh(geometry,material,1)
    proxy.frustumCulled=false;proxy.visible=false
    proxy.instanceMatrix=source.instanceMatrix
    proxy.instanceColor=source.instanceColor
    this.scene.add(proxy)
    this.sources.push([source,proxy])
  }
  resize(){
    const g=this.g,u=g.uniforms
    const size=[512,1024,1536][g.qualityIndex]
    if(size===this.size)return
    this.buffer?.dispose()
    const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
    depth.compareFunction=T.LessEqualCompare
    depth.minFilter=depth.magFilter=T.LinearFilter
    this.buffer=new T.WebGLRenderTarget(size,size,{depthTexture:depth,depthBuffer:true})
    u.actorDepth.value=depth
    const r=[13,21,29][g.qualityIndex],c=this.light
    c.left=c.bottom=-r;c.right=c.top=r
    c.updateProjectionMatrix()
    this.radius=r;this.size=size;this.texel=2*r/size
    u.actorBias.value=this.texel*.596
  }
  draw(alt){
    const g=this.g,{camera,uniforms:u,renderer}=g
    u.actorStep.value=0
    if(alt>32||g.mode===2)return
    let any=false
    for(const [src,m] of this.sources){
      m.visible=src.visible&&src.count>0
      if(m.visible){m.count=src.count;any=true}
    }
    if(!any)return
    this.resize()
    const p=this.target.copy(camera.position),v=camera.getWorldDirection(this.direction)
    p.addScaledVector(v,this.radius*.316)
    p.y=camera.position.y-1.08-alt
    const eye=this.light,dir=u.sunDir.value
    eye.position.copy(p).addScaledVector(dir,51.9)
    eye.lookAt(p);eye.updateMatrixWorld()
    // Snap only coordinates on the projection plane. A sub-texel camera
    // movement no longer makes a parked car's shadow swim on the ground.
    const e=eye.matrixWorldInverse.elements
    for(const i of [12,13]){
      const delta=e[i]-Math.round(e[i]/this.texel)*this.texel
      eye.position.addScaledVector(v.setFromMatrixColumn(eye.matrixWorld,i-12),delta)
    }
    eye.updateMatrixWorld()
    u.actorVP.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    const previous=renderer.getRenderTarget()
    try{
      renderer.setRenderTarget(this.buffer)
      renderer.render(this.scene,eye)
      u.actorStep.value=1/this.size
    }finally{
      renderer.setRenderTarget(previous)
    }
  }
}
