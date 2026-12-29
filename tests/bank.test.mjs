import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localBanks,bankField,bankStride} from '../src/bank.js'

test('shoreline fields point to dry ground for either ring orientation and islands',()=>{
 const lake={type:'water',id:130,rings:[[0,0,180,0,180,170,0,170],[21,42,21,66,56,66,56,42]]}
 for(const water of [lake,{...lake,rings:lake.rings.map(r=>{
   const out=[]
   for(let j=r.length-2;j>=0;j-=2)out.push(r[j],r[j+1])
   return out
 })}]){
   const [q]=localBanks({x:0,z:0,areas:[water],lines:[]})
   for(let i=0;i<q.length;i+=bankStride){
     const x=q[i],z=q[i+1],u=q[i+2],v=q[i+3]
     if(x===0&&z===0)assert.ok(v>0)
     if(x===21&&z===42)assert.ok(u>0)
   }
 }
})
test('metrical bank field agrees across tile edges and preserves contact and light masks',()=>{
 const lake={type:'water',id:56,rings:[[0,0,240,40,261,-60,14,-60]]}
 const data=(x)=>{
   const banks=localBanks({x,z:0,areas:[lake],lines:[]})
   const n=197,pixel=new Uint8Array(4*n*n).fill(255)
   bankField(pixel,n,x,0,1,banks)
   for(let k=0;k<pixel.length;k++)if((k&3)!==3)assert.equal(pixel[k],255)
   return (X,Z)=>pixel[((Z+98)*n+X-x+98)*4+3]
 }
 const a=data(0),b=data(192)
 for(let z=8;z<=24;z++)for(let x=94;x<=98;x++)assert.equal(a(x,z),b(x,z))
 assert.equal(a(96,16),0)
 assert.ok(Math.abs(a(96,18)*.03-1.973)<.015)
 assert.equal(a(96,61),255)
})

import {waterInMask} from '../src/bank.js'
test('the terrain shader uses actual water pixels and does not mistake sand or lane paint for water',()=>{
 const mask=new Uint8ClampedArray([0,0,187,255,255,0,255,255,0,255,219,255,0,0,0,255])
 assert.equal(waterInMask(mask),false)
 mask.set([16,0,255,255],12)
 assert.equal(waterInMask(mask),true)
})
