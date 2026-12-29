import {Batch,tint} from './mesh.js'
import {TAU,random} from './geo.js'

const tones=[0xee4726,0xf4af1c,0xf9eedc,0xc582bd]
// One real, drooping corolla above the massed planting. Grouped into just
// two instanced draws for all plants that come inside the near detail range.
export function blossom(variant){
  const b=new Batch(),r=random(893235+variant*91377)
  const center=variant?[.21,1,-.078]:[-.18,.912,.11],height=center[1]
  function near(x,y,z){return [x+center[0],y+height,z+center[2]]}
  const angle=r()*TAU
  for(let i=0;i<2;i++){
    const u=i?.015:0,v=i?0:.015
    b.quad([-u,0,-v],[u,0,v],near(u,0,v),near(-u,0,-v),0x637b28,13,null,[0,1,0],0x819438)
  }
  for(let j=0;j<7;j++){
    const f=.17+.0934*j,a=j*2.39+angle,u=Math.cos(a),v=Math.sin(a)
    const w=.103+.055*r(),d=.38+.1*r()
    const x=f*center[0],z=f*center[2]
    const c=j<4?0x546532:0x889b43
    const base=[x,f*height,z]
    const tip=[x+u*d,f*height+.117,z+v*d]
    const mid=[x+u*d*.51,f*height+.093,z+v*d*.51]
    for(const s of [-1,1]){
      const normal=[-v*s,.733,u*s]
      const e=[mid[0]-s*v*w,mid[1]+.042,mid[2]+s*u*w]
      b.tri(base,e,mid,tint(c,s>0?.719:.575),13,normal,[.5,f,0,f+.044,.5,f+.086])
      b.tri(mid,e,tip,c,13,normal,[.5,f+.086,0,f+.044,.5,f+.178])
    }
  }
  const count=variant?9:13
  for(let j=0;j<count;j++){
    const a=angle+(j+r()*.227)*TAU/count,u=Math.cos(a),v=Math.sin(a)
    const l=.223+r()*.048,w=.067+r()*.02
    const lean=.107*u-.054*v
    const cup=.059+.022*r()+lean
    const p=(s,d,h)=>near(u*d-v*s,h,v*d+u*s)
    const pt=p(0,.026,-.027)
    const normal=[-.319*u,.913,-.319*v]
    const left=p(-w,.62*l,cup*.654),right=p(w,.62*l,cup*.718)
    const end=p(-.719*w,l,cup),end2=p(.61*w,l,cup+.008)
    b.tri(pt,left,right,0xeccabe,14,normal,[.5,.82,0,.94,1,.94])
    b.quad(left,right,end2,end,0xf9ead9,14,[0,.94,1,1],normal,0xffffff)
    const a1=near(.073*u,.021,.073*v),a2=near(.073*Math.cos(a+.812),.021,.073*Math.sin(a+.812))
    b.tri(a1,a2,near(0,.05,0),j%2?0xffbe24:0xe69621,13,[u,.951,v],[0,.961,1,.93,.5,1])
  }
  return b.geometry()
}
export function bloomScatter(detail,cells,p){
  if(p.alt>5)return
  const rad=detail.radius.value*.83
  for(const cell of cells.values())if(cell.blooms){
    for(const [x,z,height,stem,angle,kind] of cell.blooms){
      if((x-p.x)**2+(z-p.z)**2>rad*rad)continue
      const w=stem*.612
      detail.add(17+(Math.floor(angle*7)&1),x,z,w,stem,w,angle,tones[kind],1,height)
    }
  }
}
