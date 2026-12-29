import * as T from 'three'
import {area} from './geo.js'

export const atlasWidth=4608
const half=atlasWidth/2
// Project each closed footprint and the swept lee walls into one mask.
// Normalise the winding first so the silhouettes of two blocks add up.
export function shadowOutline(path,o,sx,sz){
  const ring=o.rings[0],n=ring.length
  const dx=sx*o.h,dz=sz*o.h
  const sign=area(ring)>0?2:-2
  path.moveTo(ring[0]+dx,ring[1]+dz)
  for(let a=1,i=sign>0?2:n-2;a<n/2;i+=sign,a++)path.lineTo(ring[i]+dx,ring[i+1]+dz)
  path.closePath()
  let x=ring[0],z=ring[1]
  for(let a=1,i=sign>0?2:n-2;a<=n/2;i+=sign,a++){
    const j=a===n/2?0:i
    const u=ring[j],v=ring[j+1]
    if((u-x)*dz-(v-z)*dx<0){
      path.moveTo(x,z);path.lineTo(x+dx,z+dz);path.lineTo(u+dx,v+dz);path.lineTo(u,v);path.closePath()
    }
    x=u;z=v
  }
}
function streets(c,city,x,z){
  const byWidth=new Map()
  for(const l of city.lines.query(x,z,half+16)){
    if(l.k<2||l.k>7||l.flags&2)continue
    const w=l.k===7?-5:Math.min(32,Math.max(3,Math.round(l.w)))
    let p=byWidth.get(w)
    if(!p)byWidth.set(w,p=new Path2D())
    p.moveTo(l.p[0],l.p[1])
    for(let i=2;i<l.p.length;i+=2)p.lineTo(l.p[i],l.p[i+1])
  }
  c.lineCap=c.lineJoin='round'
  for(const [w,p] of byWidth){
    c.strokeStyle=w<0?'#99ffff':'#ffffff'
    c.lineWidth=Math.abs(w)
    c.stroke(p)
  }
}
function trees(c,forest,x,z,u,v){
  const plumes=new Path2D()
  const t=u*.562,w=v*.562
  for(const block of forest.tiles.values())for(const cell of block){
    if(Math.abs(cell.x-x)>half+135||Math.abs(cell.z-z)>half+135)continue
    const a=cell.data
    for(let i=0;i<a.length;i+=4){
      const h=((a[i+3]>>7)&127)*.16
      const X=a[i],Z=a[i+2]
      plumes.moveTo(X+t*.317*h,Z+w*.317*h)
      plumes.lineTo(X+t*h,Z+w*h)
    }
  }
  c.strokeStyle='#ffccb4'
  c.lineWidth=7.6
  c.stroke(plumes)
}
function project(c,city,x,z,sun,forest){
  const sx=-sun.x/Math.max(.212,sun.y),sz=-sun.z/Math.max(.212,sun.y)
  const shadow=new Path2D()
  const buildings=city.buildings.query(x,z,half+190)
  for(const o of buildings){
    if(o.h<2||o.type==='canopy')continue
    shadowOutline(shadow,o,sx,sz)
  }
  c.globalCompositeOperation='multiply'
  trees(c,forest,x,z,sx,sz)
  c.fillStyle='#ff2bc1'
  c.fill(shadow)
  c.globalCompositeOperation='source-over'
}
// This mask only comes into use above rooftops. Recompute it when changing
// light or crossing a 768 m boundary, never each time the camera turns.
export class ValleyMap{
  constructor(city,g){this.city=city;this.g=g}
  create(size){
    const c=document.createElement('canvas')
    c.width=c.height=size
    const context=c.getContext('2d',{alpha:false,willReadFrequently:true})
    const t=new T.CanvasTexture(c)
    t.flipY=false
    t.generateMipmaps=true
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    const map=this.g.uniforms.valleyMap
    if(map.value)map.value.dispose()
    map.value=t
    this.size=size
    this.ctx=context
    this.key=null
  }
  update(cam,alt){
    const {g}=this,u=g.uniforms,patch=u.valleyFrame.value
    if(alt<16&&cam.position.y<65){patch.w=0;return}
    const size=[768,1280,1536][g.qualityIndex]
    if(this.size!==size)this.create(size)
    const x=Math.round(cam.position.x/768)*768,z=Math.round(cam.position.z/768)*768
    const key=x+':'+z+':'+g.mode
    patch.w=Math.min(1,Math.max(alt-16,cam.position.y-65)*.0616)
    if(this.key===key)return
    if(g.skyline.queue.length){
      // A partial grove is temporary. Keep the last complete atlas while
      // streaming across a boundary and rebuild after the final tile.
      if(!this.key)patch.w=0
      return
    }
    const c=this.ctx
    const scale=size/atlasWidth
    c.setTransform(scale,0,0,scale,(half-x)*scale,(half-z)*scale)
    c.fillStyle='#00ffff'
    c.fillRect(x-half-1,z-half-1,atlasWidth+2,atlasWidth+2)
    streets(c,this.city,x,z)
    project(c,this.city,x,z,u.sunDir.value,g.forest)
    u.valleyMap.value.needsUpdate=true
    patch.set(x-half,z-half,1/atlasWidth,patch.w)
    this.key=key
  }
}
