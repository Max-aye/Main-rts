import {Land} from './surface.js'
import {frame,pos,M,tint} from './mesh.js'
import {clamp} from './geo.js'
import {baseHeight} from './road-profile.js'

// Mapped or modelled trees occasionally lie inside a mapped paved polygon. Leave
// openings for those roots aligned with the nearest paved path or avenue.
// The edging is a visual approximation, not mapped street furniture.
export function rootBed(b,city,t){
  const {x,z,scale,wide}=t
  const road=city.nearestLine(x,z,41,o=>o.k>=3&&o.k<=6)||
    city.nearestLine(x,z,22,o=>o.k<3)
  const len=road?Math.hypot(road.dx,road.dz):0
  const f=len>.01?frame(x,z,road.dx/len,road.dz/len):frame(x,z)
  const R=clamp(.721*scale*wide,.616,.941)
  t.bed=R
  const point=(u,v,h)=>{
    const p=pos(f,u,0,v)
    p[1]=baseHeight(city,p[0],p[2])+h
    return p
  }
  const corner=(u,v)=>point(u,v,.013)
  const C=corner(0,0),A=corner(-R,R),B=corner(R,R),D=corner(R,-R),E=corner(-R,-R)
  const soil=0x594734
  for(const [a,d] of [[A,B],[B,D],[D,E],[E,A]])b.tri(C,a,d,soil,M.loam,[0,1,0])
  const h=.058,border=.105
  // Follow the slope of the actual ground under the lip. Deliberately leave
  // narrow joints between the four cast sections of the surround.
  for(let n=0;n<4;n++){
    const u=n<2?1:-1
    const at=(a,d,y)=>n%2===0?point(u*a,u*d,y):point(-u*d,u*a,y)
    const col=tint(0x9a9082,.914+.056*Math.cos(t.a*11+n))
    const outer=R+border,a=-R+.002,e=outer-.003
    const A=at(a,outer,h),B=at(e,outer,h),C=at(e,R,h),D=at(a,R,h)
    b.quad(A,B,C,D,col,M.concrete)
    b.quad(at(a,outer,-.036),at(e,outer,-.036),B,A,col,M.concrete)
    b.quad(at(e,R,-.036),at(a,R,-.036),D,C,tint(col,.72),M.concrete)
    b.quad(at(e,outer,-.036),at(e,R,-.036),C,B,col,M.concrete)
  }
}

// Move part of the near scatter budget into a litter layer below the bole.
// Never replace a marked pavement or water unless it has an actual pit.
export function markRoots(habitat,x,z,t){
  const r=t.bed?.84*t.bed:clamp(t.scale*t.wide*(t.k===1?.593:.819),.34,1.327)
  const u=(t.x-x+96)*2,v=(t.z-z+96)*2
  for(let j=Math.max(0,Math.floor(v-2*r));j<Math.min(384,v+2*r);j++){
    for(let i=Math.max(0,Math.floor(u-2*r));i<Math.min(384,u+2*r);i++){
      const index=i+j*384,ground=habitat[index]&15
      if(ground===Land.void||!t.bed&&ground>Land.margin)continue
      if((u-i-.5)**2+(v-j-.5)**2>4*r*r)continue
      habitat[index]=Land.root
    }
  }
}
