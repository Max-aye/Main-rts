// The roughness is sub-pixel far from the eye. Keep the wide reflection
// lobe and a low-frequency colour variation instead of sampling capillaries.
export const distantWater=`
vec3 distantWater(vec3 ray,float d){
  float view=clamp(-ray.y,.0,1.);
  vec3 r=vec3(ray.x,view,ray.z);
  float glare=max(.0,dot(r,sunDir));
  float root=1.-view;
  float f=root*root*root;
  float textureBand=texture(tiles,vec3(wp.xz*.0113,3.)).g;
  vec3 skyCol=mix(horizon,vec3(.474,.587,.663)*(.2+.8*day),.223+.52*view);
  vec3 deep=mix(vec3(.156,.241,.224),vec3(.223,.265,.219),step(4.5,waterClass))*(.21+.79*day);
  vec3 c=mix(deep,skyCol,.124+.514*f);
  float q=1.+(1.-glare)*104.;
  c+=sunColor*(1.837/(q*q)+.172*pow(glare,21.));
  return c+(textureBand-.41)*.148*day*(1.-smoothstep(191.,1228.,d));
}
`
