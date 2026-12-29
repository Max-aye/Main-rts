import {stationWell,stationLevel} from './station-frame.js'
import {bankStride,Bank} from './bank.js'
import {clamp} from './geo.js'

// Sample a local water level at the visible bank. Use the same short edge
// lists as the distance atlases. There is no iteration over a city polygon.
export function waterLevel(city,cells,p,dx,dz,alt=0,previous=null){
  if(alt>180)return null
  const xw=stationWell.x-p.x,zw=stationWell.z-p.z,wd=xw*xw+zw*zw
  if(wd<36*36&&alt<37&&xw*dx+zw*dz>-5){
    return {x:stationWell.x,z:stationWell.z,type:Bank.pond,dist:Math.sqrt(wd),level:stationLevel(city)}
  }
  let basin
  if(alt<54)for(const c of cells.values())if(c.pools)for(const point of c.pools){
    const u=point.x-p.x,v=point.z-p.z,dist=Math.hypot(u,v)
    if(dist>81||u*dx+v*dz< -13||point.level>p.y-.2)continue
    if(!basin||dist<basin.dist)basin={...point,type:Bank.pond,dist}
  }
  if(basin)return basin
  let score=Infinity,bx=0,bz=0,type=0,plane=0,dist=0
  const limit=233+Math.min(126,alt*1.65)
  const reach=limit+102
  for(const c of cells.values()){
    const data=c.banks
    if(!data||Math.abs(c.x-p.x)>reach||Math.abs(c.z-p.z)>reach)continue
    for(const strip of data)for(let k=0;k<strip.length;k+=bankStride){
      const x=strip[k],z=strip[k+1],u=strip[k+2],v=strip[k+3],len=strip[k+4],r=strip[k+5],key=strip[k+6]
      if(key===Bank.stream&&r<1.46)continue
      const t=clamp((p.x-x)*u+(p.z-z)*v,0,len)
      const X=x+u*t,Z=z+v*t
      const a=X-p.x,b=Z-p.z,L=a*a+b*b
      if(L>limit*limit)continue
      const d=Math.sqrt(L)
      const dot=(a*dx+b*dz)/Math.max(1,d)
      const nd=Math.max(0,d-r)
      // A closer bank slightly outside the frustum can still be the
      // shoreline in front of the camera when it runs parallel to the path.
      const penalty=key===Bank.stream?46:0
      const weight=previous?.type===key?.871:1
      const s=(nd*(1+.86*(1-dot))+penalty)*weight
      if(s>score)continue
      if(dot<-.526&&nd>59+alt&&key!==Bank.amur)continue
      bx=X;bz=Z;type=key;score=s;dist=nd
      const step=key===Bank.stream?0:4.7
      plane=type===Bank.amur?0:city.height(X+step*v,Z-step*u)
    }
  }
  if(!type){
    const nearAmur=Math.abs(p.z+.81*p.x-3250)<650||Math.hypot(p.x-1640,p.z-8430)<1920
    if(!nearAmur)return null
    type=Bank.amur;dist=limit
  }
  if(plane>p.y-.2)return null
  // Small differences along the stream should not invalidate the cache at
  // each step, while large jumps and waterbody changes take effect at once.
  if(previous?.type===type&&Math.abs(plane-previous.level)<.055)plane=previous.level
  return {x:bx,z:bz,level:plane,type,dist}
}
