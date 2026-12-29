import {mix,clamp} from './geo.js'
import {archR} from './fleet.js'
import {coat,well,dark,trim,arr,sq,side,end,Y} from './coachwork.js'

export const sat=x=>clamp(x,0,1)
export function ease(x){x=sat(x);return x*x*(3-2*x)}
const wing=(x,width)=>sq(Math.max(0,1-Math.abs(x)/width))

// All panels share the same control surface. A lamp or shut line can
// continue across the corner from the apron onto the side of the car.
// On each side u=1 means the glass sill and u=0 means the rocker panel.
export function bodyShape(c){
  const W=c.w/2,L=c.l/2,r=c.tyre,R=archR(c),[front,rear]=c.axles
  const gap=c.slide||c.bus?.022:.032
  const ends=[-L+c.nose,L-c.tail]
  const edge=s=>ends[s>0?1:0]
  const edgeAt=z=>z<0?ends[0]:ends[1]
  function width(z){
    const lf=c.bus?.335:c.slide?.43:.5,lr=c.bus?.243:c.slide?.281:.39
    return W-(c.bus?.123:c.slide?.119:.169)*wing(z-ends[0],lf)
            -(c.bus?.091:.105)*wing(z-ends[1],lr)
            -(c.bus||c.slide?0:.012*sq(Math.sin((z-front)/(rear-front)*Math.PI)))
  }
  function belt(z){
    const u=sat((z-ends[0])/(ends[1]-ends[0]))
    const drop=c.bus?.01:c.slide?.067:c.clad?.086:.114
    return c.hip+c.lift*(u-.5)-drop*sq(1-sat((z-ends[0])/(c.slide?.39:c.bus?.23:1.04)))
          -(c.bus||c.slide?0:.018*sq(sat((z-rear)/(ends[1]-rear))))
  }
  function bottom(z){
    return c.sill+(c.bus?0:.043*wing(z-ends[0],.505)+(c.clad?.083:.048)*wing(z-ends[1],.57))
  }
  function arch(z){
    const d=Math.min(Math.abs(z-front),Math.abs(z-rear))
    if(d>R+gap)return bottom(z)
    if(d>R)return mix(r,bottom(z),(d-R)/gap)
    return r+Math.sqrt(Math.max(0,R*R-d*d))
  }
  function fender(z,y){
    if(c.bus)return 0
    const l=Math.min(Math.abs(z-front),Math.abs(z-rear))
    const d=Math.hypot(l,Math.max(y-r,0))
    return (c.clad?.026:c.slide?.011:.022)*(1-ease((d-R-.016)/.189))
  }
  function flank(z,y){
    const t=sat((y-bottom(z))/(belt(z)-bottom(z)))
    const taper=c.slide||c.bus?.021:.045
    return width(z)+fender(z,y)-taper*sq(sat((t-.805)/.195))
           -(c.bus?.03:c.clad?.071:.083)*sq(sat((.424-t)/.424))
           -(c.bus?.002:.014)*sq(sat((.09-t)/.09))
           -(!c.bus?.009*wing(t-.28,.39):0)
           +.004*wing(t-.773,.075)
  }
  const cheek=(s,z,y,d=0)=>[s*(flank(z,y)+d),y,z]
  const height=(z,v)=>mix(bottom(z),belt(z),v)
  // Rolled corners and the bumper overhang change with height.
  function apron(s,u,v,d=0){
    const z=edge(s),q=sq(u),k=.53*q+.47*q*q*q
    const b=s<0?c.nose:c.tail
    const y=height(z,v)
    const lip=c.bus?.033:c.slide?.058:.087
    const over=lip*(.97*sq(sat((.34-v)/.34))+.552*ease((v-.47)/.22)+.54*sq(sat((v-.83)/.17)))
               -.011*wing(v-.09,.085)
    return [flank(z,y)*u,y,s*(L-b*k-over*(1-k)+d)]
  }
  const fromHeight=(s,x,y,d=0)=>{
    const z=edge(s),h=(y-bottom(z))/(belt(z)-bottom(z))
    return apron(s,x/flank(z,y),h,d)
  }
  // The bonnet is higher over the fenders and has two subtle swage lines.
  function rise(z,absU,s){
    const u=absU,centre=1-u*u
    const depth=s<0?c.bonnet:c.boot
    const lift=s<0?.035:.024
    return (depth+lift*(1-u*u)+.003*wing(u-.56,.038)-.006*wing(u-.68,.18))*
            (1-u**12)+.013*centre
  }
  function stepZ(s,u){
    const span=c.feet[+(s>0)]-edge(s)
    const fullness=c.bus?.024:c.slide?.057:s===1&&c.quarter?.066:.167
    return c.feet[+(s>0)]+s*Math.min(fullness,Math.abs(span)*.64)*(1-u*u)
  }
  function deck(s,u,t){
    const z=mix(edge(s),stepZ(s,u),t)
    const start=apron(s,u,1)
    const y=belt(z)
    const crown=rise(z,Math.abs(u),s)*(.71+.29*t)
    return [flank(z,y)*u,y+crown,mix(start[2],stepZ(s,u),t)]
  }
  // One continuous strip on the end face, then a short distance along
  // the wing. Local coordinate a=1 is exactly the panel boundary.
  function wrap(s,sg,a,y,d=0){
    if(a<=1){
      const z=edge(s)
      const p=apron(s,sg*a,(y-bottom(z))/(belt(z)-bottom(z)))
      p[0]+=sg*d*a**4*.78;p[2]+=s*d
      return p
    }
    const p=cheek(sg,edge(s)-s*(a-1)*W,y,d)
    p[2]+=s*d*sat(1-(a-1)*6)
    return p
  }
  return {c,L,W,R,r,gap,front,rear,ends,edge,edgeAt,width,belt,bottom,arch,flank,cheek,height,apron,fromHeight,deck,stepZ,wrap}
}
function archZ(a,b,n){
  return [a-b.R-b.gap,...arr(n,u=>a-b.R*Math.cos(u*Math.PI)),a+b.R+b.gap]
}
function sideGrid(b,shell){
  const fine=shell.steps(15,9,6)
  const {front,rear,ends}=b
  const [a,d]=ends
  const f=archZ(front,b,fine),r=archZ(rear,b,fine)
  const between=(x,y,n)=>arr(n,t=>mix(x,y,t)).slice(1,-1)
  return [a,...between(a,f[0],shell.steps(7,4,2)),...f,...between(f.at(-1),r[0],shell.steps(11,5,2)),...r,...between(r.at(-1),d,shell.steps(6,4,2)),d]
}
function lip(b,S,sg,ax){
  const {r,R,c}=b
  const j=archZ(ax,b,S.steps(15,9,6)),a=j.map(z=>b.arch(z)),h=sg*1
  const outward=side(sg)
  // Metal return below the outer arch. The dark wheel well continues
  // inboard, leaving a real opening rather than painting a disk on a door.
  S.patch(well,[0,-1,0],j,1,(z,u,i)=>{
    const x=b.flank(z,a[i])
    return [h*(x-u*(c.tread+.121)),a[i],z]
  },{flip:sg>0})
  S.patch(well,outward,j,1,(z,u,i)=>[h*(b.W-c.tread-.096),mix(b.bottom(z),a[i],u),z])
  if(S.far)return
  const outer=c.clad?.057:c.bus?.041:.022
  S.patch(c.clad||c.bus?trim:coat,outward,j,S.near?[0,.14,.8,1]:[0,.89,1],(z,u,i)=>{
    let dz=z-ax,dy=Math.max(0,a[i]-r)
    const f=outer*u/(Math.hypot(dz,dy)||1)
    const d=(u===0?.002:u===1?.003:c.clad?.019:.009)
    const p=b.cheek(sg,z+dz*f,a[i]+dy*f,d)
    if(i===0||i===j.length-1)p[1]=b.bottom(p[2])
    if(u===1)p[3]=.81
    return p
  })
  if(S.near)S.patch(dark,outward,j,1,(z,u,i)=>{
    const k=1-.009*u/R
    return b.cheek(sg,ax+(z-ax)*k,Math.min(a[i],r)+(a[i]-Math.min(a[i],r))*k,.004-.008*u)
  })
}
export function lowerBody(b,S){
  const {c,edge,front,rear,ends,bottom,arch,belt}=b
  const zz=sideGrid(b,S)
  const uv=S.near?[0,.045,.112,.254,.446,.66,.764,.791,.838,.933,.985,1]:
      S.far?[0,.37,.802,1]:[0,.12,.43,.768,.845,.951,1]
  const uu=arr(S.steps(28,16,8),q=>-Math.cos(q*Math.PI))
  for(const s of [-1,1]){
    S.patch(coat,side(s),zz,uv,(z,t)=>{
      const y=mix(arch(z),belt(z),t)
      const p=b.cheek(s,z,y)
      p[3]=mix(.63,1,ease((y-bottom(z))/.276))
      return p
    })
    lip(b,S,s,front);lip(b,S,s,rear)
    S.patch(coat,end(s),uu,uv,(u,v)=>{
      const p=b.apron(s,u,v);p[3]=.71+.29*ease(v*2.9)
      return p
    })
    S.patch(coat,Y,uu,S.steps(10,5,2),(u,v)=>b.deck(s,u,v))
    // The top strip joins the stamped bonnet or boot lid to the apron.
    S.patch(coat,end(s),uu,1,(u,t)=>{
      const p=b.deck(s,u,0)
      p[1]=mix(belt(edge(s)),p[1],t)
      return p
    })
    const from=front+b.R+b.gap,until=rear-b.R-b.gap
    S.patch(c.clad?trim:dark,side(s),S.steps(10,4,1),1,(u,v)=>{
      const z=mix(from,until,u),y=bottom(z)+(c.clad?.099:.034)*v
      return b.cheek(s,z,y,.004)
    })
    if(!S.far){
      const k=c.clad?.116:.064
      S.patch(c.clad?trim:coat,side(s),S.near?14:5,[0,.15,.7,1],(u,t)=>{
        const z=mix(from,until,u),y=bottom(z)+.01+k*t
        const p=b.cheek(s,z,y,(.008+.025*Math.sin(Math.PI*t))*(.2+.8*Math.sin(Math.PI*u)**.33))
        p[3]=.61+.28*t
        return p
      })
    }
  }
  S.patch(well,[0,-1,0],zz,1,(z,t)=>[(t*2-1)*(b.W-.196),bottom(z)+.022,z])
  for(const s of [-1,1])S.patch(well,side(s),zz,1,(z,t)=>{
    const y=arch(z)
    return [s*(b.flank(z,y)-.25*t),y,z]
  },{flip:s<0})
  // Cabin floor, not at window height.
  S.patch(well,Y,1,1,(u,t)=>[(2*u-1)*(b.W-.1),c.sill+.176,mix(ends[0]+.23,ends[1]-.23,t)])
}
