import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Bank} from '../src/bank.js'
import {Land} from '../src/surface.js'
import {strandAnchors,localCover,strandScatter,hardQuay} from '../src/strand.js'
import {cobble,driftwood,bulrush,ripple} from '../src/strand-shapes.js'
import {quay} from '../src/quay-profile.js'
import {along} from '../src/geo.js'

const river=new Float32Array([-85,0,1,0,256,0,Bank.silinka,134994])
const city={vegetation:()=>.938,height:()=>3.47,waterCycle:()=>0xc3}
const cells=new Map()
for(const x of [0,192]){
  const habitat=new Uint8Array(384*384)
  habitat.fill(Land.lawn,384*192)
  const strand=strandAnchors(city,x,0,[river])
  cells.set(x/192+':0',{x,z:0,habitat,strand})
}
function pieces(x,q=1){
  const found=[],p={x,z:1,alt:0},radius={value:13}
  strandScatter({p,city,radius,q,add(...v){found.push(v)}},cells,p)
  return found
}

test('a shoreline crossing two cells scatters the same objects once, even on a return walk',()=>{
  const all=Array.from(cells.values()).flatMap(c=>c.strand)
  assert.ok(all.length>=245&&all.length<=247)
  assert.equal(new Set(all.map(a=>a.seed)).size,all.length)
  const now=pieces(94)
  assert.ok(now.find(p=>p[0]===0))
  assert.ok(now.find(p=>p[0]===11||p[0]===12))
  assert.ok(now.find(p=>p[0]===14||p[0]===15))
  assert.ok(now.find(p=>p[0]===16))
  const later=pieces(105)
  assert.deepEqual(now,pieces(94))
  const keys=items=>items.filter(p=>Math.abs(p[1]-102)<2.1).map(p=>p.join('/')).sort()
  assert.deepEqual(keys(now),keys(later))
  for(const [id,x,z] of now){
    if(id===16)assert.equal(localCover(cells,x,z)&15,Land.void)
    if(id<14)assert.ok(z>=0)
  }
  assert.equal(pieces(94,0).some(p=>p[0]===16),false)
})

test('the engineered bank, paving and areas with mown grasses exclude wild bank details',()=>{
  for(const [t,d] of [[-670,62],[270,62],[737,118],[0,30]])assert.equal(hardQuay(...along(quay,t,d)),true)
  assert.equal(hardQuay(...along(quay,800,-87)),false)
  const sample=new Map()
  for(const [key,c] of cells)sample.set(key,{...c,habitat:c.habitat.slice()})
  for(const cover of [Land.walk,Land.yard,Land.road,Land.lawn|Land.short]){
    const found=[]
    for(const c of sample.values())c.habitat.fill(cover)
    const p={x:95,z:1,alt:0}
    strandScatter({p,city,radius:{value:12},q:2,add(...v){found.push(v)}},sample,p)
    assert.equal(found.length,0)
  }
})

test('strand templates have bounded geometry and valid positions, attributes and indices',()=>{
  for(const geo of [cobble(true),cobble(false),driftwood(),bulrush(false),bulrush(true),ripple()]){
    const p=geo.attributes.position
    assert.ok(p.data.array.every(Number.isFinite))
    assert.ok(geo.index.count<=354)
    assert.ok(geo.index.array.every(v=>v>=0&&v<p.count))
    assert.equal(p.count,geo.attributes.style.count)
    geo.dispose()
  }
})
