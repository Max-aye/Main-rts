import {sharedReplica} from './mirror-geometry.js'
import * as T from 'three'
import {worldVert} from './shaders.js'
import {replica} from './glass-surface.js'

// Index only surfaces large enough to show in a reduced reflection. The
// underlying vertex buffer belongs to the city cell and is never duplicated.
// Both geometries are released together when that cell leaves the world.
export function mirrorGeometry(source){
  const pos=source.attributes.position.data.array
  const style=source.attributes.style.array
  const original=source.index.array
  const spans=new original.constructor(original.length)
  let count=0
  for(let i=0;i<original.length;i+=3){
    const a=original[i]*8,b=original[i+1]*8,c=original[i+2]*8
    const m=style[(a>>1)+3]
    if(m===26||m===49||m===29||m===21||m===17||m===31||m>=71&&m<=77)continue
    const x=pos[a]-pos[b],y=pos[a+1]-pos[b+1],z=pos[a+2]-pos[b+2]
    const tx=pos[c]-pos[b],ty=pos[c+1]-pos[b+1],tz=pos[c+2]-pos[b+2]
    const u=y*tz-z*ty,v=z*tx-x*tz,w=x*ty-y*tx
    if(u*u+v*v+w*w<.042&&m!==9)continue
    spans[count++]=original[i]
    spans[count++]=original[i+1]
    spans[count++]=original[i+2]
  }
  const geo=new T.BufferGeometry()
  geo.attributes={...source.attributes}
  geo.setIndex(new T.BufferAttribute(spans.slice(0,count),1))
  geo.boundingSphere=source.boundingSphere
  return geo
}
export function registerPane(out,f,t,y,d,w,h,m){
  if(w<.49||h<.72||!((m>=6&&m<=8)||m===30||m===53||m===54||m===88))return
  const x=f.x+f.u*t-f.v*d,z=f.z+f.v*t+f.u*d
  out.push({x,y:y+h*.5,z,nx:-f.v,nz:f.u,plane:z*f.u-x*f.v,size:Math.min(3.2,Math.sqrt(w*h))*(m===8?1.87:1)})
}
// The score softly favours the same facade across adjacent panes. A corner
// only switches sides when its other wall becomes clearly more prominent.
export function chooseFacade(cells,eye,dir,previous,aspect){
  let best=null,score=.006
  const scale=1/Math.max(.85,aspect)
  for(const [cell] of cells){
    if(!cell.glazing?.length||Math.abs(cell.x-eye.x)>138||Math.abs(cell.z-eye.z)>138)continue
    for(const pane of cell.glazing){
      const dx=pane.x-eye.x,dz=pane.z-eye.z,dy=pane.y-eye.y
      const d2=dx*dx+dz*dz+dy*dy
      if(d2>1024)continue
      const depth=dx*dir.x+dy*dir.y+dz*dir.z
      const along=-dx*pane.nx-dz*pane.nz
      if(depth<.05||along<.08||depth*depth<d2*.104)continue
      const gap=Math.max(0,Math.abs(dx*dir.z-dz*dir.x)-pane.size*.43)
      if(gap*scale>depth*.659||Math.abs(dy-depth*dir.y)>depth*.7+pane.size*.48)continue
      let v=pane.size*(.4+along/Math.sqrt(d2))/(2+.14*d2+gap*gap*.86)
      if(previous&&Math.abs(previous.plane-pane.plane)<.39&&previous.nx*pane.nx+previous.nz*pane.nz>.999)v*=1.33
      if(v>score){best=pane;score=v}
    }
  }
  return best
}
export class Glazing{
  cam=new T.PerspectiveCamera()
  scene=new T.Scene()
  entries=new Map()
  p=new T.Vector3()
  dir=new T.Vector3()
  norm=new T.Vector3()
  last=-Infinity
  clear=new T.Color()
  rotation=new T.Quaternion()
  trees=[]
  constructor(g){
    this.g=g
    this.rt=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
    const u=g.uniforms
    u.frontagePlane={value:new T.Vector4(0,0,0,0)}
    u.frontageVP={value:new T.Matrix4()}
    u.frontageTex={value:this.rt.texture}
    this.material=new T.ShaderMaterial({vertexShader:worldVert,fragmentShader:replica,side:T.DoubleSide,uniforms:u})
  }
  add(cell,mesh,floor){
    if(this.g.qualityIndex===0||cell.lod>1)return
    this.entries.set(cell,{mesh,floor})
  }
  forget(cell){
    const slot=this.entries.get(cell)
    if(!slot)return
    if(slot.walls){
      this.scene.remove(slot.walls,slot.ground)
      slot.ground.material.dispose()
    }
    this.entries.delete(cell)
    if(cell.glazing?.includes(this.pane)){this.pane=null;this.last=-Infinity}
  }
  setup(){
    const rt=this.rt,g=this.g,cam=this.cam
    const size=g.qualityIndex===2?614:424
    const aspect=T.MathUtils.clamp(g.camera.aspect,.79,2.4)
    rt.setSize(Math.min(size,Math.round(size*aspect)),Math.min(size,Math.round(size/aspect)))
    cam.aspect=aspect;cam.near=.095;cam.far=231
    // Overscan lets the viewer turn without exposing stale edges.
    cam.fov=Math.min(125,g.camera.fov+22)
    cam.updateProjectionMatrix()
    if(!this.trees.length){
      for(const src of g.trees.groups.slice(10)){
        const tree=new T.InstancedMesh(src.geometry,this.material,1152)
        tree.frustumCulled=false;tree.renderOrder=2
        this.scene.add(tree);this.trees.push(tree)
      }
    }
  }
  populate(all=false){
    const g=this.g,p=g.camera.position
    for(const [cell,slot] of this.entries){
      const active=Math.abs(cell.x-p.x)<267&&Math.abs(cell.z-p.z)<267
      if(!slot.walls&&active){
        const {layoutTex,aoTex}=slot.floor.material.uniforms
        const ground=new T.ShaderMaterial({vertexShader:worldVert,fragmentShader:replica,defines:{GROUND:1},
          side:T.DoubleSide,uniforms:{...g.uniforms,layoutTex,aoTex}})
        slot.ground=new T.Mesh(slot.floor.geometry,ground)
        slot.walls=new T.Mesh(sharedReplica(slot.mesh.geometry,mirrorGeometry),this.material)
        slot.ground.matrixAutoUpdate=slot.walls.matrixAutoUpdate=false
        this.scene.add(slot.ground,slot.walls)
      }
      if(slot.walls)slot.walls.visible=slot.ground.visible=active
    }
    for(const tree of this.trees)tree.count=0
    const mat=new T.Matrix4(),color=new T.Color(),normal=this.norm
    for(const t of g.trees.points){
      const {x,y,z,a,k,scale,wide,tone}=t
      if((x-p.x)**2+(z-p.z)**2>198**2||!all&&normal.x*x+normal.z*z<this.pane.plane-5)continue
      const tree=this.trees[k]
      if(tree.count>=tree.instanceMatrix.count)continue
      const w=scale*wide*(k===4?.55:1)
      mat.makeScale(a>Math.PI?-w:w,scale*(k===4?.62:1),w)
      mat.setPosition(x,y,z)
      tree.setMatrixAt(tree.count,mat)
      tree.setColorAt(tree.count++,color.setRGB(1.02*tone,.94*tone,.93*tone))
    }
    for(const tree of this.trees){
      tree.visible=tree.count>0
      if(tree.visible){tree.instanceMatrix.needsUpdate=true;tree.instanceColor.needsUpdate=true}
    }
  }
  draw(t,alt,dirty){
    const g=this.g,{renderer:r,camera,uniforms:u}=g,plane=u.frontagePlane.value
    plane.w=0
    if(!g.qualityIndex||alt>17||!g.trees)return
    const p=camera.position,q=camera.quaternion
    const dir=camera.getWorldDirection(this.dir)
    const pane=chooseFacade(this.entries,p,dir,this.pane,camera.aspect)
    if(!pane)return
    const fresh=!this.pane||Math.abs(this.pane.plane-pane.plane)>.38||this.pane.nx*pane.nx+this.pane.nz*pane.nz<.9998
    const changed=fresh||dirty||this.mode!==g.mode||this.index!==g.qualityIndex||this.fov!==camera.fov||this.aspect!==camera.aspect
    const dx=p.x-pane.x,dz=p.z-pane.z
    const fade=1-T.MathUtils.smoothstep(dx*dx+dz*dz,17**2,32**2)
    if(!changed){
      plane.w=fade
      const angle=1-Math.abs(q.dot(this.rotation))
      if(angle<.0032&&p.distanceToSquared(this.p)<.22**2)return
      if(!g.cpu&&t-this.last<.091&&angle<.0085)return
    }
    this.pane=pane;this.last=t;this.mode=g.mode;this.index=g.qualityIndex
    this.fov=camera.fov;this.aspect=camera.aspect
    this.p.copy(p);this.rotation.copy(q)
    const cam=this.cam,n=this.norm.set(pane.nx,0,pane.nz)
    this.setup()
    cam.position.copy(p).addScaledVector(n,-2*(n.dot(p)-pane.plane))
    cam.up.set(0,1,0).applyQuaternion(q).reflect(n)
    cam.lookAt(dir.reflect(n).add(cam.position))
    cam.updateMatrixWorld()
    plane.set(n.x,n.z,pane.plane,fade)
    u.frontageVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.populate()
    const old=r.getRenderTarget(),alpha=r.getClearAlpha(),original=r.getClearColor(this.clear)
    try{
      r.setRenderTarget(this.rt);r.setClearColor(0,0)
      r.render(this.scene,cam)
    }finally{
      r.setRenderTarget(old);r.setClearColor(original,alpha)
    }
  }
}
