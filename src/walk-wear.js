// One packed, repeating set of scans, sampled at the different physical
// scales of weathering. Use the same coordinates on either side of a cell.
export const pavementAge=`
   float decay=sat((idx-.174)*6.522);
   vec2 spread=uv*.0821+vec2(.0591*patchNoise,.043*drift);
   float surfaceSlot=textureSize(tiles,0).z>40?84.:34.;
   vec4 storm=texture(tiles,vec3(spread,surfaceSlot));
   float oldBinder=sat((storm.a-.514)*2.062);
   float patina=.367*wear+.288*patchNoise+.271*oldBinder+.075*coarse;
`
export const footAsphalt=`
     float weather=smoothstep(.246,.803,patina+.41*(decay-.427));
     float apron=smoothstep(.078,.464,1.-area.g-area.r+fray*.151);
     vec2 localUV=tilted*.321+vec2(.093*drift,.078*patchNoise);
     vec4 coarseTar=texture(tiles,vec3(localUV,surfaceSlot));
     float network=smoothstep(.583,.826,patina+.206*drift+.493*(decay-.531));
     float crack=smoothstep(.151,.816,coarseTar.r)*network;
     float joints=smoothstep(.318,.839,storm.r)*smoothstep(.509,.923,1.-oldBinder*.915+.28*(decay-.541));
     float chips=sat(.193+.499*weather+.387*apron+.467*joints);
     float damage=sat(.713*crack+.223*joints);
     float ox=.117*(storm.b-.477)+.046*(coarseTar.b-.482)+.152*(coarseTar.g-.479);
     float dust=sat(.047+apron*.384+weather*.188+.32*(oldBinder-.45));
     vec3 tone=vec3(.341,.349,.364)+vec3(.111,.087,.058)*dust;
     tone*=.878+.246*weather+.192*(oldBinder-.5);
     vec2 graniteUV=uv*.437;
     walk=tx(18,graniteUV)*vec3(.732,.751,.763);
     walk=mix(tone,walk,.356)+ox;
     walk+=vec3(.099,.083,.073)*(grit-.629)*chips;
     walk*=1.-.661*damage;
     if(fine){
       vec2 tarUV=tilted*.884;
       vec3 tar=tx(70,tarUV)*vec3(1.412,1.437,1.549);
       float seal=close*(.263+.134*weather+.112*apron);
       walk+=seal*(tar-vec3(.327,.333,.352));
       bumps=mix(relief(36,graniteUV,angle),relief(71,tarUV,vec2(.78,.626)),.686);
       bumps.xy*=1.24+weather*.569;
       if(network>.073&&d<14.){
         // Thin rifts are lit on their sun-facing side. The gradient comes
         // from the same fissure mask as the cavity in the albedo.
         vec2 slope=vec2(
           textureOffset(tiles,vec3(localUV,surfaceSlot),ivec2(1,0)).r,
           textureOffset(tiles,vec3(localUV,surfaceSlot),ivec2(0,1)).r)-coarseTar.rr;
         bumps.xy+=mat2(.78,.626,-.626,.78)*slope*
           (.381*network*(1.-smoothstep(8.,14.,d)));
       }
       bumps.z=clamp(bumps.z+.16*dust-.104*weather,.322,.948);
       bumps.w*=1.-damage*.845;
     }
     walk=max(walk,vec3(.045));
`
export const edgeWeather=`
   // Neutral grit in the joints and restrained ochre staining at the verge.
   float sedge=smoothstep(.348,.899,patina+.184*(1.-area.g));
   if(!blacktop){
     float stain=smoothstep(.601,.817,1.-oldBinder+.277*(drift-.514));
     walk*=vec3(1.)-vec3(.169,.192,.228)*stain;
     walk*=1.+.263*(storm.b-.472)-.067*sedge;
     if(fine){
       float joint=smoothstep(.37,.697,1.-bumps.w);
       vec4 thin=texture(tiles,vec3(tilted*.429,surfaceSlot));
       float scar=thin.r*smoothstep(.667,.872,wear+.179*sedge-.16*joint);
       walk*=1.-.217*scar*(.18+.82*smoothstep(.241,.712,oldBinder));
       walk*=1.+(.321*close+.286*joint)*(thin.g-.472);
       walk=mix(walk,walk*vec3(.789,.711,.556),joint*sedge);
     }
   }
`

// Bilinear filtering works for *coverage*, but the blue value is a
// categorical material inside a fully paved surface. For example blending
// the two kinds of stone must not insert a third strip of blacktop.
// Recover the two local endpoints only at transitions, not in every pixel.
export const footMix=`
float wallToWall(vec2 p,float fallback){
  vec3 c=textureLod(layoutTex,p,0.).rgb;
  return c.g>.968&&c.r<.042?c.b/c.g:fallback;
}
float pavingCode(float raw,vec3 avg,float d){
  if(d>46.||avg.g<.257||abs(raw*avg.g-avg.b)<.008)return raw;
  float reach=1.714/float(textureSize(layoutTex,0).x);
  vec2 step0=vec2(reach,reach);
  float a=wallToWall(st+step0,raw),b=wallToWall(st-step0,raw);
  float c=wallToWall(st+step0*vec2(1.,-1.),raw);
  float e=wallToWall(st+step0*vec2(-1.,1.),raw);
  float lo=min(min(a,b),min(c,e)),hi=max(max(a,b),max(c,e));
  if(hi-lo<.074)return raw;
  return abs(raw-lo)<abs(raw-hi)?lo:hi;
}
`
