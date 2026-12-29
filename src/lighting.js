import * as T from 'three'
import {fleet} from './fleet.js'
import {frontage} from './frontage.js'
import {along} from './geo.js'

export function emitter(b,p,radius=14,strength=1){
  ;(b.lamps||=[]).push({p,radius,strength})
}
// The red channel is always occlusion. By multiplying the other two
// channels we can fit the two kinds of lighting in the same texture.
function pool(ctx,x,z,w,d,a,shop=false,angle=0){
  ctx.save()
  ctx.translate(x,z);ctx.rotate(angle);ctx.scale(w,d)
  const c=shop?'255,255,0,':'255,0,255,'
  const grad=ctx.createRadialGradient(0,0,.009,0,0,1)
  for(const [t,h] of [[0,1],[.21,.88],[.46,.44],[.71,.136],[1,0]]){
    grad.addColorStop(t,'rgba('+c+(a*h)+')')
  }
  ctx.globalCompositeOperation='multiply'
  ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}
export function lightGround(ctx,lamps,data){
  if(lamps)for(const {p,radius,strength} of lamps)pool(ctx,p[0],p[2],radius,radius,strength)
  for(const o of data.buildings){
    if(!o.stores?.length)continue
    for(const entry of frontage(o).byItem.values()){
      const {f,t,w}=entry
      const [x,z]=along(f,t,1.43)
      pool(ctx,x,z,w*.76+1,6.17,.83,true,Math.atan2(f.v,f.u))
    }
  }
}

function material(g,vertexShader,fragmentShader){
  return new T.ShaderMaterial({
    uniforms:{night:g.uniforms.night,day:g.uniforms.day},
    vertexShader,fragmentShader,
    blending:T.AdditiveBlending,transparent:true,depthTest:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true
  })
}
const glareVertex=`
  uniform float night,day;
  varying vec2 uv0;
  varying vec3 col;
  void main(){
    vec3 loc=instanceMatrix[3].xyz;
    vec4 p=viewMatrix*vec4(loc,1.);
    float d=max(.1,-p.z);
    float r=instanceMatrix[0].x;
    uv0=uv-.5;
    col=instanceColor*(night+(1.-day)*.31)*(1.-smoothstep(122.,317.,d));
    p.xy+=position.xy*r*(1.+d*.005);
    p.z+=min(.46,d*.14);
    gl_Position=projectionMatrix*p;
  }
`
const glareFragment=`
  varying vec2 uv0;
  varying vec3 col;
  void main(){
    vec2 p=uv0;
    float d=dot(p,p);
    float disc=.26*exp(-d*21.)+.51*exp(-d*187.)+.89*exp(-d*1860.);
    float streak=.21*exp(-p.y*p.y*4700.-p.x*p.x*39.);
    gl_FragColor=vec4(col*(disc+streak),1.);
  }`
const m=new T.Matrix4(),color=new T.Color()
function addGlint(mesh,x,y,z,size,red,green,blue){
  if(mesh.count>=mesh.instanceMatrix.count)return
  m.makeScale(size,size,size);m.setPosition(x,y,z)
  mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,color.setRGB(red,green,blue))
}
const beamVertex=`
  varying vec2 p;
  void main(){
    p=uv;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*((instanceMatrix*vec4(position,1.)).xyz-cameraPosition),1.);
  }`
const beamFragment=`
  varying vec2 p;
  void main(){
    float t=p.y;
    float u=abs(p.x-.5);
    float light=smoothstep(.02,.19,t)*(1.-smoothstep(.2,.971,t));
    float cone=1.-smoothstep(.015,.068+.364*t,abs(u-.072));
    gl_FragColor=vec4(vec3(1.,.945,.755)*light*cone*.283,1.);
  }`
function lights(g,n){
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material(g,glareVertex,glareFragment),n)
  mesh.count=0;mesh.setColorAt(0,color)
  mesh.frustumCulled=false;mesh.renderOrder=17;mesh.visible=false
  g.scene.add(mesh)
  return mesh
}
export class NightLights{
  constructor(g){
    this.g=g
    this.lamps=lights(g,2048)
    this.cars=lights(g,320)
    const plane=new T.PlaneGeometry(1,1)
    plane.rotateX(-Math.PI*.5)
    this.beams=new T.InstancedMesh(plane,material(g,beamVertex,beamFragment),68)
    this.beams.count=0;this.beams.frustumCulled=false
    this.beams.visible=false;this.beams.renderOrder=8
    g.scene.add(this.beams)
  }
  update(cells){
    const mesh=this.lamps
    mesh.count=0
    for(const cell of cells.values())for(const {p,radius,strength} of cell.lamps||[]){
      const col=radius>10?[1,.787,.437]:[1,.648,.291]
      addGlint(mesh,...p,radius*.46,...col.map(k=>k*strength))
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
  begin(){
    this.cars.count=this.beams.count=0
    this.cars.visible=this.beams.visible=this.g.mode===2
    this.lamps.visible=this.g.mode!==0
  }
  vehicle(c,h,p,v,dx,dz){
    const {x,z,type}=c
    const def=fleet[type],L=def.l*.5
    const w=def.w*(type===4?.421:.326)
    const dir=(p.x-x)*dx+(p.z-z)*dz
    const headlights=dir<0
    const offset=headlights?-L+def.nose*.186:L-def.tail*.137
    const y=h+(headlights?[.536,.666,.471,.784,.85,.58,.459]:[.784,.918,.821,.828,.93,.766,.86])[type]
    const rgb=headlights?[.91,.893,.69]:[.86,.079,.023]
    for(const s of [-1,1]){
      addGlint(this.cars,x+offset*dx+dz*w*s,y,z+offset*dz-dx*w*s,headlights?3.24:1.817+.944*(c.brake||0),...rgb)
    }
    if(this.beams.count>=68)return
    v.position.set(x-dx*(L+7.13),h+.095+Math.sin(v.rotation.x)*(L+7.13),z-dz*(L+7.13))
    v.scale.set(9.11,1,14.68);v.updateMatrix()
    this.beams.setMatrixAt(this.beams.count++,v.matrix)
  }
  end(){
    if(!this.cars.visible)return
    this.beams.instanceMatrix.needsUpdate=this.cars.instanceMatrix.needsUpdate=this.cars.instanceColor.needsUpdate=true
  }
}
