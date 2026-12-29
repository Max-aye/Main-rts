import {RidgeView} from './ridge-view.js'
import * as T from 'three'
import {attachMirror,landscapeIndices} from './mirror-geometry.js'
import {ridgeEdge} from './ridge-grid.js'

// All rings share one index grid. The close rings follow the actual, much
// finer terrain within the city. Sampling falls off with subtended angle.
// h is the distance from the centre of a square to one of its sides.
export function ringRadius(i){
  if(i<32)return i*64
  if(i<48)return 2048+(i-32)*128
  if(i<60)return 4096+(i-48)*224
  if(i<76)return 6784+(i-60)*384
  if(i<90)return 12928+(i-76)*720
  return 23008+(i-90)*2080
}
const palette=[0x21342b,0x293d2d,0x2d462e,0x354e31,0x3c5434,0x415b37,0x486039,
  0x52683f,0x627445,0x6e7c4c,0x7d8956,0x899160,0x969a66,0x446375,0x8c8170,0xb5ab8c]
const sat=x=>x<0?0:x>1?1:x
export function ridgeGeometry(city,x,z){
  const u=Math.round(x/256)*256,v=Math.round(z/256)*256,s=96,n=s*2+1,count=n*n
  const p=new Float32Array(count*3),norm=new Float32Array(count*3),uv=new Float32Array(count*2),style=new Uint8Array(count*4)
  const indices=new Uint16Array((n-1)*(n-1)*6)
  const {ridges:r,bounds:[x0,z0,x1,z1]}=city
  let k=0,t=0
  for(let j=-s;j<=s;j++)for(let i=-s;i<=s;i++,k++){
    const ring=Math.max(Math.abs(j),Math.abs(i))
    const pitch=ring===0?64:ringRadius(ring)/ring
    const dx=i*pitch,dz=j*pitch,X=u+dx,Z=v+dz
    const edge=Math.min(X-x0,Z-z0,x1-X,z1-Z)
    const near=r?sat(edge/755):1
    const idx=near===1?0:r.colourIndex(X,Z)
    let y=near===1?0:r.height(X,Z)
    let c=palette[idx],water=idx===13?1:0
    if(near>0){
      const cover=city.getCover(X,Z)
      c=cover===80?0x487384:cover===50?0x9d9587:cover===10?0x364c30:0x78844f
      const trees=cover===10?city.vegetation(X,Z,true):0
      y+=(city.height(X,Z)+trees*7.9-y)*near
      water=cover===80?1:0
    }
    const a=k*3
    p[a]=X;p[a+1]=y-2.2-(dx*dx+dz*dz)/12742000;p[a+2]=Z
    const mask=Math.max(Math.abs(X),Math.abs(Z))
    uv[k*2]=water
    uv[k*2+1]=sat((ridgeEdge-mask)/3620)*sat((ringRadius(s)-ringRadius(ring))/6600)
    const b=k*4
    style[b]=c>>16;style[b+1]=c>>8;style[b+2]=c;style[b+3]=50
    if(j>-s&&i>-s){
      indices[t++]=k-n-1;indices[t++]=k-1;indices[t++]=k
      indices[t++]=k-n-1;indices[t++]=k;indices[t++]=k-n
    }
  }
  // Tangents need not be orthogonal on a square ring. Use both actual
  // displacements instead of assuming constant east and south cell widths.
  for(let k=0;k<count;k++){
    const a=k*3,lo=k%n===0?a:a-3,hi=k%n===n-1?a:a+3,north=k<n?a:a-3*n,south=k>=count-n?a:a+3*n
    const ax=p[hi]-p[lo],ay=p[hi+1]-p[lo+1],az=p[hi+2]-p[lo+2]
    const bx=p[south]-p[north],by=p[south+1]-p[north+1],bz=p[south+2]-p[north+2]
    const nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax
    const scale=1/Math.sqrt(nx*nx+ny*ny+nz*nz)
    norm[a]=nx*scale;norm[a+1]=ny*scale;norm[a+2]=nz*scale
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('normal',new T.BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('style',new T.BufferAttribute(style,4))
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.computeBoundingSphere()
  return geo
}
export function distant(city,graphics,x,z){
  const mesh=new T.Mesh(ridgeGeometry(city,x,z),graphics.far)
  attachMirror(mesh,graphics.reflection.material,landscapeIndices)
  const view=graphics.ridges=new RidgeView(mesh.geometry)
  mesh.userData.outer=view.quick.geo
  mesh.renderOrder=3;mesh.userData.release=()=>{
    if(graphics.ridges===view)graphics.ridges=null
    mesh.geometry.dispose()
  }
  return mesh
}
