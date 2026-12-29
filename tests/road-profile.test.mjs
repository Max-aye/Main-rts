import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RoadProfile,baseHeight,streetOffset} from '../src/road-profile.js'
import {height} from '../src/underfoot.js'

const city={height:(x,z)=>15+x*.041+z*.014+x*z*.002,vegetation:()=>.34}

test('road repairs refine just the damaged area and all internal edges have two neighbours',()=>{
  const profile=new RoadProfile(0,0)
  assert.equal(streetOffset(city,.5,1.63),0)
  for(const [x,z,mm] of [[4,7,-46],[705,534,-44],[709,533,21],[128,128,-69],[1477,1169,19],[1512,1349,-57]]){
    profile.surface.set(x+2048*z,mm)
  }
  profile.mount(city)
  const geom=profile.geometry(city,12,1536)
  const v=geom.attributes.position,idx=geom.index.array,edges=new Map()
  assert.ok(v.count>625&&v.count<=2550)
  let area=0
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    const crossed=(v.getZ(b)-v.getZ(a))*(v.getX(c)-v.getX(a))-(v.getX(b)-v.getX(a))*(v.getZ(c)-v.getZ(a))
    assert.ok(crossed>0)
    area+=crossed*.5
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const code=Math.min(p,q)*v.count+Math.max(p,q)
      edges.set(code,(edges.get(code)||0)+1)
    }
  }
  for(const [code,n] of edges){
    const a=Math.floor(code/v.count),b=code%v.count
    const outer=Math.abs(v.getX(a))===96&&v.getX(a)===v.getX(b)||Math.abs(v.getZ(a))===96&&v.getZ(a)===v.getZ(b)
    assert.equal(n,outer?1:2)
  }
  for(let i=0;i<v.count;i++)assert.ok(Math.abs(height(city,v.getX(i),v.getZ(i))-v.getY(i))<.00001)
  assert.equal(area,192*192)
  assert.equal(streetOffset(city,-80,-80),-.069)
  profile.remove(city)
  assert.equal(baseHeight(city,-80,-80),height(city,-80,-80))
  geom.dispose()
})

test('covered markings override a stamp and tile eviction cannot erase a newer surface',()=>{
  const p=new RoadProfile(0,0)
  const fake=color=>({getImageData:(x,z,w,h)=>{
    const data=new Uint8Array(w*h*4)
    for(let i=0;i<data.length;i+=4)data.set(color,i)
    return {data}
  }})
  const m={x:0,z:0,u:.8,v:.6,radius:.583,length:1.482,hole:true}
  p.stamp(fake([255,226,240,255]),1536,12,m)
  p.stamp(fake([0,154,122,255]),1536,12,m)
  assert.equal(p.surface.size,0)
  p.stamp(fake([255,229,0,255]),1536,12,m)
  assert.equal(p.stamps,1)
  assert.ok(p.get(768,768)<-.04)
  p.mount(city)
  const m2=new RoadProfile(0,0)
  m2.stamp(fake([255,51,0,255]),1536,12,{...m,hole:false})
  m2.mount(city);p.remove(city)
  assert.ok(streetOffset(city,0,0)>.004)
  m2.remove(city)
  assert.equal(streetOffset(city,0,0),0)
})

import {paintLanes} from '../src/paint.js'
test('a smooth paint field represents the centre and width of single and double stripes',()=>{
  const strips=[],brushes=[]
  const ctx={
    setLineDash(value){this.dashes=value},
    createLinearGradient(x,z,a,b){
      const brush={width:Math.hypot(a-x,b-z),stops:[],addColorStop(t,c){this.stops.push([t,c])}}
      brushes.push(brush)
      return brush
    },
    beginPath(){},moveTo(){},lineTo(){},stroke(){strips.push([this.lineWidth,this.dashes])}
  }
  const route={p:[0,0,85,81],lanes:4,k:5,w:15.41}
  paintLanes(ctx,route,0,0,1536)
  assert.equal(brushes.length,3)
  assert.deepEqual(strips[1][1],[])
  assert.deepEqual(strips[0][1],[3.25,5.75])
  for(const [i,brush] of brushes.entries()){
    assert.ok(Math.abs(brush.width-strips[i][0])<.0001)
    assert.equal(brush.stops.length,i===1?3:2)
    for(const [,color] of brush.stops){
      const g=parseInt(color.slice(3,5),16),b=parseInt(color.slice(5,7),16)
      assert.equal(g+b,208)
      const distance=.463*Math.abs(g-b)/(g+b)
      assert.ok(Math.abs(distance-(g===137?.145:.276))<.003)
    }
  }
})
