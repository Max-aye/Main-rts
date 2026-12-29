// Repeated cutouts in metres. Use the same coverage in the camera, sun,
// shop glass, planar water and low-cost motion passes. Only the supporting
// rails and posts remain when the fine mesh is too small to resolve.
export const openwork=`
float latticeCoverage(int m,vec2 p){
 if(m==20){
   vec2 s=abs(fract(p*vec2(2.,1.))-.5);
   return max((s.x-.42)*12.5,(s.y-.46)*25.);
 }
 if(m==113||m==116){
   float t=p.x*(m==113?6.213:4.765);
   float x=abs(fract(t+.5)-.5);
   float v=clamp(.103+.059*fwidth(t),.101,.179);
   float w=clamp(fwidth(t),.0001,1.);
   if(m==116){
     float k=abs(fract((p.y+.091)*1.012)-.5);
     float u=abs(fract(t*.5+.5)-.5);
     x=min(x,abs(length(vec2((u-.25)*2.,(k-.167)*4.237))-.368)+.016);
   }
   return (1.-smoothstep(v-w*.47,v+w*.47,x))*(1.-smoothstep(.76,2.52,fwidth(t)));
 }
 if(m==114){
   vec2 k=vec2(p.x+p.y,p.x-p.y)*9.716;
   vec2 d=abs(fract(k)-.5);
   float w=max(.001,min(1.,fwidth(k.x)+fwidth(k.y))*.128);
   return (1.-smoothstep(.042-w,.042+w,min(d.x,d.y)))*(1.-smoothstep(.47,1.53,fwidth(k.x)));
 }
 if(m==115){
   float plank=abs(fract(p.x*7.716)-.5);
   return 1.-smoothstep(.434,.453,plank);
 }
 return 1.;
}
`
export const latticeTest=`
 if((kind==20||kind>=113&&kind<=116)&&latticeCoverage(kind,st)<.314)discard;
`
