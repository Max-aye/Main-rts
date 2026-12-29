import {Batch,frame,M} from './mesh.js'

const paint=43,bright=0xf5f2e9,black=0x171b1f,rubber=0x242528,chrome=0xc8cacb,glass=0x273440
const F=frame(0,0)
function lamp(b,x,y,z,width,height,back,sgn){
  const c=back?0xdd2719:0xe9e9d8
  const p=frame(0,z,back?1:-1,0),d=back?x:-x
  b.face(p,d,y,.011,width+.031,height+.025,black)
  b.face(p,d,y+.018,.016,width,height-.011,c,back?M.plastic:M.light)
  b.face(p,d+sgn*(back?1:-1)*width*.36,y+.029,.019,width*.19,height*.53,0xe29235,M.plastic)
  b.face(p,d,y+.02,.02,width*.6,height*.24,back?0xec8471:0x9ba5a6,M.metal)
}
function plate(b,z,h,sgn){
  const f=frame(0,z,sgn,0)
  b.face(f,0,h,.024,.554,.14,0x151514)
  b.face(f,0,h+.012,.028,.52,.112,0xedeee8,44)
}
function wheel(b,x,z,r,side){
  const a=[x-side*.143,r,z],c=[x+side*.095,r,z]
  b.rod(a,c,r,rubber,M.rubber,14)
  const f=frame(c[0]+side*.006,z,0,-side)
  b.face(f,0,0,0,r*2,r*2,chrome,45)
}
function paintBody(b,profiles){
  // Rounded shoulders, sill, waist and bonnet form a continuous cross section.
  const rings=profiles.map(([z,w,h])=>[
    [-w*.77,.164,z],[-w*.94,.23,z],[-w,.405,z],[-w*.996,h-.17,z],[-w*.945,h-.054,z],[-w*.84,h,z],
    [0,h+.036,z],[w*.84,h,z],[w*.945,h-.054,z],[w*.996,h-.17,z],[w,.405,z],[w*.94,.23,z],[w*.77,.164,z]
  ])
  for(let i=1;i<rings.length;i++)for(let j=0;j<rings[i].length;j++){
    const a=rings[i-1],d=rings[i],k=(j+1)%a.length
    const base=j===a.length-1||j===0||k===a.length-1?0x34363a:0xffffff
    b.quad(a[j],d[j],d[k],a[k],base,base===0xffffff?paint:M.plastic)
  }
  for(const a of [rings[0],rings.at(-1)])for(let j=1;j<a.length-1;j++)b.tri(a[0],a[j],a[j+1],0xffffff,paint)
}
export function vehicleModel(type){
  if(type===4)return busModel()
  const b=new Batch()
  const suv=type===1,hatch=type===2,van=type===3
  const w=suv?.964:van?.985:hatch?.851:.9
  const h=van?1.13:suv?1.023:.939
  const roof=van?2.16:suv?1.742:hatch?1.52:1.482
  const l=van?2.52:suv?2.38:hatch?2.035:2.33
  const front=van?-1.98:-1.22,rear=van||suv||hatch?l-.155:1.694
  const A=van?-1.38:-.504,B=van?rear-.07:suv?rear-.282:hatch?rear-.336:.883
  const heightFront=van?1.014:suv?.866:.779
  const radius=van?.352:suv?.378:hatch?.304:.322
  const rw=w*(van?.9:.803)
  paintBody(b,[[-l,w*.814,heightFront],[-l+.132,w*.937,heightFront+.035],[-l+.475,w*.996,h-.119],[front,w,h-.04],[0,w,h],[l-.43,w,h+.025],[l-.09,w*.959,h+.018],[l,w*.881,h-.052]])
  const frontBottom=[[-w*.888,h-.046,front-.067],[w*.888,h-.046,front-.067]]
  const rearBottom=[[-w*.91,h+.02,rear],[w*.91,h+.02,rear]]
  const fa=[-rw,roof-.044,A],fb=[rw,roof-.044,A],ra=[-rw,roof-.049,B],rb=[rw,roof-.049,B]
  b.quad(frontBottom[0],frontBottom[1],fb,fa,glass,M.autoGlass)
  b.quad(ra,rb,rearBottom[1],rearBottom[0],0x17232e,M.autoGlass)
  const top1=[-rw*.867,roof,A+.085],top2=[rw*.867,roof,A+.085]
  const top3=[-rw*.867,roof,B-.072],top4=[rw*.867,roof,B-.072]
  b.quad(fa,fb,top2,top1,bright,paint)
  b.quad(top1,top2,top4,top3,0xffffff,paint)
  b.quad(top3,top4,rb,ra,bright,paint)
  for(const side of [-1,1]){
    const f=frame(0,0,0,-side)
    const p0=frontBottom[side<0?0:1],p1=rearBottom[side<0?0:1]
    const p2=side<0?ra:rb,p3=side<0?fa:fb
    b.quad(p0,p1,p2,p3,black,M.plastic)
    b.quad(p3,p2,side<0?top3:top4,side<0?top1:top2,bright,paint)
    b.rod(p0,p3,.048,bright,paint,5)
    b.rod(p1,p2,van||suv?.094:.071,bright,paint,5)
    b.rod(p3,p2,.041,bright,paint,5)
    const bottomX=side*w*.91,topX=side*rw*1.013
    const middle=van?-.63:.26
    const pane=(a,e,t,u,col=glass)=>{
      const x=[bottomX,h+.019,a],y=[bottomX,h+.045,e],z=[topX,roof-.09,t],q=[topX,roof-.093,u]
      b.quad(x,y,z,q,col,M.autoGlass)
      b.rod(x,y,.014,chrome,M.metal,4)
    }
    pane(front+.05,middle-.059,middle-.064,A+.019)
    if(van){
      b.quad([bottomX,h,middle],[bottomX,h,rear],[topX,roof-.05,B],[topX,roof-.05,middle],0xf1f1f1,paint)
      b.face(f,.625*side,.36,w+.015,2.38,.6,bright,paint)
    }else if(hatch||suv){
      pane(middle+.055,1.215,1.17,middle+.05,0x151e23)
      pane(1.335,rear-.056,B-.057,1.3,0x121b23)
    }else pane(middle+.055,rear-.087,B-.044,middle+.06,0x1e292f)
    b.rod([bottomX,h,middle],[topX,roof-.08,middle],.055,black,M.plastic,4)
    b.rod([side*w*.998,.242,middle],[side*w*1.003,h-.068,middle],.008,0x3e4447,M.plastic,3)
    b.rod([side*w*.961,.262,-l+.49],[side*w*.961,.262,l-.49],.041,black,M.plastic,4)
    for(const z of van?[middle-.19]:[middle-.19,1.05])b.box(f,-side*z,h-.161,w*.999,.199,.037,.039,chrome,M.metal)
    for(const z of [-l*.626,l*.606]){
      wheel(b,side*w*.934,z,radius,side)
      for(let j=0;j<8;j++){
        const point=t=>[side*w*.991,radius+Math.sin(t)*radius*1.1,z+Math.cos(t)*radius*1.1]
        b.rod(point(j*Math.PI/8),point((j+1)*Math.PI/8),.032,suv?0x33363a:bright,suv?M.plastic:paint,3)
      }
    }
    b.rod([side*w*.882,h+.093,front+.302],[side*w*1.101,h+.163,front+.385],.033,black,M.plastic,5)
    b.box(F,side*w*1.087,h+.10,front+.354,.253,.138,.165,bright,paint)
    b.face(F,side*w*1.087,h+.109,front+.443,.198,.107,chrome,M.autoGlass)
    lamp(b,side*w*.607,heightFront-.187,-l,.392,.148,false,side)
    lamp(b,side*w*.631,h-.245,l,.386,.168,true,side)
    if(suv)b.rod([side*.621,roof+.047,-.169],[side*.621,roof+.047,B-.132],.032,chrome,M.metal,5)
  }
  b.box(F,0,.26,-l+.063,w*1.65,.116,.163,black,M.plastic)
  b.box(F,0,heightFront-.28,-l+.032,w*.796,.242,.085,black,M.plastic)
  for(let i=0;i<4;i++)b.box(F,0,heightFront-.263+i*.069,-l-.016,w*.775,.016,.026,chrome,M.metal,7)
  b.box(F,0,.218,l-.021,w*1.539,.158,.146,black,M.plastic)
  b.box(F,0,h-.204,l+.012,w*.99,.044,.024,chrome,M.metal,5)
  plate(b,-l-.025,.391,-1);plate(b,l,.505,1)
  return b.geometry()
}
function busModel(){
  const b=new Batch(),w=1.213,l=4.98
  b.box(F,0,.39,0,w*2,2.57,l*2,0xffffff,paint)
  b.box(F,0,1.312,0,w*2+.023,1.51,l*2+.035,black,M.plastic)
  b.box(F,0,2.88,0,2.462,.22,l*2.013,0xebeade,M.plastic)
  b.box(F,0,3.072,1.24,1.6,.236,2.51,0xb3b4ac,M.metal)
  for(const s of [-1,1]){
    const f=frame(0,0,0,-s)
    b.face(f,0,.8,w+.019,2*l,.346,0xf5f3e7,M.plastic)
    for(let i=0;i<7;i++){
      const d=-4.211+i*1.41
      const door=s===1&&(i===0||i===4)
      b.face(f,-s*d,door?.41:1.405,w+.028,1.33,door?2.28:1.294,glass,M.autoGlass)
      if(door)b.face(f,-s*d,.43,w+.03,.053,2.25,black)
      else b.face(f,-s*d,2.31,w+.035,1.33,.047,black)
    }
    b.face(frame(0,0,s,0),0,1.201,l+.026,2.25,1.36,glass,M.autoGlass)
    for(const z of [-2.594,2.82])wheel(b,w*.963*s,z,.507,s)
    lamp(b,.919*s,.762,-l,.36,.19,false,s);lamp(b,.982*s,.762,l,.285,.36,true,s)
  }
  plate(b,l,.67,1);plate(b,-l,.661,-1)
  return b.geometry()
}
