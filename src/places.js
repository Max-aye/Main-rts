import {readCoordinates,coordinateTarget} from './coordinates.js'
import {RAD,TAU,edge,along,dist2,bearing,clamp,closestOnPath,inArea} from './geo.js'

import {displayShape,frontage,siteNotes} from './frontage.js'
import {bays} from './centre.js'

function parked(x,z){
  return bays.some(({f,t,d,wide,depth})=>Math.abs((x-f.x)*f.u+(z-f.z)*f.v-t)<wide*.5+.5&&Math.abs((z-f.z)*f.u-(x-f.x)*f.v-d)<depth*.5+.3)
}
export const types={
  hot:'Избранные виды',shop:'Магазины',food:'Кафе и рестораны',health:'Здоровье',service:'Услуги',
  sight:'Достопримечательности',park:'Природа',stop:'Транспорт',hotel:'Гостиницы',sport:'Спорт',
  school:'Образование',other:'Места',address:'Адрес',street:'Улица',district:'Район',pin:'Точка на карте',saved:'Сохранённые'
}
export const subtypes={
  supermarket:'Супермаркет',convenience:'Продукты',mall:'Торговый центр',clothes:'Одежда',hardware:'Хозтовары',
  pharmacy:'Аптека',cafe:'Кафе',fast_food:'Быстрое питание',restaurant:'Ресторан',library:'Библиотека',
  university:'Университет',school:'Школа',kindergarten:'Детский сад',hospital:'Больница',bus_stop:'Остановка',
  kiosk:'Киоск',shoes:'Обувь',outpost:'Пункт выдачи',florist:'Цветы',cinema:'Кинотеатр',theatre:'Театр',museum:'Музей',
  bakery:'Выпечка',hairdresser:'Парикмахерская',beauty:'Салон красоты',bank:'Банк',fuel:'АЗС',car_repair:'Автосервис',
  electronics:'Электроника',mobile_phone:'Мобильная связь',civic:'Общественное здание',monument:'Памятник',
  drinks:'Напитки',alcohol:'Напитки',sports:'Спорттовары',memorial:'Мемориал',marketplace:'Рынок',peak:'Сопка',
  pedestrian:'Пешеходная площадь',church:'Храм',post_office:'Почта',books:'Книжный магазин',dentist:'Стоматология',pet:'Зоомагазин'
}
export const stops=[
 ['spire','Дом со шпилем','Площадь Ленина',11.3,8.55,204,13,0,'проспект Ленина, 21'],
 ['amur','Набережная Амура','Набережная Амура',1130,2302,82,2,0,'парк Первостроителей'],
 ['drama','Драматический театр','Театральная площадь',321,1613,227.2,6,0,'проспект Первостроителей, 11'],
 ['kazan','Казанский храм','Казанский храм',-601,449,58,18,0,'проспект Первостроителей, 28'],
 ['rail','Железнодорожный вокзал','Вокзальная площадь',-1271.83,-173.3,352.15,4,0,'Магистральное шоссе, 2'],
 ['dk','ДК Авиастроителей','Дземги',4360,-3210,276,8,0,'улица Калинина, 7'],
 ['river','Речной вокзал','Речной вокзал',1258.397,2126.003,114.92,8,0,'Набережная улица, 7'],
 ['silinka','Силинский лес','Силинский лес',2203,-1966,154,3,0,'Долина Силинки'],
 ['town','Дом Советов','Аллея Труда',1198,926,344,12,0,'аллея Труда, 13'],
 ['pier','У причала','Набережная Амура',1250,2240,87,2,0,'Причал у речного вокзала'],
 ['founders','Памятник Первостроителям','Парк Первостроителей',1054.5,2317.3,235,10,0,'Набережная Амура'],
 ['builders','ДК Строителей','Красногвардейская улица',81,31,138,9,0,'Красногвардейская улица, 35'],
 ['garden','Вход в парк Строителей','Парк Строителей',234,-40,155,4,0,'Красногвардейская улица'],
 ['post','Главпочтамт','Проспект Мира',913,787,293,9,0,'проспект Мира, 27'],
 ['skate','Скейт-парк у Амура','Набережная Амура',1526.051,2022.916,-106.43,2,0,'Спортивные площадки'],
 ['fountain','Фонтан на набережной','Набережная Амура',1651.798,1917.89,93.56,1,0,'Набережная у улицы Кирова'],
 ['rotunda','Ротонда','Набережная Амура',1784.12,1841.597,101.57,7,0,'улица Кирова, 2'],
 ['bank','Берег Силинки','Берег Силинки',573.32,-3589.26,-63,-13,0,'Песчаная отмель'],
 ['mylka','Озеро Мылка','Озеро Мылка',-2513.49,3461.45,-107,-11,0,'Северный берег'],
 ['khorpy','Озеро Хорпы','Озеро Хорпы',8766.06,-8881.38,-65.28,-11,0,'Южный берег'],
 ['stele','Город трудовой доблести','Сквер Будущего',-726.47,685.82,204.6,17,0,'Улица Васянина и проспект Ленина'],
 ['gagarin','Парк Гагарина','Вход в парк Гагарина',4677.68,-3730.87,185.1,5.25,0,'Советская улица'],
 ['bridge','Мост через Амур','Мост через Амур',2354,8301,257,-9,20,'Правый берег · Пивань'],
 ['sky','Город с высоты','Центральный округ',160,285,328,-30,132,'Свободный полёт']
].map(([key,name,local,x,z,az,pitch,height,address])=>({type:'hot',key,name,local,x,z,az,pitch,height,address,hot:true}))
export const titleOf=o=>o.name||subtypes[o.sub]||types[o.type]||'Место'
export const descOf=o=>o.address||subtypes[o.sub]||types[o.type]||'Место'
export const labelOf=o=>subtypes[o.sub]||types[o.type]||'Место'
export const capital=s=>s?s[0].toUpperCase()+s.slice(1):''
export function formatDistance(d){
  return d<995?Math.round(d)+' м':(d/1000).toFixed(d<9900?1:0).replace('.',',')+' км'
}
export function normalized(s){
  return String(s).toLowerCase().replaceAll('ё','е').replace(/([а-яa-z])(\d)/g,'$1 $2')
   .replace(/[^а-яa-z0-9/]+/g,' ').replace(/(^| )(проспект|просп|пр т|пр|улица|ул|пер|переулок|бульвар|шоссе|ш|пл|площадь|дом|д)(?= |$)/g,' ').replace(/\s+/g,' ').trim()
}
// Preserve the distinction between e.g. Площадь Юности and Бульвар
// Юности for ranking, even when both share a short search key.
const literal=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9/]+/g,' ').trim()
export class Catalogue {
  constructor(city){
    siteNotes(city)
    this.city=city
    const entries=[...stops,...city.points]
    const groups=new Map(),addresses=this.addresses=new Map()
    const rank=o=>(o.stores?.length||0)*500+Math.abs(o.box[2]-o.box[0])*Math.abs(o.box[3]-o.box[1])/(1+o.base)
    for(const o of city.houses)if(o.address&&/\d/.test(o.address)){
      const list=groups.get(o.address)||[]
      const i=list.findIndex(q=>q.siblings&&q.siblings===o.siblings||dist2(q.x,q.z,o.x,o.z)<=115**2)
      if(i<0)list.push(o)
      else if(rank(list[i])<rank(o))list[i]=o
      groups.set(o.address,list)
    }
    for(const [name,list] of groups){
      const preferred=list.length>1?list.find(o=>city.inCity(o.x,o.z))||list[0]:list[0]
      addresses.set(name,preferred)
      for(const o of list){
        const address=city.locality(o.x,o.z)
        const outside=!city.inCity(o.x,o.z)
        entries.push({name,type:'address',x:o.x,z:o.z,building:o,outside,
          address:list.length>1||outside?address:undefined})
      }
    }
    const streets=new Map()
    for(const o of city.ways){
      if(!o.name||o.k>6||o.k<2)continue
      const len=Math.hypot(o.box[0]-o.box[2],o.box[1]-o.box[3])
      const outside=!city.inCity(o.x,o.z)
      const address=outside?city.locality(o.x,o.z):undefined
      const key=o.name+'#'+(address||'')
      if(!streets.has(key)||streets.get(key).len<len){
        const q=closestOnPath(o.x,o.z,o.p)
        streets.set(key,{x:q.x,z:q.z,name:capital(o.name),type:'street',len,road:o,address,outside})
      }
    }
    for(const o of city.labels){
      if(o.type==='address'){
        if(!addresses.has(o.name))entries.push(o)
      }else if(o.name&&o.type!=='locality')entries.push({...o,type:'district'})
    }
    this.all=entries.concat([...streets.values()])
    this.all.forEach((o,i)=>{
      o.uid=i
      o.keyText=normalized(titleOf(o))
      o.fullText=[o.keyText,normalized(o.address||''),normalized(labelOf(o))].join(' ')
      if(o.hot&&o.local)o.fullText+=' '+normalized(o.local)
    })
  }
  tenants(o){
    const b=o.building||(o.hot&&o.address&&this.addresses.get(o.address))
    const stores=b?.siblings?b.siblings.flatMap(q=>q.stores||[]):b?.stores||[]
    return stores.filter(s=>s!==o&&s.name&&s.name!==o.name)
      .sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  }
  coordinates(pair){
    const pin=coordinateTarget(this.city,pair)
    if(!pin)return null
    const {x,z}=pin
    pin.building=this.city.buildings.at(x,z).find(o=>inArea(x,z,o)&&o.base<1.6&&o.type!=='canopy')
    pin.name=pin.building?.address||pin.building?.name||this.location(pin)
    return pin
  }
  search(query,category,pos,favorites=[]){
    const xy=readCoordinates(query)
    if(xy){
      const o=this.coordinates(xy)
      return o?[{o,d:Math.hypot(pos.x-o.x,pos.z-o.z),score:40}]:[]
    }
    const q=normalized(query),words=q.split(' ').filter(Boolean),entered=literal(query)
    const source=category==='saved'?favorites:!q&&category==='hot'?stops:this.all
    const results=[]
    for(const o of source){
      if(!['saved','hot','all'].includes(category)&&o.type!==category)continue
      let score=0
      if(q){
        if(!words.every(w=>o.fullText?.includes(w)||!o.fullText&&normalized(o.name).includes(w)))continue
        if(o.keyText===q)score=30
        else if(o.keyText?.startsWith(q))score=19
        else if(o.keyText?.includes(q))score=13
        else if(o.fullText?.includes(q))score=6
        if(o.keyText===q&&entered!==q&&literal(titleOf(o))===entered)score+=14
        if(o.hot&&o.local&&literal(o.local)===entered)score=Math.max(score,32)
        if(o.sub==='pedestrian'&&/^(?:пл|площадь) /.test(entered)&&o.keyText===q)score+=9
        if(o.hot)score+=5
        if(o.type==='street')score+=4
        if(o.type==='address'&&!/\d/.test(q))score-=8
        if(o.name)score+=1
        if(o.outside)score-=.6
      }
      const d=Math.hypot(pos.x-o.x,pos.z-o.z)
      results.push({o,d,score})
    }
    if(q||!['hot','saved'].includes(category))results.sort((a,b)=>b.score-a.score||a.d-b.d)
    return results
  }
  at(x,z,meters=12){
    const hot=stops.find(o=>Math.hypot(o.x-x,o.z-z)<meters)
    const poi=this.city.places.nearest(x,z,meters,p=>p.name)
    if(hot||poi)return hot||poi
    const b=this.city.buildings.at(x,z).find(o=>inArea(x,z,o))
    if(b?.address||b?.name){
      return {x,z,name:b.name||b.address,address:b.name?b.address:'',type:'address',building:b}
    }
    const [lon,lat]=this.city.toLonLat(x,z)
    const road=this.city.nearestLine(x,z,65,o=>o.k<=6&&o.name)
    return {x,z,type:'pin',name:road?capital(road.o.name):'Точка на карте',address:lat.toFixed(5)+'°, '+lon.toFixed(5)+'°'}
  }
  location(p){
    let label='',best=1
    for(const o of stops){
      if(o.height&&!p.alt||o.height===0&&p.alt>85)continue
      const d=Math.hypot(o.x-p.x,o.z-p.z)/(o.key==='amur'?111:o.key==='spire'?73:o.key==='silinka'?160:o.height?330:69)
      if(d<best){best=d;label=o.local}
    }
    if(label)return label
    if(this.city.bridge.sample(p.x,p.z)!=null)return 'Мост через Амур'
    if(p.x>450&&p.x<1550&&Math.abs(.81*p.x+p.z-3210)<90)return 'Набережная Амура'
    const a=this.city.nearestLine(p.x,p.z,146,o=>o.k<=6&&o.name)
    if(a)return capital(a.o.name)
    const park=this.city.areas.at(p.x,p.z).find(o=>o.name&&o.type==='park'&&inArea(p.x,p.z,o))
    if(park)return capital(park.name)
    if(this.city.water(p.x,p.z))return 'Над водой'
    if(!this.city.inCity(p.x,p.z))return this.city.locality(p.x,p.z)
    return p.x>2600&&p.z<-1500?'Ленинский округ':'Центральный округ'
  }
  pose(o){
    const city=this.city
    let x=o.x,z=o.z,yaw=(o.az??0)*RAD,pitch=(o.pitch??1)*RAD,alt=o.height||0
    if(o.pose)return {...o.pose}
    if(!o.hot&&o.building?.id===74445332){
      if(o.name==='Coffee Like')return {x:284.66,z:1646.62,yaw:-2.318,pitch:.16,alt:0}
      return this.pose(stops.find(k=>k.key==='drama'))
    }
    if(!o.hot&&o.building?.id===76167421){
      if(o.name==='Coffee Like')return {x:732.58,z:262.33,yaw:-1.85,pitch:.16,alt:0}
      return {x:749.69,z:248.74,yaw:-1.777,pitch:.19,alt:0}
    }
    if(!o.hot&&o.name==='Город трудовой доблести')return this.pose(stops.find(k=>k.key==='stele'))
    if(!o.hot&&o.name==='Парк Культуры и Отдыха им. Ю.А. Гагарина')return this.pose(stops.find(k=>k.key==='gagarin'))
    if(!o.hot&&o.name==='Парк Строителей')return this.pose(stops.find(k=>k.key==='garden'))
    if(!o.hot&&o.name==='Первостроителям')return this.pose(stops.find(k=>k.key==='founders'))
    if(!o.hot&&o.name==='Памятник В.И.Ленину')return {x:83.8,z:33.2,yaw:-.748,pitch:.129,alt:0}
    if(!o.hot&&o.name==='Летняя сцена')return {x:1015,z:2291,yaw:-2.332,pitch:.104,alt:0}
    if(o.type==='address'||o.note&&['Букет','Банк Уссури'].includes(o.name)){
      const known=stops.find(stop=>(stop.address===o.name||o.note&&stop.address===o.address)&&dist2(o.x,o.z,stop.x,stop.z)<220**2)
      if(known)return this.pose(known)
    }
    if(o.building&&!o.hot){
      const b=o.building,p=(o.facade?displayShape(b):b).rings[0],front=frontage(b).byItem.get(o)
      let best=-Infinity,found=false
      const evaluate=(f,mid,has)=>{
        const [tx,tz]=along(f,mid)
        const obstacles=city.buildings.query(tx,tz,19).map(displayShape)
        const target=along(f,mid,.052)
        const ideal=has?8.3:15
        const distances=has?[8.3,7.3,6.3,5.25,4.2,3.3,2.4,10.5,12.7]:[15,12,10,8,6,4,2.4]
        for(const shift of [0,2.55,-2.55]){
          if(shift&&(!has||best>=98))break
          for(const d of distances){
            const [X,Z]=along(f,mid+shift,d)
            if(!city.clearance(X,Z,.68)||!city.clearSegment(X,Z,...target,obstacles))continue
            const margin=city.streetMargin(X,Z)
            const isParked=parked(X,Z)||city.areas.at(X,Z).some(a=>a.type==='parking'&&inArea(X,Z,a))
            const foot=city.nearestLine(X,Z,2.12,l=>l.k<=1)
            const walk=margin<.29?-85:isParked?-32:foot?3.5-Math.min(1,foot.d):0
            const score=(has?101:0)-Math.abs(d-ideal)*1.17-Math.abs(shift)*.89+Math.min(f.len,30)*.22+walk
            if(score>best){
              best=score;x=X;z=Z;yaw=bearing(tx-X,tz-Z)
              pitch=clamp(Math.atan2(has?.61:b.h*.34-1.6,d),0,.41)
              found=true
            }
          }
        }
      }
      if(front)evaluate(front.f,front.t,true)
      if(o.facade){
        const q=closestOnPath(o.facade.x,o.facade.z,p,true),f=edge(p,q.edge)
        if(f.len>1.3)evaluate(f,clamp(f.sign>0?q.t*f.len:(1-q.t)*f.len,.6,f.len-.6),true)
      }
      if(!found||best<13)for(let i=0;i<p.length/2;i++){
        const f=edge(p,i)
        if(f.len<1.6)continue
        const has=o.side===i
        evaluate(f,has?clamp(f.sign>0?o.offset:f.len-o.offset,.8,f.len-.8):f.len/2,has)
      }
      if(!found){x=o.x;z=o.z}
    }else if(o.road){
      const q=closestOnPath(x,z,o.road.p)
      yaw=bearing(q.dx,q.dz)
      const off=o.road.w*.5+1.5
      x+=Math.cos(yaw)*off;z+=Math.sin(yaw)*off
    }else if(!o.hot&&o.type!=='pin'){
      const l=city.nearestLine(x,z,65,o=>o.k<4)
      if(l){
        const angle=bearing(o.x-l.x,o.z-l.z)
        const d=clamp(Math.hypot(o.x-l.x,o.z-l.z),5.5,17)
        x=o.x-Math.sin(angle)*d;z=o.z+Math.cos(angle)*d;yaw=angle
      }
    }
    if(alt)return {x,z,yaw,pitch,alt}
    const free=city.free(x,z,38)
    if(!free)return null
    if(!o.hot){
      const road=city.streetMargin(...free)
      if(road<.32||parked(...free)||!city.clearance(...free,.68)){
        const tx=x+Math.sin(yaw)*8,tz=z-Math.cos(yaw)*8
        const buildings=city.buildings.query(x,z,26)
        let score=-Infinity
        for(let l=.8;l<25;l+=l<6?.89:1.55){
          if(score>-l+1.35)break
          for(let k=0;k<18;k++){
            const angle=yaw+k*TAU/18
            const X=x+Math.sin(angle)*l,Z=z-Math.cos(angle)*l
            if(city.streetMargin(X,Z)<.58||parked(X,Z)||!city.clearance(X,Z,.72))continue
            const foot=city.nearestLine(X,Z,2.1,a=>a.k<=1)
            const view=city.clearSegment(X,Z,tx,tz,buildings)
            const distance=Math.hypot(X-tx,Z-tz)
            const rank=-l+(foot?1.32:0)-(view?0:8)-Math.max(0,4-distance)
            if(rank>score){
              score=rank;free[0]=X;free[1]=Z
            }
          }
        }
        if(o.building||o.type==='shop')yaw=bearing(tx-free[0],tz-free[1])
      }
    }
    return {x:free[0],z:free[1],yaw,pitch,alt}
  }
}
