import {registerPane} from './glass.js'
import * as T from 'three'
import {Batch} from './mesh.js'

// Work on one cell at a time. Reuse typed scratch space for all neighbourhood
// geometry, and retain only an exact-sized copy of the part actually in use.
// A cell owns its final attributes; later builds may freely overwrite scratch.
function reserve(buffer,size){
  const next=new buffer.constructor(size)
  next.set(buffer)
  return next
}
class Indices {
  data=new Uint32Array(24576)
  length=0
  push(a,b,c,d,e,f){
    const i=this.length
    if(i+6>this.data.length)this.data=reserve(this.data,this.data.length*2)
    const v=this.data
    v[i]=a
    if(b===undefined){this.length=i+1;return}
    v[i+1]=b;v[i+2]=c
    if(d===undefined){this.length=i+3;return}
    v[i+3]=d;v[i+4]=e;v[i+5]=f
    this.length=i+6
  }
  splice(start){
    const end=this.length
    this.length=start
    return this.data.slice(start,end)
  }
  attribute(vertices){
    const Index=vertices>=65535?Uint32Array:Uint16Array
    return new T.BufferAttribute(new Index(this.data.subarray(0,this.length)),1)
  }
}

export class WorkBuffers {
  vertices=new Float32Array(8192*8)
  colors=new Uint8Array(8192*4)
  indices=new Indices()
}
export class CellBatch extends Batch {
  constructor(work){
    super()
    this.work=work
    this.v=work.vertices
    this.c=work.colors
    this.i=work.indices
    this.i.length=0
    this.used=0
  }
  get count(){return this.used}
  face(f,t,y,d,w,h,c,m=0,uv=null,top=null){
    if(this.glazing)registerPane(this.glazing,f,t,y,d,w,h,m)
    super.face(f,t,y,d,w,h,c,m,uv,top)
  }
  vertex(p,n,c,m,u=0,v=0){
    const k=this.used++,a=k*8,b=k*4
    if(a>=this.v.length){
      this.v=this.work.vertices=reserve(this.v,2*this.v.length)
      this.c=this.work.colors=reserve(this.c,2*this.c.length)
    }
    const pos=this.v,col=this.c
    pos[a]=p[0];pos[a+1]=p[1];pos[a+2]=p[2]
    pos[a+3]=n[0];pos[a+4]=n[1];pos[a+5]=n[2]
    pos[a+6]=u;pos[a+7]=v
    col[b]=c>>16;col[b+1]=c>>8;col[b+2]=c;col[b+3]=m
  }
  geometry(){
    const geo=new T.BufferGeometry()
    const buffer=new T.InterleavedBuffer(this.v.slice(0,this.used*8),8)
    geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
    geo.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3))
    geo.setAttribute('uv',new T.InterleavedBufferAttribute(buffer,2,6))
    geo.setAttribute('style',new T.BufferAttribute(this.c.slice(0,this.used*4),4,false))
    geo.setIndex(this.i.attribute(this.used))
    geo.computeBoundingSphere()
    return geo
  }
}
