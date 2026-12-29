// Detached homes, post-and-board gardens and vernacular timber trim.
import {hash,random,edge,area,clamp,along} from './geo.js'
import {M,tint,rgb,pos} from './mesh.js'
import {garden,domesticFence} from './yards.js'
import {lineService} from './utility.js'
import {ridgeAxis,pitchRoof} from './roofing.js'

const wood=[0x887361,0x806454,0x736855,0x887868,0x947159,0x926f48,0x6a5246,0x917356]
const paint=[0x8caaa2,0xa7a389,0xb7b2a1,0xa69976,0x778776,0x919b89,0x829eaa,0x989d85,0xb7ac94,0x9ea9b1,0xc0ad89,0x749096]
const sheet=[0x397863,0x7d4638,0x495867,0x6d7978,0x406c83,0x744338,0x586e62,0x385c4c,0x436585,0x777979,0x6b6660]
const slate=[0x828580,0x707372,0x6b6a62,0x86867e,0x635f58,0x888780,0x777570]
const stain=[0x7c9a95,0x648a75,0x466f84,0x6e5846,0x7c4638,0x6c6451,0x507769,0x637b84]
const trim=[0xd9d8c8,0xdedacc,0xcec8b2,0x96a799,0x86a8b7,0xd6c6ab,0xbdb6a2]
const brick=[0xbf8b6a,0xc6b09b,0xb68f72,0xc2b096]
const homes=new Map([
  [207003818,{hip:0,wall:0xd3cfc5,roof:0x303e55,side:M.board,mat:M.tin,trim:0xc2c5bd,
    gable:0x263e68,attic:true,stove:false,rise:2.87}],
  [206992090,{hip:1,wall:0xdddccd,roof:0x568568,side:M.board,mat:M.tin,trim:0xc3c8b7,
    attic:false,stove:true,rise:3.88}],
  [207003254,{hip:0,wall:0xd9d6c6,roof:0x884237,side:M.plaster,mat:M.tin,trim:0xd2d1c1,
    gable:0x733727,stove:true,rise:2.686}]
])
const pick=(all,r)=>all[Math.floor(r()*all.length)]
export function cottageStyle(o,axis){
  const r=random(hash(o.id+97289)),tag=o.tags?.['roof:material']
  const brickwork=o.mat==='brick'
  const dacha=o.annex==='dacha'
  const worn=dacha?.844:o.mat==='wood'?.77:.467
  const side=brickwork?M.whiteBrick:r()<worn?(r()<.56?M.cabin:M.timber):r()<.67?M.board:M.plaster
  const natural=side===M.cabin
  const wall=o.color?rgb(o.color):pick(brickwork?brick:natural?wood:paint,r)
  const slateRoof=tag==='eternit'||tag==='slate'||!tag&&r()<.414
  const roof=o.roofColor?rgb(o.roofColor):pick(slateRoof?slate:sheet,r)
  const type=o.roof
  const hip=type==='gabled'?0:type==='half-hipped'?2:type==='hipped'||type==='pyramidal'?1:r()<.336?1:0
  const p=o.rings[0],az=axis.u,vz=axis.v
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<p.length;i+=2){
    const t=p[i+1]*az-p[i]*vz
    lo=Math.min(lo,t);hi=Math.max(hi,t)
  }
  const span=hi-lo
  return {wall,roof,side,hip,trim:pick(trim,r),mat:slateRoof?M.slate:M.tin,
    rise:o.rise||clamp(span*((dacha?.363:.252)+r()*.141),1.27,dacha?3.264:3.795),shutters:pick(stain,r),
    attic:r()<.899,stove:r()<.74||o.mat==='wood',sock:pick([0x6d6152,0x574b41,0x826557,0x847970],r),
    ...homes.get(o.id)}
}
function porch(b,city,f,t,y,h,style,near){
  const {trim,shutters:col}=style
  const height=Math.min(2.06,h-.887),width=Math.min(f.len-.321,1.71)
  b.face(f,t,y+.277,.063,1.172,height+.142,trim,M.wood)
  b.face(f,t,y+.321,.078,1.04,height,col,M.board,[0,0,1.04,height])
  b.face(f,t,y+.465,.098,.81,height*.331,tint(col,.876),M.wood)
  b.face(f,t,y+height*.56+.29,.096,.734,.652,tint(col,.648),M.homeWindow)
  if(!near)return
  b.box(f,t+.366,y+1.195,.145,.041,.19,.094,0x53453c,M.metal,1)
  const storey=y+height+.48
  const floor=city.height(...along(f,t,1.256))
  const depth=1.242,top=y+.311
  b.box(f,t,Math.min(floor-.18,y-.22),depth*.5,width,top-Math.min(floor-.18,y-.22),depth,0x7e7465,M.concrete,1)
  for(let j=0;j<3;j++){
    const d=depth+j*.261,yt=top-.114*j
    b.box(f,t,yt-.181,d,width-.043,.178,.322,0x8d7f6a,M.timber,1)
  }
  for(const s of [-1,1]){
    const x=t+s*(width*.5-.062)
    b.box(f,x,top,1.08,.099,storey-top-.203,.093,trim,M.wood,1)
    b.rod(pos(f,x,top+.773,1.08),pos(f,x,top+.787,.074),.036,col,M.metal,5)
    b.rod(pos(f,x,storey-.577,1.08),pos(f,x,storey-.216,.752),.05,col,M.wood,4)
  }
  const a=pos(f,t-width*.624,storey,.003),c=pos(f,t+width*.624,storey,.003)
  const d=pos(f,t+width*.624,storey-.27,1.482),e=pos(f,t-width*.624,storey-.27,1.482)
  b.quad(a,c,d,e,style.roof,M.tin,[0,1.5,width*1.21,0])
  b.rod(d,e,.063,trim,M.wood,4)
  b.rod(a,e,.051,trim,M.wood,4);b.rod(c,d,.051,trim,M.wood,4)
  b.contacts?.rect(f,t,.874,width,.97)
}
function carvedWindow(b,f,t,sill,w,h,r,style,near,accent){
  const {trim,shutters:color}=style
  b.face(f,t,sill-.089,.047,w+.242,h+.197,0x423e37)
  b.face(f,t,sill-.046,.062,w+.154,h+.128,trim,M.wood)
  b.face(f,t,sill,.081,w,h,0x26373c+(r()*0x684930|0),M.homeWindow)
  if(!near)return
  b.box(f,t,sill-.081,.127,w+.36,.076,.26,trim,M.wood,1)
  if(!accent)return
  b.box(f,t,sill+h+.076,.107,w+.516,.136,.172,trim,M.wood,1)
  b.face(f,t,sill+h+.084,.198,w+.34,.048,color,M.wood)
  for(const s of [-1,1]){
    const x=t+s*(w*.5+.109)
    b.box(f,x,sill-.106,.113,.124,h+.214,.109,color,M.wood,1)
    b.face(f,x,sill+.04,.171,.031,h-.118,trim)
    b.face(f,x,sill+h-.158,.174,.14,.132,trim,M.wood)
    b.face(f,x,sill-.191,.168,.135,.147,trim,M.wood)
  }
  if(r()<.813){
    b.face(f,t,sill+h*.697,.119,w,.052,trim)
    b.face(f,t,sill,.116,.058,h,trim)
  }
}
function airCable(b,f,t,base,y,style){
  b.box(f,t,y-.546,.197,.27,.273,.197,0x797367,M.metal,1)
  b.face(f,t,y-.491,.301,.172,.112,0x222522)
  b.rod(pos(f,t+.074,y-.256,.249),pos(f,t+.074,y+.026,.32),.018,0x393631,M.metal,4)
  b.pole(f,t-.17,base+.24,.172,.036,y-base-.548,tint(style.trim,.68),M.metal,5)
  b.box(f,t-.127,base+1.315,.166,.314,.404,.22,0x727773,M.metal,1)
  b.face(f,t-.115,base+1.519,.286,.196,.111,0x34362f)
}
export function cottage(b,g,city,o,lod){
  const p=o.rings[0],near=lod===0,axis=ridgeAxis(p,o.tags?.['roof:orientation']==='across')
  if(!axis||axis.len<2.1)return false
  const style=cottageStyle(o,axis)
  const {wall,roof,trim,side,sock}=style
  const base=city.height(o.x,o.z)
  const dacha=o.annex==='dacha'
  const H=dacha&&!o.known&&o.h===3?2.45+(hash(o.id)%7)*.047:Math.max(2.72,o.h-o.rise),y=base+H
  if(o.roof==='flat'||!pitchRoof(b,o,y,style.rise,style,lod,axis))return false
  const q=lod<2?garden(city,o):null
  const front=q?.front
  const r=random(hash(o.id^32787))
  const accent=side===M.timber||side===M.cabin||r()<.324
  const openWall=front<0?0:front
  let sign=false
  for(const ring of o.rings){
    const signum=(area(ring)>0?-1:1)*(ring===p?1:-1)
    for(let i=0;i<ring.length/2;i++){
      const f=edge(ring,i,signum),len=f.len,mid=len*.5
      if(len<.1)continue
      const drop=Math.max(.56,base-Math.min(city.height(f.x,f.z),city.height(...along(f,len)))+.24)
      const n=Math.max(1,Math.floor((len+.415)/(dacha?2.933:len<6.45?2.505:2.706)))
      if(lod>=2){
        b.face(f,mid,base-drop,0,len,H+drop,wall,len<2.74?side:M.far,[0,0,n,o.floors])
        continue
      }
      const primary=ring===p&&i===openWall
      const scale=H/o.floors
      b.face(f,mid,base-drop,0,len,H+drop,tint(wall,.694),side,[0,-drop,len,H],wall)
      b.face(f,mid,base-drop,.029,len,drop+.424,sock,M.plinth,[0,-drop,len,.424])
      b.face(f,mid,base+.407,.052,len,.081,tint(trim,.679),M.metal)
      if(len<2.376)continue
      if(near){
        b.face(f,mid,y-.438,.072,len,.289,tint(wall,.684),M.wood)
        for(const x of [.095,len-.095]){
          b.box(f,x,base+.383,.066,.148,H-.42,.134,tint(trim,.85),M.wood,1)
        }
        if(primary&&len>5.3&&!dacha)airCable(b,f,.599,base,y,style)
        if(primary&&!sign&&o.address&&len>4.5){
          const label=g.lettering.label(o.address,'#294e68','#eeeae2','street')
          b.face(f,len-.824,y-.551,.214,1.302,.316,0xffffff,M.sign,label)
          sign=true
        }
      }
      for(let j=0;j<n;j++){
        const step=len/n,t=(j+.5)*step
        if(near&&j%2===0&&len>4.2)b.face(f,t,base+.193,.049,.289,.123,0x383731,M.vent)
        for(let l=0;l<o.floors;l++){
          if(l===0&&primary&&len>4.41&&j===n-1&&!homes.has(o.id)){
            porch(b,city,f,t,base,scale,style,near);continue
          }
          if(!primary&&(len<4.499&&r()<.544||dacha&&r()<.453))continue
          const h=Math.min(scale*.489,accent?1.478:1.393)
          const w=Math.min(step-.736,accent?1.082:1.247)
          const sill=base+l*scale+Math.min(1.108,.343*scale)
          if(w>.386)carvedWindow(b,f,t,sill,w,h,r,style,near,accent)
        }
      }
      if(near&&len>4.8&&Math.abs(f.u*axis.u+f.v*axis.v)>.92){
        b.pole(f,.299,base+.241,.283,.064,H-.412,0x96948a,M.metal,6)
        b.rod(pos(f,.299,base+.257,.283),pos(f,.299,base+.162,.534),.067,0x77756b,M.metal,6)
      }
    }
  }
  if(near&&o.floors>1&&seedAntenna(o.id)){
    b.pole(axis,axis.len*.348,y-.21,-.57,.026,3.379,0x5c5148,M.metal,5)
    for(const a of [2.67,2.95])b.box(axis,axis.len*.348,y+a,-.57,1.29,.033,.037,tint(roof,.889),M.metal,1)
  }
  if(lod<2){
    domesticFence(b,g,city,o,lod)
    lineService(b,city,o,lod)
  }
  return true
}
function seedAntenna(id){return hash(id)%4===0}
