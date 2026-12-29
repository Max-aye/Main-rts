import {closestOnPath} from './geo.js'
import {fleet} from './fleet.js'

// Both sides of an avenue share one phase. These are simulated timings,
// not controller data. The offset makes the two directions mutually
// exclusive, including an amber interval and a clearing interval.
const half=17.5,green=13.45,amber=15.46
export const signalAxis=(u,v)=>Math.abs(u*.752-v*.659)>.707?0:1
export const signalKind=(axis,lens)=>117+axis*3+lens
export const signalTime=(axis,time)=>(time+axis*half)%(half*2)
export function phase(axis,time){
  const t=signalTime(axis,time)
  return t<green?0:t<amber?1:2
}
export function attachSignals(city,ways){
  for(const p of city.objects){
    if(p.type!=='traffic_signals')continue
    for(const line of city.lines.query(p.x,p.z,5.6)){
      const candidates=ways.get(line.id)
      if(!candidates)continue
      for(const path of candidates){
        const q=closestOnPath(p.x,p.z,path.p)
        if(q.d>1.61||q.edge<0)continue
        const part=q.edge
        const t=path.starts[part]+q.t*(path.starts[part+1]-path.starts[part])
        if(t<.25)continue
        const axis=signalAxis(path.u[part],path.v[part])
        const list=path.signals||=[]
        if(!list.some(o=>Math.abs(o.t-t)<2))list.push({t,axis})
      }
    }
  }
  for(const pair of ways.values())for(const w of pair)w.signals?.sort((a,b)=>a.t-b.t)
}
export function signalSpeed(c,clock){
  const lamps=c.lamps
  if(!lamps)return Infinity
  while(c.atLamp<lamps.length){
    const l=lamps[c.atLamp]
    const space=l.d-c.distance-fleet[c.type].l*.5-8.347
    if(space>39)return Infinity
    if(space<-.75){c.atLamp++;continue}
    const light=phase(l.axis,clock)
    if(!light)return Infinity
    // A car already too close to brake comfortably clears on amber.
    if(light===1&&c.speed>1.82&&space<c.speed*c.speed/7.6+.818){c.atLamp++;continue}
    return Math.sqrt(Math.max(0,5.8*space))
  }
  return Infinity
}
export const signalGLSL=`
uniform float trafficClock;
vec3 junctionLight(int code,vec3 col){
  int axis=code>=120&&code<=122?1:0;
  bool pedestrian=code>=123;
  int lamp=pedestrian?code-123:code-117-axis*3;
  float t=mod(trafficClock+float(axis)*${half},${half*2}.);
  bool go=t<${green};
  bool yellow=!go&&t<${amber};
  bool cross=t>${half+.43}&&t<${half+green-.31};
  bool lit=pedestrian?((lamp==0)==cross):(lamp==0?go:lamp==1?yellow:!go&&!yellow);
  vec3 colour=lamp==0?vec3(.118,.994,.542):lamp==1&&!pedestrian?vec3(1.,.616,.048):vec3(1.,.097,.044);
  if(!lit)return mix(vec3(.048,.053,.054),col,.262);
  return colour*(1.17+.27*night)+.064;
}
`
