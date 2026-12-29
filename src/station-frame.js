import {frame,local} from './mesh.js'

// The long elevation of OSM way 71277726 faces the square. For height and
// width use the separate centre block 255380919, offset from its midpoint.
export const stationAxis=frame(-1286.65,-242.5,.9362671431,-.3512888224)
export const hallT=-2.57,hallW=17.77
export const frontStation=local(stationAxis,hallT,11.91)
export const stationWell=local(stationAxis,.060071,57.484771)
export function platformCoordinates(x,z){
  const a=x-stationAxis.x,b=z-stationAxis.z
  const {u,v}=stationAxis
  return [a*u+b*v,b*u-a*v]
}

export function besideStation(x,z){
  return Math.abs(x+1270)<177&&Math.abs(z+195)<175
}
export function stationGarden(x,z){
  if(Math.abs(x+1270)>91||Math.abs(z+195)>91)return false
  const [t,d]=platformCoordinates(x,z)
  return d>11&&d<93&&t> -55&&t<58
}
export const stationPines=[
  [-31.3,21.2,1.02],[-26.9,22.7,1.11],[-21.9,20.7,1.02],[-17.63,23.2,1.178],[-12.621,22.19,.963],
  [-29.314,26.36,.891],[-22.173,26.801,1.082],[-15.04,27.18,.847],
  [10.874,22.298,.976],[15.531,23.047,1.086],[20.201,20.841,1.037],[25.818,22.99,1.018],
  [30.621,21.304,.935],[12.974,26.78,.811],[18.792,26.21,.94],[27.83,26.631,1.073]
]
export function stationPlanting({x,z},plant){
  if(!besideStation(x,z))return
  const add=(t,d,k,r)=>{
    const f=local(stationAxis,t,d)
    plant(f.x,f.z,k,r,true)
  }
  for(const [t,d,r] of stationPines)add(t,d,3,r)
  for(const [t,d,k,r] of [[-36,39,2,.63],[-32,44,0,.605],[47,41,2,.816],[49,47,1,.567],
    [36.42,52,2,.628],[38,61,1,.548],[45,67,0,.646],[28,79,1,.712]])add(t,d,k,r)
}

// Use mapped lawn rings as the negative space of the paths. The view
// from across the square cannot resolve grout or exact brick courses at street scale.
export function stationPaving(c,data,inks,fill){
  if(!besideStation(data.x,data.z))return
  const f=stationAxis
  c.save()
  c.transform(f.u,f.v,-f.v,f.u,f.x,f.z)
  c.fillStyle=inks.plaza
  c.fillRect(-42,10,87,9)
  c.fillStyle='#00ff78'
  c.beginPath()
  const outline=[[-43,16.2],[45.3,16.2],[51.8,31],[55.6,56.9],[53.5,74],[50,81],[26.5,90.23],[10.61,88.62],
    [-16.72,77.4],[-26.395,70.814],[-36.15,59.12],[-42.55,33.44]]
  for(const [x,z] of outline)c.lineTo(x,z)
  c.closePath();c.fill()
  c.fillStyle=inks.plaza
  c.fillRect(-8.66,16.12,16.542,16.428)
  c.fillStyle='#00ff78'
  for(let i=0;i<4;i++)c.fillRect(-8.66+i*4.202,16.08,.372,16.1)
  c.restore()
  for(const o of data.areas)if(o.id===-24753233&&o.type==='grass')fill(c,o,inks.short)
}

export const wellRadius=6.842
export const stationLevel=city=>city.height(stationWell.x,stationWell.z)+.394
