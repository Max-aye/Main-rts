import * as T from 'three'
import {random} from './geo.js'

// Generated markings only. No plates or owner information are sourced
// from photographs or registries. A single compact atlas covers the fleet.
export function plateAtlas(){
  const cn=document.createElement('canvas'),s=cn.getContext('2d',{alpha:false})
  const tileW=256,tileH=64
  cn.width=8*tileW;cn.height=16*tileH
  const rnd=random(1645),letters='АВЕКМНОРСТУХ'
  const letter=()=>letters[Math.floor(rnd()*letters.length)]
  const stamp=(str,x,y,w,h)=>{
    s.save()
    s.translate(x,y)
    s.font='700 51px "Manrope Variable", Arial, sans-serif'
    const a=s.measureText(str)
    const height=a.actualBoundingBoxAscent||38
    s.scale(w/(a.width||1),h/height)
    s.fillText(str,0,0)
    s.restore()
  }
  for(let i=0;i<128;i++){
    s.save()
    s.translate(i%8*tileW,(i>>3)*tileH)
    s.scale(tileW/260,tileH/56)
    s.fillStyle='#14171a';s.fillRect(0,0,260,56)
    s.fillStyle='#eeeee9';s.beginPath();s.roundRect(5,5,250,46,3);s.fill()
    s.fillStyle='#0f1215';s.fillRect(190,4,2,48)
    stamp(letter(),12,44,22,25)
    for(let j=0;j<3;j++)stamp(String(Math.floor(rnd()*10)),37+j*29,44,26,34)
    for(let j=0;j<2;j++)stamp(letter(),128+j*27,44,23,25)
    stamp('27',202,33,40,24)
    stamp('RUS',197,46,27,9)
    for(const [j,color] of ['#fffffe','#2450af','#d42b22'].entries()){
      s.fillStyle=color;s.fillRect(229,36+3.45*j,18,3.54)
    }
    s.restore()
  }
  const tex=new T.CanvasTexture(cn)
  tex.anisotropy=4
  return tex
}
