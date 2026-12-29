import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch,M} from '../src/mesh.js'
import {pitchRoof,ridgeAxis} from '../src/roofing.js'
import {area} from '../src/geo.js'

const base={roof:0x555555,mat:M.tin,wall:0xffffff,trim:0xeeeedd,side:M.board}
function validate(rings,hip,dx=0,dz=0){
  const o={id:981221,rings:rings.map(p=>p.map((x,i)=>x+(i%2?dz:dx)))}
  const b=new Batch()
  assert.ok(pitchRoof(b,o,2.7,2.12,{...base,hip},2))
  const footprint=Math.abs(area(rings[0]))-rings.slice(1).reduce((s,p)=>s+Math.abs(area(p)),0)
  assert.ok(b.v.every(Number.isFinite))
  const projected=[]
  for(let i=0;i<b.i.length;i+=3){
    const tri=b.i.slice(i,i+3)
    if(b.c[4*tri[0]+3]!==M.tin)continue
    for(const j of tri){
      const h=b.v[j*8+1]
      assert.ok(h>=2.7-1e-6&&h<=4.82+1e-6)
      assert.ok(b.v[j*8+4]>.013)
    }
    projected.push(Math.abs(area(tri.flatMap(v=>[b.v[v*8]-dx,b.v[v*8+2]-dz]))))
  }
  assert.ok(projected.length>=2)
  assert.ok(Math.abs(footprint-projected.reduce((sum,v)=>sum+v,0))<1e-4)
}
test('gabled and hipped roof projections cover L-shapes and preserve courtyards',()=>{
  const shapes=[[[0,0,9,0,9,6,0,6]],[[0,0,7,0,4,5]],
    [[0,0,10,0,10,4,4,4,4,12,0,12]],[[0,0,15,0,15,19,0,19],[3,3,3,14,9,14,9,3]]]
  for(const s of shapes)for(const hip of [0,1,2]){
    validate(s,hip)
    validate(s,hip,-10700,14600)
  }
})
test('roof orientation can be overridden across the long axis',()=>{
  const ring=[23,-2,31,6,28,9,20,1]
  const u=ridgeAxis(ring),v=ridgeAxis(ring,true)
  assert.ok(Math.abs(u.u*v.u+u.v*v.v)<1e-5)
  assert.ok(u.len>11)
})
