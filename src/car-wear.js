// Dirt is attached to the car in local metres. The tyre wake deposits
// sediment behind the wheels; droplets and runoff follow the glazing.
export const wear=`
vec2 surfaceCoords(){
  return vec2(local.x+.913*local.z,local.y+.263*local.x+.044*local.z)+unit.zz*9.314;
}
float sediment(float d){
  float dust=unit.z*unit.z;
  float low=1.-smoothstep(.13,.848,local.y);
  float veil=(.026+.27*dust)*low;
  if(d>22.||local.y>1.16)return veil;
  float path=min(abs(local.z-axles.z),abs(local.z-axles.w));
  float wake=1.-smoothstep(.33,.922,path);
  float arch=1.-smoothstep(.46,.79,length(vec2(local.y-axles.y,path)));
  vec2 p=surfaceCoords();
  float grain=tx(19,p*1.41).g;
  float mud=tx(9,p*vec2(.749,1.43)).r;
  float streak=tx(3,p*vec2(4.68,.343)).g;
  float dots=smoothstep(.587,.742,grain+.154*streak+.173*mud-.119);
  float spatter=(.21+.46*low+.34*arch)*dots;
  float dried=(.26*max(0.,streak-.375)+.381*mud)*low;
  float grime=(.11+dust)*(.084*arch+.238*spatter+.12*dried+.062*wake);
  return min(.674,veil*(.65+.84*mud)+grime*(1.-smoothstep(10.,22.,d)));
}
float glassFilm(float d){
  if(d>12.)return 0.;
  vec2 p=surfaceCoords();
  float s=tx(3,p*vec2(3.13,.862)).g;
  float base=tx(18,p*1.86).r;
  float lower=1.-smoothstep(.012,.14,st.y);
  return (1.-smoothstep(5.,12.,d))*(base-.497+.922*(s-.493))*(.052+.157*unit.z*lower+.137*rain);
}
vec3 glassDrops(vec3 n,float d){
  if(rain<.1||d>6.91)return n;
  vec2 p=surfaceCoords()*106.;
  vec2 cell=floor(p);
  float place=seed(cell);
  vec2 shape=fract(p)-.5+vec2(.34-place*.65,.31-seed(cell+.286)*.614);
  float wet=step(.657,place)*(1.-smoothstep(.07,.186,length(shape)));
  if(local.z<-.51&&abs(local.x)<.664&&st.y>.086&&st.y<.868)wet*=.29;
  float fade=1.-smoothstep(1.69,6.91,d);
  return normalize(n+wet*fade*vec3(shape.x,shape.y,-shape.x*.65)*2.1);
}
`
