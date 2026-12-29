import {Batch,tint} from './mesh.js'
import {random,TAU} from './geo.js'

const normal=[0,1,0]
const offset=(p,u,v,d,h)=>[p[0]+u*d,p[1]+h,p[2]+v*d]

// Leaves bend out from a sheath. The upper segment becomes narrower,
// turns about its own axis and hangs outside the base of the tussock.
function ribbon(b,p,q,u,v,w,w1,y,h,col,tip,kind=6){
  const n=[v,.576,-u]
  const a=offset(p,u,v,-w,0),d=offset(p,u,v,w,0)
  if(w1>0)b.quad(a,d,offset(q,u,v,w1,0),offset(q,u,v,-w1,0),col,kind,[0,y,1,h],n,tip)
  else b.tri(a,d,q,tip,kind,n,[0,y,1,y,.5,h])
}
function contact(b,x,z){
  b.quad([-x,.024,-z],[x,.024,-z],[x,.024,z],[-x,.024,z],0xffffff,0,null,normal)
}
function clump(b,r,n,reed){
  for(let i=0;i<n;i++){
    const a=TAU*(i+r())/n,u=Math.cos(a),v=Math.sin(a)
    const w=.013+r()*(reed?.018:.0237)
    const t=.051+.298*r()
    const dry=r()<.17
    const l=reed?.131+.472*r():.316+.486*r()
    const h=(.46+.47*r())*(reed?1.07:.826)
    const p=[t*u,-.046,t*v]
    const q=offset(p,u,v,l*.119,h*.563)
    const m=offset(p,u,v,l*.426,h*.91)
    const s=offset(p,u,v,l,h*(.607+.612*r()))
    const hue=tint(dry?0xcfaf6e:reed?0x9dae5c:0x9ba649,.812+.247*r())
    ribbon(b,p,q,-v,u,w,w*.947,0,.512,dry?0x6a542d:0x42461f,tint(hue,.728))
    ribbon(b,q,m,-v,u,w*.947,w*.711,.512,.811,tint(hue,.728),hue)
    ribbon(b,m,s,-v,u,w*.711,0,.811,1,hue,tint(hue,1.122))
  }
}
// A second and lower ring of short bent blades, senescent at the base.
function thatch(b,r){
  for(let i=0;i<18;i++){
    const a=TAU*(i+r())/18,u=Math.cos(a),v=Math.sin(a)
    const t=.097+.485*r(),h=.181+.281*r(),l=.232+r()*.431,w=.022+.027*r()
    const base=[t*u,-.03,t*v]
    const p=offset(base,u,v,l*.351,h*.758)
    const tip=offset(base,u,v,l,h*(.552+.512*r()))
    const col=tint(r()<.334?0xb7a458:0x829e4a,.763+r()*.363)
    ribbon(b,base,p,-v,u,w,w*.784,.014,.478,0x41391c,col)
    ribbon(b,p,tip,-v,u,w*.784,0,.478,.533,col,tint(col,1.023))
  }
}
function hulls(b,r,reed){
  const n=reed?3:6
  for(let i=0;i<n;i++){
    const a=TAU*(i+r())/n,u=Math.cos(a),v=Math.sin(a)
    const l=.16+r()*.435,t=.03+.224*r(),h=.701+.328*r()
    const base=[t*u,-.024,t*v],middle=offset(base,u,v,.256*l,h*.429)
    const neck=offset(base,u,v,l,h*.836),tip=offset(neck,u,v,l*.622,h*.162)
    const light=reed?0xa48959:0xd9bd77
    ribbon(b,base,middle,-v,u,.009,.006,0,.429,0x6f6634,0xa49446)
    ribbon(b,middle,neck,-v,u,.006,.005,.429,.84,0xa49446,0xab9b50)
    for(let j=0;j<(reed?6:3);j++){
      const c=.069*r()+j/(reed?7:4)
      const p=neck.map((n,k)=>n+c*(tip[k]-n))
      const half=(j%2?1:-1)*(.037+r()*.082)
      let end=offset(p,u,v,.041,.039)
      if(reed)end=offset(end,v,-u,half,.014*r()-.016)
      const hue=tint(light,.731+.327*r())
      ribbon(b,p,end,-v,u,.013,.0,.83+.17*c,1,hue,hue,7)
      if(!reed)ribbon(b,p,end,u,v,.013,.0,.83+.17*c,1,hue,hue,7)
    }
  }
}
export function tuft(reed){
  const b=new Batch(),r=random(reed?52819:52712)
  clump(b,r,reed?28:17,reed)
  hulls(b,r,reed)
  thatch(b,r)
  contact(b,.812,.817)
  return b.geometry()
}

// A pinnate forest frond is made from paired, gradually shortening pinnae.
// A curved, continuous rachis holds the leaflets above the litter layer.
export function fern(){
  const b=new Batch(),r=random(22848)
  for(let i=0;i<6;i++){
    const a=(i+r()*.421)*TAU/6,u=Math.cos(a),v=Math.sin(a)
    const h=.606+.56*r(),d=.61+.345*r()
    const width=.118+.069*r()
    const at=t=>[u*t*d,h*((1.-(1.-t)**2)-t*t*t*.471)-.018,v*t*d]
    const shade=tint(0x739336,.719+.329*r())
    for(let n=0;n<6;n++){
      const t=n/6
      const p=at(t),q=at(t+1/6)
      const green=tint(shade,.693+.412*t)
      ribbon(b,p,q,-v,u,.014-.007*t,.013-.007*t,t,t+.166,green,tint(green,1.134))
      if(!n)continue
      for(const s of [-1,1]){
        const spread=width*(.24+.734*Math.sin(t*3.1))*(.871+.224*r())
        const tip=offset(offset(p,u,v,.113*d,.039+.122*(1-t)),-v,u,spread*s,.038)
        const a=offset(p,-v,u,.079*s,.033)
        b.tri(p,tip,q,tint(green,1.16),6,[u*.33-v*s*.37,.727,v*.33+u*s*.37],[.5,t,0,t+.061,.5,t+.166])
        b.tri(p,a,tip,green,6,[-v*s*.57,.615,u*s*.57],[.5,t,1,t+.02,.5,t+.061])
      }
    }
  }
  contact(b,.878,.834)
  return b.geometry()
}

// Sparse light umbels. Use a single shared stem-and-flower mesh for every
// patch and modulate the hue as a group rather than per petal.
export function umbel(){
  const b=new Batch(),r=random(911431)
  for(let i=0;i<4;i++){
    const a=(i+r()*.312)*TAU/4,u=Math.cos(a),v=Math.sin(a)
    const h=.58+r()*.462,d=.16+.243*r()
    const p=[u*.08,-.021,v*.08],m=offset(p,u,v,d*.76,h*.472)
    const end=offset(p,u,v,d,h*.893)
    ribbon(b,p,m,-v,u,.014,.009,0,.48,0x48501e,0x788839)
    ribbon(b,m,end,-v,u,.009,.008,.48,.89,0x788839,0x899455)
    for(const s of [-1,1]){
      const tip=offset(m,v,-u,.264*s,.043)
      b.tri(m,tip,offset(m,u,v,.07,.131),s<0?0x5d7826:0x748c37,6,[v*s,.74,-u*s])
    }
    for(let j=0;j<5;j++){
      const angle=j*TAU/5,x=Math.cos(angle),z=Math.sin(angle)
      const top=offset(end,x,z,.088+.026*r(),h*(.049+.051*r()))
      ribbon(b,end,top,u,v,.005,.003,.89,1,0x727231,0x928741)
      const col=tint(0xf1edc7,.81+r()*.212)
      const w=.025+.024*r(),center=offset(top,x,z,.009,.035)
      const u1=offset(top,x,z,w,.012),u2=offset(top,x,z,-w,.009)
      b.tri(u1,center,offset(top,z,-x,w,0),col,7,[x,.736,z])
      b.tri(u2,offset(top,z,-x,w,0),center,tint(col,.893),7,[-x,.863,-z])
      b.tri(u1,offset(top,z,-x,-w,.006),u2,col,7,normal)
    }
  }
  contact(b,.67,.67)
  return b.geometry()
}
