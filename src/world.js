import {theatreGround} from './theatre-square.js'
import {squareBasins} from './square-basins.js'
import {labourStele} from './stele.js'
import {flowerbeds} from './flowerbeds.js'
import {courtyardFurniture} from './station-square.js'
import {stationFountain} from './station-well.js'
import {besideStation} from './station-frame.js'
import {lakeDatum} from './basins.js'
import {strandAnchors} from './strand.js'
import {attachMirror} from './mirror-geometry.js'
import {mirrorGeometry} from './glass.js'
import {bankProxy} from './mirror-grove.js'
import {recreation} from './river-sport.js'
import {tiers} from './terraces.js'
import {engineeredEdge} from './quayside.js'
import {rootBed,markRoots} from './root-beds.js'
import {Sleepers} from './sleepers.js'
import {CellBatch,WorkBuffers} from './stream-buffer.js'
import {pierce} from './passages.js'
import {Raycaster} from 'three'
import {frontage} from './frontage.js'
import {wharf} from './river.js'
import {memorials} from './memorials.js'
import {AmurBridge} from './bridge.js'
import {lightGround,NightLights} from './lighting.js'
import {Meadow} from './meadow.js'
import {Obstacles} from './contacts.js'
import {People} from './people.js'
import {Horizon} from './horizon.js'
import {Traffic} from './traffic.js'
import {streetDetails} from './streets.js'
import {Trees,grow} from './trees.js'
import {Batch} from './mesh.js'
import {building,roofSurface} from './buildings.js'
import {specialBuildings} from './landmarks.js'
import {makeGround,tileData,distant,SIZE,HALF} from './ground.js'
import {dist2} from './geo.js'

export const owned=(o,x,z)=>o.x>=x-HALF&&o.x<x+HALF&&o.z>=z-HALF&&o.z<z+HALF
export class World {
  cells=new Map()
  queue=[]
  constructor(city,graphics){
    this.lights=graphics.lights=new NightLights(graphics)
    this.crossing=new AmurBridge(city,graphics)
    this.meadow=new Meadow(city,graphics)
    this.sleepers=new Sleepers(graphics)
    this.work=new WorkBuffers()
    this.city=city;this.g=graphics;this.horizon=new Horizon(city,graphics,this.cells)
    this.scene=graphics.scene;this.trees=new Trees(graphics);graphics.trees=this.trees;this.traffic=new Traffic(city,graphics);this.people=new People(city,graphics)
    const water=new Batch()
    for(const o of city.shapes)if(o.type==='water'&&o.name==='Амур')roofSurface(water,o.rings,-.12,0x597c87)
    graphics.reflection.attach(this)
    this.amur=water.mesh(graphics.water)
    this.amur.userData.amur=true
    this.amur.renderOrder=2
    this.scene.add(this.amur)
    this.lakes=[]
    for(const o of city.shapes){
      const level=lakeDatum(city,o)
      if(level===undefined)continue
      const basin=new Batch()
      roofSurface(basin,o.rings,level-.27,0x597c87,23)
      const mesh=basin.mesh(graphics.water)
      this.lakes.push({box:o.box,mesh})
      mesh.renderOrder=2
      this.scene.add(mesh)
    }
  }
  clear(){
    for(const c of this.cells.values())this.dispose(c)
    this.meadow.clear();this.sleepers.clear();this.cells.clear();this.traffic.clear();this.people.clear();this.horizon.clear()
    this.queue=[]
    this.prevX=undefined
    this.g.lettering.reset()
    this.g.reflection.reset()
    if(this.landscape){this.scene.remove(this.landscape);this.landscape.userData.release();this.landscape=null}
  }
  dispose(c){
    this.g.glass.forget(c)
    this.g.lettering.release(c)
    for(const o of c.meshes){
      this.scene.remove(o)
      if(o.userData.release)o.userData.release()
      else o.geometry.dispose()
    }
  }
  build(info){
    const {x,z,lod,key}=info,city=this.city,g=this.g
    const old=this.cells.get(key)
    if(old)this.dispose(old)
    const items=[],cell={...info,meshes:items}
    const add=(m,shadow=false)=>{
      if(shadow)m.layers.enable(1)
      this.scene.add(m);items.push(m)
    }
    g.lettering.begin(cell)
    const data=tileData(city,x,z)
    const block=new CellBatch(this.work)
    if(lod===0&&g.qualityIndex)block.glazing=cell.glazing=[]
    if(lod===0)block.contacts=cell.contacts=new Obstacles()
    const ground=makeGround(city,g,data,lod,(pixel,ao,soil,habitat,banks)=>{
      if(banks&&lod<2){
        cell.banks=banks
        if(lod===0)cell.strand=strandAnchors(city,x,z,banks)
        const proxy=bankProxy(city,data,pixel,g.reflection.material,lod)
        if(proxy)add(proxy)
      }
      squareBasins(block,city,data,cell,ao)
      cell.soil=soil;cell.habitat=habitat
      cell.flora=grow(city,data,pixel,ao,lod,g.quality)
      if(lod===0)for(const t of cell.flora){
        if(t.bed)rootBed(block,city,t)
        if(t.k!==4)markRoots(habitat,x,z,t)
        if(t.k!==4)cell.contacts.circle(t.x,t.z,(t.k===1?.164:.215)*t.scale)
      }
      labourStele(block,g,city,data,lod,ao)
      theatreGround(block,city,data,lod,ao)
      cell.blooms=flowerbeds(block,city,data,lod,ao,habitat)
      courtyardFurniture(block,city,data,lod,ao)
      streetDetails(block,g,city,data,pixel,ao,lod)
      if(lod<2){
        lightGround(ao,block.lamps,data)
        cell.lamps=block.lamps
      }
    })
    add(ground)
    engineeredEdge(block,city,data,lod,ground.userData.banks)
    tiers(block,data,lod)
    stationFountain(block,g,city,data,lod)
    recreation(block,city,data,lod)
    if(lod<2)wharf(block,g,city,data,lod)
    if(lod<2)memorials(block,city,data,lod)
    const firstHouse=block.i.length/3,parts=[]
    for(const o of data.buildings){
      if(!owned(o,x,z))continue
      const first=block.i.length
      if(specialBuildings.has(o.id))specialBuildings.get(o.id)(block,g,city,o,lod)
      else building(block,g,city,o,lod)
      if(o.portals)pierce(block,g,city,o,lod,first)
      if(block.i.length/3>(parts.at(-1)?.end??firstHouse))parts.push({end:block.i.length/3,building:o})
    }
    if(block.count){
      const bunch=block.mesh(g.solid);bunch.userData.zone=lod
      if(parts.length)cell.picker={mesh:bunch,firstHouse,parts}
      if(cell.pools||cell.banks||besideStation(x,z)||Math.abs(z+.81*x-3250)<325||Math.hypot(x-1640,z-8430)<1270){
        if(lod<2&&bunch.geometry.index.count>11400)attachMirror(bunch,g.reflection.material,mirrorGeometry)
        else bunch.layers.enable(2)
      }
      add(bunch,true)
      g.glass.add(cell,bunch,ground)
    }
    if(block.ties)cell.ties=new Float32Array(block.ties)
    if(block.panes?.count)add(block.panes.mesh(g.pane))
    if(block.basin?.count)add(block.basin.mesh(g.water))
    g.lettering.owner=null
    if(lod<2)g.dirty=true
    this.cells.set(key,cell)
  }
  // Keep the triangle ranges of buildings in the merged draw call. A tap
  // can then pick the visible facade or roof without extra per-frame work.
  inspect(x,y){
    const cam=this.g.camera,far=Math.min(810,265+this.current.alt*1.65)
    const ray=new Raycaster()
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
    ray.far=far
    const origin=cam.position,v=ray.ray.direction
    let selected
    for(const cell of this.cells.values()){
      if(!cell.picker)continue
      const {mesh,parts,firstHouse}=cell.picker
      const sphere=mesh.geometry.boundingSphere
      if(!ray.ray.intersectsSphere(sphere))continue
      const hits=ray.intersectObject(mesh,false)
      for(const hit of hits){
        if(hit.faceIndex<firstHouse)continue
        const part=parts.find(p=>p.end>hit.faceIndex)
        if(!part)continue
        selected={...hit,building:part.building}
        ray.far=hit.distance
        break
      }
    }
    if(!selected)return null
    const {point:q,building:b,distance}=selected
    for(let i=4;i<distance-.3;i+=4){
      const X=origin.x+i*v.x,Z=origin.z+i*v.z
      if(origin.y+i*v.y<this.city.height(X,Z)-.2)return null
    }
    let shop=null,best=Infinity
    if(b.stores&&q.y-this.city.height(q.x,q.z)<4.4){
      const stores=frontage(b).byItem
      const extra=b.returnShop
      const nearby=extra?[...stores,[extra,frontage(extra.building).byItem.get(extra)]]:stores
      for(const [item,store] of nearby){
        const {f,t,w}=store
        const dx=q.x-f.x,dz=q.z-f.z
        const along=dx*f.u+dz*f.v-t,out=dz*f.u-dx*f.v
        const d=along*along+out*out
        if(Math.abs(along)<w*.5+.2&&Math.abs(out)<1.9&&d<best){shop=item;best=d}
      }
    }
    return {building:b,shop,distance,point:q}
  }
  plan(p,force=false){
    const {x,z}=p
    const alt=p.alt||0
    this.horizon.plan(p,force)
    if(!force){this.meadow.update(this.cells,p);this.sleepers.update(this.cells,p)}
    if(!force&&this.prevX!=null&&dist2(x,z,this.prevX,this.prevZ)<144&&Math.abs(alt-this.prevAlt)<32)return
    for(const {box,mesh} of this.lakes){
      const dx=Math.max(0,box[0]-x,x-box[2]),dz=Math.max(0,box[1]-z,z-box[3])
      const d=mesh.userData.lakeDistance=Math.hypot(dx,dz)
      mesh.visible=d<2600+Math.min(4600,alt*19)
    }
    this.crossing.update(p)
    this.current=p;this.changed=true;this.prevX=x;this.prevZ=z;this.prevAlt=alt
    if(!this.landscape||dist2(this.farX,this.farZ,x,z)>2000**2){
      if(this.landscape){this.scene.remove(this.landscape);this.landscape.userData.release()}
      this.landscape=distant(this.city,this.g,x,z)
      this.scene.add(this.landscape)
      this.farX=x;this.farZ=z
    }
    const q=this.g.quality,rad=q.radius+Math.min(alt*1.8,395),n=Math.ceil(rad/SIZE)+1
    const ax=Math.round(x/SIZE),az=Math.round(z/SIZE)
    const active=new Set(),queue=[]
    for(let i=ax-n;i<=ax+n;i++)for(let j=az-n;j<=az+n;j++){
      const X=i*SIZE,Z=j*SIZE
      const d=Math.hypot(Math.max(0,Math.abs(X-x)-HALF),Math.max(0,Math.abs(Z-z)-HALF))
      const key=i+':'+j
      const old=this.cells.get(key)
      if(d>rad+(old?40:0))continue
      active.add(key)
      const lod=d<q.detail+(old?.lod===0?20:0)&&alt<130?0:d<Math.min(q.radius*.63,305)+(old?.lod===1?20:0)&&alt<250?1:2
      if(old&&old.lod===lod)continue
      const dist=Math.hypot(X-x,Z-z)
      queue.push({x:X,z:Z,key,lod,priority:dist-.27*((X-x)*Math.sin(p.yaw)-(Z-z)*Math.cos(p.yaw))+(old&&old.lod<lod?500:0)})
    }
    this.queue=queue.sort((a,b)=>a.priority-b.priority)
    for(const [key,c] of this.cells)if(!active.has(key)){this.dispose(c);this.cells.delete(key)}
  }
  process(ms=6,bulk=false){
    const start=performance.now()
    while(this.queue.length){
      this.build(this.queue.shift());this.changed=true
      if(performance.now()-start>ms)break
    }
    if(!this.queue.length)this.horizon.process(bulk||ms>150?Number.MAX_VALUE:4)
    if(this.changed&&(!bulk||this.queue.length===0)){this.trees.update(this.cells,this.current)
      this.g.reflection.treesChanged=true
      this.sleepers.update(this.cells,this.current,true)
      this.lights.update(this.cells)
      if(!this.queue.length)this.meadow.update(this.cells,this.current,true)
      this.changed=false}
  }
}
