import * as T from 'three'

// Partition each instanced patch in place. The front range goes to the GPU,
// the tail remains available when the camera turns. No allocation, sorting,
// or binding new buffers for individual plants.
function partition(mesh,planes,view){
  let count=0,first=-1,last=-1
  const mat=mesh.instanceMatrix,color=mesh.instanceColor
  const a=mat.array,c=color.array,n=mesh.userData.patchTotal
  for(let k=0;k<n;k++){
    const i=k*16,x=a[i+12],y=a[i+13],z=a[i+14]
    const range=Math.abs(x-view.x)+Math.abs(y-view.y)+Math.abs(z-view.z)
    const extent=Math.max(Math.abs(a[i])+Math.abs(a[i+2]),Math.abs(a[i+8])+Math.abs(a[i+10]))
    // Include both the full bend of the tallest stem and enough slack to
    // reuse the result after 2 degrees of rotation or half a metre of travel.
    const r=.71+.051*range+1.471*extent+Math.abs(a[i+5])*1.34
    let visible=true
    for(let j=0;j<6;j++){
      const p=planes[j],d=p.normal
      if(d.x*x+d.y*y+d.z*z+p.constant < -r){visible=false;break}
    }
    if(!visible)continue
    if(count!==k){
      if(first===-1)first=count
      last=k
      const t=16*count
      for(let j=0;j<16;j++){const v=a[t+j];a[t+j]=a[i+j];a[i+j]=v}
      const u=count*3,w=k*3
      for(let j=0;j<3;j++){const v=c[u+j];c[u+j]=c[w+j];c[w+j]=v}
    }
    count++
  }
  mesh.count=count
  // Only the visible prefix is used in this draw, but the quick movement
  // path may inspect the original set on its next frame.
  if(first!==-1)for(const attr of [mat,color]){
    if(attr.updateRanges.length){
      first=0;last=n-1
      attr.clearUpdateRanges()
    }
    attr.addUpdateRange(first*attr.itemSize,(last-first+1)*attr.itemSize)
    attr.needsUpdate=true
  }
}

export class PatchView{
  constructor(meshes){
    this.meshes=meshes
    this.frustum=new T.Frustum()
    this.projection=new T.Matrix4()
    this.eye=new T.Vector3()
    this.rot=new T.Quaternion()
    this.capture()
  }
  capture(){
    for(const mesh of this.meshes)mesh.userData.patchTotal=mesh.count
    this.active=false
  }
  all(){
    if(!this.active)return
    for(const mesh of this.meshes)mesh.count=mesh.userData.patchTotal
    this.active=false
  }
  focus(cam){
    if(this.active&&this.fov===cam.fov&&this.aspect===cam.aspect&&
      this.eye.distanceToSquared(cam.position)<.49**2&&Math.abs(this.rot.dot(cam.quaternion))>.99985)return
    this.active=true
    this.fov=cam.fov;this.aspect=cam.aspect
    this.rot.copy(cam.quaternion);this.eye.copy(cam.position)
    cam.updateMatrixWorld()
    this.projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projection)
    for(const mesh of this.meshes){
      if(mesh.userData.patchTotal<36)continue
      partition(mesh,this.frustum.planes,this.eye)
    }
  }
}
