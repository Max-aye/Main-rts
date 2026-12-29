// The same shadow map drives contact hardening and in-scattering between the
// viewer and the surface. Only the half-resolution pass visits the air volume.
export const sunlight=`
uniform highp sampler2DShadow shade;
uniform mat4 sunFromView;
uniform vec3 towardsSun;
float openSky(vec3 q){
  if(max(max(abs(q.x),abs(q.y)),abs(q.z))>.999)return 1.;
  return texture(shade,q*.5+.5);
}
// March towards the light through this frame's linear depth to resolve
// shadowing of details smaller than a shadow map texel (e.g. projecting sills).
float sunContact(vec3 p,vec3 n,float z,float jitter){
  float incidence=dot(n,towardsSun);
  if(incidence<.08||z>47.||rain>.24||night>.5)return .0;
  float bias=.0028+.00073*z;
  float feather=.193+z*.0033;
  float reach=.427+min(.62,z*.022);
  float occlusion=.0;
  vec3 start=p+n*(.011+.0011*z);
  for(int i=1;i<=7;i++){
    float s=(float(i)-.42*jitter)/7.;
    vec3 a=start+towardsSun*(reach*s*s);
    if(a.z>-.114)break;
    vec2 uv=.5-.5*a.xy/(a.z*cone);
    if(any(greaterThan(abs(uv-.5),vec2(.497))))break;
    float dz=-a.z-distanceZ(uv);
    float hit=smoothstep(bias,2.4*bias,dz)*(1.-smoothstep(feather,1.58*feather,dz));
    occlusion=max(occlusion,hit*(1.-s*s*.85));
  }
  return occlusion*smoothstep(.08,.31,incidence)*(1.-smoothstep(26.,47.,z));
}

float illuminatedAir(vec3 p,float jitter){
  float dist=length(p);
  vec3 dir=p/max(.01,dist);
  float phase=sat(dot(dir,towardsSun));
  float amount=smoothstep(.246,1.,phase);
  if(amount<.01||night>.51||rain>.51)return 0.;
  float lengthMetres=min(dist,87.);
  vec3 start=sunFromView[3].xyz;
  vec3 line=mat3(sunFromView)*dir*lengthMetres;
  float lit=0.;
  for(int k=0;k<11;k++){
    float t=(float(k)+jitter)/11.;
    lit+=openSky(start+line*(.019+.977*t*t));
  }
  float depth=1.-exp(-lengthMetres*.029);
  return (lit/11.)*depth*amount*amount;
}
`
export const glare=`
float sunlightVisibility(){
  // Check depth at the projected solar disc. Do not let a lens flare shine
  // through a facade merely because it lies in the centre of the frame.
  if(flare.z<.01)return 0.;
  vec2 gate=smoothstep(vec2(.0),vec2(.076),min(flare.xy,1.-flare.xy));
  if(gate.x*gate.y<.001)return 0.;
  vec2 o=.00276/cone;
  float a=step(.99996,texture2D(depth,flare.xy+o).r);
  a+=step(.99996,texture2D(depth,flare.xy-o).r);
  a+=step(.99996,texture2D(depth,flare.xy+vec2(o.x,-o.y)).r);
  a+=step(.99996,texture2D(depth,flare.xy+vec2(-o.x,o.y)).r);
  return a*.25*gate.x*gate.y;
}
`
