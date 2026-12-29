import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {PerspectiveCamera,Vector3,Matrix4} from 'three'
import {RidgeGrid} from '../src/ridge-grid.js'
import {ridgeGeometry,ringRadius} from '../src/ridges.js'
import {RidgeView} from '../src/ridge-view.js'
const raw=gunzipSync(readFileSync('public/data/ridges.bin'))
const grid=new RidgeGrid(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
const city={ridges:grid,bounds:[-12288,-17408,16384,15360],getCover:()=>10,vegetation:()=>.54,height:(x,z)=>grid.height(x,z)}

test('outer elevation grid is continuous, bounded and decoded in local metres',()=>{
  let highest=0,wet=0
  for(const a of grid.elevation)highest=Math.max(a,highest)
  assert.ok(highest>1100&&highest<1400)
  for(const a of grid.surface){assert.ok(a<16);if(a===13)wet++}
  assert.ok(wet>22000)
  assert.equal(grid.height(1792,2304),0)
  assert.ok(grid.height(-38600,2250)>500)
  assert.equal(grid.height(51000,2211),grid.height(40960,2211))
  for(let i=1;i<=96;i++)assert.ok(ringRadius(i)>ringRadius(i-1))
  assert.throws(()=>new RidgeGrid(new ArrayBuffer(16)))
})

test('camera culling keeps every projected grid vertex at both detail levels',()=>{
  const geo=ridgeGeometry(city,7344,8280)
  assert.equal(geo.index.count/3,73728)
  const view=new RidgeView(geo),cam=new PerspectiveCamera(66,1,.09,56000)
  const pv=new Matrix4(),v=new Vector3()
  let max=0,found=0
  const p=geo.attributes.position
  for(let i=0;i<24;i++){
    cam.position.set(7344+Math.sin(i)*1935,2+(i%7)*51,8280+Math.cos(i)*1870)
    cam.rotation.set(Math.sin(i)*.83,i*1.95,0,'YXZ')
    cam.aspect=[.537,1.496,2.44][i%3]
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    for(const reduced of [true,false]){
      const chosen=view.select(cam,reduced)
      const n=chosen.drawRange.count
      assert.equal(n%3,0)
      const version=chosen.index.version
      assert.equal(view.select(cam,reduced).index.version,version)
      const visible=new Set(chosen.index.array.subarray(0,n))
      max=Math.max(max,n/3)
      const stride=reduced?3:1
      for(let j=0;j<193;j+=stride)for(let k=0;k<193;k+=stride){
        const index=j*193+k
        v.fromBufferAttribute(p,index).applyMatrix4(pv)
        if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1){
          assert.ok(visible.has(index),'missing terrain vertex '+index)
          found++
        }
      }
    }
  }
  assert.ok(max<64000&&found>12000)
  let disposed=false
  view.quick.geo.addEventListener('dispose',()=>{disposed=true})
  geo.dispose()
  assert.ok(disposed)
})
