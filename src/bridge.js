import {Batch,M,pos} from './mesh.js'
import {dist2} from './geo.js'

const metal=0x9ca5aa,beam=0xb6b8b2,deep=0x555f68,safety=0x6593a3,cement=0x9d9383
const P=(at,t,h,d)=>pos(at.f,t,at.datum(t)+h,d)
const cable=(b,A,B,r,c)=>b.rod(A,B,r,c,M.plain,4)
function strip(b,a,l,r,d0,d1,height,color,kind,road=false){
  const s=road?a.roadAxis(l):0,e=road?a.roadAxis(r):0
  b.quad(P(a,l,height,s+d1),P(a,r,height,e+d1),P(a,r,height,e+d0),P(a,l,height,s+d0),color,kind)
}
function face(b,a,l,r,d,lo,hi,color,kind,road=false){
  const s=d+(road?a.roadAxis(l):0),e=d+(road?a.roadAxis(r):0)
  b.quad(P(a,l,lo,s),P(a,r,lo,e),P(a,r,hi,e),P(a,l,hi,s),color,kind)
}
function pier(b,a,t){
  const f=a.f,h=a.datum(t)-2.34
  b.box(f,t,-2,-1.7,6.18,h+1.6,14.2,cement,M.concrete,4)
  for(const d of [-8.67,5.21])b.pole(f,t,-2,d,3.04,h+1.6,cement,M.concrete,8,2.95)
  b.box(f,t,0,-1.7,6.75,2.84,15.2,0x776b5a,M.concrete,4)
  b.box(f,t,h-.81,-2.61,6.44,1.05,18.86,0xb7afa4,M.concrete,4)
  for(const s of [-1,1]){
    b.box(f,t,h+.17,s*4.25,4.78,.44,2.18,deep,M.rail,4)
    for(const n of [-1,1])b.box(f,t+s*1.65,h+.57,n*4.25,1.18,.85,1.41,metal,M.rail,4)
  }
}
function tower(b,a,t){
  const f=a.f,h=a.datum(t)+22
  const base=t===38?t+14.6:t===1318?t-14.6:t
  for(const dir of [-1,1]){
    cable(b,P(a,t,0,4.18*dir),P(a,base,21.85,4.18*dir),.386,metal)
    cable(b,P(a,base,21.85,4.18*dir),P(a,t,21.85,2.7*dir),.384,metal)
    cable(b,P(a,t,0,4.18*dir),P(a,t,21.85,4.18*dir),.286,metal)
  }
  cable(b,P(a,t,21.85,-4.18),P(a,t,21.85,4.18),.381,metal)
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      const A=pos(f,t+s*1.95,h,d*2.85),B=pos(f,t+s*.64,h+8.84,d*.64)
      cable(b,A,B,.13,deep)
      cable(b,A,pos(f,t-s*.64,h+8.84,d*.64),.062,deep)
      cable(b,A,pos(f,t+s*.64,h+8.84,-d*.64),.062,deep)
    }
  }
  for(const y of [5.45,8.7]){
    b.box(f,t,h+y,0,1.94,.27,13.7,deep,M.rail)
    for(const d of [-6.31,6.31]){
      cable(b,pos(f,t,h+y-1.42,0),pos(f,t,h+y,d),.129,deep)
      b.pole(f,t,h+y-1,d,.134,1.17,0x463d38,M.rail,6)
    }
  }
}
function truss(b,a,l,r){
  const roof=21.85,n=24,L=l+1.24,step=(r-l-2.48)/n
  for(let i=0;i<n;i++){
    const t=L+i*step,e=t+step
    const h0=i===0?0:roof,h1=i===n-1?0:roof
    for(const side of [-1,1]){
      const d=4.18*side
      const A=P(a,t,0,d),B=P(a,e,0,d),C=P(a,e,h1,d),D=P(a,t,h0,d)
      cable(b,D,C,.55,beam)
      cable(b,A,B,.49,metal)
      if(i){
        cable(b,A,D,.348,metal)
        if(side===1)cable(b,D,P(a,t,roof,-d),.292,metal)
        cable(b,P(a,t,roof-4.1,d),P(a,t,roof,d*.23),.19,metal)
      }
      if(i>0&&i<n-1){
        if(i%2===1)cable(b,A,C,.379,beam)
        else cable(b,B,D,.379,beam)
        cable(b,P(a,t+step*.5,roof*.5,d),P(a,i%2?t:e,roof,d),.166,metal)
        cable(b,P(a,t,roof,d),P(a,e,roof,-d),.224,metal)
      }
    }
    const road=a.roadAxis(t)
    cable(b,P(a,t,-1.34,4.22),P(a,t,-1.31,road-5.21),.55,deep)
    cable(b,P(a,t,-3.18,-4.18),P(a,t,-1.32,road-4.92),.249,metal)
    cable(b,P(a,t,-3.18,-4.18),P(a,t,-.16,-4.18),.289,metal)
    cable(b,P(a,t,-3.18,-4.18),P(a,e,-.87,-4.18),.194,metal)
  }
}
function floor(b,a,l,r){
  // Separate railway and cantilevered roadway with narrow edge walks.
  strip(b,a,l,r,-5.51,5.51,0,0x686863,M.asphalt,true)
  strip(b,a,l,r,-5.54,5.54,-1.31,deep,M.plain,true)
  strip(b,a,l,r,-4.62,4.62,0,0x6e6257,M.concrete)
  strip(b,a,l,r,-4.62,4.62,-1.36,deep,M.plain)
  for(const s of [-1,1]){
    face(b,a,l,r,5.51*s,-1.37,.11,0xacb8b9,M.rail,true)
    face(b,a,l,r,4.62*s,-1.37,.045,0x88949b,M.rail)
    strip(b,a,l,r,s*3.97,s*5.52,.118,0xadada7,M.concrete,true)
    strip(b,a,l,r,s*3.55,s*3.69,.019,0xede2c9,M.plain,true)
    for(const dy of [.56,1.24]){
      cable(b,P(a,l,dy,a.roadAxis(l)+s*5.21),P(a,r,dy,a.roadAxis(r)+s*5.21),.074,safety)
      cable(b,P(a,l,dy,s*3.63),P(a,r,dy,s*3.63),.047,deep)
    }
    for(const h of [.145,.247])cable(b,P(a,l,h,.762*s),P(a,r,h,.762*s),.079,h>.2?metal:0x493a2e)
  }
  for(let i=l;i<r-.15;i+=7.8){
    strip(b,a,i,Math.min(i+3.06,r),-.071,.071,.021,0xe9e6d9,M.plain,true)
    for(const s of [-1,1])b.pole(a.f,i,a.datum(i),a.roadAxis(i)+s*5.21,.076,1.31,safety,M.metal,4)
  }
}
function details(b,a,l,r){
  for(let t=l;t<r;t+=.771){
    strip(b,a,t,Math.min(t+.267,r),-1.38,1.38,.086,0x554435,M.wood)
  }
  for(const side of [-1,1]){
    const x=side*5.21,d=side*4.14
    for(let i=l;i<r;i+=2.6){
      const road=a.roadAxis(i)
      b.pole(a.f,i,a.datum(i),road+d,.062,.77,deep,M.metal,4)
      b.pole(a.f,i,a.datum(i),side*3.63,.042,1.29,deep,M.metal,4)
      for(let j=0;j<4;j++){
        const t=i+j*.65
        if(t>r)break
        cable(b,P(a,t,.177,a.roadAxis(t)+x),P(a,t,1.25,a.roadAxis(t)+x),.024,safety)
      }
      face(b,a,i,Math.min(r,i+2.6),d,.42,.71,Math.floor((i-l)/2.6)%2?0xa9aeb1:0xd9d8c6,M.plain,true)
    }
    for(let t=l;t<r;t+=13.1){
      b.box(a.f,t,a.datum(t),a.roadAxis(t)+side*4.069,.197,.771,.15,side>0?0xe0dad7:0xf9eedf,M.plastic,1)
      b.face(a.f,t,a.datum(t)+.52,a.roadAxis(t)+side*4.069+.09,.166,.14,0xc35736,M.light)
    }
  }
}
function approach(b,a,start,end){
  const bank=0x687244
  for(let l=start;l<end;l+=12){
    const r=Math.min(l+12,end)
    floor(b,a,l,r)
    for(let d of [5.01,-18.54]){
      const sign=d>0?1:-1
      const k=sign*.71
      b.quad(P(a,l,-.3,d),P(a,r,-.3,d),pos(a.f,r,0,d+k*a.datum(r)),pos(a.f,l,0,d+k*a.datum(l)),bank,M.concrete)
    }
    strip(b,a,l,r,-8.71,0,-.56,0x867356,M.concrete)
  }
}
export class AmurBridge{
  constructor(city,g){this.a=city.bridge;this.g=g;this.groups=[]}
  load(){
    const a=this.a
    const add=(b,mid,close=0)=>{
      const m=b.mesh(this.g.solid)
      m.layers.enable(1);m.layers.enable(2)
      m.userData.iron=true
      m.userData.close=close
      this.g.scene.add(m)
      this.groups.push({mid,m,close})
    }
    const frame=new Batch()
    for(const t of [4,38,198,358,518,678,838,998,1158,1318,1352,1386,1420])pier(frame,a,t)
    for(let i=0;i<4;i++)truss(frame,a,38+i*320,358+i*320)
    const pylons=[38,358,678,998,1318]
    for(const t of pylons)tower(frame,a,t)
    for(const d of [-6.31,6.31])for(let i=1;i<pylons.length;i++){
      const l=pylons[i-1]
      for(let j=0;j<24;j++){
        const pt=q=>P(a,l+320*q,29.88-21.8*q*(1-q),d)
        cable(frame,pt(j/24),pt((j+1)/24),.029,deep)
      }
    }
    approach(frame,a,-302,0)
    approach(frame,a,1445,1510)
    add(frame,720)
    for(let t=0;t<1445;t+=160){
      const u=Math.min(1445,t+160),bat=new Batch(),detail=new Batch()
      floor(bat,a,t,u)
      details(detail,a,t,u)
      add(bat,(t+u)*.5)
      add(detail,(t+u)*.5,224)
    }
  }
  clear(){
    for(const o of this.groups){
      this.g.scene.remove(o.m);o.m.geometry.dispose()
    }
    this.groups=[]
  }
  update(p){
    const a=this.a
    if(!a?.f)return
    if(dist2(p.x,p.z,1640,8430)>4420**2){
      if(this.groups.length)this.clear()
      return
    }
    if(!this.groups.length)this.load()
    const {t,d}=a.project(p.x,p.z)
    for(const {m,mid,close} of this.groups){
      m.visible=!close||Math.hypot(d,p.alt,t-mid)<close
    }
  }
}
