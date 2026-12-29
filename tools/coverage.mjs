// Report base data separately from the two contextual sign notes in Catalogue.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {City,inside} from '../src/geo.js'
import {Catalogue,stops} from '../src/places.js'

const load=name=>gunzipSync(readFileSync(new URL('../public/data/'+name+'.bin',import.meta.url)))
const data=JSON.parse(load('city')),t=load('terrain')
const city=new City(data,t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength))
const inCity=o=>city.boundary.some(r=>inside(o.x,o.z,r))
function count(test){
 const parts=city.houses.filter(test),poi=city.points.filter(test)
 const shops=poi.filter(o=>o.type==='shop')
 return {
  'Контуры зданий и частей':parts.length,
  'С адресом':parts.filter(o=>o.address).length,
  'С указанной этажностью':parts.filter(o=>o.known).length,
  'Точки справочника':poi.length,
  'Торговые точки':shops.length,
  'Торговые точки с названием':shops.filter(o=>o.name).length,
  'Общепит':poi.filter(o=>o.type==='food').length,
  'Контуры парковок':city.shapes.filter(o=>o.type==='parking'&&test(o)).length
 }
}
console.table({'В городской черте':count(inCity),'Весь участок':count(()=>true)})
const catalogue=new Catalogue(city)
console.log('Дата карты',data.date)
console.log('Позиций в поиске',catalogue.all.length)
console.log('Адресов в поиске',catalogue.all.filter(o=>o.type==='address').length)
console.log('Улиц в поиске',catalogue.all.filter(o=>o.type==='street').length)
console.log('Обзорных точек',stops.length)
