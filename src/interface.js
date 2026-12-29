import {readCoordinates,formatCoordinates} from './coordinates.js'
import {Vector3} from 'three'
import {assetURL,resource,clamp,bearing,dist2,mod,RAD} from './geo.js'
import {icon,initIcons} from './icons.js'
import {miniMap,CityMap} from './map.js'
import {descOf,formatDistance,labelOf,titleOf,stops} from './places.js'
import {qualities} from './render.js'

export const $=id=>document.getElementById(id)
export function recall(key,fallback){
  try{return JSON.parse(localStorage.getItem('amur.3d.'+key))??fallback}catch{return fallback}
}
export function store(key,obj){
  try{localStorage.setItem('amur.3d.'+key,JSON.stringify(obj));return true}catch{return false}
}
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]))
const ext=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' '+icon('ArrowUpRight',14)+'</a>'
const symbol=o=>({shop:'ShoppingBag',food:'Utensils',health:'Hospital',sight:'Landmark',stop:'Bus',street:'Map',hotel:'Bed',district:'MapPinned',address:'Building2',park:'Trees',saved:'Bookmark',hot:'Star'})[o.type]||'MapPin'
const chips={hot:'Прогулки',shop:'Магазины',food:'Еда',saved:'Сохранённые',sight:'Места',health:'Здоровье',stop:'Транспорт',park:'Природа',hotel:'Отели',sport:'Спорт',service:'Услуги',school:'Учёба',all:'Все'}
const days=[['Sun','День'],['Sunset','Закат'],['Moon','Сумерки'],['CloudRain','После дождя']]
const click=(id,fn)=>$(id).onclick=fn
const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v}
const pinId=o=>o.bookmark||[o.name,Math.round(o.x*10),Math.round(o.z*10)].join(':')
const valid=o=>o&&typeof o.name==='string'&&Number.isFinite(o.x)&&Number.isFinite(o.z)&&['x','z','yaw','pitch','alt'].every(k=>Number.isFinite(o.pose?.[k]))
const directions=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ']
const v3=new Vector3()
export class Interface{
  category='hot'
  mode='walk'
  labels=false
  constructor(game){
    this.game=game
    const saved=recall('views',[])
    this.saved=Array.isArray(saved)?saved.filter(valid):[]
    this.map=new CityMap($('city-map'),game,(o,focus)=>this.select(o,focus))
    initIcons()
    let face=''
    for(let d=-90;d<=450;d+=5){
      const large=d%45===0
      face+='<div class="tick'+(large?' long':'')+'" style="left:'+d*2.7+'px">'+(large?'<span>'+directions[mod(d/45,8)]+'</span>':'')+'</div>'
    }
    $('compass-face').innerHTML=face
    for(const id of ['location','mini','open-map'])click(id,()=>this.openMap())
    for(const id of ['back','map-return','close-dlg','pano-back'])click(id,()=>this.close())
    click('shade',e=>{if(e.target===$('shade'))this.close()})
    click('options',()=>this.settings())
    click('help',()=>this.help())
    click('credit',()=>this.sources())
    click('panorama',()=>this.panorama())
    click('expand',()=>this.fullscreen())
    click('audio',()=>this.audio())
    click('fly',()=>game.controller?.toggleFly())
    click('ascend',()=>game.controller?.adjustAltitude(18))
    click('descend',()=>game.controller?.adjustAltitude(-18))
    click('photo',()=>game.photo())
    click('labels',()=>this.toggleLabels())
    click('showHud',()=>this.toggleHud(false))
    click('time',()=>this.drop($('times').hidden))
    click('satellite',async()=>{
      if(!this.map.ortho){
        if(game.g?.ortho)this.map.ortho=game.g.ortho
        else try{
          const layer=new Image();layer.src=assetURL('art/land.webp')
          await layer.decode();this.map.ortho=layer
        }catch{return this.toast('Спутниковый слой недоступен')}
      }
      const on=this.map.satellite=!this.map.satellite
      $('satellite').setAttribute('aria-pressed',String(on))
      $('satellite').innerHTML=icon(on?'Map':'Layers',17)+'<span>'+(on?'Схема':'Спутник')+'</span>'
      text('map-owner',on?'© OpenStreetMap · Copernicus Sentinel-2, 2026':'© OpenStreetMap · ODbL')
      this.map.draw()
    })
    click('zoom-in',()=>this.map.zoom(1.65))
    click('zoom-out',()=>this.map.zoom(1/1.65))
    click('recenter',()=>{this.select(null);this.map.focus(this.game.p,.65)})
    click('save-here',()=>this.saveView())
    click('targetBadge',()=>this.target(null))
    click('follow',()=>{
      const c=this.game.controller
      if(c.stroll)c.manual()
      else c.beginStroll()
      $('view').focus({preventScroll:true})
    })
    document.addEventListener('fullscreenchange',()=>{
      const active=!!document.fullscreenElement
      $('expand').innerHTML=icon(active?'Minimize':'Maximize')
      $('expand').dataset.hint=active?'Выйти из полноэкранного режима':'На весь экран'
    })
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('#controls'))this.drop(false)})
    $('find').oninput=()=>{this.select(null);this.list()}
    $('find').onkeydown=e=>{
      if(e.key==='Enter'&&this.results.length){
        e.preventDefault()
        this.select(this.results[0].o,true)
        $('find').blur()
        $('visit')?.focus()
      }
    }
    $('filters').innerHTML=Object.entries(chips).map(([k,v])=>'<button data-type="'+k+'">'+(k==='saved'?icon('Bookmark',14):'')+v+'</button>').join('')
    $('filters').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX))$('filters').scrollLeft+=e.deltaY}
    $('filters').onclick=e=>{
      const btn=e.target.closest('button')
      if(!btn)return
      const type=btn.dataset.type
      this.category=type===this.category&&type!=='hot'?'hot':type
      if(this.category==='hot')$('find').value=''
      this.select(null);this.list();this.ensureChip()
    }
    $('results').onscroll=()=>{
      const el=$('results')
      if(el.scrollHeight-el.scrollTop-el.clientHeight<140)this.more()
    }
    $('results').onclick=e=>{
      const b=e.target.closest('[data-index]')
      if(b)this.select(this.results[+b.dataset.index].o,true)
    }
    this.time(game.g?.mode||0)
    this.flightState()
    this.activeMarkers=new Map()
  }
  toast(message,duration=2650){
    text('toast',message);$('toast').hidden=false
    clearTimeout(this.timer);this.timer=setTimeout(()=>$('toast').hidden=true,duration)
  }
  tap(x,y){
    const t=$('tapmark')
    t.hidden=true;t.style.left=x+'px';t.style.top=y+'px'
    void t.offsetWidth;t.hidden=false
    t.onanimationend=()=>t.hidden=true
  }
  modeTo(mode){
    this.inspector(null)
    this.drop(false)
    this.mode=mode
    this.game.pause(mode!=='walk')
    $('shade').hidden=mode!=='dialog'
    $('photo-world').hidden=mode!=='pano'
    $('atlas').hidden=mode!=='map'
    $('scene').inert=$('hud').inert=mode!=='walk'
    if(mode!=='pano')$('pano-frame').replaceChildren()
    if(mode==='walk')$('view').focus({preventScroll:true})
    if(mode!=='map')$('find').blur()
    $('toast').hidden=true
  }
  close(){
    if(!this.game.g)return this.openMap()
    this.modeTo('walk')
  }
  escape(){
    if(!$('times').hidden)return this.drop(false)
    if(this.inspected)return this.inspector(null)
    if(this.mode==='map'&&this.map.selected)return this.select(null)
    if(this.mode!=='walk')return this.close()
    if(document.body.classList.contains('clear'))return this.toggleHud(false)
    this.game.controller?.cancel()
  }
  shortcut(code){
    if(this.mode!=='walk'){
      if(this.mode==='map'&&code==='KeyM'||this.mode==='pano'&&code==='KeyP'){this.close();return true}
      return false
    }
    const actions={KeyM:'open-map',KeyF:'fly',KeyK:'photo',KeyL:'labels',KeyP:'panorama',KeyV:'audio',Slash:'help',KeyO:'options'}
    if(actions[code])$(actions[code]).click()
    else if(code==='KeyJ'&&this.game.guide.route)$('follow').click()
    else if(code==='KeyI')this.game.controller.inspect(innerWidth/2,innerHeight/2,true)
    else if(code==='KeyH')this.toggleHud()
    else if(code==='KeyT')this.time((this.game.g.mode+1)%days.length)
    else if(code==='KeyG')this.game.controller.lock()
    else return false
    return true
  }
  drop(open){
    $('times').hidden=!open
    $('time').setAttribute('aria-expanded',open?'true':'false')
  }
  time(i){
    const g=this.game.g
    if(g&&g.mode!==i){g.setTime(i);g.lastShadow=0;this.game.invalidate()}
    $('time').innerHTML=icon(days[i][0])+'<span>'+days[i][1]+'</span>'+icon('ChevronDown',15)
    $('times').innerHTML=days.map(([ic,name],j)=>'<button data-time="'+j+'" class="'+(j===i?'active':'')+'">'+icon(ic,18)+name+(j===i?icon('Check',16):'')+'</button>').join('')
    for(const b of $('times').children)b.onclick=()=>this.time(+b.dataset.time)
    this.drop(false)
  }
  async audio(){
    const a=$('audio')
    a.disabled=true
    try{
      const on=await this.game.ambient.toggle()
      this.game.ambient.update(this.game.city,this.game.p)
      a.innerHTML=icon(on?'Volume2':'VolumeX')
      a.setAttribute('aria-label',(on?'Выключить':'Включить')+' звуки города')
      a.classList.toggle('on',on)
    }catch{this.toast('Браузер не смог включить звук. Попробуйте ещё раз.')}
    finally{a.disabled=false}
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.toast('Полноэкранный режим недоступен. Попробуйте F11.')}
  }
  toggleHud(value=!document.body.classList.contains('clear')){
    document.body.classList.toggle('clear',value)
    $('showHud').hidden=!value
    $('markers').inert=value
  }
  flightState(){
    const h=this.game.p.alt,on=h>0
    $('flying').hidden=!on
    text('altitude',Math.round(h)+' м')
    if(on===this.airborne)return
    this.airborne=on
    const fly=$('fly')
    fly.classList.toggle('on',on);fly.innerHTML=icon(on?'Footprints':'Drone',22)
    const label=on?'Вернуться на землю':'Вид с высоты'
    fly.setAttribute('aria-label',label)
    fly.dataset.hint=label+' · F'
  }
  toggleLabels(){
    this.labels=!this.labels
    $('labels').classList.toggle('on',this.labels)
    $('labels').setAttribute('aria-pressed',String(this.labels))
    this.refresh(true)
    if(this.labels&&!this.activeMarkers.size)this.toast('Осмотритесь вокруг, чтобы увидеть места поблизости')
  }
  markers(){
    const {p,city,g,destination}=this.game
    const objects=[]
    if(destination)objects.push(destination)
    if(this.labels){
      const near=city.places.query(p.x,p.z,135+p.alt).filter(o=>o.name)
      near.push(...stops.filter(o=>!o.height))
      near.sort((o,t)=>dist2(p.x,p.z,o.x,o.z)-dist2(p.x,p.z,t.x,t.z))
      objects.push(...near)
    }
    const seen=new Set(),boxes=[]
    for(const o of objects){
      if(seen.has(o))continue
      const d=Math.hypot(o.x-p.x,o.z-p.z)
      if(d<1.6||(o!==destination&&d>145+p.alt))continue
      const y=city.walkHeight(o.x,o.z)+Math.min(11,2.85+d*.025)+p.alt*.035
      v3.set(o.x,y,o.z).project(g.camera)
      if(v3.z>1||v3.z<0||Math.abs(v3.x)>.92||Math.abs(v3.y)>.94)continue
      const l=(v3.x+1)*innerWidth/2,t=(1-v3.y)*innerHeight/2-14
      const w=clamp(28+titleOf(o).length*4,50,109)
      if(t<118||t>innerHeight-83||l<w||l>innerWidth-w-12)continue
      if(boxes.some(b=>Math.abs(l-b.l)<b.w+w+6&&Math.abs(t-b.t)<47))continue
      boxes.push({l,t,w});seen.add(o)
      let el=this.activeMarkers.get(o)
      if(!el){
        el=document.createElement('button')
        el.innerHTML=icon(o===destination?'Target':symbol(o),15)+'<span>'+esc(titleOf(o))+'</span>'
        el.onclick=()=>{this.openMap();this.select(o,true)}
        this.activeMarkers.set(o,el);$('markers').appendChild(el)
      }
      el.style.left=Math.round(l)+'px';el.style.top=Math.round(t)+'px'
      if(seen.size>9)break
    }
    for(const [o,el] of this.activeMarkers)if(!seen.has(o)){el.remove();this.activeMarkers.delete(o)}
  }
  inspector(hit){
    const panel=$('house')
    if(!hit){
      if(this.inspected){panel.hidden=true;panel.replaceChildren();this.inspected=null}
      return
    }
    if(document.pointerLockElement)document.exitPointerLock()
    const {p,catalogue,city}=this.game
    const {building:b,shop,distance,point}=hit
    this.inspected={x:p.x,z:p.z,alt:p.alt,yaw:p.yaw,pitch:p.pitch}
    const landmark=b.address&&stops.find(o=>o.address===b.address&&dist2(o.x,o.z,b.x,b.z)<220**2)
    const address={type:'address',name:b.address||b.name||'Здание без адреса',building:b,x:b.x,z:b.z}
    const current=shop||address
    const title=shop?.name||landmark?.name||b.name||b.address||'Здание'
    const subtitle=[b.address!==title?b.address:'',shop?labelOf(shop):'',!b.address?city.toLonLat(point.x,point.z).reverse().map(v=>v.toFixed(5)+'°').join(', '):'',formatDistance(distance)].filter(Boolean)
    const tenants=catalogue.tenants(address).filter(o=>o!==shop&&o.name!==title)
    const list=tenants.map((s,i)=>'<button data-entry="'+i+'">'+icon(symbol(s),15)+'<span>'+esc(s.name)+'</span>'+icon('ChevronRight',15)+'</button>').join('')
    const block=tenants.length?'<div class="house-title">'+(shop?'Ещё в этом здании':'В этом здании')+' · '+tenants.length+'</div><div class="house-list">'+list+'</div>':''
    panel.hidden=false
    panel.innerHTML='<header><div><h3>'+esc(title)+'</h3><small>'+esc(subtitle.join(' · '))+'</small></div><button id="leave-house" aria-label="Закрыть сведения">'+icon('X',17)+'</button></header>'+
        (shop?.note?'<p>'+esc(shop.note)+'</p>':'')+block+
        '<footer><button class="pill primary" id="house-map">'+icon('Map',16)+'На карте</button><button class="pill glass" id="house-near">'+icon('Footprints',16)+'Подойти</button></footer>'
    const onMap=o=>{this.openMap();this.select(o,true)}
    for(const row of panel.querySelectorAll('[data-entry]'))row.onclick=()=>onMap(tenants[+row.dataset.entry])
    click('leave-house',()=>this.inspector(null))
    click('house-map',()=>onMap(current))
    click('house-near',()=>{
      const goal=shop||{...address,type:'facade',name:title,facade:point}
      if(p.alt)return this.game.travel(goal)
      this.target(goal)
      if(this.game.guide.route)this.game.controller.beginStroll()
    })
  }
  walkState(){
    const walking=!!this.game.controller?.stroll
    const btn=$('follow')
    btn.hidden=!this.game.destination||!this.game.guide.route
    if(!btn.hidden){
      btn.innerHTML=icon(walking?'Pause':'Play',15)+(walking?'Пауза':'Идти')
      btn.title=walking?'Приостановить прогулку · J':'Идти по маршруту · J'
      btn.setAttribute('aria-pressed',String(walking))
    }
  }
  arrive(o){
    this.target(null)
    this.toast('Вы на месте · '+titleOf(o),3500)
  }
  target(o){
    this.game.controller?.manual()
    this.game.destination=o
    this.game.guide.set(this.game.p,o)
    $('walking').hidden=$('targetBadge').hidden=!o
    this.walkState()
    if(o){
      $('targetBadge').innerHTML=icon('Navigation2',16)+'<span>'+esc(titleOf(o))+'</span><b></b>'+icon('X',15)
      $('targetBadge').title='Завершить маршрут'
      this.close()
      const path=this.game.guide.route
      if(!path)this.toast(this.game.p.alt?'В полёте стрелка показывает направление по прямой':'Связный путь не найден. Стрелка показывает направление по прямой.',3800)
    }
    this.refresh(true)
  }
  refresh(force=false){
    const {p,city,catalogue,destination}=this.game
    const now=performance.now()
    const start=this.inspected
    if(start&&(dist2(start.x,start.z,p.x,p.z)>13||Math.abs(start.alt-p.alt)>6||Math.cos(p.yaw-start.yaw)<.79||Math.abs(p.pitch-start.pitch)>.54))this.inspector(null)
    const heading=mod(p.yaw/RAD,360)
    const guide=this.game.guide
    const leg=destination?guide.follow(p):null
    if(leg&&$('follow').hidden===!!guide.route)this.walkState()
    if(leg&&!this.game.controller?.stroll&&leg.meters<3.6&&Math.abs(p.alt-(guide.goal.alt||0))<12){
      this.arrive(destination)
      return
    }
    $('compass-face').style.transform='translate3d('+(-heading*2.7).toFixed(2)+'px,0,0)'
    if(force||!this.lastMini||now-this.lastMini>64){
      miniMap($('mini-map'),city,p,destination,guide)
      this.lastMini=now
    }
    if(force||!this.lastLocation||now-this.lastLocation>314){
      text('where',catalogue.location(p))
      text('town-name',city.inCity(p.x,p.z)?'Комсомольск-на-Амуре':city.locality(p.x,p.z))
      this.lastLocation=now
    }
    if(destination){
      const dx=leg.next.x-p.x,dz=leg.next.z-p.z
      $('targetBadge').querySelector('svg').style.transform='rotate('+((bearing(dx,dz)-p.yaw)/RAD)+'deg)'
      $('targetBadge').querySelector('b').textContent=formatDistance(leg.meters)
    }
    if(this.labels||destination||this.activeMarkers.size)this.markers()
  }
  ensureChip(){
    const el=$('filters').querySelector('.active')
    if(el)el.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  openMap(){
    this.modeTo('map')
    this.category='hot';$('find').value='';$('filters').scrollLeft=0
    this.select(null);this.list()
    const {p}=this.game
    if(this.game.destination)this.map.overview(this.game.guide,p)
    else this.map.focus(p,innerWidth<750||p.alt>100?.098:.157)
    if(!this.game.g){
      $('map-return').hidden=$('back').hidden=$('save-here').hidden=true
      document.querySelector('.catalog-note').textContent='3D требует WebGL 2. Выберите точку для просмотра панорамы.'
    }
  }
  list(){
    const game=this.game,query=$('find').value.trim()
    this.results=game.catalogue.search(query,this.category,game.p,this.saved)
    $('results').replaceChildren();$('results').scrollTop=0;this.next=0
    for(const btn of $('filters').children){
      const on=btn.dataset.type===this.category&&(!query||this.category!=='hot')
      btn.classList.toggle('active',on)
      btn.setAttribute('aria-pressed',String(on))
    }
    const hot=!query&&this.category==='hot'
    text('found',hot?'Места для прогулки':'Найдено '+this.results.length.toLocaleString('ru'))
    this.map.items=this.results.slice(0,170).map(r=>r.o)
    this.map.highlight=!hot;this.map.draw()
    this.more()
    if(this.results.length===0){
      if(readCoordinates(query)){
        $('results').innerHTML='<div class="no-results">Координаты за пределами карты Комсомольска-на-Амуре и окрестностей.</div>'
        return
      }
      const empty=this.category==='saved'&&!query
      $('results').innerHTML='<div class="no-results">'+(empty?'Здесь будут ваши закладки. Нажмите «Сохранить вид», чтобы запомнить место и направление камеры.':'Ничего не найдено. Попробуйте другую категорию или часть названия.')+'</div>'
    }
  }
  more(){
    const page=this.results.slice(this.next,this.next+45)
    if(!page.length)return
    $('results').insertAdjacentHTML('beforeend',page.map(({o,d},j)=>{
      const pic=o.hot?'<img class="thumb" alt="" src="'+esc(assetURL('art/places/'+o.key+'.webp'))+'">':'<span class="symbol">'+icon(symbol(o),19)+'</span>'
      const sub=descOf(o)
      return '<button class="result" data-index="'+(this.next+j)+'">'+pic+'<span class="data"><b>'+esc(titleOf(o))+'</b><small>'+esc(sub)+'</small></span><span class="distance">'+formatDistance(d)+'</span></button>'
    }).join(''))
    this.next+=page.length
  }
  saveView(){
    const {p,g,catalogue}=this.game
    const name=catalogue.location(p)
    const data={name,x:p.x,z:p.z,type:'saved',address:(p.alt?'Высота '+Math.round(p.alt)+' м':'С земли')+' · '+days[g.mode][1],pose:{...p},mode:g.mode,bookmark:'view'+Date.now(),fov:g.fov}
    this.saved.unshift(data)
    this.persist()
    this.category='saved';$('find').value=''
    this.list();this.ensureChip();this.select(data,true)
  }
  persist(){
    const ok=store('views',this.saved)
    this.toast(ok?'Закладки обновлены':'Закладки сохранятся только до закрытия страницы')
  }
  bookmark(o){
    const id=pinId(o),i=this.saved.findIndex(f=>f.bookmark===id)
    if(i>=0)this.saved.splice(i,1)
    else{
      const pose=this.game.catalogue.pose(o)
      if(!pose)return this.toast('Не удалось найти свободное место рядом')
      this.saved.unshift({name:titleOf(o),address:descOf(o),x:o.x,z:o.z,bookmark:id,type:'saved',pose})
    }
    this.persist()
    if(this.category==='saved'){this.list();this.select(null)}
    else this.select(o,false)
  }
  async copyCoordinates(o){
    const value=formatCoordinates(this.game.city,o)
    try{
      await navigator.clipboard.writeText(value)
      this.toast('Координаты скопированы · '+value)
    }catch{
      // Browsers can disallow programmatic clipboard writes in an iframe.
      if(this.map.selected!==o)return
      const input=$('coordinates')
      input.hidden=false;input.focus();input.select()
      this.toast('Скопируйте выделенные координаты')
    }
  }
  select(o,focus=false){
    const {p,g}=this.game
    this.map.selected=o
    $('selection').hidden=!o
    for(const el of $('results').querySelectorAll('[data-index]'))el.classList.toggle('selected',this.results[+el.dataset.index].o===o)
    if(!o){this.map.draw();return}
    if(focus){
      const scale=o.hot?.43:o.type==='district'?.129:.99
      this.map.focus(o,scale)
    }else this.map.draw()
    const bookmarked=this.saved.some(f=>f.bookmark===pinId(o))
    const dist=formatDistance(Math.hypot(o.x-p.x,o.z-p.z))
    const secondary=descOf(o)
    const parts=[o.type!=='hot'&&o.type!=='saved'&&secondary!==labelOf(o)&&o.name?labelOf(o):'',secondary===titleOf(o)?'':secondary,dist].filter(Boolean)
    const action=p.alt||o.height||o.pose?.alt?'Ориентир':'Маршрут'
    const coordinates=formatCoordinates(this.game.city,o)
    const saveHint=bookmarked?'Удалить из сохранённых':'Добавить в сохранённые'
    $('selection').innerHTML='<div class="selection-top"><div class="copy"><h3>'+esc(titleOf(o))+'</h3><small>'+esc(parts.join(' · '))+'</small>'+(o.note?'<small>'+esc(o.note)+'</small>':'')+'<input id="coordinates" aria-label="Координаты" readonly hidden value="'+coordinates+'"></div><button id="copy-coordinates" aria-label="Копировать координаты" title="Копировать координаты · '+coordinates+'">'+icon('Copy',16)+'</button><button id="unsel" aria-label="Снять выделение">'+icon('X',19)+'</button></div><div class="footrow">'+
       '<button class="pill primary" id="visit">'+icon(g?'Footprints':'panorama',19)+(g?'Перейти':'Панорама')+'</button>'+
       (g?'<button class="pill glass" id="target" aria-label="'+action+'">'+icon('Navigation2',16)+action+'</button>'+
       '<button class="pill glass small-icon '+(bookmarked?'active':'')+'" id="bookmark" title="'+saveHint+'" aria-label="'+saveHint+'">'+icon(bookmarked?'BookmarkCheck':'Bookmark',18)+'</button>':'')+'</div>'
    const tenants=this.game.catalogue.tenants(o)
    if(tenants.length){
      const items=tenants.map((s,i)=>'<button data-tenant="'+i+'">'+icon(symbol(s),16)+'<span>'+esc(titleOf(s))+'</span><small>'+esc(labelOf(s))+'</small></button>').join('')
      $('selection').querySelector('.footrow').insertAdjacentHTML('beforebegin','<details id="co-located"><summary>В этом здании · '+tenants.length+'</summary><div>'+items+'</div></details>')
      for(const row of $('co-located').querySelectorAll('button')){
        row.onclick=()=>{this.select(tenants[+row.dataset.tenant],true);$('visit').focus({preventScroll:true})}
      }
    }
    $('selection').scrollTop=0
    click('copy-coordinates',()=>this.copyCoordinates(o))
    click('unsel',()=>this.select(null))
    click('visit',()=>{
      if(g)this.game.travel(o)
      else{
        const pose=this.game.catalogue.pose(o)||{x:o.x,z:o.z,yaw:0,pitch:0,alt:0}
        Object.assign(p,pose);this.panorama()
      }
    })
    if(g){
      click('target',()=>this.target(o))
      click('bookmark',()=>this.bookmark(o))
    }
  }
  panorama(){
    const {p,city,catalogue}=this.game
    const [lon,lat]=city.toLonLat(p.x,p.z).map(x=>x.toFixed(7))
    const heading=mod(p.yaw/RAD,360).toFixed(1),pitch=(p.alt?0:clamp(p.pitch/RAD,-42,45)).toFixed(1)
    const params=new URLSearchParams({ll:lon+','+lat,l:'stv,sta','panorama[point]':lon+','+lat,'panorama[direction]':heading+','+pitch,'panorama[span]':'110,60',z:17})
    const yandex='https://yandex.ru/maps/?'+params
    const google='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat+','+lon+'&heading='+heading+'&pitch='+pitch
    const gis='https://2gis.ru/komsomolsk?m='+lon+'%2C'+lat+'%2F17'
    text('pano-place',catalogue.location(p))
    $('other-maps').innerHTML=ext(yandex,'Яндекс')+ext(google,'Google')+ext(gis,'2ГИС')
    this.modeTo('pano')
    if(!this.game.g)$('pano-back').querySelector('span').textContent='К карте'
    const frame=$('pano-frame')
    frame.replaceChildren()
    const hint=document.createElement('div')
    hint.className='pano-hint'
    hint.innerHTML=navigator.onLine?'Открываем панораму…':'Для уличных панорам нужен интернет'
    frame.appendChild(hint)
    if(!navigator.onLine)return
    const iframe=document.createElement('iframe')
    iframe.title='Уличная панорама Яндекса'
    iframe.allowFullscreen=true
    iframe.referrerPolicy='strict-origin-when-cross-origin'
    iframe.src='https://yandex.ru/map-widget/v1/?'+params
    iframe.onload=()=>hint.remove()
    frame.appendChild(iframe)
    text('pano-info','Снимки есть не на всех улицах. Если видна только карта, выберите улицу с панорамой или откройте другой сервис.')
    $('pano-back').focus()
  }
  dialog(title,content){
    this.modeTo('dialog')
    text('modal-heading',title)
    $('contents').innerHTML=content
    $('dialog').scrollTop=0
    $('close-dlg').focus({preventScroll:true})
  }
  settings(){
    const {options:opt,g}=this.game
    const more=(id,ic,title)=>'<button id="'+id+'" class="more">'+icon(ic,19)+title+icon('ChevronRight',18)+'</button>'
    const range=(id,label,min,max,step,v,suffix)=>'<label class="row" for="'+id+'">'+label+'<output id="'+id+'-val">'+v+suffix+'</output></label><input id="'+id+'" class="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" type="range">'
    const toggle=(id,label)=>'<div class="row">'+label+'<button class="tog" role="switch" aria-label="'+label+'" aria-checked="'+opt[id]+'" id="'+id+'"></button></div>'
    this.dialog('Настройки','<div class="row">Качество графики</div><div class="segments" id="quality">'+qualities.map((q,i)=>'<button class="'+(opt.quality===i?'active':'')+'">'+q.name+'</button>').join('')+'</div>'+
      '<p>«Экономия» уменьшает дальность прорисовки и плотность деревьев. Попробуйте её, если прогулка идёт рывками.</p>'+
      range('fov','Угол обзора',38,86,1,Math.round(opt.fov),'°')+range('sensitivity','Чувствительность обзора',30,250,5,Math.round(opt.sensitivity*100),'%')+
      toggle('adaptive','Упрощать графику при движении')+
      toggle('bob','Покачивание при ходьбе')+toggle('traffic','Движение транспорта')+
      '<hr>'+more('open-help','Keyboard','Управление')+more('hide-hud','EyeOff','Скрыть интерфейс')+more('open-sources','Info','О городе и данных'))
    click('open-help',()=>this.help())
    click('open-sources',()=>this.sources())
    click('hide-hud',()=>{this.close();this.toggleHud(true)})
    Array.from($('quality').children).forEach((btn,i)=>btn.onclick=()=>{
      if(i===opt.quality)return
      this.close();this.game.changeQuality(i)
    })
    for(const key of ['fov','sensitivity']){
      $(key).oninput=()=>{
        const v=+$(key).value
        opt[key]=key==='fov'?v:v/100
        text(key+'-val',v+(key==='fov'?'°':'%'))
        if(key==='fov'){g.fov=v;g.resize();this.game.invalidate()}
        store('settings',opt)
      }
    }
    for(const key of ['bob','traffic','adaptive'])click(key,()=>{
      opt[key]=!opt[key]
      if(key==='adaptive')this.game.motionQuality.reset()
      $(key).setAttribute('aria-checked',String(opt[key]))
      store('settings',opt)
      this.game.invalidate()
    })
  }
  help(){
    const keys=[
      ['Ходьба и бег','W A S D','Shift'],['Вперёд, назад и поворот','↑ ↓ ← →'],['Свободное вращение мышью','G'],['Подняться или приземлиться','F'],['Выше и ниже','E','Q'],['Осмотреть дом в центре экрана','I'],['Идти по маршруту или сделать паузу','J'],['Карта и панорама','M','P'],['Места рядом и снимок','L','K'],['Свет, погода и звук','T','V'],['Скрыть интерфейс','H'],['Закрыть окно, отпустить мышь','Esc']
    ]
    this.dialog('Управление','<p>Потяните за экран, чтобы осмотреться. Нажмите на дом или вывеску, чтобы узнать адрес и посмотреть список организаций. Дважды нажмите на землю, чтобы пройти к этой точке. Колесо мыши меняет угол обзора, а в полёте регулирует высоту.</p>'+
      '<p>На телефоне двигайтесь джойстиком слева. Для бега отклоните его до края. Вторым пальцем поворачивайте камеру.</p>'+
      '<p>В поиске карты можно ввести адрес, название места или координаты, например 50.55, 137.008. На карте нажмите «Перейти» для быстрого перемещения или «Маршрут» для пешей прогулки. Нажмите «Идти», чтобы двигаться автоматически и смотреть по сторонам. Клавиши движения и джойстик возвращают управление. Стрелка указывает на следующий поворот. Нажмите на неё для отмены маршрута. Пунктир показывает направление по прямой.</p>'+
      keys.map(([name,...list])=>'<div class="row"><span>'+name+'</span><span>'+list.map(k=>'<kbd>'+k+'</kbd>').join(' ')+'</span></div>').join('')+
      '<div class="footrow"><button id="lock" class="pill glass">'+icon('Mouse',17)+'Захват мыши</button><button id="ok" class="pill primary">Понятно</button></div>')
    if(!this.game.g.canvas.requestPointerLock||matchMedia('(pointer:coarse)').matches)$('lock').hidden=true
    click('ok',()=>this.close())
    click('lock',()=>{this.close();this.game.controller.lock()})
  }
  sources(){
    this.dialog('О городе и данных','<div class="sources">'+
      '<b>Комсомольск-на-Амуре</b><p>Интерактивная 3D-реконструкция города и окрестностей. Улицы, контуры зданий и названия взяты из открытых карт. Высота части домов, фасады, расположение вывесок и озеленение приблизительные. Машины, теплоход и прохожие моделируются в игре. Маршруты предназначены для виртуальной прогулки. Допуск на территории и состояние переходов на местности не проверены.</p>'+
      '<p>Справочник может быть неполным. Для сравнения с фотографиями откройте «Панораму». Снимки поставщиков загружаются отдельно через интернет, а их даты и покрытие различаются.</p><hr>'+
      '<b>Карта и места</b><p>© '+ext('https://www.openstreetmap.org/copyright','Участники OpenStreetMap')+' · ODbL 1.0. Выгрузка '+ext('https://download.geofabrik.de/russia/far-eastern-fed-district.html','Geofabrik')+' от 28.12.2026. Дополнения AllThePlaces (CC0) из '+ext('https://overturemaps.org/','Overture Maps')+'.</p>'+
      '<b>Рельеф и растительность</b><p>'+ext('https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM','Copernicus DEM GLO-30')+'. Спутниковая подложка собрана из снимков '+ext('https://dataspace.copernicus.eu/','Copernicus Sentinel-2')+' от 30 августа и 24 июля 2026 года. В оценке растительности также учтены снимки от 19 сентября, 8 декабря и 5 января того же года. Породы и расположение деревьев приблизительны.</p>'+
      '<b>Изображение и звук</b><p>'+ext('https://threejs.org','Three.js')+' · '+ext('https://polyhaven.com','Poly Haven')+' (CC0) · EZ-Tree · Lucide · Manrope. Звуковая среда создана для игры.</p></div>'+
      '<div class="footrow"><button class="pill glass" id="legal">Лицензии</button><button id="ok" class="pill primary">Закрыть</button></div>')
    click('legal',()=>this.legal())
    click('ok',()=>this.close())
  }
  async legal(){
    this.dialog('Лицензии','<pre id="notice"></pre>')
    const n=$('notice')
    try{n.textContent=await resource('licences/NOTICE.txt').then(r=>r.text())}
    catch{n.textContent='Подробные лицензии находятся в папке public/licences исходного проекта.'}
  }
}
