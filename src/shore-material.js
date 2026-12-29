// Vertex fields change over tens of metres. The distance from the local
// polygon, weather, grains, wavelets and wetting front work in metres.
export const shallows=`
varying vec2 bankClimate;
vec3 foreshore(vec3 water,vec3 ray,float d,float depth){
 if(depth>=7.48||d>173.)return water;
 vec2 p=wp.xz;
 float nearScale=1.-smoothstep(74.,173.,d);
 vec2 bed=mat2(.912,-.411,.411,.912)*p;
 float wind=time*.811+dot(p,vec2(.127,.586));
 vec3 wav=waterWaves(p,time*.695,1.);
 vec2 substrate=bed+wav.xy*.532;
 float grit=tx(9,substrate*.386).g;
 float rough=tx(3,bed*.575).r;
 float light=sat(-ray.y);
 float exposure=.348+.641*bankClimate.x;
 float shoal=1.-smoothstep(.0,3.98,depth+1.153*grit-.395);
 vec3 gravel=microDetail>.1?tx(75,substrate*.528):tx(10,substrate*.659);
 vec3 bottom=tx(19,substrate*.462)*vec3(.932,.964,.937);
 vec3 stone=mix(gravel*.891,bottom,.74*exposure)*( .736+.419*rough);
 float edge=1.-smoothstep(.0,.631,depth);
 vec3 shallow=mix(water,stone*(.22+.78*day),(.12+.459*light)*shoal);
 float phase=depth*4.07+wind+5.661*(wav.z-.5)+3.229*wav.x+.67*sin(dot(bed,vec2(.859,.438))-time);
 float wavelet=sin(phase);
 float foam=tx(18,p*.643+vec2(.018,-.016)*time).b;
 float front=depth-.13+.098*wavelet+.18*(grit-.447)+.194*wav.x;
 float wash=1.-smoothstep(.024,.158,abs(front));
 float lace=smoothstep(.334,.578,foam+rough*.144)*wash;
 shallow=mix(shallow,vec3(.702,.725,.696)*(.21+.79*day),lace*.551);
 shallow+=(.014*wavelet+.041*pow(.5+.5*wavelet,11.)+.53*wav.y)*day*shoal;
 shallow*=1.-edge*.123;
 return mix(water,shallow,nearScale*(1.-smoothstep(5.1,7.48,depth)));
}
`
export const swash=`
 // Silt washed ashore between high and low water. Beach sand dries pale
 // inland. The waterline itself can move only inside a narrow swash zone.
 if(groundSky.a<.999&&road+concrete<.78&&d<164.){
   float wetness=bankClimate.y,openSand=bankClimate.x;
   float bed=sat(.293+.571*openSand+.33*step(.639,mask.b));
   float jagged=tx(3,p*.681).r;
   float wind=time*.811+dot(p,vec2(.127,.586));
   vec3 waves=waterWaves(p,time*.695,0.);
   float wav=.5+.5*sin(wind+4.223*waves.z+.934*sin(dot(tilted,vec2(.824,.431))-.91*time));
   float waver=(.187+.054*rain)*wav+waves.y*.57+.122*(jagged-.51)+.129*(grit-.44);
   float rim=groundSky.a*7.65;
   float range=.98+.72*wetness+1.86*openSand+.722*patchNoise;
   float dist=max(.0,rim-waver-.333*fray-.123*(mottling-.47));
   float fall=(1.-smoothstep(.13+.193*wear,range,dist))*(1.-smoothstep(118.,164.,d));
   fall*=1.-smoothstep(.09,.78,road+concrete);
   float streaks=tx(67,vec2(dot(p,vec2(.267,.137)),dist*.367+.12*drift)).r;
   vec3 grains=microDetail>.1?tx(77,tilted*.418)*vec3(1.307,1.357,1.508):tx(19,tilted*.418);
   vec3 gravel=microDetail>.1?tx(75,p*.55)*vec3(1.141,1.094,1.033):tx(10,p*.55);
   float rocks=smoothstep(.291,.597,.474*streaks+.483*drift+.4*(coarse-.5)+.164*(grit-.5));
   vec3 soil=mix(grains*vec3(1.091,1.109,1.143),gravel,rocks*.955);
   vec3 mud=mix(soil*.881,tx(9,p*.372)*vec3(.691,.642,.577),.286);
   vec3 sand=mix(mud,soil,bed);
   sand*=.813+.242*wear+.222*jagged;
   float stratum=(1.-smoothstep(.041,.185,abs(dist-.663-.397*drift-.134*fray)))*jagged;
   sand*=1.-stratum*.351;
   float contactWet=1.-smoothstep(.076,.48+.58*wetness+.242*drift,dist);
   float erosion=fall*(.767+.225*openSand+.177*contactWet);
   base=mix(base,sand,sat(erosion));
   damp=max(damp,sat(fall*(.249+.691*contactWet+.144*wetness)));
   gloss=mix(gloss,.358+.312*contactWet,fall);
   if(fine){
     vec4 grainsN=relief(78,tilted*.418,vec2(.78,.626));
     vec4 stones=relief(76,p*.55,vec2(1.,.0));
     bumps=mix(bumps,mix(grainsN,stones,rocks),fall);
   }
   contact=sat(1.-smoothstep(.022,.174,rim-waver))*(1.-smoothstep(.09,.72,road+concrete));
 }
`
export const wetSand=`
 if(contact>.008){
   vec3 tide=river(ray,d);
   vec3 foam=foreshore(tide,ray,d,.104);
   c=mix(c,foam*(.7+.3*sh),contact);
 }else if(damp>.4&&groundSky.a<.184&&road+concrete<.5){
   vec3 glint=skySample(reflect(ray,n))*(.649+.351*sh);
   c=mix(c,glint,(.173+fresnel*.387)*damp*(1.-smoothstep(.042,.184,groundSky.a)));
 }
`

// The bathymetry below the hard edge is invisible. Let the horizontal
// Amur plane meet the actual side wall instead of climbing up the quay.
export const quayCut=`
 if(mask.b>.84&&mask.g<.12&&mask.r>.033&&mask.r<.10){
   vec2 local=wp.xz-vec2(1267.,2171.61);
   float t=dot(local,vec2(.78123246,-.62424021));
   float d=dot(local,vec2(.62424021,.78123246));
   if(t> -771.&&t<823.&&d>21.&&d<178.)discard;
 }
`
