// Low haze around the blocks, a deeper valley layer and the long, clear
// sight line above the floodplain. Use the same air for every draw distance.
export const air=`
float valleyDepth(float d){
  float thin=clamp(.24+fogDensity*421.,.324,1.08);
  float nearAir=(1.-exp(-d*.0054))*.131*thin;
  float valleyAir=(1.-exp(-d*.00092))*(.301+.14*thin);
  return (.000107*d+nearAir+valleyAir)*(1.+rain*1.76+night*.42);
}
vec3 valleyMix(vec3 c,vec3 ray,float d){
  float v=max(dot(ray,sunDir),0.);
  float reach=max(0.,-ray.y);
  vec3 airColor=mix(horizon,horizon*vec3(.765,.822,.91),min(1.,reach*1.65));
  airColor+=sunColor*pow(v,6.)*.115;
  float depth=valleyDepth(d);
  return mix(airColor,c,exp(-depth*vec3(.956,1.052,1.183)));
}
`
