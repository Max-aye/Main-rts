import {along,edge,area,closestOnPath,inArea} from './geo.js'

// A candidate represents a wall, not a mapped entrance. Only shape, use,
// paths and drives are predictors. Mapped entrances are never inputs.
// Rounded conditional logit coefficients. See tools/entrance_fit.py.
const weights=[1.91,.16,2.77,-.87,-.47,-.08,1.01,-1.00]
export function facadeCandidates(city,o){
  const ring=o.rings[0],faces=[],sign=area(ring)>0?-1:1
  for(let i=0;i<ring.length/2;i++){
    const f=edge(ring,i,sign)
    if(f.len<5.4)continue
    const mid=f.len*.5,[x,z]=along(f,mid)
    const roads=city.lines.query(x,z,mid+43).filter(l=>l.k<=6&&!(l.flags&18))
    const local=city.buildings.query(x,z,mid+20).filter(b=>b!==o&&b.base<2&&b.type!=='canopy')
    let drive=0,rough=0,major=0,foot=0,obstruction=0,parallel=0
    const count=Math.max(2,Math.min(7,Math.ceil(f.len/12)))
    for(let k=0;k<count;k++){
      const [u,v]=along(f,(k+.5)*f.len/count,.45)
      let nd=0,nf=0,nr=0,nm=0,np=0
      for(const way of roads){
        const [l,t,r,b]=way.box
        if(u<l-44||u>r+44||v<t-44||v>b+44)continue
        const q=closestOnPath(u,v,way.p)
        const out=(q.z-v)*f.u-(q.x-u)*f.v
        if(out<-.2||out<q.d*.449)continue
        if(way.k>=3){nm=Math.max(nm,1-q.d/51);continue}
        if(q.d>24||!city.clearSegment(u,v,q.x,q.z,local))continue
        if(way.k===0){nf=Math.max(nf,1-q.d/14);continue}
        const w=Math.max(0,1-q.d/24)
        if(way.k===1)nr=Math.max(nr,w)
        else nd=Math.max(nd,w)
        const alignment=Math.abs(f.u*q.dx+f.v*q.dz)/(Math.hypot(q.dx,q.dz)||1)
        np=Math.max(np,w*alignment)
      }
      drive+=nd;rough+=nr;foot+=nf;major+=nm;parallel+=np
      const [A,B]=along(f,(k+.5)*f.len/count,6.1)
      if(!city.clearSegment(u,v,A,B,local)||local.some(b=>inArea(A,B,b))||city.water(A,B))obstruction++
    }
    const retail=+(o.stores||[]).some(s=>s.side===i&&s.name)
    const data=[Math.log(f.len/18),retail,drive/count,rough/count,foot/count,major/count,parallel/count,obstruction/count]
    faces.push({i,f,data,score:data.reduce((a,b,j)=>a+b*weights[j],0)})
  }
  return faces
}

export function residentialBays(f,style,index,shops){
  const len=f.len
  const short=Math.abs(f.u*style.axis.u+f.v*style.axis.v)<.28
  const end=short&&len<16.6&&len>8&&style.axis.len>24&&!style.classic
  const ribbon=style.id==='red'&&style.street===index
  const cols=ribbon?8:Math.max(1,Math.round(len/(style.id==='mosaic'?2.9:style.classic?3.445:3.214)))
  const front=shops?.length||style.street===index||style.id==='stripe'&&Math.abs(f.v)>.91&&f.v>0
  return {cols,end,ribbon,front}
}
const plans=new WeakMap()
const empty=new Map()
export function inferredBays(city,o,style){
  if(o.type!=='block'||o.entries||o.base||o.id===-8510485||o.id===-8510487||o.portals||o.mat==='glass')return empty
  if(plans.has(o))return plans.get(o)
  const result=new Map(),placed=[]
  plans.set(o,result)
  const high=o.floors>=6
  const size=Math.abs(area(o.rings[0]))-o.rings.slice(1).reduce((a,r)=>a+Math.abs(area(r)),0)
  const footprint=high?(o.floors>=12?389:327):o.floors<4?264:232
  const expected=Math.max(1,Math.round(size/footprint))
  const spacing=high?22.68:o.floors<4?18.965:17.27
  const faces=facadeCandidates(city,o).sort((a,b)=>b.score-a.score)
  let cutoff=-Infinity
  for(const a of faces){
    const {f,i,score}=a
    if(placed.length>=expected||score<cutoff)break
    if(f.len<8.18||a.data[1]||a.data[7]>.791)continue
    const spec=style&&residentialBays(f,style,i,null)
    if(spec&&(spec.end||spec.front||spec.ribbon))continue
    const cols=spec?spec.cols:Math.floor(f.len/3.26)
    const nr=Math.min(expected-placed.length,Math.max(1,Math.round(f.len/spacing)))
    const doors=[]
    for(let j=0;j<nr;j++){
      const bay=Math.min(cols-1,Math.floor((j+.5)*cols/nr))
      const t=(bay+.5)*f.len/cols
      const [x,z]=along(f,t)
      // No mirrored row on the opposite face of a shallow block.
      const close=placed.some(q=>{
        const dot=q.f.u*f.u+q.f.v*f.v
        const dx=q.x-x,dz=q.z-z
        if(dot<-.76&&Math.abs(dx*f.u+dz*f.v)<.74*spacing&&Math.hypot(dx,dz)<25)return true
        return dx*dx+dz*dz<Math.min(14,spacing*.52)**2
      })
      if(close)continue
      placed.push({f,x,z})
      doors.push(bay)
    }
    if(!doors.length)continue
    if(!result.size)cutoff=score-3.85
    result.set(i,{f,cols,doors})
  }
  return result
}
