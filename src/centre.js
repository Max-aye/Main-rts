import {emitter} from './lighting.js'
import {along,random} from './geo.js'
import {M,frame,local,pos} from './mesh.js'

// Frontage and parking bays bordering Lenina square. They occupy the space
// between the mapped carriageway and the separate footpaths in the survey.
export const prospect=frame(-15.7,44.5,-.743,.6692)
export const october=local(prospect,0,-34.6,0,1)
export const bays=[
 {f:prospect,t:35,d:10.91,wide:62,depth:3.34,step:6.14,parallel:true,skip:[3,8]},
 {f:october,t:10.81,d:13.97,wide:22.98,depth:5.74,step:2.86,skip:[4]},
 {f:frame(-11.1,-19.9,.741,-.672),t:-42,d:6.11,wide:68,depth:2.66,step:6.21,parallel:true,skip:[0,1,3,7,9]},
]
export function centreCars(){
  const cars=[],rand=random(322556)
  for(const q of bays){
    const first=q.t-q.wide*.5+q.step*.5
    for(let i=0;i<Math.floor(q.wide/q.step);i++){
      if(q.skip.includes(i))continue
      const t=first+i*q.step+(rand()-.5)*.24
      const [x,z]=along(q.f,t,q.d+(rand()-.5)*.29)
      const yaw=(q.parallel?Math.atan2(q.f.u,q.f.v):Math.atan2(-q.f.v,q.f.u)+(rand()<.13?Math.PI:0))+(rand()-.5)*.112
      cars.push({x,z,yaw})
    }
  }
  return cars
}
export function parkingPaint(c,ink,x,z){
  if(x===0&&z===0){
    c.save();c.translate(prospect.x,prospect.z);c.rotate(Math.atan2(prospect.v,prospect.u))
    // The widened approach on Oktyabrsky includes a parking lane.
    c.fillStyle=ink.road;c.fillRect(-18.93,-33.95,7.88,45.98)
    c.fillStyle=ink.sidewalk;c.fillRect(-11.05,-10.97,6.14,22.59)
    // Buff and salmon-coloured paving on both faces of the corner.
    c.fillStyle='#00fff4'
    c.fillRect(-3.76,-.22,71.15,9.52)
    c.fillRect(-10.87,-19.28,10.95,21.78)
    c.fillRect(-8.27,-34.54,8.29,34.53)
    c.restore()
  }
  for(const o of bays){
    const [X,Z]=along(o.f,o.t,o.d)
    if(Math.abs(x-X)>150||Math.abs(z-Z)>150)continue
    c.save();c.translate(X,Z);c.rotate(Math.atan2(o.f.v,o.f.u))
    const {wide,depth}=o
    c.fillStyle=ink.road;c.fillRect(-wide*.5,-depth*.5,wide,depth+.57)
    c.fillStyle='#ff00ad'
    for(let t=-wide/2;t<=wide/2;t+=o.step){
      c.fillRect(t-.04,-depth*.47,.091,depth*.94)
      if(o.parallel)c.fillRect(t,-depth*.47,o.step*.14,.106)
    }
    c.restore()
  }
}
function string(b,a,c,thickness=.021,slack=.29){
  const n=8
  let p=a
  for(let i=1;i<=n;i++){
    const t=i/n
    const v=a.map((x,j)=>x*(1-t)+c[j]*t)
    v[1]-=slack*4*t*(1-t)
    b.rod(p,v,thickness,0x353639,M.wire,4)
    p=v
  }
}
function crossingLine(b,g,city,a,c,front,offset,h=7.21){
  const wireA=[a[0],city.height(...a)+h,a[1]]
  const wireB=[c[0],city.height(...c)+h,c[1]]
  for(const pt of [a,c]){
    const y=city.height(...pt),[X,Z]=pt
    b.contacts?.circle(X,Z,.141)
    b.column(X,y-.37,Z,.141,h+.69,0x88857e,M.concrete,7,.096)
    b.column(X,y-.16,Z,.146,1.29,0xe1dfd4,M.concrete,7,.141)
    b.column(X,y+h-.23,Z,.137,.107,0x343737,M.rail,7)
  }
  string(b,wireA,wireB,.026,.29)
  const X=(a[0]+c[0])*.5,Z=(a[1]+c[1])*.5,Y=(wireA[1]+wireB[1])*.5-.34
  b.column(X,Y-.07,Z,.239,.147,0x646665,M.metal,10,.065)
  b.column(X,Y-.114,Z,.196,.058,0xfde5bd,M.light,10)
  emitter(b,[X,Y-.147,Z],15.7,.94)
  const dx=c[0]-a[0],dz=c[1]-a[1]
  const len=Math.hypot(dx,dz),u=dx/len,v=dz/len
  const place=(frac,height,size,both=false)=>{
    for(const s of both?[1,-1]:[front]){
      const f=frame(a[0]+frac*dx,a[1]+frac*dz,u*s,v*s)
      b.box(f,0,height,0,size,size,.089,0x666867,M.rail)
      b.face(f,0,height,.048,size,size,0xffffff,M.sign,g.lettering.icon('cross'))
      if(frac>0&&frac<1){
        const top=wireA[1]*(1-frac)+wireB[1]*frac-.29*4*frac*(1-frac)
        for(const j of [-.29,.29])b.pole(f,j,height+size,0,.019,top-height-size+.14,0x56595c,0,4)
      }
    }
  }
  for(const t of offset){
    const top=wireA[1]*(1-t)+wireB[1]*t-.29*4*t*(1-t)
    place(t,top-1.23,.99,true)
  }
  place(0,wireA[1]-h+2.55,.885,true)
  place(1,wireB[1]-h+2.55,.885,true)
}
// Curved traffic-light arms and pedestrian railings at Lenin square.
function gantry(b,g,city,t,d,side){
  const f=local(prospect,t,d,0,side)
  const y=city.height(f.x,f.z),steel=0x5e6365
  const p=(u,v,w=0)=>pos(f,u,y+v,w)
  b.contacts?.circle(f.x,f.z,.135)
  b.pole(f,0,y-.34,0,.128,4.91,steel,M.rail,8,.094)
  b.pole(f,0,y-.15,0,.143,.95,0x3e4649,M.rail,8)
  let prev=p(0,4.56)
  for(let i=1;i<=8;i++){
    const a=1.5*i/8,to=p(1.68*(1-Math.cos(a)),4.56+1.68*Math.sin(a))
    b.rod(prev,to,.088,steel,M.rail,6);prev=to
  }
  b.rod(prev,p(6.88,6.55),.074,steel,M.rail,6)
  b.rod(p(0,5),p(3.43,6.34),.043,steel,M.rail,5)
  for(const [u,v] of [[0,3.8],[5.98,5.69]]){
    b.box(f,u,y+v,.186,.938,.938,.101,0x696b6a,M.rail)
    b.face(f,u,y+v,.24,.928,.928,0xffffff,M.sign,g.lettering.icon('cross'))
    if(u)for(const e of [-.32,.32])b.pole(f,u+e,y+6.05,.08,.019,.46,steel,0,5)
  }
  b.box(f,0,y+1.91,.236,.47,1.52,.38,0x212425,M.plastic)
  for(let i=0;i<3;i++){
    const Y=2.19+i*.485
    b.rod(p(0,Y,.41),p(0,Y,.481),.157,i?0x343936:0x16e892,i?M.plastic:M.light,12)
    b.box(f,0,y+Y+.19,.529,.411,.04,.289,0x232627,M.rail)
  }
  const q=local(f,0,-.214,0,1)
  b.box(q,0,y+2.24,.15,.41,.88,.31,0x222525,M.plastic)
  for(let i=0;i<2;i++)b.rod(pos(q,0,y+2.465+i*.422,.284),pos(q,0,y+2.465+i*.422,.349),.139,i?0xf82714:0x1d352c,i?M.light:M.plastic,12)
}
function guardrail(b,city,f,length){
  const y=city.height(f.x,f.z),paint=0x474947
  const count=Math.ceil(length/1.94)
  for(let j=0;j<=count;j++){
    const t=length*j/count
    b.pole(f,t,y-.12,0,.033,1.06,paint,M.rail,5)
    b.pole(f,t,y+.925,0,.05,.044,0x757570,M.rail,6)
    if(j){
      const a=length*(j-1)/count
      for(const h of [.236,.82])b.rod(pos(f,a,y+h),pos(f,t,y+h),.026,paint,M.rail,4)
      b.rod(pos(f,a,y+.236),pos(f,t,y+.82),.019,paint,M.rail,4)
      b.rod(pos(f,a,y+.82),pos(f,t,y+.236),.019,paint,M.rail,4)
    }
  }
  b.contacts?.rect(f,length*.5,0,length,.103)
}
function lowRail(b,city,a,c){
  const n=Math.max(2,Math.round((c-a)/1.538)),step=(c-a)/n
  const tone=0x535451,f=local(prospect,a,8.996)
  const ht=t=>city.height(...along(f,t))
  for(let i=0;i<=n;i++){
    const t=i*step,y=ht(t)
    b.pole(f,t,y-.068,0,.033,.794,tone,M.metal,5)
    b.pole(f,t,y+.703,0,.047,.049,0x646863,M.metal,6)
    b.pole(f,t,y-.024,0,.063,.149,tone,M.metal,5)
    if(i){
      const x=t-step,h=ht(x)
      for(const lift of [.179,.674])
        b.rod(pos(f,x,h+lift),pos(f,t,y+lift),.019,tone,M.rail,4)
      b.rod(pos(f,x,h+.179),pos(f,t,y+.674),.014,tone,M.rail,4)
      b.rod(pos(f,x,h+.674),pos(f,t,y+.179),.014,tone,M.rail,4)
    }
  }
  b.contacts?.rect(f,(c-a)*.5,0,c-a,.066)
}
function frontageRail(b,city){
  for(const [a,c] of [[6.5,13.12],[16.96,24.7],[27.91,34.24],[36.91,42.57],[46.09,53.42],[56.91,63.26]]){
    lowRail(b,city,a,c)
  }
  for(const t of [21.367,24.083,28.611,32.13,36.35,40.44,49.51,54.32,58.332]){
    const f=local(prospect,t,2.638)
    const y=city.height(f.x,f.z)
    b.pole(f,0,y-.089,0,.061,.828,0x2d2b2c,M.metal,6)
    b.pole(f,0,y+.706,0,.073,.102,0x282728,M.metal,6,.046)
    b.pole(f,0,y+.587,0,.063,.041,0xc0ad8e,M.metal,6)
    b.contacts?.circle(f.x,f.z,.075)
  }
}
export function squareDetails(b,g,city,data){
  if(data.x!==0||data.z!==0)return
  frontageRail(b,city)
  crossingLine(b,g,city,along(prospect,-10.38,10.43),along(prospect,-32.82,10.43),1,[.51],7.28)
  gantry(b,g,city,-.67,11.12,1)
  gantry(b,g,city,-6.26,38.94,-1)
  guardrail(b,city,local(prospect,-15.88,11.34),9.44)
  guardrail(b,city,local(prospect,-.83,11.28),4.56)
  guardrail(b,city,local(prospect,-27.21,39.46),20.31)
  const y=city.height(-15,25)
  const f=prospect
  for(const d of [14.32,25.19,40.93]){
    const a=pos(f,-58,y+7.86,d),c=pos(f,111,y+7.75,d)
    const m=pos(f,1.8,y+7.65,d),n=pos(f,60,y+7.97,d)
    string(b,a,m,.019,.7);string(b,m,n,.021,.78);string(b,n,c,.02,.69)
  }
  for(const t of [-58,1.8,60]){
    const left=pos(f,t,y+8.23,6.51),right=pos(f,t,y+8.23,44.07)
    string(b,left,right,.018,.56)
    for(const a of [left,right]){
      b.contacts?.circle(a[0],a[2],.151)
      b.column(a[0],y-.3,a[2],.151,8.85,0x817e75,M.concrete,7,.084)
      b.column(a[0],y-.4,a[2],.156,1.59,0xe1ddce,M.concrete,7,.151)
    }
  }
  const lamp=local(october,20.9,10.8,0,-1)
  b.pole(lamp,0,y-.21,0,.048,3.54,0x747274,M.metal,6)
  b.box(lamp,0,y+2.45,0,.779,.779,.085,0x6e7477,M.metal)
  b.face(lamp,0,y+2.45,.046,.78,.78,0xffffff,M.sign,g.lettering.icon('parking'))
  for(const q of bays){
    for(let x=-q.wide*.5+q.t;x<q.wide*.5+q.t;x+=.92){
      const y0=city.height(...along(q.f,x,q.d-q.depth*.5))
      b.box(q.f,x,y0-.065,q.d-q.depth*.5,.903,.184,.174,0xb7af9f,M.concrete,4)
    }
  }
}
