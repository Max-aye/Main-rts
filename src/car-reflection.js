import * as T from 'three'

// One low-resolution cubemap per block, shared by every vehicle. The
// window reflection pass already slides reduced replicas of the actual
// street through memory. Reuse those buffers and the baked shadow map.
export class StreetProbe{
  near=false
  centre=new T.Vector4()
  clear=new T.Color()
  last=-Infinity
  constructor(g){
    this.g=g
    this.map={value:null}
    this.position={value:this.centre}
    g.streetProbe=this
  }
  draw(t,alt,dirty){
    const g=this.g,p=g.camera.position
    if(!g.qualityIndex||alt>14||!g.trees){this.centre.w=0;return}
    const distance=this.capture?p.distanceToSquared(this.capture.position):Infinity
    if(distance>24**2||g.mode!==this.mode||g.qualityIndex!==this.level)this.centre.w=0
    if(!this.near)return
    if(this.centre.w){
      if(distance<(g.cpu?14:7.6)**2&&!dirty||distance<2.1**2)return
      if(t-this.last<.39)return
    }
    const size=g.qualityIndex===2?192:128
    if(!this.capture){
      const target=new T.WebGLCubeRenderTarget(size,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
      this.capture=new T.CubeCamera(.11,191,target)
      this.map.value=target.texture
    }else if(this.capture.renderTarget.width!==size)this.capture.renderTarget.setSize(size,size)
    const {renderer:r,glass}=g
    const cam=this.capture,plane=g.uniforms.frontagePlane.value
    const saved=plane.clone()
    const old=r.getRenderTarget(),alpha=r.getClearAlpha(),original=r.getClearColor(this.clear)
    try{
      glass.setup()
      cam.position.copy(p)
      plane.set(0,0,-1,0)
      glass.populate(true)
      r.setClearColor(0,0)
      cam.update(r,glass.scene)
      this.centre.set(p.x,p.y,p.z,1)
      this.mode=g.mode;this.level=g.qualityIndex;this.last=t
    }finally{
      r.setRenderTarget(old);r.setClearColor(original,alpha);plane.copy(saved)
    }
  }
}
