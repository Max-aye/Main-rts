import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch,frame,M} from '../src/mesh.js'
import {sections,openRails,embeddedRails} from '../src/tracks.js'
import {Sleepers} from '../src/sleepers.js'

const city={height:(x,z)=>3+x*.01+z*.03,streetMargin:(x,z)=>x<28||z>19?1.5:7}
const length=p=>p.reduce((sum,x,i)=>i<2||i%2?sum:sum+Math.hypot(x-p[i-2],p[i+1]-p[i-1]),0)

test('pavement and ballast partition a mapped tram alignment without gaps',()=>{
  const path={p:[0,0,20,0,55,0,55,35,60,55],tags:{railway:'tram'}}
  const runs=sections(city,path)
  assert.deepEqual(runs.map(r=>r.paved),[true,false,true])
  assert.equal(runs.reduce((sum,r)=>sum+length(r.p),0),length(path.p))
  assert.equal(runs[0].p.at(-2),runs[1].p[0])
  assert.equal(runs[1].p.at(-1),runs[2].p[1])
  assert.strictEqual(sections(city,path),runs)
  const rail={p:path.p,tags:{railway:'rail'}}
  assert.deepEqual(sections(city,rail),[rail])
})

test('grooves sit just above the ground at actual gauge and share the transparent batch',()=>{
  const b=new Batch(),f=frame(0,0)
  embeddedRails(b,city,f,0,3.8,14)
  const geo=b.panes.geometry(),v=geo.attributes.position,uv=geo.attributes.uv
  assert.equal(v.count,8)
  for(let i=0;i<8;i++){
    const x=v.getX(i),z=v.getZ(i),k=i<4?-1:1
    assert.ok(Math.abs((z-uv.getY(i)*k)-.76*k)<1e-6)
    assert.ok(Math.abs(v.getY(i)-city.height(x,z)-.014)<1e-6)
    assert.equal(geo.attributes.style.getW(i),M.track)
  }
  geo.dispose()
})

test('sleepers across adjacent cells keep their spacing and share geometry at two distances',()=>{
  const b=new Batch(),f=frame(0,0)
  const ground=()=>134
  openRails(b,city,f,0,19.5,0,true,ground)
  openRails(b,city,f,19.5,68,0,true,ground)
  assert.equal(b.ties.length,700)
  for(let k=0;k<700;k+=7)assert.ok(Math.abs(b.ties[k]-.68*k/7)<1e-6)
  const g={scene:new T.Scene(),solid:new T.MeshBasicMaterial(),qualityIndex:1}
  const pool=new Sleepers(g)
  const cells=new Map([['track',{ties:Float32Array.from(b.ties)}]])
  pool.update(cells,{x:2,z:0,alt:0},true)
  assert.ok(pool.far.count>0&&pool.near.count>0)
  assert.equal(pool.far.count+pool.near.count,100)
  assert.equal(g.scene.children.length,2)
  pool.update(cells,{x:222,z:333,alt:0})
  assert.equal(pool.far.count+pool.near.count,0)
  for(const m of g.scene.children){m.geometry.dispose();m.dispose()}
  g.solid.dispose()
})
