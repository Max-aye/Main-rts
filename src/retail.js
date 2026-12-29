import {hash,random,clamp,along} from './geo.js'
import {storeColors} from './signs.js'
import {M,rgb,pos,tint} from './mesh.js'

// 'display' uses three packed colour channels for room, viewpoint and width.
// Each shop has one continuous parallax view, also visible through the door.
export function roomCode(k,salt,width){
  return ((k+1)<<16)|((salt&255)<<8)|clamp(Math.round(width*16),1,255)
}
function typeOf(s){
  if(s.sub==='pharmacy'||s.type==='health'||s.name.includes('Аптека'))return [7,'pharmacy']
  if(s.type==='food'||/coffee|кофе|пекарня/i.test(s.name))return [2,'cafe']
  if(/supermarket|convenience|butcher|grocery|greengrocer|dairy|seafood|bakery|food|kiosk/.test(s.sub))return [6,'produce']
  if(/alcohol|beverages|wine|drinks/.test(s.sub))return [8,null]
  if(/cosmetics|beauty|perfumery/.test(s.sub))return [7,'cosmetics']
  if(/electronics|computer|phone|outpost|bank/.test(s.sub))return [1,null]
  if(/hardware|sports|doityourself|parts|repair/.test(s.sub))return [3,null]
  return [0,null]
}
function landing(b,f,x,y,w,handrail,near){
  const len=handrail?1.86:1.28
  const side=w*.5+.32
  b.contacts?.stairs(f,x,0,2*side,len-.082,len+.301,y-.018,y+.248)
  b.box(f,x,y-.41,len*.5+.17,side*2+.18,.53,len+.37,0x897e6f,M.concrete,5)
  b.box(f,x,y+.12,len*.5+.033,side*2,.128,len+.24,0x968978,M.concrete,5)
  b.face(f,x,y+.21,len+.157,side*2-.08,.033,0xede0b6)
  if(near){
    for(let i=0;i<6;i++)b.flat(f,x,y+.252,.28+i*(len-.22)*.177,side*2,.011,0x71675d)
    if(handrail)for(const dir of [-1,1]){
      const t=x+dir*side
      for(const d of [.53,len+.11]){
        b.pole(f,t,y+.18,d,.027,.91,0x999ba1,M.metal,6)
        b.pole(f,t,y+.22,d,.069,.061,0x929597,M.metal,8)
      }
      for(const h of [.46,.73,1.08]){
        const v=0x9c9b95
        b.rod(pos(f,t,y+h,.38),pos(f,t,y+h,len+.19),h===1.08?.034:.017,v,M.metal,5)
      }
      b.contacts?.rect(f,t,len*.5+.3,.07,len-.2)
    }
  }
}
function planter(b,f,t,y,d,seed){
  const [x,z]=along(f,t,d)
  const r=random(seed)
  b.column(x,y-.23,z,.24,.49,0xaaa99d,M.concrete,10,.39)
  b.column(x,y+.24,z,.432,.06,0xbfb8ab,M.concrete,10)
  b.column(x,y+.30,z,.399,.017,0x452920,M.plain,10)
  b.contacts?.circle(x,z,.34)
  for(let n=0;n<11;n++){
    const a=2.4*n,radius=r()*.31
    const px=x+Math.cos(a)*radius,pz=z+Math.sin(a)*radius,h=y+.33+r()*.13
    b.ball(px,h,pz,.106,.114,.093,tint(0x677c28,.68+r()*.45),M.plain,4,3)
    if(n%2!==0)b.ball(px,h+.103,pz,.068,.059,.073,n%3===0?0xffbe5c:0xcf4836,M.plain,5,3)
  }
}
function marquee(b,f,x,y,w,bg,pale){
  const n=2*Math.ceil(w*1.41)+1
  for(let i=0;i<n;i++){
    const a=x-w*.5+w*i/n,d=a+w/n,c=i%2===0?bg:pale
    b.quad(pos(f,a,y,.26),pos(f,d,y,.26),pos(f,d,y-.43,1.41),pos(f,a,y-.43,1.41),c,M.plain)
    b.face(f,(a+d)*.5,y-.602,1.41,w/n,.173,c)
  }
  for(const s of [-1,1]){
    const t=x+s*(w*.5-.045)
    b.rod(pos(f,t,y-1.11,.22),pos(f,t,y-.43,1.41),.024,0x605851,M.metal)
  }
}
export function storefront(b,g,f,x,y,w,h,store,near,entrance){
  const [bg,fg]=storeColors(store),[kind,poster]=typeOf(store)
  const brand=store.name||(store.sub==='kiosk'?'Киоск':'Магазин')
  const band=rgb(bg),salt=hash(store.id+50136),r=random(salt)
  const classic=store.building?.id===172278506
  const dark=kind===8||kind===2&&!classic||r()<.21
  const wood=kind===8||kind===2
  const trim=classic?0xede8de:dark?0x423e3e:r()>.44?0xdecdc2:0xbfc4c1
  const doorW=Math.min(w*.38,1.34+.44*r())
  const top=classic?2.54:clamp(h-.66,2.38,3.54)
  const doorH=Math.min(2.26,top-.12)
  const left=x-w*.5,right=x+w*.5
  const dx=classic?(store.name==='Чудодей'?-.33:.31):[.23,.54,.78,.42][salt%4]-.5
  const doorX=clamp(entrance??x+w*dx,left+doorW*.5+.114,right-doorW*.5-.114)
  const lDoor=doorX-doorW*.5,rDoor=doorX+doorW*.5
  const view=roomCode(kind,salt,w)
  const panes=[]
  b.box(f,x,y-.4,.07,w,top+.43,.24,classic?0xf0ede5:dark?0x302a27:0x514f47,M.plaster,1)
  b.face(f,x,y+.19,.206,w-.091,top-.23,view,M.display)
  b.face(f,x,y+.18,.223,w,.133,trim,M.metal)
  for(const [a,end] of [[left,lDoor],[rDoor,right]]){
    const len=end-a
    if(len<.08)continue
    const n=Math.max(1,Math.round(len/(classic?2.69:wood?1.91:1.6)))
    const column=classic?.39:.071,wide=len/n
    for(let i=0;i<n;i++){
      const t=a+wide*i
      b.box(f,t+column*.5,y+.096,.228,column,top-.07,.088,trim,classic?M.plaster:M.metal,1)
      if(wide>1)panes.push([t+(wide+column)*.5,wide-column])
    }
    const base=classic?.61:wood?.48:.31
    b.box(f,(a+end)*.5,y-.19,.222,len,base+.19,.13,classic?0x706963:wood?0x695241:trim,wood?M.wood:M.concrete,1)
    b.box(f,(a+end)*.5,y+base,.247,len,.078,.204,trim,M.metal,1)
    b.face(f,(a+end)*.5,y+top-.44,.248,len,.072,trim,M.metal)
    if(!classic&&!wood){
      b.face(f,(a+end)*.5,y+1.23,.218,len,.065,band,M.plastic)
      b.face(f,(a+end)*.5,y+1.335,.218,len,.023,band,M.plastic)
    }
  }
  b.face(f,right-.05,y,.229,.1,top,trim,M.metal)
  b.face(f,doorX,y+.22,.264,doorW,doorH-.08,view,M.display,[(lDoor-left)/w,.02,(rDoor-left)/w,doorH/top])
  for(const u of [lDoor,rDoor])b.box(f,u,y+.15,.259,.114,top-.13,.208,trim,M.metal,1)
  b.box(f,doorX,y+doorH+.11,.264,doorW,.12,.19,trim,M.metal,1)
  b.face(f,doorX,y+.25,.286,doorW,.206,trim,M.metal)
  const split=doorW>1.46,handle=split?doorX-.086:doorX+doorW*.32
  if(split)b.face(f,doorX,y+.32,.284,.09,doorH-.22,trim,M.metal)
  if(near){
    for(const t of split?[handle,doorX+.086]:[handle]){
      b.pole(f,t,y+1.05,.411,.026,.55,0xd3c8b7,M.metal,6)
      for(const v of [1.12,1.54])b.rod(pos(f,t,y+v,.271),pos(f,t,y+v,.413),.024,0x9fa19d,M.metal)
    }
    b.face(f,doorX-doorW*.22,y+1.47,.294,.244,.237,0xffffff,M.sign,g.lettering.decal('door',bg,fg))
    b.face(f,rDoor-.214,y+1.63,.285,.219,.31,0xb7b9b1)
    for(let i=0;i<6;i++)b.face(f,rDoor-.213,y+1.67+.041*i,.291,i===5?.18:.149,.011,0x756d62)
    b.box(f,doorX,y+.253,.704,doorW*.85,.024,.72,0x34302b,M.rubber)
  }
  const aw=classic?.79:clamp(h-top+.031,.46,.88)
  const deep=classic?.329:wood?.54:.64
  const wall=classic?0xe8e6e2:band
  b.box(f,x,y+top,.21,w+.089,aw,.33,wall,classic?M.plaster:M.plastic,1)
  const sw=Math.min(w-.14,Math.max(3,brand.length*.58,w*(classic?.72:.58)))
  const signX=clamp(x+(x-doorX)*.53,left+sw*.5+.05,right-sw*.5-.05)
  b.box(f,signX,y+top+.043,.09+deep*.5,sw,aw-.066,deep,band,M.plastic,1)
  b.face(f,signX,y+top+.069,deep+.094,sw-.088,aw-.125,0xffffff,M.sign,g.lettering.label(brand,bg,fg,store.sub))
  b.box(f,x,y+top+aw,.325,w+.15,.054,classic?.62:.87,0x9f9e96,M.metal)
  if(near){
    if(wood&&!classic&&w>4&&top>2.56)marquee(b,f,x,y+top,w-.08,band,0xead6af)
    else{
      const k=Math.min(Math.max(doorW+.82,2.1),w*.8)
      b.box(f,doorX,y+doorH+.22,.828,k,.071,1.35,trim,M.metal)
      for(const d of [-1,1]){
        const X=doorX+d*k*.45
        b.rod(pos(f,X,y+doorH+.49,.28),pos(f,X,y+doorH+.244,1.47),.019,0x615e56,M.metal,4)
      }
    }
    if(poster&&panes.length>0){
      const [t,len]=panes[salt%panes.length]
      const sw=Math.min(len*.8,poster==='cafe'?.64:1.04)
      b.face(f,t,y+1.41-sw*.47,.258,sw,sw,0xffffff,M.sign,g.lettering.decal(poster,bg,fg))
    }
    if(wood||classic){
      const side=doorX>x?-1:1
      if(w>5.3)planter(b,f,x+side*(w*.5-.56),y,1.02,salt)
    }
  }
  b.contacts?.rect(f,x,.15,w,.41)
  landing(b,f,doorX,y,doorW,(salt%3!==0||kind===7)&&!classic&&w>4.5,near)
}
