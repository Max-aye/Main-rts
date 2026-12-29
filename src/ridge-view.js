import * as T from 'three'

// Group the triangles into 16 x 16 blocks. All locations use the same local
// index table. Only the compacted, visible prefix is uploaded after a change.
const layouts=new Map()
function layout(n,size,stride){
  const key=n+':'+stride
  if(layouts.has(key))return layouts.get(key)
  const indices=new Uint16Array(((n-1)/stride)**2*6)
  let t=0
  for(let z=0;z<n-1;z+=size)for(let x=0;x<n-1;x+=size){
    for(let j=z;j<z+size;j+=stride)for(let i=x;i<x+size;i+=stride){
      const a=j*n+i,b=a+n*stride
      indices[t++]=a;indices[t++]=b;indices[t++]=b+stride
      indices[t++]=a;indices[t++]=b+stride;indices[t++]=a+stride
    }
  }
  layouts.set(key,indices)
  return indices
}
function blocks(p,n,size){
  const boxes=[]
  const v=new T.Vector3()
  for(let z=0;z<n-1;z+=size)for(let x=0;x<n-1;x+=size){
    const bounds=new T.Box3()
    for(let j=z;j<=z+size;j++)for(let i=x;i<=x+size;i++){
      bounds.expandByPoint(v.fromBufferAttribute(p,j*n+i))
    }
    boxes.push(bounds.expandByScalar(.6))
  }
  return boxes
}

function variant(geo,n,size,stride,count){
  const src=layout(n,size,stride)
  if(stride!==1)geo.setIndex(new T.BufferAttribute(new Uint16Array(src.length),1))
  geo.index.setUsage(T.DynamicDrawUsage)
  return {geo,src,shown:new Int8Array(count).fill(-1),length:src.length/count}
}
export class RidgeView{
  frustum=new T.Frustum()
  matrix=new T.Matrix4()
  constructor(geo){
    const size=12,n=Math.round(Math.sqrt(geo.attributes.position.count))
    this.blocks=blocks(geo.attributes.position,n,size)
    this.full=variant(geo,n,size,1,this.blocks.length)
    const proxy=new T.BufferGeometry()
    proxy.attributes={...geo.attributes}
    proxy.boundingSphere=geo.boundingSphere
    this.quick=variant(proxy,n,size,3,this.blocks.length)
    geo.addEventListener('dispose',()=>proxy.dispose())
  }
  select(camera,fast=false){
    const {geo,shown,src,length}=fast?this.quick:this.full
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const v=this.frustum.setFromProjectionMatrix(this.matrix)
    let changed=false
    for(let i=0;i<shown.length;i++){
      const on=v.intersectsBox(this.blocks[i])?1:0
      if(on!==shown[i]){
        shown[i]=on
        changed=true
      }
    }
    if(!changed)return geo
    const ix=geo.index
    let at=0,start=-1
    for(let i=0;i<=shown.length;i++){
      if(shown[i]){if(start<0)start=i}
      else if(start!==-1){
        ix.array.set(src.subarray(start*length,i*length),at)
        at+=(i-start)*length;start=-1
      }
    }
    ix.clearUpdateRanges()
    if(at>0){ix.addUpdateRange(0,at);ix.needsUpdate=true}
    geo.setDrawRange(0,at)
    return geo
  }
}
