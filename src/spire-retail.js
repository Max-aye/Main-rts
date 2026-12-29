import {M,local,pos,tint} from './mesh.js'
import {roomCode} from './retail.js'
import {bench} from './streets.js'

// Surveyed window sequence on Lenina and the short return on Oktyabrsky.
// Signs are the ones visible in the street imagery. The catalogue keeps
// mapped tenants, including ones whose current status is uncertain.
const ivory=0xf2e5d1,metal=0x5d5a50,sock=0x8c5141,slab=0x908176
const bronze=0x362622,white=0xe6e1d3
function panel(b,g,f,t,y,d,w,h,text,bg,fg,type='classic'){
  b.face(f,t,y,d,w,h,0xffffff,M.sign,g.lettering.label(text,bg,fg,type))
}
function lightbox(b,f,t,y,w,h,col){
  b.box(f,t,y,.265,w,h,.482,col,M.metal,1)
  b.box(f,t,y+h,.302,w+.134,.051,.568,metal,M.metal,1)
  b.box(f,t,y-.061,.254,w-.03,.061,.511,tint(col,.56),M.metal,1)
}
function porch(b,f,x,y,w,rise){
  const n=Math.max(1,Math.round(rise/.138))
  const run=.53+n*.297
  b.contacts?.stairs(f,x,0,w,.74,run+.27,y-.006,y+rise)
  for(let k=0;k<n;k++){
    const len=run-.297*k,wd=w-.152*k,h=rise*(k+1)/n
    const a=pos(f,x,y+h-.032,len+.166)
    b.box(f,x,y-.22,.157+len*.5,wd,h+.22,len,slab,M.concrete,5)
    b.box(f,x,a[1]-.015,len+.142,wd+.045,.045,.086,0xb7aa9a,M.concrete,5)
    b.face(f,x,y+h-.098,len+.164,wd-.034,.041,0x6a5a51,M.plinth)
    for(const s of [-1,1])b.flat(f,x+s*wd*.21,y+h+.004,len+.008,.017,.302,0x675e56)
  }
  for(const s of [-1,1])b.flat(f,x+s*.526,y+rise+.005,.519,.015,.782,metal)
  b.flat(f,x,y+rise+.011,.536,1.015,.491,0x37302a,M.rubber)
  for(let j=0;j<7;j++)b.flat(f,x,y+rise+.013,.343+j*.064,.97,.019,0x524d49)
}
function handle(b,f,x,y,d){
  for(const h of [0,.503])b.box(f,x,y+h,d+.04,.04,.055,.116,0x989287,M.metal)
  b.rod(pos(f,x,y-.066,d+.092),pos(f,x,y+.556,d+.092),.016,0xe0d5bd,M.metal,6)
}
// Shallow segmental reveal above the shop floor. Each strip has its own
// intrados, projecting lip and keystone shadow.
function crown(b,f,x,y,w,h,col,thick=.145){
  const n=14
  const p=(j,dh,d)=>{
    const u=j*2/n-1
    return pos(f,x+u*(w*.5+dh),y+(h+dh)*(1-u*u),d)
  }
  for(let i=0;i<n;i++){
    const a=p(i,0,.261),c=p(i+1,0,.261)
    b.quad(a,c,p(i+1,thick,.261),p(i,thick,.261),col,M.plaster)
    b.quad(p(i,0,.148),p(i+1,0,.148),c,a,tint(col,.62),M.plaster)
    b.quad(p(i,0,.207),p(i+1,0,.207),p(i+1,.048,.207),p(i,.048,.207),metal,M.metal)
    b.quad(p(i,thick,.261),p(i+1,thick,.261),p(i+1,thick,.03),p(i,thick,.03),ivory,M.concrete)
  }
  // Cover just the shoulders of the rectangular glass below the curve.
  for(const side of [-1,1])for(let i=0;i<n/2;i++){
    const j=n/2+i*side
    const a=p(j,0,.189),c=p(j+side,0,.189)
    const v=a.slice(),q=c.slice()
    v[1]=q[1]=y+h+.029
    b.quad(a,c,q,v,col,M.plaster)
  }
}
function showcase(b,f,x,y,kind,whiteTrim=false,pass=false){
  const w=2.31,H=y+3.073
  const frame=whiteTrim?white:bronze
  const z=pass?y+.396:y+.624
  const height=H-z
  const view=roomCode(kind,Math.floor(Math.abs(97*f.x+x)*283),w)
  b.face(f,x,z-.049,.154,w+.048,height+.276,0x413731)
  b.face(f,x,z,.169,w-.067,height+.191,view,M.display)
  crown(b,f,x,H,w,.224,ivory)
  for(const s of [-1,1]){
    b.box(f,x+s*(w*.5+.068),z-.051,.13,.159,height+.061,.269,ivory,M.plaster,1)
    b.box(f,x+s*(w*.5-.028),z,.198,.064,height,.076,frame,M.metal,1)
  }
  b.box(f,x,H-.557,.202,w,.065,.083,frame,M.metal,1)
  b.box(f,x,H-.545,.202,.064,.723,.085,frame,M.metal,1)
  b.box(f,x,z-.042,.218,w+.247,.081,.235,pass?frame:slab,M.concrete,1)
  b.box(f,x,z+.061,.198,w,.141,.073,frame,M.metal,1)
  if(pass){
    porch(b,f,x,y,3.126,.396)
    b.box(f,x,z,.211,.106,height-.544,.126,frame,M.metal)
    for(const s of [-1,1]){
      const tx=x+s*.565
      b.box(f,tx,z,.216,1.1,.425,.116,white,M.metal)
      b.box(f,tx,z+.413,.21,1.1,.061,.097,white,M.metal)
      handle(b,f,x+s*.147,z+.844,.283)
    }
  }else if(!whiteTrim){
    b.box(f,x,z,.188,.052,height-.538,.086,frame,M.metal,1)
    b.box(f,x,z+.638,.195,w,.042,.053,frame,M.metal,1)
  }else{
    b.box(f,x,z+.52,.198,w,.041,.046,frame,M.metal,1)
  }
  if(!pass){
    b.box(f,x,z-.102,.189,w+.328,.067,.25,tint(slab,.78),M.concrete,1)
    b.face(f,x,z-.315,.158,w-.009,.178,sock,M.plinth,[0,.15,w,.38])
  }
}
function portal(b,f,x,y,door,bright=false){
  const t=bright?white:bronze
  b.box(f,x,y+.029,.046,2.83,2.97,.203,ivory,M.plaster,1)
  for(const s of [-1,1]){
    b.box(f,x+s*1.107,y+.09,.163,.266,2.79,.325,ivory,M.plaster,1)
    b.box(f,x+s*1.164,y+2.716,.204,.432,.132,.408,0xd4c0ac,M.plaster,1)
  }
  b.box(f,x,y+2.788,.23,2.898,.075,.527,ivory,M.plaster,1)
  b.box(f,x,y+2.847,.181,2.802,.174,.379,0xe6d6c6,M.plaster,1)
  b.box(f,x,y+3.017,.218,3.092,.106,.436,ivory,M.plaster,1)
  if(door==='shutter'||door==='blind'){
    const blue=door==='shutter'
    b.face(f,x,y+.125,.175,2.071,2.537,0xc0b9ab,M.cladding)
    for(let i=0;i<38;i++)b.face(f,x,y+.268+i*.062,.183,2.05,.011,0xa9a49a)
    b.box(f,x,y+2.62,.207,2.193,.259,.414,0xc9c0ad,M.metal)
    if(blue){
      b.quad(pos(f,x-1.304,y+2.771,.908),pos(f,x+1.304,y+2.771,.908),
        pos(f,x+1.304,y+3.425,.136),pos(f,x-1.304,y+3.425,.136),0x445682,M.plaster)
      b.box(f,x,y+2.587,.87,2.626,.216,.072,0x33578d,M.cladding)
    }
    porch(b,f,x,y,2.45,.144)
    return
  }
  const high=bright?.404:.14
  porch(b,f,x,y,bright?2.798:2.38,high)
  const base=y+high
  b.face(f,x,base,.168,1.771,2.734-high,t)
  b.face(f,x,base+.24,.181,1.525,2.257-high,roomCode(bright?6:1,128,1.52),M.display)
  b.box(f,x,base+.187,.205,.076,2.351-high,.088,t,M.metal,1)
  b.box(f,x,base+.203,.203,1.57,.087,.082,t,M.metal,1)
  for(const s of [-1,1]){
    b.box(f,x+s*.801,base+.028,.211,.081,2.477-high,.115,t,M.metal,1)
    handle(b,f,x+s*.126,base+.874,.241)
    b.box(f,x+s*.677,base+2.378-high,.229,.183,.081,.077,metal,M.metal)
  }
  b.pole(f,x,y+2.716,.264,.063,.078,0x202426,M.light,8,.112)
}
function litterBin(b,f,x,y){
  b.contacts?.rect(f,x,.92,.479,.433)
  for(const s of [-1,1])b.box(f,x+s*.227,y-.06,.91,.036,.842,.127,metal,M.rail)
  b.box(f,x,y+.171,.91,.393,.493,.371,0x392f2c,M.metal)
  b.box(f,x,y+.659,.911,.432,.055,.427,0x524036,M.metal)
  b.flat(f,x,y+.72,.91,.391,.377,0x1d1b19)
}
export function spireShop(b,f,x,y,k,tower,side){
  if(tower){
    if(side&&k===0){
      b.face(f,x,y+.65,.054,2.3,2.449,0xaca592,M.window)
      for(let j=-8;j<=8;j++)b.box(f,x+.123*j,y+.586,.108,.023,2.54,.088,metal,M.rail)
      return
    }
    if(k===1)portal(b,f,x,y,'door')
    else showcase(b,f,x,y,1)
  }else if(side){
    if(k===2)portal(b,f,x,y,'door')
    else showcase(b,f,x,y,8)
  }else{
    if(k===1||k===10)portal(b,f,x,y,'door',k===10)
    else if(k===3||k===8)portal(b,f,x,y,k===3?'shutter':'blind')
    else showcase(b,f,x,y,k<4?1:k<8?0:7,k>=4,k===6)
  }
}
export function downpipe(b,f,x,y){
  const steel=0x83796b
  b.pole(f,x,y+.376,.247,.082,18.792,steel,M.metal,10)
  for(let i=0;i<12;i++){
    b.pole(f,x,y+.489+i*1.6,.247,.092,.057,i%2?0x857a66:0x968975,M.metal,8)
    if(!(i%2))b.box(f,x,y+.514+i*1.6,.126,.069,.069,.245,metal,M.rail)
  }
  b.rod(pos(f,x,y+.482,.247),pos(f,x,y+.17,.637),.097,metal,M.metal,8)
  b.rod(pos(f,x,y+.186,.617),pos(f,x,y+.146,.669),.089,0x423b33,M.metal,8)
}
// Treat each sign as a few separate panels; this preserves text resolution
// at arm's length without reserving a unique atlas per building.
export function retailFurniture(b,g,main,wing,y){
  const dark='#33221e',paper='#e8dfd1',ink='#302524'
  lightbox(b,main,14.98,y+3.474,9.201,1.203,0x382820)
  panel(b,g,main,14.98,y+3.474,.518,4.603,1.203,'METOD',dark,'#f1debb')
  for(const s of [-1,1]){
    b.face(main,14.98+s*3.436,y+3.474,.518,2.286,1.203,0x33221e)
    panel(b,g,main,14.98+s*3.436,y+3.807,.528,2.273,.518,s===-1?'LIMITED':'EDITION',dark,'#e0cba9','raw')
    for(const dy of [3.704,4.417])b.face(main,14.98+s*3.436,y+dy,.527,1.727,.019,0xc0ad8e)
  }
  const span=(67.09-14.17)/11
  const X=j=>14.17+(j+.5)*span
  const mid=X(5.5)
  lightbox(b,main,mid,y+3.482,span*3.87,1.02,0xd4cdc1)
  panel(b,g,main,mid,y+3.482,.519,span*1.164,1.02,'STATUS',paper,ink)
  for(const s of [-1,1]){
    const x=mid+s*span*1.256
    b.face(main,x,y+3.482,.518,1.354*span,1.02,0xe8dfd1,M.plastic)
    panel(b,g,main,x,y+3.717,.527,s===1?4.396:5.876,.521,s===1?'BAGS & SHOES':'САЛОН ОБУВИ И СУМОК',paper,ink,'raw')
    bench(b,local(main,X(s===1?7:4),.84),y)
  }
  const sx=X(9.5)+.28
  lightbox(b,main,sx,y+3.491,7.387,1.104,0x5782a8)
  panel(b,g,main,sx,y+3.497,.528,7.32,1.083,'ТОВАРЫ К ПРАЗДНИКУ','#5785ae','#f3e7c4','raw')
  for(const x of [10.175,24.598,62.751])litterBin(b,main,x,y)
  panel(b,g,main,8.981,y+2.301,.163,.933,.281,'Ленина, 21','#25517a','#f6f7fa','street')
  panel(b,g,main,X(6)+1.971,y+1.768,.062,.64,.315,'STATUS',paper,ink)
  for(const t of [4.64,23.65,29.589,X(3.47),X(5.5),X(8.43),X(10.49)])downpipe(b,main,t,y)
  for(const t of [X(2)+1.425,X(3)+2.236]){
    b.box(main,t,y+(t<28?2.871:5.232),.411,1.008,.762,.521,0xccc6be,M.plastic)
    b.face(main,t,y+(t<28?2.964:5.31),.682,.672,.548,0x797771,M.vent)
  }
  const cx=10.215
  lightbox(b,wing,cx,y+3.276,4.918,.844,0xe5d6d4)
  panel(b,g,wing,cx,y+3.29,.523,4.778,.806,'ВИНЛАБ','#f4e3db','#762266','raw')
  for(const s of [-1,1]){
    panel(b,g,wing,cx+s*8.15,y+3.821,.342,2.92,.465,'СУПЕРМАРКЕТ','#eddcce','#467327','raw')
    panel(b,g,wing,cx+s*8.15,y+3.532,.348,2.317,.292,'НАПИТКОВ','#eddcce','#488032','raw')
    const t=cx+s*2.519
    b.contacts?.rect(wing,t,.671,.857,.827)
    b.pole(wing,t,y-.061,.671,.473,.571,0x4d4641,M.concrete,12,.595)
    b.pole(wing,t,y+.461,.671,.612,.117,0x48433d,M.plinth,12)
    b.pole(wing,t,y+.576,.671,.554,.044,0x383027,M.loam,12)
  }
  for(const t of [.487,19.718])downpipe(b,wing,t,y)
}
