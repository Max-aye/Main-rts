import * as T from 'three'
import {groveTile} from './grove-grid.js'
import {canopyFragment,canopyVertex} from './grove-material.js'

function canopyMesh(g,range){
  // Vertex pulling avoids tens of thousands of tiny instanced draws on
  // software drivers. Four floats describe both triangles of one crown.
  const shape=new T.BufferGeometry()
  shape.setDrawRange(0,0)
  shape.boundingSphere=new T.Sphere(new T.Vector3(),1)
  const texture=new T.DataTexture(new Float32Array(73728*4),256,288,T.RGBAFormat,T.FloatType)
  texture.magFilter=texture.minFilter=T.NearestFilter
  texture.generateMipmaps=false
  texture.needsUpdate=true
  const mesh=new T.Mesh(shape,new T.ShaderMaterial({
    uniforms:{...g.uniforms,grovePixels:{value:texture},groveDistance:{value:range}},vertexShader:canopyVertex,fragmentShader:canopyFragment,
    side:T.DoubleSide
  }))
  mesh.frustumCulled=false
  mesh.matrixAutoUpdate=false
  mesh.visible=false
  mesh.renderOrder=4
  mesh.userData.airForest=true
  return mesh
}

// Compact the visible 192m blocks into a single draw. No camera movement
// requires sorting individual trees, or allocating one THREE.Matrix per tree.
export class DistantTrees {
  tiles=new Map()
  pyramid=new T.Frustum()
  matrix=new T.Matrix4()
  distance=new T.Vector2()
  bins=Array.from({length:24},()=>[])
  selected=[]
  count=0
  limit=0
  constructor(city,g){
    this.g=g;this.city=city
    this.mesh=canopyMesh(g,this.distance)
    g.scene.add(this.mesh)
  }
  clear(){
    this.tiles.clear()
    this.selected.length=0
    for(const bin of this.bins)bin.length=0
    this.mesh.visible=false
    this.mesh.geometry.setDrawRange(0,0)
    this.count=0
  }
  add(x,z,span,key){
    const groups=groveTile(this.city,x,z,span)
    if(groups.length)this.tiles.set(key,groups)
  }
  focus(cam,alt,quick=false){
    const q=this.g.qualityIndex
    const radius=this.g.quality.radius+Math.min(290,alt*1.4)
    const inner=quick?192+Math.min(64,alt*.327):radius*(1.-Math.min(.18,alt*.0016))
    const outer=quick?Math.min(1970,this.limit):this.limit
    this.distance.set(inner,outer)
    const {x,z}=cam.position
    const view=this.pyramid.setFromProjectionMatrix(this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    const low=Math.max(0,inner-266)**2,high=(outer+162)**2
    for(const bin of this.bins)bin.length=0
    for(const batch of this.tiles.values())for(const item of batch){
      const d=(item.x-x)**2+(item.z-z)**2
      if(d<low||d>high||!view.intersectsBox(item.rect))continue
      this.bins[Math.floor(Math.sqrt(d)/256)].push(item)
    }
    const geo=this.mesh.geometry,pixels=this.mesh.material.uniforms.grovePixels.value
    const cap=(quick?9512:q===0?21504:q===1?47616:73728)*4
    let at=0,idx=0,first=-1
    outerLoop:for(const bin of this.bins)for(const item of bin){
      if(at+item.data.length>cap)break outerLoop
      if(first===-1&&this.selected[idx]!==item)first=at
      if(first!==-1){
        pixels.image.data.set(item.data,at)
        this.selected[idx]=item
      }
      at+=item.data.length
      idx++
    }
    this.selected.length=idx
    if(first!==-1){
      pixels.needsUpdate=true
    }
    this.mesh.visible=at>0
    this.count=at/4
    geo.setDrawRange(0,this.count*6)
  }
}
