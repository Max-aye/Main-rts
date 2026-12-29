import {M} from './mesh.js'
import {hash} from './geo.js'

// Prefer explicit survey material. The choice of finish and repair pattern
// for otherwise unclassified walls stays stable across all LOD changes.
export function elevationMaterial(o,material,observed=false){
  if(!observed){
    const recorded=o.mat
    if(recorded==='metal')return M.metalSkin
    if(recorded==='glass')return M.curtainWall
    if(recorded==='ceramic')return M.ceramic
    if(recorded==='plaster')return M.stucco
    if(recorded==='concrete'&&material!==M.slab)return M.precast
    if(recorded==='timber_framing')return M.timber
  }
  if(material===M.brick)return (hash(o.id+128)%5)<2?M.firedBrick:material
  if(material===M.whiteBrick){
    const phase=hash(o.id+57343)%12
    return phase<7?M.limewash:phase<9?M.oldBrick:M.whiteBrick
  }
  if(material===M.plaster)return M.stucco
  if(material===M.concrete)return M.precast
  return material
}
export const masonry=`
// Worn paint over coarse, exposed cement. Project the erosion mask in metres
// so a patch can span several connected treads or wrap around a corner.
vec3 waterStains(vec3 paint,vec2 co,inout vec3 n,float d){
 vec2 uv=co*.362;
 vec3 chips=tx(3,uv);
 vec3 aggregate=chips*vec3(2.07,2.24,2.43);
 if(microDetail>.1&&d<80.){
   vec3 cracks=tx(67,uv*vec2(.513,.347));
   float exposed=tx(67,co*vec2(.68,.161)).g;
   float specks=tx(70,co*vec2(.987,.721)).r;
   float pit=tx(0,uv*2.841).g;
   float wash=.51*cracks.r+.36*exposed+.67*(.55-pit)+.421*specks;
   float stain=smoothstep(.193,.749,wash);
   float erosion=smoothstep(.479,.557,wash+cracks.b*.137);
   float strength=1.-smoothstep(41.,80.,d);
   float damp=1.-.269*rain-.16*stain;
   paint=mix(paint,vec3(.554,.536,.494),erosion*.896*strength);
   paint*=1.-stain*strength*vec3(.113,.145,.186);
   float top=abs(n.y);
   paint*=.832+.364*pit-.274*strength*cracks.g;
   paint*=mix(1.,damp,strength*(.593+.398*top));
   texturedRelief(paint,n,41,uv,d,1.42+erosion*.854);
 }
 return paint*mix(vec3(1.),aggregate,.664);
}

// Condensation and runoff start at the outer edges of a recessed window.
// st is measured in bays and floors. Material detail itself is in metres.
vec3 plasterAge(vec3 base,vec2 co,inout vec3 n,float d,float strength){
 if(d>=76.||microDetail<.1)return base;
 vec2 q=fract(st);
 vec2 cell=floor(st);
 vec2 octave=co*vec2(.127,.096);
 vec3 dirt=tx(67,octave+vec2(.348,.413));
 float wash=tx(67,co*vec2(.593,.069)).r;
 float rim=abs(abs(q.x-.5)-.271);
 float tail=fract(.222-st.y);
 float pair=(1.-smoothstep(.013,.079,rim))*(1.-smoothstep(.023,.421,tail));
 float weak=seed(cell+floor(wp.xz*.014));
 float patchy=tx(0,co*vec2(.247,.283)).g;
 float rough=tx(3,co*vec2(.411,.372)).r;
 float age=clamp(.19+.531*dirt.r+.31*wash+.58*pair+.541*(.53-patchy)+.229*weak,.0,1.21);
 float fade=1.-smoothstep(41.,76.,d);
 vec3 shade=mix(vec3(.798,.775,.731),vec3(.69,.629,.573),rain);
 vec3 color=base*mix(vec3(1.088),shade,age*.702);
 color*=1.-pair*(.038+.268*wash);
 color*=1.-.161*wash*wash*(.5+rain);
 if(d<44.){
   vec2 wander=vec2(dirt.r-.3,patchy-.5)*.069;
   vec3 cracks=tx(67,co*vec2(.252,.271)+wander+.1);
   float minor=smoothstep(.35,.784,age+.82*(.436-rough));
   float seam=smoothstep(.13,.74,cracks.b)*minor;
   float failing=smoothstep(.25,.761,age*.622+dirt.r*.577+.136*(.49-rough));
   float chip=smoothstep(.543,.87,cracks.g+.312*(age-.415)+.324*(.533-patchy))*failing;
   vec3 inside=tx(58,co*.213)*vec3(.976,.923,.892);
   float close=1.-smoothstep(25.,44.,d);
   color=mix(color,inside,chip*close*.774);
   color*=1.-smoothstep(.165,.52,chip)*(1.-smoothstep(.52,.92,chip))*.365*close;
   color*=1.-.473*seam*close;
   float chalk=pow(max(0.,1.-abs(seam-.24)*4.),2.);
   color+=vec3(.021,.017,.013)*chalk*close;
   // Fine relief survives in diffuse light, too.
   vec2 slip=vec2(dFdx(chip+seam),dFdy(chip+seam));
   color*=1.-.07*length(slip)*close;
 }
 return mix(base,color,fade*strength);
}
vec3 exterior(vec3 base,vec2 co,inout vec3 n,float d){
 vec3 stucco=tx(0,co*.24)*vec3(1.82,1.87,2.18);
 vec3 weather=tx(3,co*.081)*vec3(2.42,2.62,2.88);
 if(kind==100){
   vec3 finish=base*mix(vec3(1.),mix(stucco,weather,.467),.357);
   texturedRelief(finish,n,38,co*.318,d,.59);
   return plasterAge(finish,co,n,d,.217);
 }
 if(kind==1||kind==16||kind==83){
   if(kind==16){
     vec2 grid=abs(fract(st)-.5);
     stucco*=1.-.24*smoothstep(.484,.497,max(grid.x,grid.y));
   }
   vec3 paint=base*mix(stucco,weather,.31);
   texturedRelief(paint,n,38,co*.24,d,1.117);
   if(kind==83||kind==16)paint=plasterAge(paint,co,n,d,.91);
   return paint;
 }
 if(kind==86){
   vec2 uv=co*.281;
   vec2 course=co/vec2(3.24,1.548);
   vec2 edges=min(fract(course),1.-fract(course));
   vec2 dd=max(fwidth(course),vec2(.0001));
   vec2 gap=(1.-smoothstep(.001-dd*.4,.0053+dd*.4,edges))*(1.-smoothstep(.015,.083,dd));
   vec3 concrete=tx(3,uv)*vec3(2.41,2.67,2.86);
   if(microDetail>.1){
     concrete=mix(concrete,tx(62,co*.284)*vec3(1.94,1.87,1.82),.48);
     concrete*=1.-max(gap.x,gap.y)*.376;
   }
   base*=mix(concrete,weather,.118);
   texturedRelief(base,n,41,uv,d,1.42);
   return plasterAge(base,co,n,d,.814);
 }
 if(kind==87){
   vec2 uv=co*3.35;
   float seam=max(stripeEdge(uv.x,.012),stripeEdge(uv.y,.012));
   base*=mix(vec3(1.),stucco,.321)*(.933+.127*seed(floor(uv)));
   return base*(1.-.324*seam);
 }
 if(kind==89)return corrugated(base,co,n,d);
 // Separate formats for limewashed sand-lime blocks, red facing brick
 // and old discoloured brick. Share the photographed joints with relief.
 bool coated=kind==84&&microDetail>.1;
 bool red=kind==2||kind==85;
 vec2 uv=co*(coated?vec2(.319,.34):kind==85?vec2(.516,.547):
            kind==2?vec2(.653,1.025):kind==90?vec2(.388,.404):vec2(.61,.65));
 int layer=coated?68:kind==85?2:kind==2?16:kind==90?17:1;
 vec3 block=tx(layer,uv);
 vec3 balance=coated?vec3(1.509,1.632,2.12):kind==85?vec3(2.63,4.31,7.88):
    kind==2?vec3(1.878,2.276,2.785):kind==90?vec3(1.835,2.,2.34):vec3(1.542,1.856,2.373);
 vec3 brick=mix(block*balance,stucco,coated?.098:red?.172:kind==90?.327:.242);
 brick=clamp(brick,vec3(.214),vec3(1.442));
 base*=mix(brick,weather,coated?.137:.233);
 texturedRelief(base,n,coated?69:kind==85?40:kind==2?43:kind==90?44:39,uv,d,coated?1.526:1.168);
 return plasterAge(base,co,n,d,coated?.739:.439);
}
`
