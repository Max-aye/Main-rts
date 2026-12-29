import {refinement} from './esplanade.js'
import {longitudinal,depth} from './quay-profile.js'
import {Batch} from './mesh.js'
import {clamp} from './geo.js'

const grids=new WeakMap()
const address=(x,z)=>Math.floor((x+96)/192)*4096+Math.floor((z+96)/192)
const key=(i,j)=>i+(j<<11)
const fades=(low,high,t)=>{
  const u=clamp((t-low)/(high-low),0,1)
  return u*u*(3-2*u)
}

// Height on the original NW-SE diagonal. Its triangular interpolation is
// unchanged away from a defect, even at a junction of different cell sizes.
export function baseHeight(city,x,z){
  const i=Math.floor(x/8)*8,j=Math.floor(z/8)*8,a=(x-i)*.125,b=(z-j)*.125
  const h0=city.height(i,j),h1=city.height(i+8,j+8)
  return h0*(1-Math.max(a,b))+h1*Math.min(a,b)+(a>b?city.height(i+8,j):city.height(i,j+8))*Math.abs(a-b)
}
export function streetOffset(city,x,z){
  const profile=grids.get(city)?.get(address(x,z))
  return profile?profile.offset(x,z):0
}

export class RoadProfile{
  surface=new Map()
  stamps=0
  constructor(x,z,rate=8){
    this.x=x-96;this.z=z-96;this.rate=rate
    this.size=rate*192;this.step=8*rate
  }
  mount(city){
    if(!this.surface.size)return
    let tiles=grids.get(city)
    if(!tiles)grids.set(city,tiles=new Map())
    tiles.set(address(this.x+96,this.z+96),this)
  }
  remove(city){
    const tiles=grids.get(city)
    const id=address(this.x+96,this.z+96)
    if(tiles?.get(id)===this)tiles.delete(id)
  }
  get(i,j){return (this.surface.get(key(i,j))||0)*.001}
  offset(x,z){
    const a=(x-this.x)*this.rate,b=(z-this.z)*this.rate
    const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j
    return this.get(i,j)*(1-Math.max(u,v))+this.get(i+1,j+1)*Math.min(u,v)+
      (u>v?this.get(i+1,j):this.get(i,j+1))*Math.abs(u-v)
  }
  // Sample the *finished* road layout, after crossings, parking paint and
  // adjacent roads have been drawn. Only a small bounding rectangle is read.
  stamp(c,size,pad,m){
    const rate=this.rate,N=this.size,{x,z,u,v,length,radius,hole}=m
    if(radius<(rate===4?.327:.19)||rate===4&&!hole)return
    const halfX=(Math.abs(u)*length+Math.abs(v)*radius)*1.24+.376
    const halfZ=(Math.abs(v)*length+Math.abs(u)*radius)*1.24+.376
    const a=Math.max(2,Math.floor((x-this.x-halfX)*rate))
    const b=Math.max(2,Math.floor((z-this.z-halfZ)*rate))
    const r=Math.min(N-2,Math.ceil((x-this.x+halfX)*rate))
    const t=Math.min(N-2,Math.ceil((z-this.z+halfZ)*rate))
    if(a>=r||b>=t)return
    const ratio=size/N
    const X=Math.floor(a*ratio+pad)-2,Y=Math.floor(b*ratio+pad)-2
    const w=Math.ceil(r*ratio+pad)-X+2,h=Math.ceil(t*ratio+pad)-Y+2
    const pixels=c.getImageData(X,Y,w,h).data
    const read=(x,z)=>{
      const s=x-X-.5,d=z-Y-.5,i=Math.floor(s),j=Math.floor(d)
      const k=(i+j*w)*4
      if(pixels[k]<194||pixels[k+2]>26)return 0
      const p=s-i,q=d-j
      return (pixels[k+1]*(1-p)+pixels[k+5]*p)*(1-q)+(pixels[k+1+w*4]*(1-p)+pixels[k+5+w*4]*p)*q
    }
    const depth=hole?26+62*radius:6+radius*19
    let changed=false
    for(let j=b;j<=t;j++)for(let i=a;i<=r;i++){
      const dx=this.x+i/rate-x,dz=this.z+j/rate-z
      const p=Math.abs(dx*u+dz*v)/length,q=Math.abs(-dx*v+dz*u)/radius
      const d=hole?Math.hypot(p,q):Math.max(p,q)
      if(d>1.396)continue
      const code=read(i*ratio+pad,j*ratio+pad)
      let delta=0
      if(hole){
        if(code<116)continue
        const bowl=fades(147,201,code)
        const lip=fades(116,155,code)*(1-bowl)
        const wear=1-fades(.46,1.249,d)*.757
        const grit=Math.sin(dx*18.7+dz*11.267)*Math.sin(dx*21.83-dz*33.1)
        delta=lip*(9.15+5.73*grit)-bowl*(depth*wear+grit*4.3)
      }else if(code>12&&code<96){
        const edge=fades(50,74,code)
        delta=(depth+edge*6)*fades(12,27,code)*(1-fades(.947,1.203,d))
      }
      const mm=Math.round(delta*fades(1,6,Math.min(i,j,N-i,N-j)))
      const id=key(i,j)
      if(mm&&Math.abs(mm)>Math.abs(this.surface.get(id)||0)){
        this.surface.set(id,mm);changed=true
      }
    }
    if(changed)this.stamps++
  }

  geometry(city,pad,size,quay=false){
    const b=new Batch(),N=this.size,step=this.step,rate=this.rate
    const vertices=new Map(),cuts=new Set()
    const lookup=(i,j)=>{
      const k=key(i,j)
      const known=vertices.get(k)
      if(known!==undefined)return known
      const x=this.x+i/rate,z=this.z+j/rate
      const lift=this.get(i,j)
      const y=(quay?city.height(x,z):baseHeight(city,x,z))+lift
      const nx=(city.height(x-2,z)-city.height(x+2,z))*.25+(this.get(i-1,j)-this.get(i+1,j))*.5*rate
      const nz=(city.height(x,z-2)-city.height(x,z+2))*.25+(this.get(i,j-1)-this.get(i,j+1))*.5*rate
      const blue=clamp(Math.round(204+lift*1940),0,255)
      const tint=(Math.round(city.vegetation(x,z)*255)<<16)|(Math.round(city.vegetation(x,z,true)*255)<<8)|blue
      const idx=b.count
      b.vertex([x,y,z],[nx,1,nz],tint,city.waterCycle?.(x,z)??0,(pad+i/N*size)/(size+2*pad),(pad+j/N*size)/(size+2*pad))
      vertices.set(k,idx)
      return idx
    }
    // A dyadic square has a unique integer centre. Mark its parents once,
    // creating just the shared midpoints needed to stitch adjacent levels.
    const mark=(x,z,min=2)=>{
      for(let span=min;span<=step;span*=2){
        const r=span/2
        const i=(x&-span)+r,j=(z&-span)+r,id=key(i,j)
        if(cuts.has(id))break
        cuts.add(id)
        lookup(i,j-r);lookup(i,j+r);lookup(i-r,j);lookup(i+r,j);lookup(i,j)
      }
    }
    // Add metre-scale samples on the graded river bank only. Adjacent cells
    // use the same anchored 8 m grid and agree about the split edge vertices.
    if(quay)for(let j=0;j<N;j+=step)for(let i=0;i<N;i+=step){
      const x=this.x+i/rate+4,z=this.z+j/rate+4
      const t=longitudinal(x,z),d=depth(x,z)
      const span=rate*refinement(t,d)
      if(span>=step)continue
      for(let a=i;a<i+step;a+=span)for(let b=j;b<j+step;b+=span)mark(a,b,span)
    }
    for(const id of this.surface.keys()){
      const x=id&2047,z=id>>11
      mark(x,z);mark(x-1,z);mark(x,z-1);mark(x-1,z-1)
    }
    const edge=(x,z,u,v,c)=>{
      const i=(x+u)*.5,j=(z+v)*.5
      if(Number.isInteger(i)&&Number.isInteger(j)&&vertices.has(key(i,j))){
        edge(x,z,i,j,c);edge(i,j,u,v,c)
      }else b.i.push(c,lookup(x,z),lookup(u,v))
    }
    const visit=(x,z,span)=>{
      const r=span/2,i=x+r,j=z+r,u=x+span,v=z+span
      if(span>1&&cuts.has(key(i,j))){
        visit(x,z,r);visit(i,z,r);visit(x,j,r);visit(i,j,r)
      }else if(span>1&&(vertices.has(key(i,z))||vertices.has(key(i,v))||vertices.has(key(x,j))||vertices.has(key(u,j)))){
        const c=lookup(i,j)
        edge(x,z,x,v,c);edge(x,v,u,v,c);edge(u,v,u,z,c);edge(u,z,x,z,c)
      }else{
        const a=lookup(x,z),d=lookup(x,v),e=lookup(u,v),f=lookup(u,z)
        b.i.push(a,d,e,a,e,f)
      }
    }
    for(let j=0;j<N;j+=step)for(let i=0;i<N;i+=step)visit(i,j,step)
    return b.geometry()
  }
}
