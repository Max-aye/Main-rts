// A small geometry builder. Static geometry is merged by neighbourhood, not
// submitted as an individual draw call for every window, kerbstone or leaf.
import * as T from 'three'
import {TAU,along,clamp} from './geo.js'

export const M={
  plain:0,plaster:1,brick:2,concrete:3,roof:4,bark:5,glass:6,window:7,display:8,
  sign:9,metal:10,autoGlass:11,leaf:12,oak:13,pine:14,light:15,panel:16,
  flat:17,plastic:18,shingle:19,fence:20,grass:21,asphalt:22,far:23,whiteBrick:24,
  rail:25,halo:26,rubber:27,log:28,flower:29,arch:30,lattice:31,cladding:32,
  blind:33,wood:34,track:48,wire:49,mosaic:51,slab:52,homeWindow:53,veranda:54,balcony:55,board:56,timber:57,cabin:58,tin:59,slate:60,plinth:61,paling:62,fenceSheet:63,plating:64,
  // 65–69 are reserved for tree bark and sprays in saplings.js.
  door:70,kerb:71,tactile:72,hatch:73,table:74,grate:75,gutter:76,pane:77,loam:78,gate:79,felt:80,cinder:81,vent:82,
  stucco:83,limewash:84,firedBrick:85,precast:86,ceramic:87,curtainWall:88,metalSkin:89,oldBrick:90,tie:91,oxidised:92,wash:93,turf:94,formed:95,jet:96,fountain:97,mineral:100,basalt:101,pool:102,hedge:103,floret:104,boulder:105,satin:106,engraved:107,farBlank:108,foyer:109,revetment:110,plume:111,poolRim:112,ironBars:113,chainLink:114,woodSlats:115,railBars:116
}
export function rgb(v) {
  if(typeof v==='number')return v
  if(typeof v==='string')return parseInt(v.replace(/^#/,''),16)
  return 0xffffff
}
export function tint(c,f,g=f,b=f) {
  return (clamp((c>>16)*f,0,255)<<16) | (clamp(((c>>8)&255)*g,0,255)<<8) | clamp((c&255)*b,0,255)
}
export const frame=(x,z,u=1,v=0)=>({x,z,u,v})
export function local(f,t,d=0,u=1,v=0) {
  const [x,z]=along(f,t,d)
  return frame(x,z,f.u*u-f.v*v,f.v*u+f.u*v)
}
export const pos=(f,t,y,d=0)=>[f.x+f.u*t-f.v*d,y,f.z+f.v*t+f.u*d]
export function normal(a,b,c) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u,l=Math.hypot(X,Y,Z)||1
  return [X/l,Y/l,Z/l]
}
export class Batch {
  v=[]
  i=[]
  c=[]
  get count(){return this.c.length>>2}
  vertex(p,n,c,m,u=0,v=0){
    this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v)
    this.c.push((c>>16)&255,(c>>8)&255,c&255,m)
  }
  tri(a,b,c,col,m=0,n=null,uvs=null) {
    const k=this.count
    n=n||normal(a,b,c)
    const uv=uvs||[0,0,1,0,.5,1]
    this.vertex(a,n,col,m,uv[0],uv[1]);this.vertex(b,n,col,m,uv[2],uv[3]);this.vertex(c,n,col,m,uv[4],uv[5])
    this.i.push(k,k+1,k+2)
  }
  quad(a,b,c,d,col,m=0,uv=null,n=null,top=null){
    const k=this.count
    n=n||normal(a,b,d)
    const u0=uv?uv[0]:0,v0=uv?uv[1]:0,u1=uv?uv[2]:1,v1=uv?uv[3]:1
    this.vertex(a,n,col,m,u0,v0);this.vertex(b,n,col,m,u1,v0)
    this.vertex(c,n,top??col,m,u1,v1);this.vertex(d,n,top??col,m,u0,v1)
    this.i.push(k,k+1,k+2,k,k+2,k+3)
  }
  // Coordinates along a facade (t), above datum (y), outwards (d).
  face(f,t,y,d,w,h,c,m=0,uv=null,top=null){
    const l=t-w*.5,r=l+w
    this.quad(pos(f,l,y,d),pos(f,r,y,d),pos(f,r,y+h,d),pos(f,l,y+h,d),c,m,uv,[-f.v,0,f.u],top)
  }
  flat(f,t,y,d,w,depth,c,m=0,uv=null){
    const a=t-w*.5,b=t+w*.5,n=d-depth*.5,s=d+depth*.5
    this.quad(pos(f,a,y,s),pos(f,b,y,s),pos(f,b,y,n),pos(f,a,y,n),c,m,uv,[0,1,0])
  }
  box(f,t,y,d,w,h,depth,c,m=0,skip=0){
    const l=t-w*.5,r=l+w,b=d-depth*.5,a=b+depth
    const l0=pos(f,l,y,a),r0=pos(f,r,y,a),l1=pos(f,l,y+h,a),r1=pos(f,r,y+h,a)
    const l2=pos(f,l,y,b),r2=pos(f,r,y,b),l3=pos(f,l,y+h,b),r3=pos(f,r,y+h,b)
    this.quad(l0,r0,r1,l1,c,m,null,[-f.v,0,f.u])
    if(!(skip&1))this.quad(r2,l2,l3,r3,c,m,null,[f.v,0,-f.u])
    this.quad(l2,l0,l1,l3,c,m,null,[-f.u,0,-f.v])
    this.quad(r0,r2,r3,r1,c,m,null,[f.u,0,f.v])
    if(!(skip&2))this.quad(l1,r1,r3,l3,c,m,null,[0,1,0])
    if(!(skip&4))this.quad(l2,r2,r0,l0,tint(c,.73),m,null,[0,-1,0])
  }
  column(x,y,z,r,h,c,m=0,n=8,r2=r,start=0,cap=true){
    const k=this.count
    for(let i=0;i<=n;i++){
      const a=i*TAU/n+start,u=Math.sin(a),v=Math.cos(a),normal=[u,(r-r2)/h,v]
      this.vertex([x+u*r,y,z+v*r],normal,c,m,i/n,0)
      this.vertex([x+u*r2,y+h,z+v*r2],normal,c,m,i/n,1)
      if(i){
        const j=k+i*2
        this.i.push(j-2,j,j+1,j-2,j+1,j-1)
      }
    }
    if(cap&&r2>.001){
      const o=this.count
      this.vertex([x,y+h,z],[0,1,0],c,m)
      for(let i=0;i<=n;i++){
        const a=i*TAU/n+start
        this.vertex([x+r2*Math.sin(a),y+h,z+r2*Math.cos(a)],[0,1,0],c,m)
        if(i)this.i.push(o,o+i,o+i+1)
      }
    }
  }
  pole(f,t,y,d,r,h,c,m=0,n=8,r2=r){
    const [x,z]=along(f,t,d)
    this.column(x,y,z,r,h,c,m,n,r2)
  }
  rod(a,b,r,c,m=0,n=5,r2=r){
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],l=Math.sqrt(u*u+v*v+w*w)
    if(l<1e-5)return
    const axis=Math.abs(v/l)>.95?[1,0,0]:[0,1,0]
    const x=normal([0,0,0],[u,v,w],axis)
    const y=normal([0,0,0],[u,v,w],x)
    const k=this.count
    for(let j=0;j<=n;j++){
      const s=Math.sin(j*TAU/n),t=Math.cos(j*TAU/n),X=x[0]*t+y[0]*s,Y=x[1]*t+y[1]*s,Z=x[2]*t+y[2]*s
      const N=[X,Y,Z]
      this.vertex([a[0]+r*X,a[1]+r*Y,a[2]+r*Z],N,c,m,j/n,0)
      this.vertex([b[0]+r2*X,b[1]+r2*Y,b[2]+r2*Z],N,c,m,j/n,1)
      const p=k+j*2
      if(j)this.i.push(p-2,p,p+1,p-2,p+1,p-1)
    }
  }
  ball(x,y,z,rx,ry,rz,c,m=0,sides=8,bands=5){
    const k=this.count
    for(let i=0;i<=bands;i++){
      const a=(i/bands-.5)*Math.PI,h=Math.cos(a),v=Math.sin(a)
      for(let j=0;j<=sides;j++){
        const b=j/sides*TAU,u=h*Math.sin(b),w=h*Math.cos(b)
        this.vertex([x+rx*u,y+ry*v,z+rz*w],[u,v,w],c,m,j/sides,i/bands)
        if(i&&j){
          const p=k+i*(sides+1)+j,q=p-sides-1
          if(i>1)this.i.push(q-1,q,p)
          if(i<bands)this.i.push(q-1,p,p-1)
        }
      }
    }
  }
  geometry(){
    const geo=new T.BufferGeometry()
    const verts=new T.InterleavedBuffer(new Float32Array(this.v),8)
    geo.setAttribute('position',new T.InterleavedBufferAttribute(verts,3,0))
    geo.setAttribute('normal',new T.InterleavedBufferAttribute(verts,3,3))
    geo.setAttribute('uv',new T.InterleavedBufferAttribute(verts,2,6))
    geo.setAttribute('style',new T.Uint8BufferAttribute(this.c,4,false))
    geo.setIndex(this.i)
    geo.computeBoundingSphere()
    return geo
  }
  mesh(mat){
    const mesh=new T.Mesh(this.geometry(),mat)
    mesh.matrixAutoUpdate=false
    return mesh
  }
}
