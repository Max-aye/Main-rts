import {inArea,hash} from './geo.js'

const open=new Set(['pitch','play','parking','plaza','sand'])
const cover=new Set(['scrub','shrubbery','wetland','heath','grassland'])
const kept=new Set(['forest','park','grass'])
const low=new Set(['meadow','farmland','flowerbed'])

// Query the small subset of polygons which change plant placement. A more
// specific patch (a conifer grove in a park, for instance) stays distinct
// from the larger recreational ground it belongs to.
export function plantingAreas(areas){
  const patches=[]
  for(const a of areas){
    const t=a.tags
    const type=open.has(a.type)||low.has(t?.landuse)?'clear':cover.has(t?.natural)?t.natural:
      t?.leaf_type||(a.type==='park'?'park':a.type==='forest'?'wood':'')
    if(!type||!kept.has(a.type)&&!open.has(a.type))continue
    const priority=type==='clear'?0:cover.has(type)?1:type==='park'||type==='wood'?3:2
    patches.push({a,type,priority})
  }
  patches.sort((a,b)=>a.priority-b.priority)
  return (x,z)=>{
    let type='',park=false
    for(const p of patches){
      if(!inArea(x,z,p.a))continue
      if(p.type==='clear')return {type:'clear',park:false}
      if(p.a.type==='park')park=true
      if(!type||type==='park')type=p.type
    }
    return {type,park}
  }
}

export function specimen(t,fallback){
  if(!t)return fallback
  const label=((t.species||'')+' '+(t.genus||'')).toLowerCase()
  if(/betula|бер[её]з/.test(label))return 1
  if(/populus|топол/.test(label))return 2
  if(/pinus|picea|abies|larix|сосн|ель |лиственниц/.test(label)||t.leaf_type==='needleleaved')return 3
  return t.leaf_type==='broadleaved'&&fallback===3?0:fallback
}

export function speciesAt(type,forest,aspect,sample,base){
  if(type==='needleleaved')return 3
  if(type==='scrub'||type==='shrubbery')return 4
  if(type==='wetland')return sample>.784?1:4
  if(type==='heath'||type==='grassland')return 4
  if(type==='broadleaved')return base===3?0:base
  if(type==='mixed'&&forest)return sample<.092+.274*aspect?3:base===3?0:base
  return base
}

// Coherent clusters of several ages with a few openings, so that the forest
// floor is not filled by a uniform wall of bushes.
export function shelter(x,z){
  const a=hash(Math.floor(x/19)+739* Math.floor(z/21))/4294967296
  const b=hash(Math.floor((x+z*.619)/12)*4421+Math.floor((z-x*.619)/13)*181)/4294967296
  return .54*a+.46*b
}
