import {inferredBays} from './door-sides.js'
import {simpleEntry,simpleBay} from './yardside.js'
import {elevationMaterial} from './masonry.js'
import {outbuilding} from './outbuilding.js'
import {garages} from './garage.js'
import {october} from './october.js'
import {porch,doorsOn,plaquePosition} from './porch.js'
import {residence} from './yards.js'
import {cottage} from './cottages.js'
import {pitchRoof,ridgeAxis} from './roofing.js'
import {housingProfile,housingWall} from './housing.js'
import earcut from 'earcut'
import {apartmentStyle,rooftop,pilasters,glazedBalcony,compressor} from './avenue.js'
import {displayShape,frontage} from './frontage.js'
import {edge,area,along,random,hash} from './geo.js'
import {M,tint,rgb} from './mesh.js'
import {storefront,roomCode} from './retail.js'

const plaster=[0xe9cc9e,0xd4c0ac,0xe5ccac,0xe1c38d,0xc3cbbd,0xd6ae92,0xbcc5bb,0xe8cda2,0xdfd5c9,0xc8bcad]
const panels=[0xc9c3b9,0xc8c9c4,0xd1beb1,0xc8bcac,0xc1b9a2,0xc0c0b9,0xb2aca0]
const siding=[0xa28a68,0x899e9a,0xb1a78f,0xcdc0a1,0x98b1b2,0x948677,0x826b57,0xa78a6f]
const roofs=[0x675957,0x626260,0x7f7873,0x87615b,0x6a6b63,0x777071,0x67696b,0x4e5e5f]
const plinth=[0x736662,0x716254,0x7d7773,0x866f60,0x825c52,0x7c7169]
const accent=[0x96604b,0xa89b81,0xa69e8e,0x788e89,0x988b82,0x7b827f]
const white=0xeedfc8
const select=(a,r)=>a[Math.floor(r()*a.length)]
export function roofSurface(b,rings,y,color,material=M.roof){
  const pts=[],holes=[]
  for(let i=0;i<rings.length;i++){
    if(i)holes.push(pts.length/2)
    for(const n of rings[i])pts.push(n)
  }
  const idx=earcut(pts,holes,2),start=b.count
  for(let i=0;i<pts.length;i+=2)b.vertex([pts[i],y,pts[i+1]],[0,1,0],color,material)
  for(const n of idx)b.i.push(start+n)
}
export function ordinaryWindow(b,f,x,y,w,h,r,detail,style=0,arch=false) {
  const salt=0x203040+(r()*0x85909b|0)
  if(detail===0){
    b.face(f,x,y-.1,.033,w+.31,h+.25,0x635a50,arch?M.arch:0)
    if(!arch){
      b.face(f,x,y-.038,.047,w+.145,h+.12,0xe4ddca)
      b.box(f,x,y-.115,.12,w+.32,.105,.32,0xc1b9ac,M.concrete,1)
      if(style){
        b.box(f,x-w*.5-.104,y-.05,.069,.15,h+.12,.145,white,1,1)
        b.box(f,x+w*.5+.104,y-.05,.069,.15,h+.12,.145,white,1,1)
        b.box(f,x,y+h+.066,.102,w+.48,.19,.248,white,M.plaster,1)
      }
    }
  }
  b.face(f,x,y,detail===0?.062:.047,w,h,salt,arch?M.arch:M.window)
}
function balcony(b,f,x,y,w,h,style,col,r,lod){
  const depth=style?.85:1.04
  b.box(f,x,y-.07,depth*.5,w+.08,.18,depth,0xaea698,M.concrete,1)
  const decor=style?0x4f4239:col
  b.box(f,x,y+.14,depth-.04,w,.88,.075,decor,style?M.rail:M.panel,1)
  if(!style&&r()>.49){
    const glassH=h*.66
    b.face(f,x,y+.99,depth-.063,w-.08,glassH,0x657377,M.window)
    b.box(f,x,y+.98+glassH,depth*.5,w,.09,depth,col,M.plaster,1)
  }
  if(lod===0){
    for(const side of [-1,1]){
      b.box(f,x+side*(w*.5-.034),y+.1,depth*.5,.065,.88,depth,decor,M.metal)
    }
    b.box(f,x,y+.995,depth,w+.1,.068,.13,style?0x433934:0x938983,M.rail,1)
    if(style)for(let k=-3;k<=3;k++)b.face(f,x+k*w/7,y+.16,depth+.003,.038,.8,0x907975,M.metal)
  }
}
function basicEntry(b,f,x,y,h,c){
  const doorH=Math.min(h-.25,2.38)
  b.box(f,x,y-.15,.24,1.94,doorH+.24,.53,c,M.concrete,1)
  b.face(f,x,y+.04,.51,1.55,doorH-.04,0x343b39,M.door)
  b.face(f,x+.41,y+1.19,.535,.115,.22,0xa5adab,M.metal)
  b.face(f,x-.44,y+1.38,.535,.38,.32,0x607575,M.glass)
  b.box(f,x,y+doorH+.1,.92,2.65,.18,1.88,0x837b70,M.concrete,1)
  b.box(f,x,y-.35,.77,2.34,.52,1.5,0xa89f91,M.concrete,5)
}
function chooseMaterial(o,r){
  const type=o.type
  const vintage=type==='block'&&o.floors<=5&&(o.floors===4||o.floors===3||Math.abs(o.x)<440&&Math.abs(o.z)<1200)
  const panel=!vintage&&type==='block'&&o.floors>=5
  let mat=panel?M.panel:M.plaster,col=select(panel?panels:plaster,r)
  if(type==='plant'||type==='misc'){
    mat=r()>.5?M.concrete:M.whiteBrick;col=select(panels,r)
  }
  if(type==='house'||type==='shed'){
    mat=type==='shed'?M.cladding:M.log;col=select(siding,r)
  }
  if(type==='shop')mat=M.cladding
  if(o.mat==='brick'||(type==='block'&&!vintage&&r()<.23)||type==='civic'&&r()<.48){
    mat=r()<.66?M.whiteBrick:M.brick;col=mat===M.brick?0xb27961:0xc9bca5
  }
  if(o.mat==='wood')mat=M.log
  if(o.color)col=rgb(o.color)
  if(o.id===-8510487){col=0xe3bd79;mat=M.plaster}
  if(apartmentStyle(o.id))col=apartmentStyle(o.id).color
  return {mat:elevationMaterial(o,mat),col,vintage,panel}
}
export function facadePalette(o,rnd=random(o.id)){
  const material=chooseMaterial(o,rnd)
  const roof=o.roofColor?rgb(o.roofColor):select(roofs,rnd)
  return {...material,roof}
}
export function building(b,g,city,o,lod){
  o=displayShape(o)
  if(o.annex==='garage'&&!o.portals&&!o.base&&o.floors<3&&!o.stores?.length&&!o.entries&&(!o.roof||o.roof==='flat')){
    garages(b,city,o,lod);return
  }
  if(residence(o)&&cottage(b,g,city,o,lod))return
  if(o.type==='shed'&&outbuilding(b,city,o,lod,roofSurface))return
  const signs=o.stores?frontage(o).sides:null
  const rnd=random(o.id)
  const ground=city.height(o.x,o.z)
  const p=o.rings[0],base=ground+o.base,H=o.h-o.base
  if(H<.35)return
  const {mat,col,vintage,panel,roof}=facadePalette(o,rnd)
  const deco=apartmentStyle(o.id)
  const residential=!deco&&housingProfile(o)
  const foundation=deco?.base||select(plinth,rnd),contrast=select(accent,rnd)
  const detached=o.type==='house',shed=o.type==='shed',factory=o.type==='plant'
  const highRoof=['hipped','gabled','half-hipped','pyramidal','mansard'].includes(o.roof)||(detached||vintage)&&o.roof!=='flat'
  const dy=highRoof?o.rise||Math.min(2.65,Math.max(1.05,H*.24)):0
  const height=Math.max(2,H-o.rise)
  const y=base+height
  const floorH=height/o.floors, groundLvl=base+.05
  if(o.type==='tank'){
    b.column(o.x,base-.5,o.z,(o.box[2]-o.box[0])*.5,H+.5,0x9b9790,M.metal,12)
    return
  }
  if(o.type==='canopy'){
    if(lod<2)for(let j=0;j<p.length;j+=2)b.column(p[j],base-.5,p[j+1],.13,H+.5,0x99978c,M.metal,5)
    roofSurface(b,o.rings,y,roof);return
  }
  const hip=o.roof==='half-hipped'?2:o.roof==='gabled'?0:vintage||['pyramidal','hipped','mansard'].includes(o.roof)?1:0
  const ridge=highRoof?ridgeAxis(p,o.tags?.['roof:orientation']==='across'):null
  const profile={roof,hip,wall:col,trim:foundation,side:mat,mat:o.tags?.['roof:material']==='eternit'?M.slate:M.tin,attic:detached,stove:detached}
  if(!highRoof||!pitchRoof(b,o,y,dy,profile,lod,ridge))roofSurface(b,o.rings,y,roof)
  let signPlaced=false
  for(const ring of o.rings){
    const sign=area(ring)>0?-1:1
    for(let i=0;i<ring.length/2;i++){
      const f=edge(ring,i,ring===p?sign:-sign),len=f.len,mid=len*.5
      if(len<.1)continue
      const drop=o.base?.0:Math.max(.84,ground-Math.min(city.height(f.x,f.z),city.height(...along(f,len)))+.45)
      const cols=Math.floor(len/(detached?2.45:factory?5.3:3.26))
      const blank=shed||len<(detached?2.4:3.15)||cols===0||panel&&len<14&&o.floors>5
      const uv=[0,lod>=2?0:-drop/floorH,Math.max(1,cols),o.floors]
      if(lod>=2){
        b.face(f,mid,base-drop,0,len,height+drop,residential?.col||col,blank?mat:M.far,uv)
        continue
      }
      if(o.id===-8510487&&ring===p&&(i===4||i===5)){
        october(b,g,city,o,f,i,base,drop,signs?.get(i),lod===0)
        continue
      }
      if(residential){
        housingWall(b,g,city,o,f,residential,i,base,y,drop,ring===p&&signs?.get(i)||null,lod===0)
        continue
      }
      b.face(f,mid,base-drop,0,len,height+drop,tint(col,.83),mat,uv,col)
      b.face(f,mid,base-drop,.019,len,drop+(detached||shed?.39:.67),foundation,M.plinth,[0,-drop,len,detached||shed?.39:.67])
      const avenue=deco&&ring===p&&i===deco.side&&len>=22
      if(avenue){
        b.face(f,mid,base+.559,.022,len,floorH-.54,0xede8e1,M.plaster)
        rooftop(b,f,y,deco,lod===0)
      }
      if(!avenue&&lod===0&&!shed&&len>3)b.box(f,mid,y-.24,.104,len+.19,.245,.37,vintage?white:roof,M.concrete,1)
      else if(!avenue)b.face(f,mid,y-.25,.024,len,.25,roof)
      const doors=doorsOn(o,f,ring===p&&signs?.get(i))
      for(const q of doors)if(q.draw&&!q.retail)porch(b,g,city,o,f,q,base,floorH,foundation,lod===0)
      if(shed){
        if(!doors.length&&len>3&&len<32&&i%2===0&&lod===0){
          const n=Math.max(1,Math.floor(len/3.2))
          for(let j=0;j<n;j++){
            const t=(j+.5)*len/n
            b.face(f,t,groundLvl,.045,2.58,2.26,contrast,M.cladding)
            b.face(f,t,groundLvl,.055,.04,2.25,0x464443)
          }
        }
        continue
      }
      if(blank&&!(ring===p&&signs?.has(i)))continue
      const step=len/cols
      if(vintage&&len>6){
        b.box(f,mid,base+floorH+.1,.057,len+.11,.15,.22,white,0,1)
        b.face(f,.19,base+.5,.043,.367,height-.73,white)
        b.face(f,len-.19,base+.5,.043,.367,height-.73,white)
      }
      if(lod===0&&len>9){
        if(doors.every(q=>Math.abs(.45-q.t)>q.half+.196))b.pole(f,.45,base,.173,.066,height-.21,0x958877,M.metal,6)
        if(len>24&&doors.every(q=>Math.abs(len-.45-q.t)>q.half+.196))b.pole(f,len-.45,base,.173,.066,height-.21,0xa29d91,M.metal,6)
      }
      const active=doors.map(({t,half})=>[t-half-.139,t+half+.139])
      if(ring===p&&signs?.has(i)){
        for(const {s,t,w,entrance} of signs.get(i)){
          if(!w)continue
          storefront(b,g,f,t,base,w,Math.max(3,floorH),s,lod===0,entrance)
          active.push([t-w*.5-.32,t+w*.5])
        }
      }
      const implied=o.type==='block'&&ring===p?inferredBays(city,o,residential).get(i)?.doors:null
      const hasEntry=o.type!=='block'&&ring===p&&simpleEntry(o,i,len,active.length)
      const at=plaquePosition(len,doors)
      if(lod===0&&at!=null&&o.address&&len>=8&&ring===p&&(!signPlaced||len>25)){
        const t=at
        const plaque=g.lettering.label(o.address,'#294f7b','#f2f4ea','street')
        b.face(f,t,groundLvl+2.55,.138,1.47,.38,0xffffff,M.sign,plaque)
        signPlaced=true
      }
      for(let j=0;j<cols;j++){
        const t=(j+.5)*step
        const enter=implied?.includes(j)||hasEntry&&simpleBay(cols,j)
        const period=avenue?Math.round(cols/deco.steps):1
        const stack=avenue&&j%period===1
        if(stack)pilasters(b,f,base,height,t,step,lod===0)
        const gallery=avenue?j%period>=period-2:!detached&&!factory&&o.type==='block'&&cols>2&&j%4===(vintage?1:2)
        for(let k=0;k<o.floors;k++){
          const y0=base+k*floorH
          if(!k&&enter){
            if(o.type==='block')porch(b,g,city,o,f,{e:{},t,half:1.266},base,floorH,foundation,lod===0)
            else basicEntry(b,f,t,y0,floorH,foundation)
            continue
          }
          if(!k&&active.some(([a,e])=>t>a-.78&&t<e+.78))continue
          if(mat===M.curtainWall)continue
          const hh=Math.min(floorH*.61,detached?1.44:factory?2.4:1.84)
          const w=Math.min(step*.68,detached?1.32:factory?3.5:panel?2.04:1.68)
          const y1=y0+(floorH-hh)*.59+(k===0?.18:0)
          if(factory&&k===0&&j%4===0){
            b.face(f,t,base,.034,Math.min(step*.8,4.2),Math.min(4.05,floorH*.84),contrast,M.cladding);continue
          }
          if(o.type==='shop'&&k===0)b.face(f,t,y0+.37,.03,step*.91,floorH*.69,roomCode(hash(o.id)%4,hash(o.id+j),step),M.display)
          else if(avenue&&!k){
            const ww=step*.65
            b.box(f,t,y0+.571,.055,ww+.244,2.213,.16,0xe5e2d7,M.plaster,1)
            b.face(f,t,y0+.652,.14,ww,2.062,roomCode(hash(o.id+j)%4,hash(o.id),ww),M.display)
            b.face(f,t,y0+2.35,.159,ww,.056,0xe7e5df)
            b.box(f,t,y0+.586,.164,ww+.23,.088,.368,0x989289,M.concrete,1)
          }else ordinaryWindow(b,f,t,y1,stack?w*.72:w,hh,rnd,lod,vintage&&!avenue&&j%3===0)
          if(k>1&&gallery&&avenue)glazedBalcony(b,f,t,y0+.052,Math.min(2.42,step*.76),floorH,lod===0,rnd)
          else if(k>0&&gallery&&!avenue&&floorH>2.65)balcony(b,f,t,y0+.1,Math.min(2.85,step*.89),floorH,vintage,contrast,rnd,lod)
          else if(lod===0&&rnd()<(avenue?.17:.072)&&k>0&&!stack){
            compressor(b,f,t+w*.5+.422,y1+.023)
          }
        }
      }
      if(lod===0&&len>24&&ring===p&&!highRoof)b.box(f,mid,y-.1,-3,3.8,1.67,2.36,contrast,M.concrete)
    }
  }
}
