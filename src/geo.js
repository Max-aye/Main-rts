import {attachGates} from './access-ways.js'
import {RidgeGrid} from './ridge-grid.js'
import {embankment} from './quay-profile.js'
import {BridgeProfile} from './bridge-profile.js'
import { gunzipSync } from 'fflate'

export const TAU = Math.PI * 2, RAD = Math.PI / 180
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const mix = (a,b,f) => a+(b-a)*f
export const dist2 = (x,z,X,Z) => (x-X)**2 + (z-Z)**2
export const bearing = (dx,dz) => Math.atan2(dx,-dz)
export const mod = (x,n) => ((x%n)+n)%n
export function hash(n) {
  n = Math.imul(n ^ (n>>>16), 0x7feb352d)
  n = Math.imul(n ^ (n>>>15), 0x846ca68b)
  return (n^(n>>>16))>>>0
}
export function random(seed) {
  return () => hash(seed+=0x9e3779b9)/4294967296
}

export const assetURL = path => globalThis.WALK_FILES?.[path] || './'+path
// In the standalone edition a browser can reject blob requests when it is
// offline. Decode the embedded bytes locally, including repeat quality loads.
export function resource(path) {
  const data=globalThis.WALK_FILES?.[path]
  if(!data)return fetch('./'+path)
  const base64=data.slice(data.indexOf(',')+1)
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(base64)
  else {
    const raw=atob(base64)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  return Promise.resolve(new Response(bytes))
}
export async function binary(path) {
  const r = await resource(path)
  if (!r.ok) throw Error(path+' • '+r.status)
  if (typeof DecompressionStream!=='undefined' && r.body)
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return gunzipSync(new Uint8Array(await r.arrayBuffer())).buffer
}
export function bounds(pts) {
  let lo=Infinity,top=Infinity,hi=-Infinity,bottom=-Infinity
  for(let i=0;i<pts.length;i+=2){
    lo=Math.min(lo,pts[i]); hi=Math.max(hi,pts[i])
    top=Math.min(top,pts[i+1]); bottom=Math.max(bottom,pts[i+1])
  }
  return [lo,top,hi,bottom]
}
// Skip thousands of faraway riverbank segments on every walking step.
const bins=new WeakMap()
function crossingEdges(p,z){
  let map=bins.get(p)
  if(!map){
    map=new Map()
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      const a=Math.floor(Math.min(p[i+1],p[j+1])/64),b=Math.floor(Math.max(p[i+1],p[j+1])/64)
      for(let k=a;k<=b;k++){
        if(!map.has(k))map.set(k,[])
        map.get(k).push(i)
      }
    }
    bins.set(p,map)
  }
  return map.get(Math.floor(z/64))
}
export function inside(x,z,p) {
  if(p.length>480){
    const indices=crossingEdges(p,z)
    if(!indices)return false
    let answer=false
    for(const i of indices){
      const j=i?i-2:p.length-2
      if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])answer=!answer
    }
    return answer
  }
  let c=false
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const xi=p[i],zi=p[i+1],xj=p[j],zj=p[j+1]
    if ((zi>z)!==(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi) c=!c
  }
  return c
}
export function inArea(x,z,o){
  const [a,b,c,d]=o.box
  if(x<a||z<b||x>c||z>d||!inside(x,z,o.rings[0]))return false
  for(let i=1;i<o.rings.length;i++) if(inside(x,z,o.rings[i]))return false
  return true
}
export function area(p) {
  let s=0
  for (let i=0,j=p.length-2;i<p.length;j=i,i+=2) s+=p[j]*p[i+1]-p[i]*p[j+1]
  return s*.5
}
export function closest(x,z,ax,az,bx,bz) {
  const dx=bx-ax,dz=bz-az
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1)
  const px=ax+dx*t,pz=az+dz*t
  return {x:px,z:pz,t,d:Math.sqrt(dist2(x,z,px,pz))}
}
export function closestOnPath(x,z,p,closed=false){
  let nearest={d:Infinity}
  for(let i=0,n=p.length;i<(closed?n:n-2);i+=2) {
    const k=(i+2)%n, next=closest(x,z,p[i],p[i+1],p[k],p[k+1])
    if (next.d<nearest.d){
      nearest=next;next.edge=i/2
      next.dx=p[k]-p[i]; next.dz=p[k+1]-p[i+1]
    }
  }
  return nearest
}
export function edge(p,idx,sign=area(p)>0?-1:1){
  const i=idx*2,j=(i+2)%p.length
  const a=sign>0?i:j,b=sign>0?j:i
  const dx=p[b]-p[a],dz=p[b+1]-p[a+1],len=Math.hypot(dx,dz)||.001
  return {x:p[a],z:p[a+1],u:dx/len,v:dz/len,len,sign}
}
export const along=(f,t,out=0)=>[f.x+f.u*t-f.v*out,f.z+f.v*t+f.u*out]
const TILE=192
export class Grid {
  cells=new Map()
  size=TILE
  add(o){
    let [x,z,r,b]=o.box,s=this.size
    for(let i=Math.floor(x/s);i<=Math.floor(r/s);i++)for(let j=Math.floor(z/s);j<=Math.floor(b/s);j++){
      const key=i*4096+j
      let g=this.cells.get(key)
      if(!g)this.cells.set(key,g=[])
      g.push(o)
    }
  }
  at(x,z){return this.cells.get(Math.floor(x/this.size)*4096+Math.floor(z/this.size))||[]}
  query(x,z,w,h=w){
    let out=[],l=x-w,t=z-h,r=x+w,b=z+h
    const s=this.size,m=this.cells
    for(let i=Math.floor(l/s);i<=Math.floor(r/s);i++)for(let j=Math.floor(t/s);j<=Math.floor(b/s);j++){
      const group=m.get(i*4096+j)
      if(!group)continue
      for(const o of group){
        const q=o.box
        if(q[0]>r||q[2]<l||q[1]>b||q[3]<t)continue
        if(Math.floor(Math.max(q[0],l)/s)!==i||Math.floor(Math.max(q[1],t)/s)!==j)continue
        out.push(o)
      }
    }
    return out
  }
  nearest(x,z,r,test=()=>true){
    let best=null,dd=r*r
    for(const o of this.query(x,z,r)){
      const d=dist2(x,z,o.x,o.z)
      if(d<dd&&test(o)){best=o;dd=d}
    }
    return best
  }
}
function unpack(p) {
  const out=new Float32Array(p.length)
  for(let i=0;i<p.length;i++)out[i]=p[i]*.1
  return out
}
function poly(o,r){
  o.rings=r.map(unpack)
  o.box=bounds(o.rings[0])
  o.x=(o.box[0]+o.box[2])/2;o.z=(o.box[1]+o.box[3])/2
  return o
}
const point=(o,x,z)=>{o.x=x*.1;o.z=z*.1;o.box=[o.x,o.z,o.x,o.z];return o}
// Project each entrance onto the simplified wall. A small tolerance covers
// 10 cm map rounding and vertices removed along otherwise straight runs.
// Do not guess the entrance of a second building across a gap in the block.
function entranceWall(city,x,z){
  let best=null,score=1.36
  for(const o of city.buildings.query(x,z,1.36)){
    if(o.base>.45||o.type==='canopy'||o.type==='tank')continue
    for(let ring=0;ring<o.rings.length;ring++){
      const p=o.rings[ring],sign=(area(p)>0?-1:1)*(ring?-1:1)
      for(let index=0;index<p.length/2;index++){
        const f=edge(p,index,sign)
        if(f.len<.91)continue
        const t=clamp((x-f.x)*f.u+(z-f.z)*f.v,0,f.len)
        const foot=along(f,t)
        const gap=Math.sqrt(dist2(x,z,...foot))
        if(gap>score)continue
        const outside=along(f,t,.673)
        const blocked=city.buildings.at(...outside).some(q=>q.base<.5&&q.type!=='canopy'&&inArea(...outside,q))
        const cost=gap+Math.max(0,1.31-Math.min(t,f.len-t))*.384+(blocked?.497:0)
        if(cost>=score)continue
        score=cost
        best={o,ring,index,f,t,gap,x:foot[0],z:foot[1]}
      }
    }
  }
  return best
}

function linkEntries(city,points){
  const entries=[]
  for(const [x,z,kind,ref] of points){
    const e=entranceWall(city,x*.1,z*.1)
    if(!e)continue
    const list=e.o.entries||=[]
    if(list.some(a=>dist2(a.x,a.z,e.x,e.z)<.662**2))continue
    e.kind=kind;e.ref=ref
    list.push(e);entries.push(e)
  }
  return entries
}

export class City {
  buildings=new Grid()
  lines=new Grid()
  areas=new Grid()
  props=new Grid()
  places=new Grid()
  static async load(){
    const [json,terrain,ridges]=await Promise.all([binary('data/city.bin'),binary('data/terrain.bin'),binary('data/ridges.bin')])
    return new City(JSON.parse(new TextDecoder().decode(json)),terrain,ridges)
  }
  constructor(data,terrain,ridges){
    if(ridges)this.ridges=new RidgeGrid(ridges)
    this.bounds=data.bounds;this.origin=data.origin;this.date=data.date
    const [x0,z0,x1,z1]=data.bounds
    this.nx=1+(x1-x0)/16;this.nz=1+(z1-z0)/16
    const n=this.nx*this.nz
    const elev=new Int16Array(terrain,0,n)
    for(let j=0;j<n;j+=this.nx)for(let k=1;k<this.nx;k++)elev[j+k]+=elev[j+k-1]
    this.elev=elev
    // Older local builds stored one optical sample at each DEM vertex.
    // The seasonal grid is denser and its first sample is half a pixel in.
    const native=terrain.byteLength!==n*3
    this.coverScale=native?3/32:1/16
    this.coverOffset=native?.5:0
    this.cx=native?(x1-x0)*this.coverScale:this.nx
    this.cz=native?(z1-z0)*this.coverScale:this.nz
    const end=n*2+this.cx*this.cz
    if(terrain.byteLength!==end&&terrain.byteLength!==end+n)throw new Error('Неверный размер карты растительности')
    this.cover=new Uint8Array(terrain,n*2,this.cx*this.cz)
    if(terrain.byteLength>end)this.banks=new Uint8Array(terrain,end,n)
    this.boundary=data.boundary.map(unpack)
    this.localities=(data.localities||[]).map(([type,name,rings])=>poly({type,name},rings))
      .sort((a,b)=>Math.abs(area(a.rings[0]))-Math.abs(area(b.rings[0])))
    this.labels=data.labels.map(([type,name,x,z])=>point({type,name},x,z))
    const parts=new Map()
    this.houses=data.buildings.map(([id,type,h,floors,known,rings,address,mat,roof,color,roofColor,rise,name,base,parent,tags],index)=>{
      const o=poly({id,type,h,floors,known,address,mat,roof,color,roofColor,rise,name,base,index,tags},rings)
      if(parent!=null){
        if(!parts.has(parent))parts.set(parent,[])
        o.siblings=parts.get(parent);o.siblings.push(o)
      }
      this.buildings.add(o)
      return o
    })
    this.entries=linkEntries(this,data.entries||[])
    this.ways=data.lines.map(([k,w,flat,name,lanes,oneway,flags,tags],id)=>{
      const p=unpack(flat),box=bounds(p)
      const o={k,w,p,name,lanes,oneway,flags,tags,id,box,x:(box[0]+box[2])/2,z:(box[1]+box[3])/2}
      this.lines.add(o);return o
    })
    // Only copy grid cells intersected by a covered road. Search, overhead
    // maps and roofs keep the original contours, feet use the clear opening.
    this.portals=[]
    this.groundWalls=new Grid()
    this.groundWalls.cells=new Map(this.buildings.cells)
    for(const [index,cuts,details] of data.portals||[]){
      const o=this.houses[index]
      o.portals=details.map(([id,width,h,ceilings,liners])=>{
        const road=this.ways[id]
        const slot={o,road,width,h,ceilings:ceilings.map(c=>poly({},c)),liners:liners.map(unpack)}
        this.portals.push(slot)
        return slot
      })
      o.piers=cuts.map(p=>poly({type:o.type,base:o.base,h:o.h,owner:o},p))
    }
    for(const [key,batch] of this.groundWalls.cells){
      if(batch.some(o=>o.piers))this.groundWalls.cells.set(key,batch.flatMap(o=>o.piers||o))
    }
    this.extraNodes=0
    for(const [id,index,...mid] of data.repairs||[]){
      const o=this.ways[id]
      if(!o.repairs)o.repairs=new Map()
      o.repairs.set(index,mid)
      this.extraNodes+=mid.length/2
    }
    this.bridge=new BridgeProfile(this.ways)
    this.shapes=data.polys.map(([type,rings,name,id,tags])=>{
      const o=poly({type,name,id,tags},rings)
      this.areas.add(o);return o
    })
    // Keep mapped usage separate from the visual inference for building=yes.
    // Unknown outbuildings often sit in a garden association, not a garage row.
    for(const o of this.houses){
      if(o.type!=='shed')continue
      const k=o.tags?.building
      if(k==='garage'||k==='garages'){o.annex='garage';continue}
      const contexts=this.areas.at(o.x,o.z)
      const tagged=lu=>contexts.some(a=>a.tags?.landuse===lu&&inArea(o.x,o.z,a))
      if(!k&&tagged('garages')){o.annex='garage';continue}
      if(k==='service'||k==='transformer_tower'||o.tags?.power){
        o.annex='service';continue
      }
      if(o.floors>2||o.base||o.siblings||o.name||o.address||k&&
        !['shed','farm_auxiliary','barn','outbuilding'].includes(k))continue
      const size=Math.abs(area(o.rings[0]))
      if(tagged('allotments')){
        o.annex=!k&&size>=24&&size<158&&o.roof!=='flat'&&o.mat!=='metal'?'dacha':'tool'
      }else if(o.mat==='wood'||k||size<112&&tagged('residential'))o.annex='tool'
    }
    this.points=data.places.map(([name,type,x,z,address,sub,extra,bi,side,offset],id)=>{
      const o=point({name,type,address,sub,extra,id,building:this.houses[bi],side,offset:offset*.1},x,z)
      this.places.add(o)
      if(o.building&&side!=null)(o.building.stores||=[]).push(o)
      return o
    })
    this.objects=data.props.map(([type,x,z,name,h,opt,tags],id)=>{
      const o=point({type,name,h,opt,id,tags},x,z)
      this.props.add(o);return o
    })
    this.gates=attachGates(this,data.fenceGaps)
  }
  toLonLat(x,z){const [lon,lat,sx,sz]=this.origin;return [lon+x/sx,lat-z/sz]}
  world(lon,lat){const [x,z,sx,sz]=this.origin;return [(lon-x)*sx,(z-lat)*sz]}
  getCover(x,z){
    const i=clamp(Math.round((x-this.bounds[0])*this.coverScale-this.coverOffset),0,this.cx-1)
    const j=clamp(Math.round((z-this.bounds[1])*this.coverScale-this.coverOffset),0,this.cz-1)
    const p=this.cover[i+j*this.cx]
    return p===255?80:(p>>4)>=9?10:(p&15)>=5?30:50
  }
  // Separate summer vigour from the seasonal canopy score before filtering.
  vegetation(x,z,woody=false){
    const u=clamp((x-this.bounds[0])*this.coverScale-this.coverOffset,0,this.cx-1.0001)
    const v=clamp((z-this.bounds[1])*this.coverScale-this.coverOffset,0,this.cz-1.0001)
    const i=u|0,j=v|0,du=u-i,dv=v-j,k=i+j*this.cx,t=this.cover
    const a=t[k],b=t[k+1],c=t[k+this.cx],d=t[k+this.cx+1],s=woody?4:0
    return mix(mix(a===255?0:a>>s&15,b===255?0:b>>s&15,du),
      mix(c===255?0:c>>s&15,d===255?0:d>>s&15,du),dv)/(woody?12:15)
  }
  // Low nibble is a spectral estimate of exposed bright sediment. The
  // high nibble counts how often a clear observation found surface water.
  waterCycle(x,z){
    if(!this.banks)return 0
    const u=clamp((x-this.bounds[0])/16,0,this.nx-1.0001)
    const v=clamp((z-this.bounds[1])/16,0,this.nz-1.0001)
    const i=u|0,j=v|0,du=u-i,dv=v-j,k=i+j*this.nx,t=this.banks
    const a=t[k],b=t[k+1],c=t[k+this.nx],d=t[k+this.nx+1]
    if(!(a|b|c|d))return 0
    const wet=mix(mix(a>>4,b>>4,du),mix(c>>4,d>>4,du),dv)
    const sand=mix(mix(a&15,b&15,du),mix(c&15,d&15,du),dv)
    return (Math.round(wet)<<4)|Math.round(sand)
  }
  height(x,z){
    const u=clamp((x-this.bounds[0])/16,0,this.nx-1.0001)
    const v=clamp((z-this.bounds[1])/16,0,this.nz-1.0001)
    const i=u|0,j=v|0,du=u-i,dv=v-j,k=i+j*this.nx,t=this.elev
    const h=.1*mix(mix(t[k],t[k+1],du),mix(t[k+this.nx],t[k+this.nx+1],du),dv)
    return x>590&&x<2100&&z>1575&&z<2756?embankment(x,z,h):h
  }
  nearestLine(x,z,r=120,test=o=>o.k>=2&&o.k<=6) {
    let best=null,min=r
    for(const o of this.lines.query(x,z,r)){
      if(!test(o)) continue
      const pt=closestOnPath(x,z,o.p)
      if(pt.d<min){best={...pt,o};min=pt.d}
    }
    return best
  }
  walkHeight(x,z){
    const deck=this.bridge.sample(x,z)
    return deck==null?this.height(x,z):Math.max(this.height(x,z),deck)
  }
  water(x,z){
    if(this.bridge.sample(x,z)!=null)return false
    return this.areas.at(x,z).some(o=>o.type==='water'&&inArea(x,z,o)) &&
      !this.lines.query(x,z,16).some(o=>(o.flags&1)&&closestOnPath(x,z,o.p).d<=o.w*.55)
  }
  inCity(x,z){return this.boundary.some(p=>inside(x,z,p))}
  locality(x,z){
    return this.localities.find(o=>inArea(x,z,o))?.name||(this.inCity(x,z)?'Комсомольск-на-Амуре':'Окрестности')
  }
  streetMargin(x,z){
    let d=99
    for(const l of this.lines.query(x,z,14)){
      if(l.k<2||l.k>6)continue
      d=Math.min(d,closestOnPath(x,z,l.p).d-l.w*.5)
    }
    return d
  }
  clearance(x,z,r=.59){
    return !this.groundWalls.query(x,z,r).some(b=>b.base<1.93&&b.type!=='canopy'&&
      (inArea(x,z,b)||b.rings.some(a=>closestOnPath(x,z,a,true).d<r)))&&!this.water(x,z)
  }
  clearSegment(x,z,u,v,obstacles) {
    const dx=u-x,dz=v-z
    for(const b of obstacles){
      if(b.base>2.91||b.type==='canopy')continue
      if(b.box[2]<Math.min(x,u)||b.box[0]>Math.max(x,u)||b.box[1]>Math.max(z,v)||b.box[3]<Math.min(z,v))continue
      for(const ring of b.rings)for(let k=0,j=ring.length-2;k<ring.length;j=k,k+=2){
        const ax=ring[j]-x,az=ring[j+1]-z,ex=ring[k]-ring[j],ez=ring[k+1]-ring[j+1]
        const det=dx*ez-dz*ex
        if(Math.abs(det)<.00001)continue
        const a=(ax*ez-az*ex)/det,t=(ax*dz-az*dx)/det
        if(a>.005&&a<.995&&t>=0&&t<1)return false
      }
    }
    return true
  }
  blocked(x,z){
    return this.groundWalls.at(x,z).some(o=>o.base<1.6&&o.type!=='canopy'&&inArea(x,z,o))||this.water(x,z)
  }
  free(x,z,max=150) {
    if(!this.blocked(x,z))return [x,z]
    for(let d=1.6;d<max;d+=Math.max(1.35,d*.1)) for(let t=0;t<TAU;t+=Math.PI/12){
      const X=x+d*Math.sin(t),Z=z+d*Math.cos(t)
      if(!this.blocked(X,Z))return [X,Z]
    }
    return null
  }
}
