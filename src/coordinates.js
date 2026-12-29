// The map is in the Russian Far East. Both latitude-first and longitude-first
// notations are unambiguous in this region. A decimal part distinguishes
// pasted coordinates from house numbers. No pasted links are fetched.
function pair(value){
  if(!value)return null
  const s=value.trim().replaceAll('°','').replace(/\u2212/g,'-')
  const m=s.match(/^([+-]?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*([+-]?\d{1,3}(?:\.\d+)?)$/)||
    s.match(/^([+-]?\d{1,3},\d+)\s*[;\s]\s*([+-]?\d{1,3},\d+)$/)
  if(!m||!/[.,]/.test(m[1]+m[2]))return null
  const a=Number(m[1].replace(',','.')),b=Number(m[2].replace(',','.'))
  const [lon,lat]=Math.abs(a)>90?[a,b]:[b,a]
  return Math.abs(lon)<=180&&Math.abs(lat)<=90?[lon,lat]:null
}
export function readCoordinates(value){
  const s=value.trim()
  if(!/^https?:\/\//i.test(s))return pair(s.replace(/^geo:/i,'').split('?')[0])
  try{
    const url=new URL(s)
    const p=url.searchParams
    const path=decodeURIComponent(url.pathname)
    const pin=path.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
    const camera=path.match(/@(-?[\d.]+),(-?[\d.]+)/)
    const point=path.match(/\/(-?\d+\.\d+,-?\d+\.\d+)\/?$/)
    for(const text of [
      p.get('panorama[point]'),p.get('whatshere[point]'),p.get('pt')?.split(',').slice(0,2).join(','),
      p.get('viewpoint'),p.get('query'),p.get('q'),
      pin&&pin[1]+','+pin[2],point?.[1],camera&&camera[1]+','+camera[2],
      p.get('ll'),p.get('m')?.split('/')[0]
    ]){
      const xy=pair(text)
      if(xy)return xy
    }
  }catch{}
  return null
}
export const formatCoordinates=(city,{x,z})=>city.toLonLat(x,z).reverse().map(v=>v.toFixed(6)).join(', ')
export function coordinateTarget(city,coords){
  const [x,z]=city.world(...coords),[west,north,east,south]=city.bounds
  if(x<west+2||z<north+2||x>east-2||z>south-2)return null
  return {x,z,type:'pin',address:formatCoordinates(city,{x,z})}
}
