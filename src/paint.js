// Encode distance perpendicular to a paint stripe in the ratio of two
// channels. Sampling between road texels now gives the line's true centre.
// Their sum carries coverage along the length of a dashed line.
const range=.276
const outer='#ff2aa6'
function field(c,x,z,u,v,twin){
  const reach=range+(twin?.145:0)
  const brush=c.createLinearGradient(x+v*reach,z-u*reach,x-v*reach,z+u*reach)
  brush.addColorStop(0,outer)
  if(twin)brush.addColorStop(.5,'#ff8947')
  brush.addColorStop(1,twin?outer:'#ffa62a')
  c.lineWidth=2*reach
  c.strokeStyle=brush
}
export function paintLanes(ctx,o,x,z,size){
  const p=o.p,lines=o.lanes
  ctx.lineCap='butt'
  for(let k=1;k<lines;k++){
    const d=(k/lines-.5)*o.w
    const centre=!o.oneway&&k===lines/2
    ctx.setLineDash(centre&&o.k>=4?[]:[3.25,5.75])
    const twin=centre&&o.k>=4&&lines>=4
    let total=0
    for(let j=2;j<p.length;j+=2){
      const ax=p[j-2],az=p[j-1],bx=p[j],bz=p[j+1]
      const len=Math.hypot(ax-bx,az-bz)
      if(len<.1)continue
      const u=(bx-ax)/len,v=(bz-az)/len
      const cutA=j===2?Math.min(len*.3,6):0,cutB=j===p.length-2?Math.min(len*.3,6):0
      if(len>cutA+cutB&&Math.min(ax,bx)<x+125&&Math.max(ax,bx)>x-125&&Math.min(az,bz)<z+125&&Math.max(az,bz)>z-125){
        const X=ax-d*v+u*cutA,Z=az+d*u+v*cutA
        if(size>=768)field(ctx,X,Z,u,v,twin)
        else{ctx.strokeStyle='#ff00ff';ctx.lineWidth=twin?.229:.143}
        ctx.beginPath();ctx.moveTo(X,Z)
        ctx.lineTo(bx-d*v-u*cutB,bz+d*u-v*cutB)
        ctx.lineDashOffset=total+cutA
        ctx.stroke()
      }
      total+=len
    }
  }
  ctx.setLineDash([]);ctx.lineCap='round';ctx.lineDashOffset=0
}

export const paintDistance=`
vec3 markings(vec3 mask,float d){
 float amount=mask.g+mask.b;
 float signedLine=.463*(mask.g-mask.b)/max(.0001,amount);
 float aa=clamp(fwidth(signedLine)*.499,.0048,.164);
 // Green also carries a repair code outside the paint strip. A partial
 // texel on the blue end must not create another zero crossing there.
 float farCoverage=smoothstep(.628,.794,amount);
 float axis=1.-smoothstep(.068-aa,.068+aa,abs(signedLine));
 float lane=axis*min(1.,.091/aa)*farCoverage;
 float distant=smoothstep(7.,25.,d);
 // Ordinary coverage is still used for parking, yellow and white zebra paint.
 float valid=step(.013,mask.b)*step(.009,mask.g)*(1.-step(1.047,amount))*step(.943,mask.r);
 float cover=mask.b/max(mask.r,.113);
 float painted=mix(smoothstep(.236,.748,cover),min(1.,cover*1.12),distant);
 float yellow=smoothstep(.71,.91,mask.g)*painted;
 float code=mask.g*step(.892,mask.r)*(1.-yellow);
 float occupied=mix(lane,.336*min(1.,mask.b*2.35),distant);
 return mix(vec3(painted,yellow,code),vec3(occupied,0.,0.),valid);
}
`
