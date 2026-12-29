import {local,pos,M,tint} from './mesh.js'
import {TAU} from './geo.js'
import {roomCode} from './retail.js'
import {stationAxis,hallT,hallW} from './station-frame.js'

const ivory=0xf5f0e2,butter=0xe5d6b0,ochre=0xc6ad81,cap=0x665342,
  bronze=0x8a6c45,metal=0x443f39,glass=0x374756,concrete=0xc1b8aa,base=0xa8655a
const tile=0x904237

function lettering(b,g,f,text,t,y,d,w,h,colour){
  const uv=g.lettering.get('station/'+text+colour,(c,W,H)=>{
    c.font='600 47px "Manrope Variable", Arial, sans-serif'
    c.fillStyle=colour
    c.scale((W-8)/c.measureText(text).width,1)
    c.fillText(text,c.measureText(text).width*.5+3,H*.535)
  })
  b.face(f,t,y,d,w,h,0xffffff,M.lattice,uv)
}
function cornice(b,f,y,width,near){
  b.box(f,0,y-.68,.108,width+.24,.42,.394,ivory,M.mineral,1)
  b.box(f,0,y-.317,.176,width+.41,.16,.584,tint(ochre,.784),M.plaster,1)
  b.box(f,0,y-.16,.24,width+.69,.21,.763,ivory,M.mineral,1)
  b.box(f,0,y+.045,.302,width+.83,.057,.823,cap,M.metal,1)
  if(near){
    b.box(f,0,y-.452,.311,width+.42,.052,.086,ochre,M.concrete,5)
    b.box(f,0,y-.736,.225,width+.34,.081,.271,0xd4c4a4,M.plaster,5)
  }
}
function pilaster(b,f,x,y,w,near){
  const c=y+8.29
  b.box(f,x,y+1.02,.134,w,7.23,.397,ivory,M.mineral,5)
  b.box(f,x,y+.94,.224,w+.273,.224,.563,concrete,M.concrete,5)
  b.box(f,x,y+1.16,.192,w+.117,.203,.489,0xeee7d9,M.plaster,5)
  b.box(f,x,c-.483,.211,w+.183,.378,.548,0xe6d7b6,M.mineral,5)
  b.box(f,x,c-.107,.244,w+.347,.129,.633,ivory,M.plaster,5)
  if(!near)return
  b.box(f,x,c-.551,.216,w+.132,.068,.51,bronze,M.metal,5)
  for(const s of [-1,1]){
    b.face(f,x+s*w*.338,y+1.37,.338,.018,6.34,0xd4c7ae,M.plaster)
    b.pole(f,x+s*w*.355,c-.477,.46,.049,.305,0xddc18b,M.plaster,5,.111)
  }
  b.face(f,x,c-.43,.489,w*.393,.246,0xc0a779,M.mineral)
  b.face(f,x,c-.382,.495,w*.274,.154,0xede3c4,M.plaster)
}
function wingWindow(b,f,x,y,w,h,story,near,salt){
  b.face(f,x,y-.061,.028,w+.113,h+.151,0x72695b,M.concrete)
  b.face(f,x,y,.048,w,h,story?glass:roomCode(3,salt,w),story?M.glass:M.display)
  b.box(f,x,y-.142,.106,w+.332,.138,.302,ivory,M.concrete,1)
  if(!near){
    b.face(f,x,y,.088,.071,h,ivory,M.metal)
    return
  }
  for(const s of [-1,1]){
    b.box(f,x+s*(w*.5-.024),y,.101,.082,h,.132,0xeee8da,M.metal,1)
    b.face(f,x+s*w*.195,y,.076,.056,h,0xe3dbc9,M.metal)
  }
  b.box(f,x,y+h-.115,.104,w+.034,.131,.147,ivory,M.plaster,1)
  b.face(f,x,y+h*.732,.106,w,.076,0xefe9dc,M.metal)
  b.box(f,x,y-.018,.135,w+.229,.038,.41,0x776b62,M.metal,1)
  b.face(f,x,y+.018,.086,w,.042,ivory,M.metal)
}
function wing(b,f,y,w,bays,near,side,badge,g){
  const spacing=(w-1.6)/bays
  cornice(b,f,y+9.02,w,near)
  b.box(f,0,y-.35,.012,w+.07,1.323,.161,base,M.mineral,1)
  b.box(f,0,y+.923,.103,w+.154,.143,.383,0xb68771,M.plaster,1)
  b.box(f,0,y+.27,.11,w,.093,.29,0x7d5148,M.concrete,1)
  for(let i=0;i<bays;i++){
    const x=(i+.5-bays*.5)*spacing
    const width=Math.min(1.878,spacing*.519)
    for(let j=0;j<2;j++)wingWindow(b,f,x,y+1.73+j*3.377,width,j?2.387:2.188,j,near,71+i*47+j)
    if(!side){
      b.face(f,x,y+4.152,.046,width+.052,.808,0xc7b384,M.mineral)
      b.face(f,x,y+4.235,.06,width-.148,.624,0xe6cf9e,M.mineral)
    }
  }
  if(!side){
    for(let i=0;i<=bays;i++)pilaster(b,f,(i-bays*.5)*spacing,y,.829,near)
    for(let i=0;i<=bays;i+=2){
      const x=(i-bays*.5)*spacing
      b.box(f,x,y+9.088,.012,1.14,.466,.396,ivory,M.mineral,1)
      b.box(f,x,y+9.554,.073,1.31,.085,.532,cap,M.metal,1)
      if(near&&i+2<=bays){
        b.box(f,x+spacing,y+9.479,.095,spacing*2-1.139,.043,.071,metal,M.metal,1)
        for(let j=0;j<12;j++)b.face(f,x+.627+j*(spacing*2-1.241)/11,y+9.129,.097,.022,.35,metal,M.metal)
      }
    }
  }else if(near){
    lettering(b,g,f,'КОМСОМОЛЬСК-НА-АМУРЕ',-.11,y+7.631,.072,10.39,.781,'#3b3733')
    b.face(f,-4.06,y+4.213,.147,1.138,.455,0xffffff,M.sign,g.lettering.label('Вокзал','#29435e','#f2eee4','raw'))
  }
  if(near){
    const t=-w*.5+.227
    b.rod(pos(f,t,y+.67,.318),pos(f,t,y+8.398,.318),.079,0xc0b3a5,M.metal,7)
    for(const a of [1.71,4.125,7.327])b.box(f,t,y+a,.325,.206,.049,.199,metal,M.metal)
    b.rod(pos(f,t,y+.67,.318),pos(f,t,y+.382,.61),.077,0xb7afaa,M.metal,7)
  }
  if(badge){
    const x=w*.292*badge
    for(const a of [-1,1])b.box(f,x+a*.806,y+9.112,-.07,.062,.741,.064,metal,M.rail)
    lettering(b,g,f,'РЖД',x,y+9.392,.083,3.664,1.69,'#b41918')
  }
}
function steps(b,f,y,w,near){
  const landing=1.862,steps=7,rise=1.084,reach=landing+.342*steps
  // Extend the level part behind the doors. The contact fade must occur
  // inside the wall, never on a tread or on the exposed upper platform.
  b.contacts?.stairs(f,0,-.196,w,landing+.285,reach+.285,y,y+rise)
  for(let i=0;i<steps;i++){
    const depth=reach-i*.342
    b.box(f,0,y+i*rise/steps-.279,.087+depth*.5,w+.128*(steps-i),.279+rise/steps,depth,tint(0xaf6f61,.83+.056*(i%3)),M.concrete,5)
    if(near)b.box(f,0,y+(i+1)*rise/steps-.032,depth+.079,w+.131*(steps-i),.036,.048,0xc49075,M.concrete,1)
  }
  if(!near)return
  for(const side of [-1,1]){
    const x=side*4.238
    for(const d of [1.018,1.953,3.19,4.213]){
      const h=y+Math.min(1.09,(4.56-d)*.419)
      b.pole(f,x,h-.115,d,.037,1.051,0x746e64,M.metal,6)
    }
    for(const a of [0,.5]){
      b.rod(pos(f,x,y+2.036-a,1.013),pos(f,x,y+2.036-a,1.957),.04,0x948e84,M.metal,6)
      b.rod(pos(f,x,y+2.036-a,1.957),pos(f,x,y+1.029-a,4.371),.04,0x948e84,M.metal,6)
    }
  }
}
function arc(b,f,h,d,r,w,z,c,n){
  const pt=(j,q,p)=>pos(f,Math.cos(j*Math.PI/n)*q,h+Math.sin(j*Math.PI/n)*q,p)
  for(let i=0;i<n;i++){
    const a=pt(i,r,d),x=pt(i,r+w,d),y=pt(i+1,r+w,d),e=pt(i+1,r,d)
    b.quad(a,x,y,e,c,M.mineral)
    if(z>.0)b.quad(pt(i,r,d-z),a,e,pt(i+1,r,d-z),tint(c,.871),M.plaster)
  }
}
function portal(b,f,y,near){
  const width=4.656,r=width*.5,h=y+6.143
  b.face(f,0,y+.984,.161,width+.18,h-y-.973,0x514339,M.metal)
  b.face(f,0,y+1.092,.183,width,h-y-1.08,roomCode(5,178,width),M.display)
  const n=near?32:12
  for(let j=0;j<n;j++){
    const a=j*Math.PI/n,k=(j+1)*Math.PI/n
    b.tri(pos(f,0,h,.18),pos(f,r*Math.cos(a),h+r*Math.sin(a),.18),pos(f,r*Math.cos(k),h+r*Math.sin(k),.18),0x466064,M.glass,[-f.v,0,f.u])
  }
  arc(b,f,h,.312,r-.088,.172,.12,bronze,n)
  arc(b,f,h,.509,r+.073,.433,.36,ivory,n)
  arc(b,f,h,.603,r+.465,.103,.112,0xe5cf9f,n)
  arc(b,f,h,.58,r+.56,.082,.39,ivory,n)
  b.box(f,0,h+r+.112,.551,.391,.625,.334,0xf2e5c7,M.mineral,1)
  for(const s of [-1,1]){
    b.box(f,s*(r+.303),y+1.037,.329,.461,5.115,.362,ivory,M.mineral,1)
    b.box(f,s*(r+.533),y+1.062,.288,.169,5.127,.593,0xe3cfaa,M.mineral,1)
    b.box(f,s*(r+.337),h-.157,.373,.814,.163,.551,ivory,M.plaster,1)
    b.box(f,s*(r+.348),y+1.016,.375,.807,.396,.578,concrete,M.concrete,5)
    b.box(f,s*5.682,y+.76,.131,3.985,7.604,.227,0xe7d8b7,M.mineral,1)
    b.box(f,s*5.682,y+.86,.241,3.731,7.427,.056,0xe0d0ab,M.mineral,1)
    b.box(f,s*5.682,y+1.044,.27,3.579,7.116,.034,0xeadaae,M.mineral,1)
    for(const t of [3.538,7.921])pilaster(b,f,s*t,y,.691,near)
    for(const t of [.5,1.5]){
      const x=t*s*1.126
      b.box(f,x,y+1.104,.218,1.103,.344,.154,0x5c5145,M.metal,1)
      b.box(f,x,y+3.377,.22,1.099,.213,.168,0xa69574,M.metal,1)
      if(near){
        const hand=x-.353*s
        b.box(f,hand,y+2.037,.33,.041,.593,.044,0xc0ad83,M.metal)
        for(const z of [2.089,2.597])b.box(f,hand,y+z,.287,.04,.043,.083,bronze,M.metal)
        b.face(f,x,y+2.316,.289,.148,.113,0xe9b341,M.metal)
      }
    }
  }
  b.box(f,0,y+3.594,.244,width+.16,.421,.267,0x9e865a,M.metal,1)
  b.box(f,0,h-.108,.242,width,.112,.166,cap,M.metal,1)
  for(let i=-2;i<=2;i++)b.box(f,i*1.13,y+1.086,.226,.098,5.055,.128,bronze,M.metal,1)
  if(near){
    b.face(f,0,y+4.781,.254,width,.061,0xc2a675,M.metal)
    for(let i=-3;i<=3;i++)b.face(f,i*.628,y+4.01,.229,.035,2.112,0x584735,M.metal)
    for(let j=1;j<12;j++){
      const a=j*Math.PI/12
      b.rod(pos(f,0,h,.244),pos(f,Math.cos(a)*r,h+Math.sin(a)*r,.244),.036,bronze,M.metal,5)
    }
    arc(b,f,h,.288,.719,.086,.049,bronze,20)
    arc(b,f,h,.265,1.507,.046,.032,0x947d57,24)
    for(const t of [-5.721,5.721]){
      b.box(f,t,y+2.731,.353,1.076,.883,.129,metal,M.metal,1)
      b.face(f,t,y+2.784,.426,.97,.782,0x998462,M.metal)
      for(let j=0;j<7;j++)b.face(f,t,y+2.856+j*.085,.44,.74-.071*(j%3),.011,0x332c26)
      b.box(f,t,y+5.741,.402,.271,.412,.303,0x453e38,M.rail,1)
      b.pole(f,t,y+5.951,.644,.151,.337,0xe9ddc9,M.light,7,.21)
      b.pole(f,t,y+6.289,.644,.231,.068,0x453e38,M.rail,7,.037)
    }
  }
  steps(b,f,y,17.92,near)
}
function crest(b,f,y,near){
  const green=0x488179
  b.face(f,0,y+.111,.537,.831,.944,0x527973,M.mineral)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const t=.43+i*.101,w=.089
      const top=.67-i*.076
      b.face(f,s*t,y+.118,.54,w,top,green,M.metal)
      if(near)b.box(f,s*t,y+.182+top,.539,.067,.153,.083,ochre,M.metal)
    }
    b.rod(pos(f,s*.203,y+.16,.579),pos(f,s*.253,y+.922,.579),.062,0xaf934b,M.metal,5)
    b.rod(pos(f,0,y+.389,.579),pos(f,s*.262,y+.859,.579),.048,0xc3aa63,M.metal,5)
  }
  if(near)for(let j=0;j<10;j++){
    const a=TAU*j/10,e=TAU*(j+1)/10
    b.rod(pos(f,Math.sin(a)*.251,y+.602+Math.cos(a)*.275,.58),pos(f,Math.sin(e)*.251,y+.602+Math.cos(e)*.275,.58),.024,0xbfa573,M.metal)
  }
}
function centre(b,g,f,y,near){
  b.box(f,0,y-.139,.044,hallW,1.272,.204,base,M.mineral,1)
  cornice(b,f,y+9.103,hallW,near)
  b.box(f,0,y+9.164,.137,hallW+.199,.154,.403,0xf2e9d8,M.mineral,1)
  lettering(b,g,f,'КОМСОМОЛЬСК-НА-АМУРЕ',0,y+9.748,.095,9.442,.815,'#54432d')
  cornice(b,f,y+11.721,hallW+.28,near)
  const h=y+11.811,w=hallW/2+.24
  if(near){
    for(let i=-26;i<=26;i++)b.box(f,i*.333,h-.795,.319,.136,.152,.122,0xe7d1a3,M.concrete,1)
  }
  b.tri(pos(f,-w,h,.078),pos(f,w,h,.078),pos(f,0,h+2,.078),0xebddba,M.mineral,[-f.v,0,f.u])
  for(const s of [-1,1]){
    const a=pos(f,w*s,h,.09),k=pos(f,0,h+2,.09)
    b.quad(a,k,pos(f,0,h+2.232,.105),pos(f,w*s,h+.232,.105),ivory,M.plaster)
    b.rod(pos(f,w*s,h+.254,.23),pos(f,0,h+2.254,.23),.114,cap,M.metal,5)
  }
  crest(b,f,h+.066,near)
  portal(b,f,y,near)
}
function roof(b,f,y,near){
  const half=hallW*.5+.27,h=y+9.061,high=h+2.444
  for(const s of [-1,1]){
    const x=hallT+s*(half-.377),ridge=s*22.08,end=s*33.321
    b.tri(pos(f,end,h,11.947),pos(f,end,h,-11.947),pos(f,ridge,high,0),tile,M.roof,[.205*s,.98,0])
    for(const a of [-1,1]){
      const d=a*11.947
      const n=[-f.v*a*.203,.979,f.u*a*.203]
      b.quad(pos(f,x,h,d),pos(f,end,h,d),pos(f,ridge,high,0),pos(f,x,high,0),tile,M.roof,null,n)
      if(near){
        for(let i=1;i<Math.abs(end-x);i++){
          const t=x+s*i,k=Math.min(1,Math.abs(t-end)/11.242)
          b.rod(pos(f,t,h+.046,d),pos(f,t,h+.046+2.444*k,d*(1-k)),.028,0xb05a4a,M.metal,4)
        }
      }
    }
    const a=hallT+s*(half+.068),v=hallT
    b.quad(pos(f,a,y+12.064,12.198),pos(f,a,y+12.064,-12.198),
      pos(f,v,y+14.076,-12.198),pos(f,v,y+14.076,12.198),0x823c2f,M.roof,null,[s*f.u*.219,.974,s*f.v*.219])
    b.box(f,a,y+11.803,0,.203,.268,24.576,cap,M.metal,4)
    if(near){
      for(let j=0;j<20;j++){
        const d=(j-9.5)*1.194
        b.rod(pos(f,a,y+12.083,d),pos(f,v,y+14.09,d),.03,0xb25943,M.metal,4)
      }
    }
  }
  b.pole(f,hallT,y+14.034,9.81,.036,2.117,0x938e82,M.metal,6)
  // Flag stitched in short folds so that it reads obliquely as well.
  for(let i=0;i<7;i++){
    const flag=(k,t)=>pos(f,hallT+.17*k,y+16.083-.049*Math.sin(k*.401)-t*.228,9.81+.104*Math.sin(k*1.193))
    for(let j=0;j<3;j++)b.quad(flag(i,j),flag(i+1,j),flag(i+1,j+1),flag(i,j+1),[0xf5f2e7,0x1e4d8c,0xa92622][j])
  }
}
export function station(b,g,city,o,lod=0){
  const y=city.height(o.x,o.z),near=lod===0
  const f=stationAxis
  b.box(f,0,y-1.383,0,66.32,10.4,23.752,butter,M.mineral)
  b.box(f,hallT,y-.75,0,hallW,12.557,23.805,0xeee2be,M.mineral)
  for(const s of [-1,1]){
    const face=local(f,0,11.903*s,s)
    for(const a of [-1,1]){
      const start=hallT*s+a*hallW*.5
      const end=a*33.16
      const q=local(face,(start+end)*.5)
      const width=Math.abs(end-start)
      wing(b,q,y,width,Math.round(width/3.871),near,false,s===1?a:0,g)
    }
    const side=local(f,s*33.16,0,0,-s)
    wing(b,side,y,23.761,5,near,true,0,g)
    centre(b,g,local(face,hallT*s,.037),y,near)
  }
  roof(b,f,y,near)
}
