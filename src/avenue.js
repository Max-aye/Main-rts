import {M,local,pos,tint} from './mesh.js'

// Four-storey apartment blocks around the plaza have a continuous shop base,
// fluted eaves, little projecting stair bays and alternating enclosed balconies.
const blocks=new Map([
 [76704033,{color:0xe9e6d9,side:2,steps:6,base:0x9a6850}],
 [172278506,{color:0xe3c7b9,side:1,steps:5,base:0x827a72}],
 [154653546,{color:0xe4afa3,side:1,steps:4,base:0x92725e}],
 [77352428,{color:0xe2dbce,side:0,steps:4,base:0x856659}],
 [-8516881,{color:0x96beb5,side:3,steps:6,base:0x7d6359}],
 [76704038,{color:0xe3dbce,side:14,steps:7,base:0xb17868}],
 [172278507,{color:0xe7dcd3,side:11,steps:4,base:0x836555}]
])
export const apartmentStyle=id=>blocks.get(id)
const molding=0xece3d0
export function rooftop(b,f,y,s,near){
  const mid=f.len*.5
  for(const [dy,w,h,c] of [[-.48,.16,.11,0xc0ad9a],[-.37,.26,.23,molding],[-.14,.42,.142,0xf4eadc],[0,.49,.052,0x64605a]]){
    b.box(f,mid,y+dy,w*.48,f.len+w*1.52,h,w,c,M.plaster,1)
  }
  if(!near)return
  const n=Math.floor(f.len/.63)
  for(let i=0;i<n;i++)b.face(f,(i+.5)*f.len/n,y-.455,.242,.22,.11,0x877661)
  for(let i=2;i<f.len;i+=9.7){
    const t=Math.min(f.len-.7,i)
    b.box(f,t,y,-2.16,.65,1.81,.69,molding,M.brick,4)
    b.box(f,t,y+1.79,-2.16,.76,.101,.83,0x837866,M.rail,4)
  }
  b.rod(pos(f,.14,y+.441,-.28),pos(f,f.len-.14,y+.441,-.28),.026,0x4c4945,M.metal,4)
  for(let t=.28;t<f.len;t+=2.6)b.pole(f,t,y,-.28,.022,.49,0x494848,M.metal,4)
}
export function pilasters(b,f,base,height,x,width,near){
  const floor=height*.25,y=base+floor+.13,h=height-floor
  b.face(f,x,y,.021,width-.21,h-.27,0xd7cbbd,M.plaster)
  for(const d of [-1,1]){
    const t=x+(width*.5-.31)*d
    b.box(f,t,y,.134,.31,h+.07,.266,molding,M.plaster,1)
    if(near){
      b.face(f,t,y+.28,.272,.133,h-.29,0xd9cfbd,M.plaster)
      b.box(f,t,y-.015,.17,.45,.254,.33,molding,M.plaster,1)
      b.box(f,t,y+h-.63,.17,.54,.24,.34,0xe3d9ca,M.plaster,1)
    }
  }
  if(near){
    for(let i=0;i<3;i++){
      const Y=y+i*floor+.33
      b.rod(pos(f,x,Y,.019),pos(f,x,Y,.065),.235,0xbfae9c,M.plaster,12)
      b.rod(pos(f,x,Y,.067),pos(f,x,Y,.124),.183,0xe8e0d1,M.plaster,12)
      b.face(f,x,Y-.14,.131,.32,.294,0xe9e3d6,M.plaster)
    }
  }
  const cap=base+height-.17
  b.box(f,x,cap,.18,width+.27,.22,.44,molding,M.plaster,1)
  const a=pos(f,x-width*.5-.19,cap+.22,.235),c=pos(f,x+width*.5+.19,cap+.22,.235),e=pos(f,x,cap+.93,.235)
  b.tri(a,c,e,0xe1d7c7,M.plaster)
  b.rod(a,e,.11,molding,M.plaster,4);b.rod(e,c,.11,molding,M.plaster,4)
}
export function glazedBalcony(b,f,t,y,w,h,near,r){
  const red=r()<.55?0x7f3734:0x883b32,glass=r()>.48,frame=r()>.5?0xeee9dd:0x7e6752
  const D=.935
  b.box(f,t,y-.123,D*.5,w+.08,.211,D+.09,0xb5ab9d,M.concrete,1)
  for(const [q,span,div] of [[local(f,t,D),w,3],[local(f,t-w*.5,D*.5,0,1),D,1],[local(f,t+w*.5,D*.5,0,-1),D,1]]){
    b.face(q,0,y+.061,0,span,.938,red,M.plastic)
    if(near){
      for(let j=1;j<=6;j++)b.face(q,0,y+.07+j*.128,.007,span,.023,tint(red,.71))
      b.face(q,0,y+.978,.009,span,.066,0x433e37)
    }
    if(!glass)continue
    for(let i=0;i<div;i++){
      const X=-span*.5+span*(i+.5)/div
      b.face(q,X,y+1,.002,span/div,h-1.11,0x394550,M.glass)
      b.face(q,X+span/div*.5-.022,y+.991,.013,.055,h-1.1,frame,M.metal)
    }
    b.face(q,0,y+h-.6,.023,span,.062,frame,M.metal)
  }
  if(glass)b.box(f,t,y+h-.157,D*.5,w+.087,.105,D+.05,frame,M.rail,1)
}
export function compressor(b,f,x,y){
  b.box(f,x,y,.254,.779,.536,.432,0xc9c7bc,M.plastic,1)
  b.face(f,x-.125,y+.046,.475,.443,.437,0xb4b3ad,M.blind)
  b.face(f,x+.198,y+.368,.475,.21,.069,0x52667d)
  for(let j=0;j<4;j++)b.face(f,x+.196,y+.072+j*.042,.475,.19,.015,0x8e8f91)
  for(const t of [x-.29,x+.27])b.box(f,t,y-.067,.237,.055,.062,.5,0x6a6b69,M.metal,1)
  b.rod(pos(f,x+.356,y+.077,.156),pos(f,x+.551,y-.138,.021),.028,0xdfd5c3,M.plastic,4)
}
