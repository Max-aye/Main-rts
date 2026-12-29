import {Batch,tint} from './mesh.js'
import {TAU,random} from './geo.js'

function shadow(b,w,h,y){
  b.quad([-w,y,-h],[w,y,-h],[w,y,h],[-w,y,h],0xffffff,0,null,[0,1,0])
}
// Smooth asymmetrical profiles. The lower ring is buried in the sand, so
// small errors in a sloped triangle cannot reveal a hollow underside.
export function cobble(slab){
  const b=new Batch(),n=slab?8:10,r=random(slab?74712:71388)
  const rings=slab?[[-.377,.729],[.051,.961],[.531,1.], [.941,.652],[1.021,.151]]:
    [[-.342,.646],[.046,.947],[.38,.965],[.773,.713],[.966,.408],[1.026,.108]]
  const rim=Array.from({length:n},(_,i)=>{
    const a=TAU*(i+r()*.217)/n
    const radius=.868+r()*.242
    return [Math.cos(a)*radius,Math.sin(a)*radius]
  })
  for(let i=0;i<rings.length;i++)for(let j=0;j<n;j++){
    const [y,s]=rings[i],[dx,dz]=rim[j]
    const x=dx*s+.126*y,z=dz*s-.139*y,h=y+.064*(r()-.53)+.113*x
    const rise=(y-.136)*(slab&&i===3?3.116:1.168)
    const col=tint(0xffffff,.803+.141*y+.053*r())
    b.vertex([x,h,z],[dx*s-.083,rise,dz*s],col,8,j/n,y)
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const k=i*n+j,l=i*n+(j+1)%n
    b.i.push(k-n,k,l,k-n,l,l-n)
  }
  const o=(rings.length-1)*n
  for(let i=1;i<n-1;i++)b.i.push(o,o+i+1,o+i)
  shadow(b,1.461,1.482,.032)
  return b.geometry()
}
// Stripped bark with an off-axis splintered end.
export function driftwood(){
  const b=new Batch(),n=7,r=random(870772)
  const sections=[[-.5,.183,.034,.426],[-.412,.354,-.053,.56],[-.145,.514,.064,.677],[.16,.403,.029,.496],[.421,.479,.173,.41],[.5,.613,.149,.246]]
  for(let i=0;i<sections.length;i++)for(let j=0;j<n;j++){
    const [t,y,d,radius]=sections[i]
    const a=TAU*(j+.026*i)/n,s=Math.sin(a),c=Math.cos(a)
    const w=radius*(.866+.211*r())
    b.vertex([t+.033*(r()-.5),y+s*w,d+c*w],[0,s,c],
     tint(j===1||j===3?0xeed4b9:0xbaab92,.791+.28*r()),9,j/n,i/5)
  }
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++){
    const k=i*n+j,l=i*n+(j+1)%n
    b.i.push(k-n,k,l,k-n,l,l-n)
  }
  for(const start of [0,(sections.length-1)*n])for(let i=1;i<n-1;i++)b.i.push(start,start+i,start+i+1)
  for(const sign of [-1,1]){
    const a=[.17*sign,.514,0],c=[.363*sign,.828,.728*sign],d=[.41*sign,1.066,.991*sign]
    for(const dir of [-1,1]){
      const P=(p,s,w)=>[p[0]+s*w*.169,p[1]+w*s*dir,p[2]]
      b.quad(P(a,-1,.183),P(a,1,.183),P(c,1,.137),P(c,-1,.137),0xa89778,9,null,[.16,1,.148])
      b.tri(P(c,-1,.137),P(c,1,.137),d,0xf1d3ac,9,[.27,1,.522])
    }
  }
  shadow(b,.66,1.193,.046)
  return b.geometry()
}
function cattail(b,u,v,x,z,h){
  const point=(t,w,q=0)=>[x+u*t*.352+v*w+u*q,t*h,z+v*t*.352-u*w+v*q]
  const n=[u,.08,v]
  for(let i=0;i<2;i++){
    const P=(t,w)=>point(t,i?w:0,i?0:w)
    b.quad(P(-.075,-.022),P(-.075,.022),P(1,.018),P(1,-.018),0xb6b874,10,[0,0,1,h],n,0xceb987)
  }
  const count=5
  for(let i=0;i<count;i++){
    const a=i*TAU/count,c=(i+1)*TAU/count
    const p=(t,r,k)=>point(t,Math.cos(k)*r,Math.sin(k)*r)
    const N=[u*Math.sin(a)+v*Math.cos(a),.156,v*Math.sin(a)-u*Math.cos(a)]
    b.quad(p(.828,.041,a),p(.828,.041,c),p(.951,.047,c),p(.951,.047,a),0x562e20,11,[0,h*.821,1,h*.954],N,0x78442a)
    b.tri(p(.951,.047,a),p(.951,.047,c),point(.971,0),0x8f663e,11,[0,1,0],[0,h*.954,1,h*.954,.5,h*.971])
  }
}
export function bulrush(heads,coarse=false){
  const b=new Batch(),r=random(heads?4102:37254)
  const n=heads?12:14
  for(let i=0;i<n;i++){
    const a=(i+r()*.926)*2.39996,u=Math.cos(a),v=Math.sin(a)
    const h=.373+.673*r(),width=.03+.041*r(),bend=.341+1.116*r(),root=.195*r()
    const sides=[u,.19,v]
    const p=(t,s)=>{
      const d=root+bend*(.216*t+.902*t*t*t)
      const w=s*width*(coarse?1.39:1)*(1-.663*t*t)
      return [u*d+v*w,h*(t-.183*bend*t*t*t),v*d-u*w]
    }
    const dry=i%6===1
    const color=dry?0xeabc87:0xbac991,middle=dry?0xd4b66b:0xb7d181
    const tint1=tint(dry?0xf9d898:0xd3db98,.764+.234*r())
    const Y=t=>p(t,0)[1]
    if(coarse){
      if(i%2!==0)continue
      b.tri(p(-.11,-1.3),p(-.11,1.3),p(1,0),middle,10,sides,[0,0,1,0,.5,Y(1)])
      continue
    }
    b.quad(p(-.11,-1),p(-.11,1),p(.544,1),p(.544,-1),tint(color,.512),10,[0,0,1,Y(.544)],sides,middle)
    b.quad(p(.544,-1),p(.544,1),p(.867,1),p(.867,-1),middle,10,[0,Y(.544),1,Y(.867)],sides,tint1)
    b.tri(p(.867,-1),p(.867,1),p(1,0),tint1,10,[u,.413,v],[0,Y(.867),1,Y(.867),.5,Y(1)])
  }
  if(heads&&coarse){
    b.tri([-.046,0,0],[.046,0,0],[.117,.999,.275],0xc3bb82,10,[0,1,0],[0,0,1,0,.5,1])
    b.quad([.05,.823,.216],[.16,.823,.216],[.17,.975,.262],[.06,.975,.262],0x592c16,11,[0,.82,1,.97],[0,1,0])
  }else if(heads){
    cattail(b,.28,.96,.01,-.056,1)
    cattail(b,-.84,.54,-.055,.084,.783)
  }
  if(!coarse)shadow(b,.688,.695,.009)
  return b.geometry()
}
export function ripple(){
  const b=new Batch()
  b.quad([-1,.01,-1],[-1,.01,1],[1,.01,1],[1,.01,-1],0xffffff,12,[0,0,1,1],[0,1,0])
  return b.geometry()
}
