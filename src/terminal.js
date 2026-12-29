import earcut from 'earcut'
import {random,TAU} from './geo.js'
import {local,M,pos,tint} from './mesh.js'
import {stringer,lowerWalk} from './quay-steps.js'
import {quay,crest} from './quay-profile.js'
import {gallery} from './gallery.js'

const white=0xf3f2ef,cold=0xe9ebed,cement=0xcac8c2,shadow=0x9b9d99
const blue=0x236eab,azure=0x6dbae3,ink=0x263e50,iron=0x344452,teal=0x277591
const silver=0xadb2b4,green=0x315960,glass=0x314d60
const street=local(quay,0,-10.51,-1,0)
const river=local(quay,0,10.51)
const y=crest+.041
function text(b,g,f,t,h,d,W,H,words,color){
  const uv=g.lettering.get('amur/'+words,(c,w,q)=>{
    c.font='900 48px "Manrope Variable", Arial, sans-serif'
    c.scale((w-6)/c.measureText(words).width,1)
    const mid=c.measureText(words).width*.5+1
    c.fillStyle='#132843'
    c.fillText(words,mid+1.5,q*.5+2)
    c.fillStyle=color;c.fillText(words,mid,q*.5)
  })
  b.face(f,t,h,d,W,H,white,M.sign,uv)
}
function screen(b,f,t,h,d,w,H,n,rows,near,col=glass,border=silver){
  const step=w/n
  b.face(f,t,h,d,w,H,col,M.glass)
  for(let i=0;i<=n;i++){
    const a=t-w*.5+step*i
    const width=i===0||i===n?.139:.066
    if(near)b.box(f,a,h,d+.041,width,H,.102,border,M.metal,1)
    else b.face(f,a,h,d+.079,width,H,border)
  }
  for(const z of rows){
    if(near)b.box(f,t,h+z,d+.042,w,.07,.092,border,M.metal,1)
    else b.face(f,t,h+z,d+.08,w,.07,border)
  }
}
function door(b,f,t,h,d,near,color=teal){
  b.face(f,t,h,d,2.4,2.73,iron)
  for(const s of [-1,1]){
    const x=t+s*.571
    b.face(f,x,h+.046,d+.029,1.101,2.654,color,M.door)
    b.face(f,x,h+.531,d+.041,.894,1.968,ink,M.glass)
    b.box(f,t+s*1.193,h,d+.098,.133,2.75,.194,silver,M.metal,1)
    if(near){
      b.rod(pos(f,t+s*.151,h+.83,d+.159),pos(f,t+s*.151,h+1.446,d+.159),.023,iron,M.metal,6)
      for(const q of [.83,1.446])b.box(f,t+s*.151,h+q,d+.094,.04,.031,.146,silver,M.metal)
    }
  }
  b.box(f,t,h+2.693,d+.021,2.5,.131,.218,cold,M.plaster)
}
function porch(b,f,t,h,d,w,count=7){
  const rise=(h-y)/count,len=count*.344
  b.contacts?.stairs(f,t,-.16,w,d+.21,d+len+.16,y,h)
  b.box(f,t,y-.186,d*.5-.19,w,h-y+.186,d+.49,cement,M.wash,5)
  for(let k=0;k<count;k++){
    const e=d+k*.344
    b.box(f,t,h-(k+1)*rise-.121,e+.174,w,rise+.121,.352,0xb7bdba,M.wash,5)
  }
  for(const s of [-1,1]){
    const x=t+s*(w*.5-.12)
    b.box(f,x,h+.894,d*.5,.055,.061,d,iron,M.rail)
    for(let z=0;z<d;z+=.773)b.box(f,x,h-.05,z,.038,.99,.038,iron,M.metal)
    b.rod(pos(f,x,h+.951,d),pos(f,x,y+1,d+len),.036,iron,M.rail,6)
    b.contacts?.rect(f,x,(d+len)*.5,.084,d+len)
    for(let i=0;i<=5;i++){
      const v=i/5,H=h*(1-v)+y*v
      b.box(f,x,H-.118,d+v*len,.041,.991,.041,iron,M.metal)
    }
  }
}
function dial(b,f,t,h,near){
  b.box(f,t,h-2.475,-.221,5.08,4.989,1.061,white,M.plaster,1)
  b.face(f,t,h-2.197,.313,4.477,4.413,0x899495,M.ceramic)
  const center=pos(f,t,h,.361)
  const p=(a,r,d)=>pos(f,t+Math.sin(a)*r,h+Math.cos(a)*r,d)
  const n=near?60:24
  for(let j=0;j<n;j++){
    const a=j*TAU/n,z=(j+1)*TAU/n
    b.tri(center,p(z,1.838,.361),p(a,1.838,.361),0xc9cbc5,M.plaster)
    b.quad(p(a,2.033,.419),p(z,2.033,.419),p(z,1.735,.419),p(a,1.735,.419),j%3===0?0x57483c:0x716452,M.oxidised)
    b.quad(p(a,2.033,.298),p(z,2.033,.298),p(z,2.033,.426),p(a,2.033,.426),shadow,M.metal)
    if(near){
      const large=j%5===0
      b.rod(p(a,1.684,.445),p(a,large?1.39:1.55,.445),large?.048:.018,ink,M.metal,4)
    }
  }
  b.rod(p(1.05,.05,.472),p(1.05,.983,.472),.087,iron,M.metal,6,.04)
  b.rod(p(4.14,.04,.514),p(4.14,1.379,.514),.051,iron,M.metal,6,.029)
  b.ball(...pos(f,t,h,.526),.129,.129,.129,ink,M.metal,8,4)
}
function gangway(b,f,near){
  const {start,end,lane,inner,outer,flight,landing,height,width}=gallery
  const T=(start+end)*.5,D=(inner+outer)*.5,W=end-start,top=y+height,delta=height*.5
  const run=flight*2+landing,w=width*.5
  b.box(f,T,top-.394,D,W,.394,outer-inner,cold,M.wash)
  b.box(f,T,top-.154,outer-.16,W,.538,.32,white,M.plaster)
  b.box(f,T,top+.615,outer-.16,W,.417,.32,white,M.plaster)
  b.box(f,T,top+1.032,outer-.158,W+.121,.081,.377,blue,M.metal)
  const n=19,step=W/n
  for(let k=0;k<n;k++){
    const t=start+step*(k+.5)
    b.box(f,t,top+.383,outer-.16,step*.564,.233,.319,white,M.plaster)
    if(k%2===0){
      b.box(f,t,top-.73,D,.374,.337,outer-inner-.062,cement,M.wash)
      b.box(f,t,y-.21,outer-1.153,.519,height-.425,.493,cold,M.wash)
      b.box(f,t,top-.894,outer-1.153,.616,.294,.762,cement,M.wash)
      b.contacts?.rect(f,t,outer-1.153,.519,.493)
    }
  }
  b.box(f,T,top+.931,inner+.077,W,.071,.077,iron,M.metal)
  b.box(f,T,top+.482,inner+.077,W,.039,.043,silver,M.metal)
  if(near)for(let k=0;k<=38;k++)b.box(f,start+W*k/38,top,inner+.077,.052,1.005,.059,iron,M.metal)
  for(const s of [-1,1]){
    const t=s===-1?start:end,q=local(f,t,lane,0,-s)
    b.box(q,s*(lane-inner-w)*.5+s*w,top-.098,.0,lane-inner-w,1.129,.216,white,M.plaster)
    b.box(q,0,top-delta-.338,run*.5,width,.338,landing+.164,cold,M.wash)
    b.contacts?.rect(q,0,run-2.341,width+.146,3.669)
    for(const dir of [-1,1]){
      const x=dir*(w-.094)
      b.box(q,x,top-delta-.381,run*.5,.204,1.388,landing+.016,white,M.plaster)
      b.box(q,x,top-delta+1,run*.5,.24,.082,landing+.044,blue,M.metal)
    }
    for(let i=0;i<2;i++){
      const d0=(flight+landing)*i,d1=d0+flight,h=top-i*delta,l=h-delta
      const count=13,rise=delta/count,step=flight/count
      for(let j=0;j<count;j++){
        const d=d0+step*j
        b.flat(q,0,h-rise*j,d+.5*step,width-.271,step+.009,cement,M.wash)
        b.face(q,0,h-rise*(j+1),d+step,width-.27,rise+.005,tint(cold,j%4===0?.89:1),M.wash)
      }
      stringer(b,q,0,width-.13,d0,d1,h-.351,l-.351,.328,cold,M.wash)
      for(const dir of [-1,1]){
        const x=dir*(w-.094)
        stringer(b,q,x,.204,d0,d1,h-.371,l-.371,1.371,white,M.plaster)
        stringer(b,q,x,.241,d0,d1,h+.997,l+.997,.079,blue,M.metal)
        if(near){
          const u=dir*(w-.32)
          b.rod(pos(q,u,h+.873,d0),pos(q,u,l+.873,d1),.033,azure,M.metal,6)
          for(let k=0;k<4;k++){
            const Y=h+.878-delta*(k+.5)*.25,d=d0+flight*(k+.5)*.25
            b.rod(pos(q,x,Y-.066,d),pos(q,u,Y,d),.023,blue,M.metal)
          }
        }
      }
    }
  }
}
function lowerStreet(b,g,near){
  const f=street
  b.box(f,-1.62,y-.863,-.718,106.299,5.77,1.226,cold,M.plaster,1)
  b.box(f,1.1,y-.532,-.038,106.477,1.647,.198,shadow,M.precast,1)
  // Passenger hall entrance and its broad flat canopy.
  for(const t of [-45.53,-40.56,-35.59,-30.62]){
    b.box(f,t,y-.22,6.64,.518,4.63,.515,white,M.wash)
    b.contacts?.rect(f,t,6.64,.518,.515)
    b.box(f,t,y+3.965,3.53,.506,.313,7.596,cold,M.wash)
  }
  b.box(f,-38.09,y+4.19,3.661,18.64,.554,8.118,cold,M.plaster)
  b.box(f,-38.09,y+4.054,7.445,18.8,1.43,.625,white,M.concrete)
  b.box(f,-38.09,y+5.454,7.436,18.96,.084,.701,shadow,M.metal)
  text(b,g,f,-38.09,y+3.969,7.791,17.432,1.626,'РЕЧНОЙ ВОКЗАЛ','#15568b')
  dial(b,local(f,0,6.993),-38.09,y+7.885,near)
  porch(b,f,-38.09,y+.981,2.185,7.3,6)
  for(const t of [-39.37,-36.81]){
    door(b,f,t,y+.987,.087,near,white)
    screen(b,f,t,y+3.71,.075,2.56,.636,2,[],false)
  }
  for(const [t,w] of [[-48.651,8.927],[-42.829,2.121],[-32.403,4.84],[-26.859,5.166],[-20.709,5.231],[-14.963,4.974]]){
    screen(b,f,t,y+1.912,-.064,w,2.026,Math.ceil(w/1.49),[1.424],near,green,cold)
    b.box(f,t,y+1.838,.048,w+.279,.104,.321,silver,M.metal,1)
  }
  const passages=[-10.63,11.22,35.81,49.88]
  for(let j=0;j<17;j++){
    const t=-9.96+j*3.829
    if(passages.some(x=>Math.abs(x-t)<2.807))continue
    screen(b,f,t,y+1.781,-.052,2.79,1.847,3,[1.382],near,green,cold)
    b.box(f,t,y+1.714,.055,2.977,.11,.343,silver,M.metal,1)
    screen(b,f,t,y+.141,.077,2.31,.738,3,[],false,ink,shadow)
  }
  for(const t of passages){
    const high=t===49.88?.88:1.324
    porch(b,f,t,y+high,1.472,t===-10.63?4.575:3.85,t===49.88?5:8)
    door(b,f,t,y+high,.126,near,t===11.22?0x655240:teal)
  }
}
function publicHall(b,g,near){
  const f=street
  b.box(f,-33.44,y+4.693,-.934,42.849,5.68,.862,shadow,M.metal,1)
  screen(b,f,-24.211,y+4.697,-.395,22.663,5.734,17,[1.011,2.526,4.173],near,ink,silver)
  screen(b,f,-47.697,y+4.697,-.395,13.921,5.734,10,[1.011,2.526,4.173],near,ink,silver)
  for(const t of [-51.32,-45.37,-34.08,-19.527,-13.02])b.box(f,t,y+4.538,-.134,.379,5.855,.829,white,M.plaster,1)
  b.box(f,-33.863,y+10.06,-.12,42.026,2.264,1.928,white,M.plaster,1)
  b.box(f,-33.817,y+12.308,-.108,42.279,.11,2.04,silver,M.metal,1)
  // Repeated narrow blue panels between the window ribbons of the offices.
  b.box(f,19.74,y+4.506,-.83,65.034,5.42,1.498,white,M.plaster,1)
  for(const h of [5.146,8.36]){
    b.box(f,19.74,y+h,-.076,64.913,1.73,.135,azure,M.metalSkin,1)
    for(let i=0;i<16;i++){
      const t=-10.474+4.014*i
      screen(b,f,t,y+h+.021,.022,2.971,1.68,3,[1.262],near,glass,cold)
      b.box(f,t,y+h-.041,.051,3.187,.086,.265,cold,M.plaster,1)
    }
  }
  b.box(f,19.827,y+9.986,-.531,65.384,1.303,1.412,white,M.plaster,1)
  b.box(f,19.881,y+11.22,-.052,65.761,.38,1.697,cold,M.plaster,1)
  b.box(f,19.682,y+11.622,-.487,65.983,.115,1.105,silver,M.metal,1)
  lowerStreet(b,g,near)
  gangway(b,f,near)
}
function rail(b,f,t,h,d,w,near){
  b.box(f,t,h+.966,d,w,.071,.062,teal,M.metal)
  b.box(f,t,h+.286,d,w,.042,.044,blue,M.metal)
  if(near){
    const num=Math.max(2,Math.round(w/.52))
    for(let k=0;k<=num;k++)b.box(f,t+(k/num-.5)*w,h,d,.029,.957,.037,iron,M.metal)
  }
}
function loggias(b,f,near,from,to,n){
  const width=(to-from)/n,c=(to+from)*.5
  const rand=random(99201+n)
  b.box(f,c,y-.183,-1.292,to-from,4.755,1.931,cold,M.plaster,1)
  for(let i=0;i<n;i++){
    const t=from+width*(i+.5)
    b.box(f,t,y+.832,-.337,width-.005,1.976,.179,azure,M.metalSkin,1)
    screen(b,f,t,y+.865,-.198,width*.694,1.918,3,[1.555],near,glass,silver)
  }
  b.box(f,c,y+3.965,-1.945,to-from,6.124,1.085,cement,M.plaster,1)
  for(let j=0;j<2;j++){
    const h=y+4.039+j*3.07
    b.box(f,c,h-.272,-.255,to-from+.059,.269,2.493,cold,M.wash)
    for(let i=0;i<=n;i++){
      const t=from+width*i
      b.box(f,t,h-.026,-.289,.155,2.865,2.522,tint(white,.899+.106*rand()),M.wash)
      if(i===n)continue
      const x=t+width*.5
      b.face(f,x,h+.477,-1.392,width*.707,2.056,0x405e6b,M.homeWindow)
      b.box(f,x+width*.24,h+.028,-1.348,width*.22,2.489,.098,teal,M.metal,1)
      b.face(f,x+width*.24,h+.41,-1.271,width*.189,1.971,green,M.glass)
      if(rand()<.346)b.face(f,x-width*.199,h+.581,-1.36,width*.265,1.859,0x976651,M.blind)
      rail(b,f,x,h,.837,width-.139,near)
    }
  }
  b.box(f,c,y+9.904,-.266,to-from+.419,.39,2.848,white,M.wash)
}
function riverElevation(b,g,near){
  const f=river
  loggias(b,f,near,-46.71,-12.94,10)
  const left=local(quay,-54.78,0,0,1),right=local(quay,54.78,0,0,-1)
  loggias(b,left,near,-9.288,9.424,6)
  b.box(f,-33.885,y+10.029,-2.843,42.11,3.04,2.244,white,M.plaster)
  screen(b,f,-32.377,y+10.346,-1.657,37.348,2.289,10,[],near,glass)
  for(let i=0;i<9;i++)b.box(f,-51.008+i*4.68,y+10.247,-.871,.179,2.316,1.93,white,M.plaster)
  b.box(f,-53.598,y+10.009,-10.51,.322,2.77,17.713,cold,M.plaster)
  b.box(f,-54.246,y+9.781,-10.826,1.042,.239,19.694,cement,M.concrete)
  b.box(f,-33.373,y+12.519,-.756,41.972,.488,2.894,white,M.wash)
  b.box(f,-33.373,y+12.975,-.778,42.039,.089,3,silver,M.metal)
  b.box(f,-50.673,y+3.728,-.137,7.939,6.593,2.156,cold,M.wash)
  b.box(f,-53.995,y+3.714,-.511,1.842,6.616,3.519,cold,M.wash)
  b.box(f,-50.673,y-1.252,-1.503,7.966,5.062,2.606,white,M.plaster)
  // Foyer with a double-height glazed elevation all the way around the
  // north-east corner. The overhanging roof has a different line to the wing.
  b.box(f,20.411,y-1.548,-1.977,66.514,5.534,1.358,white,M.plaster,1)
  b.box(f,20.417,y+3.853,-2.71,66.689,6.794,1.014,shadow,M.plaster,1)
  b.box(f,20.891,y-1.281,-.756,65.388,4.916,1.116,white,M.plaster,1)
  for(let j=0;j<16;j++){
    const t=-10.677+j*4.12
    if(t>31&&t<44)continue
    b.face(f,t,y+.982,-.162,4.11,1.936,0x6da8bc,M.metalSkin)
    screen(b,f,t,y+1.037,-.144,2.766,1.831,3,[1.385],near,green,cold)
  }
  for(const t of [35.447,38.199,40.951])door(b,f,t,y,-.066,near,shadow)
  screen(b,f,20.311,y+3.707,-2.09,65.894,6.437,36,[1.282,2.969,4.775],near,ink,iron)
  for(let t=-8.213;t<50;t+=12.278)b.box(f,t,y+3.768,-1.929,.263,6.455,.421,teal,M.metal)
  b.box(f,21.355,y+3.341,.251,68.733,.521,5.056,cold,M.wash)
  b.box(f,21.355,y+3.856,2.734,68.733,.713,.285,white,M.wash)
  rail(b,f,21.355,y+3.895,2.652,68.521,near)
  b.box(f,21.724,y+9.682,.284,69.586,2.586,6.343,white,M.wash)
  b.box(f,21.724,y+12.242,.39,69.726,.128,6.319,silver,M.metal)
  text(b,g,f,1.633,y+10.173,3.507,26.576,1.657,'КОМСОМОЛЬСК НА АМУРЕ','#3d5c74')
  b.box(right,0,y-.988,-1.498,21.15,4.92,1.527,white,M.plaster)
  screen(b,right,0,y+1.62,-.69,20.977,2.106,14,[1.53],near)
  b.box(right,-.762,y+3.316,-.431,24.402,.636,4.336,cold,M.wash)
  screen(b,right,.124,y+3.954,-1.583,20.579,6.475,14,[1.125,2.98,4.77],near,ink,iron)
  rail(b,right,-.65,y+3.962,1.539,24.254,near)
  b.box(right,-.801,y+9.72,.126,25.923,2.535,3.31,cold,M.plaster)
  b.box(right,-.801,y+12.265,.113,26.073,.092,3.39,silver,M.metal)
  b.box(f,53.877,y+3.81,1.525,.265,5.883,.265,blue,M.rail)
}
function controlTower(b,near){
  const f=local(river,27.8,0)
  b.box(f,0,y-.814,2.079,5.08,18.733,7.596,cold,M.wash)
  b.box(f,-.17,y+17.818,2.083,5.482,.201,7.883,shadow,M.metal)
  // The concrete core is expressed on the river side by a winding, solid
  // balustrade. The visible flights descend to the passenger terrace.
  for(let k=0;k<3;k++){
    const high=y+2.005+k*4.054
    const l=high-1.841
    b.box(f,-3.569,high,4.417,3.456,1.389,6.265,white,M.wash)
    b.box(f,-3.579,high+1.383,4.415,3.509,.083,6.338,shadow,M.metal)
    for(const d of [5.935,7.452]){
      const q=local(f,0,d,0,-1)
      stringer(b,q,0,.276,-1.873,1.974,high,l,1.402,cold,M.wash)
      stringer(b,q,0,.293,-1.899,1.984,high+1.397,l+1.397,.081,shadow,M.metal)
    }
    const q=local(f,0,6.69,0,-1)
    stringer(b,q,0,1.361,-1.864,1.994,high,l,.245,cement,M.concrete)
    if(near)for(let k=0;k<12;k++)b.box(f,-1.724+k*.319,high+.223-k*.153,6.683,.331,.236,1.37,cement,M.concrete)
    const w=k===1?10.991:3.433
    b.box(f,1.964+w*.5,l,3.781,w,1.402,7.594,cold,M.wash)
    b.box(f,1.964+w*.5,l+1.39,3.781,w+.06,.083,7.63,shadow,M.metal)
  }
  b.box(f,3.356,y+12.494,3.605,3.014,1.303,7.288,cold,M.wash)
  for(const t of [5.88,11.38]){
    b.box(f,t,y-.21,6.013,.758,4.459,.756,white,M.stucco)
    b.contacts?.rect(f,t,6.013,.758,.756)
  }
  b.contacts?.rect(f,0,2.861,5.08,6.031)
  b.contacts?.rect(f,0,5.676,10.72,3.887)
  b.box(f,11.597,y+9.396,-.227,3.016,.516,1.826,shadow,M.concrete)
  b.box(f,0,y+14.609,5.929,5.214,1.01,.196,0x457489,M.metal)
  b.box(f,0,y+14.591,2.124,5.219,1.035,7.655,0x395265,M.metal)
  for(let k=0;k<5;k++)b.box(f,0,y+14.676+k*.244,2.209,5.302,.086,7.87,azure,M.metal)
  b.pole(f,2.162,y+13.908,6.346,.057,5.341,shadow,M.rail,8)
}
// Abstracted concrete relief inset into the projecting end panel. A low
// stepped contour and inset folds keep the oblique silhouette legible.
function relief(b,near){
  const f=local(river,-50.322,1.273)
  const base=y+3.983
  const p=(u,v,d)=>pos(f,u,base+v,d)
  const limestone=0xd4cab8
  b.box(f,0,base-.162,-.081,5.296,6.413,.371,0xcac4b7,M.wash)
  function layer(outline,d,c){
    const idx=earcut(outline)
    const a=i=>p(outline[i*2],outline[i*2+1],d)
    const back=i=>p(outline[i*2]*1.023,outline[i*2+1]-.027,.091)
    for(let i=0;i<idx.length;i+=3)b.tri(a(idx[i]),a(idx[i+1]),a(idx[i+2]),c,M.wash)
    for(let i=0;i<outline.length*.5;i++){
      const j=(i+1)%(outline.length*.5)
      b.quad(back(i),back(j),a(j),a(i),tint(c,.842),M.wash)
    }
  }
  layer([-1.872,.128,-1.288,.336,.049,.757,.711,1.186,1.209,1.184,1.698,.911,2.035,.13],.331,0xc4bba9)
  layer([.056,.538,.683,2.773,.133,4.52,-.141,5.464,.439,5.555,1.911,5.212,1.447,4.717,1.465,3.575,1.13,2.986,1.734,.83,1.52,.411],.26,0xc4bfad)
  layer([-1.777,5.16,-1.384,5.658,-.393,5.869,.656,5.823,1.411,5.658,2.053,5.184,1.015,5.428,-.193,5.386,-.985,5.213],.513,0xc4bfae)
  layer([-1.457,.571,-.948,1.654,-.819,2.172,.22,2.238,.484,1.539,.439,.376,-.119,.33,-.218,1.726,-.744,1.081,-.923,.414],.51,limestone)
  layer([-1.471,.368,-1.388,.816,-.967,.786,-.791,.328,-1.17,.255],.595,shadow)
  layer([-.021,.42,-.036,.811,.411,.944,.817,.684,.959,.376],.574,shadow)
  layer([-.962,1.934,-.846,2.572,-.926,3.842,-.607,4.428,.042,4.184,.432,3.488,.457,2.176,.181,1.892,-.31,2.163],.611,limestone)
  layer([-.798,3.996,-1.105,3.592,-1.062,2.575,-1.315,1.994,-1.113,1.812,-.947,2.315,-.692,2.649,-.656,3.43,-.384,4.054],.725,0xded6c6)
  layer([-.313,4.116,-.474,4.741,-.785,5.225,-.631,5.431,-.31,5.322,.135,4.837,.328,4.148,.126,3.588],.616,cold)
  layer([-.798,4.268,-.879,4.697,-.682,4.96,-.304,4.945,-.138,4.697,-.217,4.135,-.587,4.079],.701,0xc0b59b)
  layer([-.95,4.691,-.839,4.998,-.485,5.084,-.139,4.996,-.074,4.812],.792,shadow)
  if(near){
    for(const [a,i,c,j,r] of [[-.85,4.527,-.664,4.501,.053],[-.543,4.302,-.339,4.355,.068],[-.814,2.363,.312,2.461,.089],[.184,2.288,.076,3.535,.058],[-.511,4.088,-.181,3.266,.071],[-1.935,.166,.72,.166,.084]])b.rod(p(a,i,.69),p(c,j,.674),r,0x928978,M.wash,6)
    for(let k=0;k<6;k++){
      const t=1.938-k*.117,d=1.079-k*.076
      b.rod(p(t,d,.341),p(t-.484,4.936,.344),.033,k%2===0?limestone:shadow,M.concrete,5)
    }
  }
}
// One set of large silhouettes for the far distance. The projecting clock,
// canopy and tower still line up while small fittings and deep reveals go.
function distantPort(b,g){
  const f=river,q=street
  b.box(quay,0,y-.496,0,108.9,10.57,19.682,cold,M.plaster)
  b.box(quay,-33.5,y+9.92,0,41.971,2.966,18.614,white,M.plaster)
  for(const [a,mid,w] of [[f,-33.621,42.442],[local(quay,-54.78,0,0,1),0,20.631]]){
    b.face(a,mid,y+.866,-.14,w,2.271,0x4c86a5,M.far,[0,0,Math.round(w/3.3),1])
    b.face(a,mid,y+3.628,.049,w,6.628,cold,M.far,[0,0,Math.round(w/3.3),2])
    for(const h of [3.638,6.794,9.96])b.box(a,mid,y+h,.415,w,.308,1.173,cold,M.concrete,5)
    b.face(a,mid,y+10.294,-.135,w,2.509,cold,M.far,[0,0,Math.round(w/5),1])
    b.box(a,mid,y+12.638,-.119,w,.279,2.318,cold,M.concrete,5)
  }
  b.box(f,-50.595,y+3.62,.307,7.636,6.581,1.579,cement,M.concrete)
  b.face(f,21.556,y+.124,-.526,66.113,3.669,cold,M.far,[0,0,17,1])
  b.face(f,21.445,y+3.781,-.421,66.278,6.334,glass,M.glass)
  b.box(f,21.355,y+3.341,.251,68.733,1.114,5.056,cold,M.concrete)
  b.box(f,21.724,y+9.682,-8.633,69.586,2.586,24.194,white,M.concrete)
  text(b,g,f,1.633,y+10.173,3.508,26.576,1.657,'КОМСОМОЛЬСК НА АМУРЕ','#3d5c74')
  b.box(f,27.8,y,2.371,5.332,17.92,7.111,cold,M.plaster)
  b.box(f,27.8,y+14.61,2.462,5.431,1.146,7.196,azure,M.metal)
  for(let i=0;i<3;i++){
    b.box(f,27.8,y+1.129+i*4.011,4.538,10.578,1.384,5.857,white,M.concrete)
  }
  const right=local(quay,54.78,0,0,-1)
  b.face(right,0,y+3.677,-.295,20.898,6.044,ink,M.glass)
  b.box(right,0,y+3.27,-.015,21.51,.534,2.629,white,M.concrete)
  b.face(q,0,y+.066,-.617,108.912,4.11,white,M.far,[0,0,24,1])
  b.face(q,19.827,y+4.215,-.512,65.684,5.959,0xd5e2e8,M.far,[0,0,17,2])
  b.box(q,20.575,y+9.931,-.254,66.975,1.575,1.555,white,M.plaster)
  b.face(q,-33.681,y+4.329,-.427,41.392,5.762,ink,M.glass)
  b.box(q,-38.09,y+4.19,3.68,18.783,1.258,8.118,cold,M.plaster)
  b.box(q,-38.09,y+5.372,6.818,5.026,4.699,1.063,white,M.plaster)
  b.ball(...pos(q,-38.09,y+7.884,7.314),1.793,1.791,.263,shadow,M.metal,9,6)
  text(b,g,q,-38.09,y+3.969,7.793,17.432,1.626,'РЕЧНОЙ ВОКЗАЛ','#15568b')
  b.box(q,14.45,y+4.041,5.56,59.74,1.424,4.544,cold,M.plaster)
  for(let t=-13.814;t<44.2;t+=6.253)b.box(q,t,y,6.67,.66,4.053,.588,cold,M.concrete)
}
export function riverTerminal(b,g,city,o,lod){
  if(lod>=2)return distantPort(b,g)
  const f=quay,near=lod===0
  b.box(f,0,y-1.832,-1.019,104.8,11.876,16.815,cold,M.plaster)
  b.box(f,-25.976,y+9.885,-.382,52.212,3.085,16.089,cold,M.plaster)
  b.box(f,20.937,y+9.92,0,65.271,2.37,19.496,cold,M.plaster)
  b.box(f,-33.296,y+12.789,-.73,42.899,.197,18.384,shadow,M.felt)
  b.box(f,21.45,y+12.286,.42,65.938,.071,20.891,shadow,M.felt)
  publicHall(b,g,near)
  riverElevation(b,g,near)
  controlTower(b,near)
  relief(b,near)
  lowerWalk(b,city,lod)
}
