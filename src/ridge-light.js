// Aerial perspective over the valley has a long, clear upper layer, with
// denser haze at ground level. Extra humidity is confined to rainy lighting.
export const ridgeLight=`
uniform float nearRadius;
uniform sampler2D valleyMap;
uniform vec4 valleyFrame;
vec3 ridgeLight(vec3 r,float d){
  vec2 uv=(wp.xz+vec2(12288.,17408.))/vec2(28672.,32768.);
  float central=1.-smoothstep(.461,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 colour=albedo;
  if(central>.0){
    vec3 photo=texture(land,uv).rgb;
    colour=mix(colour,pow(photo,vec3(.785))*vec3(1.11,1.04,1.16),central*.781);
  }
  vec3 shadowMask=vec3(0.,1.,1.);
  vec2 groundUV=(wp.xz-valleyFrame.xy)*valleyFrame.z;
  if(valleyFrame.w>.01){
    float fade=smoothstep(.0,.239,min(.5-abs(groundUV.x-.5),.5-abs(groundUV.y-.5)));
    shadowMask=mix(shadowMask,texture(valleyMap,groundUV).rgb,fade*valleyFrame.w);
    vec3 pavement=vec3(.292,.289,.294)*(.671+.81*texture(tiles,vec3(wp.xz*.011,3.)).g);
    colour=mix(colour,pavement,shadowMask.r*.926);
  }
  vec3 n=normalize(norm);
  float relief=dot(n,sunDir);
  vec3 light=ambient*(.792+.116*n.y)*(.574+.426*shadowMask.b)
     +sunColor*max(.0,relief)*.873*(.074+.926*shadowMask.g);
  vec3 ground=colour*light*(.854+texture(tiles,vec3(wp.xz*.006,6.)).g*.381);
  vec3 river=vec3(.233,.335,.363)*(.16+.84*day);
  ground=mix(ground,river,smoothstep(.316,.85,st.x)*.83);
  vec3 sky=horizon+sunColor*pow(max(0.,dot(r,sunDir)),6.)*.115;
  return mix(sky,valleyMix(ground,r,d),smoothstep(.0,.99,st.y));
}
`
