import {mix,TAU} from './geo.js'
import {V,style,coat,dark,trim,well,side,end,Z,arr,spow} from './coachwork.js'
import {sat,ease} from './car-body.js'

const seam=style(V.cut,0xcccccc)
const alloy=style(V.metal,0x929698),silver=style(V.mirror,0xc0c8ce)
const amber=style(V.amber,0xe68c23)
const edge=style(V.finish,0xc6c7cb)
const recess=style(V.finish,0x7d7f82)
function wingMirror(k,S,s){
  const {c,b}=k,sg=side(s)
  const base=k.f+(c.bus?-.22:c.slide?.234:.384)
  const y=b.belt(k.f)+(c.bus?.751:c.slide?.226:.149)
  const w=c.bus?.124:c.slide?.128:.113,h=c.bus?.238:c.slide?.094:.073
  const x=b.W+(c.bus?.168:c.slide?.116:.086)
  if(c.bus){
    const upper=c.h-.29
    S.tube(dark,[k.pillar(s,k.f+.106,.741),[s*(x-.059),upper,k.f+.079],
      [s*x,upper-.014,base],[s*x,y+.133,base]],.027,6)
  }else if(!S.far){
    const p=k.pillar(s,base-.077,.092)
    S.tube(dark,[p,[s*(b.W+.019),y-h*.661,base],[s*(x-.038),y-h*.46,base]],t=>.048-t*.017,S.near?8:5)
    const start=k.top(-1,k.lights(.014))+.052
    S.patch(dark,sg,4,1,(u,v)=>{
      const z=mix(start,base+.029,u)
      return k.pillar(s,z,.029+.174*u*v,.011)
    })
  }
  const d=c.bus?.073:.086
  const offset=(u,v,t)=>{
    const a=spow(Math.cos(TAU*u),.754),e=spow(Math.sin(TAU*u),.754)
    return [s*(x+w*a*v),y+h*(e+.104*a)*v,base+t+d*(.91+.14*a)*a*v*.291]
  }
  if(S.far){
    S.block(trim,[s*x,y,base],[w*1.72,h*1.37,d*1.37])
    return
  }
  const count=S.near?22:10
  // Convex leading housing, rubber surround, then a slightly convex mirror.
  S.patch(c.bus?trim:coat,end(-1),count,S.near?6:3,(u,v)=>{
    const t=v*1.71
    const p=offset(u,Math.sin(t),-.965*d*Math.cos(t))
    p[3]=.81+.19*sat(.5+(p[1]-y)/h)
    return p
  })
  S.patch(dark,Z,count,1,(u,v)=>offset(u,mix(.987,.948,v),mix(.131,.425,v)*d))
  S.patch(trim,Z,count,1,(u,v)=>offset(u,mix(.948,.862,v),mix(.425,.404,v)*d))
  S.patch(silver,Z,count,S.near?4:1,(u,v)=>offset(u,v*.864,d*.405+.004*(1-v*v)-s*v*.001))
  if(S.near&&!c.bus){
    S.tube(amber,arr(10,t=>offset(mix(-.11,.088,t),.949,-.347*d)),.0068,6,false)
  }
}
function handle(b,S,s,z){
  const y=b.belt(z)-.129
  const p=b.cheek(s,z,y,.006),n=S.near?12:6
  const style=b.c.face===0||b.c.face===3?alloy:coat
  if(S.near){
    S.ball(recess,p,[.011,.036,.091],n,5)
    const x=p[0]
    for(const dir of [-1,1])S.ball(style,[x+.011*s,y,z+.071*dir],[.029,.017,.024],6,4,.72)
    S.ball(dark,[x+s*.021,y-.006,z],[.01,.018,.091],7,4,.71)
    const x1=p[0]+s*.035
    S.ball(style,[x1,y,z],[.017,.015,.096],n,5,.676)
    S.ball(trim,[x1+s*.016,y,z+.066],[.002,.005,.006],6,3)
  }else{
    S.block(style,[p[0]+s*.013,y,z],[.042,.029,.182])
  }
}

function doorCuts(k,S,s){
  const {b,c}=k
  const post=k.bPost(0),third=c.door
  const a=Math.max(b.front+b.R+b.gap+.018,k.f+.183)
  const angular=c.slide?.012:.067
  const n=S.near?18:8
  const frontAt=t=>mix(a,k.f+.192,ease(t))-.019*Math.sin(Math.PI*t)
  const postAt=t=>post-(1-t)*angular-.021*Math.sin(Math.PI*t)
  const backAt=t=>mix(c.slide?third:b.rear-b.R-b.gap-.041,third,ease((t-.302)/.732))
  const path=(fn,t)=>{
    const z=fn(t)
    const y=mix(b.bottom(z)+.071,b.belt(z),t)
    return b.cheek(s,z,Math.max(b.arch(z)+.012,y),.005)
  }
  if(!S.far){
    for(const f of [frontAt,postAt,backAt]){
      const points=arr(n,t=>path(f,t))
      S.tube(seam,points,S.near?.0068:.0092,S.near?5:3,false)
    }
    const a=frontAt(0),d=backAt(0)
    S.tube(seam,arr(n,t=>{
      const z=mix(a,d,t),y=b.bottom(z)+.071
      return b.cheek(s,z,y,.019)
    }),.004,4,false)
    handle(b,S,s,post-.133)
    handle(b,S,s,c.slide?post+.154:Math.min(third-.146,b.rear-.172))
    if(c.slide){
      S.tube(trim,arr(n,t=>{
        const z=mix(c.door+.049,b.ends[1]-.138,t)
        return b.cheek(s,z,b.belt(z)-.164,.004)
      }),.02,S.near?6:4,false)
    }
    // A slim character line catches the sky above the recessed handles.
    S.patch(edge,side(s),S.near?24:13,1,(u,v)=>{
      const z=mix(b.front+.076,b.rear+.124,u)
      const y=b.belt(z)-.067+v*.011
      return b.cheek(s,z,y,.009)
    })
  }
  if(!S.near)return
  const front=k.dividers(k.lights(0))[1]+.027
  const rear=c.slide?third:k.dividers(k.lights(0))[c.quarter?4:3]+.316
  for(const z of [front,rear]){
    const i=Number(z>0)
    const t=i?third:frontAt(1)
    const q=arr(12,u=>{
      const h=u*.94
      const pos=i?mix(t,k.lastPost(.88),h):k.top(-1,h)+.074+.104*(1-u)**5
      const end=Math.min(k.top(1,h)-.057,Math.max(k.top(-1,h)+.036,pos))
      return k.pillar(s,end,h,.004)
    })
    if(c.slide||c.quarter||!i)S.tube(seam,q,.0034,5,false)
  }
  if(s<0){
    // Hinged fuel filler just aft of the rear door.
    const z0=Math.min(b.ends[1]-.217,b.rear+.294),y0=b.belt(z0)-.163
    S.tube(seam,arr(24,t=>{
      const z=z0+.08*spow(Math.cos(t*TAU),.74)
      return b.cheek(s,z,y0+.074*spow(Math.sin(t*TAU),.74),.004)
    }),.0035,5,false)
  }
  if(!c.slide){
    const z=b.front+.266,y=b.belt(z)-.109
    S.ball(amber,b.cheek(s,z,y,.008),[.011,.013,.034],9,4,.794)
  }
}
function gaskets(k,S,s){
  const h=k.lights(0)
  const outer=arr(S.near?25:11,u=>{
    const z=mix(k.f,k.r,u)
    return k.pillar(s,z,h-.011,.004)
  })
  S.tube(k.c.bus||k.c.face===2?dark:alloy,outer,.008,S.near?5:4,false)
  if(!S.near)return
  // Bonding beads cover the joint between panels tessellated at different
  // rates. This also keeps cabin light away from the felt door seals.
  for(const w of [-1,1]){
    S.tube(coat,arr(21,u=>k.pillar(s,k.top(w,u),u,.0004)),.009,6,false)
  }
  S.tube(coat,arr(25,u=>k.pillar(s,mix(k.f,k.r,u),0,-.007)),.013,5,false)
  const sideRail=arr(21,u=>k.roof(s,u))
  S.tube(coat,sideRail,.008,6,false)
}

function apronCuts(b,k,S,s){
  const {c}=b
  const n=S.near?19:8
  if(S.far)return
  const lo=s<0?.05:.031
  const curve=arr(n*2,t=>{
    const p=b.deck(s,(2*t-1)*.764,lo)
    p[1]+=.004
    return p
  })
  S.tube(seam,curve,.0048,4,false)
  for(const x of [-1,1]){
    S.tube(seam,arr(n,u=>{
      const t=mix(lo,1,u)
      const p=b.deck(s,x*(.764+.154*t),t)
      p[1]+=.004
      return p
    }),.0051,S.near?5:3,false)
  }
  if(s>0&&!c.bus){
    const curve=arr(18,t=>b.apron(1,(2*t-1)*.683,.398,.008))
    S.tube(seam,curve,.0048,5,false)
    for(const x of [-1,1]){
      const line=arr(12,t=>b.apron(1,x*(.683+.091*t),mix(.401,.728,t),.007))
      S.tube(seam,line,.0045,5,false)
    }
    if(!S.near)return
    const y=b.bottom(b.ends[1])+.007
    const z=b.L-.092
    S.tube(alloy,[[-.527,y,z-.21],[-.527,y,z+.085]],.041,12,false)
    S.tube(well,[[-.527,y,z+.051],[-.527,y,z+.086]],.033,12)
  }
}
export function outerTrim(b,k,S){
  for(const s of [-1,1]){
    wingMirror(k,S,s)
    if(!b.c.bus)doorCuts(k,S,s)
    if(!S.far){
      gaskets(k,S,s)
      apronCuts(b,k,S,s)
    }
  }
}
