import {along,clamp} from './geo.js'
import {depth,longitudinal,quay} from './quay-profile.js'
import {lip,waterline,highWalk,highRail,lowRail,linear,rail} from './esplanade.js'
import {M,frame,pos,tint} from './mesh.js'
import {Bank,bankStride} from './bank.js'

const iron=0x203134,cable=0x7d898a,stone=0xc6c2b9
export function waterfront(o){
  if(o.k!==11||o.x<608||o.x>2090||o.z<1577||o.z>2752)return false
  const t=longitudinal(o.x,o.z),d=depth(o.x,o.z)
  return d>4&&d<162&&t> -787&&t<833&&
    (o.tags?.barrier==='cable_barrier'||t> -99&&t<119&&o.tags?.barrier==='fence')
}
export function terraceWall(o){
  if(o.tags?.barrier!=='retaining_wall')return false
  const t=longitudinal(o.x,o.z),d=depth(o.x,o.z)
  return t>115&&t<434&&d>7&&d<60
}
export function promenadeMask(c,inks,x,z){
  const t=longitudinal(x,z),d=depth(x,z)
  if(d< -162||d>308||t< -929||t>1002)return
  c.save()
  c.transform(quay.u,quay.v,-quay.v,quay.u,quay.x,quay.z)
  const strip=(a,b,top,bot,col)=>{
    a=Math.max(a,t-154);b=Math.min(b,t+154)
    if(a>=b)return
    c.fillStyle=col;c.beginPath();c.moveTo(a,top(a))
    for(let i=a+2;i<b;i+=2)c.lineTo(i,top(i))
    c.lineTo(b,top(b));c.lineTo(b,bot(b))
    for(let i=b-2;i>a;i-=2)c.lineTo(i,bot(i))
    c.lineTo(a,bot(a));c.closePath();c.fill()
  }
  strip(-754,-105,v=>lip(v)+.93,v=>waterline(v)+1.2,inks.aggregate)
  strip(-751,-104,v=>lip(v)-6.65,v=>lip(v)+.93,inks.pavers)
  strip(124,431,v=>highWalk(v)-4.21,v=>waterline(v)+1.42,inks.pavers)
  strip(420,554,v=>v*.127-20,v=>84-((v-486)**2)*.00532,inks.sett)
  strip(543,816,v=>linear(highRail,v)-9,v=>linear(highRail,v)+1.82,inks.pavers)
  strip(545,815,v=>linear(lowRail,v)-5.9,v=>linear(lowRail,v)+1.5,inks.pavers)
  strip(438,552,v=>linear(rail,v)+1.8,v=>waterline(v)+1.2,inks.aggregate)
  strip(552,814,v=>linear(lowRail,v)+1.5,v=>waterline(v)+1.2,inks.aggregate)
  c.restore()
}
function ribbon(b,f,a,e,d,hi,hj,thick,c,m=M.concrete){
  b.quad(pos(f,a,hi-thick,d),pos(f,e,hj-thick,d),pos(f,e,hj,d),pos(f,a,hi,d),c,m)
}
export function railSections(b,city,o,f,l,r,len,near){
  const old=o.tags.barrier==='fence'
  const step=len/Math.max(1,Math.round(len/(old?3.13:2.81)))
  const height=old?1.188:Math.min(1.64,o.w)
  const plinth=old?.144:.306,depth=old?.17:.237
  const col=old?iron:0x45535b
  for(let i=Math.floor(l/step);i*step<r-.001;i++){
    const a=Math.max(l,i*step),e=Math.min(r,(i+1)*step)
    if(e-a<.025)continue
    const end=city.height(...along(f,e)),h=city.height(...along(f,a))
    b.contacts?.rect(f,(a+e)*.5,0,e-a,depth*1.76)
    const p=(u,v)=>pos(f,u,v+h+(u-a)*(end-h)/(e-a))
    for(const s of [-1,1])ribbon(b,f,a,e,depth*s,h+plinth,end+plinth,plinth+.53,stone,M.wash)
    b.quad(pos(f,a,h+plinth,depth),pos(f,e,end+plinth,depth),pos(f,e,end+plinth,-depth),pos(f,a,h+plinth,-depth),0xd3cfc5,M.concrete)
    if(a-i*step<.001){
      b.box(f,a,h+plinth-.07,0,.101,height-plinth+.12,.103,col,M.metal)
      if(near){
        b.box(f,a,h+plinth,0,.201,.072,.191,col,M.metal)
        b.box(f,a,h+height-.081,0,.144,.101,.141,col,M.metal)
        if(old)b.pole(f,a,h+height+.021,0,.067,.117,iron,M.rail,6,.032)
      }
    }
    b.rod(p(a,height),p(e,height),old?.027:.043,old?iron:0x989d9a,M.metal,5)
    b.rod(p(a,plinth+.108),p(e,plinth+.108),.024,col,M.rail,4)
    if(!near)continue
    if(!old){
      for(let j=1;j<=6;j++){
        const k=plinth+.1+j*(height-plinth-.114)/7
        b.rod(p(a,k),p(e,k),.0108,cable,M.rail,3)
      }
      continue
    }
    for(let j=1;j<12;j++){
      const v=i*step+step*j/12
      if(v<a||v>e)continue
      const u=p(v,0)[1]
      b.box(f,v,u+plinth+.029,0,.021,height-plinth+.072,.021,iron,M.rail)
      b.box(f,v,u+height+.042,0,.044,.058,.044,iron,M.rail)
    }
    for(let j=0;j<2;j++)for(let k=0;k<8;k++){
      const top=u=>height-.043-(.451+.238*j)*4*u*(1-u)
      const u=clamp(a/step-i,k/8,(k+1)/8),w=clamp(e/step-i,k/8,(k+1)/8)
      if(w>u)b.rod(p((i+u)*step,top(u)),p((i+w)*step,top(w)),.014,iron,M.rail,4)
    }
  }
}

function panel(b,city,f,a,e,deep,near,seq){
  const h=city.height(...along(f,a,.24))+.087,j=city.height(...along(f,e,.24))+.087
  const lip=deep?.326:.241
  const color=tint(0xa7a39a,.957+.029*(seq%3))
  const p=(u,v)=>pos(f,u,v,-lip)
  b.quad(p(a,-1.7),p(e,-1.7),p(e,j),p(a,h),color,M.wash)
  b.quad(pos(f,a,h,.44),pos(f,e,j,.44),p(e,j),p(a,h),stone,M.concrete)
  if(!near)return
  const wet=deep?.507:.373
  b.quad(pos(f,a,-.56,-lip-.023),pos(f,e,-.56,-lip-.023),pos(f,e,Math.min(wet,j-.047),-lip-.023),pos(f,a,Math.min(wet,h-.047),-lip-.023),0x554f3e,M.wash)
  if(h>1.36)b.rod(pos(f,a,-.19,-lip-.04),p(a,h),.028,0x6a695e,M.oxidised,4)
}
function edgePanels(b,city,f,len,x,z,near){
  let l=0,r=len
  for(const [a,dir] of [[x-f.x,f.u],[z-f.z,f.v]]){
    if(Math.abs(dir)<.000001){
      if(a< -96||a>96)return
      continue
    }
    const i=(a-96)/dir,j=(a+96)/dir
    l=Math.max(l,Math.min(i,j));r=Math.min(r,Math.max(i,j))
  }
  if(l>=r)return
  const [X,Z]=along(f,(l+r)*.5)
  const t=longitudinal(X,Z),d=depth(X,Z)
  if(t< -793||t>836||d<26||d>179)return
  const step=near?3.64:9.66
  let seq=0
  for(let q=l;q<r-.002;q+=step)panel(b,city,f,q,Math.min(r,q+step),t> -104&&t<436,near,seq++)
}
export function engineeredEdge(b,city,data,lod,banks){
  if(!banks||Math.abs(longitudinal(data.x,data.z))>1016||depth(data.x,data.z)>309||depth(data.x,data.z)< -137)return
  for(const strip of banks)for(let k=0;k<strip.length;k+=bankStride){
    if(strip[k+6]!==Bank.amur)continue
    const f=frame(strip[k],strip[k+1],strip[k+2],strip[k+3])
    edgePanels(b,city,f,strip[k+4],data.x,data.z,lod===0)
  }
}
