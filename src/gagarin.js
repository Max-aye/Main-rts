// Portico and angled wings facing Sovetskaya. The joints follow the fence
// line around the mapped apron. Vertical dimensions are visual estimates.
import {frame,local,pos,M,tint} from './mesh.js'
import {along,TAU} from './geo.js'

const az=.1014
export const northGate=frame(4675.63,-3707.74,-Math.cos(az),-Math.sin(az))
const mint=0x75b9bc,deep=0x558d90,sky=0x90c6c6,milk=0xe5e4d7,plinth=0x5e8082,slate=0x555d5d,iron=0x363739
const outer=7.487,portal=4.651

// The round windows are real openings, casting shadows through both towers.
function eye(b,f,t,y,near){
  const half=(outer-portal)*.5,h=1.065,R=.661,n=near?36:20
  const corners=Math.atan(h/half)
  const angles=Array.from({length:n},(_,i)=>TAU*(i+.353)/n)
  angles.push(corners,Math.PI-corners,Math.PI+corners,TAU-corners)
  angles.sort((a,c)=>a-c)
  angles.push(angles[0]+TAU)
  const rim=(i,edge,d)=>{
    const a=angles[i],u=Math.cos(a),v=Math.sin(a)
    const r=edge===2?Math.min(half/Math.abs(u),h/Math.abs(v)):edge?R+.097:R
    return pos(f,t+r*u,y+v*r,d)
  }
  for(let i=0;i<angles.length-1;i++){
    const j=i+1
    for(const s of [-1,1]){
      const a=s>0?i:j,c=s>0?j:i
      const d=s*.364
      b.quad(rim(a,1,d),rim(a,2,d),rim(c,2,d),rim(c,1,d),mint,M.stucco)
      b.quad(rim(a,0,d),rim(a,1,d),rim(c,1,d),rim(c,0,d),milk,M.mineral)
      if(s>0&&near)b.rod(rim(a,1,d+.014),rim(c,1,d+.014),.028,sky,M.mineral,5)
    }
    b.quad(rim(i,0,.364),rim(j,0,.364),rim(j,0,-.364),rim(i,0,-.364),deep,M.stucco)
  }
  for(const s of [-1,1])b.box(f,t+s*(half-.051),y-h,0,.11,h*2,.743,sky,M.stucco)
}
// A recessed arched opening below each oculus.
function wicket(b,f,y,near,blank=false){
  const r=.447,w=2.196
  b.box(f,0,y-.274,0,w,3.396,1.049,mint,M.stucco,4)
  b.box(f,0,y-.241,.021,w+.134,.637,1.195,plinth,M.formed,4)
  b.contacts?.rect(f,0,0,w,1.165)
  const wall=blank?milk:iron
  b.face(f,0,y+.444,.532,r*2,1.295,wall,blank?M.mineral:M.metal)
  const P=(u,a,d)=>pos(f,Math.cos(a)*u,y+1.739+Math.sin(a)*u,d)
  const n=near?16:8
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,c=(i+1)*Math.PI/n
    b.tri(pos(f,0,y+1.739,.532),P(r,a,.532),P(r,c,.532),wall,M.mineral)
    b.quad(P(r,a,.647),P(r+.147,a,.647),P(r+.147,c,.647),P(r,c,.647),milk,M.mineral)
    b.quad(P(r,a,.647),P(r,c,.647),P(r,c,.526),P(r,a,.526),tint(milk,.674),M.mineral)
  }
  for(const s of [-1,1]){
    b.box(f,s*(r+.069),y+.394,.573,.147,1.35,.151,milk,M.mineral,5)
    b.box(f,s*.945,y+.238,.557,.207,2.533,.514,sky,M.stucco,5)
    b.box(f,s*.945,y+.285,.557,.297,.237,.624,mint,M.mineral,5)
    b.box(f,s*.945,y+2.641,.557,.297,.219,.628,mint,M.mineral,5)
    if(near)b.box(f,s*.945,y+.489,.821,.034,2.16,.038,milk,M.mineral,5)
  }
  b.box(f,0,y+.367,.629,r*2+.441,.103,.313,deep,M.formed,5)
  b.box(f,0,y+2.824,.28,w+.243,.291,1.269,mint,M.stucco,4)
  b.box(f,0,y+3.095,.277,w+.384,.089,1.393,deep,M.formed)
  b.tri(pos(f,-1.318,y+3.173,.941),pos(f,1.318,y+3.173,.941),pos(f,0,y+3.56,.941),mint,M.stucco)
  for(const s of [-1,1]){
    b.quad(pos(f,s*1.351,y+3.198,.999),pos(f,0,y+3.578,.999),pos(f,0,y+3.578,-.422),pos(f,s*1.351,y+3.198,-.422),deep,M.metal,null,[f.u*s*.269,.963,f.v*s*.269])
    b.rod(pos(f,s*1.353,y+3.194,1),pos(f,0,y+3.574,1),.065,sky,M.mineral,5)
  }
  if(near){
    b.box(f,0,y+2.389,.589,.109,.232,.13,iron,M.metal)
    b.box(f,0,y+2.406,.657,.083,.167,.043,0xf6e1ab,M.light)
    if(!blank){
      for(let j=-3;j<=3;j++)b.box(f,j*.12,y+.48,.564,.026,1.24+Math.sqrt(r*r-(j*.12)**2),.048,slate,M.rail,1)
      for(const h of [.736,1.69])b.box(f,0,y+h,.556,.896,.031,.06,slate,M.rail,1)
    }
  }
}
function wing(b,a,c,y,n,near,finial){
  const [x,z]=a,[X,Z]=c,len=Math.hypot(X-x,Z-z)
  const f=frame(x,z,(X-x)/len,(Z-z)/len)
  b.box(f,len*.5,y-.474,0,len+.02,4.114,.406,mint,M.stucco,4)
  b.contacts?.rect(f,len*.5,0,len,.478)
  for(const [Y,h,d,colour] of [[-.342,.649,.481,plinth],[3.525,.163,.532,sky],[3.668,.055,.614,deep]]){
    b.box(f,len*.5,y+Y,0,len,h,d,colour,M.mineral)
  }
  const w=len/n
  for(let i=0;i<n;i++){
    const t=w*(i+.5)
    b.face(f,t,y+.781,.211,w-.936,2.026,0x71adb0,M.stucco)
    for(const s of [-1,1]){
      b.box(f,t+s*(w*.5-.462),y+.707,.241,.124,2.237,.088,milk,M.mineral,5)
      b.box(f,t,y+1.828+s*1.079,.242,w-.791,.119,.09,milk,M.mineral,5)
    }
    if(near){
      b.box(f,t,y+3.039,.26,.092,.218,.153,iron,M.metal)
      b.box(f,t,y+3.057,.337,.074,.167,.06,0xe2dabc,M.light)
    }
  }
  for(let i=0;i<=n;i++){
    const t=w*i
    b.box(f,t,y-.253,0,.471,3.971,.666,sky,M.stucco,4)
    b.box(f,t,y+.507,.339,.238,2.414,.027,milk,M.mineral,5)
    b.box(f,t,y+3.276,0,.621,.151,.747,deep,M.formed)
    b.box(f,t,y+3.694,0,.568,.069,.741,plinth,M.formed)
    if(i===finial){
      b.pole(f,t,y+3.733,0,.117,.344,milk,M.mineral,9,.212)
      b.pole(f,t,y+4.055,0,.161,.161,milk,M.mineral,11,.421)
      b.pole(f,t,y+4.204,0,.452,.057,milk,M.mineral,11,.447)
    }
  }
}
function sign(b,g,f,y,near){
  const stroke=(x,h,X,H)=>{
    const l=Math.hypot(X-x,H-h),u=(H-h)*.102/l,v=(x-X)*.102/l
    const a=pos(f,x+u,y+h+v,.205),c=pos(f,X+u,y+H+v,.205)
    const p=pos(f,X-u,y+H-v,.205),q=pos(f,x-u,y+h-v,.205)
    const s=[a,c,p,q]
    const rear=s.map(([x,Y,z])=>[x+f.v*.177,Y,z-f.u*.177])
    b.quad(a,c,p,q,milk,M.metal)
    b.quad(...[...rear].reverse(),plinth,M.metal)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.quad(s[i],rear[i],rear[j],s[j],slate,M.metal)
    }
  }
  for(const [x,h,X,H] of [
    [-2.471,0,-2.471,1.187],[-2.477,1.087,-1.621,1.087],[-1.631,0,-1.631,1.187],
    [-1.251,.032,-.86,1.16],[-.758,1.16,-.349,.032],[-1.061,.355,-.469,.355],[-.943,1.086,-.674,1.086],
    [.071,0,.071,1.187],[.081,1.086,.834,1.086],[.081,.579,.849,.579],[.847,.538,.847,1.121],
    [1.32,0,1.32,1.187],[1.339,.566,1.781,.566],[1.636,.566,2.185,1.127],[1.696,.584,2.249,.063]
  ])stroke(x+.111,h,X+.111,H)
  b.box(f,0,y-.078,.114,5.223,.071,.11,slate,M.metal)
  for(const t of [-2.346,-1.517,.181,1.433,2.389]){
    b.box(f,t,y-.543,.115,.049,.566,.054,iron,M.metal)
    if(near)b.rod(pos(f,t,y-.503,-.378),pos(f,t,y+.766,.052),.024,iron,M.rail,4)
  }
  if(g){
    const text='им. Ю. А. ГАГАРИНА'
    const uv=g.lettering.get('gagarin/park',(c,W,H)=>{
      c.font='800 44px "Manrope Variable", Arial, sans-serif'
      const w=c.measureText(text).width
      c.scale((W-7)/w,1)
      c.fillStyle='#534b52'
      c.fillText(text,w*.5+3,H*.516)
    })
    b.face(f,0,y-.573,.206,5.285,.568,0xffffff,M.lattice,uv)
  }
}
export function parkPortico(b,g,city,near){
  const f=northGate,y=city.height(f.x,f.z)
  const east=[4687.6,-3705.8],west=[4661.5,-3710.3]
  wing(b,[4706,-3719.4],east,y-.073,3,near,2)
  wing(b,east,along(f,-outer),y,1,near,-1)
  wing(b,along(f,outer),west,y,1,near,-1)
  wing(b,west,[4649.7,-3722],y+.041,2,near,1)
  wicket(b,frame(4705.18,-3718.809,-.804176,.59439),y-.07,near,true)
  wicket(b,frame(4650.495,-3721.212,-.71,-.7042),y+.041,near,true)
  for(const s of [-1,1]){
    const t=s*(portal+outer)*.5
    b.box(f,t,y-.352,0,outer-portal,3.519,.807,mint,M.stucco,4)
    b.contacts?.rect(f,t,0,outer-portal,.899)
    eye(b,f,t,y+4.224,near)
    wicket(b,local(f,t,.371),y,near)
    for(const x of [s*2.081,s*4.371]){
      b.box(f,x,y-.228,0,.493,5.556,.631,mint,M.stucco,4)
      b.box(f,x,y-.098,0,.612,.468,.772,plinth,M.formed,4)
      b.box(f,x,y+.346,0,.589,.112,.708,sky,M.mineral)
      b.box(f,x,y+5.057,0,.654,.252,.809,sky,M.mineral)
      b.contacts?.rect(f,x,0,.565,.757)
      if(near){
        b.box(f,x,y+.506,.331,.325,4.528,.054,0x68a7a4,M.stucco,5)
        for(const a of [-1,1])b.box(f,x+a*.176,y+.48,.359,.032,4.58,.054,sky,M.mineral,5)
      }
    }
  }
  b.box(f,0,y+5.279,0,outer*2,1.065,.798,mint,M.stucco)
  b.box(f,0,y+5.265,0,outer*2+.047,.086,.876,milk,M.mineral)
  b.box(f,0,y+6.224,0,outer*2+.219,.144,.991,sky,M.mineral)
  b.box(f,0,y+6.371,0,outer*2+.409,.054,1.174,slate,M.metal)
  if(near)for(let i=-3;i<=3;i++){
    const t=i*2.123
    b.box(f,t,y+5.75,.456,.082,.231,.164,iron,M.metal)
    b.box(f,t,y+5.779,.544,.059,.137,.037,0xeae3d8,M.light)
    let a=pos(f,t-1.063,y+5.898,.451)
    for(let j=1;j<=14;j++){
      const u=j/14
      const C=pos(f,t+2.126*u-1.063,y+5.898-.321*Math.sin(u*Math.PI),.451)
      b.rod(a,C,.046,sky,M.mineral,5)
      a=C
    }
  }
  sign(b,g,f,y+6.936,near)
}
export function gateApron(c,inks,x,z){
  const f=northGate
  if(Math.abs(x-f.x)>112||Math.abs(z-f.z)>106)return
  c.save()
  c.translate(f.x,f.z);c.rotate(Math.atan2(f.v,f.u))
  c.fillStyle=inks.pavers;c.fillRect(-6.34,-5.149,12.681,6.127)
  c.fillStyle=inks.sidewalk;c.fillRect(-7.641,.927,15.292,2.618)
  c.restore()
}
