import {onGallery,galleryHeight,galleryExit} from './gallery.js'
import {streetOffset} from './road-profile.js'
import {rampHeight} from './crossings.js'
import * as T from 'three'
import {Stroll} from './stroll.js'
import {collide,settle,stepHeight} from './contacts.js'
import {TAU,clamp,mix,dist2,inArea,closestOnPath,resource} from './geo.js'

export class Ambience {
  enabled=false
  steps=0
  async toggle(){
    const ctx=this.ctx||=new AudioContext()
    if(!this.channels){
      await ctx.resume()
      const buffers=await Promise.all(['road','park','river','steps'].map(async name=>{
        const file=await resource('sound/'+name+'.mp3').then(r=>r.arrayBuffer())
        return ctx.decodeAudioData(file)
      }))
      this.stepBank=buffers.pop()
      this.master=ctx.createGain();this.master.gain.value=0;this.master.connect(ctx.destination)
      this.channels=buffers.map(buffer=>{
        const src=ctx.createBufferSource(),gain=ctx.createGain()
        src.buffer=buffer;src.loop=true
        gain.gain.value=0;src.connect(gain);gain.connect(this.master);src.start()
        return gain
      })
    }
    if(!this.enabled)await ctx.resume()
    this.enabled=!this.enabled
    this.fade()
    return this.enabled
  }
  step(world,p,speed){
    if(!this.enabled||!this.stepBank||this.paused||p.alt||speed<.16)return
    const a=Math.round(p.x/192),b=Math.round(p.z/192)
    const cell=world.cells.get(a+':'+b)
    const k=Math.floor(p.x-a*192+96)+192*Math.floor(p.z-b*192+96)
    const grass=!!cell?.soil?.[k]
    const ctx=this.ctx,source=ctx.createBufferSource(),volume=ctx.createGain()
    const run=clamp((speed-2.6)/3.7,0,1)
    const take=(this.steps++*5+Math.floor(Math.random()*2))%6
    const slot=(grass?6:0)+take
    source.buffer=this.stepBank
    source.playbackRate.value=.945+run*.13+Math.random()*.082
    volume.gain.value=(.86+.25*run+Math.random()*.17)*clamp(speed/1.26,.24,1)
    source.connect(volume)
    if(ctx.createStereoPanner){
      const pan=ctx.createStereoPanner()
      pan.pan.value=this.steps%2?-.135:.135
      volume.connect(pan);pan.connect(this.master)
    }else volume.connect(this.master)
    source.start(0,slot*.56,.518)
  }
  fade(){
    if(!this.master)return
    this.master.gain.setTargetAtTime(this.enabled&&!this.paused?.48:0,this.ctx.currentTime,.19)
  }
  update(city,p){
    if(!this.enabled||!this.channels)return
    const road=city.nearestLine(p.x,p.z,135,o=>o.k>=3&&o.k<7)
    const near=road?clamp(1.05-road.d/96,0,1)*(road.o.k>3?1:.6):0
    const bank=city.areas.query(p.x,p.z,135).filter(a=>a.type==='water')
    let dist=149
    for(const a of bank)dist=Math.min(dist,closestOnPath(p.x,p.z,a.rings[0],true).d)
    const water=clamp(1-dist/135,0,1)
    const gains=[near*(1-water*.85),.92-near*.6,water*.94]
    this.channels.forEach((g,i)=>g.gain.setTargetAtTime(gains[i]/(1+p.alt/42),this.ctx.currentTime,.83))
  }
}

export function movePlayer(city,p,dx,dz,freeFly=false,world=null){
  if(dx===0&&dz===0)return false
  const n=freeFly?1:Math.max(1,Math.ceil(Math.hypot(dx,dz)/.36))
  const bounds=city.bounds
  let moved=false
  for(let i=0;i<n;i++){
    let x=clamp(p.x+dx/n,bounds[0]+4,bounds[2]-4),z=clamp(p.z+dz/n,bounds[1]+4,bounds[3]-4)
    if(!freeFly){
      if((p.gallery||x>1200&&x<1320&&z>2118&&z<2220)&&onGallery(p,x,z)){
        moved=true
        continue
      }
      if(world){
        const corrected=collide(world,x,z)
        if(corrected)[x,z]=corrected
      }
      const nearby=(city.groundWalls||city.buildings).query(x,z,.44)
      for(const b of nearby){
        if(b.base>1.92||b.type==='canopy')continue
        const inside=inArea(x,z,b)
        let hit=null
        for(const r of b.rings){
          const q=closestOnPath(x,z,r,true)
          if(!hit||q.d<hit.d)hit=q
        }
        if(!inside&&hit.d>.42)continue
        const ux=p.x-hit.x,uz=p.z-hit.z,d=Math.hypot(ux,uz)
        const s=(ux*hit.dz-uz*hit.dx)>0?1:-1
        const length=Math.hypot(hit.dx,hit.dz)
        if(length&&hit.t>0&&hit.t<1){
          x=hit.x+hit.dz*s*.431/length;z=hit.z-hit.dx*s*.431/length
        }else if(d>0){
          x=hit.x+ux/d*.43;z=hit.z+uz/d*.43
        }else return moved
      }
      if(world&&collide(world,x,z,.332))return moved
      if(nearby.some(b=>b.base<1.92&&b.type!=='canopy'&&inArea(x,z,b)))return moved
      if(city.bridge){
        const deck=city.bridge.sample(p.x,p.z)
        if(deck!=null&&city.bridge.sample(x,z)==null&&deck-city.height(x,z)>1){
          const {u,v}=city.bridge.f
          const t=(x-p.x)*u+(z-p.z)*v
          x=p.x+t*u;z=p.z+t*v
          if(city.bridge.sample(x,z)==null)return moved
        }
      }
      if(city.water(x,z)){
        if(!city.water(x,p.z))z=p.z
        else if(!city.water(p.x,z))x=p.x
        else return moved
      }
    }
    if(dist2(p.x,p.z,x,z)>.00000001)moved=true
    p.x=x;p.z=z
  }
  return moved
}
export class Controller {
  keys=new Set()
  joy={x:0,z:0}
  vel={x:0,z:0}
  effect=0
  stride=0
  constructor(game,canvas,stick){
    this.game=game;this.canvas=canvas
    const held=['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','Space','KeyR','KeyC']
    addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
      if(e.code==='Escape'){
        if(!e.repeat)game.escape()
        return
      }
      if(e.target.matches('input,textarea,select'))return
      if(!e.repeat&&game.shortcut(e.code)){e.preventDefault();return}
      if(game.paused)return
      if(held.includes(e.code)){
        if(!e.code.startsWith('Shift'))this.manual()
        e.preventDefault();this.keys.add(e.code);this.goal=null;game.interact()
      }
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('blur',()=>this.cancel())
    document.addEventListener('visibilitychange',()=>this.cancel())
    const look=(dx,dy,k)=>{
      const p=game.p
      this.freeLookUntil=performance.now()+3600;this.face=null
      p.yaw+=dx*k
      p.pitch=clamp(p.pitch-dy*k,-1.522,1.455)
      game.interact()
    }
    canvas.addEventListener('pointerdown',e=>{
      if(game.paused||this.drag||e.button!==0||document.pointerLockElement)return
      canvas.setPointerCapture(e.pointerId)
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0}
      canvas.classList.add('grabbing')
    })
    canvas.addEventListener('pointermove',e=>{
      if(game.paused||!this.drag||this.drag.id!==e.pointerId||document.pointerLockElement)return
      const d=this.drag,dx=e.clientX-d.x,dy=e.clientY-d.y
      d.dist+=Math.hypot(dx,dy)
      d.x=e.clientX;d.y=e.clientY
      if(d.dist>2)look(dx,dy,(e.pointerType==='touch'?.0042:.0036)*game.options.sensitivity)
    })
    document.addEventListener('mousemove',e=>{
      if(document.pointerLockElement===canvas&&!game.paused)look(e.movementX,e.movementY,.00236*game.options.sensitivity)
    })
    canvas.addEventListener('click',()=>{
      if(document.pointerLockElement===canvas)this.inspect(innerWidth/2,innerHeight/2,true)
    })
    document.addEventListener('pointerlockchange',()=>document.body.classList.toggle('locked',!!document.pointerLockElement))
    const endDrag=e=>{
      if(this.drag?.id!==e.pointerId)return
      if(e.type==='pointerup'&&this.drag.dist<5){
        const prev=this.lastClick,time=performance.now()
        if(prev&&time-prev.time<420&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<33){
          this.target(e.clientX,e.clientY);this.lastClick=null
        }else{
          this.lastClick={x:e.clientX,y:e.clientY,time}
          if(this.inspect(e.clientX,e.clientY))this.lastClick=null
        }
      }
      this.drag=null;canvas.classList.remove('grabbing')
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,endDrag)
    canvas.addEventListener('wheel',e=>{
      if(game.paused)return
      e.preventDefault()
      if(game.p.alt>0){
        this.adjustAltitude(-e.deltaY*.117)
      }else{
        game.options.fov=clamp(game.options.fov+e.deltaY*.048,38,86)
        game.g.fov=game.options.fov;game.g.resize();game.invalidate()
      }
      game.interact()
    },{passive:false})
    const updateStick=e=>{
      if(this.stickId!==e.pointerId)return
      const r=stick.getBoundingClientRect()
      const x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
      const d=Math.max(Math.hypot(x,z),r.width*.329)
      this.joy.x=x/d;this.joy.z=-z/d
      const a=r.width*.273
      stick.firstElementChild.style.transform='translate('+this.joy.x*a+'px,'+(-this.joy.z*a)+'px)'
    }
    stick.addEventListener('pointerdown',e=>{
      stick.setPointerCapture(e.pointerId);this.stickId=e.pointerId
      this.manual();this.goal=null;game.interact();updateStick(e)
    })
    stick.addEventListener('pointermove',updateStick)
    const stopStick=()=>{this.stickId=null;this.joy.x=this.joy.z=0;stick.firstElementChild.style.transform=''}
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,stopStick)
    this.stopStick=stopStick
  }
  manual(){
    if(this.stroll){
      this.stroll=null
      this.vel.x=this.vel.z=0
      this.game.ui.walkState()
      this.game.invalidate()
    }
    this.face=null
  }
  beginStroll(){
    const game=this.game,{guide,p}=game
    if(p.alt||!guide.place)return
    this.manual();this.goal=null;this.keys.clear()
    if(!guide.route||guide.route.index>1||dist2(guide.anchor.x,guide.anchor.z,p.x,p.z)>.1)guide.plan(p)
    if(!guide.route){
      game.ui.walkState()
      return game.ui.toast('Путь прерывается. Пройдите немного вперёд вручную.')
    }
    this.stroll=new Stroll(game.world,guide.route)
    this.freeLookUntil=0
    game.ui.inspector(null)
    game.ui.walkState();game.interact()
  }
  cancel(){
    this.manual()
    this.keys.clear();this.drag=null;this.goal=null
    this.vel.x=this.vel.z=0;this.stopStick()
    this.canvas.classList.remove('grabbing')
  }
  async lock(){
    if(!this.canvas.requestPointerLock)return this.game.ui.toast('Вращайте камеру с зажатой кнопкой мыши')
    try{await this.canvas.requestPointerLock()}
    catch{this.game.ui.toast('Захват мыши недоступен. Зажмите кнопку и тяните.')}
  }
  inspect(x,y,explicit=false){
    const game=this.game
    if(game.paused||document.body.classList.contains('clear'))return false
    const item=game.world.inspect(x,y)
    if(item)this.manual()
    game.ui.inspector(item)
    if(explicit&&!item)game.ui.toast('Наведите центр экрана на фасад или крышу')
    return !!item
  }
  target(x,y){
    if(this.game.p.alt>0)return
    const hit=this.cast(x,y,55)
    if(!hit)return
    const {city}=this.game
    if(city.blocked(hit.x,hit.z))return this.game.ui.toast('Выберите свободное место на земле')
    this.manual();this.goal=hit;this.stuck=0;this.game.interact()
    this.game.ui.tap(x,y)
  }
  cast(x,y,max=60){
    const game=this.game,cam=game.g.camera
    const v=new T.Vector3((x/innerWidth)*2-1,-(y/innerHeight)*2+1,.5).unproject(cam).sub(cam.position).normalize()
    if(v.y>-.005)return
    let dist=1.72/-v.y
    for(let i=0;i<5;i++){
      const X=cam.position.x+dist*v.x,Z=cam.position.z+dist*v.z
      const h=game.city.walkHeight(X,Z)
      dist=(cam.position.y-h)/-v.y
    }
    if(dist<=0||dist>max)return
    return {x:cam.position.x+dist*v.x,z:cam.position.z+dist*v.z}
  }
  adjustAltitude(d){
    this.manual()
    const p=this.game.p
    if(!p.alt&&d<=0)return
    const h=clamp(p.alt+d,0,324)
    if(h===0){
      const res=this.game.city.free(p.x,p.z,112)
      if(!res){this.game.ui.toast('Для посадки выберите место над сушей');return}
      ;[p.x,p.z]=res
      p.pitch=clamp(p.pitch,-.2,.36)
    }
    p.gallery=false
    p.alt=h
    if(!h)settle(this.game.world,p)
    this.game.ui.flightState();this.game.invalidate()
  }
  toggleFly(){
    const p=this.game.p
    if(p.alt)this.adjustAltitude(-350)
    else {p.pitch=-.478;this.adjustAltitude(74)}
    this.game.interact()
  }
  move(dt){
    const {p,city}=this.game,down=k=>this.keys.has(k)?1:0
    const shift=down('ShiftLeft')||down('ShiftRight')
    const up=down('KeyE')+down('Space')+down('KeyR')-down('KeyQ')-down('KeyC')
    const turn=down('ArrowRight')-down('ArrowLeft')
    if(turn)p.yaw+=turn*dt*1.63
    if(up)this.adjustAltitude(up*dt*(shift?49:19))
    const fast=shift||Math.hypot(this.joy.x,this.joy.z)>.94||this.game.running
    const speed=p.alt?(fast?58:21):(fast?6.6:2.52)
    let X=down('KeyD')-down('KeyA')+this.joy.x
    let Z=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')+this.joy.z
    const factor=speed/Math.max(1,Math.hypot(X,Z))
    let dx=(Math.sin(p.yaw)*Z+Math.cos(p.yaw)*X)*factor
    let dz=(-Math.cos(p.yaw)*Z+Math.sin(p.yaw)*X)*factor
    if(this.goal){
      const l=Math.hypot(this.goal.x-p.x,this.goal.z-p.z)
      if(l<.55)this.goal=null
      else {dx=(this.goal.x-p.x)*speed/l;dz=(this.goal.z-p.z)*speed/l}
    }
    if(this.stroll?.leavingGallery&&!p.gallery)this.beginStroll()
    if(this.stroll){
      const look=this.drag||performance.now()<this.freeLookUntil
      if(p.gallery){
        this.stroll.path=[galleryExit(p)]
        this.stroll.next=this.stroll.path[0]
        this.stroll.last=Infinity
        this.stroll.leavingGallery=true
      }
      const step=this.stroll.step(p,dt,fast,look)
      if(!step||step.done){
        const {guide,ui,destination}=this.game
        const reached=step?.done||dist2(p.x,p.z,guide.goal.x,guide.goal.z)<11
        const goal=guide.goal
        this.manual()
        if(reached){
          ui.arrive(destination)
          if(!look&&Number.isFinite(goal.yaw))this.face=goal
        }else ui.toast('Проход перекрыт. Обойдите препятствие и нажмите «Идти» снова.',4200)
        return true
      }
      dx=step.x;dz=step.z
    }
    if(this.face){
      const diff=this.face.yaw-p.yaw
      const turn=Math.atan2(Math.sin(diff),Math.cos(diff)),tilt=this.face.pitch-p.pitch
      const a=1-Math.exp(-dt*4.6)
      p.yaw+=clamp(turn*a,-dt*2,dt*2);p.pitch+=tilt*a
      if(Math.abs(turn)+Math.abs(tilt)<.003)this.face=null
      this.game.invalidate()
    }
    const a=this.stroll?1:1-Math.exp(-dt*13)
    this.vel.x=mix(this.vel.x,dx,a);this.vel.z=mix(this.vel.z,dz,a)
    if(Math.hypot(dx,dz)<.004&&Math.hypot(this.vel.x,this.vel.z)<.026)this.vel.x=this.vel.z=0
    const prevX=p.x,prevZ=p.z
    const moving=movePlayer(city,p,this.vel.x*dt,this.vel.z*dt,p.alt>0,this.game.world)
    if(this.goal&&!moving){
      this.stuck+=dt
      if(this.stuck>.34)this.goal=null
    }
    this.effect=mix(this.effect,moving&&p.alt===0&&this.game.options.bob?1:0,1-Math.exp(-dt*7))
    if(moving&&!p.alt){
      // Synchronise contact with actual displacement, including collision slides.
      const distance=Math.hypot(p.x-prevX,p.z-prevZ)
      const speed=distance/Math.max(.001,dt)
      const prev=this.stride
      this.stride+=distance*TAU/clamp(.55+speed*.207,.69,1.93)
      if(Math.floor(this.stride/TAU+.25)>Math.floor(prev/TAU+.25))this.game.ambient.step(this.game.world,p,speed)
    }
    this.camera()
    if(moving||turn||up||this.stroll||this.effect>.03)this.game.invalidate()
    return moving||turn||up||!!this.stroll||!!this.face
  }
  camera(){
    const {p,city,g}=this.game
    const eye=1.72+this.effect*Math.sin(this.stride)*.028
    let y=Math.max(city.walkHeight(p.x,p.z),city.height(p.x,p.z)+p.alt)
    if(p.alt<.2)for(const deck of city.raised||[]){
      if(Math.abs(deck.x-p.x)+Math.abs(deck.z-p.z)>28)continue
      y+=rampHeight(deck,p.x,p.z)
    }
    if(p.alt<.2){
      y=p.gallery?galleryHeight(p.x,p.z):stepHeight(this.game.world,p.x,p.z,y)
      if(y<city.height(p.x,p.z)+.058)y+=streetOffset(city,p.x,p.z)*.518
    }
    g.camera.position.set(p.x,y+eye,p.z)
    g.camera.rotation.set(p.pitch,-p.yaw,this.effect*Math.sin(this.stride*.5)*.002,'YXZ')
    g.camera.updateMatrixWorld()
  }
}
