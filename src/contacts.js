import {Grid,along,TAU,clamp,inside,bounds,closestOnPath} from './geo.js'

export class Obstacles extends Grid {
  size=9
  floorGrid(){
    if(!this.flights){
      this.flights=new Grid()
      this.flights.size=12
    }
    return this.flights
  }
  apron(ring,access,run,low,high){
    const [x,z,r,b]=bounds(ring)
    this.floorGrid().add({ring,access,low,high,run,box:[x-run,z-run,r+run,b+run]})
  }
  stairs(f,t,d,width,land,run,low,high){
    const [x,z]=along(f,t,d)
    const {u,v}=f
    const half=width*.5
    const a=half*Math.abs(u)+Math.abs(v)*run+.52,h=half*Math.abs(v)+Math.abs(u)*run+.52
    this.floorGrid().add({x,z,u,v,half,land,run,low,high,box:[x-a,z-h,x+a,z+h]})
  }
  circle(x,z,r){
    const R=r+.96
    this.add({x,z,r,box:[x-R,z-R,x+R,z+R]})
  }
  rect(f,t,d,width,depth){
    const [x,z]=along(f,t,d),u=f.u,v=f.v
    const a=width*.5,b=depth*.5
    const w=Math.abs(u*a)+Math.abs(v*b)+.95,h=Math.abs(v*a)+Math.abs(u*b)+.95
    this.add({x,z,u,v,a,b,box:[x-w,z-h,x+w,z+h]})
  }
  car(o){
    const f={x:o.x,z:o.z,u:Math.cos(o.yaw),v:-Math.sin(o.yaw)}
    this.rect(f,0,0,o.type===4?2.45:o.type===3?2.05:1.88,o.type===4?10.24:o.type===2?4.04:o.type===3?5.25:4.7)
  }
}
// Candidate is expressed in the obstacle's local coordinates. Clamp against
// the central box, then push out of the round corners to avoid snagging.
export function avoid(x,z,list,radius=.335){
  let moved=false
  for(const q of list){
    const dx=x-q.x,dz=z-q.z
    if(q.r){
      const d2=dx*dx+dz*dz,r=q.r+radius
      if(d2>=r*r)continue
      const d=Math.sqrt(d2)
      if(d>1e-6){x=q.x+r*dx/d;z=q.z+r*dz/d}
      else x=q.x+r
      moved=true
    }else{
      const {u,v,a,b}=q
      let tx=u*dx+v*dz,tz=u*dz-v*dx
      if(Math.abs(tx)>=a+radius||Math.abs(tz)>=b+radius)continue
      const X=clamp(tx,-a,a),Z=clamp(tz,-b,b)
      const ox=tx-X,oz=tz-Z,len=Math.hypot(ox,oz)
      if(len>=radius)continue
      if(len>1e-5){
        tx=X+ox*radius/len;tz=Z+oz*radius/len
      }else if(a-Math.abs(tx)<b-Math.abs(tz)){
        tx=(tx<0?-1:1)*(a+radius)
      }else tz=(tz<0?-1:1)*(b+radius)
      x=q.x+tx*u-tz*v;z=q.z+tx*v+tz*u
      moved=true
    }
  }
  return moved?[x,z]:null
}
export function collide(world,x,z,r=.335){
  let changed=false
  const i=Math.round(x/192),j=Math.round(z/192)
  // Staircases and galleries can reach farther into an adjacent cell
  // than the footprint centre that owns them.
  const east=Math.abs(x-i*192)>32?Math.sign(x-i*192):0
  const south=Math.abs(z-j*192)>32?Math.sign(z-j*192):0
  for(let k=0;k<=(east?1:0);k++)for(let m=0;m<=(south?1:0);m++){
    const c=world.cells.get((i+k*east)+':'+(j+m*south))
    if(!c?.contacts)continue
    const v=avoid(x,z,c.contacts.at(x,z),r)
    if(v){[x,z]=v;changed=true}
  }
  const cars=world.traffic.parked
  if(cars){
    const v=avoid(x,z,cars.at(x,z),r)
    if(v){[x,z]=v;changed=true}
  }
  return changed?[x,z]:null
}
export function settle(world,p){
  if(p.alt>0||!collide(world,p.x,p.z,.52)&&world.city.clearance(p.x,p.z,.53))return
  const aim=[p.x+8*Math.sin(p.yaw),p.z-8*Math.cos(p.yaw)]
  for(let r=.51;r<12;r+=.49)for(let k=0;k<18;k++){
    const a=p.yaw+TAU*k/18,x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a)
    if(!collide(world,x,z,.49)&&world.city.clearance(x,z,.56)&&world.city.streetMargin(x,z)>.14){
      p.x=x;p.z=z
      p.yaw=Math.atan2(aim[0]-x,z-aim[1])
      return
    }
  }
}

// Follow the envelope of the stair noses. A smooth edge transition avoids
// jumping a whole riser when a foot moves from one tread to the next.
export function stepHeight(world,x,z,ground){
  let y=ground
  for(const cell of world.cells.values()){
    const stairs=cell.contacts?.flights
    if(!stairs)continue
    for(const f of stairs.at(x,z)){
      if(f.ring){
        if(inside(x,z,f.ring)){y=Math.max(y,f.high);continue}
        const d=closestOnPath(x,z,f.access).d
        if(d<=f.run)y=Math.max(y,f.low+(f.high-f.low)*(1-d/f.run))
        continue
      }
      const dx=x-f.x,dz=z-f.z
      const t=dx*f.u+dz*f.v,d=dz*f.u-dx*f.v
      const side=f.half-Math.abs(t)
      if(side<-.18||d<-.27||d>f.run+.186)continue
      const ramp=clamp((f.run-d)/(f.run-f.land),0,1)
      const h=f.low+(f.high-f.low)*ramp
      const blend=clamp(Math.min((side+.18)/.491,(f.run+.186-d)/.367,(d+.27)/.43),0,1)
      y=Math.max(y,ground+(h-ground)*blend*blend*(3-2*blend))
    }
  }
  return y
}
