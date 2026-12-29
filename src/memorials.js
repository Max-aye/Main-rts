import {frame,local,pos,M,tint} from './mesh.js'
import {random,TAU,along} from './geo.js'
import {roofSurface} from './buildings.js'

// Static public furniture and stylised, non-portrait bronze silhouettes.
// All dimensions are local to the plinth. These sculptural meshes do not
// share the animated pedestrian rigs.
const bronze=0x5f5548,stone=0x756961,basalt=0x514d4d
const baseIron=0x44413b
const here=(data,x,z)=>x>=data.x-96&&x<data.x+96&&z>=data.z-96&&z<data.z+96
function casting(b,f,Y,kind,scale,full){
  const r=random(4038+kind),m=46
  const p=(x,y,d)=>pos(f,x*scale,Y+y*scale,d*scale)
  const rod=(a,d,radius,to=radius,c=bronze)=>b.rod(p(...a),p(...d),radius*scale,c,m,full?8:5,to*scale)
  const mound=(x,y,d,w,h,depth,c=bronze)=>b.ball(...p(x,y,d),scale*w,scale*h,scale*depth,c,m,full?9:6,full?6:4)
  // Vary the widths of the polygonal rings along each garment, retaining
  // a slightly irregular cast surface and the deep folds at the elbows.
  function loft(levels,c=bronze,n=full?12:7){
    const rings=[]
    for(const [x,y,d,w,v,flow=0] of levels){
      const ring=[]
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        const k=.95+r()*.086
        ring.push(p(x+Math.cos(a)*w*k,y+(j%2?.014:0),d+Math.sin(a)*v*k+flow*Math.cos(3*a)))
      }
      rings.push(ring)
    }
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
      const a=rings[i-1],d=rings[i],k=(j+1)%n
      b.quad(a[j],a[k],d[k],d[j],tint(c,.93+r()*.118),m)
    }
  }
  const dress=kind===2,coat=kind===1||kind===3,quiet=kind===0,lean=kind===1?.067:kind===3?-.126:0
  for(const s of [-1,1]){
    const footX=s*(dress?.126:kind===3?.262:.162)
    const footD=(s===1?1:-1)*(quiet?.038:kind===2?.138:.207)
    const kneeD=footD*.41+.094
    mound(footX,.061,footD+.059,.087,.063,.17,baseIron)
    rod([footX,.063,footD],[footX,.201,footD],.076,.071,baseIron)
    loft([[footX,.113,footD,.121,.113],[footX,.189,footD,.11,.088],[s*.165,.387,kneeD,.119,.124],[s*.16,.498,kneeD+.034,.102,.136],[s*.157,.547,kneeD,.125,.11],[s*.115,.79,0,.146,.153],[s*.093,.961,-.024,.137,.134]],tint(bronze,.91),full?9:6)
  }
  if(dress)loft([[0,.32,-.053,.294,.259,.066],[0,.417,-.012,.274,.228,.039],[0,.692,.008,.25,.19,.018],[0,1.14,-.018,.168,.135]],0x625448)
  if(coat)loft([[lean*3,.419,-.263,.396,.214,.115],[lean*2,.578,-.207,.357,.25,.073],[lean,.92,-.107,.249,.268,.05],[0,1.27,-.052,.233,.148]],0x514b44)
  loft([[0,.832,-.033,.237,.17,.028],[.015,.935,-.011,.23,.175,.038],[0,1.052,-.014,.21,.132,.029],
    [lean*.35,1.103,.013,.21,.165,.029],[lean*.6,1.26,.012,.248,.18,.017],[lean,1.417,.007,.277,.158,.012],
    [lean,1.468,-.032,.251,.139],[lean,1.52,-.018,.132,.111],[lean,1.529,.01,.078,.079]])
  const left=[lean-.241,1.402,.007],right=[lean+.241,1.406,.01]
  const arms=[
    [[-.295,1.093,.049],[-.273,.831,.177],[.328,1.139,.013],[.337,.892,.07]],
    [[-.552,1.412,.077],[-.814,1.508,.19],[.397,1.198,.083],[.297,1.424,.221]],
    [[-.302,1.108,.092],[-.19,.998,.254],[.458,1.661,.012],[.153,1.788,.197]],
    [[-.427,1.25,-.009],[-.369,1.055,.231],[.487,1.498,.061],[.691,1.784,.08]],
    [[-.327,1.093,.082],[-.359,.838,.183],[.329,1.111,.036],[.453,.822,.165]]
  ][kind]
  for(const j of [0,1]){
    const sh=j?right:left,E=arms[2*j],W=arms[2*j+1]
    mound(...sh,.117,.11,.134)
    rod(sh,E,.11,.093)
    mound(...E,.099,.085,.098)
    rod(E,W,.092,.073)
    const hand=W.map((v,i)=>v+(v-E[i])*.28)
    rod(W,hand,.055,.046)
    mound(...hand,.062,.047,.051)
    if(full){
      for(const u of [.22,.39,.61]){
        const mid=W.map((v,i)=>v+(E[i]-v)*u)
        rod(mid,mid.map((v,i)=>v+(E[i]-W[i])*.085),.085,.087)
      }
    }
  }
  rod([lean,1.42,.01],[lean,1.609,.052],.092,.075)
  const angle=kind===1?-.056:kind===4?.037:0
  const X=lean+angle,z=.048
  loft([[X,1.54,z,.059,.089],[X,1.607,z+.012,.097,.126],[X,1.706,z,.107,.118],[X,1.779,z-.022,.084,.085],[X,1.816,z-.03,.021,.027]],0x786959)
  mound(X,1.754,z-.047,.116,.088,.127,0x514b43)
  if(!quiet){
    mound(X-.07,1.704,z-.051,.056,.091,.102,0x524c43)
    mound(X+.09,1.71,z-.062,.047,.077,.11,0x524c43)
    if(dress){
      mound(X-.104,1.672,z-.081,.057,.118,.089)
      mound(X,1.761,z-.079,.127,.097,.158)
    }
  }
  if(full){
    rod([X,1.698,z+.104],[X+angle*.7,1.636,z+.155],.022,.026,0x786958)
    for(const d of [-1,1]){
      const q=p(lean+d*.159,1.498,.07),a=p(lean+d*.051,1.213,.199)
      b.tri(q,p(lean+d*.201,1.394,.167),a,0x817264,m)
      b.tri(q,p(lean+d*.045,1.516,.134),a,0x625445,m)
      rod([lean+d*.087,1.701,z+.089],[lean+d*.029,1.688,z+.11],.014,.024)
      if(!quiet)rod([X+d*.085,1.813,z-.071],[X+d*.116,1.742,z+.034],.035,.025,0x4d4641)
    }
    for(let j=0;j<4;j++)mound(.035,1.21-j*.079,.179,.014,.014,.013)
  }
  if(kind===1){
    rod([.291,1.024,.221],[.343,1.82,.217],.036,.032,0x65543d)
    rod([.19,1.801,.222],[.475,1.802,.211],.048,.06,0x39362f)
  }
}
function founders(b,city,data,near){
  const f=frame(1040.6,2326.4,-.746,.666),y=city.height(f.x,f.z)
  b.contacts?.rect(f,0,0,6.12,5.08)
  b.box(f,0,y-.68,0,7.23,.85,6.01,0x554847,M.concrete,4)
  b.box(f,0,y+.144,0,6.67,.31,5.41,basalt,M.concrete,4)
  b.box(f,0,y+.44,0,5.39,3.54,4.27,0x81716a,M.concrete,4)
  b.box(f,0,y+3.965,0,5.48,.21,4.4,0x766561,M.rail,4)
  b.box(f,0,y+4.14,0,4.72,.22,3.85,baseIron,M.rail,4)
  for(const t of [-1.77,-.88,0,.88,1.77])b.face(f,t,y+.48,2.139,.022,3.43,0x4e4442)
  for(const dy of [.92,1.73,2.51,3.22])b.face(f,0,y+dy,2.14,5.36,.017,0x534743)
  for(const [X,Z,angle,k,h] of [[-1.49,-1.16,-.87,1,2.62],[.78,-1.12,1.08,3,2.71],[-.493,.71,-.13,2,2.45],[1.18,.98,.338,4,2.78]]){
    const p=local(f,X,Z,Math.cos(angle),Math.sin(angle))
    casting(b,p,y+4.32,k,h,near)
  }
  for(const t of [-1.3,-.48,.36])b.box(f,t,y+4.36,-.24,.61,.56,.67,0x453e34,M.rail,4)
}
function square(b,city,data,near){
  const f=frame(64.5,12.1,.742,-.67),y=city.height(f.x,f.z)
  b.contacts?.rect(f,0,0,4.62,4.43)
  for(let n=0;n<4;n++){
    const w=6.75-.55*n
    b.box(f,0,y-.36+n*.159,0,w,.534,w-.19,0xa9a091,M.concrete,4)
  }
  b.box(f,0,y+.629,0,4.08,.44,3.98,basalt,M.concrete,4)
  b.box(f,0,y+1.064,0,3.55,3.53,3.41,stone,M.concrete,4)
  b.box(f,0,y+4.58,0,3.67,.215,3.55,0x685e56,M.concrete,4)
  b.box(f,0,y+4.79,0,2.36,.158,2.19,0x504843,M.rail,4)
  for(let i=0;i<5;i++)b.face(f,0,y+1.61+i*.69,1.711,3.55,.019,0x483e39)
  for(const i of [-.57,.57])b.face(f,i,y+1.07,1.714,.015,3.48,0x544842)
  casting(b,f,y+4.927,0,2.61,near)
  const r=random(31972)
  for(const a of data.areas){
    if(![-7140809,-7140807,-7140813,-7140811].includes(a.id))continue
    const base=city.height(a.x,a.z),p=a.rings[0]
    roofSurface(b,a.rings,base+.213,0x7d8c33,47)
    for(let i=0;i<p.length;i+=2){
      const k=(i+2)%p.length
      const x=p[i],z=p[i+1],dx=p[k]-x,dz=p[k+1]-z,len=Math.hypot(dx,dz)
      const q=frame(x,z,dx/len,dz/len)
      b.box(q,len*.5,base-.17,0,len+.071,.328,.171,0xada99d,M.concrete,4)
      b.face(q,len*.5,base+.13,0,len,.085,0x63833c)
      if(!near)continue
      for(let j=.1;j<len;j+=.26){
        const [X,Z]=along(q,j,(r()-.5)*.177)
        b.ball(X,base+.19+r()*.07,Z,.137,.101,.142,tint(0x69752c,.69+r()*.42),0,4,3)
        if(r()>.3)b.ball(X,base+.29+r()*.05,Z,.064,.053,.061,r()>.29?0xd3452d:0xfcc650,0,4,3)
      }
    }
  }
}
export function memorials(b,city,data,lod){
  if(here(data,1040.6,2326.4))founders(b,city,data,lod===0)
  if(here(data,64.5,12.1))square(b,city,data,lod===0)
}
export function summerStage(b,g,city,o,lod){
  const f=frame(o.x,o.z,-.672,-.741),y=city.height(o.x,o.z)
  b.box(f,0,y-.74,0,15.92,1.61,12.88,0xbd8e6e,M.concrete,4)
  b.box(f,0,y+.85,0,15.92,.1,12.96,0x665245,M.wood,4)
  b.contacts?.rect(f,0,0,15.94,12.8)
  for(let i=0;i<6;i++)b.box(f,0,y-.29,7.63-i*.196,6.24,.451+i*.151,.347,0x857663,M.concrete,4)
  const N=26
  const curve=(a,d)=>pos(f,7.86*Math.cos(a),y+1+Math.sin(a)*7.67,d)
  const C=pos(f,0,y+.89,-6.43)
  for(let i=0;i<N;i++){
    const a=i*Math.PI/N,k=(i+1)*Math.PI/N
    const A=curve(a,7.74),B=curve(k,7.74),D=curve(a,-6.41),F=curve(k,-6.41)
    b.quad(A,B,F,D,0x9c6e4a,M.cladding)
    b.tri(C,D,F,0x886141,M.wood)
    b.rod(A,B,.218,0xcf8657,M.plastic,6)
    if(i%2===0)b.rod(A,D,.104,0xdeac82,M.plastic,5)
    if(!lod)for(const d of [4,1,-2,-5])b.rod(curve(a,d),curve(k,d),.132,0x724633,M.wood,5)
  }
  for(const d of [-1,1]){
    b.box(f,d*6.37,y+.89,5,1.25,2.32,1.22,0x252928,M.rubber,1)
    if(!lod)for(let i=0;i<2;i++)b.rod(pos(f,d*6.37,y+1.51+i*.94,5.61),pos(f,d*6.37,y+1.51+i*.94,5.65),.44,0x353639,M.rail,9)
    b.pole(f,d*9,y-.36,5,.235,5.42,0xba6744,M.plaster,8)
    b.box(f,d*9,y+5,5,3.12,.24,1.86,0xc88456,M.wood,4)
  }
}
