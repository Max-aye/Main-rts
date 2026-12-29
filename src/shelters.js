import {Batch,M,local,pos} from './mesh.js'
import {along} from './geo.js'
import {tactile} from './kerb.js'
import {height} from './underfoot.js'

const metal=0x8e8a81
// A portrait is three stacked strips of one atlas slot. Paint local scenery
// instead of asserting an advertiser, an event or a timetable for the stop.
function artwork(g,i){
  return g.lettering.get('poster/'+i,(c,w,h)=>{
    const colour=['#f5e1b5','#df9e62','#27413e'][i],ink=['#7b261c','#793528','#ecdcbc'][i]
    const path=(p,col)=>{
      c.fillStyle=col;c.beginPath();c.moveTo(...p[0])
      for(let j=1;j<p.length;j++)c.lineTo(...p[j])
      c.closePath();c.fill()
    }
    for(let k=0;k<3;k++){
      c.save();c.translate(k*84,-k*h);c.beginPath();c.rect(0,k*h,84,h);c.clip()
      c.fillStyle=colour;c.fillRect(0,0,84,180)
      c.strokeStyle=ink;c.lineWidth=.85;c.strokeRect(4,4,76,172)
      c.fillStyle=ink
      c.font='800 7px "Manrope Variable", Arial';c.fillText('КОМСОМОЛЬСК',42,17,75)
      c.font='bold 20px Georgia, serif';c.fillText(['НА АМУРЕ','ГОРОД','ТАЙГА'][i],42,36,72)
      c.fillStyle=['#dd6b3f','#fcdd99','#c78956'][i]
      c.beginPath();c.arc(50-i*9,85-i*6,27,0,Math.PI*2);c.fill()
      if(i===1){
        path([[10,116],[10,95],[23,85],[35,92],[35,71],[41,63],[43,45],[46,63],[52,71],[52,91],[61,86],[74,94],[74,116]],ink)
        for(let x=14;x<74;x+=6)for(let y=x>36&&x<50?76:95;y<114;y+=7)c.fillRect(x,y,2,4)
      }else{
        path([[7,81],[27,93],[62,84],[77,92],[77,137],[7,137]],i===2?'#487061':'#457e78')
        path([[7,106],[33,99],[46,104],[77,99],[77,139],[7,139]],i===2?'#152523':'#215664')
        if(i===2){
          for(let x=15;x<75;x+=9){
            const y=61+x*.45
            for(let j=0;j<4;j++)path([[x,y+j*10],[x-8,20+y+j*10],[x+8,20+y+j*10]],'#172e2a')
          }
        }else{
          for(let j=0;j<6;j++)path([[8,110+j*5],[18+j*7,107+j*5],[74,110+j*5]],'#d5d4b1')
        }
      }
      c.fillStyle=ink;c.fillRect(7,146,70,.8)
      c.font='700 7px "Manrope Variable", Arial';c.fillText('ДАЛЬНИЙ ВОСТОК',42,158,66)
      c.restore()
    }
  })
}
export function poster(b,g,f,y,i){
  const [u0,v0,u1,v1]=artwork(g,i)
  b.box(f,0,y+.34,0,1.14,1.9,.091,metal,M.metal)
  const back=local(f,0,0,-1,0),du=(u1-u0)/3
  for(const a of [f,back])for(let k=0;k<3;k++){
    const u=u0+du*k
    b.face(a,0,y+.417+(2-k)*.586,.049,1.016,.587,0xffffff,M.sign,[u+.00012,v0,u+du-.00012,v1])
  }
}
function glass(b,f,t,y,d,w,h,top=false){
  const a=b.panes??=new Batch()
  a.face(f,t,y,d,w,h,top?0xebe0cb:0x91aaa6,M.pane)
}
function vault(b,f,y,near){
  const count=near?9:5,w=2.61
  const p=(x,k)=>pos(f,x,y+2.52+.47*Math.sin(k*Math.PI/count),-1.11*Math.cos(k*Math.PI/count))
  const a=b.panes??=new Batch()
  for(let i=0;i<count;i++){
    a.quad(p(-w,i),p(w,i),p(w,i+1),p(-w,i+1),0xebe0cb,M.pane,[0,i/count,1,(i+1)/count])
    for(let x=-3;x<=3;x+=near?1:3)b.rod(p(x*.854,i),p(x*.854,i+1),.027,0x645d50,M.rail,4)
  }
  for(const d of [-1.1,1.1])b.box(f,0,y+2.47,d,5.25,.075,.05,metal,M.metal)
}
function shelter(b,g,f,y,near){
  const col=f.curved?0x595b53:0x464747,wide=f.curved?2.36:2.27
  if(f.curved)vault(b,f,y,near)
  else{
    b.box(f,0,y+2.443,0,4.89,.267,2.127,0xd4d0c3,M.plating)
    b.box(f,0,y+2.69,0,4.96,.041,2.17,0xe5e2d6,M.metal)
    b.box(f,0,y+2.37,0,4.81,.076,2.01,0x363c3e,M.rail)
  }
  for(let i=-2;i<=2;i++){
    const t=i*wide*.5
    b.box(f,t,y-.12,-.79,.084,2.668,.079,col,M.rail)
    if(i<2)glass(b,f,t+wide*.25,y+.24,-.79,wide*.5,2.168)
  }
  for(const h of [.178,2.35]){
    b.box(f,0,y+h,-.79,wide*2+.06,.096,.092,col,M.rail)
    for(const s of [-1,1])b.box(f,wide*s,y+h,.031,.083,.086,1.691,col,M.rail)
  }
  b.contacts?.rect(f,0,-.8,wide*2,.104)
  for(const s of [-1,1]){
    b.contacts?.rect(f,wide*s,0,.112,1.72)
    b.box(f,wide*s,y-.1,.84,.098,2.61,.101,col,M.rail)
    b.box(f,wide*s,y-.11,.84,.165,.335,.167,metal,M.metal)
    if(f.curved){
      const a=local(f,1.984*s,.014,.61,-s*.7924)
      poster(b,g,a,y,s>0?1:0)
      b.contacts?.rect(a,0,0,1.08,.12)
      for(const d of [-.57,.57])b.box(a,d,y-.012,0,.082,2.494,.084,metal,M.metal)
    }else{
      const a=local(f,s*wide,0,0,s)
      glass(b,a,0,y+.227,.0,1.634,2.14)
      b.face(a,0,y+1.236,.008,1.556,.046,0xa9a294,M.rail)
    }
  }
  if(f.curved)poster(b,g,local(f,0,-.695),y,2)
  if(near){
    for(const t of [-wide,wide])for(const d of [-.79,.84]){
      b.box(f,t,y-.065,d,.24,.14,.23,0x68665c,M.concrete,4)
      b.box(f,t,y+.13,d,.132,.068,.134,0x7d695b,M.rail,4)
    }
  }
}
function flag(b,g,city,f){
  const x=f.arm,z=f.canopy?.74:.38,a=local(f,x,z)
  const y=height(city,a.x,a.z),h=f.canopy?3.13:2.45
  b.contacts?.circle(a.x,a.z,.073)
  b.pole(a,0,y-.12,0,.052,h+.98,metal,M.metal,7)
  const tag=local(a,0,0,.39,.92081)
  for(const s of [-1,1]){
    const facing=local(tag,0,0,s,0)
    b.face(facing,0,y+h,.072,.647,.948,0xffffff,M.sign,g.lettering.icon('bus'))
  }
  b.box(tag,0,y+h,0,.666,.975,.112,metal,M.metal)
  if(f.p.name){
    const len=Math.max(1.11,Math.min(2.38,f.p.name.length*.106))
    const panel=f.canopy?local(f,0,f.curved?1.088:1.101):a
    const base=y+(f.canopy?2.32:2.058)
    b.box(panel,0,base,0,len+.048,.289,.115,metal,M.rail)
    b.face(panel,0,base+.012,.063,len,.265,0xffffff,M.sign,
      g.lettering.label(f.p.name,'#f3efe0','#203342'))
    if(!f.canopy){
      b.box(a,0,y+1.16,.061,.419,.618,.068,0x33557e,M.rail)
      b.face(a,0,y+1.19,.1,.369,.56,0xffffff,M.sign,
        g.lettering.get('bus-memo',(c)=>{
          c.fillStyle='#dedbd4';c.fillRect(0,0,60,60)
          c.fillStyle='#314b67';c.font='bold 6px Arial';c.fillText('ИНФОРМАЦИЯ',30,6)
          for(let i=0;i<11;i++){
            const l=12+i*4
            c.fillStyle=i%4?'#656768':'#827969'
            c.fillRect(4,l,9,1.5);c.fillRect(17,l,i%3?34:27,1);c.fillRect(17,l+2,37-i*2,.6)
          }
        },true))
    }
  }
}
function rail(b,city,f){
  const d=f.edge-.29
  for(let k=0;k<5;k++){
    const t=1.67*k-1.32
    const p=(t,h)=>pos(f,t,height(city,...along(f,t,d))+h,d)
    const l=t-.835,r=t+.835
    const [x,z]=along(f,t,d)
    if(city.streetMargin(x,z)<.06||!city.clearance(x,z,.49))continue
    for(let s of [l,r])b.rod(p(s,-.043),p(s,.803),.051,metal,M.metal,6)
    for(let h of [.114,.749])b.rod(p(l,h),p(r,h),.034,metal,M.metal,4)
    for(let h of [.142,.713])b.rod(p(l,h),p(r,.855-h),.014,metal,M.metal,4)
    b.contacts?.rect(f,t,d,1.66,.08)
  }
}
export function stop(b,g,city,f,bench,bin,near){
  if(!f)return
  const y=height(city,f.x,f.z)
  if(f.canopy)shelter(b,g,f,y,near)
  if(near&&f.tactile)tactile(b,city,f,0,f.edge-.592,3.54)
  if(near&&Math.hypot(f.x-766,f.z-277)<4)rail(b,city,f)
  flag(b,g,city,f)
  if(f.bench)bench(b,local(f,0,-.26),y+.016,f.canopy)
  if(f.bin){
    for(const s of [-1,1]){
      const a=local(f,(f.canopy?2.95:1.58)*s,-.29)
      if(!city.clearance(a.x,a.z,.42)||city.streetMargin(a.x,a.z)<.43)continue
      bin(b,a,height(city,a.x,a.z));break
    }
  }
}
