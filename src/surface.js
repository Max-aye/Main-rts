// The ground tile uses red for carriageway coverage and green for paths.
// On opaque carriageways the unused green channel stores road wear instead.
// Blue carries line markings, paving type or the coverage of unsealed soil.
import {hash,random,TAU} from './geo.js'

export const inks={
  grass:'#000000',short:'#000004',tall:'#000008',marsh:'#00000b',forest:'#000016',water:'#0000ff',parking:'#ff0002',plaza:'#00ffdb',play:'#0000a2',
  sand:'#0000bb',hard:'#000099',pitch:'#000004',gravel:'#000078',park:'#000000',
  road:'#ff0000',sidewalk:'#00ff00',paint:'#ff00ff',pavers:'#00ff8d',
  darkWalk:'#00ff3e',sett:'#00ffae',verge:'#00003c',aggregate:'#00008d',compact:'#00006e'
}
const unsealed=new Set(['ground','earth','clay','dirt','grass','gravel','fine_gravel','sand','compacted','unpaved','pebblestone'])
const blocks=new Set(['paving_stones','sett','unhewn_cobblestone','cobblestone','paving_stones:30','paving_stones:lanes'])
const worn=new Set(['very_bad','bad','horrible','very_horrible','impassable'])
function stroke(c,path,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(path)
}
export function footColor(o){
  const t=o.tags||{}
  if(t.surface==='sett'||t.surface==='cobblestone')return inks.sett
  if(o.flags&4||blocks.has(t.surface))return inks.pavers
  if(t.surface==='asphalt'||(!t.surface&&t.highway==='footway')){
    if(t.smoothness==='excellent')return '#00ff2c'
    if(t.smoothness==='good')return '#00ff33'
    if(t.smoothness==='intermediate')return '#00ff48'
    if(worn.has(t.smoothness))return '#00ff53'
    return inks.darkWalk
  }
  return inks.sidewalk
}
export function loose(o){return o.k===1&&!blocks.has(o.tags?.surface)||unsealed.has(o.tags?.surface)}
export function paths(c,o,path,embankment){
  const t=o.tags||{},surface=t.surface,w=o.w
  const trail=loose(o)
  if(!trail){
    stroke(c,path,footColor(o),w*(embankment?1.83:1))
    return
  }
  const aggregate=surface==='gravel'||surface==='fine_gravel'||surface==='pebblestone'
  const color=surface==='sand'?inks.sand:aggregate?inks.aggregate:surface==='compacted'?inks.compact:inks.gravel
  const dual=w>=2.55&&t.highway!=='footway'&&t.highway!=='pedestrian'&&!aggregate
  stroke(c,path,inks.verge,w+(dual?.827:.62))
  stroke(c,path,color,w*(dual?.947:.86))
  if(dual){
    // Worn wheelpaths on mapped wide unpaved lanes, with a greener spine.
    const inset=Math.min(.91,w*.32)
    const inner=Math.max(.31,Math.min(w-1.42,1.719))
    stroke(c,path,inks.compact,inner+.44)
    stroke(c,path,inks.verge,inset)
    stroke(c,path,t.tracktype==='grade4'||t.tracktype==='grade5'?'#00001e':'#00002d',inset*.57)
  }
}
function scar(c,r,x,z,u,v,width,rough,weathering,relief){
  let size=Math.min(width*.188,r()*.629+.135)
  let length=size*(1.15+r()*2.04)
  c.save()
  c.translate(x,z);c.transform(u,v,-v,u,0,0)
  const angle=(r()-.5)*.49
  c.rotate(angle)
  const hole=r()<(rough?.617:.297)
  if(hole){size*=weathering;length*=weathering}
  if(relief){
    const C=Math.cos(angle),S=Math.sin(angle)
    relief.push({x,z,length,radius:size,u:u*C-v*S,v:v*C+u*S,hole})
  }
  if(hole){
    c.beginPath()
    for(let i=0;i<14;i++){
      const a=i/14*TAU,w=.61+.58*r()
      c.lineTo(Math.cos(a)*w*length,Math.sin(a)*w*size)
    }
    c.closePath()
    c.strokeStyle='#ff9800'
    c.lineWidth=.037+r()*.099
    c.stroke()
    c.fillStyle=r()<.45?'#ffe600':'#ffc500'
    c.fill()
  }else{
    // Irregular edges on older patches, occasional rectangular newer repairs.
    c.fillStyle='#ff4c00'
    c.fillRect(-length-.042,-size-.055,2*length+.081,2*size+.089)
    c.fillStyle=r()<.7?'#ff3200':'#ff1800'
    c.fillRect(-length,-size,2*length,2*size)
    const side=r()<.5?1:-1
    for(let i=0;i<7;i++)c.fillRect((r()*1.74-.94)*length,size*side-.06,.04+r()*.32,.062+.19*r())
  }
  c.restore()
}
export function carriageway(c,o,path,x,z,size,relief){
  const t=o.tags||{},rough=worn.has(t.smoothness)
  if(blocks.has(t.surface)){
    stroke(c,path,inks.sett,o.w)
    return
  }
  const old=rough||t.smoothness==='intermediate'
  stroke(c,path,old?(rough?'#ff6e00':'#ff5600'):inks.road,o.w)
  if(size<512||t.smoothness==='excellent'||o.k===9||o.w<2.11)return
  const p=o.p,spacing=rough?5.3:old?15.7:o.k<=2?37:56
  for(let i=2;i<p.length;i+=2){
    const a=p[i-2],b=p[i-1],dx=p[i]-a,dz=p[i+1]-b,len=Math.hypot(dx,dz)
    if(len<.52||Math.min(a,p[i])>x+130||Math.max(a,p[i])<x-130||
        Math.min(b,p[i+1])>z+130||Math.max(b,p[i+1])<z-130)continue
    const u=dx/len,v=dz/len
    const r=random(hash(o.id*31771+i*8713))
    for(let j=r()*spacing;j<len;j+=spacing*(.54+.92*r())){
      const dist=(r()-.5)*(o.w-1.9)
      const X=a+u*j-v*dist,Z=b+v*j+u*dist
      // Per-stamp seed so clipping at neighbourhood borders is repeatable.
      if(Math.abs(x-X)>102||Math.abs(z-Z)>102)continue
      scar(c,random(hash(o.id*5953+i*37+Math.round(j*55))),X,Z,u,v,o.w,rough,rough?.93:old?.814:o.k<=2?.757:o.k===3?.656:.488,relief)
    }
  }
}

// Half-metre samples around the camera. The two high bits describe a change
// of material nearby. This costs 144 KiB per near tile, no GPU readback.
export const Land=Object.freeze({
  void:0,lawn:1,wood:2,margin:3,dirt:4,gravel:5,beach:6,
  yard:7,walk:8,road:9,pothole:10,root:11,edge:16,softEdge:32,short:64,tall:128,marsh:192
})
const N=384
export function plantingInk(area,fallback){
  const t=area.tags||{}
  if(t.natural==='wetland')return inks.marsh
  if(t.natural==='heath'||t.natural==='grassland'||t.landuse==='meadow')return inks.tall
  if(t.landuse==='grass'||t.leisure==='pitch'||t.leisure==='track'||t.surface==='artificial_turf')return inks.short
  return fallback
}
export function readHabitat(canvas,pad,size){
  const read=document.createElement('canvas')
  read.width=read.height=N
  const c=read.getContext('2d',{alpha:false,willReadFrequently:true})
  c.drawImage(canvas,pad,pad,size,size,0,0,N,N)
  const src=c.getImageData(0,0,N,N).data,out=new Uint8Array(N*N)
  for(let i=0;i<out.length;i++){
    const a=src[i*4],b=src[i*4+1],d=src[i*4+2]
    out[i]=a>153?(b>140&&d<33?Land.pothole:Land.road):b>145?Land.walk:
      a+b>86?Land.margin:d>226?Land.void:d>167?Land.beach:d>147?Land.yard:
      d>132?Land.gravel:d>89?Land.dirt:d>34?Land.margin:d>14?Land.wood:Land.lawn
  }
  for(let j=1;j<N-1;j++){
    for(let i=1;i<N-1;i++){
      const n=j*N+i,t=out[n]
      const x=out[n-1]&15,X=out[n+1],y=out[n-N]&15,Y=out[n+N]
      if(x===t&&X===t&&y===t&&Y===t)continue
      const soft=x<=3||X<=3||y<=3||Y<=3
      out[n]|=Land.edge|(soft?Land.softEdge:0)
    }
  }
  // The upper two bits distinguish mapped cover without a second
  // per-tile ecology texture. Keep them out of the edge detector above.
  let tall=false
  for(let i=0;i<out.length;i++)if((out[i]&15)===Land.lawn){
    const tag=src[i*4+2]
    if(tag>=7)tall=true
    if(tag>=10)out[i]|=Land.marsh
    else if(tag>=7)out[i]|=Land.tall
    else if(tag>=3)out[i]|=Land.short
  }
  out.rushes=tall
  read.width=read.height=1
  return out
}
