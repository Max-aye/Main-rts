import * as T from 'three'
import {directionAtlas,display} from './bus-sign.js'
import {wear} from './car-wear.js'
import {plateAtlas} from './plates.js'
import {opticalFinish,opticalGlass} from './car-lenses.js'
import {common} from './shaders.js'
import {V} from './coachwork.js'
import {trackHalf} from './fleet.js'

const vertexShader=`
attribute vec4 plating;
attribute float joint;
attribute vec4 travel;
attribute vec4 signature;
varying vec3 wp,norm,albedo,local;
varying vec2 st;
flat out int kind;
flat out vec4 unit;
flat out vec4 status;
uniform vec4 axles;
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=position,n=normal;
  if(joint>.5&&joint<4.5){
    float side=mod(joint,2.)<.5?1.:-1.;
    bool front=joint<2.5;
    vec3 hub=vec3(side*axles.x,axles.y,front?axles.z:axles.w);
    p-=hub;
    mat2 roll=rotate(-travel.x);
    p.yz=roll*p.yz;n.yz=roll*n.yz;
    if(front){
      mat2 steer=rotate(-travel.y*(1.-side*travel.y*.22));
      p.xz=steer*p.xz;n.xz=steer*n.xz;
    }
    p+=hub;
  }
  #ifdef COACH
  if(joint>4.5&&joint<6.5){
    float opened=clamp(.5*(travel.w-1.),0.,1.);
    p.x+=.094*smoothstep(.0,.28,opened);
    p.z+=(joint<5.5?-.531:.531)*smoothstep(.115,1.,opened);
  }
  #endif
  local=p;
  kind=int(plating.a+.5);
  albedo=plating.rgb/255.;
  if(kind==1||kind==29)albedo*=instanceColor;
  st=uv;unit=signature;status=travel;status.w=min(1.,status.w);
  status.x=joint;
  norm=mat3(instanceMatrix)*n;
  wp=(instanceMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`
const materials=Object.entries(V).map(([k,v])=>'const int part_'+k+'='+v+';').join('\n')
const fragmentShader=common+materials+`
varying vec3 local;
flat in vec4 unit;
flat in vec4 status;
uniform vec4 axles;
uniform vec4 cityCentre;
uniform samplerCube cityReflection;
vec3 surroundings(vec3 r,float gloss){
  // Reflection of a low skyline for positions outside the local probe.
  vec3 offset=wp-cityCentre.xyz;
  if(cityCentre.w>.5&&dot(offset,offset)<54.*54.){
    vec3 dir=normalize(r+offset*(.026+.087*max(.0,-r.y)));
    vec4 mirror=textureLod(cityReflection,dir,(1.-gloss)*3.3);
    return mirror.rgb+sat(1.-mirror.a)*skySample(r);
  }
  float a=atan(r.x,-r.z);
  float q=floor(a*4.);
  vec3 s=skySample(r);
  float h=.096+.273*seed(vec2(q,.105));
  float rise=h*(.81+.19*sin(48.*a));
  vec3 land=ambient*vec3(.306,.301,.293)*(.78+.18*r.y);
  vec3 shade=vec3(.161,.174,.154)*ambient;
  vec3 reflected=mix(land,shade,smoothstep(-.068,.011,r.y));
  return mix(reflected,s,smoothstep(rise-.051,rise+.039,r.y));
}
float pow5(float x){return x*x*x*x*x;}
${display}
${wear}
${opticalGlass}
vec3 finishMetal(vec3 base,vec3 env,float spec,float facing,float f){
  return base*(.119+.089*facing)+env*(.76+.18*f)*base+sunColor*(.67*spec);
}
void main(){
  #ifdef COACH
  if(status.x<.5&&local.x>.91&&local.y<2.463){
    float door=min(min(abs(local.z+4.034),abs(local.z-.046)),abs(local.z-3.892));
    if(door<.574)discard;
  }
  #endif
  vec3 n=normalize(norm);
  if(!gl_FrontFacing)n=-n;
  vec3 ray=wp-cameraPosition;
  float d=length(ray);
  ray/=max(.001,d);
  if(kind==part_glass)n=glassDrops(n,d);
  float sh=shadow(wp,n);
  float alpha=1.;
  float facing=clamp(dot(n,-ray),0.,1.);
  float fres=pow5(1.-facing);
  vec3 r=reflect(ray,n);
  float sun=clamp(dot(r,sunDir),.0,1.);
  float spec=(pow(sun,488.)*1.14+.24*pow(sun,68.))*sh;
  vec3 base=albedo;
  #ifdef COACH
    if(kind==part_finish){
      float y=local.y;
      float livery=1.-smoothstep(.012,.029,abs(y-.686));
      if(y>1.283&&y<2.62)base=vec3(.066,.077,.085);
      else if(y>=2.62)base=mix(base,vec3(.932,.938,.91),.921);
      else if(y>.755)base=mix(base,vec3(.887,.9,.893),.927);
      else base=mix(base,vec3(.837,.839,.847),livery);
    }
  #endif
  float up=n.y;
  vec3 c=light(base,n,sh);
  if(kind==part_finish){
    vec3 env=surroundings(r,.92);
    float height=sat((local.y-.083)*1.69);
    float edge=smoothstep(-.36,.41,up);
    float metal=.24+.29*fract(unit.y);
    float dull=sediment(d);
    float flake=pow(sun,18.)*sh;
    float coat=(.133+metal*.21+fres*.627+rain*.062)*(1.-dull*.9);
    float l=dot(base,vec3(.27,.58,.15));
    float grey=1.-smoothstep(.119,.25,max(max(base.r,base.g),base.b)-min(min(base.r,base.g),base.b));
    float silver=grey*smoothstep(.3,.55,l)*(1.-smoothstep(.74,.939,l));
    vec3 paint=c*(.642+.126*height+.066*edge-.114*silver)+base*sunColor*flake*.17;
    c=paint*(1.-coat*.991)+env*(.667+.333*sh)*coat*(.708+.292*height);
    c+=sunColor*spec*(1.07-.7*dull)+env*base*(.124+.119*silver);
    c=mix(c,light(vec3(.413,.359,.297)*(1.-rain*.26),n,sh),dull);
  }else if(kind==part_cut){
    c=c*.351+vec3(.018,.021,.022)+.041*ambient;

  }else if(kind==part_glass){
    vec3 env=surroundings(r,.97);
    float dark=1.-smoothstep(.149,.354,base.r);
    float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
    vec3 tint=mix(vec3(.054,.081,.094),vec3(.028,.039,.043),dark)*ambient;
    vec3 reflection=env*(.84+.16*sh);
    float shine=.207+.237*fres+.26*pow(1.-facing,1.58)+rain*.06;
    #ifdef REAL_GLASS
      alpha=.353+.306*dark+.122*fres+.16*pow(1.-facing,2.);
      c=mix(tint,reflection,min(1.,shine/alpha));
    #else
      c=mix(tint+.048*ambient*(1.-dark),reflection,shine+.135);
    #endif
    if(border<.017)c*=.714;
    c+=glassFilm(d)*day;
    c+=sunColor*spec;
  }else if(kind==part_seal||kind==part_hard){
    c=c*.764+.026*skySample(r)*(.49+.51*fres)+.061*sunColor*spec;
  }else if(kind==part_wheel||kind==part_disc){
    vec3 env=surroundings(r,.23);
    c=c*.716+env*base*(.235+.255*fres)+.261*spec*sunColor;
    if(kind==part_disc)c*=.61;
  }else if(kind==part_metal||kind==part_mirror){
    vec3 env=surroundings(r,.93);
    c=finishMetal(base,env,spec,facing,fres);
  }else if(kind==part_tyre||kind==part_tread){
    float fade=smoothstep(.014,.196,local.y);
    c=light(base,n,sh*.56)*(.565+.154*facing)*(.467+.533*fade);
    if(kind==part_tread){
      vec2 uv=st*vec2(63.,5.);
      float stripe=step(.24,fract(uv.x+.725*fract(uv.y)))*step(.131,fract(uv.y));
      c*=.614+.386*mix(stripe,.71,smoothstep(3.,11.,d));
    }
    c+=(.014+.079*fres)*ambient*fade;
  }else if(kind==part_cloth){
    c=base*(ambient*.57+.136*sunColor*max(.0,dot(n,sunDir))*sh);
  }
  #ifdef COACH
    else if(kind==part_destination)c=board(st);
  #endif
  ${opticalFinish}
  gl_FragColor=vec4(finishColor(c,ray,d),alpha);
}`

export function bodyMaterial(g,c,glass=false){
  const axes=new T.Vector4(trackHalf(c),c.tyre,...c.axles)
  g.registrations||={value:plateAtlas()}
  if(c.bus)g.busSigns||={value:directionAtlas()}
  const m=new T.ShaderMaterial({
    uniforms:{...g.uniforms,directions:g.busSigns,registrations:g.registrations,axles:{value:axes},cityCentre:g.streetProbe.position,cityReflection:g.streetProbe.map},
    defines:{...(glass?{REAL_GLASS:1}:{}),...(c.bus?{COACH:1}:{})},
    vertexShader,fragmentShader,
    side:T.DoubleSide,transparent:glass,depthWrite:!glass
  })
  m.forceSinglePass=true
  return m
}
