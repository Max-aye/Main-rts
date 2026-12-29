import * as T from 'three'
import {ValleyMap} from './valley-map.js'
import {DistantTrees} from './distant-trees.js'
import {Batch,M,tint} from './mesh.js'
import {area,edge,dist2} from './geo.js'
import {roofSurface,facadePalette} from './buildings.js'

// One distant mesh covers six by six detailed cells. Keep index intervals
// for each owner so that a building is NEVER drawn as two overlapping shells.
export const span=6,step=192*span
const origin=-96
function shell(block,city,o){
  const areaMax=(o.box[2]-o.box[0])*(o.box[3]-o.box[1])
  if(o.h<2.86||o.base>1.5||o.type==='canopy'||areaMax<24||o.type==='shed'&&areaMax<89)return
  const y=city.height(o.x,o.z)
  const {col,roof}=facadePalette(o)
  const p=o.rings[0],h=Math.max(2,o.h-(o.rise||0)*.432)
  const sign=area(p)>0?-1:1,levels=Math.max(1,o.floors)
  const colour=tint(col,.893,.897,.884)
  const industrial=o.type==='plant'||o.type==='tank'||o.type==='shed'||o.annex==='garage'
  const floorH=h/levels
  // At grazing angles a deep skirt is needed to meet the coarser terrain.
  const skirt=Math.min(9,3.54+Math.sqrt(areaMax)*.026)
  for(let k=0;k<p.length*.5;k++){
    const f=edge(p,k,sign)
    if(f.len<.038)continue
    const bays=Math.max(1,Math.floor(f.len/(industrial?5.74:3.164)+.321))
    const material=f.len>2.223&&!industrial?M.far:M.farBlank
    block.face(f,f.len*.5,y-skirt,0,f.len,h+skirt,tint(colour,.716),material,[0,-skirt/floorH,bays,levels],colour)
  }
  roofSurface(block,o.rings,y+h,roof,M.roof)
}
export function outerBlock(city,mat,i,j){
  const block=new Batch()
  const x=i*step+origin,z=j*step+origin
  const nearby=city.buildings.query(x+step*.5,z+step*.5,step*.5)
  const groups=Array.from({length:span*span},()=>[])
  for(const o of nearby){
    const u=Math.floor((o.x-x)/192),v=Math.floor((o.z-z)/192)
    if(u<0||u>=span||v<0||v>=span)continue
    groups[u+v*span].push(o)
  }
  const spans=[]
  for(let a=0;a<groups.length;a++){
    const first=block.i.length,start=block.v.length
    for(const o of groups[a])shell(block,city,o)
    const end=block.i.length
    if(first===end)continue
    const key=(i*span+a%span)+':'+(j*span+Math.floor(a/span))
    // Use the full footprint extrema. Long sheds and stadiums cross
    // ownership boundaries, so a square clipped to the cell would pop.
    const box=new T.Box3()
    const {min,max}=box
    for(let k=start;k<block.v.length;k+=8){
      const x=block.v[k],y=block.v[k+1],z=block.v[k+2]
      min.x=Math.min(x,min.x);min.y=Math.min(y,min.y);min.z=Math.min(z,min.z)
      max.x=Math.max(x,max.x);max.y=Math.max(y,max.y);max.z=Math.max(z,max.z)
    }
    spans.push({first,end,key,hidden:false,box:box.expandByScalar(.04)})
  }
  if(!block.count)return null
  const mesh=block.mesh(mat)
  mesh.renderOrder=2
  mesh.geometry.setDrawRange(0,block.i.length)
  mesh.geometry.index.setUsage(T.DynamicDrawUsage)
  mesh.userData.horizon=true
  mesh.userData.spans=spans
  return mesh
}
export function selectHouses(mesh,active,frustum=null){
  const meta=mesh.userData,geo=mesh.geometry
  let changed=false
  for(const group of meta.spans){
    const hidden=active.has(group.key)||!!(frustum&&!frustum.intersectsBox(group.box))
    if(group.hidden!==hidden){group.hidden=hidden;changed=true}
  }
  if(!changed)return
  const index=geo.index
  const all=meta.source??=index.array.slice()
  let n=0
  for(const {first,end,hidden} of meta.spans)if(!hidden){
    index.array.set(all.subarray(first,end),n)
    n+=end-first
  }
  mesh.visible=n>0
  geo.setDrawRange(0,n)
  if(n){
    index.clearUpdateRanges()
    index.addUpdateRange(0,n)
    index.needsUpdate=true
  }
}
export class Horizon{
  pyramid=new T.Frustum()
  matrix=new T.Matrix4()
  cells=new Map()
  queue=[]
  constructor(city,g,active){
    this.city=city;this.g=g;this.active=active
    g.skyline=this
    this.groves=g.forest=new DistantTrees(city,g)
    g.valley=new ValleyMap(city,g)
  }
  clear(){
    for(const obj of this.cells.values()){
      if(obj){this.g.scene.remove(obj);obj.geometry.dispose()}
    }
    this.cells.clear();this.groves.clear();this.queue=[];this.g.valley.key=null
    this.prevX=null
  }
  plan(p,force=false){
    const {x,z,alt}=p
    const base=[1460,2080,2390][this.g.qualityIndex]
    const r=Math.min(base+2220,base+Math.max(0,alt-12)*9.26)
    if(!force&&this.prevX!=null&&dist2(x,z,this.prevX,this.prevZ)<245**2&&Math.abs(r-this.prevRadius)<314)return
    this.prevX=x;this.prevZ=z;this.prevRadius=r
    this.groves.limit=r
    const i=Math.floor((x-origin)/step),j=Math.floor((z-origin)/step),n=Math.ceil(r/step)
    const active=new Set(),queue=[]
    for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++){
      const dx=(a+.5)*step+origin-x,dz=(b+.5)*step+origin-z
      const d=Math.hypot(dx,dz),key=a+':'+b
      if(d>r+step*.629)continue
      active.add(key)
      if(!this.cells.has(key))queue.push({a,b,key,priority:d-.33*(Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)})
    }
    for(const [key,obj] of this.cells)if(!active.has(key)){
      if(obj){this.g.scene.remove(obj);obj.geometry.dispose()}
      this.cells.delete(key)
      this.groves.tiles.delete(key)
    }
    this.queue=queue.sort((a,b)=>a.priority-b.priority)
  }
  focus(camera){
    const view=this.pyramid.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const obj of this.cells.values())if(obj&&view.intersectsSphere(obj.geometry.boundingSphere))selectHouses(obj,this.active,view)
  }
  process(time=4){
    const start=performance.now()
    while(this.queue.length){
      const {a,b,key}=this.queue.shift(),obj=outerBlock(this.city,this.g.horizon,a,b)
      this.cells.set(key,obj)
      this.groves.add(a,b,span,key)
      if(obj)this.g.scene.add(obj)
      if(performance.now()-start>time)break
    }
  }
}
