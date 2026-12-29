import {mix,TAU} from './geo.js'
import {V,style,coat,dark,chrome,trim,rim,end,sq,arr} from './coachwork.js'
import {sat} from './car-body.js'

const lens=style(V.light,0xdedfdc),red=style(V.rear,0xc41c17)
const fog=style(V.projector,0x8995a0),ruby=style(V.reflector,0xbd1b16)
const plate=style(V.number),mesh=style(V.grille,0x1e2224),black=style(V.seal,0x121418)
const steel=style(V.metal,0x878d91)
const projector=style(V.signal,0xf6e9c2)
const dies=[
  // width at grille, length around the wing, height, swept tip, internal rake
  [.492,1.321,.174,.068,.084],
  [.556,1.368,.175,.038,.133],
  [.459,1.316,.206,.066,.152],
  [.572,1.226,.233,.014,.025],
  [.664,1.164,.266,.012,.014],
  [.499,1.297,.166,.041,.067],
  [.461,1.275,.153,.061,.157],
]
const tailDies=[
  [.51,1.29,.182,.056,.06],
  [.58,1.355,.23,.036,.13],
  [.627,1.287,.258,.047,.114],
  [.753,1.152,.386,.017,.02],
  [.81,1.145,.468,.011,.01],
  [.71,1.241,.295,.052,.079],
  [.425,1.253,.203,.058,.084],
]
// Lens points are wrapped around the bumper instead of sitting on an
// independent, flat quad. The housing and gasket use the same profile.
function lamp(b,S,s,sg){
  const c=b.c,head=s<0
  const [start,stop,height,lift,angle]=(head?dies:tailDies)[c.face]
  const lower=c.bus?(head?.343:.119):c.slide?(head?.092:.113):head?.034:.061
  const tall=!head&&(c.slide||c.bus||c.face===5)
  function point(u,v,spread=0,depth=.009){
    const l=2*v-1,f=1-Math.pow(Math.abs(l),4)
    const inset=(1-Math.sqrt(Math.max(f,0)))*(tall?.022:.046)
    const d=mix(start-spread+.016+inset,stop+spread-inset,u)
               +angle*(head?1:-1)*(.5-v)*(.78+.36*Math.cos(u*Math.PI))
    const z=b.edge(s)-s*Math.max(d-1,0)*b.W
    const base=b.belt(z)-lower
    const sweep=lift*(.41-u)+(tall?0:.013*Math.cos(4.6*u))
    const bevel=(c.bus||c.slide?.053:.209)*Math.pow(Math.abs(u*2-1),3)
    const y=base-height*.555-sweep+l*(height*(.5-bevel)+spread*.561)
    return b.wrap(s,sg,d,y,depth)
  }
  const out=[sg*.648,0,s*.866]
  const us=S.steps(18,9,4),vs=S.steps(7,4,2)
  if(!S.far)S.patch(black,out,us,vs,(u,v)=>point(u,v,.016,.009))
  S.patch(head?lens:red,out,us,vs,(u,v)=>point(u,v,0,.017+.009*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)))
  if(S.near){
    if(head){
      // A reflective upper eyelid, DRL and divider between the two bowls.
      // Curved optical element and a polished ring inside the housing.
      const lensAt=(u,v)=>{
        const a=.27+.087*v*Math.cos(TAU*u)
        const h=.545+.213*v*Math.sin(TAU*u)
        return point(a,h,0,.033+.009*(1-v*v))
      }
      S.patch(fog,out,18,4,lensAt)
      S.tube(steel,arr(20,u=>lensAt(u,1)),.0035,5,false)
      S.tube(chrome,arr(18,t=>point(.044+.876*t,.932,-.003,.024)),.0052,5,false)
      S.tube(steel,arr(5,t=>point(.468,.136+.737*t,0,.032)),.0043,5,false)
      S.tube(projector,arr(14,t=>point(.129+.747*t,.12+.136*t,0,.028)),.006,5,false)
    }else{
      S.tube(ruby,arr(17,t=>point(.052+.896*t,.882,0,.026)),.008,5,false)
      if(!tall)S.tube(dark,arr(7,t=>point(.321,.03+.953*t,0,.033)),.005,5,false)
    }
  }
}

function airIntake(b,S,lo,hi,x0,x1,outline,slats,s= -1){
  const c=b.c
  const axes=end(s)
  const shape=(u,t,pad=0,d=.012)=>{
    const l=Math.abs(t-.5)*2
    const inset=.046*sq(sat((l-.58)/.42))
    const width=mix(x0,x1,t)+pad-inset
    const y=mix(lo-pad,hi+pad,t)+.028*u*u*(c.bus?0:1)
    return b.apron(s,u*width,y,d)
  }
  const w=S.steps(14,8,4),h=S.steps(7,4,2)
  const stretch=[0,.036,.121,.34,.56,.866,.951,1]
  if(!S.far)S.patch(outline,axes,w,S.near?stretch:h,(u,v)=>shape(2*u-1,v,.023,.013))
  S.patch(mesh,axes,w,S.near?stretch:h,(u,v)=>shape(2*u-1,v,0,.022))
  if(S.far)return
  for(let i=1;i<=slats;i++){
    const t=i/(slats+1)
    const mat=outline===chrome&&!c.clad?steel:trim
    S.patch(mat,axes,w,1,(u,v)=>shape(1.922*u-.961,t+(v-.5)*.51/(slats+1),0,.033))
    if(S.near)S.tube(outline===chrome?chrome:steel,arr(12,u=>shape(1.924*u-.962,t+.251/(slats+1),0,.034)),.0034,4,false)
  }
}
function badge(b,S,s,t){
  const p=b.apron(s,0,t,.051),size=b.c.bus?.134:b.c.slide?.096:.07
  if(S.far)return
  S.ball(black,p,[size,size*.676,.017],S.near?18:8,5)
  p[2]+=s*.018
  const oval=arr(22,u=>[Math.cos(6.283*u)*size,p[1]+Math.sin(6.283*u)*size*.667,p[2]])
  S.tube(chrome,oval,.006,5,false)
  if(S.near){
    const points=[[-.69,.041],[-.25,.04],[0,.39],[.245,.04],[.7,.04]]
    S.tube(chrome,points.map(([x,y])=>[x*size,p[1]+y*size,p[2]+s*.005]),.006,5)
    S.tube(chrome,[[-size*.256,p[1]-.016,p[2]+s*.005],[size*.256,p[1]-.016,p[2]+s*.005]],.005,5)
  }
}
function grille(b,S){
  const i=b.c.face
  if(i===0){
    airIntake(b,S,.615,.945,.363,.527,chrome,3)
    airIntake(b,S,.079,.367,.586,.48,dark,3)
  }else if(i===1){
    airIntake(b,S,.571,.939,.439,.601,chrome,2)
    airIntake(b,S,.044,.367,.521,.439,trim,2)
  }else if(i===2){
    airIntake(b,S,.713,.88,.393,.489,dark,1)
    airIntake(b,S,.06,.42,.626,.504,dark,0)
  }else if(i===3){
    airIntake(b,S,.498,.896,.539,.608,chrome,3)
    airIntake(b,S,.063,.272,.641,.593,dark,2)
  }else if(i===4){
    airIntake(b,S,.462,.592,.708,.758,dark,0)
    airIntake(b,S,.046,.277,.643,.663,trim,4)
  }else if(i===5){
    airIntake(b,S,.565,.928,.411,.527,steel,4)
    airIntake(b,S,.077,.374,.513,.475,trim,2)
  }else{
    airIntake(b,S,.732,.898,.436,.49,trim,0)
    airIntake(b,S,.043,.388,.523,.507,dark,3)
  }
  badge(b,S,-1,i===4?.521:i===3?.704:i===6?.811:.782)
}
function number(b,S,s,t){
  const p=b.apron(s,0,t,.062)
  if(S.far){
    S.patch(rim,end(s),1,1,(u,v)=>[(u-.5)*.525,p[1]+(v-.5)*.112,p[2]])
    return
  }
  S.block(dark,[0,p[1],p[2]-s*.03],[.558,.146,.06])
  S.patch(plate,end(s),1,1,(u,v)=>[s*(u-.5)*.537,p[1]+(v-.5)*.117,p[2]+s*.004])
}
function lowerLight(b,S,s,sg){
  const head=s<0,c=b.c
  const y=head?(c.face===2?.265:.281):.153
  const w=head?.131:.146
  const a=head?.844:.947
  const shape=(u,v,size,d)=>{
    const x=a+(2*u-1)*w*size*(1-.18*sq(2*v-1))
    return b.wrap(s,sg,x,b.height(b.edge(s),y)+(2*v-1)*(head?.064:.028)*size,d)
  }
  const out=[sg*.566,0,s]
  S.patch(head?trim:dark,out,S.steps(7,4,1),S.steps(4,2,1),(u,v)=>shape(u,v,1.22,.012))
  if(!head){
    S.patch(ruby,out,S.steps(7,3,1),S.steps(4,2,1),(u,v)=>shape(u,v,.855,.023))
  }else{
    const element=(u,v)=>{
      const x=.469+.312*v*Math.cos(TAU*u),y=.494+.602*v*Math.sin(TAU*u)
      return shape(x,y,1,.022+.006*(1-v*v))
    }
    S.patch(fog,out,S.near?16:9,S.near?3:2,element)
    if(S.near)S.tube(steel,arr(16,u=>element(u,1)),.0043,6,false)
  }
}
export function optics(b,k,S){
  const {c}=b
  grille(b,S)
  for(const s of [-1,1]){
    for(const sg of [-1,1]){
      lamp(b,S,s,sg)
      if(!S.far)lowerLight(b,S,s,sg)
    }
    const black=c.clad||c.bus||c.slide
    const u=arr(S.steps(28,14,5),t=>2*t-1)
    S.patch(black?trim:dark,end(s),u,1,(x,v)=>b.apron(s,x,v*(black?.115:.04),.009))
    if(!S.far&&s>0){
      const h=.382
      S.patch(black?dark:coat,end(s),u,S.near?4:2,(x,v)=>b.apron(s,x,h+.065*(v-.5),.004+.014*Math.sin(Math.PI*v)))
    }
  }
  const t=c.bus?.357:c.slide?.658:.64
  number(b,S,-1,c.bus?.356:c.slide?.384:.487)
  if(!S.far){
    if(!c.bus){
      S.patch(steel,end(1),15,1,(u,v)=>b.apron(1,(2*u-1)*.477,t+.137+v*.039,.013))
      S.patch(dark,end(1),14,3,(u,v)=>b.apron(1,(2*u-1)*mix(.431,.51,v),mix(t-.132,t+.132,v),.01))
    }
    if(!c.bus)badge(b,S,1,t+.251)
    const line=c.quarter||c.slide||c.name==='hybrid'||c.face===2?.96:.086
    S.patch(style(V.stop,0xab1813),end(1),S.near?9:3,1,(u,v)=>k.screen(1,(2*u-1)*.279,line+.042*v,.021))
  }
  number(b,S,1,t)
}
