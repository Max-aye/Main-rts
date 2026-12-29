import {spireShop,retailFurniture} from './spire-retail.js'
import {random,TAU} from './geo.js'
import {frame,local,pos,M,tint} from './mesh.js'
import {ordinaryWindow} from './buildings.js'

// Prospekt Lenina 21, plan based on the OSM building parts, details studied
// from the square, Prospekt Lenina and Oktyabrsky Prospekt. Dimensions in m.
const ivory=0xfff1d8,white=0xf5ebda,gold=0xe6b387,ochre=0xd8a369,rust=0x875338
const bronze=0x584239,stone=0x876b59,metal=0x686b6b,claret=0x663431
function trim(b,f,x,y,w,depth=.46,mult=1){
  for(const [dy,h,d,c] of [[-.43,.22,.46,0xd1bb9c],[-.27,.14,.56,white],[-.15,.12,.76,ivory],[-.055,.16,1,white],[.108,.06,1.04,metal]]){
    b.box(f,x,y+dy*mult,d*depth*.5,w+d*depth*2,h*mult,d*depth,c,M.plaster,1)
  }
}
function molding(b,f,x,y,width,d,c=ivory){
  b.box(f,x,y,d,width,.13,d*2,c,M.plaster,1)
  b.box(f,x,y+.13,d+.06,width+.24,.09,d*2+.15,white,M.plaster,1)
}
function archTop(b,f,x,y,d,w,thick,c,span=1){
  const n=16
  for(let i=0;i<n;i++){
    const a=TAU*.5*i/n,h=TAU*.5*(i+1)/n
    const p=(angle,r,depth)=>pos(f,x+Math.cos(angle)*r,y+Math.sin(angle)*r*span,depth)
    const l=w*.5,outer=l+thick
    b.quad(p(a,l,d),p(a,outer,d),p(h,outer,d),p(h,l,d),c,M.plaster)
    b.quad(p(a,l,.025),p(a,l,d),p(h,l,d),p(h,l,.025),tint(c,.73),M.plaster)
  }
}
function archWindow(b,f,x,y,w,h,bal=false){
  const d=.12,span=.76*h/w
  b.face(f,x,y,.069,w,h,0x697781,M.arch)
  const cy=y+h*.62
  archTop(b,f,x,cy,d,w,.225,ivory,span)
  for(const s of [-1,1])b.box(f,x+s*(w*.5+.106),y,.08,.23,h*.62,.155,ivory,M.plaster,1)
  b.box(f,x,y-.12,.135,w+.66,.145,.32,white,M.plaster,1)
  b.face(f,x,cy-.024,.107,w,.068,white)
  if(bal)railing(b,f,x,y-.12,w+.35,.95,.43)
}
function railing(b,f,x,y,w,h,d){
  const count=Math.floor(w/.18)
  b.box(f,x,y+.04,d,w,.068,.063,bronze,M.rail,1)
  b.box(f,x,y+h,d,w+.059,.072,.089,bronze,M.rail)
  for(let j=0;j<=count;j++)b.face(f,x-w*.5+w*j/count,y,d,.036,h,bronze,M.rail)
  for(let s of [-1,1])b.box(f,x+s*w*.5,y+h,d*.5,.056,.06,d,bronze,M.rail)
}
function protrusion(b,f,x,y,w,type){
  b.box(f,x,y,.46,w,.2,1.02,white,M.concrete)
  if(type===1)railing(b,f,x,y+.22,w,.88,.92)
  else {
    b.box(f,x,y+.2,.915,w-.08,1.0,.141,claret,M.plaster)
    for(const s of [-1,1])b.box(f,x+(w-.19)*.5*s,y+.2,.49,.11,.99,.94,claret,M.plastic)
    b.box(f,x,y+1.18,.944,w,.081,.19,bronze,M.rail)
    if(type===2){
      b.face(f,x,y+1.22,.93,w-.095,1.75,0x697564,M.window)
      b.box(f,x,y+2.92,.47,w,.11,.99,stone,M.metal)
    }
  }
  for(const s of [-1,1]){
    b.box(f,x+s*(w*.5-.3),y-.24,.276,.23,.27,.54,white,M.plaster)
    b.box(f,x+s*(w*.5-.3),y-.48,.16,.17,.27,.36,white,M.plaster)
  }
}
function lintel(b,f,x,y,w){
  molding(b,f,x,y,w,.16)
  const a=pos(f,x-w/2-.16,y+.23,.215),p=pos(f,x,y+.8,.215),c=pos(f,x+w/2+.16,y+.23,.215)
  b.tri(a,p,c,0xe6d4bb,M.plaster)
  for(const q of [a,c])b.rod(p,q,.092,ivory,M.plaster,5)
  b.box(f,x,y+.23,.15,.25,.13,.19,white)
}
function crest(b,f,x,y,s){
  for(let i=0;i<24;i++){
    const a=i/24*TAU
    b.rod(pos(f,x+.74*s*Math.sin(a),y+.74*s*Math.cos(a),.25),pos(f,x+.74*s*Math.sin(a+.274),y+.74*s*Math.cos(a+.274),.25),.112*s,ivory,M.plaster,5)
    b.face(f,x+.92*s*Math.sin(a),y+.91*s*Math.cos(a),.234,.137*s,.19*s,white)
  }
  for(let k=0;k<5;k++){
    const a=k*TAU/5
    b.tri(pos(f,x+.48*s*Math.sin(a),y+.48*s*Math.cos(a),.27),pos(f,x+.2*s*Math.sin(a+1.64),y+.2*s*Math.cos(a+1.64),.27),pos(f,x+.2*s*Math.sin(a-1.64),y+.2*s*Math.cos(a-1.64),.27),white,M.plaster)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++)b.rod(pos(f,x+sign*s*(.62+i*.32),y-.82*s,.2),pos(f,x+sign*s*(.98+i*.42),y+s*(-.25+i*.12),.19),.086*s,white,M.plaster,5)
  }
}
function pilaster(b,f,x,y,h,s=.48){
  b.box(f,x,y,.082,s,h,.18,white,M.plaster,1)
  for(let a of [y,y+h-.29]){
    b.box(f,x,a,.116,s+.22,.31,.29,ivory,M.plaster,1)
    b.box(f,x,a+.14,.148,s+.34,.104,.34,white,M.plaster,1)
  }
}
function wall(b,f,l,y,h,col){
  b.face(f,l*.5,y-.83,0,l,h+.83,tint(col,.81),M.stucco,[0,-.22,Math.round(l/4.765),5],col)
  b.box(f,l*.5,y-.8,.042,l+.086,1.34,.145,rust,M.plinth,1)
  b.box(f,l*.5,y+.51,.096,l+.11,.12,.215,stone,M.concrete,1)
  for(let a of [4.23,7.75,11.21])b.face(f,l/2,y+a,.013,l,.057,tint(col,.73))
  b.box(f,l*.5,y+11.125,.077,l+.18,.295,.205,white,M.plaster,1)
  molding(b,f,l*.5,y+11.32,l,.13)
  trim(b,f,l*.5,y+h,l,.46,1.4)
}
function facade(b,g,f,l,y,cornertower,side,r,near){
  const h=19.16
  wall(b,f,l,y,h,gold)
  const n=cornertower?3:side?5:11
  const gap=l/n
  for(let k=0;k<n;k++){
    const x=(k+.5)*gap
    const center=k===(n-1)/2
    const feature=cornertower?center:side?center:(k===3||k===8)
    const bay=cornertower?true:side?k===1||k===3:k===2||k===4||k===7||k===9
    spireShop(b,f,x,y,k,cornertower,side)
    if(feature){
      if(!cornertower){
        b.face(f,x,y+3.185,.032,2.53,4.35,0xf5ead9)
        archWindow(b,f,x,y+4.49,1.89,2.67)
      }else{
        ordinaryWindow(b,f,x,y+4.89,1.66,2.08,r,0,1)
        lintel(b,f,x,y+7.035,2.13)
      }
    }else{
      const arch=cornertower&&(!side||k===2)||side&&!cornertower&&Math.abs(k-2)<2
      if(arch)archWindow(b,f,x,y+4.74,1.68,2.42)
      else ordinaryWindow(b,f,x,y+4.82,1.69,1.94,r,0)
    }
    if(!feature||cornertower)ordinaryWindow(b,f,x,y+8.54,1.6,1.99,r,0)
    if(feature){
      b.face(f,x,y+11.55,.026,3.8,7.28,white,M.plaster)
      for(let s of [-1,1])pilaster(b,f,x+s*1.48,y+11.57,6.93)
      if(near)crest(b,f,x,y+(cornertower?10.83:9.88),cornertower?.41:.88)
    }
    for(let j=0;j<2;j++){
      const dy=y+11.58+j*3.48
      const balcony=bay&&(!j||k%3===0)&&!(cornertower&&center)
      const w=feature?1.83:1.55
      if(j===1&&!feature&&(cornertower||bay))archWindow(b,f,x,dy+.59,w,2.08)
      else ordinaryWindow(b,f,x,dy+(balcony?.28:.65),w,balcony?2.36:2.04,r,0,feature||bay?1:0)
      if(balcony)protrusion(b,f,x,dy-.11,2.28,r()<.25?2:0)
      else if(feature)railing(b,f,x,dy+.05,1.99,.85,.39)
    }
    if(!feature&&!bay&&r()>.52&&near){
      b.box(f,x+.97,y+12.01,.31,.69,.58,.45,0xd4cdc1,M.plastic)
      b.face(f,x+.97,y+12.1,.548,.43,.35,0x777974,M.metal)
    }
  }
  if(!cornertower){
    if(side){
      const mid=l*.5,hh=y+h
      b.tri(pos(f,-.17,hh,.172),pos(f,l+.17,hh,.172),pos(f,mid,hh+3.68,.172),gold,M.plaster)
      for(const end of [-.26,l+.26]){
        b.rod(pos(f,end,hh+.14,.2),pos(f,mid,hh+3.8,.2),.305,white,M.plaster,4)
        b.rod(pos(f,end,hh+.34,.255),pos(f,mid,hh+4,.255),.11,metal,M.rail,4)
        b.quad(pos(f,end,hh,.12),pos(f,mid,hh+3.79,.12),pos(f,mid,hh+3.79,-7.5),pos(f,end,hh,-7.5),metal,M.roof)
      }
      crest(b,f,mid,hh+1.46,1.05)
    }
  }
}
function pinnacle(b,g,center,x,z,y,w){
  const f=local(center,x,z)
  b.box(f,0,y,0,w,.37,w,ivory,M.plaster)
  b.box(f,0,y+.34,0,w*.71,1.35,w*.71,white,M.plaster)
  for(let i=0;i<4;i++){
    const p=local(f,0,0,Math.cos(i*TAU/4),Math.sin(i*TAU/4))
    b.tri(pos(p,-w*.39,y+1.65,w*.39),pos(p,w*.39,y+1.65,w*.39),pos(p,0,y+2.31,0),white,M.plaster)
  }
}
export function spireHouse(b,g,city,near=true){
  const y=city.height(-16,54),rnd=random(1921),main=frame(-15.7,44.5,-.743,.6692),center=local(main,7.085,-7.085)
  const side=local(main,0,-34.6,0,1)
  const L=67.09,D=14.17,h=y+19.16
  const around=(i,half)=>local(center,0,0,Math.cos(i*TAU*.25),Math.sin(i*TAU*.25))
  if(!near){
    b.box(main,L*.5,y-.8,-D*.5,L,19.96,D,gold,M.plaster)
    b.box(side,10.26,y-.8,-6.7,20.52,19.96,13.4,gold,M.plaster)
    for(const [f,len] of [[main,L],[side,34.6]])b.face(f,len*.5,y,.04,len,19,0xf1c896,M.far,[0,0,Math.floor(len/4),5])
  }else{
    facade(b,g,main,D,y,true,false,rnd,true)
    facade(b,g,local(main,D,0),L-D,y,false,false,rnd,true)
    facade(b,g,local(side,34.6-D,0),D,y,true,true,rnd,true)
    const front=local(side,0,2.89)
    facade(b,g,front,34.6-D,y,false,true,rnd,true)
    b.box(main,(L+D)*.5,y-.93,-D*.5-.055,L-D,20.07,D-.11,gold,M.plaster,1)
    b.box(main,D*.5,y-.93,-D*.5,D-.128,20.07,D-.119,gold,M.plaster,1)
    b.box(side,10.23,y-.93,-4.7,20.42,20.07,15.11,gold,M.plaster,1)
    // Rear and end elevations face the courtyard.
    const back=local(main,L,-D-.015,-1,0)
    const end=local(main,L,0,0,-1)
    for(const [f,n] of [[back,14],[end,4]]){
      const len=f===back?L-D:D
      for(let k=0;k<n;k++)for(let j=0;j<5;j++)ordinaryWindow(b,f,(k+.5)*len/n,y+1.24+j*3.62,1.7,1.92,rnd,1)
      trim(b,f,len*.5,h,len,.38)
    }
    retailFurniture(b,g,main,front,y)
    for(let t=D+4;t<L;t+=6.8)b.box(main,t,h,-6,.97,2.75,.97,0xac9680,M.concrete)
    for(let t=D+1;t<L;t+=2)b.pole(main,t,h,-.7,.022,.7,bronze,M.rail,4)
    for(let dy of [.4,.72])b.rod(pos(main,D,h+dy,-.7),pos(main,L,h+dy,-.7),.032,bronze,M.rail,4)
    b.quad(pos(main,D,h,-.2),pos(main,L,h,-.2),pos(main,L,h+1.7,-D/2),pos(main,D,h+1.7,-D/2),metal,M.roof)
    b.quad(pos(main,D,h,-D),pos(main,D,h+1.7,-D/2),pos(main,L,h+1.7,-D/2),pos(main,L,h,-D),metal,M.roof)
  }
  // Sixth-storey crown, ornamental parapet and belvedere.
  b.box(center,0,h-.3,0,13.4,4.62,13.4,gold,M.plaster)
  b.box(center,0,h+4.28,0,14.1,.24,14.1,white,M.plaster)
  b.box(center,0,h+4.39,0,5.25,8.87,5.25,ochre,M.plaster)
  for(let i=0;i<4;i++){
    const base=around(i),f=local(base,0,6.7)
    trim(b,f,0,h+4.21,13.4,.51,1.49)
    for(let x of [-4.25,4.25])ordinaryWindow(b,f,x,h+.76,1.61,2.38,rnd,0)
    b.face(f,0,h+.04,.022,4.3,3.6,0xd4bb9c,M.plaster)
    if(i===0||i===2){
      b.face(f,0,h+.05,.105,3.84,3.44,white,M.plaster)
      crest(b,f,0,h+1.94,1.45)
    }else{
      ordinaryWindow(b,f,0,h+.58,1.71,2.56,rnd,0,1)
      for(let s of [-1,1])pilaster(b,f,s*1.82,h+.1,3.51,.34)
    }
    if(near){
      for(let k=-2;k<=2;k++){
        const x=k*2.39,H=h+4.45
        b.box(f,x,H,0,.98,1.04,.64,ochre,M.plaster)
        b.tri(pos(f,x-.64,H+1,.32),pos(f,x+.64,H+1,.32),pos(f,x,H+1.63,.32),white,M.plaster)
        for(let s of [-1,1])b.rod(pos(f,x+s*.68,H+1,.32),pos(f,x,H+1.65,.32),.077,white,M.plaster,5)
        const a=pos(f,x,H+1.68,0)
        b.ball(...a,.214,.25,.214,ivory,M.plaster)
      }
      railing(b,f,0,h+4.51,13.1,.77,.1)
      pinnacle(b,g,base,6.57,6.57,h+4.42,.97)
    }
    const tower=local(base,0,2.625)
    b.face(tower,0,h+4.95,.088,1.99,2.28,tint(ochre,.79),M.plaster)
    trim(b,tower,0,h+8.43,5.25,.25,.7)
    archWindow(b,tower,0,h+8.88,1.37,3.2,true)
    for(let s of [-1,1]){
      pilaster(b,tower,s*2.24,h+8.55,4.03,.51)
      if(near)b.box(tower,s*1.08,h+7.97,.37,.31,.67,.91,white,M.plaster)
    }
    trim(b,tower,0,h+13.19,5.25,.36,1.1)
    b.pole(tower,2.59,h+13.24,0,.22,.46,bronze,M.metal,7)
    b.pole(tower,2.59,h+13.68,0,.145,1.16,bronze,M.metal,7,.051)
  }
  const {x,z}=center
  b.column(x,h+13.14,z,1.92,2.83,gold,M.plaster,8,1.81)
  for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8,f=local(center,0,0,Math.cos(a),Math.sin(a))
    b.face(f,0,h+13.59,1.822,.61,1.71,bronze,M.glass)
    b.pole(f,.59,h+13.35,1.706,.127,2.41,white,M.plaster,6)
  }
  b.column(x,h+15.52,z,2.14,.28,white,M.plaster,8)
  b.column(x,h+15.78,z,2.02,.58,metal,M.rail,8,1.65)
  b.column(x,h+16.32,z,1.66,5.1,0x687078,M.metal,8,.091)
  b.ball(x,h+21.48,z,.276,.28,.276,0xc3a36a,M.metal,12,8)
  b.column(x,h+21.38,z,.078,2.57,0xab9a73,M.metal,7,.013)
  for(let s of [-1,1]){
    const f=local(center,0,0,.94,.34)
    for(let i=0;i<10;i++){
      const a=i/10*2.75
      b.rod(pos(f,Math.sin(a)*s*.36,h+21.74+.9*(1-Math.cos(a)),0),pos(f,Math.sin(a+.28)*s*.36,h+21.74+.9*(1-Math.cos(a+.28)),0),.083,0xc4a265,M.metal,5)
    }
  }
}
