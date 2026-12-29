// The long Amur crossing has two independent OSM centre lines on common
// piers. Distances below are along the rail axis, measured from the west bank.
// Elevations above the river are approximate. The 4‰ grade comes from the
// published longitudinal diagram, the approach ramps meet the local DEM.
export const isAmurBridge=o=>o.elevated===true
const delta=(x,y)=>Math.hypot(x,y)
export class BridgeProfile {
  constructor(ways){
    const deck=ways.filter(o=>(o.flags&1)&&o.p.length===4&&o.box[0]>600&&o.box[2]<2600&&o.box[1]>8000&&o.box[2]-o.box[0]>1200)
    const rail=deck.find(o=>o.k===7),road=deck.find(o=>o.k===5)
    if(!rail||!road)return
    this.rail=rail;this.road=road
    rail.elevated=road.elevated=true
    const [a,b,x,z]=rail.p
    const len=delta(x-a,z-b)
    const sign=x>a?1:-1
    this.f={x:sign===1?a:x,z:sign===1?b:z,u:sign*(x-a)/len,v:sign*(z-b)/len,len}
    const [l,h,r,k]=road.p
    const A=this.project(l,h),B=this.project(r,k)
    this.start=A.t<B.t?A:B
    this.slope=(B.d-A.d)/(B.t-A.t)
  }
  project(X,Z){
    const f=this.f,x=X-f.x,z=Z-f.z
    return {t:f.u*x+f.v*z,d:f.u*z-f.v*x}
  }
  roadAxis(t){return this.start.d+this.slope*(t-this.start.t)}
  datum(t){return 24.3+.004*t+Math.min(0,t)*.0566}
  sample(x,z){
    if(!this.f||x<628||x>2480||z<8050||z>8800)return null
    const {t,d}=this.project(x,z)
    if(t< -306||t>1515)return null
    const road=Math.abs(d-this.roadAxis(t))<5.042
    if(!road&&Math.abs(d)>3.92)return null
    return this.datum(t)+(road?0:.22)
  }
}
