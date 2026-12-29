import {edge,along,random} from './geo.js'
import {M,local,pos,tint} from './mesh.js'
import {roomCode} from './retail.js'
import {poster} from './shelters.js'

const rim=0x9f9e94,stone=0xb3a99a,wash=0xd7d1b8,frame=0x99978c
const base=city=>city.height(721.5,254.75)
const front=(o,index)=>{
  const e=edge(o.rings[0],index)
  return {...local(e,e.len*.5),len:e.len}
}
function fascia(b,g,f,y,t,w,type,fg,bg){
  const u=g.lettering.get('cinema/'+type,(c,W,H)=>{
    c.fillStyle=bg;c.fillRect(0,0,W,H)
    c.fillStyle=fg;c.font='800 28px "Manrope Variable", Arial'
    const label=['Ф А К Е Л','БОЛЬШОЙ ЭКРАН','АФИША'][type]
    c.fillText(label,W/2,24,214)
    c.font='800 10px "Manrope Variable", Arial'
    c.fillText(['КИНОТЕАТР','КОМСОМОЛЬСК-НА-АМУРЕ','В КИНО'][type],W/2,47,185)
    for(let i=0;i<2;i++)for(let j=0;j<4;j++)c.fillRect(2.5+i*238,4+j*14,9,10)
  })
  b.box(f,t,y,.097,w,1.385,.24,rim,M.metal)
  b.face(f,t,y+.037,.222,w-.113,1.295,0xffffff,M.sign,u)
}
function ornaments(b,f,y,depth,near){
  // The repeated diagonals are shallow relief with a coloured inset.
  const w=f.len,s=w/10
  for(const [dy,h] of [[5.057,2.13],[8.733,3.138]]){
    const Y=y+dy
    b.face(f,0,Y,.05,w,h,wash,M.whiteBrick)
    for(let i=0;i<10;i++){
      const left=-w*.5+s*i,right=left+s
      for(const sign of [-1,1]){
        const a=sign>0?left:right,z=sign>0?right:left
        const stripe=(d,k,c)=>{
          b.quad(pos(f,a,Y,d),pos(f,a+k*sign,Y,d),pos(f,z,Y+h,d),pos(f,z-k*sign,Y+h,d),c,M.plaster)
        }
        stripe(depth,.24,0x985e48)
        if(near)stripe(depth+.008,.058,0xb98961)
      }
      if(near&&i<9)b.face(f,right,Y+h*.5-.092,.147,.194,.186,0x907552,M.concrete)
    }
    for(const z of [Y,Y+h]){
      b.box(f,0,z-.043,.106,w,.11,.13,0xa8906e,M.concrete,1)
      if(near)b.box(f,0,z+.049,.153,w,.038,.16,rim,M.rail,1)
    }
  }
  b.box(f,0,y+7.13,.061,w,1.637,.19,0x65665a,M.concrete)
  b.face(f,0,y+7.301,.166,w,1.239,0x404c50,M.glass)
  for(let j=0;j<=30;j++){
    const x=(j/30-.5)*w
    b.box(f,x,y+7.257,.22,j%3===0?.146:.056,1.337,.136,j%3===0?wash:rim,M.metal,1)
    if(near&&j%3===1)b.face(f,x-w/60,y+8.149,.238,w/30,.043,rim)
  }
  for(const z of [7.23,8.52])b.box(f,0,y+z,.12,w,.079,.26,stone,M.metal)
}
export function hall(b,g,city,o,lod){
  const f=front(o,1),y=base(city)+2.23,w=f.len,near=lod===0
  b.box(f,0,y-3.83,-20.49,w,15.84,41.026,wash,M.plaster)
  b.box(f,0,y+11.95,-20.5,w+.37,.337,41.54,0x81796b,M.roof)
  b.box(f,0,y+12.235,-20.5,w+.57,.088,41.64,0x9a9286,M.metal)
  b.box(f,0,y-3.17,-20.5,w+.081,1.726,41.09,0x6a5747,M.plinth)
  ornaments(b,f,y,.096,near)
  // Two long blank side walls and a separate service entrance behind the hall.
  for(const s of [-1,1]){
    const a=local(f,w*s*.5,-20.49,0,-s)
    b.box(a,0,y+11.48,.07,41,.37,.229,0xaca288,M.concrete,1)
    for(let x=-20;x<=20;x+=5)b.box(a,x,y-1.71,.019,.182,13.19,.169,0xcac1ab,M.plaster,1)
    if(lod===2)continue
    for(const x of [-18.67,1.83,18.43]){
      b.pole(a,x,y-1.7,.179,.104,13.21,frame,M.metal,8)
      b.rod(pos(a,x,y-1.7,.179),pos(a,x,y-1.959,.414),.111,frame,M.metal,7)
      for(let j=2;j<12;j+=2.76)b.pole(a,x,y+j,.179,.116,.085,0x60564a,M.rail,8)
    }
    for(let x=-16.93;x<-8;x+=1.266)b.face(a,x,y+8.55,.069,1.12,1.812,0x424a48,M.glass)
  }
  const back=local(f,0,-41.07,-1,0)
  b.box(back,-1.23,y-2.943,.046,3.981,3.513,.202,0x443f3c,M.metal)
  b.box(back,-1.23,y+.552,.547,4.418,.269,1.174,stone,M.concrete)
  if(lod===2)return
  for(let i=-5;i<=5;i++)b.box(f,i*2.347,y+11.87,.046,.069,1.866,.067,frame,M.rail)
  for(let i=0;i<4;i++)b.box(f,0,y+12.124+i*.476,.078,24.26,.05,.058,rim,M.rail)
  const letters=g.lettering.get('cinema/roof',(c,w,h)=>{
    c.fillStyle='#944831';c.strokeStyle='#7e4129';c.lineWidth=1.1
    c.font='800 54px "Manrope Variable", Arial'
    c.strokeText('Ф А К Е Л',w/2,h/2,242);c.fillText('Ф А К Е Л',w/2,h/2,242)
  })
  b.face(f,0,y+12.161,.171,10.03,1.77,0xffffff,M.sign,letters)
  for(let j=-1;j<2;j++){
    b.box(f,j*3.47,y+12.163,-30,2.363,1.06,2.13,0x77766c,M.plating)
    b.box(f,j*3.47,y+13.143,-30,2.497,.183,2.33,0x665d51,M.metal)
  }
}
function ribbons(b,f,y,w,n,doors,near){
  const pitch=w/n,h=3.463
  b.face(f,0,y+.804,.066,w,h,0x354345,M.glass)
  const sections=doors?4:2
  for(let i=0;i<sections;i++){
    const len=w/sections
    b.face(f,len*(i+.5)-w*.5,y+.853,.079,len,2.683,
      roomCode(doors&&i===0?2:0,175+i*3,len),M.display)
  }
  for(const z of [.833,3.239,3.827,4.173])b.box(f,0,y+z,.115,w,.078,.099,rim,M.metal,1)
  for(let i=0;i<=n;i++){
    const t=-w*.5+i*pitch,strong=i%3===0
    b.box(f,t,y+.785,.119,strong?.136:.063,h,.161,strong?0xd4cdb9:rim,M.metal,1)
    if(strong&&near)b.box(f,t,y+.739,.148,.168,.321,.184,0x8a7a66,M.concrete,5)
    if(!doors||i<n/2-2||i>=n/2+2)continue
    for(const j of [0,1]){
      const x=t+pitch*(.25+.5*j),s=j?1:-1
      b.box(f,x,y+.842,.194,pitch*.494,2.432,.139,0xbfbfb4,M.metal)
      b.face(f,x,y+1.069,.269,pitch*.414,2.061,roomCode(0,164,w/4),M.display,[(i-n/2+2+j*.5)*.25,.04,(i-n/2+2.45+j*.5)*.25,.92])
      b.face(f,x,y+1.754,.274,pitch*.416,.082,0x989383,M.rail)
      b.box(f,x-s*pitch*.144,y+1.607,.34,.034,.477,.094,0xd3cabb,M.metal)
      if(near){
        b.face(f,x,y+1.061,.274,pitch*.42,.056,0xe5ca56,M.plastic)
        b.face(f,x,y+2.142,.274,.14,.14,0xe1b441,M.plastic)
      }
    }
  }
}

export function foyer(b,g,city,o,lod){
  const f=front(o,2),y=base(city),w=f.len,near=lod===0
  b.box(f,0,y-1.09,-5.828,w,5.361,11.67,0x7f8178,M.concrete)
  b.box(f,0,y+4.109,-5.24,w+1.576,.377,12.99,0xb5ac95,M.concrete)
  b.box(f,0,y+4.433,-5.234,w+1.73,.085,13.176,0xdedacc,M.metal)
  ribbons(b,f,y,w,18,true,near)
  for(const s of [-1,1])ribbons(b,local(f,s*w*.5,-5.743,0,-s),y,11.508,8,false,near)
  b.box(f,0,y-.783,.359,w+.11,1.633,.883,0x716757,M.plinth)
  b.box(f,0,y+4.187,1.308,w+1.67,.212,.118,0xf2eee3,M.metal)
  for(let k=-1;k<=1;k++){
    const t=k*9.574
    for(const a of [-4.3,4.3])b.box(f,t+a,y+4.31,.93,.062,1.76,.102,frame,M.rail)
    fascia(b,g,local(f,0,.958),y+4.532,t,9.546,[1,0,2][k+1],'#ede9d4',['#314576','#923634','#282724'][k+1])
  }
  const rise=.844
  for(let i=0;i<5;i++){
    const depth=2.741-i*.354,top=y+rise*(i+1)/5,w0=w-1.25-i*.077
    b.box(f,0,y-.29,depth*.5,w0,top-y+.29,depth,0x928879,M.concrete,5)
    b.box(f,0,top-.034,depth-.072,w0+.019,.038,.183,0xb0a792,M.concrete,1)
    if(near)for(let k=-7;k<=7;k++)b.flat(f,k*1.697,top+.004,depth-.181,.013,.342,0x5c5246)
  }
  b.contacts?.stairs(f,0,0,w-1.32,1.324,2.813,y,y+rise)
  if(lod===2)return
  const r=random(7638122)
  for(let j=0;j<4;j++)poster(b,g,local(f,(j<2?-8.77:5.72)+j%2*1.599,.272),y+.834,[2,0,1,2][j])
  for(const s of [-1,1]){
    for(const t of [4.77,14.01]){
      b.box(f,s*t,y+.704,.884,.192,3.44,.191,wash,M.metal,4)
      b.box(f,s*t,y+.63,.879,.264,.441,.251,stone,M.concrete)
    }
    for(const [d,a] of [[.64,.872],[1.298,.854],[2.558,.181]]){
      const x=s*13.187
      b.pole(f,x,y+a,d,.03,.931,frame,M.metal,5)
    }
    for(const h of [.88,.61]){
      const x=s*13.187
      b.rod(pos(f,x,y+.872+h,.581),pos(f,x,y+.872+h,1.298),.027,frame,M.metal,6)
      b.rod(pos(f,x,y+.872+h,1.298),pos(f,x,y+.193+h,2.632),.027,frame,M.metal,6)
    }
  }
  const x=-10.328
  b.box(f,x,y+3.546,.253,3.579,.561,.135,0x242222,M.rail)
  b.face(f,x,y+3.582,.327,3.483,.499,0xffffff,M.sign,
    g.lettering.label('Coffee Like','#262426','#e6ded5','raw'))
  if(near)for(let i=-6;i<=6;i++){
    const q=i*2.15
    b.box(f,q,y+4.032,.706,.68,.113,.243,tint(0xfaf0d2,.876+r()*.114),M.light)
  }
  for(const x of [-14.04,13.97]){
    const [a,z]=along(f,x,1.061)
    b.column(a,city.height(a,z),z,.206,.822,0x39383a,M.rail,9)
    b.column(a,city.height(a,z)+.82,z,.223,.053,0x272729,M.metal,9)
  }
}
