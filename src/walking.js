import {closest,closestOnPath,dist2} from './geo.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const factor=way=>[1,1.14,1.29,1.51,2.1,2.8][way.k]-(way.k>=2&&way.flags&32?.16:0)
const allowed=o=>o.k<=5&&!(o.flags&16)
const key=(x,z)=>Math.round(x*10)*400000+Math.round(z*10)

// Priority queue with duplicate inserts. Obsolete entries are skipped on pop.
export class Queue{
  a=[]
  put(id,g,f){
    const a=this.a,item={id,g,f}
    let i=a.length
    while(i>0){
      const p=(i-1)>>1
      if(a[p].f<=f)break
      a[i]=a[p];i=p
    }
    a[i]=item
  }
  pop(){
    const a=this.a
    const top=a[0],last=a.pop()
    if(a.length){
      let i=0
      while(i*2+1<a.length){
        let j=i*2+1
        if(j+1<a.length&&a[j+1].f<a[j].f)j++
        if(a[j].f>=last.f)break
        a[i]=a[j];i=j
      }
      a[i]=last
    }
    return top
  }
}
// Endpoints can lie between the OSM lines, e.g. in a square or at a shop
// entrance. Never connect them through the footprint of a building or a river.
function link(city,a,b){
  const n=distance(a,b)
  if(n<.3)return true
  const homes=(city.groundWalls||city.buildings).query((a.x+b.x)*.5,(a.z+b.z)*.5,n*.5+.2)
  if(!city.clearSegment(a.x,a.z,b.x,b.z,homes))return false
  for(let i=1.5;i<n;i+=2.75){
    const t=i/n
    if(city.water(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z)))return false
  }
  return !city.water(b.x,b.z)
}

// One lazy, bidirectional graph. Junctions use the original shared points,
// not intersections of lines on screen (which include bridges and tunnels).
export class WalkGraph {
  ids=new WeakMap()
  constructor(city){
    this.city=city
    const ways=city.ways.filter(allowed),capacity=ways.reduce((n,o)=>n+o.p.length/2,city.extraNodes||0)
    const keys=new Map()
    const X=this.x=new Float32Array(capacity),Z=this.z=new Float32Array(capacity)
    const head=this.head=new Int32Array(capacity).fill(-1)
    const to=this.to=new Uint32Array(2*capacity),next=this.next=new Int32Array(2*capacity)
    const cost=this.cost=new Float32Array(2*capacity)
    let count=0
    const add=(a,b,w)=>{to[count]=b;next[count]=head[a];cost[count]=w;head[a]=count++}
    const node=(x,z)=>{
      const k=key(x,z)
      let id=keys.get(k)
      if(id===undefined){
        id=keys.size;keys.set(k,id);X[id]=x;Z[id]=z
      }
      return id
    }
    const join=(id,a,o)=>{
      if(id===a)return
      const w=Math.hypot(X[id]-X[a],Z[id]-Z[a])*factor(o)
      add(id,a,w);add(a,id,w)
    }
    for(const o of ways){
      const p=o.p,n=p.length/2,ids=new Uint32Array(n)
      this.ids.set(o,ids)
      for(let j=0;j<n;j++){
        const id=ids[j]=node(p[2*j],p[2*j+1])
        if(!j||ids[j-1]===id||o.stops?.has(j-1))continue
        const fixed=o.repairs?.get(j-1)
        if(fixed&&!fixed.length)continue
        let a=ids[j-1]
        if(fixed)for(let k=0;k<fixed.length;k+=2){
          const next=node(fixed[k]*.1,fixed[k+1]*.1)
          join(a,next,o);a=next
        }
        join(a,id,o)
      }
    }
    this.nodes=keys.size
    this.arcs=count
    this.score=new Float64Array(keys.size)
    this.parent=new Int32Array(keys.size)
  }
  connect(p){
    let best=[]
    for(const way of this.city.lines.query(p.x,p.z,74)){
      if(!allowed(way))continue
      const q=closestOnPath(p.x,p.z,way.p)
      if(!Number.isFinite(q.d)||q.d>71||way.stops?.has(q.edge)||way.repairs?.has(q.edge))continue
      const w=factor(way)
      const penalty=q.d*1.7+(way.k>=3?7:0)
      best.push({q,w,penalty,way})
    }
    best.sort((a,b)=>a.penalty-b.penalty)
    const out=[]
    for(const {q,w,penalty,way} of best){
      if(!link(this.city,p,q))continue
      const ids=this.ids.get(way)
      for(let j=q.edge;j<=q.edge+1;j++){
        const id=ids[j]
        const cost=penalty+w*Math.hypot(q.x-this.x[id],q.z-this.z[id])
        out.push({q,id,cost,way,penalty})
      }
      if(out.length>=18)break
    }
    return out
  }
  find(start,end){
    if(!end||start.alt>0||end.alt>0||this.city.water(end.x,end.z))return null
    if(distance(start,end)<19&&link(this.city,start,end))return new Itinerary([start,end])
    const A=this.connect(start),B=this.connect(end)
    if(!A.length||!B.length)return null
    const {x,z,score,parent,to,next,cost,head}=this,open=new Queue()
    const finish=new Map()
    let limit=Infinity,last=-1,via=null
    score.fill(Infinity)
    const push=(id,g,from)=>{
      if(g>=score[id])return
      score[id]=g;parent[id]=from
      open.put(id,g,g+Math.hypot(x[id]-end.x,z[id]-end.z))
    }
    for(let i=0;i<A.length;i++){
      const a=A[i]
      push(a.id,a.cost,-i-1)
      for(const b of B){
        if(a.way!==b.way||a.q.edge!==b.q.edge)continue
        const g=a.penalty+b.penalty+distance(a.q,b.q)*factor(a.way)
        if(g<limit){limit=g;via=[start,a.q,b.q,end]}
      }
    }
    for(const b of B)if(!finish.has(b.id)||finish.get(b.id).cost>b.cost)finish.set(b.id,b)
    while(open.a.length){
      const {id,g,f}=open.pop()
      if(f>=limit)break
      if(g>score[id])continue
      const b=finish.get(id)
      if(b&&g+b.cost<limit){last=id;limit=g+b.cost}
      for(let e=head[id];e>=0;e=next[e])push(to[e],g+cost[e],id)
    }
    if(last===-1)return via?new Itinerary(via):null
    const path=[end,finish.get(last).q]
    for(let id=last;id>=0;id=parent[id]){
      path.push({x:x[id],z:z[id]})
      if(parent[id]<0)path.push(A[-parent[id]-1].q,start)
    }
    return new Itinerary(path.reverse())
  }
}
export class Itinerary{
  points=[]
  index=1
  constructor(points){
    const way=this.points
    for(const q of points){
      if(!way.length||distance(way.at(-1),q)>.24)way.push({x:q.x,z:q.z,after:0})
    }
    if(way.length===1)way.push({...way[0]})
    for(let i=way.length-2;i>=0;i--)way[i].after=distance(way[i],way[i+1])+way[i+1].after
    this.length=way[0].after
    this.advance(points[0])
  }
  advance(p){
    const way=this.points
    let best=Infinity,bestIndex=this.index
    for(let j=this.index;j<way.length&&j<this.index+9;j++){
      const a=way[j-1],b=way[j]
      const q=closest(p.x,p.z,a.x,a.z,b.x,b.z)
      if(q.d<best){best=q.d;bestIndex=j}
      if(j>this.index&&a.after-b.after>52)break
    }
    this.index=bestIndex
    while(this.index<way.length-1&&distance(p,way[this.index])<4.2)this.index++
    const a=way[this.index]
    this.next=a;this.offset=best
    this.remaining=distance(p,a)+a.after
    return this.remaining
  }
  each(cb){
    for(let i=this.index;i<this.points.length;i++)cb(this.points[i])
  }
}
export class Guide{
  constructor(city,catalogue){this.city=city;this.catalogue=catalogue}
  clear(){
    this.place=this.route=this.last=this.goal=null
  }
  set(p,place){
    this.clear()
    if(!place)return
    this.place=place
    this.goal=this.catalogue.pose(place)||place
    this.fly=!!p.alt
    this.plan(p)
  }
  plan(p){
    this.last={x:p.x,z:p.z}
    this.anchor=this.last
    this.route=null
    if(p.alt>0||this.goal.alt>0)return
    this.graph||=new WalkGraph(this.city)
    this.route=this.graph.find(p,this.goal)
  }
  follow(p){
    if(!this.place)return null
    const flew=this.fly!==!!p.alt
    this.fly=!!p.alt
    if(flew)this.plan(p)
    const traveled=dist2(p.x,p.z,this.last.x,this.last.z)
    if(traveled>1){
      this.last={x:p.x,z:p.z}
      const off=dist2(p.x,p.z,this.anchor.x,this.anchor.z)
      if(this.route){
        this.route.advance(p)
        if(this.route.offset>19&&off>12**2)this.plan(p)
      }else if(!p.alt&&off>97**2)this.plan(p)
    }
    if(this.route)return {next:this.route.next,meters:this.route.remaining}
    return {next:this.goal,meters:distance(p,this.goal)}
  }
}
