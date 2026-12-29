import * as T from 'three'
import {common,worldVert} from './shaders.js'

// Keep the many overlapping, cut-out fragments out of the building shader.
// Reject empty pixels before touching the light map. The distant crowns have
// their own, still smaller, program and receive one filtered shadow sample.
export const distantFoliage=common+`
void main(){
 vec4 a=texture(tiles,vec3(st,float(kind-15)));
 if(a.a<.326)discard;
 vec3 ray=wp-cameraPosition;
 float d=length(ray);
 ray/=max(d,.001);
 float sh=1.;
 if(shadowStep>0.){
   vec3 q=(lightVP*vec4(wp,1.)).xyz;
   float f=max(abs(q.x),abs(q.y));
   if(f<1.&&abs(q.z)<1.)sh=mix(texture(shade,.5*q+vec3(.5,.5,.5-1.11*shadowStep)),1.,smoothstep(.76,1.,f));
 }
 float scatter=max(0.,dot(ray,sunDir));
 float shadeSide=.156*dot(sunDir.xz,normalize(norm.xz))*(st.x-.5);
 float fill=.819+.169*st.y+shadeSide;
 float key=(.533+.29*scatter*scatter+.199*st.y)*(.24+.76*sh);
 vec3 c=albedo*(a.rgb/a.a)*(ambient*fill+sunColor*key);
 gl_FragColor=vec4(finishColor(c,ray,d),1.);
}`

const near=common+`
varying vec3 localPos;
void main(){
 bool bark=kind==5||kind==65||kind==66;
 bool blade=kind>=67&&kind<=69;
 bool spray=blade||kind>=12&&kind<=14;
 vec4 a;
 if(!bark){
   int id=blade?kind-(microDetail<.5?55:4):spray?kind:kind-15;
   a=texture(tiles,vec3(st,float(id)));
   if(a.a<(spray?.384:.333))discard;
 }
 vec3 ray=wp-cameraPosition;
 float d=length(ray);
 ray/=max(d,.001);
 vec3 n=normalize(norm);
 vec3 c;
 if(bark){
   int id=kind==5||microDetail<.5?5:kind==65?59:60;
   vec2 p=st;
   vec3 wood=tx(id,p);
   float lum=dot(wood,vec3(.26,.64,.1));
   float ao=1.-.387*(1.-smoothstep(.0,.823,localPos.y));
   vec3 surface=albedo*wood*(id==5?1.58:2.05);
   // Silver birch has a noticeably darker, plated collar. Damp earth
   // and moss are strongest in the shadow of the flared lower trunk.
   if(localPos.y<1.73&&d<19.&&microDetail>.5){
     vec3 scab=tx(kind==66?60:59,p*vec2(1.087,1.693)+vec2(.17,.28));
     float raw=tx(47,(wp.xz+wp.y*.378)*.69).g;
     float height=localPos.y+(raw-.34)*.413+(scab.g-.42)*.496;
     float belt=1.-smoothstep(.109,kind==5?1.18:.475,height);
     vec3 base=scab*vec3(.887,.767,.712);
     float lichen=smoothstep(.379,.551,raw)*smoothstep(.277,.549,scab.r);
     surface=mix(surface,mix(base,base*vec3(.53,.921,.484),lichen),belt*(kind==5?.949:.681));
   }
   if(d<9.&&microDetail>.5){
     vec3 dx=dFdx(wp),dy=dFdy(wp);
     vec3 r1=cross(dy,n),r2=cross(n,dx);
     float det=dot(dx,r1);
     vec3 grad=sign(det)*(dFdx(lum)*r1+dFdy(lum)*r2);
     vec3 b=normalize(abs(det)*n-.023*grad);
     n=normalize(mix(n,b,.717*(1.-smoothstep(3.,9.,d))));
   }
   c=light(surface*ao,n,shadow(wp,n));
 }else{
   float sh=shadow(wp,n);
   float scatter=sat(dot(sunDir,ray));
   float high=smoothstep(.7,12.,localPos.y);
   vec3 base=albedo*a.rgb/a.a;
   float fill=.88+.16*high;
   float gain=.551+.232*abs(dot(n,sunDir))+.186*high;
   float wrap=.145+.855*sh;
   vec3 transmission=vec3(1.04,1.08,.627)*scatter*scatter*(.086+.394*sh);
   c=base*(ambient*fill+sunColor*(gain*wrap+transmission))*(spray?1.11:1.);
 }
 gl_FragColor=vec4(finishColor(c,ray,d),1.);
}`

export function foliage(g,far){
  return new T.ShaderMaterial({uniforms:g.uniforms,vertexShader:worldVert,defines:far?{}:{TREE:1},
    fragmentShader:far?distantFoliage:near,side:T.DoubleSide})
}
