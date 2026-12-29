import * as T from 'three'
import {hash} from './geo.js'

const palette=[
 ['#15604a','#fff3d4'],['#b53429','#fff9ec'],['#20416b','#f4f1de'],
 ['#262b31','#ffe1a0'],['#f5eede','#303533'],['#ad4525','#fff2dd'],
 ['#deded7','#36383b'],['#325760','#f7f5ea'],['#87233c','#fff0e5']
]
export function storeColors(o){
  const n=o.name.toLowerCase()
  if(n==='чудодей')return ['#8c2559','#fcf5e8']
  if(n.includes('coffee like'))return ['#f2eee5','#181719']
  if(n.includes('токио'))return ['#2d2424','#ffe7ca']
  if(n.includes('кофейня'))return ['#553123','#ffdc9c']
  if(o.sub==='pharmacy'||n.includes('аптека'))return ['#147b50','#f6fff8']
  if(n.includes('дикий')||n.includes('wildberries'))return ['#9d246d','#fff']
  if(n.includes('ozon'))return ['#1667e3','#fff']
  if(n.includes('пятёрочка')||n.includes('магнит')||n.includes('винлаб'))return ['#bd302e','#fff']
  if(n.includes('сбер'))return ['#08714d','#fff']
  if(n.includes('кофе')||n.includes('coffee'))return ['#302723','#ffc78e']
  return palette[hash(o.id)%palette.length]
}
export class Lettering {
  constructor(small=false){
    const a=this.canvas=document.createElement('canvas')
    this.scale=small?.5:1
    a.width=4096*this.scale;a.height=2048*this.scale
    this.ctx=a.getContext('2d',{willReadFrequently:true})
    this.texture=new T.CanvasTexture(a)
    this.texture.minFilter=T.LinearMipmapLinearFilter
    this.texture.anisotropy=small?2:4
    this.reset()
  }
  reset(){
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height)
    this.map=new Map()
    this.slots=new Array(511)
    this.owner=null;this.clock=0
  }
  begin(cell){
    cell.signs=new Set()
    this.owner=cell.signs
  }
  release(cell){
    if(cell.signs)for(const slot of cell.signs)slot.users--
    this.owner=null
  }
  touch(slot){
    slot.age=++this.clock
    if(this.owner&&!this.owner.has(slot)){this.owner.add(slot);slot.users++}
    return slot.uv
  }
  get(key,paint,square=false){
    if(this.map.has(key))return this.touch(this.map.get(key))
    // Keep visible lettering stable during a long continuous flight. Only
    // reuse atlas slots once all chunks that reference them have gone.
    let i=this.map.size
    if(i===this.slots.length){
      let age=Infinity
      for(let j=0;j<this.slots.length;j++){
        const s=this.slots[j]
        if(!s.users&&s.age<age){age=s.age;i=j}
      }
      if(i===this.slots.length)return [.98,.012,.98,.012]
      this.map.delete(this.slots[i].key)
    }
    const x=i%16*256,y=(i>>4)*64,w=square?60:252,h=60
    const c=this.ctx
    c.save()
    c.scale(this.scale,this.scale)
    c.clearRect(x,y,256,64)
    c.translate(x+2,y+2)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    c.textAlign='center';c.textBaseline='middle'
    paint(c,w,h)
    c.restore()
    const uv=[(x+2.5)/4096,1-(y+1.5+h)/2048,(x+1.5+w)/4096,1-(y+2.5)/2048]
    const slot={key,uv,users:0}
    this.slots[i]=slot;this.map.set(key,slot)
    this.texture.needsUpdate=true
    return this.touch(slot)
  }
  label(text,bg='#244a81',fg='#ffffff',type='brand'){
    const s=text.trim()
    return this.get([s,bg,fg,type].join('/'),(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h)
      c.fillStyle=fg;c.strokeStyle=fg
      let tx=w*.5,space=w-12
      if(type==='street'){
        const parts=s.split(', ')
        const nr=parts.length>1?parts.pop():''
        c.lineWidth=1.5;c.strokeRect(3,3,w-6,h-6)
        c.font='800 24px "Manrope Variable", Arial, sans-serif'
        c.fillText(parts.join(' ').toUpperCase(),nr?94:126,29,nr?167:230)
        if(nr){
          c.fillRect(184,3,1.8,h-6)
          c.font='800 39px "Manrope Variable", Arial, sans-serif'
          c.fillText(nr,216,29,53)
        }
        return
      }
      if(type==='pharmacy'){
        c.fillRect(13,23,36,14);c.fillRect(24,12,14,36)
        tx+=24;space-=51
      }
      const textOut=type==='raw'?s:s.toUpperCase()
      const fs=type==='classic'?'bold 41px Georgia, serif':'800 38px "Manrope Variable", Arial, sans-serif'
      c.font=fs
      if(s.length<8&&'letterSpacing' in c)c.letterSpacing='2px'
      c.shadowColor='rgba(0,0,0,.24)';c.shadowOffsetY=2;c.shadowBlur=1
      c.fillText(textOut,tx,30,space)
    })
  }
  decal(type,bg,fg){
    return this.get('art/'+type+bg,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h)
      c.fillStyle=fg;c.strokeStyle=fg
      const oval=(x,y,a,b)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()}
      if(type==='door'){
        c.lineWidth=1.2;c.strokeRect(2,2,56,56)
        c.font='800 13px "Manrope Variable", Arial';c.fillText('ВХОД',30,18,49)
        c.lineWidth=2;c.beginPath();c.moveTo(16,39);c.lineTo(43,39);c.lineTo(35,32);c.moveTo(43,39);c.lineTo(35,46);c.stroke()
      }else if(type==='cafe'){
        c.lineWidth=2.7;c.beginPath();c.arc(42,32,6,0,Math.PI*2);c.stroke()
        c.beginPath();c.moveTo(14,26);c.lineTo(42,26);c.lineTo(38,42);c.lineTo(20,42);c.fill()
        c.fillRect(11,44,37,2)
        for(let i=0;i<3;i++){c.beginPath();c.moveTo(22+i*6,22);c.bezierCurveTo(26+i*6,18,17+i*6,16,23+i*6,11);c.stroke()}
      }else if(type==='pharmacy'){
        c.fillRect(21,8,18,44);c.fillRect(8,21,44,18)
      }else if(type==='cosmetics'){
        c.fillStyle='#edbd92';c.fillRect(20,21,21,29);c.fillRect(25,10,11,9)
        c.fillStyle='#822e4c';c.fillRect(21,30,19,10)
        c.fillStyle=fg;oval(30,34,4,4)
        for(let i=0;i<9;i++)oval(8+(i*19)%45,6+(i*37)%49,1.3,1)
      }else if(type==='produce'){
        c.fillStyle='#dca138';oval(34,31,20,19)
        c.fillStyle='#f9d874';oval(34,31,16,15)
        c.fillStyle='#eeeaa3';oval(31,29,9,10)
        c.fillStyle='#b03827';oval(22,39,14,12)
        c.fillStyle='#618939';oval(19,22,10,4);oval(33,12,8,5)
        c.fillStyle='#e4754e';oval(15,35,3.8,3.3)
      }else{
        oval(30,30,18,18)
        c.fillStyle=bg;c.font='800 25px "Manrope Variable", Arial';c.fillText(type,30,30,26)
      }
    },true)
  }
  icon(type){
    return this.get('@'+type,(c,w,h)=>{
      const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
      const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
      const path=(pts,col,width)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
      const blue='#124d9c',white='#fffffa',black='#1c2531'
      if(type==='limit'||type==='stop'){
        circle(30,30,29,white);circle(30,30,28,'#cc2a27');circle(30,30,22,white)
        if(type==='limit'){c.font='bold 29px sans-serif';c.fillStyle=black;c.fillText('60',30,31)}
        else rect(10,25,40,10,white)
      }else if(type==='cross'){
        rect(0,0,60,60,'#d7e349');rect(5,5,50,50,white);rect(6,6,48,48,blue)
        c.fillStyle=white;c.beginPath();c.moveTo(30,9);c.lineTo(51,48);c.lineTo(9,48);c.fill()
        for(let x=14;x<47;x+=7)rect(x,44,5,2,black)
        circle(31,23,2.7,black)
        path([[31,27],[29,34],[24,42]],black,3.8);path([[29,34],[35,42]],black,3.6)
        path([[24,32],[30,27],[36,33]],black,2.1)
      }else if(type==='parking'){
        rect(0,0,60,60,white);rect(2,2,56,56,blue);c.font='bold 48px Arial';c.fillStyle=white;c.fillText('P',30,32)
      }else if(type==='bus'){
        rect(0,0,60,60,blue);rect(6,5,48,42,white);rect(11,16,38,19,black)
        for(let i=0;i<5;i++)rect(13+i*7,18,5,8,white)
        circle(18,36,4,black);circle(42,36,4,black)
      }else if(type==='clock'){
        circle(30,30,29,'#e1ddc2');circle(30,30,26,white)
        c.translate(30,30)
        for(let i=0;i<12;i++){rect(-.85,-23,1.7,5,black);c.rotate(Math.PI/6)}
        path([[-9,-9],[0,0],[4,-17]],black,2.2)
      }else if(type==='wheel'){
        circle(30,30,29,'#22252a');circle(30,30,26,'#878e93');circle(30,30,23,'#20242a')
        c.translate(30,30)
        for(let i=0;i<7;i++){rect(-2,-24,5,24,'#c7c9c8');c.rotate(Math.PI*2/7)}
        circle(0,0,6,'#909496')
      }
    },true)
  }
}
