// The motion pass reprojects the last bank reflection. It is valid in world
// coordinates only near the original eye. Fade on travel or outside its UVs.
export const quickWater=`
uniform float time,microDetail,waterClass,mirrorLevel,mirrorOn,quickReflect;
uniform sampler2D mirrorTex;
uniform mat4 mirrorVP;
vec3 waterColor(float depth){
  vec3 ray=wp-cameraPosition;
  float d=max(.001,length(ray));ray/=d;
  vec2 p=wp.xz;
  float t=time*.696;
  float wide=step(4.5,waterClass);
  float near=1.-smoothstep(42.,237.,d);
  vec2 a=p/11.681+vec2(.048,-.061)*t;
  mat2 rot=mat2(.462,-.887,.887,.462);
  vec2 b=rot*(p/5.157)+vec2(.077,.037)*t;
  float tile=microDetail>.1?79.:29.;
  vec3 wind=texture(tiles,vec3(a,tile),-.71).rgb;
  vec2 curl=texture(tiles,vec3(b,tile),-.71).rg;
  vec2 slope=((wind.rg-.5)*.352+(curl-.5)*rot*.329)*(.712+.288*wide)*(.724+.276*near)*(1.+rain*.279);
  vec3 n=normalize(vec3(slope.x,1.,slope.y*1.12));
  vec3 r=reflect(ray,n);
  float f=clamp(1.+dot(ray,n),0.,1.);f=f*f*f;
  vec3 deep=mix(vec3(.139,.252,.221),vec3(.236,.267,.218),wide)*(.21+.79*day);
  vec3 reflection=mix(skyColor(r),horizon,.16);
  vec3 c=mix(deep,reflection,.124+.514*f);
  if(mirrorOn*quickReflect>.01&&d<191.){
    vec4 clip=mirrorVP*vec4(wp.x,mirrorLevel,wp.z,1.);
    vec2 uv=clip.xy/max(.01,clip.w)*.5+.5;
    uv+=vec2(dot(slope,vec2(.71,-.4)),dot(slope,vec2(.49,.81)))*vec2(.041,.122)*(.591+1.26*near);
    vec2 edge=min(uv,1.-uv);
    float weight=smoothstep(.002,.027,min(edge.x,edge.y))*step(.01,clip.w)*quickReflect;
    weight*=1.-smoothstep(.42,1.57,abs(wp.y-mirrorLevel));
    vec4 s=texture(mirrorTex,uv);
    c=mix(c,mix(deep,s.rgb/max(.2,s.a),.448+.487*f),s.a*weight*(.693+.298*f));
  }
  float shape=1.+(1.-clamp(dot(r,sunDir),0.,1.))*mix(95.,389.,near);
  c+=sunColor*1.831/(shape*shape)+(wind.b-.5)*.126*day;
  if(depth<4.2&&d<142.){
    vec3 pebble=texture(tiles,vec3((p+.47*slope)*.494,microDetail>.1?75.:10.)).rgb;
    float shoal=1.-smoothstep(0.,4.2,depth);
    c=mix(c,pebble*(.22+.78*day),(.12+.46*abs(ray.y))*shoal);
    float wash=1.-smoothstep(.031,.158,abs(depth-.132+.18*(pebble.r-.413)+.191*slope.x));
    c=mix(c,vec3(.702,.725,.696)*(.21+.79*day),wash*smoothstep(.29,.64,pebble.g)*.655);
    c+=.52*slope.y*day*shoal;
  }
  return mix(horizon,c,exp(-d*fogDensity*.106));
}
`

export const quickBank=`
  if(groundSky.a<.62&&surface.r+surface.g<.21){
    float rim=groundSky.a*7.65;
    vec3 grains=texture(tiles,vec3(uv*.418,microDetail>.1?77.:19.)).rgb;
    if(microDetail>.1)grains*=vec3(1.307,1.357,1.508);
    vec3 stones=texture(tiles,vec3(wp.xz*.55,microDetail>.1?75.:10.)).rgb;
    float width=1.28+.72*bankClimate.y+1.86*bankClimate.x;
    float wet=1.-smoothstep(.076,.551+.63*bankClimate.y,rim-.108);
    float wash=1.-smoothstep(.111,width,rim+.294*(grains.g-.562)-.12);
    vec3 soil=mix(grains*vec3(1.091,1.109,1.143),stones*1.027,smoothstep(.69,1.47,grain.r));
    vec3 tide=mix(soil*.748,soil,.293+.371*bankClimate.x+.33*step(.639,surface.b));
    p=mix(p,tide*(.839+.169*grain.g),wash)*(.996-wash*(.121+.332*wet));
  }
`
