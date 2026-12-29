import {Batch,tint} from './mesh.js'
import {TAU,random} from './geo.js'

const offset=([x,y,z],a,r,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]
const lerp=(p,q,t)=>p.map((c,i)=>c+(q[i]-c)*t)

// Join the rings continuously so both the grain and the silhouette follow
// an individual trunk. Corrugations at the foot turn into lateral roots.
function trunk(b,points,widths,phase,col,id,shrub){
  const n=shrub?7:13
  const k=b.count
  for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i],w=widths[i]
    const groove=Math.max(0,1-y*.912)
    const shifted=points[Math.min(i+1,points.length-1)]
    const prev=points[Math.max(0,i-1)],dy=shifted[1]-prev[1]
    const dx=(shifted[0]-prev[0])/dy,dz=(shifted[2]-prev[2])/dy
    const dr=(widths[Math.max(0,i-1)]-widths[Math.min(i+1,points.length-1)])/dy
    for(let j=0;j<=n;j++){
      const a=j/n*TAU+phase+y*.109,c=Math.cos(a),s=Math.sin(a)
      const r=w*(1+.043*Math.sin(3*a)+(.034+.202*groove)*Math.sin(5*a))
      const q=tint(col,1-.21*groove)
      b.vertex([x+c*r,y,z+s*r],[c,dr-c*dx-s*dz,s],q,id,j/n,y*(id===5?.518:.477)+phase)
      if(i&&j){
        const l=k+i*(n+1)+j
        b.i.push(l,l-n-1,l-1,l-1,l-n-1,l-n-2)
      }
    }
  }
}

// A buttress starts in the trunk, bends twice and disappears under the
// litter. The open lower half is always below the local ground plane.
function buttress(b,width,angle,length,bend,col,id){
  const u=Math.cos(angle),v=Math.sin(angle)
  const X=[.51,1.291,2.035,length*.783,length]
  const drop=.023+.027*Math.sin(angle*5.721)
  const Y=[.483,.268,.144-drop,.124-drop,.012]
  const W=[.682,.735,.558,.386,.134]
  const A=[0,.213,.666,-.207,-.954],count=5
  const base=b.count
  for(let i=0;i<5;i++){
    const y=.078+(Y[i]-.078)*(.436+width*2.741)
    const dx=X[i]*width
    for(let j=0;j<count;j++){
      const a=(j-2)*.7854,s=Math.sin(a),c=Math.cos(a)
      const l=width*(W[i]*s+A[i]*bend)
      const x=u*dx-v*l,z=v*dx+u*l
      const top=.023+(y-.023)*c
      const slope=i===0?.97:i===1?.79:i===2?.35:.122
      const n=[-v*s+c*u*slope,c,u*s+c*v*slope]
      const shade=.589+.335*c
      b.vertex([x,top,z],n,tint(col,shade),id,(j*.068+angle),dx*.623+angle)
      if(i&&j){
        const k=base+i*count+j
        b.i.push(k,k-count-1,k-1,k-count-1,k,k-count)
      }
    }
  }
}

// A tuft has a true growth direction. Its local Y axis follows the twig,
// including pendulous birch shoots and the upswept tips of a spruce.
function card(b,pt,width,length,ang,pitch,roll,kind,col){
  const [x,y,z]=pt,u=Math.cos(ang),v=Math.sin(ang)
  const c=Math.cos(pitch),s=Math.sin(pitch),a=Math.cos(roll),q=Math.sin(roll)
  const dx=c*u*length,dy=s*length,dz=c*v*length
  const wx=(-v*a-s*q*u)*width*.5,wy=c*q*width*.5,wz=(u*a-s*q*v)*width*.5
  const n=[-u*s*a+v*q,.41+Math.abs(c*a)*.71,-v*s*a-u*q]
  const at=(k,t)=>[x+dx*t+wx*k,y+dy*t+wy*k,z+dz*t+wz*k]
  b.quad(at(-1,0),at(1,0),at(1,1),at(-1,1),tint(col,.787),kind,null,n,col)
}

function conifer(b,R,pt,tip,elbow,ang,t,twig,r,bark,id,raised){
  const col=tint(raised?0xfff791:0xeeffde,.859+.184*t+R()*.161)
  const length=Math.hypot(tip[0]-pt[0],tip[2]-pt[2])
  const w=Math.min(1.72,.583+length*.63)
  for(const s of [-1,1]){
    const a=ang+s*(.373+.259*R())
    card(b,lerp(pt,elbow,.373),w*1.249,length*1.146,a,-.53+.366*R(),s*.495,42,col)
    const spur=offset(elbow,a+s*.72,.443*length,-.285)
    if(t<.78)b.rod(elbow,spur,r*.45,bark,id,3,.011)
    card(b,elbow,w,Math.max(.7,length*.673),a+s*.715,-.362,.414*s,twig,col)
  }
  card(b,lerp(elbow,tip,.413),w,w*1.173,ang,.276*R(),.96,twig,col)
}

function deciduous(b,R,k,pt,tip,elbow,ang,t,r,bark,id){
  const birch=k===1,pop=k===2,shrub=k===4
  const tuft=birch?41:40,spray=birch?68:67
  const w=(shrub?1.99:pop?2.45:birch?2.499:2.96)*(.888+R()*.28)*(1-t*.252)
  const col=tint(birch?0xe5fad4:pop?0xd4e0db:0xecffe7,.857+.176*t+R()*.193)
  const reach=pop?.571:shrub?.772:1.04
  // Main branches fork at unequal heights. Secondary shoots start on the
  // wood and cross the plane of the parent, without a gap at the junction.
  for(const s of [-1,1]){
    const a=ang+s*(.763+R()*.783)
    const start=lerp(elbow,tip,R()*.617)
    const lift=(pop?.668:.237)+R()*(birch?.586:1.09)
    const fork=offset(start,a,reach*(.586+.57*R()),lift)
    b.rod(start,fork,r*.484,bark,id,3,.009)
    const pitch=(pop?.784:birch?.357:.44)+R()*.618
    card(b,lerp(start,fork,.29),w,w*(pop?1.226:.975),a,pitch,s*(.291+.456*R()),tuft,col)
    const width=w*(.348+R()*.275)
    card(b,fork,width,width*1.14,a+.235*s,birch?-.595-R()*.877:pitch-.688,(R()-.512)*1.921,spray,col)
    if(t<.74&&R()<.8)
      card(b,fork,width*.944,width*.935,a+s*1.213,birch?-1.307:.613,.454*s,birch?12:13,tint(col,.895))
  }
  const bend=birch?.183+R()*.536:pop?1.163:.654+R()*.526
  card(b,lerp(elbow,tip,.575),w*1.117,w*1.16,ang,bend,.433-R()*.815,tuft,col)
  const a=ang+1.94+R()*2.57
  const root=lerp(pt,elbow,.662)
  if(shrub||t>.41||R()<.776)card(b,root,w*.918,w*1.065,a,1.367+R()*.403,.29,tuft,tint(col,.888))
  if(t<.91){
    const l=shrub?1.045:1.573
    card(b,tip,l,l*1.044,ang,birch?-1.266:pop?.986:0,.857,spray,col)
    if(birch)card(b,tip,l*.784,l*.928,ang-.815,-.72-R()*.768,-.64,68,col)
  }
}

// Two independent growth habits for each species, mirrored along different
// axes and sized per instance. Broadleaf forks are staggered, conifers grow
// in whorls. The overall height matches the baked distant silhouette.
export function treeModel(k,variant){
  const b=new Batch(),R=random(5863+k*1583+variant*781)
  const birch=k===1,pine=k===3,shrub=k===4,pop=k===2
  const raised=pine&&variant===1
  const bark=birch?0xe9e3da:pine?(raised?0x776659:0x756050):pop?0x736d63:shrub?0x685d4d:0x807467
  const id=birch?5:pine?66:65
  const start=(raised?3.664:pine?1.02:shrub?.184:pop?1.94:2.351)+R()*(shrub?.315:pine?.519:1.094)
  const h=shrub?3.02:pine?11.894:10.425+R()*.684
  const width=[.238,.146,.204,.189,.074][k]*(variant?.908:1.106)
  const count=pine?10:shrub?6:pop?15:13
  const phase=R()*TAU
  const pts=[[0,-.413,0],[0,.087,0]],rad=[width*1.817,width*1.539]
  if(!shrub) {
    pts.push([R()*.046-.023,.576,R()*.059-.03])
    rad.push(width*1.135)
    for(let i=0;i<6;i++){
      const a=phase+i*1.047+R()*.408
      const length=3.35+R()*2.006
      buttress(b,width,a,length,Math.sin(a*7.622),bark,id)
    }
  }
  const lean=(variant?.97:.49)*(pine?.293:pop?.565:1)
  for(let i=0;i<=count;i++){
    const t=i/count,y=start+t*(h-start)
    const amp=(shrub?.687:.35)*(pine?.336:1)*(t+.124)
    pts.push([amp*Math.sin(t*7+phase)+t*lean,y,amp*Math.cos(t*6.352)+t*lean*.26])
    rad.push(width*(.974-.923*t))
  }
  trunk(b,pts,rad,phase,bark,id,shrub)
  let a=phase
  for(let i=0;i<count;i++){
    const t=i/count,z=pts.length-count-1+i
    const forks=pine?4:shrub?2:R()<.552?2:1
    for(let j=0;j<forks;j++){
      const origin=lerp(pts[z],pts[z+1],(j+R()*.84)/forks)
      a+=pine?1.542+R()*.193:2.374+(R()-.5)*1.132
      const length=(raised?2.676*(1-.746*t):pine?2.871*(1-t*1.079):shrub?1.562:pop?1.316:birch?2.512:3.093)
        *(.582+R()*.572)*(1.-(pine?.028:.495)*t)
      const h1=raised?.249+R()*.815:pine?-.323+R()*.358:pop?1.38+R()*1.793:shrub?.26+R()*.691:1.088+R()*1.435
      const rise=h1*(pine?1-t:1.-t*.684)
      const s=.336+R()*.327
      const elbow=offset(origin,a+(R()-.5)*.567,length*s,rise*(s+R()*.27))
      const end=offset(origin,a,length,rise)
      const r=rad[z]*(.248+R()*.258)*(pine?.523:1)
      const col=birch?tint(bark,.842-.16*t-R()*.141):tint(bark,.932-.106*t)
      b.rod(origin,elbow,r,col,id,i<3?6:4,r*.702)
      b.rod(elbow,end,r*.726,col,id,4,r*.238)
      if(pine)conifer(b,R,origin,end,elbow,a,t,69,r,col,id,raised)
      else deciduous(b,R,k,origin,end,elbow,a,t,r,col,id)
    }
  }
  if(!shrub){
    const n=raised?4:pine?1:1+Math.floor(R()*4)
    for(let i=0;i<n;i++){
      const y=start*(.41+R()*.584)
      const p=lerp(pts[2],pts[3],Math.min(1,Math.max(0,(y-.576)/(start-.576))))
      const end=offset(p,a,width*(1.365+R()*1.51),width*(.32+R()))
      const r=width*(.128+R()*.22)
      b.rod(p,end,r,tint(bark,.71),id,6,r*.677)
      b.rod(end,offset(end,a,.033,.01),r*.69,0x855a36,65,6,.001)
      a+=2.364
    }
  }
  if(pine)for(let i=0;i<4;i++)card(b,pts.at(-3),1.647,2.1,i*1.57,1.185,.31,42,0xd3f0d7)
  return b.geometry()
}
