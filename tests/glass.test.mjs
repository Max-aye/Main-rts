import {test} from 'node:test'
import assert from 'node:assert/strict'
import {M,frame} from '../src/mesh.js'
import {CellBatch,WorkBuffers} from '../src/stream-buffer.js'
import {chooseFacade,mirrorGeometry} from '../src/glass.js'

test('Street glass selects only the visible side, filtering tiny panes and distant blocks',()=>{
  const b=new CellBatch(new WorkBuffers())
  b.glazing=[]
  const f=frame(200,20,1,0)
  b.face(f,2,1,.2,1.3,1.5,0xaabbdd,M.window)
  b.face(f,0,.32,.4,4,2.4,0x434342,M.display)
  b.face(f,-.1,.4,.2,.13,.5,0xaabbdd,M.glass)
  b.face(f,-.7,.1,.3,1.89,2.7,0xafa887,M.plaster)
  const cells=new Map([[{x:192,z:0,glazing:b.glazing},{}]])
  const eye={x:200,y:1.75,z:29},dir={x:0,y:0,z:-1}
  assert.equal(b.glazing.length,2)
  assert.equal(chooseFacade(cells,eye,dir,null,1.68),b.glazing[1])
  assert.equal(chooseFacade(cells,{...eye,z:120},dir,null,1.68),null)
  assert.equal(chooseFacade(cells,eye,{...dir,z:1},null,1.68),null)
  assert.equal(chooseFacade(cells,{...eye,z:12},{...dir,z:1},null,1.68),null)
  const geo=b.geometry(),copy=mirrorGeometry(geo)
  assert.equal(copy.attributes.position,geo.attributes.position)
  assert.equal(copy.index.count,18)
  assert.equal(geo.index.count,24)
  for(const k of copy.index.array)assert.ok(k<8||k>=12)
})
