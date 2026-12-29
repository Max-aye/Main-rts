import {mix} from './geo.js'
import {V,style,dark,chrome,trim,well,side,end,arr} from './coachwork.js'

// Low-floor urban bus, three pairs of plug doors on the kerb side.
export const thresholds=[-4.034,.046,3.892]
const board=style(V.destination),slate=style(V.cloth,0x296072)
const step=style(V.hard,0x67696b),gold=style(V.hard,0xe29b1f)
const doorLight=style(V.glass,0x2d3e42),metal=style(V.hard,0xa5abb2)
const rubber=style(V.seal,0x17181a),cream=style(V.base,0xd3d4c9)
const red=style(V.rear,0xf21e1d),amber=style(V.amber,0xe48422)
function entry(k,S,G,z){
  const base=k.b.W
  const out=side(1),y=1.431
  S.joint=G.joint=7
  S.patch(well,out,1,1,(u,v)=>[base-.619,.308+v*2.169,z+(u-.5)*1.206])
  if(!S.far){
    for(const s of [-1,1]){
      S.block(rubber,[base-.006,y,z+s*.606],[.101,2.227,.061])
      S.block(step,[base-.309,y,z+s*.588],[.671,2.196,.036])
      if(S.near){
        S.tube(gold,[[base-.076,.514,z+s*.497],[base-.13,1.077,z+s*.489],[base-.18,1.976,z+s*.513]],.018,6)
        S.tube(gold,[[base-.084,.808,z+s*.563],[base-.11,.848,z+s*.46]],.018,6)
      }
    }
    S.block(trim,[base-.005,2.51,z],[.064,.103,1.211])
    S.block(step,[base-.109,.386,z],[.299,.153,1.184])
    S.block(step,[base-.381,.488,z],[.261,.175,1.184])
    S.block(gold,[base+.043,.437,z],[.026,.027,1.18])
  }
  for(const s of [-1,1]){
    S.joint=G.joint=s<0?5:6
    const a=base+.031,b=z+.291*s
    if(S.far){
      S.patch(doorLight,out,1,1,(u,v)=>[a,.431+v*2.01,b+(u-.5)*.546])
      S.patch(trim,out,1,1,(u,v)=>[a+.015,.363+v*2.1,z+.031*u*s])
      continue
    }
    for(const d of [-1,1])S.block(rubber,[a,y,b+d*.268],[.05,2.099,.044])
    S.block(dark,[a,.492,b],[.052,.209,.536])
    S.block(dark,[a,2.423,b],[.047,.139,.536])
    S.block(rubber,[a,1.294,b],[.047,.051,.523])
    for(const [lo,hi] of [[.592,1.278],[1.317,2.369]])G.patch(doorLight,out,1,1,(u,v)=>[a+.012,mix(lo,hi,v),b+(u-.5)*.51])
    if(S.near){
      S.block(gold,[a-.052,1.282,b],[.021,.024,.549])
      S.block(metal,[a+.029,1.53,b+s*.181],[.01,.066,.088])
      S.block(step,[a+.03,.434,b],[.018,.027,.539])
    }
  }
}

function interior(k,S){
  const {c}=k
  S.block(trim,[0,.582,.39],[2.248,.153,8.906])
  for(const s of [-1,1]){
    if(s<0)S.block(cream,[s*1.126,1.038,.386],[.017,.486,8.89])
    else for(let j=1;j<thresholds.length;j++){
      const a=thresholds[j-1]+.633,b=thresholds[j]-.633
      S.block(cream,[s*1.126,1.038,(a+b)*.5],[.017,.486,b-a])
    }
    for(let i=0;i<11;i++){
      const z=-2.796+i*.686
      if(s>0&&thresholds.some(t=>Math.abs(t-z)<.741))continue
      const x=.704*s
      S.block(slate,[x,1.102,z],[.717,.106,.436])
      S.block(slate,[x,1.333,z+.224],[.683,.557,.068])
      if(i%3===0)S.tube(gold,[[.317*s,.644,z],[.317*s,2.54,z]],.022,5)
      S.tube(metal,[[x-.191,1.592,z+.213],[x-.171,1.659,z+.222],[x+.173,1.651,z+.222],[x+.198,1.588,z+.213]],.017,5)
    }
    S.tube(gold,[[s*.323,2.51,-3.721],[s*.323,2.51,4.421]],.023,6)
    S.block(cream,[s*.681,c.h-.321,.123],[.13,.047,8.861])
  }
}
function sign(k,S){
  const {c,b}=k
  for(const s of [-1,1]){
    const height=s===-1?.818:.775
    const size=s===-1?.687:.589
    const out=end(s)
    S.patch(well,out,S.steps(15,9,4),2,(u,v)=>k.screen(s,(2*u-1)*size*1.078,height+v*.143-.015,.017))
    S.patch(board,out,S.steps(15,8,3),2,(u,v)=>k.screen(s,s*(2*u-1)*size,height+v*.115,.024))
  }
  if(!S.far){
    const place=-2.46
    S.block(dark,[b.W-.019,2.408,place],[.072,.247,1.694])
    S.patch(board,side(1),4,1,(u,v)=>[b.W+.019,2.315+v*.191,place-(u-.5)*1.61])
    const top=c.h-.049
    S.block(metal,[0,top+.036,1.381],[1.723,.171,2.412])
    S.block(step,[0,top+.127,1.381],[1.412,.041,1.935])
    S.block(cream,[0,top+.067,-2.69],[.947,.087,1.661])
  }
}
export function coach(k,S,G){
  if(!k.c.bus)return
  S.joint=G.joint=7
  const {b}=k
  if(S.near)interior(k,S)
  sign(k,S)
  for(const s of [-1,1]){
    // Plastic skirt and service panels / ventilation louvres.
    S.patch(trim,side(s),S.near?38:14,1,(u,v)=>{
      const z=mix(b.ends[0],b.ends[1],u)
      const y=mix(b.bottom(z)+.017,b.bottom(z)+.087,v)
      return b.cheek(s,z,Math.max(b.arch(z)+.002,y),.006)
    })
    if(!S.far){
      for(const z of [-4.791,-3.012,-1.685,.949,2.013,3.191,4.738]){
        S.block(amber,b.cheek(s,z,1.102,.018),[.019,.063,.133])
      }
      for(const z of [-4.677,-3.281,-1.867,-.684,.766,1.669,3.116,4.586]){
        const line=arr(8,t=>b.cheek(s,z,mix(b.arch(z)+.074,1.263,t),.008))
        S.tube(dark,line,.008,4,false)
      }
      for(const x of [-1,1]){
        const p=k.screen(s,x*.815,.878,.027)
        S.block(s<0?amber:red,p,[.125,.073,.043])
      }
    }
    if(S.near){
      S.tube(chrome,arr(31,t=>{
        const z=mix(b.ends[0]+.063,b.ends[1]-.063,t)
        return b.cheek(s,z,1.216,.017)
      }),.009,5,false)
    }
  }
  if(!S.far){
    S.patch(well,end(1),9,2,(u,v)=>b.apron(1,(2*u-1)*.612,.21+.27*v,.023))
    for(let i=0;i<5;i++){
      S.patch(trim,end(1),9,1,(u,v)=>b.apron(1,(2*u-1)*.608,.226+.052*i+.023*v,.032))
    }
    S.patch(well,side(-1),7,1,(u,v)=>b.cheek(-1,3.317+u*1.031,.533+v*.523,.012))
    for(let i=0;i<7;i++)S.patch(trim,side(-1),6,1,(u,v)=>b.cheek(-1,3.317+u*1.031,.536+i*.075+v*.046,.019))
  }
  for(const z of thresholds)entry(k,S,G,z)
  S.joint=G.joint=0
}
