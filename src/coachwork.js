import * as T from 'three'
import {mix,TAU} from './geo.js'

export const V={
  base:0,finish:1,metal:2,hard:3,glass:4,seal:5,tyre:6,wheel:7,light:8,rear:9,amber:10,
  grille:11,number:12,signal:13,cloth:14,destination:15,mirror:16,tread:17,stop:18,vent:19,
  projector:20,reflector:21,flute:22,tail:23,marker:24,disc:25,glassEdge:26,screen:27,head:28,cut:29
}
export const style=(mat,col=0xffffff)=>[col,mat]
export const coat=style(V.finish),chrome=style(V.metal,0xd1d4d7),dark=style(V.seal,0x15181b),
  well=style(V.base,0x0b0c0e),trim=style(V.hard,0x26282a),rim=style(V.wheel,0xadb3b8)
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
export const times=(v,f)=>[v[0]*f,v[1]*f,v[2]*f]
export const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const length=v=>Math.hypot(v[0],v[1],v[2])
export const norm=v=>times(v,1/(length(v)||1))
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const arr=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export const seq=n=>Array.isArray(n)?n:arr(n,u=>u)
export const sq=a=>a*a
export const spow=(a,k)=>Math.sign(a)*Math.pow(Math.abs(a),k)
export const side=s=>[s,0,0]
export const end=s=>[0,0,s]
const zero=[0,0,0]
export function strip(n,point,offset){
  const line=arr(n,point)
  return [line,line.map((p,i)=>plus(p,offset(i/n)))]
}

// One indexed draw per type and LOD, plus a shared transparent pass over
// the nearest windows. Normals are smoothed within each stamped panel.
// Joint ids 1..4 are wheels. All other attributes remain static on the GPU.
export class Shell{
  p=[];n=[];s=[];uv=[];i=[];move=[];joint=0
  constructor(level=0){
    this.level=level;this.near=level===0;this.far=level===2
  }
  steps(fine,mid,far){return this.near?fine:this.far?far:mid}
  add(p,n,[color,k],u=0,v=0){
    const shade=p[3]??1
    this.p.push(p[0],p[1],p[2])
    this.n.push(n[0],n[1],n[2])
    this.s.push(Math.min(255,Math.round((color>>16)*shade)),Math.min(255,Math.round(((color>>8)&255)*shade)),Math.min(255,Math.round((color&255)*shade)),k)
    this.uv.push(u,v);this.move.push(this.joint)
  }
  // The orientation hint is independent of the surface parametrisation.
  // Optional per-vertex normals keep wrapped surfaces completely smooth.
  patch(mat,outward,ns,nt,point,options={}){
    const u=seq(ns),v=seq(nt),W=u.length,H=v.length
    const base=this.move.length,pts=[]
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)pts.push(point(u[i],v[j],i,j))
    const {normal,tiles}=options
    const get=(i,j)=>pts[i+j*W]
    const du=(i,j)=>diff(get(Math.min(W-1,i+1),j),get(Math.max(0,i-1),j))
    const dv=(i,j)=>diff(get(i,Math.min(H-1,j+1)),get(i,Math.max(0,j-1)))
    const mi=W>>1,mj=H>>1
    const hint=typeof outward==='function'?outward(u[mi],v[mj]):outward
    let flip=dot(cross(du(mi,mj),dv(mi,mj)),hint)<0
    if(options.flip!==undefined)flip=options.flip
    const sign=flip?-1:1
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const p=get(i,j)
      let n=normal?normal(u[i],v[j],p,i,j):norm(times(cross(du(i,j),dv(i,j)),sign))
      if(n[0]===0&&n[1]===0&&n[2]===0)n=typeof outward==='function'?outward(u[i],v[j]):outward
      const uv=tiles?tiles(u[i],v[j],p,i,j):null
      this.add(p,n,mat,uv?uv[0]:u[i],uv?uv[1]:v[j])
      if(i&&j){
        const c=base+j*W+i,a=c-W-1,b=a+1,d=c-1
        if(flip)this.i.push(a,d,b,b,d,c)
        else this.i.push(a,b,d,b,c,d)
      }
    }
  }
  // Simple prismatic solids, optionally oriented in a local orthogonal frame.
  block(mat,p,size,x=X,y=Y,z=Z){
    const d=[x,y,z],h=size.map(q=>q*.5)
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3
      for(const s of [-1,1]){
        const v=times(d[i],s),c=plus(p,times(v,h[i]))
        this.patch(mat,v,1,1,(a,b)=>plus(c,plus(times(d[j],(2*a-1)*h[j]),times(d[k],(2*b-1)*h[k]))))
      }
    }
  }
  ball(mat,center,radii,ns=12,nt=6,power=1,axis=null){
    const point=(u,v)=>{
      const a=u*TAU,b=(v-.5)*Math.PI
      const x=radii[0]*spow(Math.cos(a)*Math.cos(b),power),
            y=radii[1]*spow(Math.sin(b),power),
            z=radii[2]*spow(Math.sin(a)*Math.cos(b),power)
      return axis?plus(center,plus(plus(times(axis[0],x),times(axis[1],y)),times(axis[2],z))):[center[0]+x,center[1]+y,center[2]+z]
    }
    const radial=(u,v)=>norm(diff(point(u,v),center))
    this.patch(mat,radial,ns,nt,point,{flip:true})
  }
  tube(mat,line,r,steps=6,cap=true,axis=null){
    if(line.length<2)return
    const last=line.length-1,rad=typeof r==='function'?r:()=>r
    let side=axis
    const frames=line.map((p,j)=>{
      const tangent=norm(diff(line[Math.min(last,j+1)],line[Math.max(0,j-1)]))
      if(!side)side=Math.abs(tangent[1])>.86?X:Y
      const b=norm(cross(tangent,side))
      side=cross(b,tangent)
      return [side,b,tangent]
    })
    const normal=(a,b,_,i,j)=>{
      const [x,y]=frames[j]
      return plus(times(x,Math.cos(TAU*a)),times(y,Math.sin(TAU*a)))
    }
    this.patch(mat,zero,steps,last,(a,b,i,j)=>plus(line[j],times(normal(a,b,null,i,j),rad(b,j))),{flip:false,normal})
    if(cap)for(const j of [0,last]){
      const w=j?1:-1,n=times(frames[j][2],w)
      this.patch(mat,n,steps,1,(a,b)=>plus(line[j],times(normal(a,0,null,0,j),rad(j/last,j)*b)),{flip:w>0,normal:()=>n})
    }
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.i)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('normal',new T.Int16BufferAttribute(this.n.map(x=>Math.round(x*32767)),3,true))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('plating',new T.Uint8BufferAttribute(this.s,4,false))
    geo.setAttribute('joint',new T.Uint8BufferAttribute(this.move,1))
    return geo
  }
}
