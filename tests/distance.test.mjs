import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {area} from '../src/geo.js'
import {CrownSheet,crownStyle} from '../src/crown-sheet.js'
import {DistantTrees} from '../src/distant-trees.js'
import {groveAt} from '../src/grove-grid.js'
import {shadowOutline} from '../src/valley-map.js'

function canopy(value){
 return {bounds:[-96,-96,96,96],cx:18,cz:18,cover:new Uint8Array(324).fill(value),coverScale:3/32,height:(x,z)=>15+x*.1+z*.01}
}
test('only woody Sentinel cells grow a distant canopy, with stable species and world altitude',()=>{
 for(const v of [0,255,15,192,194])assert.equal(groveAt(canopy(v),0,0),null)
 const city=canopy(207),item=groveAt(city,0,0)
 assert.equal(groveAt(city,-1,0),null)
 assert.equal(groveAt(city,0,1),null)
 assert.ok(item.data.length>300*4)
 assert.deepEqual(item.data,groveAt(city,0,0).data)
 for(let i=0;i<item.data.length;i+=4){
  const [x,y,z,packing]=item.data.subarray(i,i+4)
  assert.ok(Math.abs(city.height(x,z)-y)<.00001)
  assert.ok(item.rect.containsPoint(new T.Vector3(x,y,z)))
  assert.ok((packing&127)>0&&((packing>>7)&127)>0&&packing<16777216)
 }
})
test('streamed grove texture stays resident during small movements',()=>{
 const g={scene:new T.Scene(),qualityIndex:0,quality:{radius:128}}
 const trees=new DistantTrees(canopy(207),g)
 trees.limit=1800
 trees.add(0,0,1,'0:0')
 const cam=new T.PerspectiveCamera(54,1.66,.25,4000)
 cam.position.set(0,128,375)
 cam.lookAt(0,15,0);cam.updateMatrixWorld()
 trees.focus(cam,110)
 assert.ok(trees.count>300)
 const texture=trees.mesh.material.uniforms.grovePixels.value
 const version=texture.version
 cam.position.x+=1;cam.updateMatrixWorld()
 trees.focus(cam,110)
 assert.equal(texture.version,version)
 assert.equal(trees.mesh.geometry.drawRange.count,trees.count*6)
 cam.lookAt(0,15,800);cam.updateMatrixWorld()
 trees.focus(cam,110)
 assert.equal(trees.count,0)
 trees.clear()
 assert.equal(trees.mesh.visible,false)
 assert.equal(trees.mesh.geometry.drawRange.count,0)
})
test('crown sheet keeps scale, species, tone and parity at float32 precision',()=>{
 const t={x:1700,y:34,z:10749.5,k:3,a:3.14,pine:true,scale:1.75,wide:1.13,tone:1.098}
 const bits=crownStyle(t)
 assert.equal(Math.fround(bits),bits)
 assert.equal((bits>>16)&7,5)
 assert.equal((bits>>8)&255,168)
 assert.equal(bits&255,142)
 assert.equal(bits>>23,1)
 const g={scene:new T.Scene()}
 const sheet=new CrownSheet(g)
 for(let i=0;i<33700;i++)sheet.write(t)
 sheet.finish()
 const offset=33699*4
 assert.deepEqual(Array.from(sheet.data.subarray(offset,offset+4)),[t.x,t.y,t.z,bits])
 assert.equal(sheet.mesh.geometry.drawRange.count,33700*6)
 sheet.depth(true);assert.equal(sheet.mesh.material.allowOverride,false)
 sheet.depth(false);assert.equal(sheet.mesh.material,sheet.live)
 sheet.finish();assert.equal(sheet.mesh.visible,false)
})
test('building shadows are winding independent and do not cancel on overlaps',()=>{
 const swept=ring=>{
  let p
  const parts=[]
  shadowOutline({
   moveTo(x,z){p=[x,z]},lineTo(x,z){p.push(x,z)},closePath(){parts.push(area(p))}
  },{rings:[ring],h:8},1,.5)
  assert.ok(parts.every(v=>v>0))
  return parts.reduce((a,b)=>a+b,0)
 }
 assert.equal(swept([0,0,12,0,12,5,0,5]),60+40+48)
 assert.equal(swept([0,0,0,5,12,5,12,0]),60+40+48)
})
