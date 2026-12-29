import {Bank,bankStride} from './bank.js'
import {Land} from './surface.js'
import {clamp,dist2,hash,random,TAU} from './geo.js'
import {depth,longitudinal} from './quay-profile.js'

const stone=[0xa09484,0x95816e,0x937963,0xccbea6,0x606465,0x7d7a71,0x64584e,0x626057,0x534940,0x937c64]
const bark=[0x9b7856,0xc0ad8e,0x806347,0x685740,0x82725f]
const leaf=[0x9ea961,0x82934e,0x9ab55d,0xb4a768,0xb1b370,0x849451]
const sample=(arr,r)=>arr[Math.floor(arr.length*r())]
const riverStone=11,shale=12,wood=13,reed=14,rush=15

export function hardQuay(x,z){
  if(x<531||x>2092||z<1590||z>2792)return false
  const t=longitudinal(x,z),d=depth(x,z)
  return d>9&&d<186&&t> -787&&t<841
}

// One candidate per metre of actual shoreline, owned by a single cell
// even when two adjacent cells refer to the same long river segment.
export function strandAnchors(city,cx,cz,banks){
  if(!banks)return null
  const out=[]
  for(const s of banks)for(let k=0;k<s.length;k+=bankStride){
    const x=s[k],z=s[k+1],u=s[k+2],v=s[k+3],len=s[k+4],radius=s[k+5],type=s[k+6],id=s[k+7]
    if(type===Bank.stream&&radius<.711)continue
    const n=Math.floor(len*.961+hash(id)/4294967296)
    if(!n)continue
    const step=len/n,proj=(cx-x)*u+(cz-z)*v,reach=139+radius
    const start=Math.max(0,Math.floor((proj-reach)/step)),end=Math.min(n,Math.ceil((proj+reach)/step))
    for(let i=start;i<end;i++)for(let side=1;side>=(radius>0?-1:1);side-=2){
      const seed=hash(id^Math.imul(i+1,812135941)^side*97541)
      const t=step*(i+.079+.842*hash(seed)/4294967296)
      const a=x+t*u-v*side*radius,b=z+t*v+u*side*radius
      if(a<cx-96||a>=cx+96||b<cz-96||b>=cz+96||hardQuay(a,b))continue
      const x1=a-1.42*v*side,z1=b+1.42*u*side
      const cover=city.vegetation(x1,z1),change=city.waterCycle(x1,z1)
      const wet=(change>>4)/15,sand=(change&15)/15
      // Warm sand and open mud support less continuous reed cover than
      // the green margins of the lakes. Coarse gravel favours the Silinka.
      const lake=type===Bank.lake||type===Bank.pond
      const thicket=.493+.243*Math.sin(a*.321+b*.171)+.227*Math.cos(a*.087-b*.244)+.134*Math.sin(a*.47-b*.261)
      const green=clamp((cover-.223)*1.679+wet*.19+.14*lake-.25*sand,0,1)
      const cobble=(type===Bank.silinka?.892:lake?.45:.365)+sand*.215
      out.push({x:a,z:b,u:u*side,v:v*side,seed,type,wet,sand,green,cobble,thicket})
    }
  }
  return out.length?out:null
}
export function localCover(cells,x,z){
  const u=Math.round(x/192),v=Math.round(z/192)
  const cell=cells.get(u+':'+v)
  if(!cell?.habitat)return -1
  const a=Math.floor((x-u*192+96)*2),b=Math.floor((z-v*192+96)*2)
  return cell.habitat[a+384*b]
}
function ground(cells,x,z){
  const code=localCover(cells,x,z)
  const k=code&15
  return k>Land.void&&k<Land.yard&&(code&192)!==Land.short
}
function samplePlace(anchor,t,d){
  return [anchor.x+anchor.u*t-anchor.v*d,anchor.z+anchor.v*t+anchor.u*d]
}
function bed(detail,cells,a,d2,range){
  const r=random(a.seed^29971),quality=detail.q
  const s=a.thicket*.53+.47*r()
  const chance=a.cobble*(1.171-.36*a.green)+.115
  const g=clamp(.721-1.074*a.thicket+r()*.914,.0,1.)
  const arc=Math.atan2(a.v,a.u)
  if(s<chance&&g>.14){
    const offset=.143+Math.pow(r(),2)*3.54
    const n=Math.floor((4+g*16)*(.388+.643*r())*(quality?.997:.618))
    for(let j=0;j<n;j++){
      const d=offset+(r()+r()-1)*.92
      const [x,z]=samplePlace(a,(r()+r()-1)*1.346,d)
      if(!ground(cells,x,z))continue
      const size=.011+.046*r()**3
      const wet=clamp(.581+d*.331,.63,1)
      detail.add(0,x,z,size*1.12,size*(.327+.537*r()),size*(.517+.471*r()),arc+r()*2.75,
        sample(stone,r),wet*(.91+.191*r()))
    }
    const group=(a.type===Bank.silinka?1.12:.712)*g
    if(r()<group){
      const n=1+Math.floor((quality?5.4:2.6)*r()**1.26)
      const wide=.042+(a.type===Bank.silinka?.261:.146)*r()**1.731
      for(let j=0;j<n;j++){
        const d=offset*.67+.168+.515*(r()-.5)
        const [x,z]=samplePlace(a,(r()+r()-1)*1.532,d)
        if(!ground(cells,x,z))continue
        const R=wide*(j?.471+.637*r():1.0)
        const flat=r()<.533
        detail.add(flat?shale:riverStone,x,z,R*(1.101+.32*r()),R*(flat?.27+.191*r():.434+.386*r()),R*(.506+.376*r()),arc-.713+1.55*r(),
          sample(stone,r),clamp(.633+.294*d+.181*r(),.65,1.065))
      }
    }
  }
  if(d2>range*range||r()>.131+.024*a.wet)return
  const [x,z]=samplePlace(a,r()-.5,.813+3.72*r()**1.73)
  const L=.448+1.95*r()**2,w=Math.min(L*.116,.024+.123*r()**2)
  const y=arc+(r()-.5)*.694,u=Math.cos(y)*L*.5,v=Math.sin(y)*L*.5
  if(!ground(cells,x,z)||!ground(cells,x-u,z-v)||!ground(cells,x+u,z+v))return
  const city=detail.city,slope=city.height(x+u,z+v)-2*city.height(x,z)+city.height(x-u,z-v)
  if(Math.abs(slope)>.21*w+.032)return
  detail.add(wood,x,z,L,w,w,y,sample(bark,r),.653+.317*r())
}
function reeds(detail,cells,a){
  const r=random(a.seed^251891)
  if(a.green<.147||a.green*(a.thicket*.663+.526*r())<.254)return
  const city=detail.city,wet=a.wet
  const plant=.479+a.green*.59+wet*.23
  const n=Math.floor((detail.q>0?6.315:3.72)*(.53+.53*r())*plant)
  const [ax,az]=samplePlace(a,0,1.44)
  if(!ground(cells,ax,az)||Math.abs(city.height(ax,az)-city.height(a.x,a.z))>.72)return
  const d=.39+.773*r()
  for(let i=0;i<n;i++){
    const [x,z]=samplePlace(a,(r()+r()-1.049)*1.634,d+(r()+r()-1.382)*1.489)
    const v=localCover(cells,x,z)
    if(v<0||(v&15)>Land.beach||(v&192)===Land.short)continue
    const size=.321+plant*(.468+.772*r())
    const root=size*.228
    detail.add(r()<.226?rush:reed,x,z,root,size,root,r()*TAU,sample(leaf,r),.848+.21*r())
    if(!(v&15)&&detail.q&&dist2(x,z,detail.p.x,detail.p.z)<detail.radius.value**2){
      const size=.244+.169*hash(a.seed+i)/4294967296
      detail.add(16,x,z,size,.041,size*.913,0,0xffffff)
    }
  }
}
export function strandScatter(detail,cells,p){
  const range=detail.radius.value+2,extent=range*2.7
  for(const c of cells.values()){
    if(!c.strand||Math.abs(c.x-p.x)>extent+96||Math.abs(c.z-p.z)>extent+96)continue
    for(const a of c.strand){
      const q=dist2(p.x,p.z,a.x,a.z)
      if(q>extent*extent)continue
      reeds(detail,cells,a)
      if(q<range*range&&p.alt<8)bed(detail,cells,a,q,range)
    }
  }
}
