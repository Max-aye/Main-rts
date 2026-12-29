import {along} from './geo.js'
import {local,M,pos} from './mesh.js'

const white=0xefe9dc,chrome=0x9ca5a5,blue=0x245878,steel=0x313d44
// Local t follows the court's long edge. Keeping posts and tape in a single
// basis prevents the end lines from drifting when the pitch is rotated.
export function volley(b,f,h,near){
  const net=local(f,0,0,0,1)
  const ribbon=0x326597
  for(const s of [-1,1]){
    b.flat(f,s*8,h+.032,0,.057,8.06,ribbon,M.plastic)
    b.flat(f,0,h+.033,s*4,16,.059,ribbon,M.plastic)
    const t=s*5.01
    const [x,z]=along(net,t)
    b.contacts?.circle(x,z,.145)
    b.pole(net,t,h-.155,0,.061,2.822,chrome,M.metal,7)
    b.pole(net,t,h-.089,0,.122,2.127,blue,M.plastic,8)
    b.pole(net,t,h+2.031,0,.121,.043,white,M.plastic,8)
    if(near){
      b.pole(net,t,h+2.647,0,.084,.085,blue,M.rail,8,.031)
      b.box(net,t,h+1.238,.119,.078,.147,.05,steel,M.rail)
      b.pole(net,4*s,h+1.462,0,.012,1.828,white,M.plastic,5)
      for(let j=0;j<4;j++)b.pole(net,4*s,h+2.548+.207*j,0,.013,.112,0xad2921,M.plastic,5)
      for(const y of [1.435,2.435])b.rod(pos(net,t,h+y+.02),pos(net,s*4.538,h+y),.009,steel,M.rail,3)
    }
  }
  const height=t=>h+2.388+.056*(t/4.55)**2
  for(let i=0;i<8;i++){
    const a=9.1*(i/8-.5),c=9.1*((i+1)/8-.5)
    for(const k of [0,1]){
      const w=k?.043:.071
      b.quad(pos(net,a,height(a)-k-w),pos(net,c,height(c)-k-w),pos(net,c,height(c)-k),pos(net,a,height(a)-k),white,M.plastic)
    }
    if(near)for(let k=1;k<10;k++)b.rod(pos(net,a,height(a)-k*.1),pos(net,c,height(c)-k*.1),.0062,0x293939,M.rail,3)
  }
  if(near)for(let i=-45;i<=45;i++){
    const t=i*.101,y=height(t)
    b.pole(net,t,y-1,0,.0063,1,0x1e2b2c,M.rail,3)
  }
}
function parallel(b,f,h,near){
  for(const s of [-1,1]){
    const t=s*.321
    for(const d of [-.876,.876]){
      b.pole(f,t,h-.146,d,.049,1.188,steel,M.metal,6)
      if(near){
        b.pole(f,t,h+.927,d,.059,.098,0xe39c37,M.metal,7)
        b.pole(f,t,h-.018,d,.117,.062,steel,M.metal,7)
      }
    }
    b.rod(pos(f,t,h+1.041,-1.167),pos(f,t,h+1.041,1.167),.033,chrome,M.metal,7)
  }
  b.contacts?.rect(f,0,0,.731,2.24)
}
function pullups(b,f,h,near){
  for(let i=0;i<=3;i++){
    const t=(i-1.5)*1.295,y=h+2.673-Math.max(0,i-1)*.233
    b.pole(f,t,h-.145,0,.072,y-h+.194,steel,M.metal,7)
    b.pole(f,t,y,0,.079,.077,0xe3982f,M.metal,7,.046)
    if(near)b.pole(f,t,h-.019,0,.139,.067,chrome,M.metal,7)
    if(!i)continue
    for(let k=0;k<(i===1?8:1);k++){
      const u=y-.163-.285*k
      b.rod(pos(f,t,u),pos(f,t-1.293,u),.028,chrome,M.metal,5)
      if(near)for(const d of [t,t-1.293])b.pole(f,d,u-.041,0,.087,.085,0xd18c2d,M.rail,6)
    }
  }
  b.contacts?.rect(f,0,0,4,.114)
}
function wheel(b,f,h,near){
  b.contacts?.rect(f,0,0,1.47,.489)
  b.pole(f,0,h-.134,0,.089,1.656,steel,M.metal,7)
  b.pole(f,0,h-.024,0,.178,.133,0x616969,M.metal,8,.129)
  for(const s of [-1,1]){
    const t=.411*s,y=h+1.204
    b.rod(pos(f,0,h+1.41),pos(f,t,y),.059,steel,M.metal,5)
    b.pole(local(f,t,0,0,1),.105,y-.052,0,.071,.104,0xf1ad37,M.metal,7)
    b.rod(pos(f,t,y),pos(f,t,y,.267),.056,steel,M.metal,6)
    const pt=k=>pos(f,t+.318*Math.cos(k*Math.PI/7),y+.318*Math.sin(k*Math.PI/7),.238)
    for(let j=0;j<14;j++){
      b.rod(pt(j),pt(j+1),.026,0xf0af42,M.rail,4)
      if(j%4===0)b.rod(pt(j),pos(f,t,y,.238),.018,steel,M.rail,4)
    }
    if(near){
      const p=pt(s===1?1:6)
      b.rod(p,[p[0]-f.v*.119,p[1],p[2]+f.u*.119],.027,0x213035,M.rail,5)
    }
  }
}
export function equipment(b,f,h,kind,near){
  ;[pullups,parallel,wheel][kind](b,f,h,near)
}
