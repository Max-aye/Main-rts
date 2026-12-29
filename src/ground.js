import {setts} from './stele.js'
import {stationPaving} from './station-frame.js'
export {distant} from './ridges.js'
import {bankTexture,localBanks,waterInMask} from './bank.js'
import {shoreTile,paintQuay} from './quay-profile.js'
import {sections} from './tracks.js'
import {paintLanes} from './paint.js'
import {RoadProfile} from './road-profile.js'
import {paintApproaches} from './approaches.js'
import {paintYard} from './garage-plan.js'
import {platformPaint} from './platform.js'
import {doorPaint} from './porch.js'
import {residence,yardPaint} from './yards.js'
import {inks,paths,carriageway,loose,readHabitat,plantingInk} from './surface.js'
import {gateApron} from './gagarin.js'
import {gardenPaint} from './garden.js'
import {waterfront,promenadeMask} from './quayside.js'
import {parkingPaint} from './centre.js'
import * as T from 'three'
import {Batch} from './mesh.js'
import {crossings,paintCrosswalk} from './crossings.js'
import {clamp} from './geo.js'

export const SIZE=192, HALF=SIZE/2
function track(p,close){
  const path=new Path2D()
  path.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)path.lineTo(p[i],p[i+1])
  if(close)path.closePath()
  return path
}
export function shapePath(o){
  if(o.path)return o.path
  if(o.p)return o.path=track(o.p,false)
  const path=new Path2D()
  for(const r of o.rings)path.addPath(track(r,true))
  return o.path=path
}
function stroke(c,o,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(shapePath(o))
}
function fill(c,o,color){
  c.fillStyle=color;c.fill(shapePath(o),'evenodd')
}
function canvas(size,x,z,pad=0,read=true){
  const el=document.createElement('canvas')
  el.width=el.height=size+2*pad
  const c=el.getContext('2d',{alpha:false,willReadFrequently:read})
  c.lineCap=c.lineJoin='round'
  c.translate(size/2+pad,size/2+pad)
  c.scale(size/SIZE,size/SIZE);c.translate(-x,-z)
  return c
}
function detachCanvas(t){
  const source=t.image
  // The byte masks used for planting, audio and walking were copied while
  // drawing the tile. The full raster only has to live until the GPU upload.
  t.image={width:source.width,height:source.height}
  source.width=1;source.height=1
  t.onUpdate=null
}
function tex(canvas,anisotropy=1){
  const t=new T.CanvasTexture(canvas)
  t.onUpdate=detachCanvas
  t.flipY=false;t.anisotropy=anisotropy
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter
  return t
}
export function tileData(city,x,z){
  return {x,z,crossings:crossings(city).grid.query(x,z,HALF+24),areas:city.areas.query(x,z,HALF+11),buildings:city.buildings.query(x,z,HALF+17),
    lines:city.lines.query(x,z,HALF+22),props:city.props.query(x,z,HALF+18)}
}
function drawMask(city,data,size,pad,relief){
  const {x,z,areas,buildings,lines}=data
  const c=canvas(size,x,z,pad)
  promenadeMask(c,inks,x,z)
  for(const kind of ['hard','park','plaza','grass','pitch','play','sand','forest','parking']){
    for(const o of areas)if(o.type===kind){
      const cover=o.tags?.surface
      let code=o.id===-5609401?'#00ff70':plantingInk(o,inks[kind])
      if(cover==='gravel'||cover==='fine_gravel')code=inks.aggregate
      if(cover==='paving_stones')code=inks.pavers
      if(cover==='paved'||cover==='concrete:plates')code=inks.plaza
      if(cover==='concrete'||cover==='concrete:lanes')code=inks.sidewalk
      if(cover==='sand')code=inks.sand
      if(cover==='asphalt')code=kind==='parking'?inks.parking:inks.darkWalk
      if(cover==='grass'||cover==='artificial_turf')code=plantingInk(o,inks.grass)
      fill(c,o,code)
    }
  }
  function paved(X,Z,w,h,ang,color=inks.plaza){
    if(Math.abs(x-X)>HALF+w+h||Math.abs(z-Z)>HALF+h+w)return
    c.save();c.translate(X,Z);c.rotate(ang);c.fillStyle=color;c.fillRect(-w/2,-h/2,w,h);c.restore()
  }
  paved(726.35,253.4,40.5,15.38,-1.85,inks.pavers)
  paved(4324,-3216,51,60,0)
  paved(1045,2325,76,41,-.74)
  paved(1018,2307,44,41,-.74)
  paved(1003,2304,21,24,-.74)
  paved(1129,2288,177,7,-.693,inks.pavers)
  paved(1195.6,919,13.8,53,-.279,inks.pavers)
  paved(34.8,120.8,104.7,12.88,-1.827,inks.pavers)
  paved(-36,52,80,11,-.732,inks.sidewalk)
  paved(2.2,46.6,31.8,11.3,.838,inks.pavers)
  paved(-37.1,8.5,75,7.8,-.733,inks.pavers)
  paintQuay(c,x,z,inks)
  for(const b of buildings){
    if(b.type==='shed'||b.type==='house'||b.type==='tank')continue
    const retail=b.type==='shop'||b.stores
    stroke(c,b,retail?inks.sidewalk:inks.gravel,retail?6.6:1.75)
    fill(c,b,inks.sidewalk)
  }
  for(const l of lines)if(waterfront(l))stroke(c,l,l.tags.barrier==='fence'?inks.darkWalk:inks.pavers,l.tags.barrier==='fence'?6.62:2.81)
  for(const l of lines)if(l.k>=3&&l.k<=6&&!loose(l)&&!['no','none','separate'].includes(l.tags?.sidewalk)){
    const major=l.k>3
    if(major||l.flags&32)stroke(c,l,l.k>4?inks.sidewalk:inks.darkWalk,l.w+(major?4.8:3.05))
    else stroke(c,l,inks.verge,l.w+.87)
  }
  if(size>=512)for(const o of buildings){
    if(residence(o))yardPaint(c,city,o)
    if(o.annex==='garage')paintYard(c,city,o,inks)
    if(o.entries)doorPaint(c,city,o,inks)
    else if(o.type==='block')paintApproaches(c,city,o,inks)
  }
  for(const l of lines){
    if(l.k<=6&&!(l.flags&2)&&(l.k===0||loose(l))){
      const quay=l.box[0]>520&&l.box[2]<1610&&l.box[1]>1980&&l.box[3]<2710
      paths(c,l,shapePath(l),quay)
    }
    if(l.k===7&&!l.elevated)for(const run of sections(city,l))stroke(c,run,run.paved?inks.road:inks.aggregate,l.w+.42)
  }
  stationPaving(c,data,inks,fill)
  if(size>=512)for(const q of data.crossings){
    if(!q.tactile&&!q.table)continue
    c.save();c.translate(q.x,q.z);c.transform(q.u,q.v,-q.v,q.u,0,0)
    c.fillStyle=inks.darkWalk
    for(const s of [-1,1]){
      const d=q.width*.5*s
      c.fillRect(-1.912,d-.43*s,3.824,s*2.559)
    }
    c.restore()
  }
  setts(c,x,z)
  gardenPaint(c,inks,x,z)
  gateApron(c,inks,x,z)
  platformPaint(c,city,data,inks)
  for(const l of lines)if(l.k>=2&&l.k<=6&&!loose(l)||l.k===9)carriageway(c,l,shapePath(l),x,z,size,relief)
  parkingPaint(c,inks,x,z)
  if(size>=512){
    for(const l of lines)if(l.name&&l.w>=4.2&&l.k>=3&&l.k<=6&&l.lanes>=2&&!loose(l))paintLanes(c,l,x,z,size)
    for(const q of data.crossings)paintCrosswalk(c,q,inks)
    for(const o of areas)if(o.type==='parking'){
      const [x0,z0,x1,z1]=o.box
      if(x1-x0>215||z1-z0>185)continue
      c.save();c.clip(shapePath(o),'evenodd');c.fillStyle='#ff00c1'
      for(let i=x0+1;i<x1;i+=2.68)for(let j=z0+1;j<z1;j+=13)c.fillRect(i,j,.102,5.1)
      c.restore()
    }
  }
  for(const a of areas)if(a.type==='water')fill(c,a,a.name==='Амур'&&shoreTile(x,z)?'#1000ff':inks.water)
  for(const l of lines)if(l.k===8)stroke(c,l,inks.water,l.w)
  for(const l of lines)if(l.flags&1&&!l.elevated)stroke(c,l,l.k<=1?inks.sidewalk:inks.road,l.w)
  return c
}
function drawAO(city,data,size,pad){
  const {x,z,buildings,lines,props}=data
  const c=canvas(size,x,z,pad)
  c.fillStyle='#fff';c.fillRect(x-110,z-110,220,220)
  for(const l of lines){
    if(l.k===7&&!l.elevated)for(const run of sections(city,l))if(!run.paved){
      stroke(c,run,'#07030017',3.423)
      stroke(c,run,'#07030027',2.296)
    }
    if(l.k===11)stroke(c,l,'#00000026',.62)
    if(l.k<2||l.k>6)continue
    // Verge grime and tyre tracks.
    stroke(c,l,'#0000002a',l.w+.25)
    stroke(c,l,'#e7e7e7',l.w-.33)
    stroke(c,l,'#fafafa',l.w-.98)
  }
  for(const o of buildings){
    const scale=clamp(o.h/6,.53,1.35)
    stroke(c,o,'#00000011',scale*12)
    stroke(c,o,'#00000012',scale*7)
    stroke(c,o,'#00000019',scale*3.4)
    stroke(c,o,'#00000030',scale*1.65)
    stroke(c,o,'#00000048',.6)
    fill(c,o,'#666')
    for(const gate of o.portals||[])for(const surface of gate.ceilings)fill(c,surface,'#999')
  }
  for(const p of props)if(p.type!=='bus_stop')spot(c,p.x,p.z,.8,.67,.53)
  for(const f of data.platforms){
    const ang=Math.atan2(f.v,f.u)
    if(f.canopy)spot(c,f.x,f.z,3.8,1.77,.57,ang)
    if(f.bench)spot(c,f.x,f.z,1.55,.97,.45,ang)
  }
  return c
}
export function spot(c,x,z,w,d,a,rotation=0){
  c.save()
  c.translate(x,z);c.rotate(rotation);c.scale(w,d)
  const g=c.createRadialGradient(0,0,.1,0,0,1)
  g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
function gridGeometry(city,x,z,step,pad,size){
  const s=SIZE/step,n=s+1
  const b=new Batch()
  for(let j=0;j<=s;j++)for(let i=0;i<=s;i++){
    const X=x-HALF+i*step,Z=z-HALF+j*step,y=city.height(X,Z)
    const normal=[(city.height(X-2,Z)-city.height(X+2,Z))*.25,1,(city.height(X,Z-2)-city.height(X,Z+2))*.25]
    const tint=(Math.round(city.vegetation(X,Z)*255)<<16)|(Math.round(city.vegetation(X,Z,true)*255)<<8)|204
    b.vertex([X,y,Z],normal,tint,city.waterCycle(X,Z),(pad+i/s*size)/(size+2*pad),(pad+j/s*size)/(size+2*pad))
    if(i>0&&j>0){const k=j*n+i;b.i.push(k-n-1,k-1,k,k-n-1,k,k-n)}
  }
  return b.geometry()
}
export function makeGround(city,graphics,data,lod,onMask){
  const {x,z}=data,size=lod===0?graphics.quality.ground:lod===1?512:128,pad=size/128
  const stamps=lod===0?[]:undefined
  const ca=drawMask(city,data,size,pad,stamps)
  const quay=lod<2&&shoreTile(x,z)
  const profile=stamps?.length||quay?new RoadProfile(x,z,graphics.qualityIndex?8:4):null
  if(profile){
    for(const scar of stamps||[])profile.stamp(ca,size,pad,scar)
    profile.mount(city)
  }
  const s=lod===0?512:lod===1?256:128
  const ao=drawAO(city,data,s,s/128)
  const read=canvas(192,x,z,0,true)
  read.setTransform(1,0,0,1,0,0)
  read.drawImage(ca.canvas,pad,pad,size,size,0,0,SIZE,SIZE)
  const mask=read.getImageData(0,0,SIZE,SIZE).data
  const pixel=(X,Z)=>{
    const i=Math.floor(X-x+HALF),j=Math.floor(Z-z+HALF)
    if(i<0||i>=SIZE||j<0||j>=SIZE)return -1
    const k=(i+j*SIZE)*4
    return mask[k]*65536+mask[k+1]*256+mask[k+2]
  }
  let soil=null
  if(lod===0){
    soil=new Uint8Array(SIZE*SIZE)
    for(let i=0;i<soil.length;i++){
      const n=i*4
      if(mask[n]>2||mask[n+1]>2||mask[n+2]>35)continue
      const u=i%SIZE,v=Math.floor(i/SIZE),a=x-HALF+u,b=z-HALF+v
      soil[i]=mask[n+2]>12||city.getCover(a,b)===10?2:1
    }
  }
  const habitat=lod===0?readHabitat(ca.canvas,pad,size):null
  const banks=lod<2||shoreTile(x,z)?localBanks(data):null
  onMask?.(pixel,ao,soil,habitat,banks)
  const t1=tex(ca.canvas,graphics.cpu?1:lod===0?8:2)
  const t2=banks?bankTexture(ao,x,z,s,banks,graphics.cpu?1:2):tex(ao.canvas,graphics.cpu?1:2)
  const geom=quay||profile?.surface.size?profile.geometry(city,pad,size,quay):gridGeometry(city,x,z,lod===0?8:16,pad,size)
  const wet=!!banks||waterInMask(mask)
  const mesh=new T.Mesh(geom,graphics.terrain(t1,t2,wet))
  mesh.matrixAutoUpdate=false
  mesh.renderOrder=1
  mesh.userData.roadRelief=profile
  mesh.userData.banks=banks
  mesh.userData.release=()=>{profile?.remove(city);geom.dispose();mesh.material.dispose();t1.dispose();t2.dispose()}
  return mesh
}
