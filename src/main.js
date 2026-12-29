import {MotionQuality} from './adaptive.js'
import {readCoordinates} from './coordinates.js'
import '@fontsource-variable/manrope'
import './style.css'
import {City,RAD,clamp,assetURL} from './geo.js'
import {Graphics} from './render.js'
import {settle} from './contacts.js'
import {Guide} from './walking.js'
import {World} from './world.js'
import {Catalogue,stops,titleOf} from './places.js'
import {Controller,Ambience} from './motion.js'
import {Interface,$,store,recall} from './interface.js'

const params=new URLSearchParams(location.search)
const fixed=params.has('still')
const debug=import.meta.env.DEV||params.has('qa')||fixed
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const settings=recall('settings',{})
const mobile=matchMedia('(pointer:coarse)').matches
const defaults={
  quality:clamp(Number.isInteger(settings.quality)?settings.quality:mobile?0:1,0,2),
  fov:clamp(+settings.fov||62,38,86),sensitivity:clamp(+settings.sensitivity||1,.3,2.5),
  adaptive:settings.adaptive!==false,
  bob:settings.bob??!matchMedia('(prefers-reduced-motion: reduce)').matches,traffic:settings.traffic!==false
}
if(['0','1','2'].includes(params.get('quality')))defaults.quality=Number(params.get('quality'))

let delay,progress=0
function loading(v,status){
  progress=Math.max(v,progress)
  $('progress').style.width=progress+'%'
  $('progress').classList.toggle('busy',progress<100)
  $('load-status').textContent=status
}
function showLoad(v,src=null){
  clearTimeout(delay)
  progress=0
  $('loading').hidden=false
  $('loading').className=typeof v==='string'?'travel':''
  document.querySelector('.load-city').textContent=v||'Комсомольск-на-Амуре'
  $('loading').style.backgroundImage='url("'+assetURL('art/'+(src?'places/'+src:'cover')+'.webp')+'")'
  $('recover').hidden=true
  loading(7,v?'Перемещаемся…':'Загружаем город…')
}
function loaded(){
  loading(100,'')
  document.body.classList.remove('booting')
  $('loading').classList.add('ready')
  delay=setTimeout(()=>$('loading').hidden=true,465)
}
function failure(e){
  console.error(e)
  clearTimeout(delay)
  $('loading').hidden=false
  $('loading').classList.remove('ready')
  $('load-status').textContent='Не удалось загрузить город. Проверьте подключение и поддержку WebGL 2 в браузере.'
  $('recover').hidden=false
  $('recover').innerHTML='<button class="pill primary">Загрузить снова</button><button class="pill glass">Режим экономии</button>'
  $('recover').firstElementChild.onclick=()=>location.reload()
  $('recover').lastElementChild.onclick=()=>{const u=new URL(location);u.searchParams.set('quality','0');location.assign(u)}
}
function poseAtStart(catalogue){
  const coords=readCoordinates(params.get('ll')||'')
  const pin=coords&&catalogue.coordinates(coords)
  if(pin){
    const p=catalogue.pose(pin)
    if(!p||catalogue.city.water(pin.x,pin.z))return {x:pin.x,z:pin.z,yaw:0,pitch:-.5,alt:42}
    return p
  }
  const spot=stops.find(o=>o.key===params.get('place'))||stops[0]
  return catalogue.pose(spot)
}
class Walk{
  options=defaults
  ambient=new Ambience()
  paused=true
  dirty=true
  busy=true
  last=0
  lastDraw=0
  lastAudio=0
  lastInteraction=0
  constructor(city,g){
    this.city=city;this.g=g
    this.catalogue=new Catalogue(city)
    this.guide=new Guide(city,this.catalogue)
    this.p=poseAtStart(this.catalogue)
    if(g){
      this.cpu=g.cpu
      this.motionQuality=new MotionQuality(this.cpu)
      const light=['day','sunset','twilight','rain'].indexOf(params.get('light'))
      if(light>=0)g.setTime(light)
      g.fov=this.options.fov
      g.resize()
      this.world=new World(city,g)
      this.controller=new Controller(this,$('view'),$('stick'))
    }else{
      addEventListener('keydown',e=>{if(e.code==='Escape')this.escape()})
    }
    this.ui=new Interface(this)
    addEventListener('resize',()=>{
      if(g){g.resize();this.invalidate();this.ui.refresh(true)}
      if(this.ui.mode==='map')this.ui.map.draw()
    })
    document.addEventListener('visibilitychange',()=>{
      this.ambient.paused=this.paused||document.hidden
      this.ambient.fade()
      this.last=0;this.invalidate()
    })
    $('view').addEventListener('webglcontextlost',e=>{
      e.preventDefault();this.pause(true)
      failure(new Error('WebGL context lost'))
    })
    $('view').addEventListener('webglcontextrestored',()=>location.reload())
  }
  async start(){
    if(!this.g){
      this.busy=false
      this.ui.openMap()
      loaded()
      this.ui.toast('3D требует WebGL 2. Пока доступны карта и панорамы.',5400)
      return
    }
    await this.populate()
    if(!fixed)requestAnimationFrame(this.tick)
  }
  async populate(){
    this.busy=true;this.pause(true)
    this.fast=this.g.preview=false
    this.g.ratio=this.g.screenRatio;this.g.resize()
    this.controller.effect=0;this.controller.stride=0
    this.controller.camera()
    this.world.plan(this.p,true)
    const total=this.world.queue.length||1
    while(this.world.queue.length){
      this.world.process(130,true)
      loading(52+32*(total-this.world.queue.length)/total,'Собираем улицы и дома…')
      if(this.world.queue.length)await frame()
    }
    loading(89,'Настраиваем освещение…')
    await frame()
    this.g.dirty=true;this.g.lastShadow=0
    this.world.traffic.moving=this.options.traffic
    this.world.traffic.update(this.p,0)
    settle(this.world,this.p)
    this.controller.camera()
    this.draw(performance.now(),0,true)
    this.ui.flightState()
    this.ui.refresh(true)
    await frame()
    loading(100,'')
    await frame()
    this.busy=false
    this.pause(false)
    this.last=0
    this.lastDraw=performance.now()
    this.dirty=false
    loaded()
  }
  pause(pause){
    this.paused=pause||this.busy
    this.ambient.paused=this.paused||document.hidden;this.ambient.fade()
    if(this.paused){
      this.controller?.cancel()
      if(document.pointerLockElement)document.exitPointerLock()
    }
    this.last=0
    this.invalidate()
  }
  invalidate(){this.dirty=true}
  interact(){
    this.lastInteraction=performance.now()
    this.invalidate()
    if(!this.quiet){
      this.quiet=setTimeout(()=>$('guides').classList.add('quiet'),6500)
    }
  }
  shortcut(code){return !this.busy&&this.ui.shortcut(code)}
  escape(){if(!this.busy)this.ui.escape()}
  draw(now,dt,force=false){
    this.g.preview=!!this.fast
    this.world.traffic.moving=this.options.traffic
    this.world.traffic.update(this.p,dt,this.world.people.list)
    this.world.people.update(this.p,dt)
    if(this.fast)this.g.drawFast(now*.001,this.p.alt)
    else this.g.draw(now*.001,this.p.alt)
    if(this.dirty||force)this.ui.refresh(force)
    if(now-this.lastAudio>650||force){this.lastAudio=now;this.ambient.update(this.city,this.p)}
    this.dirty=false;this.lastDraw=now
  }
  tick=(now)=>{
    requestAnimationFrame(this.tick)
    if(this.paused||document.hidden)return
    const elapsed=this.last?now-this.last:0
    const dt=elapsed?Math.max(.001,Math.min(elapsed*.001,this.cpu?.235:.12)):.016
    this.last=now
    const motion=this.controller.move(dt)
    this.world.plan(this.p)
    if(this.world.queue.length||this.world.horizon.queue.length||this.world.changed){this.world.process(6);this.invalidate()}
    const age=now-this.lastDraw
    if(motion)this.lastInteraction=now
    const recent=motion||this.controller.effect>.025||!!this.controller.drag||now-this.lastInteraction<(this.cpu?440:230)
    const adaptive=recent&&this.options.adaptive
    if(adaptive&&elapsed>0&&this.dirty)this.motionQuality.sample(elapsed)
    const ratio=this.g.screenRatio
    const fast=!!(adaptive&&this.motionQuality.level===2)
    if(this.fast!==fast)this.invalidate()
    this.fast=fast
    this.g.preview=this.fast
    document.body.classList.toggle('moving',!!this.fast)
    const next=adaptive?this.motionQuality.scale(ratio,Math.max(innerWidth,innerHeight)):ratio
    if(Math.abs(next-this.g.ratio)>.0001){this.g.ratio=next;this.g.resize();this.invalidate()}
    if(!this.dirty&&(this.cpu||age<(this.options.traffic?33:61)))return
    this.draw(now,Math.max(0,Math.min(age*.001,this.cpu?.38:.12)))
  }
  async changeQuality(q){
    if(this.busy)return
    this.motionQuality.reset()
    this.options.quality=q;store('settings',this.options)
    this.busy=true;this.pause(true);showLoad('Обновляем графику')
    await frame();await frame()
    this.world.clear();this.g.setQuality(q)
    try{
      await this.g.load()
      await this.populate()
    }catch(e){failure(e)}
  }
  async travel(o){
    if(this.busy)return
    let pos=this.catalogue.pose(o)
    const b=this.city.bounds
    if(o.x<b[0]+2||o.z<b[1]+2||o.x>b[2]-2||o.z>b[3]-2)return this.ui.toast('Точка за пределами карты города')
    if(!pos||o.type==='pin'&&this.city.water(o.x,o.z)){
      pos={x:o.x,z:o.z,alt:42,pitch:-.5,yaw:this.p.yaw}
    }
    this.busy=true;this.ui.close();this.ui.target(null)
    showLoad(titleOf(o),o.hot?o.key:null)
    await frame();await frame()
    try{
      this.world.clear()
      if(o.mode!=null)this.ui.time(o.mode)
      if(o.fov){this.options.fov=o.fov;this.g.fov=o.fov;this.g.resize()}
      Object.assign(this.p,{gallery:false},pos)
      await this.populate()
    }catch(e){failure(e)}
  }
  photo(){
    const g=this.g
    const save=blob=>{
      if(!blob)return this.ui.toast('Не удалось сделать снимок')
      const a=document.createElement('a'),url=URL.createObjectURL(blob)
      a.href=url
      a.download='Комсомольск — '+this.ui.game.catalogue.location(this.p)+' — '+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.jpg'
      a.click();setTimeout(()=>URL.revokeObjectURL(url),25000)
      this.ui.toast('Снимок без интерфейса готов')
    }
    try{
      g.ratio=g.screenRatio
      g.resize();this.controller.camera()
      g.draw(performance.now()*.001,this.p.alt)
      g.canvas.toBlob(save,'image/jpeg',.965)
    }catch{this.ui.toast('Браузер заблокировал снимок')}
  }
  look(x,z,yaw,pitch,alt=0,time=0){
    Object.assign(this.p,{gallery:false,x,z,yaw:yaw*RAD,pitch:pitch*RAD,alt})
    const {g,world,p}=this
    this.ui.time(time)
    this.controller.camera()
    world.clear();world.plan(p,true);world.process(20000)
    g.dirty=true;g.lastShadow=0
    this.draw(performance.now(),0,true)
    this.ui.flightState()
    console.info('scene',JSON.stringify(g.renderer.info.render),JSON.stringify(g.renderer.info.memory),'elapsed',Math.round(performance.now()))
  }
}
async function boot(){
  showLoad()
  await frame()
  const canvas=$('view')
  let count=0
  const loadedPart=()=>loading(++count*21+9,'Подготавливаем карту…')
  const [city,g]=await Promise.all([
    City.load().then(city=>{loadedPart();return city}),
    Graphics.create(canvas,defaults.quality).then(g=>{loadedPart();return g}).catch(err=>{console.warn('3D не запущено',err);return null}),
    document.fonts.ready
  ])
  await frame()
  const game=new Walk(city,g)
  await game.start()
  if(debug)window.walk=game
  document.documentElement.dataset.ready='true'
}
boot().catch(failure)
