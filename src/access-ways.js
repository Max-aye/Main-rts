import {closestOnPath,clamp} from './geo.js'

const publicFoot=new Set(['yes','designated','permissive','official'])
const closed=new Set(['private','no','permit','military','delivery','forestry'])
const lengthCache=new WeakMap()
function measure(o){
  let a=lengthCache.get(o)
  if(a)return a
  const p=o.p,n=p.length/2
  a=new Float64Array(n)
  for(let i=1;i<n;i++)a[i]=a[i-1]+Math.hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1])
  lengthCache.set(o,a)
  return a
}
function reserve(way,hit,half,site,road){
  const chain=measure(way),length=chain.at(-1),p=way.p
  const t=typeof hit==='number'?hit:chain[hit.edge]*(1-hit.t)+chain[hit.edge+1]*hit.t
  const slots=way.gaps??=[]
  const cut=(a,b)=>slots.push({a:Math.max(0,a),b:Math.min(length,b),site,road})
  cut(t-half,t+half)
  // The chosen origin of a closed ring can be inside an opening.
  if(p[0]===p.at(-2)&&p[1]===p.at(-1)){
    if(t<half)cut(length+t-half,length)
    if(t+half>length)cut(0,t+half-length)
  }
}
// An explicit pedestrian classification is independent of permission for
// vehicles. A public right of way does not imply a permanently open leaf.
export function footAccess(g,path){
  const {foot,access,locked}=g.tags
  if(publicFoot.has(foot))return true
  if(closed.has(foot)||closed.has(access)||locked==='yes')return false
  if(publicFoot.has(access))return true
  return !(path?.flags&16)
}
function project(city,g){
  let line,path,score=Infinity
  const refs=[],roads=[]
  for(const way of city.lines.query(g.x,g.z,.59)){
    if(way.k===11&&way.tags?.barrier==='cable_barrier'||way.k>6&&way.k!==11)continue
    const hit=closestOnPath(g.x,g.z,way.p)
    if(hit.d>.357)continue
    const L=Math.hypot(hit.dx,hit.dz)
    if(L<.01)continue
    const info={way,hit,u:hit.dx/L,v:hit.dz/L}
    if(way.k===11){
      refs.push(info)
      if(!line||hit.d<line.hit.d)line=info
    }else{
      roads.push(info)
      const cost=hit.d-(way.k>=2?.079:0)+((way.flags&16)?.013:0)
      if(cost<score){path=info;score=cost}
    }
  }
  g.open=footAccess(g,path?.way)
  g.wall=line?.way
  g.road=path?.way
  g.site=g.tags.ref
  if(g.site===4329389348&&g.wall)g.wall.gagarin=true
  if(!g.open)for(const {hit,way} of roads){
    if(hit.d>.164)continue
    const index=hit.edge
    const r=way.stops??=new Set()
    r.add(index)
    const p=way.p
    if(index>0&&Math.hypot(g.x-p[index*2],g.z-p[index*2+1])<.164)r.add(index-1)
    if(index+2<p.length/2&&Math.hypot(g.x-p[index*2+2],g.z-p[index*2+3])<.164)r.add(index+1)
  }
  if(!line&&!path)return
  let u=line?line.u:path.v,v=line?line.v:-path.u
  const narrow=g.opt==='wicket_gate'
  const lift=g.opt==='lift_gate'||g.opt==='bump_gate'
  const cars=path&&path.way.k>=2
  const width=path?.way.w||2.21
  let span=narrow?1.614:cars?clamp(width+.524,3.54,8.29):
    lift?3.831:clamp(width+.593,1.93,4.29)
  const sight=path&&line?Math.abs(line.u*path.v-line.v*path.u):1
  if(sight<.27&&path){
    // At a corner, prefer the tangent across the path.
    const other=refs.find(r=>Math.abs(r.u*path.v-r.v*path.u)>.607)
    if(other){u=other.u;v=other.v}
  }else if(!narrow)span/=Math.max(.686,sight)
  const measured=Number.parseFloat(g.tags.width)
  if(measured>0)span=clamp(measured,1.457,12)
  for(const other of city.props.query(g.x,g.z,12)){
    if(!other.frame||other===g)continue
    const between=Math.hypot(g.x-other.x,g.z-other.z)
    span=Math.max(1.462,Math.min(span,between*2-other.span-.697))
  }
  g.frame={x:line?line.hit.x:g.x,z:line?line.hit.z:g.z,u,v}
  g.span=span
  g.lift=lift
  g.footOnly=g.open&&(closed.has(g.tags.access)||g.tags.motor_vehicle==='no'||g.tags.locked==='yes')
  for(const {way,hit} of refs)reserve(way,hit,span*.5+.086,g.site)
}
export function attachGates(city,inferred=[]){
  const gates=[]
  for(const g of city.objects)if(g.type==='gateway'){
    project(city,g)
    gates.push(g)
  }
  for(const [id,path,along,half] of inferred){
    reserve(city.ways[id],along*.01,half*.01,0,path)
  }
  for(const o of city.ways)if(o.gaps)o.gaps.sort((a,b)=>a.a-b.a)
  return gates
}

// Clip a panel interval against all surveyed openings on this polyline.
// All distances use the same cumulative origin, including the tile boundary.
export function solidRuns(o,a,b,base,emit){
  for(const gap of o.gaps||[]){
    const low=gap.a-base,high=gap.b-base
    if(low>=b)break
    if(high<=a)continue
    if(low>a+.012)emit(a,low)
    a=Math.max(a,high)
    if(a>=b)return
  }
  if(b>a+.012)emit(a,b)
}
