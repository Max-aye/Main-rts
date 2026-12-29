// A small planar roof solver. Clip each slope to the outline, preserving
// inward corners and courtyards. Heights on both sides of a seam are equal.
import earcut from 'earcut'
import {area,edge,along,random,hash} from './geo.js'
import {M,tint,pos} from './mesh.js'

function slope(a,b,k){return {a,b,k,level:([x,z])=>a*x+b*z+k}}
function planes(p,axis,hip){
  const u=axis.u,v=axis.v
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(let i=0;i<p.length;i+=2){
    const t=p[i]*u+p[i+1]*v,h=p[i+1]*u-p[i]*v
    a=Math.min(a,t);b=Math.max(b,t);c=Math.min(c,h);d=Math.max(d,h)
  }
  const span=Math.max(.31,(d-c)/2)
  const cut=Math.max(.3,Math.min(span*(hip===2?.52:1),(b-a)*.49))
  const slopes=[slope(-v/span,u/span,-c/span),slope(v/span,-u/span,d/span)]
  if(hip)slopes.push(slope(u/cut,v/cut,-a/cut),slope(-u/cut,-v/cut,b/cut))
  return {slopes,span,cut,len:b-a,mid:(b+a)/2,depth:(c+d)/2}
}
function portion(polygon,p,q){
  if(!polygon.length)return polygon
  const result=[]
  let a=polygon[polygon.length-1],s=p.level(a)-q.level(a)
  for(const z of polygon){
    const t=p.level(z)-q.level(z)
    if((s<0)!==(t<0)){
      const f=s/(s-t)
      result.push([a[0]+f*(z[0]-a[0]),a[1]+f*(z[1]-a[1])])
    }
    if(t<=0)result.push(z)
    s=t;a=z
  }
  return result
}
function loftWindow(b,f,w,y,d,trim,shade,detail){
  const x=f.len*.5
  const ww=Math.min(w*.15,d*.415,.885)
  const base=y+d*.223,h=Math.min(1.11,d*.426)
  b.face(f,x,base-.077,.044,ww+.215,h+.166,shade,M.wood)
  b.face(f,x,base-.042,.062,ww+.11,h+.095,trim,M.plaster)
  b.face(f,x,base,.086,ww,h,0x35373b,M.homeWindow)
  if(detail){
    b.box(f,x,base-.092,.089,ww+.286,.081,.235,trim,M.metal,1)
    b.face(f,x,base+.69*h,.096,ww,.047,trim)
    b.face(f,x,base,.098,.053,h,trim)
  }
}
// A ceiling or attic may be clipped by several roof planes along an irregular
// street wall. Split the edge wherever the lowest plane can change.
function sideSegments(a,z,slopes){
  const section=[0,1]
  for(let i=0;i<slopes.length;i++)for(let j=i+1;j<slopes.length;j++){
    const u=slopes[i].level(a)-slopes[j].level(a)
    const v=slopes[i].level(z)-slopes[j].level(z)
    if((u<0)===(v<0))continue
    const t=u/(u-v)
    if(t>.0001&&t<.9999)section.push(t)
  }
  return section.sort((a,b)=>a-b)
}
function outline(rings){
  const p=rings[0]
  if(rings.length===1&&p.length<=8){
    const pts=[]
    for(let i=0;i<p.length;i+=2)pts.push([p[i],p[i+1]])
    return [pts]
  }
  const pts=[],holes=[]
  for(let i=0;i<rings.length;i++){
    if(i)holes.push(pts.length/2)
    for(const x of rings[i])pts.push(x)
  }
  const triangles=earcut(pts,holes),result=[]
  for(let i=0;i<triangles.length;i+=3){
    const triangle=[]
    for(let j=0;j<3;j++){
      const n=triangles[i+j]*2
      triangle.push([pts[n],pts[n+1]])
    }
    result.push(triangle)
  }
  return result
}
export function ridgeAxis(p,across=false){
  let longest=0,f
  for(let i=0;i<p.length/2;i++){
    const a=edge(p,i,1)
    if(a.len<=longest)continue
    f=a;longest=a.len
  }
  return across?{u:-f.v,v:f.u,len:f.len}:f
}
export function pitchRoof(b,o,y,dy,style,lod,axis=ridgeAxis(o.rings[0])){
  if(!axis||axis.len<1||dy<.14)return false
  const p=o.rings[0],{slopes,span,cut,len,mid,depth}=planes(p,axis,style.hip)
  if(span<.54||len<1.6)return false
  const tiles=outline(o.rings),detail=lod===0
  if(!tiles.length)return false
  const seed=random(hash(o.id+6786))
  const {roof:color,mat,trim,side,hip}=style,wall=style.gable||style.wall
  const n=slopes.length
  const pointHeight=pt=>y+dy*Math.max(0,Math.min(...slopes.map(s=>s.level(pt))))
  for(let k=0;k<n;k++){
    const slope=slopes[k]
    const normal=[-dy*slope.a,1,-dy*slope.b]
    const d=Math.hypot(...normal)
    for(let i=0;i<3;i++)normal[i]/=d
    const ax=k<2?axis.u:-axis.v,az=k<2?axis.v:axis.u
    const slopeLength=Math.hypot(dy,k<2?span:cut)
    for(const tile of tiles){
      let poly=tile
      for(const q of slopes)if(slope!==q)poly=portion(poly,slope,q)
      if(poly.length<3)continue
      const start=b.count
      for(let j=0;j<poly.length;j++){
        const a=poly[j],h=slope.level(a)
        b.vertex([a[0],y+dy*h,a[1]],normal,color,mat,a[0]*ax+a[1]*az,h*slopeLength)
        if(j>=2)b.i.push(start,start+j-1,start+j)
      }
      if(detail){
        for(let j=0;j<poly.length;j++){
          const a=poly[j],q=poly[(j+1)%poly.length]
          if(Math.hypot(a[0]-q[0],a[1]-q[1])<.17)continue
          for(let l=k+1;l<n;l++){
            if(Math.abs(slope.level(a)-slopes[l].level(a))>.00001||
               Math.abs(slope.level(q)-slopes[l].level(q))>.00001)continue
            b.rod([a[0],pointHeight(a)+.045,a[1]],[q[0],pointHeight(q)+.045,q[1]],.085,tint(color,1.115),M.metal,5)
          }
        }
      }
    }
  }
  for(const ring of o.rings){
    const sign=(area(ring)>0?-1:1)*(ring===p?1:-1)
    for(let i=0;i<ring.length/2;i++){
      const f=edge(ring,i,sign)
      if(f.len<.23)continue
      const start=along(f,0),end=along(f,f.len)
      const splits=sideSegments(start,end,slopes)
      let previous=0
      for(let j=1;j<splits.length;j++){
        const next=splits[j]*f.len
        if(next-previous<.015)continue
        const a=pointHeight(along(f,previous)),c=pointHeight(along(f,next))
        const R=pos(f,next,c),L=pos(f,previous,a)
        if(Math.max(a,c)>y+.003){
          b.quad(pos(f,previous,y-.024),pos(f,next,y-.024),R,L,tint(wall,.864),side,[previous,0,next,dy],[-f.v,0,f.u],wall)
        }
        if(lod<2){
          const fall=Math.abs(a-c)<.081?.145:.029
          const t=pos(f,previous,a-fall,.314),u=pos(f,next,c-fall,.314)
          const l=pos(f,previous,a-fall-.13,.314),r=pos(f,next,c-fall-.13,.314)
          b.quad(L,R,u,t,color,mat,[previous,0,next,.316],[0,1,0])
          b.quad(l,r,u,t,tint(trim,.837),M.wood,[previous,0,next,.14])
          if(detail){
            b.quad(pos(f,previous,a-fall-.136),pos(f,next,c-fall-.136),r,l,tint(wall,.628),M.wood)
            if(fall>.1&&f.len>3)b.rod(l,r,.069,0x888684,M.metal,5)
          }
        }
        previous=next
      }
      if(lod<2&&!hip&&style.attic&&ring===p&&f.len>4.65&&dy>1.47&&
        Math.abs(f.u*axis.u+f.v*axis.v)<.136&&pointHeight(along(f,f.len*.5))>y+dy*.863)
        loftWindow(b,f,f.len,y,dy,trim,tint(wall,.685),detail)
    }
  }
  if(lod<2&&style.stove&&len>3&&span>1.8&&p.length===8){
    const u=mid+(seed()-.5)*len*.517,v=depth+span*(seed()-.5)*.81
    const x=u*axis.u-v*axis.v,z=u*axis.v+v*axis.u
    const f={x,z,u:axis.u,v:axis.v},top=y+dy+.492+seed()*.413
    const base=pointHeight([x,z])-.371,h=top-base
    if(seed()<.636){
      b.box(f,0,base,0,.578,h,.462,seed()<.419?0x9d6450:0xc2b6a3,M.brick,1)
      b.box(f,0,top-.162,0,.687,.157,.551,0x6a5650,M.brick,1)
      b.box(f,0,top,0,.574,.03,.458,0x302a2a)
      if(detail){
        for(const s of [-1,1])b.pole(f,.219*s,top,0,.015,.154,0x493f3f,M.metal,4)
        b.box(f,0,top+.141,0,.686,.054,.594,0x524e4b,M.metal)
      }
    }else{
      b.pole(f,0,base,0,.121,h,0x696968,M.metal,7)
      b.pole(f,0,top-.13,0,.16,.075,0x3c3936,M.metal,8)
      b.pole(f,0,top+.088,0,.205,.157,0x5d5c59,M.metal,8,.013)
    }
  }
  return true
}
