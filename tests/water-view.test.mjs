import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Batch,M,frame} from '../src/mesh.js'
import {Bank} from '../src/bank.js'
import {mirrorGeometry} from '../src/glass.js'
import {sharedReplica,landscapeIndices} from '../src/mirror-geometry.js'
import {waterLevel} from '../src/mirror-surface.js'

test('the local mirror samples the water side of an edge and ignores land and narrow ditches',()=>{
  const fake={height:(x,z)=>12+.1*z+.01*x}
  // The positive normal of the long lake edge points at the dry bank.
  const cells=new Map([[0,{x:0,z:0,banks:[new Float32Array([
    -30,-1,1,0,60,.85,Bank.stream,0,
    -30,-10,1,0,60,0,Bank.lake,1
  ])]}]])
  const p={x:2,z:5,y:14}
  const a=waterLevel(fake,cells,p,0,-1)
  assert.equal(a.type,Bank.lake)
  assert.ok(Math.abs(a.level-10.55)<.00001)
  assert.equal(waterLevel(fake,cells,{...p,x:2.5},0,-1,0,a).level,a.level)
  assert.equal(waterLevel(fake,cells,p,0,-1,184),null)
  assert.equal(waterLevel(fake,cells,{...p,y:9},0,-1),null)
  assert.equal(waterLevel(fake,new Map(),p,0,-1),null)
  cells.get(0).banks[0][14]=Bank.amur
  assert.equal(waterLevel(fake,cells,p,0,-1).level,0)
})

test('glass and water share one index list and the parent frees it exactly once',()=>{
  const b=new Batch(),f=frame(0,0)
  b.box(f,0,0,0,8,7,9,0xc3bba4,M.brick)
  b.box(f,0,.2,0,.06,.03,.01,0xc3bba4,M.rail)
  const source=b.geometry(),copy=sharedReplica(source,mirrorGeometry)
  assert.equal(copy,sharedReplica(source,mirrorGeometry))
  assert.equal(copy.attributes.position,source.attributes.position)
  assert.equal(copy.index.count,36)
  let released=0
  copy.addEventListener('dispose',()=>released++)
  source.dispose()
  assert.equal(released,1)
})

test('the mirror terrain keeps the outer corners and uses one quarter of the grid triangles',()=>{
  const b=new Batch()
  for(let j=0;j<9;j++)for(let i=0;i<9;i++)b.vertex([i,0,j],[0,1,0],0xffffff,50)
  const geo=b.geometry(),small=landscapeIndices(geo)
  assert.equal(small.index.count,4*4*6)
  assert.equal(small.attributes.position,geo.attributes.position)
  for(const id of [0,8,72,80])assert.ok(small.index.array.includes(id))
  geo.dispose();small.dispose()
})
