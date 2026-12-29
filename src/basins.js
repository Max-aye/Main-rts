import {area,inArea} from './geo.js'

// Use the modal height in the interior, away from sloping shoreline cells.
// Reject side channels and rivers with a longitudinal gradient.
export function lakeDatum(city,o){
  if(o.type!=='water'||o.name==='Амур'||Math.abs(area(o.rings[0]))<450000)return
  if(['river','stream','drain','canal','lock'].includes(o.tags?.water))return
  const bins=new Map(),[x0,z0,x1,z1]=o.box
  let total=0,best=0,level=0
  for(let i=1;i<14;i++)for(let j=1;j<14;j++){
    const x=x0+(x1-x0)*i/14,z=z0+(z1-z0)*j/14
    if(!inArea(x,z,o))continue
    const key=Math.round(city.height(x,z)*10)
    const n=(bins.get(key)||0)+1
    bins.set(key,n);total++
    if(n>best){best=n;level=key}
  }
  if(best>10&&best>=total*.74)return level*.1
}
