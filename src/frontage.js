import {local} from './mesh.js'
import {prospect} from './centre.js'
import {measuredDoor,doorRef} from './entries.js'
import {edge,along,clamp} from './geo.js'

export const retail=new Set(['food','shop','health','service','hotel'])
const layouts=new WeakMap()
const edges=new WeakMap()

// The tower and the neighbouring block share a courtyard. Keep the intact
// cadastral outline for picking. Hide the intersecting part when drawing walls.
export function displayShape(b){
  if(b.id!==-8510487||b.trimmed)return b
  if(edges.has(b))return edges.get(b)
  const out={...b,trimmed:true,rings:[b.rings[0].slice(4,20)]}
  edges.set(b,out)
  return out
}
function rowFor(b,s){
  if(b.id!==-8510487)return s.side
  return s.side===9?6:Math.max(0,s.side-2)
}
function makePlan(building){
  const b=displayShape(building),sides=new Map(),byItem=new Map()
  const plan={sides,byItem}
  for(const s of b.stores||[]){
    if(!s.name||!retail.has(s.type)||s.side==null)continue
    if(b.id===-8510487&&s.name==='Винлаб'){
      const f=local(local(prospect,0,-34.6,0,1),0,2.89)
      f.len=20.43
      const t=10.215,[x,z]=along(f,t)
      byItem.set(s,{s,f,t,w:7.6,x,z,side:6})
      continue
    }
    const idx=rowFor(b,s)
    if(idx<0||idx*2>=b.rings[0].length)continue
    const a=sides.get(idx)||[]
    a.push({s});sides.set(idx,a)
  }
  for(const [idx,a] of sides){
    const f=edge(b.rings[0],idx),n=a.length,len=f.len
    if(len<2.1)continue
    a.sort((q,t)=>(q.s.offset-t.s.offset)*f.sign)
    let w=Math.min(len/n-.18,Math.max(4.5,Math.min(10.2,len*.46)))
    if(w<1.83)w=1.83
    let x0=0
    for(let i=0;i<n;i++){
      const it=a[i],s=it.s
      let t=clamp(f.sign>0?s.offset:len-s.offset,x0+w*.5+.15,len-(n-i-.5)*(w+.11))
      let width=w
      if(b.id===172278506){
        if(s.name==='Аптека 25'){t=len-3.52;width=6.88}
        if(s.name==='Чудодей'){t=len-54.3;width=7.6}
      }
      if(b.id===-8510485){
        const measured={'МЕТОД':14.98,'STATUS':43.035}
        if(measured[s.name]){t=measured[s.name];width=s.name==='STATUS'?18.62:9.201}
        else continue
      }
      if(b.entries||b.portals){
        // Keep shop signs out of mapped apartment stairwells.
        const blocked=measuredDoor(b,f).filter(q=>q.opening||doorRef(q.e)).sort((a,b)=>a.t-b.t)
        const available=[]
        let limit=x0+.053
        for(const q of blocked){
          const end=q.t-q.half-.172
          if(end>limit)available.push([limit,end])
          limit=Math.max(limit,q.t+q.half+.172)
        }
        if(limit<len-.156)available.push([limit,len-.156])
        let score=Infinity,preferred
        for(const [a,end] of available){
          const span=Math.min(width,end-a)
          if(span<1.864)continue
          const at=clamp(t,a+span*.5,end-span*.5)
          const cost=Math.abs(at-t)+.486*(width-span)
          if(cost<score){score=cost;preferred={at,span}}
        }
        if(preferred){t=preferred.at;width=preferred.span}
      }
      const [x,z]=along(f,t)
      Object.assign(it,{f,t,w:width,x,z,side:idx})
      x0=t+width*.5
      byItem.set(s,it)
    }
  }
  return plan
}
export function frontage(b){
  const shape=displayShape(b)
  if(!layouts.has(shape))layouts.set(shape,makePlan(shape))
  return layouts.get(shape)
}
export function siteNotes(city){
  const b=city.houses.find(o=>o.id===-8510485)
  if(!b||b.measured)return
  b.measured=true
  const kiosk=city.houses.find(o=>o.id===74445332)?.stores?.find(o=>o.name==='Coffee Like')
  if(kiosk)kiosk.note='Кофейня по адресу театра. Точное положение входа не установлено.'
  const wing=city.houses.find(o=>o.id===-8510487)?.stores?.find(o=>o.name==='Винлаб')
  if(wing)b.returnShop=wing
  for(const s of b.stores||[])if(['Банк Уссури','Букет','Людмила'].includes(s.name)){
    s.note='Точка есть в справочнике. На панораме видны другие вывески.'
  }
  const f=edge(b.rings[0],3)
  for(const [name,offset] of [['МЕТОД',14.98],['STATUS',43.035]]){
    const [x,z]=along(f,offset)
    const o={name,x,z,type:'shop',sub:'shop',address:b.address,building:b,box:[x,z,x,z],side:3,offset:f.sign>0?offset:f.len-offset,id:city.points.length,
      note:'Вывеска на снимке здания. Работа заведения не проверена.'}
    city.places.add(o);city.points.push(o);b.stores.push(o)
  }
  layouts.delete(b)
}
