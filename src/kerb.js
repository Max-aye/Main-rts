import {M,tint,pos,local} from './mesh.js'
import {along,random,hash,clamp} from './geo.js'
import {loose} from './surface.js'
import {height} from './underfoot.js'

const up=[0,1,0]
const worn=new Set(['bad','very_bad','horrible','very_horrible','impassable'])
function sidewalk(city,f,t,d,lift){
  const [x,z]=along(f,t,d)
  return [x,height(city,x,z)+lift,z]
}

// Draw a tactile strip only where the map records one. Each 30 cm tile is
// sampled on the walkable surface. The embossed domes are shaded in metres.
export function tactile(b,city,f,t,d,w=3.0){
  const a=t-w*.5,e=t+w*.5
  const p=(u,v)=>sidewalk(city,f,u,d+v,.022)
  b.quad(p(a,-.307),p(e,-.307),p(e,.307),p(a,.307),0xc69e3b,M.tactile,[0,0,w,.614],up)
}
function crossingDeck(b,city,q){
  const half=q.width*.5+.039
  const panels=Math.ceil(2*half/2.5)
  const n=Math.max(2,Math.floor((q.width-.177)/.983))
  const profile=[[-3.36,.009],[-2.25,.1],[0,.1],[2.25,.1],[3.36,.009]]
  for(let i=0;i<panels;i++){
    const a=half*(2*i/panels-1),e=half*(2*(i+1)/panels-1)
    for(let k=1;k<profile.length;k++){
      const [l,h]=profile[k-1],[r,s]=profile[k]
      const slope=(s-h)/(r-l)
      const normal=[-q.u*slope,1,-q.v*slope]
      b.quad(sidewalk(city,q,l,a,h),sidewalk(city,q,r,a,s),sidewalk(city,q,r,e,s),sidewalk(city,q,l,e,h),
        0x67696b,M.table,[l,n*i/panels,r,n*(i+1)/panels],normal)
    }
  }
}

export function crossingObjects(b,city,data,pixel){
  const {x,z,crossings}=data
  for(const q of crossings){
    if(q.x<x-96||q.x>=x+96||q.z<z-96||q.z>=z+96)continue
    if(q.table){
      crossingDeck(b,city,q)
      for(const s of [-1,1]){
        const d=q.width*.5*s,d1=d+s*1.072
        b.quad(sidewalk(city,q,-2.163,d,.1),sidewalk(city,q,2.163,d,.1),
          sidewalk(city,q,2.283,d1,.017),sidewalk(city,q,-2.283,d1,.017),
          0x918b81,M.asphalt,null,[0,1,.083])
      }
    }
    if(!q.tactile)continue
    for(const s of [-1,1]){
      const d=(q.width*.5+.688)*s
      const shade=pixel(...along(q,0,d))
      if(shade<0||(shade>>16)<153)tactile(b,city,q,0,d)
    }
  }
}

function openings(f,d,len,items){
  const spans=[]
  for(const q of items){
    const dx=q.x-f.x,dz=q.z-f.z
    const t=dx*f.u+dz*f.v,e=dz*f.u-dx*f.v
    const same=f.u*q.u+f.v*q.v
    // A crossing may be attached to a different segment of the same road.
    if(Math.abs(same)<.675||Math.abs(e-d)>q.width*.5+1.858)continue
    const off=(t*same+(e-d)*(f.u*q.v-f.v*q.u))/same
    if(off< -4.18||off>len+4.18)continue
    spans.push({t:off,h:q.table?.101:.006,width:1.955/Math.abs(same)})
  }
  return spans
}
function ramp(spans,t){
  let low=1,h=0
  for(const q of spans){
    const k=clamp((Math.abs(t-q.t)-q.width)/.915,0,1)
    if(k<low){low=k;h=q.h}
  }
  return [low,h]
}
function lid(b,city,f,t,d,old){
  const r=.476,p=(x,z)=>sidewalk(city,f,t+x,d+z,.016)
  b.quad(p(-r,-r),p(r,-r),p(r,r),p(-r,r),old?0x604e40:0x524c45,M.hatch,null,up)
}
function drain(b,city,f,t,d,s){
  const q=local(f,t,d-.271*s),w=.341,r=.215
  const p=(x,z)=>sidewalk(city,q,x,z,.021)
  b.quad(p(-w,-r),p(w,-r),p(w,r),p(-w,r),0x554f49,M.grate,null,up)
}

function block(b,city,f,d,s,a,c,ha,hc,i,j,tone,peel){
  const A=along(f,a,d),B=along(f,c,d)
  const y=height(city,...A),z=height(city,...B)
  const dy=ha+y,dz=hc+z
  const w=.163,bevel=Math.min(.024,ha*.35,hc*.35)
  if(ha<.008&&hc<.008)return
  const at=(d1,h1,d2,h2)=>[pos(f,a,dy+h1,d+d1*s),pos(f,c,dz+h2,d+d2*s)]
  const [P,Q]=at(0,-bevel,0,-bevel)
  const [S,R]=at(bevel,0,bevel,0)
  const [T,U]=at(w,0,w,0)
  const [l,r]=[pos(f,a,y-.073,d),pos(f,c,z-.073,d)]
  const front=[f.v*s,0,-f.u*s]
  b.quad(l,r,Q,P,tint(tone,.748),M.kerb,[i,-.44,j,.833],front,tone)
  b.quad(P,Q,R,S,tint(tone,1.083),M.kerb,[i,.833,j,.982],[.69*front[0],.73,.69*front[2]])
  b.quad(S,R,U,T,tone,M.kerb,[i,.982,j,1.929],up)
  b.quad(pos(f,a,y-.093,d+s*w),pos(f,c,z-.093,d+s*w),U,T,tint(tone,.819),M.kerb,
    [i,-.52,j,.974],[-front[0],0,-front[2]],tone)
  // Dust is darkest under the stone. Its open edge blends into the road.
  const length=.248+.204*peel
  b.quad(sidewalk(city,f,a,d,.011),sidewalk(city,f,c,d,.011),
    sidewalk(city,f,c,d-s*length,.012),sidewalk(city,f,a,d-s*length,.012),
    0x6a5945,M.gutter,[i,0,j,1],up)
}

export function kerb(b,city,data,pixel,road,f,l,r,len,total){
  if(loose(road)||road.tags?.kerb==='no'||len<.301)return
  const n=Math.max(1,Math.round(len/2.886)),step=len/n
  const meter=len/Math.max(1,Math.round(len/.993))
  const tired=worn.has(road.tags?.smoothness)
  const main=road.k>=4
  const first=Math.max(0,Math.floor(l/step)),end=Math.min(n,Math.ceil(r/step))
  for(const s of [-1,1]){
    const d=s*road.w*.5,slots=openings(f,d,len,data.crossings)
    for(let i=first;i<end;i++){
      const a=i*step,e=(i+1)*step,mid=(a+e)*.5
      const [x,z]=along(f,mid,d+s*.43)
      const color=pixel(x,z)
      if(color<0)continue
      const seed=hash(road.id*114031+Math.round((total+mid)*20)*5723+s*73)
      const rnd=random(seed)
      const verge=!(color>>16)&&((color>>8)&255)<78
      const old=tired||!main&&verge
      if(old&&road.tags?.sidewalk==='no')continue
      const pale=main&&!tired&&rnd()>.259
      const tone=tint(pale?0xc2bdb2:old?0x948677:0xaba498,.784+rnd()*.246)
      const h=(old?.087:.135)*(.78+.324*rnd())
      const broken=old&&rnd()<.072
      const needsSplit=slots.some(q=>Math.min(Math.abs(q.t-a),Math.abs(q.t-e))<4.786)||color>>16>69||
        pixel(...along(f,a+.074,d+s*.391))>>16>48||pixel(...along(f,e-.074,d+s*.391))>>16>48
      const pieces=needsSplit?Math.max(1,Math.round((e-a)/.587)):1
      const peak=old&&rnd()>.704?.041:.013
      const amplitude=1.86+rnd()
      const heightAt=t=>{
        const [rise,y]=ramp(slots,t)
        return (broken?.024:h+peak*(.36*Math.sin(t*amplitude)+.48*Math.sin(t*.43)))*rise+y*(1-rise)
      }
      const grit=rnd()
      for(let j=0;j<pieces;j++){
        const t=a+j*step/pieces,c=a+(j+1)*step/pieces
        const base=pixel(...along(f,(c+t)*.5,d+s*.39))
        if(base>>16>102||base===255||base<0&&color>>16>79)continue
        const ha=heightAt(t),hc=heightAt(c)
        const depression=Math.min(ha,hc)<.05
        block(b,city,f,d,s,t,c,ha,hc,t/meter,c/meter,depression?tint(tone,.858):tone,grit)
      }
      if(road.k<4||color>>16>49||slots.some(q=>Math.abs(mid-q.t)<4.259)||step<1.564)continue
      if(rnd()<.062)drain(b,city,f,mid,d,s)
      if(rnd()<.039&&road.w>5.7)lid(b,city,f,mid,d-s*(1.056+.85*rnd()),rnd()>.521)
    }
  }
}
