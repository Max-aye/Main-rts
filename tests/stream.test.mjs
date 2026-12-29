import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch,frame,M} from '../src/mesh.js'
import {CellBatch,WorkBuffers} from '../src/stream-buffer.js'

function town(batch,n){
  const f=frame(-97.168,701.476,.6,.8)
  for(let i=0;i<n;i++){
    batch.box(f,i*.378,i*.04,.119,2.1,3.8,.688,0xe09961,M.plaster)
    batch.face(f,i*.489,2.183,.487,1.33,1.811,0x457087,M.homeWindow,[0,0,i+1,1])
  }
  batch.rod([1,0,9],[7,10,-18],.27,0xd4c19e,M.rail,9)
  batch.ball(114,23,11,2,4,3,0x717270,M.metal,6,6)
  return batch.geometry()
}
test('pooled stream attributes match the reference and escape from scratch storage',()=>{
  const work=new WorkBuffers()
  const check=(a,b)=>{
    assert.deepEqual(a.index.array,b.index.array)
    assert.deepEqual(a.attributes.style.array,b.attributes.style.array)
    assert.deepEqual(a.attributes.position.data.array,b.attributes.position.data.array)
    assert.deepEqual(a.boundingSphere,b.boundingSphere)
  }
  const first=town(new CellBatch(work),343)
  const copy=town(new Batch(),343)
  check(first,copy)
  assert.ok(first.index.array instanceof Uint16Array)
  const next=town(new CellBatch(work),2700)
  assert.ok(next.index.array instanceof Uint32Array)
  check(next,town(new Batch(),2700))
  check(first,copy)
  const storage=work.vertices
  const another=town(new CellBatch(work),1200)
  assert.equal(work.vertices,storage)
  check(another,town(new Batch(),1200))
  check(first,copy)
})
