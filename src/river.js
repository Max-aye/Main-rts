import {frame,local,pos,M} from './mesh.js'
import {along} from './geo.js'

const white=0xeeeae0,steel=0x8c9393,blue=0x274f76,navy=0x233d51,glass=0x223342,wood=0x955e41
const tire=0x343238,orange=0xe05d28
const quay=frame(1241,2269,.772,-.636)
function rail(b,f,l,r,y,d,near,c=steel){
  for(const h of near?[.35,.67,1.02]:[1.02])b.rod(pos(f,l,y+h,d),pos(f,r,y+h,d),h>1?.046:.022,c,M.metal,4)
  for(let t=l;t<r;t+=near?1.54:3.44)b.pole(f,t,y,d,.038,1.047,c,M.metal,4)
}
function ring(b,f,x,y,d,r){
  for(let i=0;i<16;i++){
    const pt=t=>pos(f,x+Math.cos(t*Math.PI/8)*r,y+Math.sin(t*Math.PI/8)*r,d)
    b.rod(pt(i),pt(i+1),.093,i%4===0?white:orange,M.plastic,5)
  }
}
// A moored, generic river passenger vessel. The waterfront is surveyed,
// the hull and furnishings are original scenery, not a scheduled service.
function ship(b,g,f,near){
  const xs=[-18.42,-16.2,-11,-6,9,13,16.9,19.7,21.64]
  const widths=[2.6,3.54,3.94,4.03,4.03,3.8,2.77,1.44,.08]
  function vertex(i,side,h){
    const lift=i>5?(i-5)*.24:0
    return pos(f,xs[i]+(i>6?(h-2.4)*.391:0),h+lift,side*(widths[i]-(h<0?.397:0)))
  }
  for(const dir of [-1,1]){
    for(let i=1;i<xs.length;i++){
      const heights=[-1.42,.24,1.38,1.611,2.45],colors=[0x963c2b,navy,0xb85229,white]
      for(let j=1;j<heights.length;j++){
        const a=heights[j-1],z=heights[j]
        b.quad(vertex(i-1,dir,a),vertex(i,dir,a),vertex(i,dir,z),vertex(i-1,dir,z),colors[j-1],M.plastic)
      }
      if(dir===1)b.quad(vertex(i-1,-1,2.45),vertex(i,-1,2.45),vertex(i,1,2.45),vertex(i-1,1,2.45),0x6a7269,M.concrete)
      b.rod(vertex(i-1,dir,1.68),vertex(i,dir,1.68),.105,tire,M.rubber,6)
      const n=Math.ceil((xs[i]-xs[i-1])/2.3)
      for(const h of [.46,.88])b.rod(vertex(i-1,dir,h+2.45),vertex(i,dir,h+2.45),.039,white,M.rail,4)
      if(near){
        for(let k=0;k<n;k++){
          const q=k/n
          const at=height=>vertex(i,dir,height).map((v,j)=>v*q+vertex(i-1,dir,height)[j]*(1-q))
          b.rod(at(2.45),at(3.35),.032,white,M.rail,4)
        }
      }
    }
  }
  b.quad(vertex(0,-1,-1.34),vertex(0,1,-1.34),vertex(0,1,2.45),vertex(0,-1,2.45),blue)
  b.box(f,-1.5,2.43,0,26.8,2.47,6.17,white,M.plastic,4)
  b.box(f,-1.44,4.89,0,29.3,.14,7.85,blue,M.plastic)
  b.box(f,-4.23,5.02,0,17.41,2.29,5.31,white,M.plastic,4)
  b.box(f,-4.22,7.28,0,18.3,.16,6.07,0xd1d4ce,M.plastic)
  b.box(f,7.22,5.02,0,5.19,2.72,5.89,white,M.plastic,4)
  b.box(f,7.21,7.72,0,6.24,.233,6.41,blue,M.plastic)
  for(const dir of [-1,1]){
    const side=local(f,0,0,dir,0)
    const pane=(t,y,d,w,h)=>{
      b.face(side,t*dir,y-.089,d,w+.135,h+.162,steel,M.rail)
      b.face(side,t*dir,y,d+.02,w,h,glass,M.glass)
      if(near)b.face(side,t*dir,y+h*.68,d+.042,w,.037,steel,M.metal)
    }
    b.face(side,-1.5*dir,2.81,3.091,26.7,.176,blue,M.plastic)
    for(let n=0;n<15;n++){
      const t=-13.36+n*1.72
      if(n===6||n===12){
        b.face(side,t*dir,2.53,3.096,1.09,2.07,0xb7b9b3,M.metal)
        pane(t,3.54,3.124,.633,.797)
      }else pane(t,3.333,3.098,1.24,1.065)
      if(n%2===0)b.pole(side,t*dir,2.45,3.66,.062,2.48,white,M.plastic,5)
    }
    for(let n=0;n<8;n++)pane(-11.5+2.051*n,5.86,2.664,1.63,1.077)
    for(let n=0;n<3;n++)pane(5.61+1.57*n,6.225,2.958,1.23,1.11)
    rail(b,side,-15,12,5.04,3.73,near,white)
    ring(b,side,-8*dir,5.87,3.86,.39)
    if(near)ring(b,side,7.5*dir,3.817,3.789,.352)
    for(let k=-13;k<=11;k+=4.46){
      b.rod(pos(side,k*dir,2.37,4.09),pos(side,k*dir,1.54,4.185),.031,wood,M.plain,4)
      b.rod(pos(side,k*dir,1.35,4.04),pos(side,k*dir,1.35,4.27),.398,tire,M.rubber,10)
    }
  }
  const front=local(f,9.823,0,0,-1)
  for(let i=-2;i<=2;i++)b.face(front,i*1.107,6.182,.032,.981,1.184,glass,M.glass)
  for(const s of [-1,1]){
    b.box(f,-5.27,7.394,s*1.21,1.12,1.61,.737,0xb7bab3,M.metal)
    b.box(f,-5.27,8.67,s*1.21,1.15,.458,.769,navy,M.plastic)
    b.pole(f,8.19,7.94,s*.66,.043,2.26,metallic,M.metal,5)
    b.ball(...pos(f,7.4,8.38,s*1.368),.42,.46,.42,white,M.plastic,7,5)
  }
  b.pole(f,2,7.39,0,.129,4.64,white,M.rail,7,.065)
  b.box(f,2,10.38,0,3.23,.093,.24,white,M.rail)
  b.box(f,2,11.86,0,1.11,.22,.38,white,M.plastic)
  b.pole(f,-16.873,2.39,0,.054,3.89,steel,M.metal,5)
  for(let i=0;i<3;i++){
    const col=[0xc54443,0x2d5894,0xe7ede7][i],a=4.88+i*.366
    b.quad(pos(f,-18.54,a-.176,.29),pos(f,-16.87,a,0),pos(f,-16.87,a+.37,0),pos(f,-18.54,a+.196,.29),col)
  }
}
const metallic=0xd5d4cb
export function wharf(b,g,city,data,lod){
  const [X,Z]=along(quay,48,13.3)
  if(X<data.x-96||X>=data.x+96||Z<data.z-96||Z>=data.z+96)return
  const f=local(quay,48,13.3)
  ship(b,g,f,lod===0)
  b.box(quay,64,-1.4,1.43,121,2.73,5.081,0x9d9790,M.concrete)
  b.box(quay,64,1.317,1.45,121,.132,5.19,0xcac1b2,M.concrete)
  b.box(quay,64,.55,4,121,.069,.29,tire,M.rail)
  for(let i=8;i<125;i+=8){
    b.pole(quay,i,1.37,3.43,.22,.49,0x343a3b,M.rail,6,.18)
    b.pole(quay,i,1.81,3.43,.27,.11,0x363736,M.rail,7)
    if(lod===0){
      b.rod(pos(quay,i,.74,3.96),pos(quay,i,.74,4.21),.55,tire,M.rubber,11)
      b.rod(pos(quay,i,1.451,-1.09),pos(quay,i,1.451,3.98),.029,basaltColor,0,4)
    }
  }
  for(const [t,h] of [[15,-11],[73,14]]){
    const p0=pos(quay,t,1.81,3.45),p1=pos(f,h,2.46,-3.96),m=p0.map((v,i)=>(v+p1[i])*.5)
    m[1]-=.87
    b.rod(p0,m,.054,wood,M.wood,5);b.rod(m,p1,.054,wood,M.wood,5)
  }
  for(const offset of [26,44,89,112]){
    const low=1.44,high=city.height(...along(quay,offset,-6))+.09
    const a=pos(quay,offset-2,high,-6),d=pos(quay,offset+2,high,-6)
    b.quad(a,d,pos(quay,offset+2,low,.17),pos(quay,offset-2,low,.17),0xb8b6a8,M.concrete)
  }
  for(const s of [-1,1]){
    const x=45.08+1.24*s
    for(const dy of [0,.45,.92])b.rod(pos(quay,x,1.46+dy,3.31),pos(quay,x,2.48+dy,9.67),.038,steel,M.metal,4)
    for(let j=0;j<=5;j++)b.pole(quay,x,1.43+j*.202,3.31+j*1.272,.031,1.032,steel,M.metal,4)
  }
  b.quad(pos(quay,43.84,1.47,3.31),pos(quay,46.32,1.47,3.31),pos(quay,46.32,2.48,9.67),pos(quay,43.84,2.48,9.67),0x96948d,M.rail)
}
const basaltColor=0x756b62
