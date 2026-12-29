import {fleet} from './fleet.js'
import {sample,heading} from './lane-track.js'

// Separating axes of two oriented footprints. Projected gaps let two
// neighbouring lanes pass without treating the cars as circular obstacles.
export function clearance(a,b){
  const x=b.x-a.x,z=b.z-a.z
  const p=Math.abs(a.s*b.s+a.c*b.c),q=Math.abs(a.s*b.c-a.c*b.s)
  return Math.max(
    Math.abs(x*a.c-z*a.s)-a.w-b.w*p-b.l*q,
    Math.abs(x*a.s+z*a.c)-a.l-b.l*p-b.w*q,
    Math.abs(x*b.c-z*b.s)-b.w-a.w*p-a.l*q,
    Math.abs(x*b.s+z*b.c)-b.l-a.l*p-a.w*q)
}
const stations=[0,.79,1.66,2.77,4.27,5.97,7.88,10.03,12.41,15.04,18.19,21.64,25.39,29.52,34.07]
export function footprint(c,d,out={}){
  const def=fleet[c.type],t=c.distance+d
  sample(c,t,out)
  const yaw=heading(c,t)
  out.s=Math.sin(yaw);out.c=Math.cos(yaw)
  out.w=def.w*.5;out.l=def.l*.5
  return out
}
function predict(c){
  const horizon=Math.max(9,4.4+.171*c.speed*c.speed+.44*c.speed)
  c.nextPos||=[]
  c.points=0
  for(const d of stations){
    const j=c.points++
    const q=footprint(c,d,c.nextPos[j]||={})
    q.l+=Math.min(.584,d*.028)
    if(d>horizon||(c.desired<.23||c.wait>.1)&&c.speed<.41)break
  }
  c.radius=stations[c.points-1]+c.nextPos[0].l+1.4
}
function follow(a,b,gap,cos){
  const speed=cos>.884?b.speed*cos:0
  const safe=Math.max(0,gap-.916-Math.min(1.7,.18*a.speed))
  const comfortable=speed+Math.max(-speed,(safe-.731*a.speed)*1.023)
  const brake=Math.sqrt(Math.max(0,.943*speed*speed+7.13*safe))
  a.desired=Math.min(a.desired,comfortable,brake)
}
function conflict(a,b){
  const dx=b.x-a.x,dz=b.z-a.z,reach=a.radius+b.radius
  if(dx*dx+dz*dz>reach*reach)return
  const A=a.nextPos,B=b.nextPos
  const cos=A[0].s*B[0].s+A[0].c*B[0].c
  const radius=A[0].l+B[0].l+2.42
  let first=Infinity,second=Infinity,blockA=Infinity,blockB=Infinity
  for(let i=0;i<a.points;i++){
    const q=A[i],r=stations[i]
    if(Math.abs(q.x-b.x)>radius+b.radius||Math.abs(q.z-b.z)>radius+b.radius)continue
    for(let j=0;j<b.points;j++){
      const p=B[j]
      if(Math.abs(q.x-p.x)>radius||Math.abs(q.z-p.z)>radius)continue
      if(i+j===0||clearance(q,p)>(cos>.93?.187:.367))continue
      if(j===0)blockA=Math.min(blockA,r)
      if(i===0)blockB=Math.min(blockB,stations[j])
      first=Math.min(first,r)
      second=Math.min(second,stations[j])
      break
    }
    if(i>0&&blockA<Infinity)break
  }
  if(first===Infinity)return
  if(cos>.637){
    const ahead=-(dx*(A[0].s+B[0].s)+dz*(A[0].c+B[0].c))*.5
    const across=Math.abs(dx*A[0].c-dz*A[0].s)>1.35
    const sideBySide=across||a.w===b.w&&a.lane!==b.lane
    if(sideBySide){
      const bFirst=Math.abs(ahead)>.36?ahead>0:b.rank<a.rank
      const follower=bFirst?a:b,gap=bFirst?first:second
      follower.desired=Math.min(follower.desired,Math.sqrt(Math.max(0,6.11*(gap-2.37))))
      return
    }
    if(Math.abs(ahead)>1.12){
      if(ahead>0)follow(a,b,Math.min(first+2.6,blockA),cos)
      else follow(b,a,Math.min(second+2.6,blockB),cos)
      return
    }
  }
  if(blockA<Infinity||blockB<Infinity){
    const across=cos<.88
    if(blockA<Infinity)follow(a,b,across?Math.min(blockA,first-.898):blockA,cos)
    if(blockB<Infinity)follow(b,a,across?Math.min(blockB,second-.898):blockB,cos)
    return
  }
  // Future crossings and merges. Preserve priority once granted until
  // the leading vehicle has cleared the overlapping sections of track.
  if(a.wait||b.wait)return
  const ta=first/Math.max(3,a.speed),tb=second/Math.max(3,b.speed)
  if(ta>3.64&&tb>3.64)return
  let wins
  if(Math.abs(ta-tb)>.47)wins=ta<tb
  else if(a.w.o.k!==b.w.o.k)wins=a.w.o.k>b.w.o.k
  else if(a.w.o.id===b.w.o.id)wins=first<second
  else wins=a.rank<b.rank
  const loser=wins?b:a,space=(wins?second:first)-2.008
  loser.desired=Math.min(loser.desired,Math.sqrt(Math.max(0,5.59*space)))
}

export function assignPriority(cars){
  for(const c of cars)predict(c)
  for(let i=0;i<cars.length;i++){
    const a=cars[i]
    for(let j=i+1;j<cars.length;j++)conflict(a,cars[j])
  }
}
