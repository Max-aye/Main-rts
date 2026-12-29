import {Batch,M,pos,tint} from './mesh.js'
import {TAU,random} from './geo.js'
import {stationLevel,stationWell,wellRadius} from './station-frame.js'

const f=stationWell
const basalt=0x474741,coal=0x333632,ledge=0x64625b,rust=0x645346
const ring=(r,a,h)=>pos(f,Math.sin(a)*r,h,Math.cos(a)*r)

// Individual curved fascia stones. Leave the narrow joint visible against a
// backing ring, and light the two chamfers independently of the polished top.
function parapet(b,y,near){
  const n=near?64:32,rand=random(93382)
  const r=wellRadius,inside=r-.57,high=y+.561
  b.column(f.x,y-.244,f.z,r-.044,.696,0x35312d,M.concrete,n,r-.044,0,false)
  for(let i=0;i<n;i++){
    const a=TAU*(i+.007)/n,d=TAU*(i+.993)/n
    const c=tint(basalt,.906+rand()*.176)
    const face=(w,h,s,v,col,mat=M.basalt)=>{
      b.quad(ring(w,a,h),ring(w,d,h),ring(s,d,v),ring(s,a,v),col,mat)
    }
    face(r-.014,y-.128,r-.014,high-.114,c)
    face(r+.028,high-.114,r+.028,high-.023,tint(c,1.22))
    face(r+.028,high-.023,r+.006,high,tint(ledge,1.16))
    face(r+.006,high,inside,high,tint(c,1.143))
    face(inside,high,inside-.02,high-.021,ledge)
    face(inside-.02,high-.021,inside-.02,y+.181,coal)
    if(near){
      for(const az of [a,d])b.quad(ring(inside,az,high),ring(r,az,high),ring(r,az,y+.38),ring(inside,az,y+.38),coal,M.concrete)
    }
  }
}
function letters(b,g,y,angle){
  const text='КОМСОМОЛЬСК-НА-АМУРЕ'
  const uv=g.lettering.get('well/letters',(c,w,h)=>{
    c.font='700 45px Georgia, serif'
    const size=c.measureText(text).width
    c.scale((w-8)/size,1)
    c.fillStyle='#322512';c.fillText(text,size*.5+7,h*.52+3)
    c.fillStyle='#e5c688';c.fillText(text,size*.5+6,h*.52)
  })
  const w=Math.PI*.719,n=36,edge=angle-w*.5,r=2.158
  const p=j=>uv[0]+(uv[2]-uv[0])*j/n
  for(let j=0;j<n;j++){
    const a=edge+j*w/n,d=a+w/n
    b.quad(ring(r,a,y),ring(r,d,y),ring(r,d,y+.493),ring(r,a,y+.493),0xffffff,M.lattice,[p(j),uv[1],p(j+1),uv[3]])
  }
}
function cup(b,g,y,near){
  const n=near?72:32
  const piece=(a,h,r,s,col,kind=M.basalt,cap=false)=>b.column(f.x,y+a,f.z,r,h,col,kind,n,s,0,cap)
  piece(.174,.273,1.14,1.061,ledge)
  piece(.447,.112,1.073,.942,0xb7ae9e)
  piece(.559,1.166,.93,.794,0xd3cabb,M.concrete)
  piece(1.722,.165,.791,1.197,0xaa9e89)
  piece(1.883,.229,1.19,1.991,coal)
  piece(2.11,.07,2.117,2.152,ledge)
  piece(2.174,1.159,2.119,2.124,tint(basalt,1.064))
  piece(3.329,.087,2.141,2.232,rust)
  piece(3.413,.114,2.227,2.258,basalt)
  piece(3.527,.06,2.256,2.214,ledge,M.basalt,true)
  piece(3.587,.011,1.945,1.945,0x2f3737,M.metal,true)
  if(near){
    letters(b,g,y+2.464,.0);letters(b,g,y+2.464,Math.PI)

  }
}
export function stationFountain(b,g,city,data,lod){
  if(f.x<data.x-96||f.x>=data.x+96||f.z<data.z-96||f.z>=data.z+96)return
  const level=stationLevel(city),y=level-.394,near=lod===0
  b.contacts?.circle(f.x,f.z,wellRadius)
  parapet(b,y,near)
  cup(b,g,y,near)
  const water=b.basin??=new Batch()
  const n=near?72:32
  for(let i=0;i<n;i++){
    const a=i*TAU/n,k=(i+1)*TAU/n
    water.tri([f.x,level,f.z],ring(wellRadius-.548,a,level),ring(wellRadius-.548,k,level),0x526862,M.pool,[0,1,0])
  }
}
