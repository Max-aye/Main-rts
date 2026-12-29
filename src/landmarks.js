import {theatre,theatreService} from './theatre.js'
import {station} from './station.js'
import {lawnBed,bedIds} from './terraces.js'
import {riverTerminal} from './terminal.js'
import {hall,foyer} from './cinema.js'
import {summerStage} from './memorials.js'
import {TAU,edge,random} from './geo.js'
import {frame,local,pos,M,tint} from './mesh.js'
import {ordinaryWindow,roofSurface} from './buildings.js'
import {spireHouse} from './spire.js'
const chalk=0xece7da,ivory=0xfff0d7,cement=0xbcb8b2,plinth=0x8e8072,glass=0x273b4c,silver=0x959698
function label(b,g,f,text,t,y,d,w,h,bg,fg){
  b.face(f,t,y,d,w,h,0xffffff,M.sign,g.lettering.label(text,bg,fg,'raw'))
}
function cornice(b,f,w,y,depth=.54){
  b.box(f,0,y-.48,.08,w+.1,.33,.32,0xc0ad8e,M.plaster,1)
  b.box(f,0,y-.28,.16,w+.32,.19,.53,ivory,M.plaster,1)
  b.box(f,0,y-.1,.28,w+.63,.27,depth+.13,chalk,M.plaster,1)
  b.box(f,0,y+.14,.29,w+.72,.067,depth+.18,silver,M.metal,1)
}
function column(b,f,t,y,d,h,r){
  b.pole(f,t,y,d,r*1.35,.49,chalk,M.plaster,12)
  b.pole(f,t,y+.43,d,r*1.26,.19,ivory,M.plaster,12)
  b.pole(f,t,y+.58,d,r,h-1.11,ivory,M.plaster,16,r*.813)
  b.pole(f,t,y+h-.61,d,r,.33,chalk,M.plaster,16,r*1.16)
  b.box(f,t,y+h-.32,d,r*2.7,.34,r*2.72,ivory,M.plaster)
}
function door(b,f,t,y,d,w,h){
  b.box(f,t,y+h-.06,d,w+.4,.22,.33,ivory,M.plaster)
  b.face(f,t,y,d+.047,w,h,0x684a39)
  for(const s of [-1,1]){
    b.face(f,t+s*w*.25,y+.46,d+.062,w*.43,h-.67,glass,M.glass)
    b.face(f,t+s*.135,y+h*.38,d+.082,.055,.38,0xc6b384,M.metal)
    b.box(f,t+s*w*.52,y,d,.15,h,.24,chalk,M.plaster)
  }
}
function staircase(b,f,t,y,d,w,rise,count){
  b.contacts?.stairs(f,t,d,w,.289,count*.343,y,y+rise)
  for(let i=0;i<count;i++){
    const step=rise/count,depth=(count-i)*.343
    b.box(f,t,y+step*i-.32,d+depth*.5,w+.08*(count-i),step+.32,depth,tint(cement,1-.028*(i%2)),M.concrete,5)
  }
}
function pediment(b,f,y,w,h,d,c){
  const apex=pos(f,0,y+h,d)
  const left=pos(f,-w/2,y,d),right=pos(f,w/2,y,d)
  b.tri(left,right,apex,c,M.plaster)
  for(const a of [left,right]){
    b.rod(a,apex,.284,ivory,M.plaster,5)
    b.rod([a[0],a[1]+.17,a[2]],[apex[0],apex[1]+.17,apex[2]],.153,0x807d75,M.metal,4)
  }
  for(const s of [-1,1]){
    const a=pos(f,s*w/2,y,d)
    b.quad(a,apex,pos(f,0,y+h,d-6),pos(f,s*w/2,y,d-6),silver,M.roof)
  }
}
function palace(b,g,city,o){
  const f=frame(4301,-3216.16,0,-1),y=city.height(o.x,o.z),wall=0xe4c082,r=random(o.id)
  b.box(f,0,y-2.33,-38.9,42.15,17.34,77.77,wall,M.plaster)
  b.box(f,0,y-.9,-38.9,42.58,2.26,78.02,0xae987b,M.concrete)
  b.box(f,0,y+14.98,-38.9,42.94,.39,78.11,ivory,M.plaster)
  for(let i of [-1,1]){
    const q=local(f,21.11*i,-38.9,0,-i)
    for(let j=-8;j<=8;j++)for(let k=0;k<2;k++)ordinaryWindow(b,q,j*4.36,y+2.86+k*5.15,1.81,3.55,r,1)
    b.box(f,19.65*i,y+1.33,.115,.47,13.5,.51,white())
  }
  b.face(f,0,y+1.33,.027,24.3,12.84,tint(wall,.72),M.plaster)
  for(let i=-3;i<=3;i++){
    door(b,f,i*3.36,y+1.34,.1,2.45,3.05)
    b.face(f,i*3.36,y+5.23,.113,2.2,6.47,glass,M.glass)
    for(let j=-1;j<=1;j++)b.face(f,i*3.36+.564*j,y+5.23,.129,.072,6.49,white())
    for(let j=0;j<6;j++)b.face(f,i*3.36,y+5.81+j*1.05,.137,2.22,.07,white())
  }
  for(let i=-3.5;i<=3.5;i++)column(b,f,i*3.36,y+1.36,2.51,12.62,.594)
  b.box(f,0,y+13.75,1.48,25.56,1.52,3.08,ivory,M.plaster)
  cornice(b,local(f,0,2.21),26.2,y+15.79)
  cornice(b,f,42.9,y+15.54)
  pediment(b,f,y+15.64,43.2,6.54,.5,wall)
  for(let i=0;i<30;i++){
    const a=i/30*TAU
    b.rod(pos(f,Math.sin(a)*2.18,y+18.47+Math.cos(a)*2.04,.617),pos(f,Math.sin(a+.23)*2.18,y+18.47+Math.cos(a+.23)*2.04,.617),.11,ivory,M.plaster,6)
  }
  for(let s of [-1,1]){
    b.face(f,s*16.8,y+5.24,.118,5.37,5.57,0xa7523b,M.plastic)
    label(b,g,f,s<0?'АФИША':'КОНЦЕРТ',s*16.8,y+8.61,.14,4.98,1.12,'#85362d','#ffe9b7')
    b.face(f,s*16.8,y+5.64,.134,4.84,2.96,0x542a2a,M.display)
  }
  b.box(f,0,y-.38,2.7,30,1.76,6.7,plinth,M.concrete)
  staircase(b,f,0,y,6,30,1.4,9)
}
function white(){return ivory}
function cupola(b,f,x,d,y,r,h,small=false){
  const gold=0xe8b84d
  let prev=0
  for(const [j,t] of [[.42,.0],[.85,.113],[1,.314],[.966,.516],[.73,.691],[.32,.856],[.041,1]]){
    if(t>0)b.pole(f,x,y+prev*h,d,prevR*r,(t-prev)*h+.003,gold,M.metal,16,j*r)
    var prevR=j
    prev=t
  }
  const cr=y+h
  b.pole(f,x,cr,d,.052*r,1.35*r,gold,M.metal,7)
  const dir=local(f,x,d,.73,-.68)
  b.box(dir,0,cr+.871*r,0,.86*r,.078*r,.08*r,gold,M.metal)
  b.box(dir,0,cr+1.14*r,0,.46*r,.053*r,.054*r,gold,M.metal)
  b.rod(pos(dir,-.26*r,cr+.53*r),pos(dir,.26*r,cr+.34*r),.033*r,gold,M.metal,6)
}
function church(b,g,city,o){
  const y=city.height(o.x,o.z),blue=0x19579d,brick=0xb15b3b
  const f=frame(-568.96,428.35,0,1)
  const p=o.rings[0]
  for(let j=0;j<p.length/2;j++){
    const q=edge(p,j),w=q.len
    b.face(q,w/2,y-1,0,w,10.3,brick,M.brick)
    b.box(q,w/2,y+.64,.061,w,.25,.24,ivory,M.plaster)
    b.box(q,w/2,y+8.95,.094,w,.44,.47,ivory,M.plaster)
    for(let i=1;i<=Math.floor(w/3.3);i++){
      const t=w*i/(Math.floor(w/3.3)+1)
      b.box(q,t,y+2.32,.077,1.45,4.02,.19,chalk,M.plaster)
      b.face(q,t,y+2.47,.18,1.19,3.71,0x385064,M.arch)
    }
  }
  roofSurface(b,o.rings,y+9.26,blue)
  for(let s of [-1,1]){
    b.quad(pos(f,s*7.7,y+9.39,15),pos(f,s*7.7,y+9.39,-16.45),pos(f,0,y+16,-16.45),pos(f,0,y+16,15),blue,M.roof)
    b.tri(pos(f,-7.7,y+9.35,s*14.64),pos(f,7.7,y+9.35,s*14.64),pos(f,0,y+16,s*14.64),brick,M.brick)
  }
  for(const [d,top,r] of [[-6.75,23.2,7.02],[10.61,18,4.43]]){
    b.pole(f,0,y+8.76,d,r,top-8.76,brick,M.brick,8)
    b.pole(f,0,y+top-.37,d,r+.28,.62,ivory,M.plaster,8)
    const center=local(f,0,d)
    for(let i=0;i<8;i++){
      const a=i*TAU/8+TAU/16,q=local(center,0,0,Math.cos(a),Math.sin(a))
      b.face(q,0,y+top-6.45,r*.933,r*.37,5.54,ivory,M.plaster)
      b.face(q,0,y+top-6.3,r*.936,r*.31,5.19,glass,M.arch)
      for(const s of [-1,1])b.box(q,r*.339*s,y+top-8.17,.927*r,.196,7.98,.231,ivory,M.plaster)
      b.tri(pos(q,-.401*r,y+top,.928*r),pos(q,0,y+top+1.96,.92*r),pos(q,.401*r,y+top,.928*r),ivory,M.plaster)
    }
    b.pole(f,0,y+top,d,r+.25,d>0?7.2:13.6,blue,M.roof,8,.95)
    cupola(b,f,0,d,y+top+(d>0?7.17:13.54),d>0?1.24:2.04,d>0?2.16:3.72)
  }
  for(const s of [-1,1])cupola(b,f,s*6.11,2.15,y+9.93,1.04,2.1,true)
  const q=local(f,0,16.96)
  b.box(q,0,y+.07,-.63,7.31,9.29,1.38,brick,M.brick)
  pediment(b,q,y+9.33,7.41,2.54,.13,brick)
  b.face(q,0,y+1.01,.126,4.37,5.73,glass,M.arch)
  door(b,q,0,y+1.11,.2,3.24,3.37)
  staircase(b,q,0,y,.21,5.89,1.12,7)
}
function administration(b,g,city,o){
  const f=frame(1185,882,.961,-.275)
  const y=city.height(o.x,o.z)
  b.box(f,0,y-.9,0,73.4,18.86,16.83,0x91cecb,M.plaster)
  for(let s of [-1,1]){
    const p=local(f,0,s*8.46,s,0)
    for(let i=-10;i<=10;i++){
      for(let k=0;k<4;k++)ordinaryWindow(b,p,i*3.38,y+k*4.16+1.16,1.71,2.34,random(i*18+k),1)
      if(i%2)b.box(p,i*3.38+1.62,y+4.17,.159,.39,12.69,.44,ivory,M.plaster)
    }
    cornice(b,p,73.63,y+17.93)
    b.box(p,0,y+3.88,.21,73.31,.41,.69,ivory,M.plaster)
    pediment(b,p,y+18.32,25.37,5.2,.46,0x86b7bc)
    door(b,p,0,y+1,.13,5.48,2.94)
    staircase(b,p,0,y,.19,11,1,7)
    label(b,g,p,'АДМИНИСТРАЦИЯ ГОРОДА',0,y+4.61,.53,14.51,.92,'#659b9d','#ffffff')
  }
}
// Krasnogvardeyskaya, 35. The main block and its shallow portico are
// individual OSM parts. Draw them in one batch so the six columns stand free.
function buildersClub(b,g,city,o,lod){
  const front=edge(o.rings[0],3),f=local(front,front.len/2)
  const y=city.height(o.x,o.z),cream=0xe6e1d3,pale=0xd4d8cf,base=0x66544a
  const r=random(42775)
  const w=front.len
  b.box(f,0,y-.76,-27.19,w,10.36,54.44,cream,M.plaster,4)
  b.box(f,0,y-.71,-27.19,w+.17,1.64,54.58,base,M.concrete,4)
  b.box(f,0,y+9.48,-27.19,w+.63,.31,55.22,silver,M.roof)
  b.box(f,0,y+9.71,-18.96,19.28,1.04,38.04,pale,M.plaster)
  cornice(b,f,w,y+9.63)
  for(const s of [-1,1]){
    const side=local(f,w*.5*s,-27.22,0,-s)
    cornice(b,side,54.38,y+9.6)
    b.box(side,0,y+5.06,.08,54.45,.14,.23,ivory,M.plaster)
    if(lod<2){
      for(let j=0;j<12;j++){
        const t=-23.3+j*4.25
        if(j>=4&&j<=7){
          b.box(side,t,y+1.05,.11,.73,8.17,.23,pale,M.plaster)
          continue
        }
        for(const h of [1.71,5.92])ordinaryWindow(b,side,t,y+h,1.63,2.4,r,lod,1)
      }
    }
    for(const t of [9.18,13.04,16.28]){
      b.box(f,s*t,y+.83,.17,.48,8.62,.31,ivory,M.plaster)
      b.box(f,s*t,y+8.13,.21,.76,.26,.45,ivory,M.plaster)
    }
    b.box(f,s*12.69,y+4.79,.18,7.44,.22,.29,ivory,M.plaster)
    for(const Y of [1.26,5.5]){
      ordinaryWindow(b,local(f,0,.065),s*11.16,y+Y,1.68,2.8,r,lod,1)
      b.box(f,s*14.64,y+Y-.15,.095,2.81,3.43,.19,ivory,M.plaster)
      b.box(f,s*14.64,y+Y+.025,.188,2.47,3.05,.11,tint(pale,.97),M.plaster)
    }
    if(!lod)b.pole(f,s*15.51,y+.68,.48,.082,9.12,0x928981,M.metal,6)
  }
  for(const t of [-5.39,-1.8,1.8,5.39]){
    door(b,f,t,y+.85,.15,1.91,2.88)
    ordinaryWindow(b,f,t,y+5.74,1.76,2.68,r,lod,1)
  }
  b.box(f,0,y-.21,1.76,18.86,1.08,3.53,0x94897c,M.concrete)
  staircase(b,f,0,y-.14,3.52,18.98,1.01,6)
  for(const t of [-8.71,-5.27,-1.74,1.74,5.27,8.71])column(b,f,t,y+.86,2.69,8.13,.495)
  b.box(f,0,y+8.92,1.48,18.95,.83,3.63,chalk,M.plaster)
  cornice(b,local(f,0,3.34),19.18,y+9.76)
  pediment(b,f,y+9.96,20.23,3.32,3.57,pale)
  b.box(f,0,y+10.06,3.56,18.72,.123,.127,ivory,M.plaster)
  b.pole(f,0,y+13,3.31,.039,2.56,silver,M.rail,6)
  if(lod<2){
    b.box(f,0,y+7.13,3.21,10.1,.94,.18,0x382d27,M.rail)
    label(b,g,f,'ДОМ КУЛЬТУРЫ СТРОИТЕЛЕЙ',0,y+7.174,3.311,9.89,.839,'#43332a','#e8d4a9')
    label(b,g,f,'35',9.4,y+2.99,.366,.632,.464,'#305179','#ffffff')
    for(let i=-16;i<=16;i++)b.box(f,i*.56,y+9.19,3.566,.197,.191,.211,ivory,M.plaster)
    // The portico backs onto the raised volume of the auditorium.
    for(const s of [-1,1]){
      const e=pos(f,s*10.1,y+9.99,3.53),a=pos(f,0,y+13.28,3.53)
      b.quad(e,a,pos(f,0,y+13.28,-38.1),pos(f,s*10.1,y+9.99,-38.1),0x817b72,M.roof)
    }
  }
}

// The post office on Mira has an H-shaped plan and an off-centre principal
// facade. Wrap all the courtyards with the same three courses of windows.
function postOffice(b,g,city,o,lod){
  const y=city.height(o.x,o.z),poly=o.rings[0]
  const white=0xe6e1d4,plinth=0x6a463c,roof=0x858280,trim=0xf2eedf
  const side=edge(poly,5),f=local(side,side.len/2)
  roofSurface(b,o.rings,y+14.49,roof)
  function pane(q,x,Y,w,h){
    b.face(q,x,Y-.07,.043,w+.24,h+.17,0x443f3c)
    b.face(q,x,Y,.062,w,h,0x343e43,M.glass)
    if(lod===0){
      b.box(q,x,Y-.16,.19,w+.36,.123,.36,0xb7b1a6,M.concrete)
      b.box(q,x,Y,.083,.045,h,.091,0x594532,M.plastic)
      for(const j of [.31,.73])b.box(q,x,Y+j*h,.083,w,.055,.091,0x544235,M.plastic)
    }
  }
  for(let i=0;i<poly.length/2;i++){
    const wall=edge(poly,i),w=wall.len,q=local(wall,w/2)
    b.face(q,0,y-.97,0,w,15.46,white,M.plaster)
    b.box(q,0,y-.89,.121,w+.278,2.4,.267,plinth,M.concrete,4)
    b.box(q,0,y+1.42,.156,w+.338,.18,.43,0x523830,M.rail,4)
    if(w<2)continue
    for(const [Y,H,d] of [[13.38,.26,.39],[13.88,.41,.83],[14.32,.154,1.08],[14.48,.073,1.17]]){
      b.box(q,0,y+Y,d*.46,w+d,H,d,Y===14.48?roof:trim,M.plaster,4)
    }
    if(i===5)continue
    const n=Math.floor(w/3.62)
    for(let j=0;j<n;j++){
      const t=((j+.5)/n-.5)*w
      for(let k=0;k<3;k++)pane(q,t,y+2.01+4.12*k,k===2?1.39:1.55,2.59)
      if((j+1)<n&&lod<2)b.face(q,t+w/n*.5,y+1.62,.023,.174,11.58,0xbfb9af,M.plaster)
    }
    if(i===1&&lod<2){
      b.box(q,0,y+4.93,.19,11.36,.898,.397,0xf6f5f1,M.panel)
      label(b,g,q,'Ростелеком',0,y+5,.404,11.18,.765,'#fbfaf8','#382979')
    }
  }
  for(const s of [-1,1]){
    b.box(f,s*8.98,y+1.63,.24,1.02,11.84,.522,trim,M.plaster)
    for(const h of [1.77,6.1,10.36])pane(f,7*s,y+h,1.48,h>10?1.98:2.79)
    for(const h of [4.78,9.12]){
      b.box(f,7*s,y+h,.166,1.41,.84,.268,trim,M.plaster)
      b.face(f,7*s,y+h+.09,.305,1.26,.66,0xcfc9bc,M.concrete)
    }
  }
  for(let j=-1;j<=1;j++){
    const t=j*2.983
    pane(f,t,y+10.27,1.68,2.17)
    b.box(f,t,y+8.41,.07,2.62,1.53,.28,trim,M.plaster)
    door(b,f,t,y+1.51,.144,1.937,3.54)
  }
  for(const j of [-5.324,5.324])b.box(f,j,y+1.51,.391,.894,11.83,.792,trim,M.plaster)
  for(const j of [-4.47,-1.49,1.49,4.47]){
    b.box(f,j,y+1.49,1.01,.636,3.851,.696,trim,M.plaster)
    b.box(f,j,y+4.986,1.03,.82,.313,.856,trim,M.plaster)
  }
  b.box(f,0,y+5.23,.86,10.47,.402,1.92,0x998e7c,M.concrete)
  b.box(f,0,y+5.619,.61,9.204,.915,.36,0x243b80,M.plastic)
  label(b,g,f,'ПОЧТА РОССИИ   ✉   ПОЧТА БАНК',0,y+5.67,.802,8.981,.815,'#143580','#fffdf9')
  b.box(f,0,y+14.47,-.297,13.13,1.96,1.091,white,M.plaster)
  b.box(f,0,y+16.346,-.218,13.38,.131,1.23,silver,M.metal)
  staircase(b,f,0,y-.13,1.51,10.52,1.641,9)
  if(lod>1)return
  b.box(f,0,y+6.76,.18,8.781,2.44,.27,0xd4d8d6,M.plaster)
  label(b,g,f,'КОМСОМОЛЬСК-НА-АМУРЕ',0,y+7.13,.321,8.637,1.57,'#27648b','#f4e3bf')
  for(const s of [-1,1]){
    b.box(f,s*6.37,y+16.39,-.23,.282,.541,.33,trim,M.plaster)
    for(let j=0;j<4;j++)b.rod(pos(f,s*(.36+j*.21),y+14.94,.37),pos(f,s*(.916+j*.32),y+16.316,.381),.078,trim,M.plaster,6)
    b.pole(f,s*9.169,y+.051,.62,.084,14.61,silver,M.rail,6)
  }
  for(let j=-13;j<=13;j++)b.box(f,j*.69,y+13.66,.44,.302,.257,.613,trim,M.plaster)
  label(b,g,f,'27',-8.94,y+3.1,.532,.739,.473,'#224881','#ffffff')
}

export const specialBuildings=new Map([
  ...bedIds.map(id=>[id,lawnBed]),
  [76167421,hall],[481364351,foyer],
  [-27972141,buildersClub],[-27972139,()=>{}],[75715214,postOffice],
  [448071065,summerStage],
  [-8510485,(b,g,city,o,lod)=>spireHouse(b,g,city,lod<2)],
  [74445332,theatre],[624201760,theatreService],[74446283,riverTerminal],[262846416,church],[71277726,station],
  [255380919,()=>{}],[70204727,palace],[75715320,administration]
])
