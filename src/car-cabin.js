import {mix} from './geo.js'
import {V,style,coat,dark,trim,chrome,well,sq,Y,side,end,arr} from './coachwork.js'
import {sat} from './car-body.js'

const glass=style(V.glass,0x596971),tinted=style(V.glass,0x283b40)
const gasket=style(V.seal,0x111417),charcoal=style(V.cloth,0x333336)
const roofMetal=style(V.metal,0xa9aeb1)
const easeEnds=n=>arr(n,t=>.5-.5*Math.cos(t*Math.PI))

// A shared parametric boundary for the side light, screen and roof.
// z is longitudinal, increasing towards the tailgate. h runs from
// the belt line to the outer roof seam. u runs across each screen.
export function cabinShape(b){
  const {c}=b, [f,r]=c.feet, [a,d]=c.eaves
  const factor=c.bus?.25:c.slide?.52:1
  const top=(sign,t)=>mix(c.feet[+(sign>0)],c.eaves[+(sign>0)],t)
      +sign*factor*(sign===1?.061:.073)*Math.sin(t*Math.PI)
  const railY=z=>c.h-c.crown*(.51+.49*sq((2*z-(a+d))/(d-a))*.87)
  const railX=z=>b.W-c.taper-(c.bus||c.slide?.007:.026)*sq((2*z-(a+d))/(d-a))
  const roofCurve=(z,u)=>{
    const rim=c.h-railY(z)
    return (.63*rim+.37*c.crown)*(1-sq(u))+.226*rim*(1-u**12)
  }
  const capZ=(s,u)=>c.eaves[+(s>0)]+s*(c.bus?.022:c.slide?.055:.134)*(1-u*u)
  function roof(u,v){
    const z=mix(capZ(-1,u),capZ(1,u),v)
    const p=mix(a,d,v)
    return [u*railX(p),railY(p)+roofCurve(p,u),z]
  }
  function pillar(s,z,h,offset=0){
    const base=b.belt(z),x=mix(b.flank(z,base),railX(z),h)
    const curve=factor*.019*Math.sin(h*Math.PI)
    return [s*(x+curve+offset),mix(base,railY(z),h),z]
  }
  function screen(s,u,h,offset=0){
    const v=s*.5+.5,z=top(s,h),p=pillar(1,z,h)
    const lo=b.deck(s,u,1),hi=roof(u,v)
    const bottom=b.belt(c.feet[v])
    const crown=mix(lo[1]-bottom,hi[1]-railY(c.eaves[v]),h)
    const bow=.018*factor*Math.sin(h*Math.PI)*(1-u*u)
    return [p[0]*u+(lo[0]-u*b.flank(c.feet[v],bottom))*(1-h),
            p[1]+crown+bow+offset*.68,
            z+mix(lo[2]-c.feet[v],hi[2]-c.eaves[v],h)+s*(bow+offset)]
  }
  const bPost=t=>c.pillar+.072*t*factor
  const lastPost=t=>c.door-(c.bus||c.slide?0:.196*t)
  function dividers(t,s=-1){
    const front=top(-1,t),back=top(1,t)
    if(c.bus){
      return [front,front+.078,...(s<0?[-3.73,-2.36,-1.03,.256,1.533,2.795,3.98]:[-3.406,-1.976,-.567,.657,1.976,3.266,4.522]).flatMap(z=>[z-.046,z+.046]),back-.098,back]
    }
    const a=front+(c.slide?.112:.128)-(c.slide?.008:.017)*t
    const b=bPost(t),q=c.quarter
    const C=back-(c.slide?.133:q?.202:c.name==='hybrid'?.347:.354)*(1-.47*t)
    const post=c.slide?.068:.052
    if(q){
      const z=q-t*(c.slide?0:.146)
      return [front,a,b-post,b+post,z-.051,z+.051,C,back]
    }
    return [front,a,b-post,b+post,C,back]
  }
  function lights(t){
    const lo=c.bus?.089:c.slide?.06:.036
    const hi=c.bus?.771:c.slide?.852:.846
    return mix(lo,hi,t)
  }
  return {c,b,top,roof,railY,railX,capZ,pillar,screen,bPost,lastPost,dividers,lights,f,r}
}

// Intermediate metal panels and separate panes, with curved glass corners.
function sidelights(k,S,G,s){
  const {c,pillar,dividers,lights,top}=k
  const rows=S.near?[0,.017,.041,.093,.23,.49,.73,.863,.927,.973,1]:
             S.far?[0,.55,1]:[0,.113,.436,.865,1]
  const count=dividers(.45).length-1
  const out=side(s)
  const arcs=new Map()
  function limits(t){
    if(arcs.has(t))return arcs.get(t)
    const h=lights(t),q=dividers(h,s),dr=S.far?0:
         (c.bus?.062:.038)*(1-Math.sqrt(Math.max(0,1-sq(sat(1-t/.086)))))+
         (c.bus?.073:.115)*(1-Math.sqrt(Math.max(0,1-sq(sat((t-.805)/.195)))))
    for(let i=1;i<q.length-1;i+=2){
      const d=Math.min(dr,.244*(q[i+1]-q[i]))
      q[i]+=d
      q[i+1]-=d
    }
    arcs.set(t,q)
    return q
  }
  for(const band of [0,1]){
    const h=lights(band)
    const mat=c.bus&&band===0?dark:coat
    S.patch(mat,out,S.steps(c.bus?42:16,9,4),S.steps(3,2,1),(u,t)=>{
      const v=mix(h,band,t)
      return pillar(s,mix(top(-1,v),top(1,v),u),v)
    })
  }
  for(let i=0;i<count;i++){
    const pane=i%2===1,frame=i===0||i===count-1
    const mat=pane?(i===1?glass:tinted):frame?coat:gasket
    const shell=pane?G:S
    const n=pane?S.steps(6,3,1):frame?S.steps(4,2,1):1
    shell.patch(mat,out,n,rows,(u,t)=>{
      const q=limits(t)
      return pillar(s,mix(q[i],q[i+1],u),lights(t))
    })
    if(pane&&!S.far){
      const pen=i===1||c.bus?gasket:dark
      const line=(u,t,off=.003)=>{
        const q=limits(t)
        return pillar(s,mix(q[i],q[i+1],u),lights(t),off)
      }
      for(const edge of [0,1]){
        S.patch(pen,out,S.near?8:3,1,(u,v)=>line(u,mix(edge,1-edge,v*.027)))
        S.patch(pen,out,1,rows,(v,t)=>line(mix(edge,1-edge,v*.022),t))
      }
      if(S.near&&!c.bus&&!c.slide)S.patch(i===count-2&&c.face===2?dark:roofMetal,out,10,1,(u,v)=>line(u,v*.018-.01,.007))
      if(S.near&&i===1&&!c.bus){
        // Fixed triangular quarter at the foot of the windscreen.
        const q=limits(.12)
        const z=q[1]+(c.slide?.113:.195)
        S.tube(dark,arr(5,t=>pillar(s,mix(z,limits(.362)[1],t),lights(mix(.01,.362,t)),.006)),.009,5,false)
      }
    }
  }
}

function windshield(k,S,G,s){
  const {screen,c}=k
  const out=end(s)
  const w=c.bus?.957:c.slide?.944:s===-1?.911:.889
  const bottom=c.bus?.009:.029,top=c.bus?(s>0?.746:.807):c.slide?.88:.938
  const row=arr(S.steps(26,12,6),u=>-Math.cos(u*Math.PI))
  const height=S.near?[0,.022,.069,.17,.323,.5,.677,.83,.922,.976,1]:
               S.far?[0,.5,1]:[0,.12,.46,.88,1]
  const a=st=>w-(S.far?0:.035*sq(sat(1-st/.101))+.064*sq(sat((st-.853)/.147)))
  const frame=(u,t,d=0)=>screen(s,u*a(t),mix(bottom,top,t),d)
  G.patch(s>0?tinted:glass,out,row,height,(u,t)=>frame(u,t))
  for(const edge of [-1,1]){
    S.patch(coat,out,S.steps(4,2,1),height,(u,t)=>screen(s,edge*mix(a(t),1,u),mix(bottom,top,t)))
    const v=edge*.5+.5
    S.patch(edge<0?dark:coat,out,row,S.steps(3,2,1),(u,t)=>screen(s,u,mix(mix(bottom,top,v),v,t)))
    if(!S.far){
      S.patch(gasket,out,1,height,(u,t)=>frame(edge*mix(.966,1,u),t,.002))
      S.patch(gasket,out,row,1,(u,t)=>frame(u,mix(v,1-v,t*(v?.031:.06)),.002))
    }
  }
  if(S.near&&!c.bus&&s>0){
    for(let i=0;i<11;i++){
      const t=.14+i*.066
      S.patch(style(V.seal,0x453531),out,10,1,(u,t0)=>frame(mix(-.925,.925,u),t+.0024*t0,.0013))
    }
  }
  if(S.near&&(s<0||c.quarter||c.slide||c.bus)){
    const count=s<0?2:1
    for(let i=0;i<count;i++){
      const x=count===1?-.169:-.68+i*.945
      const span=count===1?.81:.828
      const w=c.bus?.065:.02
      const mid=x+span*.126
      S.tube(trim,[frame(mid,.02,.018),frame(mid+span*.247,.092+w,.021)],.009,6)
      const blade=arr(8,u=>frame(x-span*.055+u*span,.089+w+(u-.6)*.077,.018))
      S.tube(dark,blade,.011,5,true)
    }
  }
}
function rooftop(k,S){
  const {c,roof}=k
  const a=easeEnds(S.steps(20,12,6)).map(x=>2*x-1)
  S.patch(coat,Y,a,S.steps(17,9,3),roof)
  if(S.far)return
  for(const s of [-1,1]){
    const line=arr(14,t=>roof(.931*s,t*.974+.013))
    S.tube(trim,line,.009,5,false)
    if(c.rails){
      for(const u of [.049,.489,.965]){
        const p=roof(.835*s,u);p[1]+=.032
        S.ball(dark,p,[.048,.062,.105],S.near?10:6,4,.72)
      }
      const bar=arr(13,t=>{
        const p=roof(.835*s,mix(.039,.973,t));p[1]+=.086-.018*(2*t-1)**2;return p
      })
      S.tube(roofMetal,bar,.025,7)
    }
  }
  if(c.quarter||c.slide||c.name==='hybrid'||c.face===2){
    S.patch(coat,Y,a,3,(u,v)=>{
      const p=roof(u,mix(.921,1,v))
      p[2]+=v*.117;p[1]+=.002+.026*v
      return p
    })
    S.patch(dark,end(1),a,1,(u,v)=>{
      const p=roof(u,1)
      p[2]+=.119;p[1]+=.029-.035*v;return p
    })
  }
  if(S.near&&!c.bus){
    const p=roof(0,.847)
    p[1]+=.019
    S.ball(trim,p,[.03,.025,.048],10,5)
    S.tube(dark,[p,[p[0],p[1]+.154,p[2]+.135]],t=>.007-.004*t,6)
  }
}
export function cabin(k,S,G){
  rooftop(k,S)
  for(const s of [-1,1]){
    sidelights(k,S,G,s)
    windshield(k,S,G,s)
  }
}

function frontSeat(k,S,x,z){
  const {c}=k
  const y=c.hip-.223
  const seat=style(V.cloth,0x39383a)
  const p=[x,y+.115,z]
  const t=[1,0,0],up=[0,.978,.211],f=[0,-.211,.978]
  S.ball(seat,[x,y+.04,z-.154],[.235,.093,.262],10,5,.54)
  S.ball(charcoal,[x,y+.29,z],[.239,.305,.086],12,6,.49,[t,up,f])
  S.ball(style(V.cloth,0x48494a),[x,y+.294,z-.039],[.174,.231,.062],10,5,.64,[t,up,f])
  for(const s of [-1,1]){
    S.tube(chrome,[[x+s*.074,p[1]+.416,z+.052],[x+s*.074,p[1]+.537,z+.066]],.008,5,false)
  }
  S.ball(charcoal,[x,y+.657,z+.065],[.133,.096,.073],10,5,.599,[t,up,f])
}
export function interior(k,S){
  if(!S.near)return
  const {c,b,screen}=k
  const top=c.hip-.079,z=k.f+(c.bus?.934:c.slide?.816:.788)
  const x=c.bus?-.659:.371
  // Pads, rear shelf, bench and console are visible through actual glass.
  S.block(well,[0,c.hip-.375,(k.r+k.f)/2],[c.w-.194,.303,k.r-k.f])
  if(!c.bus){
    S.ball(charcoal,[0,top-.176,c.door-.123],[.692,.109,.233],12,6,.508)
    S.ball(charcoal,[0,top+.051,c.door-.036],[.698,.233,.08],12,6,.565)
    for(const sign of [-1,1]){
      S.ball(charcoal,[sign*.393,top+.311,c.door-.012],[.139,.091,.073],8,5,.53)
      frontSeat(k,S,sign*x,z+.342)
    }
    S.block(charcoal,[0,top+.077,(c.door+k.r)/2],[c.w-.26,.058,k.r-c.door])
  }else frontSeat(k,S,x,z+.29)
  S.patch(trim,Y,16,5,(u,t)=>{
    const p=screen(-1,.965*(2*u-1),0)
    return [p[0],mix(p[1]-.041,top,t),mix(p[2],z-.17,t)]
  })
  S.block(trim,[0,top-.163,z-.345],[c.w-.249,.286,.384])
  S.ball(dark,[x,top-.008,z-.249],[.218,.08,.134],12,5,.676)
  const wheel=[x,top+.042,z-.029]
  const circle=arr(24,t=>[x+.176*Math.cos(t*2*Math.PI),wheel[1]+.136*Math.sin(t*2*Math.PI),wheel[2]-.099*Math.sin(t*2*Math.PI)])
  S.tube(trim,circle,.015,6,false)
  S.ball(trim,wheel,[.071,.041,.044],9,4,.5)
  for(const i of [0,12,18])S.tube(dark,[wheel,circle[i]],.019,5,false)
  S.tube(trim,[wheel,[x,top-.082,z-.24]],.044,7)
  const v=screen(-1,0,.823)
  S.tube(trim,[v,[0,v[1]-.042,v[2]+.106]],.013,5)
  S.ball(trim,[0,v[1]-.042,v[2]+.106],[.119,.031,.023],10,4,.61)
  for(const s of [-1,1]){
    const pt=(u,t)=>{
      const z=mix(k.f,k.r,u)
      return [s*(b.flank(z,b.belt(z))-.04),b.belt(z)-.024-.458*t,z]
    }
    S.patch(charcoal,side(-s),12,1,pt)
  }
}
