import {test} from 'node:test'
import assert from 'node:assert/strict'
import {treeModel} from '../src/saplings.js'
import {plantingAreas,specimen,speciesAt} from '../src/planting.js'

test('both habits of each tree are grounded and have finite, indexed geometry',()=>{
  for(let k=0;k<5;k++)for(let variant=0;variant<2;variant++){
    const g=treeModel(k,variant)
    const p=g.attributes.position
    assert.ok(g.index.count>900&&g.index.count<=6600)
    for(const i of g.index.array)assert.ok(i>=0&&i<p.count)
    for(const key of ['position','normal','style','uv']){
      const a=g.attributes[key]
      for(let i=0;i<a.count;i++)assert.ok(Number.isFinite(a.getX(i)+a.getY(i)))
    }
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(min.y<0&&min.y>-1)
    assert.ok(max.y>(k===4?3.5:10)&&max.y<(k===4?5.5:15))
    g.dispose()
  }
})
test('planting respects explicit broadleaf, conifer and scrub classifications',()=>{
  for(let k=0;k<4;k++){
    assert.notEqual(speciesAt('broadleaved',true,.22,.93,k),3)
    assert.equal(speciesAt('needleleaved',true,.45,.16,k),3)
    assert.equal(speciesAt('scrub',true,.305,.88,k),4)
  }
  assert.equal(specimen({species:'Betula pendula'},0),1)
  assert.equal(specimen({genus:'Populus'},0),2)
  assert.equal(specimen({genus:'Picea'},0),3)
  const place=(r,type,tags)=>({type,tags,rings:[[-r,-r,r,-r,r,r,-r,r]],box:[-r,-r,r,r]})
  const habitat=plantingAreas([place(35,'park'),place(21,'forest',{leaf_type:'mixed'}),place(6,'pitch')])
  assert.equal(habitat(3,3).type,'clear')
  assert.deepEqual(habitat(15,13),{type:'mixed',park:true})
  assert.deepEqual(habitat(22,28),{type:'park',park:true})
})
