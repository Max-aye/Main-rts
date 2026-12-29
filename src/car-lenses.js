export const opticalGlass=`
uniform sampler2D registrations;
uniform float trafficClock;
float blinker(){
  float on=step(.16,fract(trafficClock*1.52+unit.x*.079));
  bool side=local.x<.0?unit.y>1.5&&unit.y<3.5:unit.y>3.5;
  return side?on:0.;
}
float disc(vec2 p,float radius){
  float w=clamp(.6*fwidth(length(p)),.022,.31);
  return 1.-smoothstep(radius-w,radius+w,length(p));
}
float lampPower(){return status.w*(.115+.86*night+.27*rain);}
vec3 headlight(vec3 n,vec3 r,float spec,float facing,float sh){
  vec2 q=vec2((st.x-.267)*5.69,(st.y-.536)*3.27);
  vec2 other=vec2((st.x-.632)*5.56,(st.y-.531)*2.72);
  float l=length(q);
  vec3 env=surroundings(r,.71);
  float angle=atan(other.y,other.x);
  float cuts=.118*sin(angle*17.+length(other)*3.)+.064*cos(angle*35.);
  float sheen=.23+.158*cos(13.*st.x+st.y*6.)+.179*sin(33.*st.x);
  float caustic=.5+.5*cos(angle*14.-length(other)*19.);
  vec3 reflector=vec3(.524+cuts+.17*other.y+.18*caustic)*ambient+vec3(.12)*sunColor*sh;
  vec3 base=vec3(.193,.205,.226)*ambient*(1.12+sheen)+env*.119;
  base+=.32*sunColor*sh*smoothstep(.71,.81,st.y)*(1.-smoothstep(.88,.961,st.y));
  base=mix(base,reflector,disc(other,.931));
  base=mix(base,vec3(.914,.902,.831)*ambient,disc(other,.168));
  base=mix(base,(vec3(.727,.741,.761)+.173*sin(15.*atan(q.y,q.x)))*ambient,disc(q,.935));
  base=mix(base,vec3(.139,.175,.202)*ambient,disc(q,.692));
  base=mix(base,(.381+.247*q.y)*vec3(.753,.826,.894)*ambient,disc(q,.587));
  float inset=1.-smoothstep(.007,.042,min(.5-abs(st.x-.5),.5-abs(st.y-.5)));
  vec3 glass=env*(.287+.245*pow5(1.-facing));
  float power=lampPower();
  vec3 projector=vec3(.946,.939,.881)*power*(disc(q,.663)*1.44+.485*disc(other,.913));
  projector+=sunColor*spec*.546+vec3(.91,.891,.795)*power*.186/(.24+l);
  float amber=smoothstep(.817,.868,st.x);
  base=mix(base,vec3(.879,.418,.059)*ambient*(.83+.17*sin(st.y*79.)),amber*.88);
  projector+=amber*vec3(1.,.427,.057)*blinker()*1.23;
  return (base*.84+glass+projector)*(1.-inset*.647);
}
vec3 tailLens(vec3 r,float facing,float spec,float sh){
  vec3 env=surroundings(r,.87);
  float gloss=.092+.231*pow5(1.-facing);
  float dotting=.034*cos(st.x*154.)*sin(st.y*65.);
  float lamp=lampPower();
  float deep=1.-smoothstep(.278,.449,length((st-vec2(.558,.618))*vec2(.952,1.42)));
  vec3 pigment=vec3(.854+dotting,.063+dotting,.048);
  float clear=smoothstep(.667,.722,st.y)*(1.-smoothstep(.81,.928,st.y));
  vec3 band=mix(vec3(.923,.883,.864),vec3(.921,.463,.069),smoothstep(.696,.722,st.x));
  pigment=mix(pigment,band,clear*.881);
  vec3 base=pigment*(.39+deep*.287+.171*sh)*(.38+ambient);
  float border=1.-smoothstep(.0,.116,min(.5-abs(st.x-.5),.5-abs(st.y-.5)));
  float bar=smoothstep(.772,.916,cos((st.y+.032*sin(4.*st.x))*21.));
  vec3 led=vec3(1.,.092,.047)*((.202+bar*.22)*lamp+status.z*(.6+.5*bar+.72*deep));
  led+=vec3(1.,.393,.034)*blinker()*smoothstep(.48,.57,st.x)*smoothstep(.55,.65,st.y);
  return (base+led)*(1.-border*.61)+env*gloss+spec*sunColor*.339;
}
vec3 registration(){
  float i=mod(unit.x,128.);
  vec2 uv=vec2(mod(i,8.)+.014+st.x*.972,16.-floor(i/8.)-.979+.959*st.y)/vec2(8.,16.);
  return texture(registrations,uv).rgb;
}
`
export const opticalFinish=`
  else if(kind==part_light){
    c=headlight(n,r,spec,facing,sh);
  }else if(kind==part_rear){
    c=tailLens(r,facing,spec,sh);
  }else if(kind==part_amber){
    c=c*.678+vec3(1.,.414,.041)*blinker()*1.13+spec*sunColor*.26;
  }else if(kind==part_projector){
    vec3 env=surroundings(r,.84);
    float t=.5+.5*sin(st.x*6.283);
    float coronet=pow(st.y,4.)*(.172+.21*t);
    float lens=.084+.153*(1.-t)+coronet;
    c=vec3(.763,.866,.951)*ambient*lens+.479*env+sunColor*spec*.92+lampPower()*vec3(1.,.945,.84)*(.77+.382*(1.-st.y));
  }else if(kind==part_signal||kind==part_stop||kind==part_reflector){
    float on=kind==part_signal?lampPower()*1.34:kind==part_stop?.195*lampPower()+status.z*1.31:0.;
    c=c*.731+surroundings(r,.88)*.139+base*on+sunColor*spec*.424;
  }else if(kind==part_grille){
    vec2 h=st*vec2(43.,8.);
    h.x+=.5*mod(floor(h.y),2.);
    float wires=smoothstep(.31,.48,length(fract(h)-.5));
    float fade=smoothstep(3.,7.,d);
    c*=.414+mix(wires,.226,fade)*.57;
  }else if(kind==part_number){
    vec3 plate=registration();
    c=light(plate,n,sh)*.858+plate*(.073+.25*night*status.w);
  }
`
