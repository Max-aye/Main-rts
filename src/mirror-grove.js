import * as T from 'three'
import {Batch} from './mesh.js'

// Water sees only a coarse version of the crown silhouettes. Share the
// existing cutout geometry, atlas and species with the main tree renderer.
export class MirrorGrove{
  constructor(g,mat){
    this.matrix=new T.Matrix4()
    this.color=new T.Color()
    this.groups=g.trees.groups.slice(10).map(main=>{
      const mesh=new T.InstancedMesh(main.geometry,mat,1330)
      mesh.userData.mirrorOnly=true
      mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.setColorAt(0,this.color)
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.layers.set(2);g.scene.add(mesh)
      return mesh
    })
  }
  update(points,p,level,quality){
    const span=[107,191,243][quality]
    const range2=span*span
    const m=this.matrix,c=this.color
    for(const group of this.groups)group.count=0
    for(const tree of points){
      const {x,y,z,k,a,scale,tone,wide}=tree
      const d=(p.x-x)**2+(p.z-z)**2
      if(y<level-6||d>range2||tree.low&&d>36*36)continue
      const mesh=this.groups[tree.pine?5:k]
      if(mesh.count>=mesh.instanceMatrix.count)continue
      const w=scale*wide*(k===4?.55:1)
      m.makeScale(a>3.14?-w:w,scale*(k===4?.62:1),w)
      m.setPosition(x,y,z)
      mesh.setMatrixAt(mesh.count,m)
      mesh.setColorAt(mesh.count++,c.setRGB(tone*1.02,tone*.94,tone*.93))
    }
    for(const mesh of this.groups){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
        a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true
      }
    }
  }
}
// Small bank proxy in the water-only pass. The interpolated water flag
// leaves the water itself out, even where an estuary bed has a slight slope.
export function bankProxy(city,data,pixel,mat,lod){
  const b=new Batch(),n=lod===0?32:16,step=192/n
  let dry=0
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=data.x-96+i*step,z=data.z-96+j*step
    const code=pixel(x-(i===n?.06:0),z-(j===n?.06:0))
    const water=(code&255)>213&&(code>>>8&255)<32&&(code>>>16)<29
    if(!water)dry++
    const hard=(code>>>8&255)>78||(code>>>16)>78
    const col=hard?0x807d72:(code&255)>110?0x8c7c69:0x5d633e
    b.vertex([x,city.height(x,z)-.072,z],[0,1,0],col,98,water?1:0,hard?.154:.672)
    if(i&&j){
      const end=b.count-1
      b.i.push(end-n-2,end-1,end,end-n-2,end,end-n-1)
    }
  }
  if(!dry)return null
  const mesh=b.mesh(mat)
  mesh.userData.mirrorOnly=true;mesh.layers.set(2)
  return mesh
}
