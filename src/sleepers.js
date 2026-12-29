import * as T from 'three'
import {Batch,frame,M} from './mesh.js'

// Several parallel lines in a station yard used to duplicate the complete
// timber and fastener geometry thousands of times. Keep only the positions
// for each streamed cell. Two shared meshes follow the observer.
function timber(far){
  const b=new Batch(),u=frame(0,0),wood=0x5c5145
  if(far)b.flat(u,0,.104,0,2.52,.244,wood,M.tie)
  else{
    b.box(u,0,-.076,0,2.52,.18,.244,wood,M.tie,4)
    for(const d of [-.76,.76]){
      b.box(u,d,.104,0,.323,.039,.206,0x443832,M.oxidised,4)
      for(const s of [-1,1]){
        b.box(u,d+s*.102,.138,0,.067,.028,.068,0x624b3c,M.oxidised,4)
        b.column(d+s*.102,.166,0,.022,.021,0x554b41,M.oxidised,5,.021)
      }
    }
  }
  return b.geometry()
}
function bank(g,far){
  const mesh=new T.InstancedMesh(timber(far),g.solid,far?9320:1880)
  mesh.count=0;mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  if(!far)mesh.layers.enable(1)
  g.scene.add(mesh)
  return mesh
}
const transform=new T.Matrix4()
export class Sleepers{
  constructor(g){
    this.g=g
    this.near=bank(g,false);this.far=bank(g,true)
  }
  clear(){
    this.last=null
    this.far.visible=this.near.visible=false
    this.far.count=this.near.count=0
  }
  update(cells,p,force=false){
    if(!force&&this.last&&(p.x-this.last.x)**2+(p.z-this.last.z)**2+(p.alt-this.last.h)**2<5.4**2)return
    this.last={x:p.x,z:p.z,h:p.alt}
    const q=this.g.qualityIndex
    const radius=[69,113,139][q],detail=[13,26,34][q]
    this.near.count=this.far.count=0
    const height=p.alt**2
    for(const c of cells.values()){
      const a=c.ties
      if(!a)continue
      for(let i=0;i<a.length;i+=7){
        const x=a[i],z=a[i+2]
        const d=(x-p.x)**2+(z-p.z)**2+height
        if(d>radius*radius)continue
        const batch=d<detail*detail&&this.near.count<this.near.instanceMatrix.count?this.near:this.far
        if(batch.count===batch.instanceMatrix.count)continue
        const u=a[i+3],v=a[i+4]
        transform.set(-v,0,-u,x,a[i+5],1,-a[i+6],a[i+1],u,0,-v,z,0,0,0,1)
        batch.setMatrixAt(batch.count++,transform)
      }
    }
    for(const batch of [this.far,this.near]){
      batch.visible=batch.count>0
      if(!batch.count)continue
      batch.instanceMatrix.clearUpdateRanges()
      batch.instanceMatrix.addUpdateRange(0,batch.count*16)
      batch.instanceMatrix.needsUpdate=true
    }
  }
}
