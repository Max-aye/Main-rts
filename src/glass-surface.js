import {openwork,latticeTest} from './rail-finish.js'
// Planar reflections are captured for the closest visible glazed frontage.
// The transform reprojects the reflected ray into a cached, wider field of
// view, so a change of heading does not need a fresh draw at every frame.
export const mirrorGlass=`
uniform sampler2D frontageTex;
uniform mat4 frontageVP;
uniform vec4 frontagePlane;
bool glazing(){
 return kind==6||kind==7||kind==8||kind==30||kind==53||kind==54||kind==88;
}
vec2 paneMetres(vec3 n){
 return vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
}
vec3 glassWear(vec3 color,vec3 ray,vec3 n,float sh,float dist){
 if(dist>29.||microDetail<.1||!glazing())return color;
 vec2 p=paneMetres(n);
 vec2 uv=kind==88?fract(st):vec2(kind==54?fract(st.x):abs(st.x),st.y);
 vec2 margin=.5-abs(uv-.5);
 float edge=min(margin.x,margin.y);
 float seal=1.-smoothstep(.003,.051,edge);
 float base=1.-smoothstep(.013,.24,uv.y);
 vec2 uvDust=p*vec2(.842,.898);
 vec3 dirt=tx(66,uvDust);
 float streak=tx(66,p*vec2(.732,.247)).b;
 float salt=smoothstep(.35,.823,streak+.052*base);
 float grime=smoothstep(.278,.856,dirt.r+.07*salt);
 float rim=1.-abs(dot(ray,n));
 float lightFilm=sh*max(0.,dot(n,sunDir));
 float dirtMask=mix(.048,.172,lightFilm)+.167*base+.18*seal+.10*rim;
 float dried=smoothstep(.67,.83,dirt.b)*.165*(1.-rain);
 vec3 dust=vec3(.615,.572,.493)*(ambient*1.3+sunColor*(.119+lightFilm));
 vec3 c=mix(color,dust,clamp(grime*dirtMask+salt*.043+dried,.0,.55));
 c*=1.-seal*(.181+.205*salt)-.092*base*grime;
 if(rain>.0&&dist<11.){
   vec2 tc=p*1.37;
   float peak=tx(66,tc).g;
   if(peak>.031){
     vec2 o=vec2(.001953125,0.);
     vec2 slope=vec2(tx(66,tc+o).g-tx(66,tc-o).g,tx(66,tc+o.yx).g-tx(66,tc-o.yx).g);
     vec3 wetN=normalize(n+vec3(n.z,0.,-n.x)*slope.x+vec3(0.,slope.y,0.));
     vec3 r=reflect(ray,wetN);
     float sun=pow(max(0.,dot(r,sunDir)),44.);
     float drop=smoothstep(.036,.451,peak)*(1.-smoothstep(4.5,10.8,dist));
     vec3 cap=vec3(.61,.71,.83)*(.26+.52*sat(.5+r.y*1.73))+.284*sun;
     c=mix(c,cap,drop*.317);
     c+=vec3(.077,.092,.129)*drop*slope.y;
   }
 }
 return mix(c,color,smoothstep(12.,29.,dist));
}
vec3 reflectCity(vec3 ray,vec3 n){
 vec3 r=reflect(ray,n);
 vec3 env=skySample(r);
 float k=atan(r.x,-r.z);
 float silhouette=.095+.046*sin(k*13.)+.055*sin(k*4.)+.042*seed(vec2(floor(k*7.)));
 vec3 trees=vec3(.11,.178,.12)+tx(6,vec2(k*1.4,r.y*2.7))*.27;
 vec2 p=vec2(k*18.,r.y*22.);
 vec3 blocks=vec3(.44,.427,.39)*(.82+.16*sin(floor(p.x*.2)));
 blocks*=mix(.53,1.,step(.42,max(abs(fract(p.x)-.5)*1.4,abs(fract(p.y)-.5)*1.65)));
 vec3 land=mix(trees,blocks,smoothstep(.04,.12,r.y));
 vec3 distant=mix(land*(.38+.62*day),env,smoothstep(silhouette-.04,silhouette+.02,r.y));
 if(frontagePlane.w<.01||!glazing())return distant;
 float gap=abs(dot(wp.xz,frontagePlane.xy)-frontagePlane.z);
 float aligned=abs(dot(n.xz,frontagePlane.xy));
 if(gap>1.8||aligned<.992)return distant;
 float weight=frontagePlane.w*(1.-smoothstep(.41,1.8,gap))*smoothstep(.992,.9997,aligned);
 vec4 proj=frontageVP*vec4(wp+42.*r,1.);
 if(proj.w<.01)return distant;
 vec2 uv=proj.xy/proj.w;
 weight*=1.-smoothstep(.82,.995,max(abs(uv.x),abs(uv.y)));
 // Small changes of slope in old plate glass break up a perfect mirror.
 vec2 q=paneMetres(n);
 vec2 bend=sin(q*vec2(4.12,2.1)+q.yx*vec2(.38,1.37));
 uv+=bend*vec2(.00229,.00161)+.0016*(tx(3,q*vec2(.388,.228)).xy-.46);
 vec4 scene=texture2D(frontageTex,uv*.5+.5);
 // The capture clears to transparent black. The normal sky remains sharp
 // through the tree silhouettes, with no coloured border against the sky.
 vec3 empty=mix(land*(.41+.55*day),env,smoothstep(-.018,.034,r.y));
 return mix(distant,scene.rgb+(1.-scene.a)*empty,weight);
}
`
export const replica=`
precision highp sampler2DArray;
precision highp sampler2DShadow;
varying vec3 wp,norm,albedo;
varying vec2 st;
flat in int kind;
uniform sampler2DArray tiles;
uniform sampler2D writing;
uniform sampler2DShadow shade;
uniform vec3 sunColor,ambient,sunDir,horizon;
uniform mat4 lightVP;
uniform vec4 frontagePlane;
uniform float night,day;
#ifdef GROUND
  uniform sampler2D layoutTex,aoTex;
#endif
${openwork}
void main(){
 ${latticeTest}
 float facing=dot(wp.xz,frontagePlane.xy)-frontagePlane.z;
 if(facing<.34)discard;
 vec3 n=normalize(norm);
 vec3 col=albedo;
 vec3 q=(lightVP*vec4(wp+.045*n,1.)).xyz;
 float sh=1.;
 if(max(abs(q.y),abs(q.x))<.988&&abs(q.z)<1.)sh=texture(shade,vec3(q.xy,q.z-.00059)*.5+.5);
 float exposed=max(0.,dot(n,sunDir))*sh;
 float d=distance(wp,cameraPosition);
 #ifdef GROUND
   vec3 mask=texture2D(layoutTex,st).rgb;
   vec3 grass=vec3(.331,.387,.199);
   vec3 asphalt=mix(vec3(.303,.305,.314),vec3(.81,.8,.749),mask.b);
   col=mix(mix(grass,vec3(.525,.498,.47),mask.g),asphalt,mask.r);
   col*=texture2D(aoTex,st).r*(ambient+sunColor*exposed);
 #else
   if(kind>=35&&kind<=42||kind==104){
     vec4 tree=texture(tiles,vec3(st,float(kind==104?(textureSize(tiles,0).z>40?80:30):kind-15)));
     if(tree.a<.42)discard;
     col*=tree.rgb/max(tree.a,.42);
     col*=ambient*.85+sunColor*(.5+.182*abs(dot(n,sunDir)))*sh;
   }else if(kind==9||kind==31){
     vec4 label=texture(writing,st);
     if(label.a<.46)discard;
     col=label.rgb*(ambient+sunColor*exposed+vec3(night*.78));
   }else if(kind==6||kind==7||kind==8||kind==30||kind==53||kind==54||kind==88){
     vec2 bar=abs(st-.5);
     float trim=smoothstep(.434,.478,max(max(bar.x,bar.y),.46-bar.x));
     vec3 pane=vec3(.188,.231,.256)*(.53+.48*day);
     pane+=vec3(.39,.28,.13)*night*step(.61,albedo.r);
     col=mix(pane,vec3(.82,.804,.752)*(ambient+sunColor*exposed),trim);
   }else if(kind!=15){
     col*=ambient*.94+sunColor*exposed+vec3(.091,.071,.047)*day;
   }
 #endif
 gl_FragColor=vec4(mix(col,horizon,1.-exp(-d*.00184)),1.);
}`
