// Neighbourhood apartment blocks. The overrides describe visible construction
// details at specific mapped buildings. Unobserved elevations are inferred.
import {residentialBays,inferredBays} from './door-sides.js'
import {elevationMaterial} from './masonry.js'
import {porch,doorsOn,plaquePosition} from './porch.js'
import {hash,random,edge} from './geo.js'
import {M,tint,local,pos} from './mesh.js'
import {compressor} from './avenue.js'
import {storefront,roomCode} from './retail.js'

const observed=new Map([
  [71695645,{family:'lime',wall:0xbbad97,sock:0x9b543c,rail:0xa59c8d}],
  [72157234,{family:'mosaic',wall:0xa9a49a,sock:0x837463,rail:0xa29185}],
  [72651442,{family:'mosaic',wall:0xa69e88,sock:0x893934,rail:0xc58778,street:2,span:6}],
  [1328947921,{family:'red',wall:0xb56043,sock:0x552f33,rail:0xc2b7ae,street:2}],
  [71869414,{family:'stripe',wall:0xd9c7aa,sock:0x8e3d32,rail:0x237384,street:0}],
  [102878400,{family:'sand',wall:0xc3b79e,sock:0x744c3c,rail:0xbeb9a3,street:1}],
  [949597103,{family:'tower',wall:0xc5c9cc,sock:0x677381,rail:0x86939c,street:7}],
  [77861684,{family:'lime',wall:0xc8b69f,sock:0x7f6252,rail:0xc0ad81,street:2}],
  [-12021913,{family:'inlay',wall:0xc7b99f,sock:0x65443e,rail:0xac9778,street:1}],
  [112777867,{family:'lime',wall:0xc9bca1,sock:0x7e594c,rail:0x355d91,street:3}],
  [-26855949,{family:'lime',wall:0xc6b397,sock:0x704739,rail:0x849297}],
  [72385364,{family:'classic',wall:0xd7c8a9,sock:0x736353,rail:0x874838,street:1}],
  [76704144,{family:'deco',wall:0xa6c8ce,sock:0x386f72,rail:0x8c8483,street:9}],
  [76167441,{family:'deco',wall:0xd3c5b2,sock:0x715946,rail:0x90614b,street:9}],
  [75606681,{family:'deco',wall:0xc1c5b9,sock:0x7e6659,rail:0x716867,street:5}]
])
const plaster=[0xd5c8b1,0xccc6b5,0xbfb8a9,0xcac8c0,0xccc0a7,0xd4cab3]
const paleBrick=[0xbba98e,0xd0c1a8,0xc9b89d,0xcabda6,0xc4ad8c]
const rails=[0x8e9ba2,0xb6987e,0x526d7d,0xa8907a,0xd5ceb7,0x908176,0x627d76,0xbeb8ac]
const iron=[0x563e38,0x435b61,0x393e3d,0x60443c,0x405450,0x673f30]
const pick=(arr,r)=>arr[Math.floor(r()*arr.length)]
const light=0xe6e1d4
const warm=0xd6c6ab
export function housingProfile(o){
  if(o.type!=='block'||o.base>0||o.floors<2)return null
  const p=o.rings[0],specific=observed.get(o.id)
  if(!specific&&(o.floors<5||o.mat==='wood'))return null
  let axis=null
  for(let i=0;i<p.length/2;i++){
    const f=edge(p,i,1)
    if(!axis||axis.len<f.len)axis=f
  }
  if(!axis||axis.len<4)return null
  const r=random(hash(o.id)^0xbb712),tall=o.floors>6
  const id=specific?.family||(o.mat==='brick'?'lime':o.mat==='concrete'?'slab':
    o.floors>=12?'tower':tall?(r()<.32?'mosaic':r()<.34?'sand':'slab'):
    r()<.65?'lime':r()<.43?'stripe':'slab')
  const brick=['stripe','inlay','lime','red'].includes(id)
  const classic=id==='deco'||id==='classic'
  const initial=classic?M.plaster:brick?(id==='red'?M.brick:M.whiteBrick):id==='mosaic'?M.mosaic:M.slab
  const mat=elevationMaterial(o,initial,!!specific)
  const col=specific?.wall||(o.color?parseInt(o.color.replace('#',''),16):pick(brick?paleBrick:plaster,r))
  const sock=specific?.sock||pick([0x79594c,0x756960,0x824834,0x674940,0x5c6363,0x7a736a],r)
  return {id,col,sock,axis,tall,classic,brick,mat,rail:specific?.rail||pick(rails,r),span:specific?.span||6,
    street:specific?.street,observed:!!specific,exposed:id==='sand'||id==='tower',seed:hash(o.id)}
}

// A recessed edge, projecting zinc sill and a window material with several
// glazing patterns. Sills and jambs disappear beyond the near neighbourhood.
function pane(b,f,t,y,w,h,near,r,old=false,stretch=1,d=0){
  const c=0x203040+(r()*0x9ba4b5|0)
  if(near){
    b.face(f,t,y-.067,d+.022,w+.18,h+.159,old?0x786856:0x6a6661,M.concrete)
    b.box(f,t,y-.078,d+.106,w+.245,.079,.26,old?0x9f9480:0xc9c5b8,M.metal,1)
    const edge=old?0xd4c0a3:light
    for(const s of [-1,1])b.face(f,t+s*(w*.5+.033),y-.016,d+.041,.055,h+.049,edge,M.plaster)
    b.face(f,t,y+h,d+.04,w+.13,.049,edge)
  }
  b.face(f,t,y,d+.046,w,h,c,M.homeWindow,stretch===1?null:[0,0,-1,1])
}
function entry(b,g,f,t,base,height,near,color,r){
  b.contacts?.stairs(f,t,0,2.52,1.661,2.251,base-.027,base+.213)
  const door=pick(iron,r)
  b.box(f,t,base-.17,.225,2.4,2.86,.52,tint(color,1.3),M.concrete,1)
  b.face(f,t,base+.1,.51,1.49,2.29,0x2d302e)
  b.face(f,t,base+.181,.53,1.36,2.16,door,M.door)
  b.box(f,t,base+2.55,.73,3.04,.216,1.93,0xaaa79c,M.concrete,1)
  b.box(f,t,base-.23,.88,2.58,.44,1.92,0x9a9288,M.concrete,1)
  if(!near)return
  b.face(f,t-.34,base+.2,.568,.03,2.132,tint(door,.68))
  b.face(f,t+.42,base+1.065,.572,.148,.247,0x262625,M.metal)
  b.box(f,t-.176,base+1.038,.604,.051,.365,.096,0xa79e8a,M.metal,1)
  b.box(f,t,base+2.749,.779,3.1,.053,1.97,0x64645f,M.metal,1)
  for(const s of [-1,1]){
    b.box(f,t+s*1.23,base+.172,.963,.103,.778,1.57,tint(color,1.23),M.concrete,1)
    b.box(f,t+s*1.23,base+.942,.963,.15,.06,1.61,0x80776d,M.metal,1)
  }
  b.box(f,t,base-.16,1.953,2.53,.252,.38,0x978e85,M.concrete,1)
  b.face(f,t,base+2.359,.54,.88,.183,0xffffff,M.sign,
    g.lettering.label('ПОДЪЕЗД','#245277','#edf0e9','raw'))
  if(height>2.91)b.face(f,t,base+2.839,.21,.38,.16,0xffdda1,M.light)
}

function loggia(b,f,t,y,width,h,profile,near,r,k){
  const wide=profile.exposed,deep=wide?1.13:profile.classic?.77:.958
  const faded=profile.id==='mosaic'?.135:profile.tall?.34:.53
  const red=profile.id==='red'
  const closed=red||profile.id==='tower'||r()<(wide?.896:profile.id==='mosaic'?.904:.63)
  const barrier=!closed&&!wide&&r()<.38
  const trim=red||r()<.61?0xe4e1d8:pick([0x827167,0x554539,0x9b8c76],r)
  const rail=tint(r()<faded?pick(rails,r):profile.rail,.87+.2*r())
  const half=width*.5
  const concrete=0xa79e93
  b.box(f,t,y-.061,deep*.5,width+.111,.157,deep+.086,concrete,M.concrete,1)
  const low=y+.099
  const cap=near?.043:.014
  const planes=[[local(f,t,deep),width]]
  if(near){
    planes.push([local(f,t-half,deep*.5,0,1),deep],[local(f,t+half,deep*.5,0,-1),deep])
  }
  for(const [q,span] of planes){
    if(red){
      b.face(q,0,low+.046,.021,span,h-1.42,0x64645b,M.veranda,[0,0,span===width?3:1,1])
      b.face(q,0,low+h-1.413,.022,span,1.173,0x6a695e,M.veranda,[0,0,span===width?3:1,1])
      b.face(q,0,low+h-1.456,.028,span,.097,trim,M.metal)
      b.face(q,0,low+.062,.052,span,.55,0x8c867c,M.fence,[0,0,span*6,.68])
      b.face(q,0,low+.602,.054,span,.046,trim,M.metal)
      continue
    }else if(barrier){
      b.face(q,0,low,.004,span,.936,0x453e39,M.fence,[0,0,span*7,.95])
    }else{
      b.face(q,0,low,.006,span,.973,rail,profile.id==='mosaic'?M.plaster:M.balcony,[0,0,span,1])
      if(near)b.face(q,0,low+.917,.02,span,.074,tint(rail,.78),M.metal)
    }
    if(!closed)continue
    const columns=span===width?Math.max(3,Math.round(width/.802)):1
    const h0=h-1.182
    b.face(q,0,low+.971,.019,span,h0,tint(trim,.451),M.veranda,[0,0,columns,1])
    if(near){
      for(const s of [-1,1])b.face(q,s*(span*.5-.031),low+.95,.032,.066,h0+.045,trim,M.metal)
      b.face(q,0,low+1.009,.036,span,.055,trim,M.metal)
      if(k%3)b.face(q,0,low+.969+h0*.76,.035,span,.049,trim,M.metal)
    }
  }
  if(near)b.box(f,t,low+.966,deep,width+.098,.07,.155,barrier?0x393e3c:0x85837d,M.metal,1)
  if(closed)b.box(f,t,y+h-.127,.5*deep,width+.115,.111,deep+cap,trim,M.metal,1)
  else if(near&&r()<.18){
    const t0=t+(r()-.5)*(width-.96)
    b.box(f,t0,y+.975,deep+.11,.815,.185,.236,0x704f3c,M.wood)
    for(let i=-1;i<=1;i++){
      b.ball(...pos(f,t0+i*.25,y+1.117,deep+.077),.201,.12,.19,0x59683d,M.plaster,5,3)
      b.ball(...pos(f,t0+i*.237,y+1.208,deep+.133),.081,.089,.073,i?0xbc4432:0xdeafa0,M.plaster,4,3)
    }
  }
}

// The central stairwell of the red-brick apartment building on Moskovsky
// has a narrow ribbon window at each half landing and a shallow lintel.
function stairRibbon(b,f,base,start,spacing,level,w,near){
  const t=f.len*.5
  const stone=0xcebca9
  b.face(f,t-1.19,base-.107,.069,1.52,2.411,0x483e39,M.metal)
  b.face(f,t-1.19,base+.029,.076,1.36,2.17,0x999a8d,M.metal)
  if(near){
    b.box(f,t-1.19,base+2.181,.647,2.34,.174,1.344,0x858171,M.concrete,1)
    b.box(f,t-1.19,base+2.321,.814,2.32,.42,1.042,0x68423a,M.brick,1)
    b.box(f,t-1.19,base+2.731,.783,2.421,.068,1.235,0xaca79c,M.metal,1)
    b.face(f,t-1.719,base+.994,.085,.063,.366,0x4a443b,M.metal)
    for(const s of [-1,1])b.face(f,t+s*(w+.812),base+.323,.111,.684,.224,0x302a29,M.vent)
  }
  for(let k=1;k<level;k++){
    const y=start+k*spacing-.378
    b.face(f,t,y-.104,.034,1.44*w,.963,0x473535,M.brick)
    b.face(f,t,y-.025,.045,1.393*w,.807,0x686662,M.veranda,[0,0,5,1])
    if(near){
      b.box(f,t,y+.776,.13,1.556*w,.211,.339,stone,M.concrete,1)
      b.box(f,t,y+.972,.14,1.601*w,.043,.382,0x998e7c,M.metal,1)
      b.box(f,t,y-.098,.071,1.444*w,.069,.254,0x817b73,M.metal,1)
    }else b.face(f,t,y+.776,.064,1.556*w,.211,stone,M.concrete)
  }
}

function banding(b,f,base,y,start,spacing,o,style,near){
  const len=f.len,mid=len*.5
  b.face(f,mid,y-.347,.044,len,.344,style.classic?0xe5ddd1:0xaaa194,M.concrete)
  if(near)b.box(f,mid,y-.11,.065,len+.18,.17,.394,0x847e76,M.metal,1)
  if(style.id==='stripe'&&len>13&&!(o.id===71869414&&f.u<.2&&f.v<0)){
    for(let k=1;k<o.floors-1;k++){
      b.face(f,mid,start+spacing*k-.48,.009,len,1.16,0xb46a4c,M.brick)
    }
  }
  if(style.id==='red'){
    for(let k=1;k<o.floors;k++)b.face(f,mid,start+spacing*k,.014,len,.175,light,M.plaster)
  }
  if(style.id==='sand'){
    for(let k=1;k<o.floors;k++)b.face(f,mid,start+spacing*k+.31,.014,len,.418,0xc9ad76,M.slab)
  }
  if(style.classic){
    const top=start+spacing
    const plinth=style.id==='deco'?tint(style.col,.784,.872,.93):style.sock
    b.face(f,mid,base+.46,.014,len,top-base-.46,plinth,M.plaster)
    for(let j=0;j<7;j++)b.face(f,mid,base+.786+j*.446,.022,len,.033,tint(plinth,.62))
    b.box(f,mid,top-.065,.12,len+.06,.243,.277,light,M.plaster,1)
    b.box(f,mid,y-.479,.131,len+.316,.242,.43,light,M.plaster,1)
    for(const s of [-1,1])b.face(f,mid+s*(mid-.34),top,.065,.654,y-top-.411,tint(style.col,1.126),M.plaster)
  }
}

export function housingWall(b,g,city,o,f,style,index,base,y,drop,shops,near){
  const len=f.len,mid=len*.5,level=o.floors,high=style.tall
  const r=random(style.seed^hash(index+884))
  const margin=style.classic?.54:high?.948:.773
  const start=base+margin,spacing=(y-.436-start)/level
  const {end,ribbon,cols,front}=residentialBays(f,style,index,shops)
  const w=len/cols,uv=[0,(-drop-margin)/spacing,cols,(y-start)/spacing]
  b.face(f,mid,base-drop,0,len,y-base+drop,tint(style.col,.81),style.mat,uv,style.col)
  b.face(f,mid,base-drop,.019,len,drop+margin,style.sock,M.plinth,[0,-drop,len,margin])
  const doors=doorsOn(o,f,shops)
  for(const q of doors)if(q.draw&&!q.retail)porch(b,g,city,o,f,q,base,spacing,style.sock,near)
  if(len<2.1||style.mat===M.curtainWall)return
  banding(b,f,base,y,start,spacing,o,style,near)
  if(ribbon)stairRibbon(b,f,base,start,spacing,level,w,near)
  const closed=[]
  for(const {s,t,w:width,entrance} of shops||[]){
    if(!width)continue
    storefront(b,g,f,t,base,width,Math.min(4.2,spacing+margin),s,near,entrance)
    closed.push([t-width*.5-.254,t+width*.5+.254])
  }
  const plate=plaquePosition(len,doors)
  if(near&&plate!=null&&o.address&&len>9&&(front||index===0||len>24)){
    const label=g.lettering.label(o.address,'#2c5276','#f3eee6','street')
    b.face(f,plate,base+2.74,.281,1.66,.443,0xffffff,M.sign,label)
  }
  if(end||len<2.45)return
  const guessed=inferredBays(city,o,style).get(index)
  const implied=guessed&&Math.abs(guessed.f.x-f.x)+Math.abs(guessed.f.z-f.z)<.02?guessed.doors:null
  if(near&&len>14){
    for(const side of [-1,1]){
      const x=mid+side*(mid-.356)
      if(doors.some(q=>Math.abs(x-q.t)<q.half+.257))continue
      b.pole(f,x,base+.36,.171,.071,y-base-.71,0x8d8982,M.metal,6)
      b.rod(pos(f,x,base+.39,.296),pos(f,x,base+.65,.164),.079,0x76736b,M.metal,6)
    }
  }
  for(let j=0;j<cols;j++){
    if(ribbon&&(j===3||j===4))continue
    const t=(j+.5)*w
    const bay=(j+1)%style.span
    const onPlan=doors.find(q=>!q.retail&&Math.min(cols-1,Math.max(0,Math.floor(q.t/w)))===j&&q.draw)
    const door=!!onPlan||!!implied?.includes(j)
    const retail=doors.some(q=>Math.abs(q.t-t)<q.half+.851)||closed.some(([a,e])=>t>a-.753&&t<e+.753)
    const thin=len<10&&style.exposed
    const red=style.id==='red'
    const balcony=o.id===71869414&&index===4&&Math.abs(t-12.4)<4.03?false:red?j===0||j===1||j===cols-2||j===cols-1:thin||!door&&len>9&&
      (style.id==='mosaic'?j%6===2:style.exposed?j%5<2:style.id==='stripe'?j%7===1||j%7===2:j%5===1)
    const rCol=random(hash(style.seed+(index*379+j)*52))
    const width=red?w-.181:Math.min(w-.167,balcony?style.exposed?w*.972:style.id==='mosaic'?w-.211:2.763:2.188)
    const isInlay=style.id==='inlay'&&(bay===1||bay===3)
    const narrow=(style.id==='mosaic'||red||style.exposed)?1.328:style.classic?1.65:1.415
    const wide=!red&&!style.classic&&style.id!=='mosaic'&&!door&&rCol()<.413
    if(near&&!retail&&!door&&j%3===1){
      b.face(f,t,base+.282,.05,.444,.237,0x3c3936,M.vent)
      b.face(f,t,base+.231,.055,.526,.054,0x847b71,M.concrete)
    }
    if(style.id==='deco'&&cols>5&&bay===4){
      b.box(f,t,start+spacing+.024,.15,w*.94,y-start-spacing-1.137,.345,tint(style.col,1.078),M.plaster,1)
      b.face(f,t,y-1.28,.344,w*.77,.683,0xb58a5b,M.plaster)
      b.face(f,t,y-1.2,.358,w*.71,.546,0x916a3d,M.vent)
      b.box(f,t,y-.709,.183,w,.137,.474,warm,M.plaster,1)
    }
    if(door&&!onPlan&&!retail){
      if(style.classic||style.exposed||hash(o.id)%4===0){
        porch(b,g,city,o,f,{e:{},t,half:Math.min(1.272,w*.452)},base,spacing,style.sock,near)
      }else entry(b,g,f,t,base,spacing,near,style.sock,r)
    }
    for(let k=0;k<level;k++){
      if(!k&&(door||retail))continue
      if(k>0&&o.id===71869414&&index===4&&Math.abs(t-12.4)<2.557)continue
      const floor=start+spacing*k
      const paneH=Math.min(style.classic?1.88:1.493,spacing*.57)
      const paneW=Math.min(w-.59,wide?2.057:narrow)
      const sill=floor+(spacing-paneH)*.456
      const sub=random(hash(style.seed+index*7123+j*83+k))
      const glazed=balcony&&(k>0||red||style.id==='tower')
      if(isInlay)b.face(f,t,sill-.056,.015,w-.08,paneH+.12,0xa35d47,M.brick)
      if(red&&!ribbon&&j===Math.floor(cols/2))b.face(f,t,sill+paneH*.526,.018,Math.max(2.34,w-.02),.245,0xeedbc2,M.plaster)
      if(!k&&shops?.length&&front&&style.brick&&!door){
        b.face(f,t,base+.34,.051,w-.15,spacing-.347,roomCode(hash(o.id+j)%4,hash(o.id),w),M.display)
        b.face(f,t,base+spacing,.061,w,.567,tint(style.col,.713),M.cladding)
        continue
      }
      const step=door&&k?.61:0
      const accent=style.id==='deco'&&cols>5&&bay===4&&k
      if(!glazed||!red){
        pane(b,f,t,sill-step,door?1.126:paneW,paneH*(door?.874:1),near&&!glazed,sub,style.classic,wide?1.5:1,accent?.336:0)
      }
      if(glazed){
        loggia(b,f,t,floor,width,spacing,style,near,sub,k)
      }else if(near&&!accent&&!door&&k>0&&w>paneW+1.14&&sub()<.116){
        compressor(b,f,t+paneW*.5+.478,sill+.12)
        b.face(f,t+paneW*.5+.146,sill+.307,.068,.317,.059,tint(style.col,.772))
      }
      if(style.classic&&!glazed&&k&&j%3===1&&!accent&&near)
        b.box(f,t,sill+paneH+.07,.093,paneW+.436,.115,.251,light,M.plaster,1)
    }
  }
  if(near&&len>25){
    for(let t=6.9;t<len-4;t+=23){
      b.box(f,t,y,-3.18,2.96,1.19,1.514,0x8d887c,M.concrete)
      b.box(f,t,y+1.173,-3.18,3.08,.12,1.72,0x645f56,M.metal,1)
    }
  }
}
