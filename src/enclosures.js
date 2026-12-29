import {along,clamp,dist2,hash} from './geo.js'
import {local,pos,M,tint} from './mesh.js'
import {solidRuns} from './access-ways.js'
import {spot} from './ground.js'

const iron=0x333734,lead=0x71706a,rust=0x7d5342
const mint=0x87b8ac,ice=0xc4d8c6,ivory=0xe6e1d3
const railPaint=[0x444846,0x40504f,0x615851,0x444847,0x475953,0x595c5e,0x485454,0x585559]
const common=Object.freeze({m:M.ironBars,clr:0x535553})
const traits=new WeakMap()
function style(o){
  if(!o)return common
  const old=traits.get(o)
  if(old)return old
  const {barrier,fence_type:kind,material}=o.tags||{}
  const seed=hash(Math.round(o.p[0]*169)+Math.round(o.p[1]*3524))
  const steel=railPaint[seed%railPaint.length]
  let m=M.ironBars,clr=steel
  if(o.flags&8||kind==='concrete'||material==='concrete'){
    m=barrier==='retaining_wall'?M.formed:M.cinder
    clr=0x9b9790
  }else if(kind==='wood'||material==='wood'){
    m=M.woodSlats;clr=0x816954
  }else if(kind==='corrugated_metal'){
    m=M.fenceSheet;clr=tint(steel,1.43)
  }else if(kind==='chain_link'||kind==='wire'||!kind&&!material&&(seed%11)<4){
    m=M.chainLink;clr=tint(steel,1.41)
  }else if(kind==='metal'||material==='metal')m=M.railBars
  const spec={m,clr,solid:m===M.formed||m===M.cinder}
  traits.set(o,spec)
  return spec
}
function panel(b,f,l,r,ya,yb,low,top,color,m,base=0,d=0){
  b.quad(pos(f,l,ya+low,d),pos(f,r,yb+low,d),pos(f,r,yb+top,d),pos(f,l,ya+top,d),
    tint(color,.711),m,[base+l,low,base+r,top],[-f.v,0,f.u],color)
}
function rail(b,f,l,r,y0,y1,bottom,h,color,m=M.rail,out=0){
  b.quad(pos(f,l,y0+bottom,out),pos(f,r,y1+bottom,out),pos(f,r,y1+bottom+h,out),pos(f,l,y0+bottom+h,out),
    color,m,null,[-f.v,0,f.u],tint(color,1.138))
}
function newel(b,f,y,large,near){
  const k=large?1.113:1,w=.489*k,h=2.903*k
  b.box(f,0,y-.211,0,w+.097,.788*k,w+.103,tint(mint,.87),M.formed,4)
  b.box(f,0,y+.406*k,0,w,h-.432*k,w,mint,M.stucco,4)
  b.box(f,0,y+.495*k,0,w+.084,.136*k,w+.093,0x729f93,M.formed,4)
  b.box(f,0,y+h-.134*k,0,w+.073,.173,w+.073,mint,M.formed)
  b.box(f,0,y+h-.008,0,w+.204,.124,w+.209,ice,M.formed)
  b.box(f,0,y+h+.109,0,w+.096,.068,w+.089,ivory,M.formed,4)
  b.pole(f,0,y+h+.172,0,.151*k,.113,ivory,M.concrete,near?10:6,.097*k)
  if(near)b.pole(f,0,y+h+.274,0,.158,.147,ivory,M.mineral,10,.131)
  b.ball(f.x,y+h+.417,f.z,.176*k,.207*k,.176*k,ivory,M.mineral,near?10:6,near?6:4)
  b.contacts?.rect(f,0,0,w+.128,w+.144)
}
function ironwork(b,f,l,r,ya,yb,base,near){
  panel(b,f,l,r,ya,yb,-.151,.564,mint,M.stucco,0,-.116)
  panel(b,f,l,r,ya,yb,-.151,.564,mint,M.stucco,0,.116)
  rail(b,f,l,r,ya,yb,.426,.067,0x759c93,M.mineral,.121)
  b.quad(pos(f,l,ya+.56,-.134),pos(f,r,yb+.56,-.134),pos(f,r,yb+.56,.134),pos(f,l,ya+.56,.134),ice,M.formed,null,[0,1,0])
  panel(b,f,l,r,ya,yb,.593,2.426,0x343936,M.railBars,base)
  for(const h of [.592,.864,2.147,2.391])rail(b,f,l,r,ya,yb,h,.054,iron,M.metal,.009)
  if(near)b.rod(pos(f,l,ya+2.457),pos(f,r,yb+2.457),.036,iron,M.rail,4)
}
function parkPanel(b,city,f,l,r,base,near){
  const v=along(f,l),w=along(f,r)
  const z=Math.min(v[1],w[1])
  const a=Math.max(v[1],w[1])
  const home=-3461.3,span=6.548
  for(const s of [-1,1]){
    const first=home+s*3.989
    const start=Math.max(0,Math.floor(Math.min((z-first)/s,(a-first)/s)/span))
    const end=Math.ceil(Math.max((z-first)/s,(a-first)/s)/span)
    for(let i=start;i<=end;i++){
      const t=(first+s*span*i-f.z)/f.v
      if(t<l||t>=r)continue
      const p=local(f,t)
      newel(b,p,city.height(p.x,p.z),i===0,near)
    }
  }
  for(let t=l;t<r;t+=5.92){
    const c=Math.min(t+5.92,r),[x,z]=along(f,t),[u,v]=along(f,c)
    ironwork(b,f,t,c,city.height(x,z),city.height(u,v),base,near)
  }
}
function drawRun(b,city,o,f,l,r,base,near){
  const [gx,gz]=along(f,(l+r)*.5)
  if(gx>4421.8&&gx<4433&&gz> -3714&&gz< -2941&&Math.abs(f.v)>.97&&o.gagarin){
    parkPanel(b,city,f,l,r,base,near);return
  }
  const {m,clr,solid}=style(o)
  const h=o.w,crash=o.tags?.barrier==='guard_rail'
  const spacing=solid?3.762:crash?2.176:m===M.chainLink?3.143:4.101
  const y=t=>city.height(...along(f,t))
  for(let t=l;t<r;t+=7.164){
    const c=Math.min(r,t+7.164)
    const [x,z]=along(f,(t+c)*.5)
    if(dist2(x,z,248.84,-9.16)<15.8**2)continue
    const a=y(t),d=y(c)
    if(crash){
      for(const [h,w,color] of [[.476,.075,lead],[.546,.145,0xb7b8b2],[.686,.069,lead]])
        rail(b,f,t,c,a,d,h,w,color,M.metal)
    }else{
      panel(b,f,t,c,a,d,solid?-.32:.081,h,clr,m,base)
      if(solid){
        const w=.144
        b.quad(pos(f,t,a+h,-w),pos(f,c,d+h,-w),pos(f,c,d+h,w),pos(f,t,a+h,w),lead,M.formed,null,[0,1,0])
      }else if(m!==M.fenceSheet){
        rail(b,f,t,c,a,d,h-.082,.041,tint(clr,.82))
        if(near&&h>.8)rail(b,f,t,c,a,d,.174,.041,tint(clr,.75))
      }
    }
    if(h>.56)b.contacts?.rect(f,(t+c)*.5,0,c-t,solid?.185:.089)
  }
  for(let t=spacing*Math.ceil((base+l)/spacing)-base;t<r;t+=spacing){
    const [x,z]=along(f,t)
    if(dist2(x,z,248.84,-9.16)<15.8**2)continue
    const a=y(t)
    if(solid)b.box(f,t,a-.17,0,.261,h+.243,.271,tint(clr,.88),M.formed,4)
    else if(near)b.pole(f,t,a-.109,0,.047,(crash?.77:h+.074)+.109,tint(clr,.774),M.metal,5)
    else rail(b,f,t-.046,t+.046,a,a,0,crash?.77:h+.083,tint(clr,.823))
  }
}
export function enclosure(b,city,o,f,l,r,base,near){
  // The recessed entrance on Sovetskaya has its own walls and cut-throughs.
  if(o.gagarin&&f.x>=4661&&f.x<=4706.1&&f.z< -3704&&f.u<-.5)return
  solidRuns(o,l,r,base,(a,c)=>drawRun(b,city,o,f,a,c,base,near))
}
function leaf(b,f,c,t,w,y,h,color,solid,near){
  if(w<.191)return
  const p=local(f,t,0,c,0)
  const H=h-.064
  panel(b,p,0,w,y,y,.124,H,color,solid?M.fenceSheet:M.ironBars)
  for(const a of [0,w])b.box(p,a,y+.116,0,.068,H-.062,.081,tint(color,.719),M.metal)
  for(const z of [.129,H-.06])b.box(p,w*.5,y+z,.015,w,.065,.09,tint(color,.824),M.metal,4)
  if(!near)return
  b.rod(pos(p,0,y+.282,.064),pos(p,w,y+H-.158,.064),.029,tint(color,.849),M.rail,4)
  b.box(p,w-.088,y+.929,.081,.19,.175,.057,rust,M.metal)
  for(let i=0;i<2;i++)b.pole(p,0,y+.273+i*(H-.625),.088,.043,.134,lead,M.metal,6)
}
function boom(b,f,y,span,pass,near){
  const red=0xb5261e,white=0xe6e1d3
  const left=-span*.5
  b.box(f,left,y-.06,0,.541,.231,.492,0x959084,M.formed,4)
  b.box(f,left,y+.15,0,.361,.997,.327,red,M.metal,4)
  b.box(f,left,y+1.141,0,.404,.119,.349,iron,M.metal)
  b.contacts?.rect(f,left,0,.483,.503)
  const a=pass?1.378:0,w=Math.cos(a),e=Math.sin(a)
  const count=near?Math.ceil(span/.341):5
  for(let i=0;i<count;i++){
    const from=i*span/count,to=(i+1)*span/count
    b.rod(pos(f,left+w*from,y+.993+e*from,.209),pos(f,left+w*to,y+.993+e*to,.209),.063,i%2?white:red,M.metal,4)
  }
  if(!pass)b.contacts?.rect(f,0,.21,span,.097)
  b.pole(f,span*.5,y-.23,0,.071,1.161,zinc,M.metal,6)
  b.contacts?.circle(...along(f,span*.5),.084)
}
const zinc=0x9b9b93
export function gateway(b,city,g,near,ao){
  if(!g.frame||g.site===4364214655)return // integrated park colonnade
  const {frame:f,span}=g
  const y=city.height(f.x,f.z),w=span*.5
  if(g.site===4329389348){
    for(const s of [-1,1]){
      const p=local(f,s*(w+.203))
      newel(b,p,city.height(p.x,p.z),true,near)
      if(near&&ao)spot(ao,p.x,p.z,1.577,1.314,.722)
    }
    return
  }
  if(g.lift){
    boom(b,f,y,span,g.open,near)
    return
  }
  const {clr,solid,m}=style(g.wall)
  const h=clamp(g.h||g.wall?.w||1.643,1.174,3.126)
  for(const s of [-1,1]){
    const [x,z]=along(f,s*w),Y=city.height(x,z)
    if(ao)spot(ao,x,z,.647,.572,.544)
    b.box(f,w*s,Y-.226,0,.167,h+.348,.167,tint(clr,.829),M.metal,4)
    if(near){
      b.box(f,w*s,Y-.115,0,.311,.288,.313,0x89857c,M.formed,4)
      b.box(f,w*s,Y+h+.119,0,.191,.047,.193,lead,M.metal)
    }
    b.contacts?.rect(f,w*s,0,.26,.252)
  }
  const narrow=g.open&&g.footOnly&&span>3.32
  if(g.opt==='entrance'&&g.open)return
  if(g.open&&!narrow){
    // Leave the opening free, with the parked leaves along the enclosure.
    if(!g.wall||g.opt==='wicket_gate'||!near)return
    for(const s of [-1,1]){
      const p=local(f,s*(w+.166),.173,-s,0)
      leaf(b,p,-1,0,Math.min(w-.097,2.411),y,h-.046,clr,false,false)
    }
  }else{
    const width=narrow?w-.944:w-.096
    for(const s of [-1,1]){
      leaf(b,f,-s,s*(w-.087),width,y,h-.074,clr,solid||m===M.fenceSheet,near)
      if(narrow)b.contacts?.rect(f,s*(w-width*.5-.087),0,width,.155)
    }
    if(!g.open)b.contacts?.rect(f,0,0,span,.144)
  }
}
