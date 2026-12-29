import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Scene} from 'three'
import {height,Underfoot} from '../src/underfoot.js'
import {Land,footColor,inks,loose,paths} from '../src/surface.js'
import {Meadow} from '../src/meadow.js'

const data=gunzipSync(readFileSync('public/art/herbs.bin'))
const herbs=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
const fakeGraphics=()=>({scene:new Scene(),uniforms:{meadowRange:{value:0}},herbs,qualityIndex:1})
test('materials distinguish marked paths, asphalt, stone and graded lanes',()=>{
  assert.equal(footColor({tags:{surface:'asphalt'}}),inks.darkWalk)
  assert.equal(footColor({tags:{surface:'sett'}}),inks.sett)
  assert.equal(footColor({flags:4}),inks.pavers)
  assert.equal(loose({k:2,tags:{surface:'compacted'}}),true)
  const strokes=[],ctx={stroke(){strokes.push([this.strokeStyle,this.lineWidth])}}
  paths(ctx,{k:1,w:3,tags:{highway:'track',tracktype:'grade4'}},null,false)
  assert.ok(strokes.length>=4)
  assert.ok(strokes[0][1]>3&&strokes.at(-1)[1]<1)
  strokes.length=0
  paths(ctx,{k:1,w:1.35,tags:{highway:'path'}},null,false)
  assert.equal(strokes.length,2)
})
test('objects rest on the correct terrain triangle, including at negative positions',()=>{
  const city={height:(x,z)=>x*z}
  assert.equal(height(city,6,2),16)
  assert.equal(height(city,2,6),16)
  assert.equal(height(city,3,3),24)
  assert.equal(height(city,-6,-2),16)
  assert.equal(height(city,-16,32),-512)
})
test('near detail is deterministic when cells reload and stays clear of water',()=>{
  const g=fakeGraphics(),city={height:()=>.34,vegetation:()=>.86}
  const a=new Meadow(city,g)
  const cells=new Map([['0:0',{habitat:new Uint8Array(384*384).fill(Land.wood)}]])
  const stamp=()=>[a.mesh,...a.detail.meshes].map(m=>[m.count,...m.instanceMatrix.array.subarray(0,32)])
  a.update(cells,{x:.387,z:1,alt:0},true)
  const first=stamp()
  assert.ok(first[0][0]>450)
  assert.ok(first.slice(4).some(v=>v[0]>3))
  a.clear()
  a.update(cells,{x:.387,z:1,alt:0},true)
  assert.deepEqual(stamp(),first)
  cells.get('0:0').habitat.fill(Land.void)
  a.update(cells,{x:.387,z:1,alt:0},true)
  assert.ok(stamp().every(row=>row[0]===0))
  assert.equal(a.mesh.count,0)
})
test('no geometry or material allocation per footstep',()=>{
  const g=fakeGraphics(),d=new Underfoot({height:(x,z)=>.16*x+.21*z},g)
  const meshes=[...d.meshes]
  for(let i=0;i<30;i++){
    d.begin({x:i,z:i})
    d.add(0,i,i,.01,.04,.03,.582,0x939393)
    d.end()
    assert.equal(d.meshes[0].count,1)
    assert.equal(g.scene.children.length,meshes.length)
    for(const [idx,m] of d.meshes.entries())assert.equal(m,meshes[idx])
  }
})
test('the asphalt ageing code stays in the material interval at every condition',()=>{
  let last=0
  for(const smoothness of ['excellent','good',undefined,'intermediate','bad']){
    for(const surface of ['asphalt',undefined]){
      const color=footColor({tags:{highway:'footway',surface,smoothness}})
      const idx=parseInt(color.slice(-2),16)/255
      assert.equal(color.slice(0,5),'#00ff')
      assert.ok(idx>.137&&idx<.358&&idx>last)
      if(!surface)last=idx
    }
    assert.equal(footColor({tags:{highway:'footway',surface:'paving_stones',smoothness}}),inks.pavers)
  }
})
