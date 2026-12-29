import * as T from 'three'
import {hash} from './geo.js'

export const groveSize=192
// Half-open cells, exactly 18 x 18 Sentinel samples at the native scale.
// The high nibble is a seasonal woody cover estimate, the low nibble
// describes summer biomass. Exclude pixels marked as permanent water.
export function groveAt(city,i,j){
  const [west,north]=city.bounds
  const {cover,cx,cz,coverScale}=city
  const cx0=i*groveSize,cz0=j*groveSize
  const u=Math.round((cx0-96-west)*coverScale)
  const v=Math.round((cz0-96-north)*coverScale)
  const size=Math.round(groveSize*coverScale)
  const pitch=1/coverScale
  if(u>=cx||v>=cz||u+size<=0||v+size<=0)return null
  const data=[]
  let low=Infinity,high=-Infinity
  for(let b=0;b<size;b++)for(let a=0;a<size;a++){
    const U=u+a,V=v+b
    if(U<0||V<0||U>=cx||V>=cz)continue
    const slot=U+V*cx
    const id=cover[slot]
    const wood=id>>4,green=id&15
    if(id===255||wood<1||green<3)continue
    const e=hash(slot*29+19)
    const threshold=Math.min(251,wood*22+green*2-19)
    if((e&255)>threshold)continue
    const X=west+(U+.5+.547*(((e>>8)&255)/255-.5))*pitch
    const Z=north+(V+.5+.547*(((e>>16)&255)/255-.5))*pitch
    const choice=hash(slot*997+8341),canopy=wood/12
    const climate=hash((U>>4)*97513+(V>>4)*5729)&255
    const n=(choice&255)/255
    const type=canopy>.66&&climate>183&&n>.721?3:n>.811?2:n>.562?1:0
    const spread=(.594+canopy*.629)*(.845+((choice>>8)&255)*.00114)
    // 7 bits per dimension (16 cm steps), 2 for the foliage group, 8
    // for the value and aspect. All fields are exact in a highp float.
    const height=clamp7(13.2*spread/.16)
    const width=clamp7(14.63*spread*(.813+.00207*((choice>>16)&255))/.16)
    const value=(e>>>24)
    const packing=width+(height<<7)+(type<<14)+(value<<16)
    const Y=city.height(X,Z)
    low=Math.min(low,Y);high=Math.max(high,Y)
    data.push(X,Y,Z,packing)
  }
  if(!data.length)return null
  const rect=new T.Box3(new T.Vector3(cx0-112,low-4,cz0-112),new T.Vector3(cx0+112,high+24,cz0+112))
  return {x:cx0,z:cz0,rect,data:new Float32Array(data),d:0}
}
function clamp7(v){return Math.min(127,Math.round(v))}

export function groveTile(city,i,j,span){
  const groups=[]
  for(let b=0;b<span;b++)for(let a=0;a<span;a++){
    const group=groveAt(city,i*span+a,j*span+b)
    if(group)groups.push(group)
  }
  return groups
}
