import {apartmentStyle} from './avenue.js'
import {housingProfile} from './housing.js'
import {inferredBays} from './door-sides.js'
import {footApron,paintFootpath} from './yardside.js'

const plans=new WeakMap()
export function inferredApproaches(city,o){
  const cached=plans.get(o)
  if(cached)return cached
  const list=[]
  plans.set(o,list)
  const style=!apartmentStyle(o.id)&&housingProfile(o)
  const bays=inferredBays(city,o,style)
  for(const {f,cols,doors} of bays.values())for(const j of doors){
    const path=footApron(city,f,(j+.5)*f.len/cols)
    if(path)list.push(path)
  }
  return list
}
export function paintApproaches(c,city,o,ink){
  for(const q of inferredApproaches(city,o))paintFootpath(c,q,ink)
}
