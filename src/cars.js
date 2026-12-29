import * as T from 'three'
import {hash} from './geo.js'
import {Shell} from './coachwork.js'
import {fleet} from './fleet.js'
import {bodyShape,lowerBody} from './car-body.js'
import {cabinShape,cabin,interior} from './car-cabin.js'
import {optics} from './car-optics.js'
import {coach} from './bus.js'
import {outerTrim} from './car-trim.js'
import {wheels} from './car-wheels.js'
import {StreetProbe} from './car-reflection.js'
import {bodyMaterial} from './car-finish.js'

export function vehicleModel(type,level=0){
  const c=fleet[type],body=new Shell(level),glass=body.near?new Shell(0):body
  const b=bodyShape(c),k=cabinShape(b)
  lowerBody(b,body)
  cabin(k,body,glass)
  interior(k,body)
  wheels(c,body)
  optics(b,k,body)
  outerTrim(b,k,body)
  coach(k,body,glass)
  return [body.geometry(),...(body.near?[glass.geometry()]:[])]
}

function batch(geo,m,capacity){
  const mesh=new T.InstancedMesh(geo,m,capacity)
  mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
  mesh.setColorAt(0,new T.Color(1,1,1))
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for(const name of ['travel','signature']){
    const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,a)
  }
  return mesh
}
export class Vehicles{
  batches=[]
  cache=[]
  materials=[]
  constructor(g){this.g=g;this.probe=new StreetProbe(g)}
  model(type,level){
    const id=type*3+level
    const base=this.materials[type]||=[]
    const meshes=vehicleModel(type,level).map((geo,i)=>{
      const m=base[i]||=bodyMaterial(this.g,fleet[type],i===1)
      const mesh=batch(geo,m,144)
      mesh.renderOrder=i===1?4:1
      if(!i&&level!==2){
        const small=this.cache[type*3+2]||this.model(type,2)
        this.g.actorShadows.add(mesh,small[0].geometry)
      }
      this.g.scene.add(mesh)
      this.batches.push(mesh)
      return mesh
    })
    return this.cache[id]=meshes
  }
  begin(){
    this.probe.near=false
    for(const m of this.batches)m.count=0
  }
  add(c,matrix,col,dist){
    const g=this.g
    if(dist<22**2)this.probe.near=true
    const k=c.type===4?1.45:1
    const near=(g.preview?5.8:[8.6,13,16][g.qualityIndex])*k
    const mid=(g.preview?18:[24,38,53][g.qualityIndex])*k
    const level=dist<near*near?0:dist<mid*mid?1:2
    const meshes=this.cache[c.type*3+level]||this.model(c.type,level)
    const id=c.id??=hash(Math.round(c.x*77)+Math.round(c.z*7133)+c.color)
    for(const m of meshes){
      const i=m.count++
      m.setMatrixAt(i,matrix);m.setColorAt(i,col)
      const {travel,signature}=m.geometry.attributes
      travel.setXYZW(i,c.spin??0,c.steer??0,c.brake??0,c.w||c.door?1+2*(c.door||0):0)
      signature.setXYZW(i,id%256,((id>>8)&255)/256+(c.signal===1?4:c.signal===-1?2:0),((id>>16)&255)/255,c.type===4?(c.service?.id??0):(id>>>24)/255)
    }
  }
  end(){
    for(const m of this.batches){
      m.visible=!!m.count
      if(m.visible)for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.travel,m.geometry.attributes.signature]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,m.count*a.itemSize)
        a.needsUpdate=true
      }
    }
  }
}
