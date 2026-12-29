import {M,tint,pos,local} from './mesh.js'
import {random,along} from './geo.js'
import {compressor} from './avenue.js'
import {storefront} from './retail.js'

const white=0xece6d6,ochre=0xe3bd79,limestone=0xe6d7ba,sock=0x9d6450,zinc=0x777569

function fanlight(b,f,t,y,near){
  const w=2.14,h=2.315,base=y+.62*h,head=h*.38
  b.face(f,t,y,.095,w,h,0x6a6c68,M.arch)
  const border=(a,d,k)=>pos(f,t+Math.cos(a)*(w*.5+k),base+Math.sin(a)*(head+k),d)
  const n=near?12:6
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,c=(i+1)*Math.PI/n
    b.quad(border(a,.218,0),border(a,.218,.173),border(c,.218,.173),border(c,.218,0),white,M.plaster)
    b.quad(border(a,.218,0),border(a,.067,0),border(c,.067,0),border(c,.218,0),0xb9a98e,M.plaster)
    if(near)b.quad(border(a,.218,.173),border(a,.0,.173),border(c,.0,.173),border(c,.218,.173),limestone,M.plaster)
  }
  for(const s of [-1,1])b.box(f,t+s*(w*.5+.086),y-.061,.109,.177,h*.62+.073,.218,white,M.plaster,1)
  b.box(f,t,y-.154,.181,w+.535,.193,.376,white,M.plaster,1)
  b.face(f,t,base-.047,.163,w,.089,white)
  for(const s of [-1,1])b.face(f,t+s*.333,base,.145,.05,head-.063,white)
  if(near)b.box(f,t,base+head-.073,.153,.247,.347,.301,limestone,M.plaster,1)
}

function classic(b,f,t,y,n,near,style,seed){
  const w=1.38,h=1.84
  b.face(f,t,y-.092,.047,w+.229,h+.184,0x917151,M.concrete)
  b.face(f,t,y-.027,.061,w+.137,h+.099,white,M.plaster)
  b.face(f,t,y,.084,w,h,0x57534c+(seed()*0x3f454a|0),M.window)
  if(!near)return
  b.box(f,t,y-.143,.095,w+.426,.116,.382,white,M.concrete,1)
  b.box(f,t,y-.023,.128,w+.3,.035,.275,zinc,M.metal,1)
  if(n===0||style){
    for(const s of [-1,1]){
      b.box(f,t+s*.782,y-.033,.054,.127,h+.171,.101,limestone,M.plaster,1)
      b.box(f,t+s*.782,y+h+.044,.112,.17,.13,.256,white,M.plaster,1)
    }
    b.box(f,t,y+h+.152,.076,w+.55,.131,.26,white,M.plaster,1)
  }
  if(n===2&&!style)b.face(f,t,y+1.844,.058,w+.27,.064,white,M.plaster)
}
function loggia(b,f,t,y,lime,near){
  const w=2.6
  b.box(f,t,y-.187,.597,w+.314,.187,1.335,0xbfb39d,M.concrete,1)
  if(lime){
    for(const s of [-1,1])b.box(f,t+s*1.194,y,1.111,.358,.956,.398,white,M.plaster,1)
    b.box(f,t,y+.872,1.107,w+.184,.142,.355,white,M.plaster,1)
    for(let i=-4;i<=4;i++)b.pole(f,t+i*.213,y+.02,1.109,.089,.849,limestone,M.plaster,6,.052)
  }else{
    for(const s of [-1,1])b.box(f,t+s*w*.5,y,.616,.074,.925,1.271,0x7d352b,M.metal,1)
    b.box(f,t,y,1.223,w+.092,.94,.062,0x80362c,M.balcony,1)
    b.box(f,t,y+.922,1.223,w+.152,.078,.115,0x65514c,M.rail,1)
  }
  if(near)for(const s of [-1,1])b.box(f,t+s*.929,y-.469,.288,.253,.277,.493,0xc0ad8e,M.concrete,1)
}

// The two façades meet next to the drive. Lay out window bays relative to
// this opening so cornices and rows line up across both slightly bent sides.
export function october(b,g,city,o,f,index,y,drop,shops,near){
  const north=index===5,w=f.len,mid=w*.5,axis=north?4.721:w+4.721,h=13.6
  const rand=random(602+index)
  b.face(f,mid,y-drop,0,w,h+drop,tint(ochre,.907),M.stucco,[0,-drop/3.442,w/3.3,4],ochre)
  b.face(f,mid,y-drop,.035,w,.796+drop,sock,M.plinth,[0,-drop,w,.796])
  b.box(f,mid,y+.736,.047,w,.116,.133,0xc99e79,M.concrete,1)
  for(const [a,d,c,r] of [[6.653,.173,limestone,.163],[6.793,.262,white,.14],[6.912,.173,limestone,.093],
    [13.067,.207,limestone,.239],[13.266,.326,white,.173],[13.419,.614,white,.165],[13.558,.683,zinc,.093]]){
    b.box(f,mid,y+a,.094,w+.041,r,d,c,M.plaster,1)
  }
  if(near)for(let t=.39;t<w;t+=.667)b.box(f,t,y+13.017,.214,.214,.204,.188,limestone,M.plaster,1)
  for(const t of north?[axis-2.57,axis+2.57,25.89,41.01]:[4.13,18.43,39.14]){
    b.pole(f,t,y+.513,.194,.074,h-.68,0x6d5947,M.metal,7)
    if(!near)continue
    for(let z=1.4;z<h;z+=2.748)b.pole(f,t,y+z,.194,.091,.069,0x664732,M.metal,7)
    b.rod(pos(f,t,y+.53,.194),pos(f,t,y+.369,.462),.085,0x684d3e,M.metal,8)
    b.rod(pos(f,t,y+13.19,.18),pos(f,t,y+13.506,.484),.078,zinc,M.metal,7)
  }
  for(const {s,t,w,entrance} of shops||[]){
    const floor=Math.max(y,city.height(...along(f,t))-.015)
    storefront(b,g,f,t,floor,w-.21,Math.min(3.21,3.55+y-floor),s,near,entrance)
  }
  for(let i=north?-1:-16;i<=(north?13:-2);i++){
    const t=axis+i*3.47
    if(t<1.193||t>w-1.071)continue
    const pale=[2,10,-8].includes(i),bay=[-14,-5,6,12].includes(i)
    const covered=shops?.some(a=>Math.abs(a.t-t)<a.w*.5+.89)
    if(i&&!covered){
      if(pale)b.box(f,t,y+.65,.014,2.788,5.673,.088,white,M.plaster,1)
      classic(b,f,t,y+1.037,0,near,false,rand)
    }
    if(i!==0){
      if(pale||i<0&&i!==-2&&i>-7)fanlight(b,f,t,y+3.91,near)
      else classic(b,f,t,y+4.285,1,near,false,rand)
    }
    if(pale){
      b.box(f,t,y+6.926,.019,3.096,6.311,.092,white,M.plaster,1)
      for(const s of [-1,1])b.box(f,t+s*1.347,y+6.816,.143,.32,6.363,.294,limestone,M.plaster,1)
    }
    for(let k=0;k<2;k++){
      const bottom=y+7.631+3.298*k
      if(pale&&k===1)fanlight(b,f,t,bottom-.118,near)
      else classic(b,f,t,bottom,2+k,near,pale,rand)
      if((bay&&k===1)||(pale&&k===0)){
        b.face(f,t+.28,bottom-.519,.09,.699,.689,0x7f7d73,M.window)
        loggia(b,f,t,bottom-.578,pale,near)
      }
    }
    if(near&&!pale&&i!==0){
      for(const a of [4.67,7.931,11.03]){
        if(rand()<.37&&t+1.49<w&&(a!==4.67||i>0||i<-6))compressor(b,f,t+1.28,y+a)
      }
      if(rand()<.504)b.face(f,t,y+6.101,.091,.203,.22,0x5c5142,M.vent)
    }
  }
  if(north){
    for(const t of [axis-2.214,axis+2.214])b.box(f,t,y+.566,.039,.232,6.048,.183,0xd4a868,M.plaster,1)
    b.face(f,axis+3.447,y+3.116,.203,1.892,.501,0xffffff,M.sign,
      g.lettering.label(o.address,'#2c5384','#fff','street'))
  }
}

// A shallow segmental arch at the covered drive of Oktyabrsky Prospekt 39.
// The arch follows the roadway axis, including its slight skew to the wall.
export function segmentalVault(b,f,len,w,top,lod){
  const half=w*.5+.019,shadow=0x875741,keystone=0xf2e5cf
  const proj=local(f,0,0,0,1),n=lod===0?18:8
  const lip=(x,h=0)=>top-.069-.393*x*x/(half*half)+h
  const a=(x,d,h)=>pos(proj,x,lip(x,h),d)
  const arch=t=>-half+w*t+.038*t
  for(let k=0;k<n;k++){
    const l=arch(k/n),r=arch((k+1)/n)
    for(const s of [1,-1]){
      const offset=s===1?0:-len
      const d=offset+.181*s
      b.quad(a(l,d,0),a(r,d,0),pos(proj,r,top+.051,d),pos(proj,l,top+.051,d),0xd6ac6c,M.plaster)
      b.quad(a(l,d+.023*s,0),a(r,d+.023*s,0),a(r,d+.023*s,.09),a(l,d+.023*s,.09),0xbe8f5d,M.concrete)
      b.quad(a(l,d+.024*s,.09),a(r,d+.024*s,.09),a(r,d+.024*s,.176),a(l,d+.024*s,.176),0xeac88f,M.plaster)
    }
    const bands=lod===0?7:2
    for(let i=0;i<bands;i++){
      const d=.185-(len+.37)*i/bands,next=d-(len+.37)/bands
      const c=t=>tint(shadow,.616+.397*Math.abs(2*t-1))
      b.quad(a(l,d,0),a(r,d,0),a(r,next,0),a(l,next,0),c(i/bands),M.plaster,[l,d,r,next],null,c((i+1)/bands))
    }
  }
  for(const s of [1,-1]){
    const axis=local(f,s===1?0:len,0,0,s)
    for(let j=0;j<5;j++){
      const x=j-2,from=x*.346-.16,to=x*.346+.16
      const y=top+.053-.012*x*x,h=.63-.069*Math.abs(x)
      b.quad(pos(axis,from*.757,y,.209),pos(axis,to*.757,y,.209),
        pos(axis,to,y+h,.251),pos(axis,from,y+h,.251),keystone,M.plaster)
    }
    for(const side of [-1,1]){
      b.box(axis,side*(half+.071),top-5.77,.076,.157,5.437,.25,0xc8985d,M.plaster,1)
      b.box(axis,side*(half+.076),top-5.77,.086,.173,.964,.28,sock,M.plinth,1)
    }
  }
}
