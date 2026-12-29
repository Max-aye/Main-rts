import {Batch,M} from './mesh.js'
import {baseHeight} from './road-profile.js'
import {along} from './geo.js'

// An OSM way can run for kilometres through road junctions, the middle of
// an avenue, and its own right of way. Split it once in world coordinates.
// Ground paint and the physical rails use exactly the same runs, including
// the clipped pieces of a curve in adjacent streamed tiles.
const cache=new WeakMap()
export function sections(city,line){
  if(cache.has(line))return cache.get(line)
  const p=line.p,trams=line.tags?.railway==='tram'
  if(!trams)return [line]
  const result=[]
  let last
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z
    const n=Math.ceil(Math.hypot(dx,dz)/5.5)
    for(let k=0;k<n;k++){
      const cut=(k+.5)/n
      const paved=city.streetMargin(x+dx*cut,z+dz*cut)<3.35
      if(!last||last.paved!==paved){
        const X=x+dx*k/n,Z=z+dz*k/n
        if(k>0)last.p.push(X,Z)
        result.push(last={p:[X,Z],paved})
      }
      if(k===n-1)last.p.push(p[i],p[i+1])
    }
  }
  cache.set(line,result)
  return result
}

// The apparent width of each flange is integrated over a screen pixel
// by the track shader. Extra transparent space beside the head gives it
// room to stay continuous even when seen from low down the street.
export function embeddedRails(b,city,f,l,r,total){
  const pane=b.panes??=new Batch()
  const at=(t,d)=>{
    const [x,z]=along(f,t,d)
    return [x,baseHeight(city,x,z)+.014,z]
  }
  const span=.64
  for(let a=l;a<r;a+=3.8){
    const e=Math.min(r,a+3.8)
    for(const s of [-1,1]){
      const near=s*(.76-span),far=s*(.76+span)
      pane.quad(at(a,near),at(e,near),at(e,far),at(a,far),
        0x49443e,M.track,[total+a,-span,total+e,span],[0,1,0])
    }
  }
}

// Rail spacing and height on a separate right of way. The supports have
// their own thickness and their phase is tied to the length of the way.
export function openRails(b,city,f,l,r,total,near,pixel){
  const height=(t,d=0)=>baseHeight(city,...along(f,t,d))
  const end=(t,d,h)=>{const [x,z]=along(f,t,d);return [x,baseHeight(city,x,z)+h,z]}
  for(let a=l;a<r;a+=6.125){
    const e=Math.min(r,a+6.125)
    const crossing=pixel(...along(f,(a+e)*.5))>0xc00000
    if(crossing){embeddedRails(b,city,f,a,e,total);continue}
    const strip=(d,w,h,col,mat)=>{
      b.quad(end(a,d+w,h),end(e,d+w,h),end(e,d-w,h),end(a,d-w,h),col,mat,null,[0,1,0])
    }
    for(const d of [-.76,.76]){
      strip(d,.074,.113,0x453832,M.oxidised)
      strip(d,.035,.231,0x827b72,M.rail)
      if(!near)continue
      for(const s of [-1,1]){
        const u=d+s*.025
        b.quad(end(a,u,.117),end(e,u,.117),end(e,u,.226),end(a,u,.226),s>0?0x624a3d:0x54433a,M.oxidised)
      }
    }
    if(!near)continue
    for(let t=Math.ceil((a+total)/.68)*.68-total;t<e;t+=.68){
      const [x,z]=along(f,t)
      const cross=(height(t,1.26)-height(t,-1.26))/2.52
      const slope=(height(t+.25)-height(t-.25))*2
      const ties=b.ties??=[]
      ties.push(x,height(t),z,f.u,f.v,cross,slope)
    }
  }
}
