import * as T from 'three'
import {hash,clamp,TAU} from './geo.js'
import {Land} from './surface.js'
import {common} from './shaders.js'
import {ringOffsets} from './sward.js'

// Low uncut grass between the individual, curled foreground blades. Ribbons
// are fixed in the world and folded in plan. They share the ground triangle
// gradient to lie flush on a slope. Only the tips respond to wind.
const vertex=`
attribute vec4 point,stem,terrain;
varying vec3 wp,norm,albedo;
varying vec2 st;
flat out int kind;
uniform float time;
void main(){
  vec2 panelUV=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));
  vec3 from=point.xyz;
  vec3 toEye=cameraPosition-from;
  float r=length(toEye);
  float nearEdge=terrain.z;
  float farEdge=terrain.w;
  float fade=smoothstep(.561*nearEdge,nearEdge,r)*
             (1.-smoothstep(.684*farEdge,farEdge,r))*(1.-smoothstep(.673,.92,toEye.y/max(.1,r)));
  vec2 axis=vec2(cos(stem.y),sin(stem.y));
  vec2 normal=vec2(-axis.y,axis.x);
  float t=panelUV.x-.5;
  vec2 leaf=axis*t+normal*(.139*panelUV.y*panelUV.y-.073);
  float head=panelUV.y*panelUV.y;
  float h=(panelUV.y-.16)*point.w*fade;
  float pliancy=sin(time*2.7+from.x*1.615+from.z*.474);
  float breeze=.136*sin(time*1.7+dot(from.xz,vec2(.67,.346)))+.058*pliancy;
  vec2 along=leaf*stem.x*min(1.,fade*2.36)+vec2(1.,.416)*head*h*breeze;
  wp=from+vec3(along.x,dot(terrain.xy,along)+h,along.y);
  st=vec2(panelUV.x,(panelUV.y*.919+.039+stem.z)*.125);
  albedo=vec3(stem.w,panelUV.y,fade);
  norm=vec3(normal.x,.97,normal.y);
  kind=0;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`
const fragment=common+`
void main(){
  float slot=textureSize(tiles,0).z>40?85.:35.;
  vec4 blade=texture(tiles,vec3(st,slot),-.83);
  float alpha=blade.a*min(1.,albedo.z*1.814);
  if(alpha<.145)discard;
  vec3 delta=wp-cameraPosition;
  float d=length(delta);
  vec3 ray=delta/max(.01,d);
  float shade=shadow(wp,vec3(0.,1.,0.));
  float t=smoothstep(.115,.87,albedo.y);
  vec3 root=vec3(.206,.25,.089);
  vec3 rgb=blade.rgb/max(.23,blade.a);
  rgb=mix(root,rgb,.586+.356*t)*vec3(.944,1.017,.819);
  rgb*=albedo.x*(.848+.168*t-.099*rain);
  float glint=sat(dot(ray,sunDir));
  float facing=abs(dot(sunDir,normalize(norm)));
  vec3 trans=sunColor*(.483+.165*facing+.174*glint*glint+.136*t);
  vec3 c=rgb*(ambient*(.835+.069*t)+trans*shade);
  float baseFade=smoothstep(.138,.43,albedo.y);
  float mask=smoothstep(.141,.93,alpha)*(.439+.532*baseFade);
  gl_FragColor=vec4(finishColor(c,ray,d),mask);
}`
const stride=12,capacity=19800
const vegetation=code=>(code&15)===Land.lawn||(code&15)===Land.wood||(code&15)===Land.margin
const bands=[
  // longest reach, closest full-height distance, width, average height
  [57,18,2.044,.335],
  [32,8.2,1.449,.286],
  [16,3.8,.813,.218],
  [8.6,2.1,.436,.152]
]
const density=[[.473,.719,1.78,4.21],[.548,1.216,3.33,7.36],[.632,1.46,4.11,9.09]]
const rng=1/4294967296

// Cached vertices give the same elevation and normal as the 8 m terrain
// mesh, without fetching a DEM sample for every grass blade.
class Ground{
  heights=new Float32Array(24*24)
  reset(x,z){
    this.X=Math.floor(x/8)-12;this.Z=Math.floor(z/8)-12
    this.heights.fill(NaN)
  }
  height(i,j){
    const k=(i-this.X)+(j-this.Z)*24
    let h=this.heights[k]
    if(Number.isNaN(h))this.heights[k]=h=this.city.height(i*8,j*8)
    return h
  }
  rest(x,z,a,k){
    const i=Math.floor(x*.125),j=Math.floor(z*.125)
    const u=x-i*8,v=z-j*8
    const h=this.height(i,j),H=this.height(i+1,j+1)
    const t=u>v?this.height(i+1,j):this.height(i,j+1)
    const sx=(u>v?t-h:H-t)*.125,sz=(u>v?H-t:t-h)*.125
    a[k+1]=h+u*sx+v*sz-.009
    a[k+8]=sx;a[k+9]=sz
  }
}
const limit=11264
function create(g){
  // Put all four corners in one indexed batch. On software renderers
  // thousands of two-triangle instances can dominate the frame time.
  const geo=new T.BufferGeometry()
  // Reverse the distance-ordered bands for stable back-to-front blending.
  const index=new Uint16Array(limit*6)
  for(let n=0;n<limit;n++){
    const i=(limit-1-n)*4,j=n*6
    index[j]=i;index[j+1]=i+1;index[j+2]=i+2
    index[j+3]=i+1;index[j+4]=i+3;index[j+5]=i+2
  }
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.setDrawRange(0,0)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),1)
  const stream=new T.InterleavedBuffer(new Float32Array(stride*limit*4),stride)
  stream.setUsage(T.DynamicDrawUsage)
  for(const [name,index] of [['point',0],['stem',4],['terrain',8]])
    geo.setAttribute(name,new T.InterleavedBufferAttribute(stream,4,index))
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:g.uniforms,vertexShader:vertex,fragmentShader:fragment,
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false
  }))
  mesh.visible=mesh.frustumCulled=false;mesh.renderOrder=5
  mesh.userData.close=true
  geo.setDrawRange(0,0)
  g.scene.add(mesh)
  return mesh
}
export class Lawn{
  count=0
  pool=new Float32Array(stride*capacity)
  surface=new Ground()
  cached=new Map()
  eye=new T.Vector3()
  turn=new T.Quaternion()
  frustum=new T.Frustum()
  matrix=new T.Matrix4()
  constructor(city,g){
    this.g=g;this.city=this.surface.city=city
    this.mesh=create(g)
    g.lawn=this
  }
  clear(){
    this.mesh.geometry.setDrawRange(0,0)
    this.count=0
    this.mesh.visible=false
    this.cached.clear()
    this.last=this.ready=null
  }
  update(cells,p,force){
    if(p.alt>14){this.clear();return}
    const q=this.g.qualityIndex
    if(!force&&this.last&&this.last.q===q&&(p.x-this.last.x)**2+(p.z-this.last.z)**2<3.27**2)return
    this.last={x:p.x,z:p.z,q}
    const reach=[.56,1,1.26][q],R=Math.ceil(bands[0][0]*reach+4.23)
    const a=this.pool,ground=this.surface
    const u=Math.floor(p.x),v=Math.floor(p.z)
    const map=this.cached
    ground.reset(u,v);map.clear()
    for(const [key,c] of cells.entries())if(c.habitat){
      const [x,z]=key.split(':').map(Number)
      if(Math.abs(x*192-u)<=97+R&&Math.abs(z*192-v)<=97+R)map.set(x*4096+z,c.habitat)
    }
    const rings=ringOffsets()
    let k=0
    if(map.size)for(let s=0;s<rings.length&&k<a.length;s+=3){
      const d2=rings[s]
      if(d2>=R*R)break
      const x=u+rings[s+1],z=v+rings[s+2]
      const i=Math.round(x/192),j=Math.round(z/192)
      const habitat=map.get(i*4096+j)
      if(!habitat)continue
      const at=(x-i*192+96)*2+(z-j*192+96)*768
      if(!vegetation(habitat[at])&&!vegetation(habitat[at+385])&&
         !vegetation(habitat[at+1])&&!vegetation(habitat[at+384]))continue
      const seed=hash(x*497393+z*7253)
      const fertility=clamp(this.city.vegetation(x,z),0,1)
      const area=hash(Math.floor(x*.188)*699+Math.floor(z*.188)*5791)*rng
      const vigour=clamp(.24+.457*fertility+.181*area+.188*(seed*rng),.276,1)
      for(let b=0;b<bands.length;b++){
        const band=bands[b]
        const radius=band[0]*(b<2?reach:b===2?.62+.38*reach:1)
        if((radius+4.4)**2<d2)break
        const enter=band[1]*(b<2?reach:b===2?.62+.38*reach:1)
        if(d2<(Math.max(0,enter*.56-4.1))**2)continue
        const code=hash(seed+b*70471)
        const n=Math.floor(density[q][b]+code*rng)
        for(let l=0;l<n&&k<a.length;l++){
          const r=hash(code+l*139+19),w=hash(r),m=hash(w)
          const dx=(r&65535)/65536,dz=(r>>>16)/65536
          const root=habitat[at+(dx>.5?1:0)+(dz>.5?384:0)]
          if(!vegetation(root)||root&Land.tall)continue
          const X=x+dx,Z=z+dz
          const soil=root&15,edge=!!(root&Land.edge)
          const wood=soil===Land.wood,lip=soil===Land.margin
          const keep=(wood?.647:lip?.186:.981)*(.471+.805*vigour)
          if((m&65535)/65536>keep||edge&&b<2)continue
          const scale=(root&Land.short?.623:lip?.667:wood?.914:1)*(.496+.731*vigour)
          const width=(.712+.594*(w&65535)/65536)*(edge?.544:1)
          a[k]=X;a[k+2]=Z
          ground.rest(X,Z,a,k)
          a[k+3]=band[3]*scale*(.622+.801*(m>>>16)/65536)
          a[k+4]=band[2]*width
          a[k+5]=TAU*(w>>>16)/65536
          a[k+6]=(r>>>5)&7
          a[k+7]=(.842+.226*(w>>3&511)/511+.117*area)*(wood?.829:1.014)
          a[k+10]=enter*(.852+.251*(m&511)/511)
          a[k+11]=radius*(.875+.125*(m>>4&511)/511)
          k+=stride
        }
      }
    }
    this.count=k/stride
    this.ready=false
    if(!k)this.mesh.visible=false
  }
  focus(cam){
    if(!this.count)return
    if(this.ready&&this.aspect===cam.aspect&&this.fov===cam.fov&&
      this.eye.distanceToSquared(cam.position)<.31**2&&Math.abs(this.turn.dot(cam.quaternion))>.99971)return
    this.ready=true;this.aspect=cam.aspect;this.fov=cam.fov
    this.eye.copy(cam.position);this.turn.copy(cam.quaternion)
    cam.updateMatrixWorld()
    this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const planes=this.frustum.setFromProjectionMatrix(this.matrix).planes
    const geo=this.mesh.geometry,stream=geo.attributes.point.data
    const a=this.pool,out=stream.array
    let write=0
    scan:for(let k=0;k<this.count*stride;k+=stride){
      const x=a[k],y=a[k+1],z=a[k+2]
      const margin=a[k+4]*.564+.621
      const dx=x-this.eye.x,dz=z-this.eye.z,dy=y-this.eye.y
      const d2=dx*dx+dy*dy+dz*dz
      if(d2>(a[k+11]+.67)**2||d2<(a[k+10]*.561-.41)**2)continue
      for(let i=0;i<6;i++){
        const p=planes[i],n=p.normal
        if(n.x*x+n.y*y+n.z*z+p.constant< -margin)continue scan
      }
      for(let j=0;j<4;j++)for(let i=0;i<stride;i++)out[write++]=a[k+i]
      if(write===out.length)break
    }
    const count=write/(stride*4)*6
    geo.setDrawRange(limit*6-count,count)
    this.mesh.visible=write>0
    if(write){
      stream.clearUpdateRanges();stream.addUpdateRange(0,write);stream.needsUpdate=true
    }
  }
}
