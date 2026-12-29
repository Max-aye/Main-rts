import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Land,inks,plantingInk} from '../src/surface.js'
import {PatchView} from '../src/patch-view.js'
import {markRoots,rootBed} from '../src/root-beds.js'
import {Sward} from '../src/sward.js'
import {Batch} from '../src/mesh.js'
import {fern,tuft,umbel} from '../src/herbage.js'

const city={height:(x,z)=>55-.012*x+.025*z,vegetation:()=>.731,nearestLine:()=>({dx:2,dz:-5})}

test('mown grass, reed beds and meadow populations are distinct from concrete and one another',()=>{
  const tests=[
    [{landuse:'grass'},inks.short],[{leisure:'pitch'},inks.short],
    [{natural:'wetland'},inks.marsh],[{natural:'grassland'},inks.tall],
    [{landuse:'meadow'},inks.tall],[{natural:'heath'},inks.tall],
    [{landuse:'residential'},inks.sidewalk]
  ]
  for(const [tags,result] of tests)assert.equal(plantingInk({tags},inks.sidewalk),result)
  assert.equal(new Set([inks.short,inks.marsh,inks.tall]).size,3)
  for(const make of [fern,umbel,()=>tuft(false),()=>tuft(true)]){
    const g=make()
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y<0&&g.boundingBox.max.y>.6)
    assert.ok(g.index.count>100&&g.index.count<920)
    for(const a of Object.values(g.attributes))for(const value of a.array)assert.ok(Number.isFinite(value))
    g.dispose()
  }
})

test('planting pit conforms to slope and roots never replace a water cell',()=>{
  const b=new Batch(),t={x:22,z:38,scale:1.04,wide:.971,k:1,a:.377,bed:true}
  rootBed(b,city,t)
  const geo=b.geometry(),v=geo.attributes.position
  for(let i=0;i<v.count;i++){
    const delta=v.getY(i)-city.height(v.getX(i),v.getZ(i))
    assert.ok(delta>=-.037&&delta<.06)
  }
  const cover=new Uint8Array(384*384)
  markRoots(cover,0,0,t)
  assert.ok(cover.every(c=>c===Land.void))
  cover.fill(Land.walk);markRoots(cover,0,0,t)
  assert.ok(cover.some(c=>c===Land.root))
  cover.fill(Land.walk);markRoots(cover,0,0,{...t,bed:false})
  assert.ok(cover.every(c=>c===Land.walk))
  geo.dispose()
})

test('turning, looking down and returning restores paired transforms without new buffers',()=>{
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),240)
  const mat=new T.Matrix4(),col=new T.Color()
  for(let i=0;i<240;i++){
    const angle=Math.PI*i/120
    mesh.setMatrixAt(i,mat.makeTranslation(Math.sin(angle)*13,0,Math.cos(angle)*13))
    mesh.setColorAt(i,col.setRGB(i,0,.7))
  }
  const array=mesh.instanceMatrix.array
  const p=new PatchView([mesh]),camera=new T.PerspectiveCamera(64,1.52,.05,783)
  camera.position.y=1.65
  for(let i=0;i<23;i++){
    const a=i/22*Math.PI*2
    camera.lookAt(Math.sin(a),1.52,Math.cos(a));p.focus(camera)
    assert.ok(mesh.count<158&&mesh.count>54)
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const v=new T.Vector3(),seen=new Set()
    for(let k=0;k<240;k++){
      mesh.getMatrixAt(k,mat)
      v.setFromMatrixPosition(mat)
      const id=mesh.instanceColor.getX(k)
      if(frustum.containsPoint(v))assert.ok(k<mesh.count)
      assert.ok(Math.abs(v.x/13-Math.sin(Math.PI*id/120))<.00001)
      seen.add(id)
    }
    assert.equal(seen.size,240)
    assert.strictEqual(mesh.instanceMatrix.array,array)
  }
  camera.lookAt(0,0,0);p.focus(camera)
  assert.equal(mesh.count,0)
  p.all()
  assert.equal(mesh.count,240)
  mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()
})

test('distant meadow falls back in economy and never leaves the mapped half of a tile',()=>{
  const g={scene:new T.Scene(),qualityIndex:1,uniforms:{}}
  const meadow=new Sward(city,g),habitat=new Uint8Array(384*384)
  for(let row=0;row<384;row++)habitat.fill(Land.lawn|Land.tall,row*384,row*384+192)
  habitat.rushes=true
  const cells=new Map([['0:0',{habitat}]])
  const p={x:.41,z:1,alt:0}
  meadow.update(cells,p,true)
  const n=meadow.mesh.geometry.instanceCount
  assert.ok(n>160&&n<=5400)
  for(let i=0;i<n;i++)assert.ok(meadow.point.getX(i)<0)
  meadow.update(cells,{x:20,z:0,alt:40},true)
  assert.equal(meadow.mesh.visible,false)
  g.qualityIndex=0;meadow.update(cells,p,true)
  assert.equal(meadow.mesh.visible,false)
  g.qualityIndex=2;habitat.fill(Land.lawn|Land.short)
  meadow.update(cells,p,true)
  assert.equal(meadow.mesh.geometry.instanceCount,0)
  meadow.mesh.geometry.dispose();meadow.mesh.material.dispose()
})

import {Lawn} from '../src/lawn.js'
test('low swards follow the 8 m ground triangle, skip wetland and occupy one reusable draw',()=>{
  const g={scene:new T.Scene(),uniforms:{},qualityIndex:1}
  const city={height:(x,z)=>3+.064*x-.053*z,vegetation:()=>.61}
  const turf=new Lawn(city,g),habitat=new Uint8Array(384*384)
  const cells=new Map([['0:0',{habitat}]]),p={x:.45,z:-.35,alt:0}
  const cam=new T.PerspectiveCamera(62,1.58,.09,56000)
  cam.position.set(0,4.7,0)
  for(const kind of [Land.void,Land.road,Land.lawn|Land.tall,Land.lawn|Land.marsh,Land.walk,Land.yard]){
    habitat.fill(kind);turf.update(cells,p,true);turf.focus(cam)
    assert.equal(turf.count,0)
    assert.equal(turf.mesh.visible,false)
  }
  for(const q of [0,1,2]){
    habitat.fill(Land.lawn|Land.short);g.qualityIndex=q
    turf.update(cells,p,true);turf.focus(cam)
    const b=turf.mesh.geometry
    assert.ok(turf.count>500)
    for(let i=0;i<turf.count*12;i+=12){
      const a=turf.pool
      assert.ok(Math.abs(a[i+1]+.009-city.height(a[i],a[i+2]))<.00003)
      assert.ok(Math.abs(a[i+8]-.064)<.00001&&Math.abs(a[i+9]+.053)<.00001)
    }
    const original=turf.pool.slice(0,turf.count*12)
    assert.ok(b.drawRange.count>250&&b.drawRange.count<turf.count*6)
    const block=b.attributes.point.data
    const dirty=block.version
    turf.focus(cam);assert.equal(block.version,dirty)
    cam.rotation.y+=1.533
    turf.focus(cam);assert.ok(block.version>dirty)
    assert.equal(b.attributes.point.data,block)
    turf.clear()
    turf.update(cells,p,true)
    assert.deepEqual(turf.pool.slice(0,turf.count*12),original)
    turf.update(cells,{...p,alt:20},true)
    assert.equal(turf.mesh.visible,false)
    assert.equal(b.drawRange.count,0)
  }
})
