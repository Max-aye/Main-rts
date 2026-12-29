import * as T from 'three'

// Only the selected indices are new. Water and shop windows share these
// meshes, and the original city buffer owns the lifetime of every index set.
const replicas=new WeakMap()
export function sharedReplica(source,create){
  let item=replicas.get(source)
  if(!item){
    item=create(source)
    replicas.set(source,item)
    source.addEventListener('dispose',()=>{
      item.dispose()
      replicas.delete(source)
    })
  }
  return item
}
export function attachMirror(source,material,create){
  const copy=new T.Mesh(sharedReplica(source.geometry,create),material)
  copy.matrixAutoUpdate=false;copy.userData.mirrorOnly=true
  copy.layers.set(2)
  source.add(copy)
}
export function landscapeIndices(source){
  const n=Math.round(Math.sqrt(source.attributes.position.count))
  const geo=new T.BufferGeometry(),indices=[]
  geo.attributes={...source.attributes}
  for(let j=2;j<n;j+=2)for(let i=2;i<n;i+=2){
    const k=j*n+i
    indices.push(k-2*n-2,k-2,k,k-2*n-2,k,k-2*n)
  }
  geo.setIndex(indices);geo.boundingSphere=source.boundingSphere
  return geo
}
