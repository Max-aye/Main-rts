// The ground stores residual environment reflection in the otherwise unused
// alpha of the beauty target. No extra G-buffer or copy of the scene is needed.
export const afterRain=`
 float standing=0.,film=0.,wet=0.;
 if(rain>.0){
   float blacktop=sat(mask.r+mask.g);
   float path=blacktop>.28?0.:smoothstep(.162,.465,mask.b)*(1.-smoothstep(.649,.794,mask.b));
   float nearRoad=1.-smoothstep(27.,97.,d);
   float cover=sat(blacktop+path*.77);
   wet=(.29+.48*cover+.193*wear)*rain;
   if(cover>.04&&nearRoad>.0){
     vec2 q=tilted*vec2(.938,1.127);
     float patchWeight=fleck(q*.147+vec2(.52,-.96));
     float ripple=fleck(q*1.358+float(.857));
     float basin=fleck(q*.551+vec2(patchWeight,ripple)*.396+vec2(.582,.0));
     float pooling=.52*basin+.323*patchWeight+.223*ripple+.164*(grit-.574)+.259*(coarse-.53);
     float threshold=.695-.061*road-.11*damp-.032*path;
     // Water collects on flatter ground, in chipped margins and in joints.
     float level=1.-smoothstep(.046,.124,length(norm.xz));
     float plainArea=level*cover*nearRoad;
     float pores=sat(.94-.56*bumps.w+.423*drift);
     float spread=.017+min(.103,.0014*d);
     float ridge=pooling+.062*(pores-.49)+.106*(mottling-.438);
     standing=smoothstep(threshold-spread,threshold+spread,ridge)*plainArea;
     standing=max(standing,smoothstep(.014,.019,well)*nearRoad*road);
     film=mix(.18*pores,.79,smoothstep(.35,threshold+.11,ridge))*cover*nearRoad;
     wet+=.286*film+.104*standing;
     damp=max(damp,.273*film+.417*standing);
   }
   base*=mix(vec3(1.),vec3(.632,.665,.713),sat(wet));
   slope*=1.-.964*standing;
 }
`
export const wetFinish=`
 float reflection=0.;
 if(rain>.0&&film+standing>.001){
   float shallow=1.-sat(-ray.y);
   float grazing=shallow*shallow;
   float still=standing*(.93+.07*grit);
   vec3 normal=normalize(vec3(slope.x*.212,1.,slope.y*.212));
   vec3 dir=reflect(ray,normal);
   float a=pow(sat(dot(dir,sunDir)),49.);
   vec3 glint=skySample(dir);
   glint=mix(horizon*.90,glint,.341+.614*still);
   glint+=a*sunColor*sh*.266;
   float skyLight=(.34+.66*sh)*mix(.49,1.,ao);
   float shine=film*(.039+.291*grazing)+still*(.19+.338*grazing);
   c=mix(c,glint*skyLight,shine);
   c+=film*sunColor*sh*highlight*.161;
   float edgeFade=1.-smoothstep(27.,64.,d);
   reflection=sat(still*(.41+.412*grazing)+film*.262*grazing)*edgeFade;
 }
 gl_FragColor=vec4(finishColor(c,ray,d),1.-reflection);
`

export const rainReflections=`
uniform vec3 up;
uniform mat4 worldFromView;
vec2 proj(vec3 p){
  return .5-.5*p.xy/(cone*p.z);
}
// Intersect the horizontal reflection ray with the depth already available
// for SSAO. Disoccluded and off-screen parts retain the shaded sky fallback.
vec4 puddle(vec2 uv,float water,float rough){
  vec3 p=viewPosition(uv);
  vec2 bed=(worldFromView*vec4(p,1.)).xz;
  float smallWaves=(sin(bed.x*13.984+bed.y*18.757)+sin(6.11*bed.x-4.194*bed.y))*.38;
  float wobble=smallWaves*(1.-smoothstep(.75,4.,length(fwidth(bed))*18.));
  vec3 n=normalize(up+vec3(.002,.0,.004)*wobble);
  vec3 r=normalize(reflect(p,n));
  vec3 a=p+r*.088;
  float initial=dot(normalize(p),up);
  if(initial>-.015||r.z>=-.05||p.z< -68.)return vec4(0.);
  float reach=clamp(7.5-p.z*3.,13.,73.);
  float last=.088;
  vec2 hit=uv;
  float ok=0.;
  float add=wobble*rough*.49;
  for(int i=1;i<=13;i++){
    float s=(float(i)+add)/13.;
    float t=.19+reach*s*s;
    vec3 b=p+r*t;
    vec2 cur=proj(b);
    if(any(greaterThan(abs(cur-.5),vec2(.498))))break;
    float dz=-b.z-distanceZ(cur);
    if(dz>=0.){
      // A few binary steps resolve narrow silhouettes at the road edge.
      for(int k=0;k<5;k++){
        vec3 mid=.5*(a+b);
        if(-mid.z>distanceZ(proj(mid)))b=mid;else a=mid;
      }
      // Project onto the hit depth rather than quantising to the final step.
      float corr=clamp((-b.z-distanceZ(proj(b)))/-r.z,0.,length(b-a));
      hit=proj(b-r*corr);
      float depth=-b.z;
      float error=depth-distanceZ(hit);
      float fade=1.-smoothstep(.022,.22+.033*depth+.063*(t-last),max(.0,error));
      vec2 edge=min(hit,1.-hit);
      ok=smoothstep(.26,.9,t)*fade*smoothstep(.0,.051,min(edge.x,edge.y))*(1.-smoothstep(.68,1.,s));
      break;
    }
    last=t;
    a=b;
  }
  if(ok<.001)return vec4(0.);
  vec2 blur=pixel*(.673+2.59*rough);
  vec3 ref=texture2D(beauty,hit).rgb*.4;
  ref+=texture2D(beauty,hit+blur*vec2(.12,1.)).rgb*.2;
  ref+=texture2D(beauty,hit+blur*vec2(-.52,-.64)).rgb*.2;
  ref+=texture2D(beauty,hit+blur*vec2(.61,-.17)).rgb*.2;
  return vec4(ref*vec3(.831,.863,.887),water*ok);
}
`
