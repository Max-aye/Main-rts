import {stoneBasin} from './built-water.js'
import {DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {area} from './geo.js'

const grids=new WeakMap()
const address=(i,j)=>i*4096+j
// Stride: starting point, tangent, length, radius, feature type, seed.
// The shore is the outer water polygon or the inner rim of an island. A
// narrow stream represented only by a line has a radius on both sides.
export const bankStride=8
export const Bank={pond:1,lake:2,stream:3,silinka:4,amur:5}
function split(o){
  const grid=new Map()
  grids.set(o,grid)
  const type=o.p?Bank.stream:o.name==='Амур'?Bank.amur:o.id===-5796287?Bank.silinka:
    Math.abs(area(o.rings[0]))>50000?Bank.lake:Bank.pond
  const radius=o.p?o.w*.5:0
  let id=(o.id|0)*57
  const parts=o.p?[o.p]:o.rings
  for(let k=0;k<parts.length;k++){
    const p=parts[k],reverse=!o.p&&((area(p)>0)!==(k>0))
    let i=0
    const limit=o.p?p.length-2:p.length
    for(;i<limit;i+=2){
      const j=(i+2)%p.length,a=reverse?j:i,b=reverse?i:j
      const x=p[a],z=p[a+1],dx=p[b]-x,dz=p[b+1]-z,len=Math.hypot(dx,dz)
      if(len<.1)continue
      const u=dx/len,v=dz/len,pad=radius+10
      const left=Math.round((Math.min(x,p[b])-pad)/192),right=Math.round((Math.max(x,p[b])+pad)/192)
      const north=Math.round((Math.min(z,p[b+1])-pad)/192),south=Math.round((Math.max(z,p[b+1])+pad)/192)
      for(let m=left;m<=right;m++)for(let n=north;n<=south;n++){
        const key=address(m,n)
        let group=grid.get(key)
        if(!group)grid.set(key,group=[])
        group.push(x,z,u,v,len,radius,type,id%16777213)
      }
      id+=1
    }
  }
  for(const [key,a] of grid)grid.set(key,Float32Array.from(a))
  return grid
}
export function localBanks({areas,lines,x,z}){
  const key=address(x/192,z/192)
  let banks=null
  function read(o){
    const data=(grids.get(o)||split(o)).get(key)
    if(data)(banks||=[]).push(data)
  }
  for(const o of areas)if(o.type==='water'&&!stoneBasin(o))read(o)
  for(const o of lines)if(o.k===8&&o.name!=='Силинка')read(o)
  return banks
}
// α = unsigned metric distance to the waterline in 3 cm increments. The
// high-resolution street mask supplies the sign, including bridges. Write
// directly into the unused alpha of the contact-light texture. No additional
// live GPU allocations, samplers or fragment lookups for the shoreline.
export function bankField(bytes,N,x,z,rate,banks){
  const x0=x-(N-1)*.5/rate,z0=z-(N-1)*.5/rate
  for(const strip of banks)for(let k=0;k<strip.length;k+=bankStride){
    const u=strip[k+2],v=strip[k+3],L=strip[k+4],radius=strip[k+5]
    // Bound the loop by narrow sections even at a long diagonal edge.
    const count=Math.ceil(L/29),length=L/count
    const pad=7.65+radius,dx=u*length,dz=v*length
    for(let n=0;n<count;n++){
      const ax=strip[k]+dx*n-x0,az=strip[k+1]+dz*n-z0
      const a=Math.max(0,Math.floor((ax+Math.min(dx,0)-pad)*rate))
      const b=Math.min(N-1,Math.ceil((ax+Math.max(dx,0)+pad)*rate))
      const c=Math.max(0,Math.floor((az+Math.min(dz,0)-pad)*rate))
      const d=Math.min(N-1,Math.ceil((az+Math.max(dz,0)+pad)*rate))
      for(let j=c;j<=d;j++){
        const Z=j/rate-az
        for(let i=a,s=(j*N+a)*4+3;i<=b;i++,s+=4){
          const X=i/rate-ax
          const t=Math.max(-n*length,Math.min(L-n*length,X*u+Z*v))
          const sx=X-u*t,sz=Z-v*t,d2=sx*sx+sz*sz
          if(d2>=pad*pad)continue
          const val=Math.round(Math.abs(Math.sqrt(d2)-radius)/.03)
          if(val<bytes[s])bytes[s]=val
        }
      }
    }
  }
}
export function bankTexture(c,x,z,size,banks,anisotropy){
  const width=c.canvas.width
  const pixel=new Uint8Array(c.getImageData(0,0,width,width).data.buffer)
  bankField(pixel,width,x,z,size/192,banks)
  c.canvas.width=c.canvas.height=1
  const t=new DataTexture(pixel,width,width)
  t.onUpdate=()=>{t.image={data:null,width,height:width};t.onUpdate=null}
  t.anisotropy=anisotropy;t.flipY=false;t.generateMipmaps=true
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
  t.needsUpdate=true
  return t
}

// Far cells may lie entirely inside a water polygon and have no boundary
// within their padded bounds. Include them even when the local bank is empty.
export function waterInMask(mask){
  for(let i=2;i<mask.length;i+=4){
    if(mask[i]>190&&mask[i-2]<47&&mask[i-1]<49)return true
  }
  return false
}
