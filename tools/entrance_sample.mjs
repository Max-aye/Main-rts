import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {City} from '../src/geo.js'
import {facadeCandidates} from '../src/door-sides.js'

const get=name=>gunzipSync(readFileSync('public/data/'+name+'.bin'))
const dem=get('terrain')
const city=new City(JSON.parse(get('city')),dem.buffer.slice(dem.byteOffset,dem.byteOffset+dem.byteLength))
const examples=[]
for(const o of city.houses){
  if(o.type!=='block'||!o.entries||o.base||o.id===-8510485||o.id===-8510487||o.portals||o.mat==='glass')continue
  const samples=facadeCandidates(city,o).map(({i,data})=>{
    const doors=o.entries.filter(e=>e.ring===0&&e.index===i&&e.kind!=='service')
    return [data,doors.length]
  })
  if(samples.some(q=>q[1]))examples.push([o.id,o.x,o.z,o.floors,samples])
}
process.stdout.write(JSON.stringify(examples))
