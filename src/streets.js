import {enclosure,gateway} from './enclosures.js'
import {sections,embeddedRails,openRails} from './tracks.js'
import {platform} from './platform.js'
import {stop} from './shelters.js'
import {kerb,crossingObjects} from './kerb.js'
import {powerPosts} from './utility.js'
import {northGate,parkPortico} from './gagarin.js'
import {gardenGate} from './garden.js'
import {seating,benchDirection,mappedLight} from './walk-furniture.js'
import {waterfront,railSections,terraceWall} from './quayside.js'
import {emitter} from './lighting.js'
import {squareDetails} from './centre.js'
import {M,frame,pos} from './mesh.js'
import {dist2,clamp,along} from './geo.js'
import {HALF,spot} from './ground.js'
const metal=0x817e75,black=0x393834
const here=(x,z,X,Z)=>X>=x-HALF&&X<x+HALF&&Z>=z-HALF&&Z<z+HALF
function segments(o,x,z,margin,each){
  let total=0
  for(let i=2;i<o.p.length;i+=2){
    const ax=o.p[i-2],az=o.p[i-1],bx=o.p[i],bz=o.p[i+1]
    const len=Math.hypot(ax-bx,az-bz)
    if(len<.02)continue
    const u=(bx-ax)/len,v=(bz-az)/len,rad=HALF+margin
    let l=0,r=len
    if(Math.abs(u)>.000001){
      const a=(x-rad-ax)/u,b=(x+rad-ax)/u
      l=Math.max(l,Math.min(a,b));r=Math.min(r,Math.max(a,b))
    }else if(Math.abs(x-ax)>rad)r=-1
    if(Math.abs(v)>.000001){
      const a=(z-rad-az)/v,b=(z+rad-az)/v
      l=Math.max(l,Math.min(a,b));r=Math.min(r,Math.max(a,b))
    }else if(Math.abs(z-az)>rad)r=-1
    if(l<r)each(frame(ax,az,u,v),l,r,len,total)
    total+=len
  }
}
function eachPoint(o,x,z,step,offset,fn,margin=0){
  segments(o,x,z,margin,(f,l,r,len,total)=>{
    let a=Math.ceil((l+total-offset)/step)*step+offset-total
    while(a<r){fn(f,a,len);a+=step}
  })
}
export function bench(b,f,y,small=false){
  b.contacts?.rect(f,0,0,1.94,.52)
  const wood=0x935c34,base=0x414341
  for(let s of [-1,1]){
    b.box(f,s*.697,y-.1,0,.082,.55,.49,base,M.rail,4)
    if(!small)b.rod(pos(f,s*.69,y+.36,-.17),pos(f,s*.69,y+.94,-.29),.032,base,M.rail,5)
  }
  for(let k=0;k<4;k++)b.box(f,0,y+.42,k*.132-.2,1.88,.059,.116,wood,M.wood,4)
  if(!small)for(let k=0;k<3;k++)b.box(f,0,y+.565+k*.128,-.19-.028*k,1.88,.105,.061,wood,M.wood)
}
function bin(b,f,y){
  b.contacts?.circle(f.x,f.z,.26)
  b.pole(f,0,y-.06,0,.248,.72,0x444740,M.rail,8)
  b.pole(f,0,y+.61,0,.267,.071,0x272821,M.metal,8)
  b.pole(f,0,y+.681,0,.217,.015,0x121414,M.plain,8)
}
export function lamp(b,f,y,tall=true,two=false){
  b.contacts?.circle(f.x,f.z,.17)
  const h=tall?8.6:4.15
  const body=tall?0x8e8d88:0x434a46
  b.pole(f,0,y-.37,0,tall?.162:.088,h+.37,body,tall?M.concrete:M.rail,7,tall?.086:.058)
  b.pole(f,0,y-.28,0,tall?.168:.16,1.21,tall?0xd4cab9:body,M.concrete,7,tall?.16:.127)
  if(!tall){
    b.pole(f,0,y+h,0,.081,.23,body,M.metal,8,.254)
    emitter(b,pos(f,0,y+h+.41,0),8.4,.91)
    b.pole(f,0,y+h+.211,0,.254,.49,0xffdb94,M.light,8,.342)
    b.pole(f,0,y+h+.69,0,.411,.22,body,M.rail,8,.06)
    return
  }
  for(const s of two?[-1,1]:[1]){
    const a=pos(f,0,y+h-.23,0),m=pos(f,0,y+h+.77,1.31*s),t=pos(f,0,y+h+1.01,2.4*s)
    b.rod(a,m,.063,body,M.rail,5)
    b.rod(m,t,.058,body,M.rail,5)
    b.rod(pos(f,0,y+h-1.08,0),m,.031,body,M.rail,4)
    b.box(f,0,y+h+.914,2.6*s,.41,.178,1.08,0x6a6e6f,M.metal)
    emitter(b,pos(f,0,y+h+.81,2.77*s),16.7,.98)
    b.box(f,0,y+h+.867,2.75*s,.303,.063,.76,0xffedc4,M.light)
  }
}
export function roadSign(b,g,f,y,kind,x=0,height=2.28,pole=true){
  if(pole)b.contacts?.circle(...along(f,x),.062)
  if(pole)b.pole(f,x,y-.28,0,.046,height+1.04,metal,M.metal,6)
  const w=kind==='cross'?.9:.73
  b.face(f,x,y+height,.072,w,w,0xffffff,M.sign,g.lettering.icon(kind))
  if(kind!=='limit'&&kind!=='stop')b.box(f,x,y+height,-.005,w,w,.074,metal,M.metal)
}
function traffic(b,g,f,y,green,cross){
  b.contacts?.circle(f.x,f.z,.116)
  b.pole(f,0,y-.25,0,.093,5.25,metal,M.metal,8,.077)
  b.pole(f,0,y-.2,0,.131,1.1,0x484742,M.metal,8)
  b.box(f,0,y+3.45,.221,.523,1.55,.381,0x272826,M.plastic)
  for(let i=0;i<3;i++){
    const on=i===(green?0:2)
    const col=on?(green?0x19f7a6:0xff2a18):[0x1c342d,0x47361d,0x451b1a][i]
    b.rod(pos(f,0,y+3.72+i*.5,.402),pos(f,0,y+3.72+i*.5,.464),.159,col,on?M.light:M.plastic,12)
    b.box(f,0,y+3.92+i*.5,.513,.441,.047,.29,0x272927,M.plastic)
  }
  if(cross)roadSign(b,g,f,y,'cross',0,2.31,false)
}
function lineWire(b,a,h,c,thickness=.016,col=0x3c3935,slack=.43){
  const dist=Math.hypot(a[0]-c[0],a[2]-c[2])
  const n=Math.ceil(dist/10)
  let p=a
  for(let j=1;j<=n;j++){
    const t=j/n
    const v=[a[0]+t*(c[0]-a[0]),a[1]+(c[1]-a[1])*t-slack*(1-(2*t-1)**2),a[2]+t*(c[2]-a[2])]
    b.rod(p,v,thickness,col,M.wire,3)
    p=v
  }
}
function boulevard(b,city,g,o,f,t,side,ao,layout){
  const [x,z]=along(f,t,(o.w/2+.92)*side)
  if(layout(x,z)>0xc00000||layout(x,z)===255||layout(x,z)<0)return
  const y=city.height(x,z)
  const lampFace=frame(x,z,-side*f.u,-side*f.v)
  lamp(b,lampFace,y)
  spot(ao,x,z,1.05,1.05,.51)
  for(const d of [6.8,8.7]) {
    const next=pos(lampFace,0,y+d,0)
    if(d===6.8&&o.k===5)lineWire(b,next,0,pos(lampFace,0,y+d,o.w+2),.013,black,.37)
  }
}
export function streetDetails(b,g,city,data,pixel,ao,lod){
  const {x,z,props,lines,areas}=data,near=lod===0
  if(lod===2)return
  squareDetails(b,g,city,data)
  if(here(x,z,732,252)){
    const cinema=frame(721.5,254.75,-.2774,-.96073)
    for(const t of [-9.7,-6.59,3.98,7.19]){
      const [a,c]=along(cinema,t,11.38)
      bench(b,frame(a,c,cinema.u,cinema.v),city.height(a,c))
    }
    for(const t of [3.1,-13.7]){
      const [a,c]=along(cinema,t,9.79),y=city.height(a,c)
      const h=3.588
      b.contacts?.circle(a,c,.133)
      b.column(a,y-.17,c,.118,.911,black,M.metal,7,.074)
      b.column(a,y+.63,c,.06,h-.66,black,M.metal,7,.046)
      b.column(a,y+h-.2,c,.069,.192,black,M.metal,8,.162)
      b.ball(a,y+h+.197,c,.237,.241,.237,0xf5ebd1,M.light,10,7)
      emitter(b,[a,y+h+.21,c],10,.76)
    }
  }
  if(near)crossingObjects(b,city,data,pixel)
  gardenGate(b,g,city,data,lod)
  if(here(x,z,northGate.x,northGate.z))parkPortico(b,g,city,near)
  const active=[]
  for(const p of props){
    if(!here(x,z,p.x,p.z))continue
    const y=city.height(p.x,p.z),f=frame(p.x,p.z)
    if(p.type==='gateway')gateway(b,city,p,near,ao)
    else if(p.type==='bench'){
      benchDirection(f,city)
      seating(b,f,y,p,bench,near)
    }else if(p.type==='waste_basket')bin(b,f,y)
    else if(p.type==='street_lamp')mappedLight(b,f,y,p,near)
    else if(p.type==='bus_stop'){
      stop(b,g,city,platform(city,p),bench,bin,near)
    }else if(p.type==='traffic_signals'||p.type==='crossing'){
      // A surveyed site with dedicated sign arms, lights and side posts.
      if(dist2(p.x,p.z,-2.4,22.1)<1||dist2(p.x,p.z,-24.7,29.4)<1||dist2(p.x,p.z,-34.4,18.6)<1)continue
      const hit=city.nearestLine(p.x,p.z,12,o=>o.k>=2&&o.k<=6)
      if(!hit)continue
      const len=Math.hypot(hit.dx,hit.dz)||1
      const u=hit.dx/len,v=hit.dz/len
      for(const s of hit.o.oneway?[1]:[-1,1]){
        const d=hit.o.w*.5+.55
        const X=hit.x-s*(v*d+u*2.7),Z=hit.z+s*(u*d-v*2.7)
        if(active.some(a=>dist2(X,Z,a.x,a.z)<15)||pixel(X,Z)>0xc00000)continue
        const sign=frame(X,Z,-s*v,s*u)
        if(p.type==='traffic_signals')traffic(b,g,sign,city.height(X,Z),hit.o.k>=5,true)
        else roadSign(b,g,sign,city.height(X,Z),'cross')
        active.push(sign)
      }
    }else if(p.type==='tower'||p.type==='mast'){
      const h=clamp(p.h||15,6,54)
      b.pole(f,0,y-.5,0,.212,h,metal,M.concrete,5,.131)
      for(let i=1;i<=3;i++)b.box(f,0,y+h-i*1.52,0,4.36,.129,.19,black,M.rail)
    }else if(p.type==='chimney') {
      const h=clamp(p.h||42,12,168)
      for(let i=0;i<8;i++)b.pole(f,0,y+i*h/8,0,h*(.044-i*.0029),h/8,i%2?0xa75441:0xe6e1d6,M.plaster,12,h*(.044-(i+1)*.0029))
    }
  }
  for(const o of lines){
    if(o.elevated)continue
    if(o.k>=3&&o.k<=6){
      if(near)segments(o,x,z,17,(f,l,r,len,total)=>kerb(b,city,data,pixel,o,f,l,r,len,total))
      if(o.k>=4&&o.name){
        eachPoint(o,x,z,37,18,(f,t,len)=>{
          if(t<8||t>len-5)return
          for(const s of (o.oneway?[1]:[-1,1]))boulevard(b,city,g,o,f,t,s,ao,pixel)
        },12)
      }
    }else if(o.k===7){
      let offset=0
      for(const run of sections(city,o)){
        segments(run,x,z,0,(f,l,r,len,total)=>{
          if(run.paved)embeddedRails(b,city,f,l,r,total+offset)
          else openRails(b,city,f,l,r,total+offset,near,pixel)
        })
        if(run!==o)for(let i=2;i<run.p.length;i+=2)offset+=Math.hypot(run.p[i]-run.p[i-2],run.p[i+1]-run.p[i-1])
      }
      if(near&&o.tags?.railway==='tram'&&o.tags?.electrified==='contact_line'){
        segments(o,x,z,0,(f,l,r)=>{
          const a=city.height(...along(f,l))+5.76,h=city.height(...along(f,r))+5.76
          lineWire(b,pos(f,l,a),0,pos(f,r,h),.014,0x3f3e39,.11)
        })
      }
    }else if(waterfront(o))segments(o,x,z,0,(f,l,r,len)=>railSections(b,city,o,f,l,r,len,near))
    else if(o.k===11&&!terraceWall(o))segments(o,x,z,0,(f,l,r,len,total)=>enclosure(b,city,o,f,l,r,total,near))
    else if(o.k===10&&near){
      powerPosts(b,city,o,x,z)
      segments(o,x,z,0,(f,l,r)=>{
        for(let d of [-1.21,1.21])lineWire(b,pos(f,l,city.height(...along(f,l))+13,d),0,pos(f,r,city.height(...along(f,r))+13,d),.024)
      })
    }
    if(o.flags&1&&o.k<=6){
      segments(o,x,z,0,(f,l,r)=>{
        for(let t=l;t<r;t+=4){
          const y=city.height(...along(f,t)),end=Math.min(t+4,r)
          for(let d of [-o.w*.5,o.w*.5]){
            b.pole(f,t,y-.35,d,.071,1.51,black,M.metal,5)
            b.rod(pos(f,t,y+1.1,d),pos(f,end,city.height(...along(f,end))+1.1,d),.06,black,M.metal,5)
          }
        }
      })
    }
  }
  for(const o of areas)if(o.type==='parking'&&here(x,z,o.x,o.z)){
    const X=o.box[0]+.31,Z=o.box[1]+.21
    if(!city.blocked(X,Z))roadSign(b,g,frame(X,Z),city.height(X,Z),'parking')
  }
}
