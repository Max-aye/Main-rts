import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MotionQuality} from '../src/adaptive.js'

const repeat=(q,n,ms)=>{for(let i=0;i<n;i++)q.sample(ms)}

test('steady motion keeps resolution and transient stalls never lower it',()=>{
 const q=new MotionQuality()
 for(let i=0;i<100;i++){
   repeat(q,5,16);q.sample(200);q.sample(100);q.sample(2800)
 }
 assert.equal(q.level,0)
 assert.equal(q.scale(1.35,1920),1.35)
})
test('persistent load steps down and recovers after a sustained improvement',()=>{
 const q=new MotionQuality()
 repeat(q,10,52)
 assert.equal(q.level,1)
 assert.equal(q.scale(1,1400),.75)
 repeat(q,10,95)
 assert.equal(q.level,2)
 assert.equal(q.scale(1,1760),.5)
 repeat(q,20,104)
 assert.equal(q.width,480)
 assert.equal(q.scale(1,340),1)
 repeat(q,410,16)
 assert.equal(q.level,0)
 assert.equal(q.scale(1.35,2100),1.35)
})
test('software rendering keeps a stable low cost for motion',()=>{
 const q=new MotionQuality(true)
 repeat(q,200,16);repeat(q,200,120)
 assert.equal(q.level,2)
 assert.equal(q.scale(1,950),.5)
})
