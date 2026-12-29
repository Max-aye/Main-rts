import earcut from 'earcut'
import {along,random,hash,area,clamp} from './geo.js'
import {M,pos,tint,rgb} from './mesh.js'
import {lockups} from './garage-plan.js'

const paint=[0x675143,0x645849,0x873f33,0x666358,0x56635b,0x495b58,0x514d45,0x7d7462,0x41494b,
  0x7f5041,0x604a43,0x724237,0x75837d,0x4f706b,0x435467,0x79564b,0x827360,0x485757,0x68605b]
const metals=[0x8c867c,0x6a6c68,0x887766,0x826b5d,0x6d6660]
const blocks=[0xb8aa98,0xb7afa2,0xa6a198,0xae9e87,0x918a7f,0x9b9790]
function pick(arr,r){return arr[Math.floor(r()*arr.length)]}
const rawIron=0x594d42
function paintGate(b,city,f,t,width,H,r,near,single){
  const y=city.height(...along(f,t))
  const color=tint(pick(paint,r),.813+.217*r())
  const w=Math.min(width-.297,single?3.012:2.556+.471*r())
  const h=clamp(H-.877+.344*r(),1.77,Math.min(3.136,H-.326))
  // Geometry establishes the silhouette, overhang, shadows and the skew of
  // a steel leaf on its hinges. Hardware and corrosion are drawn in the shader.
  b.face(f,t,y-.067,.059,w+.129,h+.174,0x352f2d)
  b.face(f,t,y-.033,.084,w,h+.069,color,M.gate)
  if(!near)return
  b.box(f,t,y+h+.094,.045,w+.328,.133,.216,tint(0xa6a193,.736+r()*.265),M.concrete,5)
  if(r()<.681){
    const t0=t+(r()>.5?1:-1)*w*.388
    const h0=Math.max(.083,Math.min(H-h-.389,.162))
    b.face(f,t0,y+H-.202-h0,.142,.239,h0,0x433d33,M.vent)
  }
  if(r()<.146){
    b.box(f,t,y+h+.17,.128,w+.314,.048,.416,0x776a5d,M.metal,5)
    b.face(f,t,y+h+.163,.341,w+.337,.076,0x564f42,M.rail)
  }
  if(r()<.259){
    const x=t+w*(r()-.5)*.8,h0=y+H-.131
    b.pole(f,x,h0,-1.207,.083,.891,rawIron,M.metal,5)
    b.flat(f,x,h0+.888,-1.207,.269,.272,0x574638,M.metal)
  }
}

function course(b,city,f,H,col,mat,m,points,near){
  const w=f.len,cap=0x665d52
  const p=(t,Y,d)=>pos(f,t,Y,d)
  const n=Math.max(1,Math.ceil(w/8))
  for(let i=0;i<n;i++){
    const a=w*i/n,e=w*(i+1)/n
    const [x,z]=along(f,a),y=city.height(x,z),y1=city.height(...along(f,e))
    const y0=y+H,Y=y1+H
    // Wall frames face outward and may run backwards around their ring.
    // Feed the roof triangulator the original perimeter order, including
    // all terrain subdivisions; never jump across a concave courtyard.
    if(f.sign<0)points.push(...along(f,w-a))
    else points.push(x,z)
    const panel=(low,top,d,c,kind,uv,light)=>b.quad(p(a,y+low,d),p(e,y1+low,d),p(e,y1+top,d),p(a,y+top,d),c,kind,uv,[-f.v,0,f.u],light)
    panel(-.683,H,0,tint(col,.73),mat,[a,-.683,e,H],col)
    if(!near)continue
    panel(-.53,.364,.023,0x67574a,M.plinth,[a,-.53,e,.364])
    panel(H-.178,H+.054,.124,cap,M.metal,[a,0,e,1])
    b.quad(p(a,y0+.054,.133),p(e,Y+.054,.133),p(e,Y+.044,-.312),p(a,y0+.044,-.312),m,M.felt)
    b.quad(p(e,Y-.178,.133),p(a,y0-.178,.133),p(a,y0-.206,-.026),p(e,Y-.206,-.026),0x55493d,M.concrete)
  }
}
function cap(b,city,coords,holes,h,color,kind){
  const idx=earcut(coords,holes)
  const start=b.count
  for(let i=0;i<coords.length;i+=2){
    const x=coords[i],z=coords[i+1]
    b.vertex([x,city.height(x,z)+h,z],[0,1,0],color,kind,x,z)
  }
  for(const i of idx)b.i.push(start+i)
}

export function garages(b,city,o,lod){
  const single=Math.abs(area(o.rings[0]))<69
  const near=lod===0,r=random(hash(o.id+o.index*67831))
  const H=o.h,m=o.roofColor?rgb(o.roofColor):tint(pick(metals,r),.638+r()*.525)
  const mat=o.mat==='brick'?M.whiteBrick:o.mat==='metal'?M.fenceSheet:o.mat==='wood'?M.timber:
    o.mat==='concrete'?M.cinder:single||r()<.253?M.fenceSheet:r()<.437?M.cinder:r()<.76?M.whiteBrick:M.brick
  const col=o.color?rgb(o.color):mat===M.brick?0xa67051:mat===M.fenceSheet?pick(metals,r):pick(blocks,r)
  const covering=o.tags?.['roof:material']
  const roof=covering==='metal'||mat===M.fenceSheet&&covering!=='tar_paper'?M.tin:M.felt
  const walls=lockups(city,o)
  const points=[],holes=[]
  for(const item of walls){
    const {f,bays}=item
    course(b,city,f,H,col,mat,m,points,near)
    if(lod>=2)continue
    const g=random(hash(o.index*43117+item.i+457))
    for(const bay of bays)paintGate(b,city,f,bay.t,bay.width,H,g,near,single)
  }
  for(let i=1;i<o.rings.length;i++){
    holes.push(points.length/2)
    const p=o.rings[i]
    for(let j=0;j<p.length;j+=2){
      const k=(j+2)%p.length
      const x=p[j],z=p[j+1],dx=p[k]-x,dz=p[k+1]-z,len=Math.hypot(dx,dz)
      if(len<.056)continue
      course(b,city,{x,z,u:dx/len,v:dz/len,len},H,col,mat,m,points,false)
    }
  }
  cap(b,city,points,holes,H,m,roof)
}
