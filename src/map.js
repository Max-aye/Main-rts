import {shapePath} from './ground.js'
import {stops} from './places.js'
import {clamp,TAU,dist2} from './geo.js'

const palette={water:'#225c72',park:'#26493d',forest:'#214139',grass:'#2c4941',pitch:'#385948',play:'#675640',parking:'#394755',hard:'#313b46',sand:'#5f5a48',plaza:'#535d67',allotments:'#303e42',residential:'#2c3842'}
function ctxFor(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio*1.35,2)
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  }
  const c=canvas.getContext('2d')
  c.setTransform(ratio,0,0,ratio,0,0)
  return [c,w,h]
}
function linePath(ctx,p,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(shapePath(p))
}
function roadLabel(c,o,s,x,z,w,h,used,mini){
  let longest=0,pt=null,p=o.p
  for(let i=2;i<p.length;i+=2){
    let x1=(p[i-2]-x)*s+w*.5,z1=(p[i-1]-z)*s+h*.5,x2=(p[i]-x)*s+w*.5,z2=(p[i+1]-z)*s+h*.5
    const l=Math.hypot(x1-x2,z1-z2)
    if(l<longest)continue
    let a=Math.atan2(z2-z1,x2-x1)
    if(a>Math.PI*.5)a-=Math.PI
    if(a<-Math.PI*.5)a+=Math.PI
    let tx=(x1+x2)*.5,tz=(z1+z2)*.5
    if(tx<45||tz<15||tx>w-45||tz>h-15){
      const k=clamp(((w*.5-x1)*(x2-x1)+(h*.5-z1)*(z2-z1))/(l*l),.035,.965)
      tx=x1+k*(x2-x1);tz=z1+k*(z2-z1)
    }
    if(tx<45||tz<15||tx>w-45||tz>h-15)continue
    longest=l;pt=[tx,tz,a]
  }
  if(!pt)return
  const label=o.name.replace('проспект','пр-т').replace('улица','ул.')
  if(longest<Math.min(label.length*5,108))return
  const [tx,tz,a]=pt
  if(used.some(([u,v,t])=>dist2(tx,tz,u,v)<(t===label?280:84)**2))return
  used.push([tx,tz,label])
  c.save();c.translate(tx,tz);c.rotate(a)
  c.fillStyle=o.k>3?'#eee8d8':'#c6cfd6';c.lineWidth=3.1;c.strokeStyle='#20272ede'
  c.textAlign='center';c.textBaseline='middle'
  c.font='650 '+(o.k>=4?'12':'11')+'px "Manrope Variable", Arial'
  c.strokeText(label,0,0);c.fillText(label,0,0);c.restore()
}
export function cartography(c,city,w,h,x,z,s,heading,mini,ortho=null){
  c.fillStyle='#212e38';c.fillRect(0,0,w,h)
  c.save();c.translate(w/2,h/2);c.rotate(-heading);c.scale(s,s);c.translate(-x,-z)
  c.lineCap=c.lineJoin='round'
  const X=(w*.5+36)/s,Z=(h*.5+36)/s
  const shapes=ortho?[]:city.areas.query(x,z,X,Z)
  if(ortho){
    const [x0,z0,x1,z1]=city.bounds
    c.save()
    c.globalAlpha=.96
    c.drawImage(ortho,x0,z0,x1-x0,z1-z0)
    c.fillStyle='#192b3933';c.fillRect(x0,z0,x1-x0,z1-z0)
    c.restore()
  }
  shapes.sort((a,b)=>(b.box[2]-b.box[0])*(b.box[3]-b.box[1])-(a.box[2]-a.box[0])*(a.box[3]-a.box[1]))
  for(const a of shapes){
    if(!palette[a.type]||(a.box[2]-a.box[0])*s<1)continue
    c.fillStyle=palette[a.type];c.fill(shapePath(a),'evenodd')
  }
  const lines=city.lines.query(x,z,X,Z)
  const show=lines.filter(o=>o.k===8||o.k>=3&&o.k<=6||s>.12&&o.k===2||s>.31&&o.k<=1||o.k===7&&s>.099)
  show.sort((a,b)=>a.k-b.k)
  const broad=show.filter(o=>o.k>2&&o.k<=6)
  // At close zoom a 10 m satellite pixel is wider than many streets.
  // Fade vector detail back in while keeping the source image underneath.
  const alpha=ortho?clamp((s-.38)*.86,0,.68):1
  c.globalAlpha=alpha
  if(!alpha||s<.125){
    for(const a of shapes)if(a.type==='water'){
      c.fillStyle=palette.water;c.fill(shapePath(a),'evenodd')
    }
  }else{
    const buildings=city.buildings.query(x,z,X,Z)
    for(const o of buildings){
      if((o.box[2]-o.box[0])*s<1.6)continue
      c.fillStyle=o.floors>=3?'#53616d':o.type==='shop'?'#616875':'#424e59'
      c.fill(shapePath(o),'evenodd')
      if(s>.47)linePath(c,o,'#6a7680',.58/s)
    }
  }
  if(alpha)for(const l of broad)linePath(c,l,'#1c2731',(Math.max(l.w*s,l.k===3?1.08:1.75)+1.85)/s)
  if(alpha)for(const l of show){
    if(l.k===7){
      if(mini)continue
      c.setLineDash([3.5/s,3.8/s]);linePath(c,l,'#899096',.87/s);c.setLineDash([])
    }else if(l.k===8)linePath(c,l,palette.water,Math.max(1/s,l.w))
    else{
      const k=l.k
      const color=k===0?'#687978':k===1?'#657069':k<3?'#53616d':k===3?'#727f8a':k===4?'#98a2a9':'#c3b796'
      const width=Math.max(l.w*(mini?.95:1),([.76,.7,.86,1.08,1.65,2.1,2.15][k]||1.1)/s)
      linePath(c,l,color,width)
    }
  }
  c.restore()
  if(!mini){
    if(s>.1){
      const used=[]
      for(let i=broad.length-1;i>=0;i--){
        const l=broad[i]
        if(l.name&&l.k>=(s<.23?4:3))roadLabel(c,l,s,x,z,w,h,used,mini)
      }
    }
    if(s>1.3){
      c.textBaseline='middle';c.textAlign='center';c.font='600 10px "Manrope Variable", sans-serif';c.fillStyle='#c8d1d6'
      for(const b of city.buildings.query(x,z,X,Z)){
        if(!b.address||!b.address.includes(',')||(b.box[2]-b.box[0])*s<17)continue
        c.fillText(b.address.split(', ').at(-1),(b.x-x)*s+w/2,(b.z-z)*s+h/2)
      }
    }
    if(s<.32){
      const districts=[['ЦЕНТРАЛЬНЫЙ',250,425],['ЛЕНИНСКИЙ',4310,-4020],['АМУРСТАЛЬ',-2970,1525],['ХАПСОЛЬ',-5323,-1821],['ПИВАНЬ',4513,2784]]
      c.textAlign='center';c.font='800 12px "Manrope Variable", sans-serif';c.fillStyle='#98a9af'
      for(const [name,X,Z] of districts)c.fillText(name,(X-x)*s+w/2,(Z-z)*s+h/2)
    }
    if(s<.64){
      c.save();c.translate((2020-x)*s+w/2,(2620-z)*s+h/2);c.rotate(-.63)
      c.font='700 18px "Manrope Variable", sans-serif';c.fillStyle='#91c7da'
      c.textAlign='center';c.fillText('А  М  У  Р',0,0);c.restore()
    }
  }
}
function drawPlayer(c,x,z,bearing,size){
  c.save();c.translate(x,z);c.rotate(bearing)
  const cone=c.createRadialGradient(0,0,4,0,0,size*5.7)
  cone.addColorStop(0,'rgba(255,168,75,.38)');cone.addColorStop(1,'rgba(255,170,72,0)')
  c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,size*5.7,-2.36,-.78);c.fill()
  c.shadowColor='#080c14aa';c.shadowBlur=5;c.shadowOffsetY=2
  c.lineWidth=1.6;c.strokeStyle='#fff5e3';c.lineJoin='round';c.fillStyle='#ffa443'
  c.beginPath();c.moveTo(0,-size*1.21);c.lineTo(size*.828,size*.82);c.lineTo(0,size*.47);c.lineTo(-size*.828,size*.82);c.closePath()
  c.fill();c.stroke();c.restore()
}
function dot(c,x,z,r,color,outline='#101f2a'){
  c.beginPath();c.arc(x,z,r,0,TAU);c.fillStyle=color;c.fill();c.strokeStyle=outline;c.lineWidth=1.55;c.stroke()
}
function route(c,x,z,tx,tz){
  c.save();c.strokeStyle='#ffb761';c.setLineDash([4.3,5.5]);c.lineWidth=2.2
  c.beginPath();c.moveTo(x,z);c.lineTo(tx,tz);c.stroke();c.restore()
}
function pathLine(c,x,y,at,path,mini){
  c.save()
  c.lineJoin=c.lineCap='round'
  c.beginPath();c.moveTo(x,y)
  let last=[x,y]
  path.each(p=>{
    const point=at(p.x,p.z)
    c.lineTo(...point);last=point
  })
  c.strokeStyle='#15212ac9';c.lineWidth=mini?5:7.8;c.stroke()
  c.strokeStyle='#ffae52';c.lineWidth=mini?2.45:4.15;c.stroke()
  dot(c,...last,mini?4.5:6.5,'#ffb25d','#f7f1dc')
  c.restore()
}
export function miniMap(canvas,city,p,destination,guide){
  const [c,w,h]=ctxFor(canvas)
  if(!w||!h)return
  const s=w/(258+Math.max(0,p.alt)*4.2)
  const dpi=canvas.width/w
  let cache=canvas.amurMap
  const side=Math.ceil(w*1.72)
  if(!cache||cache.side!==side||cache.dpi!==dpi||Math.abs(cache.s/s-1)>.105||
    dist2(cache.x,cache.z,p.x,p.z)>(w*.226/s)**2){
    const sheet=cache?.sheet||document.createElement('canvas')
    sheet.width=sheet.height=Math.ceil(side*dpi)
    const layer=sheet.getContext('2d',{alpha:false,willReadFrequently:true})
    layer.setTransform(dpi,0,0,dpi,0,0)
    cartography(layer,city,side,side,p.x,p.z,s,0,true)
    cache=canvas.amurMap={sheet,side,x:p.x,z:p.z,s,dpi}
  }
  c.save()
  c.translate(w*.5,h*.5);c.rotate(-p.yaw)
  const length=side*s/cache.s
  c.drawImage(cache.sheet,(cache.x-p.x)*s-length*.5,(cache.z-p.z)*s-length*.5,length,length)
  c.restore()
  const x=w/2,y=h/2
  const at=(X,Z)=>{
    const dx=X-p.x,dz=Z-p.z,a=Math.cos(p.yaw),b=Math.sin(p.yaw)
    return [x+s*(a*dx+b*dz),y+s*(-b*dx+a*dz)]
  }
  for(const o of city.places.query(p.x,p.z,x/s)){
    if(!o.name||o.type==='stop'||o.type==='other')continue
    const pt=at(o.x,o.z)
    dot(c,pt[0],pt[1],o.type==='sight'?3.45:2.55,o.type==='sight'?'#feb05d':o.type==='food'?'#f0ab88':'#dce7dc')
  }
  if(destination&&guide?.route){
    pathLine(c,x,y,at,guide.route,true)
  }else if(destination){
    const goal=guide?.goal||destination
    const [a,b]=at(goal.x,goal.z)
    const length=Math.hypot(a-x,b-y),k=Math.min(1,(x-8)/(length||1))
    route(c,x,y,a,b);dot(c,x+(a-x)*k,y+(b-y)*k,4.35,'#ffa647')
  }
  drawPlayer(c,x,y,0,11)
  const nx=x-(x-15)*Math.sin(p.yaw),ny=y-(y-15)*Math.cos(p.yaw)
  dot(c,nx,ny,9,'#171e25','#ffffff50')
  c.font='800 11px "Manrope Variable"';c.textBaseline='middle';c.textAlign='center';c.fillStyle='#f8fafc';c.fillText('С',nx,ny)
}
export class CityMap {
  hits=[]
  pointers=new Map()
  center={x:0,z:0}
  scale=.175
  constructor(canvas,game,select){
    this.canvas=canvas;this.game=game;this.select=select
    const pos=e=>{
      const r=canvas.getBoundingClientRect()
      return {x:e.clientX-r.left,z:e.clientY-r.top}
    }
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      canvas.setPointerCapture(e.pointerId)
      this.pointers.set(e.pointerId,pos(e));this.dragged=this.pointers.size>1
      this.travel=0;this.pinch=0
    })
    canvas.addEventListener('pointermove',e=>{
      const prev=this.pointers.get(e.pointerId)
      if(!prev)return
      const now=pos(e)
      this.pointers.set(e.pointerId,now)
      if(this.pointers.size>1){
        const [p,q]=this.pointers.values(),d=Math.hypot(p.x-q.x,p.z-q.z)
        if(this.pinch)this.zoom(d/this.pinch,(p.x+q.x)/2,(p.z+q.z)/2)
        this.pinch=d;return
      }
      const dx=now.x-prev.x,dz=now.z-prev.z
      this.travel+=Math.hypot(dx,dz)
      if(this.travel>4)this.dragged=true
      this.center.x-=dx/this.scale;this.center.z-=dz/this.scale
      this.limit();this.draw()
    })
    canvas.addEventListener('pointerup',e=>{
      if(!this.pointers.has(e.pointerId))return
      this.pointers.delete(e.pointerId)
      if(this.dragged)return
      const p=pos(e),s=this.scale
      const hit=this.hits.find(o=>o.width?Math.abs(o.x-p.x)<o.width/2&&Math.abs(o.z-p.z)<12:Math.hypot(o.x-p.x,o.z-p.z)<o.r)
      const x=this.center.x+(p.x-canvas.clientWidth/2)/s,z=this.center.z+(p.z-canvas.clientHeight/2)/s
      const o=hit?.o||this.game.catalogue.at(x,z,clamp(7/s,3,18))
      this.select(o,false)
    })
    canvas.addEventListener('pointercancel',e=>this.pointers.delete(e.pointerId))
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();const p=pos(e);this.zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0027),p.x,p.z)
    },{passive:false})
  }
  zoom(f,x=this.canvas.clientWidth*.5,z=this.canvas.clientHeight*.5){
    const old=this.scale
    this.scale=clamp(old*f,.027,6.6)
    this.center.x+=(x-this.canvas.clientWidth*.5)*(1/old-1/this.scale)
    this.center.z+=(z-this.canvas.clientHeight*.5)*(1/old-1/this.scale)
    this.limit();this.draw()
  }
  limit(){
    const b=this.game.city.bounds
    this.center.x=clamp(this.center.x,b[0],b[2]);this.center.z=clamp(this.center.z,b[1],b[3])
  }
  overview(guide,p){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    let x1=p.x,z1=p.z,x2=x1,z2=z1
    const add=o=>{x1=Math.min(x1,o.x);z1=Math.min(z1,o.z);x2=Math.max(x2,o.x);z2=Math.max(z2,o.z)}
    if(guide.route)guide.route.each(add)
    add(guide.goal)
    const s=clamp(Math.min((w-120)/(x2-x1+2),(h-168)/(z2-z1+2)),.027,3.8)
    this.focus({x:(x1+x2)/2,z:(z1+z2)/2},s)
  }
  focus(p,s){
    this.center={x:p.x,z:p.z}
    if(s)this.scale=s
    this.draw()
  }
  draw(){
    if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=null;this.paint()})
  }
  paint(){
    const [c,w,h]=ctxFor(this.canvas)
    if(!w||!h)return
    const game=this.game,city=game.city,p=game.p,s=this.scale
    const {x,z}=this.center
    cartography(c,city,w,h,x,z,s,0,false,this.satellite?this.ortho:null)
    const u=X=>w*.5+(X-x)*s,v=Z=>h*.5+(Z-z)*s
    if(game.guide.route)pathLine(c,u(p.x),v(p.z),(X,Z)=>[u(X),v(Z)],game.guide.route,false)
    else if(game.destination)route(c,u(p.x),v(p.z),u(game.guide.goal.x),v(game.guide.goal.z))
    this.hits=[]
    const visible=(X,Z)=>X>-18&&X<w+18&&Z>-18&&Z<h+18
    const occupied=[{X:u(p.x),Z:v(p.z),dx:14,dz:14}]
    const overlaps=(X,Z,dx,dz)=>occupied.some(q=>Math.abs(X-q.X)<q.dx+dx+3&&Math.abs(Z-q.Z)<q.dz+dz+3)
    const marker=(o,primary=false)=>{
      let X=u(o.x),Z=v(o.z)
      if(!visible(X,Z))return
      const active=o===this.selected||primary
      const r=active?12:o.hot?9:5
      const color=active?'#ffb25f':o.hot?'#f4af64':o.type==='shop'?'#a7d2ef':o.type==='food'?'#f19e83':'#81cdad'
      if(!active&&overlaps(X,Z,r,r))return
      occupied.push({X,Z,dx:r,dz:r})
      if(active)dot(c,X,Z,18,'#ffb25f40','#fbb66472')
      dot(c,X,Z,r,color,'#14222d')
      dot(c,X,Z,r*.35,'#21313e',color)
      this.hits.push({x:X,z:Z,o,r:r+7})
      if((active||o.hot&&s>.08||!o.hot&&s>.98)&&X>46&&X<w-46&&Z>29){
        c.font=(active?'800 13px':'700 11px')+' "Manrope Variable", sans-serif'
        const name=o.name||o.address||'Место'
        const text=name.length>26?name.slice(0,25)+'…':name
        const ww=c.measureText(text).width+14
        X=clamp(X,ww/2+6,w-ww/2-6)
        const above=Z-r-18,below=Z+r+18
        const center=above<13||overlaps(X,above,ww/2,10.5)?below:above
        if(!active&&(center>h-13||overlaps(X,center,ww/2,10.5)))return
        occupied.push({X,Z:center,dx:ww/2,dz:10.5})
        c.fillStyle=active?'#ffb25f':'#152532eb'
        c.beginPath();c.roundRect(X-ww/2,center-10.5,ww,21,6);c.fill()
        c.fillStyle=active?'#211e1a':'#fafafa';c.textAlign='center';c.textBaseline='middle';c.fillText(text,X,center)
        this.hits.push({x:X,z:center,o,width:ww})
      }
    }
    if(this.selected)marker(this.selected,true)
    if(game.destination&&!this.selected)marker(game.destination,true)
    for(const o of stops)if(o!==this.selected&&o!==game.destination)marker(o)
    const ordinary=this.items?.length&&this.highlight?this.items:s>.375?city.places.query(x,z,w/s/2,h/s/2):[]
    for(const o of ordinary)if(o.name&&!o.hot&&o!==this.selected)marker(o)
    drawPlayer(c,u(p.x),v(p.z),p.yaw,12)
    const target=94/s
    const dist=[10,20,50,100,200,500,1000,2000,5000].filter(d=>d<=target).pop()||10
    c.fillStyle='#e7e7e7';c.font='600 11px "Manrope Variable"';c.textAlign='left'
    c.fillText(dist>=1000?dist/1000+' км':dist+' м',22,h-45)
    c.strokeStyle='#e7e7e7';c.lineWidth=1.8;c.beginPath();c.moveTo(22,h-38);c.lineTo(22,h-34);c.lineTo(22+dist*s,h-34);c.lineTo(22+dist*s,h-38);c.stroke()
  }
}
