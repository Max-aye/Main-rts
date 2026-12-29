import {signalGLSL} from './signals.js'
import {movingShadow} from './actor-shadows.js'
import {openwork,latticeTest} from './rail-finish.js'
import {air} from './valley.js'
import {metalPanel} from './memorial-metal.js'
import {distantWater} from './distant-water.js'
import {ridgeLight} from './ridge-light.js'
import {fountainPaving,fountainWater} from './fountain-material.js'
import {masonry} from './masonry.js'
import {mirrorGlass} from './glass-surface.js'
import {industrial} from './industrial-material.js'
import {groundFinish} from './ground-material.js'
import {roadFurniture} from './kerb-material.js'
import {finishes} from './finishes.js'
// The lighting is evaluated in display space. Albedo tiles and the sky have
// already been tone mapped, so no additional sRGB conversion is applied.
export const worldVert=`
attribute vec4 style;
varying vec3 wp;
varying vec3 norm;
varying vec2 st;
varying vec3 albedo;
flat out int kind;
#ifdef TREE
 varying vec3 localPos;
#endif
uniform float meadowRange;
#ifdef WATER_MIRROR
  uniform float scatterRange;
#endif
#ifdef ROAD_GROUND
 varying vec2 bankClimate;
 uniform float rain;
#endif
uniform float time;
void main(){
  vec3 p=position;
  #ifdef TREE
    localPos=position;
  #endif
  st=uv;
  vec3 n=normal;
  #if defined(ROAD_GROUND) || defined(GROUND)
    // This byte carries optical water/soil observations on terrain.
    // Material animation (including jet 96) must never touch these vertices.
    kind=0;
  #else
    kind=int(style.w+.5);
  #endif
  albedo=style.rgb/255.;
  #ifdef USE_INSTANCING
    p=(instanceMatrix*vec4(p,1.)).xyz;
    n=mat3(instanceMatrix)*n;
    #ifdef WATER_MIRROR
      if(kind==10||kind==11){
        vec3 root=instanceMatrix[3].xyz;
        float radius=scatterRange*2.568;
        float fade=1.-smoothstep(.72*radius,.968*radius,distance(root.xz,cameraPosition.xz));
        p=mix(root,p,fade);
        albedo*=instanceColor;
        kind=99;
      }
    #endif
    if(kind==91){
      float row=floor(7.91*fract(instanceMatrix[3].x*31.7+instanceMatrix[3].z*6.3));
      st=vec2((row+.17+uv.y*.659)*.125,uv.x);
    }
    #ifdef USE_INSTANCING_COLOR
      if(kind==21){
        st=.25*(clamp(uv,vec2(.016),vec2(.984))+vec2(mod(instanceColor.x,4.),3.-floor(instanceColor.x*.25)));
        vec3 origin=instanceMatrix[3].xyz;
        vec3 delta=cameraPosition-origin;
        float range=length(delta.xz);
        float tilt=clamp(delta.y/max(.1,length(delta)),0.,1.);
        float fade=1.-smoothstep(meadowRange-6.1,meadowRange-2.1,range);
        #ifdef SHORT_GRASS
          float lod=1.-smoothstep(5.1,8.9,range);
          fade*=lod*smoothstep(.537,1.235,range)*(1.-smoothstep(.525,.89,tilt));
        #else
        // Full geometry covers the area underfoot. Align the more distant
        // clumps partially to the eye so no crossed planes show from above.
        fade*=(1.-smoothstep(.48,.824,tilt))*smoothstep(2.84,min(6.23,meadowRange*.456),range);
        #endif
        vec2 face=delta.xz/max(.001,range);
        vec2 side=vec2(-face.y,face.x)*sign(instanceMatrix[0].x);
        float lean=tilt*.641;
        float lift=position.y*instanceMatrix[1].y;
        p=origin;
        p.xz+=fade*(side*length(instanceMatrix[0].xz)*position.x-lift*lean*face);
        p.y+=fade*lift*sqrt(1.-lean*lean);
        albedo=vec3(instanceColor.y,instanceColor.y*instanceColor.z,instanceColor.y*.86);
      }
      if(kind>=35&&kind<=39){
        // Fold a crown about its own centre when looking down. Its base
        // stays put in street view. For shadows face the light instead.
        vec3 base=instanceMatrix[3].xyz;
        vec3 axis=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):cameraPosition-base;
        float range=length(axis.xz);
        vec2 face=range>.001?axis.xz/range:vec2(0.,1.);
        float slope=clamp(axis.y/max(.001,length(axis)),0.,1.);
        vec2 side=vec2(-face.y,face.x)*sign(instanceMatrix[0].x);
        n=vec3(side.x,.01,side.y);
        float centre=kind==39?3.53:7.818;
        float across=position.x*length(instanceMatrix[0].xz);
        float lift=instanceMatrix[1].y;
        p=base;
        p.xz+=across*side-lift*(position.y-centre)*slope*face;
        p.y+=lift*(centre+(position.y-centre)*sqrt(1.-slope*slope));
      }
      if(kind==43||kind>=35&&kind<=39)albedo*=instanceColor;
      if(kind==5||kind>=40&&kind<=42||kind>=12&&kind<=14||kind>=65&&kind<=69){
        albedo*=vec3(1.02,.94,.93)*instanceColor.r;
        if(kind==5||kind==65||kind==66){
          vec2 grade=instanceColor.gb*(1.-smoothstep(.143,.811,position.y));
          p.y+=dot(grade,p.xz-instanceMatrix[3].xz);
          n.xz-=grade*n.y;
        }
      }
      if(kind==5||kind>=40&&kind<=42||kind>=12&&kind<=14||kind>=65&&kind<=69){
        vec2 root=instanceMatrix[3].xz;
        p.xz+=min(.137,position.y*position.y*.00072)*sin(dot(root,vec2(.17,.327))+time*1.1)*vec2(.79,.42);
      }
    #endif
  #endif
  #ifdef ROAD_GROUND
    bankClimate=vec2(mod(style.w,16.),floor(style.w/16.))/15.;
    if(rain>.0&&style.b<173.){
      // A thin layer of standing water inside a pothole has a level surface.
      p.y+=rain*(173.-style.b)/1940.;
      n=mix(n,vec3(0.,1.,0.),rain);
    }
  #endif
  wp=(modelMatrix*vec4(p,1.)).xyz;
  norm=mat3(modelMatrix)*n;
  #ifdef FOUNTAIN
  if(kind==111&&uv.y<=1.){
    float u=uv.y;
    float phase=albedo.r*6.283185;
    wp.y+=u*(1.-u)*(.534*sin(.95*time+phase)+.309*cos(2.16*time+phase*.381));
    wp.xz+=u*vec2(.153,.041)*(.276+.394*sin(time*1.595+phase));
  }
  if(kind==96){
    float boost=.779+.187*sin(time*.89+albedo.r*5.2)+.087*sin(time*1.41);
    wp.y=7.054+(wp.y-7.054)*boost;
    wp.xz+=vec2(.132,.043)*min(uv.y,1.)*(1.+.508*sin(time*2.7+albedo.r*14.));
  }
  #endif
  if(kind==21){
    float bend=sin(wp.x*.54+wp.z*.73+time*2.2)*.018+.013*sin(wp.z*1.86+time*2.97);
    wp.xz+=bend*vec2(.72,.41)*uv.y*uv.y;
  }
  if(kind==104)wp.xz+=sin(dot(wp.xz,vec2(.77,.83))+time*2.)*vec2(.014,.007)*fract(2.*uv.y);
  if(kind>=12&&kind<=14||kind>=40&&kind<=42||kind>=67&&kind<=69) {
    wp.xz+=sin(dot(wp,vec3(.31,.6,.21))+time*1.35)*vec2(.042,.027)*uv.y;
  }
  // Subtract the eye before projecting. At the edges of the city the
  // translation in P * V loses the separation between glass and window trim.
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`
export const depthFrag=`
uniform float microDetail;
precision highp sampler2DArray;
uniform sampler2DArray tiles;
varying vec2 st;
flat in int kind;
${openwork}
void main(){
 ${latticeTest}
 if(kind>=12&&kind<=14 && texture(tiles,vec3(st,float(kind))).a<.45)discard;
 if(kind>=67&&kind<=69&&texture(tiles,vec3(st,float(kind-(microDetail<.5?55:4)))).a<.45)discard;
 if((kind>=35&&kind<=42||kind==104)&&texture(tiles,vec3(st,float(kind==104?(textureSize(tiles,0).z>40?80:30):kind-15))).a<.38)discard;
 if(kind==76||kind==73&&length(st-.5)>.476)discard;
 if(kind==48||kind==49||kind==21||kind==26||kind==31||(kind==45&&length(st-.5)>.5))discard;
 gl_FragColor=vec4(1.);
}`

export const common=`
precision highp sampler2DArray;
precision highp sampler2DShadow;
varying vec3 wp;
varying vec3 norm;
varying vec2 st;
varying vec3 albedo;
flat in int kind;
uniform float time;
uniform sampler2DArray tiles;
uniform sampler2D sky;
uniform sampler2D land;
uniform vec3 sunDir, sunColor, ambient, horizon;
uniform float day,night,rain,skyOffset,fogDensity,microDetail;
uniform mat4 lightVP;
uniform sampler2DShadow shade;
uniform float shadowStep;
const float PI=3.14159265359;
float sat(float v){return clamp(v,0.,1.);}
float seed(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
vec3 tx(int id,vec2 p){return texture(tiles,vec3(p,float(id))).rgb;}
vec3 skySample(vec3 r){
 vec2 uv=vec2(atan(r.x,-r.z)*.15915494+skyOffset,asin(clamp(r.y,0.,1.))*.63661977);
 vec3 c=textureLod(sky,uv,0.).rgb;
 c*=mix(vec3(1.),vec3(.18,.29,.49),night);
 c=mix(c,horizon,1.-smoothstep(-.04,.12,r.y));
 float a=max(0.,dot(r,sunDir));
 c+=sunColor*(.23*pow(a,24.)+.4*pow(a,172.)+pow(a,1050.));
 return c;
}
${movingShadow}
float shadow(vec3 p,vec3 n){
 if(shadowStep<=0.)return 1.;
 vec4 q=lightVP*vec4(p+n*shadowStep*69.,1.);
 vec3 uvw=q.xyz*.5+.5;
 float f=max(abs(q.x),abs(q.y));
 if(f>1.||abs(q.z)>1.) return 1.;
 uvw.z-=shadowStep*(.34+.42*(1.-abs(dot(n,sunDir))));
 float b=shadowStep*.72;
 float a=texture(shade,uvw+vec3(b,.3*b,0));
 a+=texture(shade,uvw+vec3(-b,-.3*b,0));
 a+=texture(shade,uvw+vec3(-.3*b,b,0));
 a+=texture(shade,uvw+vec3(.3*b,-b,0));
 float sky=mix(a*.25,1.,smoothstep(.82,1.,f));
 return sky>.01?min(sky,castShade(p,n)):sky;
}
vec3 light(vec3 base,vec3 n,float sh){
 float skyview=.87+.13*n.y;
 float diff=max(0.,dot(n,sunDir));
 vec3 bounce=vec3(.125,.093,.069)*day*(1.-abs(n.y));
 return base*(ambient*skyview+bounce+sunColor*diff*sh);
}
${air}
vec3 finishColor(vec3 c,vec3 ray,float distanceToEye){
 if(distanceToEye>.0)c=valleyMix(c,ray,distanceToEye);
 float l=dot(c,vec3(.24,.68,.08));
 c=mix(vec3(l),c,.97);
 c=max(vec3(.0),(c-.42)*1.055+.42);
 vec3 top=max(c-.69,vec3(0.));
 c=min(c,vec3(.69))+.325*top/(top+.32);
 return c;
}
`
export const worldFrag=common+signalGLSL+finishes+masonry+roadFurniture+industrial+`
uniform sampler2D writing;
uniform sampler2DArray rooms;
vec3 interiorPhoto(vec2 uv,vec3 ray,vec3 n,float k){
 float parallax=k<4.?1.13:.76;
 vec3 local=vec3(dot(ray,vec3(n.z,0.,-n.x)),ray.y,-dot(ray,n));
 local.xy+=(uv-.5)*parallax;
 local=normalize(local);
 float off=k==0.?.72:k==1.?.53:k==2.?.47:k==3.?.77:k==4.?.14:.24;
 vec2 p=vec2(atan(local.x,local.z)*.15915494+off,.5+asin(local.y)*.31831);
 return texture(rooms,vec3(p,k)).rgb;
}
${mirrorGlass}
vec3 windowPane(vec2 uv,vec3 ray,vec3 n,float sh,float salt,float frameWidth){
 vec2 margin=.5-abs(uv-.5);
 float border=min(margin.x,margin.y);
 float side=dot(ray,vec3(n.z,0.,-n.x));
 vec2 shift=vec2(side,-ray.y)*.105;
 vec2 interior=uv+shift;
 float blinds=step(.73,salt)*smoothstep(.66,.68,interior.y);
 vec3 room=vec3(.085,.116,.14)+vec3(.116,.115,.118)*salt;
 room+=vec3(.13,.135,.12)*step(.36,fract(salt*7.))*step(.35,abs(interior.x-.5));
 if(length(wp-cameraPosition)<85.)room=mix(room,interiorPhoto(uv,ray,n,salt<.57?4.:5.)*.46,.46);
 room+=blinds*(.2+.034*sin(uv.y*168.));
 float lit=night*step(.59,fract(salt*13.93));
 room=mix(room*.75,vec3(.98,.72,.44)*(.65+.4*salt),lit);
 float fresnel=pow(1.-abs(dot(ray,n)),2.);
 vec3 reflected=reflectCity(ray,n);
 vec3 pane=mix(room,reflected*vec3(.84,.9,.95),(.43+.28*fresnel-.08*salt)*(1.-lit*.72));
 float mask=min(border,abs(uv.x-(salt>.74?.36:.5))*1.45);
 if(salt>.47)mask=min(mask,abs(uv.y-.72)*1.6);
 float edge=clamp(fwidth(uv.x),.001,.09);
 float f=smoothstep(frameWidth-edge,frameWidth+edge,mask);
 vec3 trim=light(mix(vec3(.8,.79,.735),vec3(.953,.94,.89),salt),n,sh);
 vec3 c=mix(trim,pane,f);
 c*=.84+.16*smoothstep(.0,.06,border);
 return c;
}
// Exposed-aggregate precast panels and the pale tiled relief on residential towers.
vec3 panelFinish(vec3 paint,vec2 coord,float d){
 vec2 cell=floor(st),q=fract(st);
 vec2 dd=max(fwidth(st),vec2(.0001));
 vec2 margin=min(q,1.-q);
 vec2 seam=1.-smoothstep(.004-dd*.65,.014+dd*.65,margin);
 float id=seed(cell+floor(norm.xz*20.));
 vec3 dust=tx(3,coord*.105)*vec3(2.42,2.64,2.94);
 vec3 grain=tx(0,coord*.40)*vec3(1.82,1.84,2.14);
 vec3 c=paint*(.875+.114*id)*mix(vec3(.985),mix(dust,grain,.54),.628);
 float edge=max(seam.x,seam.y);
 float runoff=tx(3,coord*vec2(.82,.049)).b;
 float strip=1.-smoothstep(.014,.106,margin.x);
 c*=1.-(1.-smoothstep(.03,.171,max(dd.x,dd.y)))*(.248*edge+.158*strip*runoff);
 c+=vec3(.024,.024,.021)*step(.5,id)*smoothstep(.486,.5,abs(q.y-.5));
 if(kind==51&&d<139.){
   vec2 mosaic=st*vec2(34.,35.);
   vec2 w=max(fwidth(mosaic),vec2(.0001)),tile=fract(mosaic);
   vec2 lines=1.-smoothstep(.022-w*.51,.047+w*.53,min(tile,1.-tile));
   float rand=seed(floor(mosaic));
   float detail=(1.-smoothstep(.42,1.18,max(w.x,w.y)));
   vec3 tint=mix(vec3(.848,.85,.82),vec3(1.107,1.117,1.07),rand);
   c*=mix(vec3(1.),tint*(1.-.235*max(lines.x,lines.y)),detail);
   // The ceramic border is noticeably lighter than the aggregate.
   float border=smoothstep(.43-dd.x,.465+dd.x,max(abs(q.x-.5),abs(q.y-.5)));
   c=mix(c,c*1.131+vec3(.029,.034,.044),border*.81);
   c=mix(c,c*1.246,step(.93,rand)*detail);
 }
 return c;
}
vec3 residentialPane(vec3 ray,vec3 n,float sh,float salt,float d){
 bool enclosure=kind==54;
 float width=enclosure?1.:(st.x<0.?3.:2.);
 vec2 uv=vec2(enclosure?fract(st.x):abs(st.x),st.y);
 vec2 m=.5-abs(uv-.5);
 float px=clamp(fwidth(st.x),.001,.12);
 float trimWidth=enclosure?.032:.03;
 float bars=abs(fract(uv.x*width+.5)-.5);
 float lower=step(.638,fract(salt*12.67));
 float transom=mix(1.,abs(uv.y-.724)*1.44,lower);
 float edge=min(min(m.y,m.x),min(transom,bars*(enclosure?1.:.77)));
 vec3 reflected=reflectCity(ray,n);
 float fresnel=pow(1.-abs(dot(ray,n)),2.);
 vec3 room=vec3(.143,.153,.158)*(.77+.63*salt);
 vec2 shift=uv+.115*vec2(dot(ray,vec3(n.z,0.,-n.x)),-ray.y);
 float lit=night*step(.615,fract(salt*11.1));
 if(d<93.)room=mix(room,.51*interiorPhoto(uv,ray,n,salt<.57?4.:5.),.5);
 // Recessed textile curtains with uneven spacing, a gap and soft folds.
 float drape=shift.x+.023*sin(shift.y*2.7+salt*13.);
 float fold=.767+.21*sin(drape*61.+sin(drape*32.));
 float amount=.083+.3*fract(salt*6.37);
 float cover=smoothstep(.495-amount,.515-amount,abs(drape-.5));
 vec3 cloth=mix(vec3(.66,.65,.59),vec3(.46,.57,.6),fract(salt*4.))*fold;
 float blinds=smoothstep(.4+.44*fract(salt*5.),.426+.44*fract(salt*5.),shift.y)*step(.81,salt);
 cloth+=blinds*(.13+.035*sin(uv.y*135.));
 room=mix(room,cloth,max(cover*step(.247,salt),blinds)*.77);
 room=mix(room*(.32+.67*day),vec3(.968,.793,.591)*(.41+room*.84),lit);
 vec3 glass=mix(room,reflected*vec3(.874,.932,.96),(.423+.27*fresnel-.109*salt)*(1.-lit*.86));
 glass*=.65+.35*smoothstep(.016,.14,m.y);
 glass+=sunColor*sh*.355*pow(max(0.,dot(reflect(ray,n),sunDir)),182.);
 vec3 frame=enclosure?albedo*2.12:mix(vec3(.572,.499,.399),vec3(.923,.91,.856),smoothstep(.052,.272,salt));
 frame=light(frame,n,sh);
 return mix(frame,glass,smoothstep(trimWidth-px*.74,trimWidth+px*.74,edge));
}
float arch(vec2 uv) {
 vec2 p=vec2((uv.x-.5)*2.,max(uv.y-.62,0.)/.38);
 return length(p);
}
${openwork}
void main(){
 ${latticeTest}
 vec3 toEye=cameraPosition-wp;
 float d=length(toEye);
 vec3 ray=-toEye/d;
 vec3 n=normalize(norm);
 if(dot(n,ray)>0.)n=-n;
 float sh=shadow(wp,n);
 vec3 base=albedo;
 vec3 c;
 vec2 wall=vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
 vec2 coord=abs(n.y)>.65?wp.xz:wall;
 bool leaf=kind>=12&&kind<=14;
 if(kind==49){
   c=mix(light(base,n,sh),horizon,.06+.36*smoothstep(22.,130.,d));
 }else if(kind==47){
   vec2 point=wp.xz*4.86;
   vec2 cell=floor(point);
   float k=seed(cell);
   float d1=length(fract(point)-.5+.24*(vec2(k,seed(cell+4.))-.5));
   vec3 bloom=mix(vec3(.92,.28,.138),vec3(.95,.645,.11),step(.46,k));
   vec3 green=vec3(.28,.384,.148)*(.62+.42*seed(floor(point*3.)));
   c=light(mix(green,bloom,(1.-smoothstep(.19,.42,d1))*step(.19,k)),n,sh);
 }else if(kind==46){
   vec3 oxidised=mix(base,vec3(.195,.256,.218),smoothstep(.31,.67,tx(3,coord*.67).r)*.56);
   float bronzeSpec=pow(sat(dot(normalize(sunDir-ray),n)),16.)*.41;
   c=light(oxidised,n,sh)+sunColor*bronzeSpec*sh+vec3(.046,.052,.059)*pow(1.-abs(dot(n,ray)),2.);
 }else if(kind==21){
   vec4 blade=texture(tiles,vec3(st,28.));
   if(blade.a<.364)discard;
   float t=fract(st.y*4.);
   vec3 tint=vec3(.307,.367,.133)+vec3(.033,.039,.025)*sin(wp.x*.74+wp.z*.92);
   vec3 roots=blade.rgb/max(.236,blade.a);
   vec3 tip=pow(roots,vec3(.817,.783,.93))*albedo*(1.038+.126*t);
   base=mix(tint,tip,.361+.589*smoothstep(.04,.65,t));
   float shadowFill=.94+.112*t;
   c=base*(ambient*.977+sunColor*(.61+.221*sat(dot(ray,sunDir)))*sh)*shadowFill;
 }else if(kind==82){
   vec2 rim=abs(st-.5);
   float outer=max(rim.x*.967,rim.y);
   float iron=step(.437,outer);
   float t=st.y*9.56;
   float fade=1.-smoothstep(.26,.64,fwidth(t));
   float slats=1.-smoothstep(.172,.669,fract(t));
   vec3 col=base*mix(.768,.47+slats*.789,fade);
   col=mix(col,base*1.168,iron);
   col*=1.-.66*smoothstep(.439,.494,outer);
   c=light(col,n,sh);
 }else if(kind==33){
   vec2 v=st-.5;
   float t=length(v);
   float slats=cos(atan(v.y,v.x)*8.+t*3.);
   float grill=step(.51,cos(t*122.))*.24+step(.91,cos(atan(v.y,v.x)*6.))*.17;
   if(t<.49)base*=t<.086?.57:.27+.136*slats+grill;
   c=light(base,n,sh);
 }else if(kind==45){
   vec2 v=st-.5;
   float t=length(v);
   if(t>.5)discard;
   float angle=atan(v.y,v.x);
   float hub=step(.51,cos(angle*7.));
   vec3 col=mix(vec3(.107,.112,.12),vec3(.785,.8,.812),step(t,.34));
   if(t>.094&&t<.29)col*=.24+.76*hub;
   if(t<.076)col*=.6;
   if(t>.38)col*=.85+.22*cos(t*115.);
   c=light(col,n,sh);
 ${metalPanel}
 }else if(kind==103){
   vec2 co=abs(n.y)>.65?wp.xz:vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
   float tone=tx(6,co*.712).g;
   vec4 branch=texture(tiles,vec3(co*.731,25.));
   vec3 clipped=branch.rgb/max(.32,branch.a);
   c=light(mix(base*(.57+1.23*tone),clipped*vec3(.92,.93,.68),smoothstep(.15,.83,branch.a)*.713),n,sh);
 }else if(kind==44){
   float band=step(abs(st.y-.5),.31);
   vec2 glyph=fract(st*vec2(8.,1.))-.5;
   float pattern=step(.083,abs(glyph.x))*step(abs(glyph.x),.28);
   c=light(base*(1.-.86*pattern*band),n,sh);
 }else if(kind>=35&&kind<=42||kind==104){
   vec4 cluster=texture(tiles,vec3(st,float(kind==104?(textureSize(tiles,0).z>40?80:30):kind-15)));
   if(cluster.a<.32)discard;
   base*=cluster.rgb/max(.33,cluster.a);
   float scatter=sat(dot(sunDir,ray));
   c=base*(ambient*.84+sunColor*(.48+.17*abs(dot(n,sunDir))+.28*scatter*scatter)*sh);
 }else if(leaf){
   vec4 sampleLeaf=texture(tiles,vec3(st,float(kind)));
   if(sampleLeaf.a<.405)discard;
   base*=sampleLeaf.rgb*1.185/max(.401,sampleLeaf.a);
   float scatter=sat(dot(sunDir,ray));
   float l=.56+.31*abs(dot(n,sunDir))+.27*scatter*scatter;
   c=base*(ambient*.84+sunColor*l*sh);
 }else if(kind==88){
   vec2 panelUV=vec2(st.x*2.,st.y);
   float trim=max(stripeEdge(panelUV.x,.018),stripeEdge(panelUV.y,.0123));
   float opaque=1.-smoothstep(.128,.152,fract(st.y));
   float variation=seed(floor(panelUV));
   vec3 tint=mix(vec3(.71,.828,.857),vec3(.923,.925,.91),variation);
   float rim=1.-abs(dot(n,ray));
   vec3 clear=reflectCity(ray,n)*tint;
   vec3 glass=vec3(.113,.149,.164)*(.6+.84*day);
   if(d<48.)glass=mix(glass,interiorPhoto(fract(panelUV),ray,n,1.)*.414,.394);
   c=mix(glass,clear,.572+.342*rim*rim);
   c+=sunColor*sh*pow(sat(dot(reflect(ray,n),sunDir)),97.)*.655;
   c=mix(c,light(vec3(.196,.227,.232),n,sh),opaque*.678);
   c=mix(c,light(vec3(.424,.457,.475),n,sh),trim);
 }else if(kind==109){
   vec3 refl=reflectCity(ray,n);
   float view=clamp(abs(dot(n,ray)),.0,1.);
   float side=dot(ray,vec3(n.z,0.,-n.x));
   float roll=(st.x+.086*side/max(.371,view))*43.982;
   float fold=(.72*sin(roll)+.28*sin(roll*2.+1.43))*(1.-smoothstep(.321,1.96,fwidth(roll)));
   float edge=.5-max(abs(st.x-.5),abs(st.y-.5));
   float inset=smoothstep(.0,.11,edge);
   vec3 drape=base*(.54+.43*st.y+fold*.123);
   vec3 behind=drape*(ambient+sunColor*.264*sh)+vec3(.895,.632,.334)*night*(.66+.16*fold);
   c=mix(behind*(.531+.469*inset),refl,.419+.481*pow(1.-view,3.));
   c+=sunColor*sh*pow(max(0.,dot(reflect(ray,n),sunDir)),106.)*.571;
   vec2 glassEdge=vec2(abs(fract(st.x*4.+.5)-.5),abs(st.y-.762));
   vec2 px=max(vec2(.0001),fwidth(st)*vec2(2.42,.605));
   vec2 bars=vec2(.016,.004);
   vec2 frame=1.-smoothstep(bars-px,bars+px,glassEdge);
   frame*=min(vec2(1.),.88*bars/px);
   c=mix(c,light(vec3(.527,.519,.473),n,sh),max(frame.x,frame.y));

 }else if(kind==6||kind==11){
   vec3 refl=reflectCity(ray,n);
   float f=pow(1.-abs(dot(n,ray)),2.);
   c=mix(base*(.24+.38*day),refl,(kind==11?.39:.51)+.38*f);
   c+=sunColor*sh*pow(max(0.,dot(reflect(ray,n),sunDir)),140.)*.75;
 }else if(kind==8){
   // A shared frame of reference behind all panes and door glazing.
   float roomID=floor(albedo.r*255.+.5)-1.;
   bool specified=roomID>=0.&&roomID<9.;
   if(!specified)roomID=mod(roomID,4.);
   float width=specified?albedo.b*15.9375:2.2;
   float off=roomID==0.?.72:roomID==1.?.53:roomID==2.?.47:roomID==3.?.77:.50;
   float scale=roomID>=6.?7.2:5.72;
   vec2 ac=vec2(dot(ray,vec3(n.z,0.,-n.x)),ray.y);
   vec2 par=vec2((st.x-.5)*width,(st.y-.48)*2.65)/scale;
   vec3 local=normalize(vec3(ac+par,max(-dot(ray,n),.14)));
   vec2 uv=vec2(atan(local.x,local.z)*.15915494+off+(albedo.g-.5)*.081,.5+asin(local.y)*.31831);
   vec3 interior=texture(rooms,vec3(uv,roomID)).rgb;
   interior*=roomID>=6.?vec3(.476,.492,.508):vec3(.69,.66,.62);
   interior+=vec3(.026,.017,.007);
   float rim=1.-abs(dot(ray,n));
   float shadowAtTop=smoothstep(.82,1.,st.y);
   interior*=1.-.55*shadowAtTop;
   vec3 reflected=reflectCity(ray,n);
   c=mix(interior*(1.+night*.49),reflected*vec3(.87,.971,1.),(.34+.51*rim*rim)*(.87+day*.13));
   c+=sunColor*sh*pow(max(0.,dot(reflect(ray,n),sunDir)),115.)*.74;
   c+=night*vec3(.098,.057,.024);
 }else if(kind==53||kind==54){
   float salt=fract(albedo.r*6.37+albedo.g*12.51+albedo.b*4.77);
   c=residentialPane(ray,n,sh,salt,d);
 }else if(kind==7||kind==30){
   if(kind==30&&arch(st)>1.)discard;
   float salt=fract(albedo.r*6.37+albedo.g*12.51+albedo.b*4.77);
   c=windowPane(st,ray,n,sh,salt,.037);
 }else if(kind==9||kind==31){
   vec4 a=texture(writing,st);
   if(a.a<.24) discard;
   c=light(a.rgb,n,sh);
   c+=a.rgb*night*.76;
 }else if(kind==23){
   vec2 f=fract(st);
   vec2 margin=min(f,1.-f);
   float limit=min(margin.x/.235,margin.y/.195);
   float salt=seed(floor(st)+floor(wp.xz*.015));
   c=light(base,n,sh);
   if(limit>1.){
     c=mix(vec3(.16,.208,.24)+salt*.14,vec3(.91,.70,.41),night*step(.67,salt));
     if(limit<1.135||abs(f.x-.5)<.018)c=light(vec3(.82),n,sh);
   }
 }else{
   if(kind==51||kind==52){
     base=panelFinish(base,coord,d);
     texturedRelief(base,n,38,coord*.40,d,.77);
     base=plasterAge(base,coord,n,d,.441);
   }
   if(kind>=71&&kind<=76)base=streetSurface(base,coord,n,d);
   if(kind==70){
     vec2 uv=coord*.647;
     float scuffs=tx(3,uv).r;
     float chips=tx(7,coord*vec2(.73,.38)).g;
     float weather=1.-smoothstep(.0,.229,st.y);
     float rust=smoothstep(.454,.551,chips+.17*weather-.37*scuffs);
     base=mix(base*(.763+.513*scuffs),vec3(.373,.214,.139),rust*.713);
     base*=.762+.238*smoothstep(.018,.19,min(st.y,1.-st.y));
     texturedRelief(base,n,41,uv,d,.492);
   }
   if(kind==91){
     float knot=seed(floor(wp.xz*1.35));
     float mud=tx(10,coord*.531).g;
     if(microDetail>.1){
       vec3 board=tx(54,st);
       base=mix(base,board*vec3(.817,.757,.727),.79);
     }
     base*=.689+knot*.073+mud*.355;
     base*=1.-.273*rain;
   }
   if(kind==94){
     vec2 lawn=wp.xz*.472;
     vec3 field=tx(6,lawn)*vec3(.864,1.064,.842);
     base=mix(base,field,.847)*(.957+.207*tx(10,lawn*.42).r);
   }
   if(kind==93)base=waterStains(base,coord,n,d);
${fountainPaving}
   if(kind==110){
     vec2 grid=coord*vec2(4.767,.786);
     float cut=max(stripeEdge(grid.x,.012),stripeEdge(grid.y,.007));
     float streak=tx(3,coord*vec2(.676,.115)).g;
     base*=.851+.249*streak+.062*seed(floor(grid));
     base=plasterAge(base,coord,n,d,.318);
     base*=1.-.259*cut;
     texturedRelief(base,n,41,coord*.79,d,.46);
   }
   if(kind==95){
     vec3 rinsed=waterStains(base,coord,n,d);
     float foot=1.-smoothstep(3.43,4.23,wp.y);
     base=mix(base,rinsed,.314+.194*foot);
     base*=.906+.198*tx(7,coord*1.14).g-.115*foot;
   }
   if(kind==92){
     float rust=tx(18,coord*1.711).r;
     base*=.542+.725*rust;
     base=mix(base,base*vec3(1.243,.722,.504),smoothstep(.543,.787,rust));
   }
   if(kind==79)base=garageGate(base,coord,n,d);
   if(kind==80)base=tarPaper(base,coord,n,d);
   if(kind==81)base=concreteBlocks(base,coord,n,d);
   if(kind==78){
     vec2 uv=wp.xz*.54;
     float furrow=sin(st.x*14.+tx(10,uv*1.7).g);
     vec3 soil=tx(9,uv)*vec3(.817,.738,.704);
     base=mix(base,soil,.714)*(.817+.28*tx(7,uv).r+.13*furrow);
     texturedRelief(base,n,32,uv,d,1.105);
     if(rain>.0)base*=.63;
   }
   if(kind==101){
     float seeds=tx(10,coord*.739).g;
     base*=.608+.673*seeds+.336*tx(3,coord*.422).g;
     base+=vec3(.132,.117,.11)*smoothstep(.76,.863,seeds);
     texturedRelief(base,n,41,coord*.43,d,.267);
   }
   if(kind==105){
     vec2 rock=coord+wp.y*vec2(.332,-.771);
     vec3 granules=tx(10,rock*2.381);
     vec3 veins=tx(18,rock*.711);
     float vein=abs(sin(rock.x*28.3+14.2*rock.y+veins.b*6.43));
     float lichen=smoothstep(.417,.64,.675*veins.r+.473*granules.b)*.316;
     base*=.43+.428*granules.g+.399*veins.g+.187*smoothstep(.731,.917,vein);
     base=mix(base,vec3(.317,.337,.181),lichen);
     n=normalize(n+(granules-.54)*.28);
   }
   if(kind==61)base=paintedCourse(base,coord,n,d);
   if(kind==56||kind==57||kind==58||kind==62)base=timber(base,coord,n,d);
   if(kind==59||kind==60||kind==63||kind==64)base=corrugated(base,coord,n,d);
   if(kind==55){
     float t=st.y*7.;
     float ridge=1.-smoothstep(.035,.117+fwidth(t),min(fract(t),1.-fract(t)));
     base*=mix(vec3(.937),tx(3,coord*.38)*vec3(2.42,2.63,2.86),.44);
     base*=1.-.246*ridge*(1.-smoothstep(.3,1.,fwidth(t)));
   }
   if(kind==1||kind==100||kind==16||kind==24||kind==2||(kind>=83&&kind<=90&&kind!=88))base=exterior(base,coord,n,d);
   if(kind==3||kind==22)base*=tx(kind==3?3:7,coord*.26)*(kind==3?vec3(2.42,2.63,2.87):vec3(2.75,2.75,2.97));
   if(kind==3)texturedRelief(base,n,41,coord*.26,d,.927);
   if(kind==59||kind==63||kind==64)base*=.963;
   if(kind==4||kind==19||kind==32){
     float rib=abs(fract((coord.x+coord.y*.35)*2.12)-.5);
     base*=mix(vec3(1.),tx(3,coord*.18)*vec3(2.46,2.67,2.9),.63);
     base*=1.-.15*smoothstep(.45,.5,rib)*(1.-smoothstep(45.,160.,d));
   }
   if(kind==5){
     vec3 bark=tx(5,vec2(st.x*2.,wp.y*.75));
     base*=bark*1.58;
   }
   if(kind>=113&&kind<=116){
     float bars=kind==113?6.213:4.765;
     vec3 tangent=vec3(n.z,0.,-n.x);
     float stain=tx(18,st*vec2(1.33,.463)).g;
     if(kind==115){
       vec2 uv=st*vec2(2.31,.682);
       base*=tx(3,uv)*vec3(2.235,2.4,2.684);
       base*=.737+.45*seed(vec2(floor(st.x*7.716),6.112));
     }else{
       float bell=1.-smoothstep(.064,.387,fwidth(st.x*bars));
       n=normalize(n+tangent*(fract(st.x*bars+.5)-.5)*5.339*bell);
       float rust=smoothstep(.552,.718,stain+.083*(1.-smoothstep(.0,.68,st.y)));
       base=mix(base*(.708+.637*stain),vec3(.351,.233,.158),rust*.641);
     }
   }
   if(kind==28||kind==34){
     base*=tx(3,coord*.26)*vec3(2.42,2.61,2.87);
     base*=1.-.28*smoothstep(.41,.5,abs(fract((kind==28?coord.y:coord.x)*4.5)-.5));
   }
   if(kind==21||kind==29){
     if(abs(st.x-.5)>.49*(1.-st.y*.88))discard;
   }
   if(rain>.0){
     if(kind==79||kind==80||kind==81||kind==61||kind==71||kind==72||kind==75||kind==76||kind==3){
       float splash=tx(3,coord*.353).r;
       float film=smoothstep(.22,.528,splash+.156*max(.0,n.y));
       base*=mix(vec3(.948),vec3(.584,.598,.613),film);
     }else if(kind==1||kind==2||kind==24||kind==16||kind>=83&&kind<=90){
       float damp=tx(3,coord*vec2(.304,.062)).r;
       base*=.98-.153*smoothstep(.438,.63,damp);
     }
   }
   c=light(base,n,sh);
   if(kind==59||kind==63||kind==64){
     float f=pow(1.-abs(dot(n,ray)),4.);
     c+=horizon*(.034+.126*f)*day;
     c+=sh*.191*sunColor*pow(max(0.,dot(reflect(ray,n),sunDir)),33.);
   }
   if(kind==101){
     vec3 reflectRay=reflect(ray,n);
     float fres=1.-abs(dot(n,ray));
     c=mix(c,skySample(reflectRay),(.071+.283*fres*fres)*(.691+.273*sh+.39*rain));
     c+=sunColor*sh*.637*pow(max(.0,dot(reflectRay,sunDir)),71.);
   }
   if(kind==79){
     c+=.041*skySample(reflect(ray,n))*day;
     c+=sunColor*sh*.158*pow(sat(dot(reflect(ray,n),sunDir)),13.);
   }
   if(kind==92){
     c+=skySample(reflect(ray,n))*(.046+.083*rain);
     c+=sh*sunColor*pow(sat(dot(reflect(ray,n),sunDir)),13.)*.104;
   }
   if(kind==43||kind==10||kind==18||kind==25||kind==70){
     float cosT=1.-abs(dot(n,ray));
     vec3 refl=reflectCity(ray,n);
     float fres=cosT*cosT;
     c=mix(c,refl,(kind==10?.35:kind==25?.18:kind==43?.192:kind==70?.072:.085)+.31*fres);
     c+=sh*sunColor*pow(max(0.,dot(reflect(ray,n),sunDir)),kind==18?65.:32.)*1.4;
   }
   if(kind>=117&&kind<=124)c=junctionLight(kind,c);
   if(kind==15)c+=base*(.37+night*.79);
   if(night>.5&&(kind==1||kind==83||kind==100)){
     float falloff=smoothstep(.71,.99,st.y/max(1.,ceil(st.y)))*.06;
     c+=albedo*falloff*vec3(1.,.61,.39);
   }
   if(kind==17)c=base;
 }
 if(glazing())c=glassWear(c,ray,n,sh,d);
 gl_FragColor=vec4(finishColor(c,ray,d),1.);
}`
export const skyVert=`
varying vec3 dir;
void main(){
 // One screen-aligned plane avoids w=0 seams on cuboid edges, including
 // when the camera is exactly level and looking along a diagonal.
 vec2 scale=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
 dir=vec3(position.xy/scale,-1.)*mat3(viewMatrix);
 gl_Position=vec4(position.xy,1.,1.);
}`
export const skyFrag=common+`
varying vec3 dir;
void main(){
 vec3 r=normalize(dir);
 vec3 col=skySample(r);
 if(night>.5&&r.y>.1){
   float stars=step(.998,seed(floor(r.xz/(r.y+.5)*400.)));
   col+=stars*smoothstep(.1,.6,r.y)*.33;
 }
 gl_FragColor=vec4(col,1.);
}`
export const groundFrag=common+`
uniform sampler2D layoutTex;
uniform sampler2D aoTex;
uniform float wetTile;
uniform sampler2D mirrorTex;
uniform mat4 mirrorVP;
uniform float mirrorOn,mirrorLevel,waterClass;
// The tilted derivative of the short spectrum vanishes most quickly toward
// the horizon. Bias sampling by under one level and reserve its remaining
// energy for fine glints. The tangents return to the same world basis.
vec3 windMap(vec2 uv,float bias){
 return texture(tiles,vec3(uv,79.),bias).rgb;
}
vec3 waterWaves(vec2 p,float t,float fade){
 if(microDetail<.1){
   vec3 wind=texture(tiles,vec3(p/11.681+vec2(.048,-.061)*t,29.),-.75).rgb;
   vec2 curl=texture(tiles,vec3(p.yx/5.157+vec2(.077,.037)*t,29.),-.73).rg;
   return vec3((wind.rg-.5)*.351+(curl.yx-.5)*.297,wind.b);
 }
 mat2 rot=mat2(.462,-.887,.887,.462);
 vec2 a=p/11.681,b=rot*(p/5.157);
 vec3 wind=windMap(a+vec2(.048,-.061)*t,-.7);
 vec3 curl=windMap(b+vec2(.077,.037)*t,-.71);
 vec2 broad=windMap(vec2(p.y,-p.x)/26.01+vec2(.034,.016)*t,-.5).rg;
 vec2 slope=(wind.rg-.5)*.303+(curl.rg-.5)*rot*.256+vec2(-broad.g+.5,broad.r-.5)*.141;
 if(fade>.0){
   vec2 capillary=windMap(p.yx*.622+vec2(.081,.144)*t+wind.rg*.011,-.457).rg;
   slope+=vec2(capillary.y-.5,capillary.x-.5)*.315*fade;
 }
 return vec3(slope,wind.b*.67+curl.b*.33);
}
vec3 river(vec3 ray,float d){
 vec2 p=wp.xz;
 float t=time*.696;
 float f=1.-smoothstep(42.,237.,d);
 vec3 wave=waterWaves(p,t,f);
 float wide=step(4.5,waterClass);
 float channel=smoothstep(2.4,3.,waterClass)*(1.-wide);
 float salt=1.-channel;
 vec2 slope=wave.xy*(.724+.276*f)*(.618+.376*wide+.156*channel)*(1.+rain*.279);
 float w=wave.z+.21;
 vec3 n=normalize(vec3(slope.x*.846,1.,slope.y*1.12));
 vec3 r=reflect(ray,n);
 vec3 skyCol=skySample(r);
 float view=sat(-dot(ray,n));
 float fres=pow(1.-view,3.54);
 vec2 drift=tx(18,p*.0044+t*.0031).rg+tx(10,p*.0115-t*.0032).rg;
 float swell=sin(p.x*.377+sin(p.y*.17-t)+1.2*sin(p.x*.036)+t*.91+drift.x*12.);
 float chop=sin(p.y*.817+p.x*.35-sin(p.x*.047)*2.1+t*1.83+drift.y*18.);
 skyCol=mix(skyCol,mix(vec3(.542,.621,.656)*(.21+.79*day),horizon,.42),
     .161+smoothstep(80.,487.,d)*.35);
 vec3 deep=mix(vec3(.139,.252,.221),vec3(.247,.269,.211),wide*.821+.071*salt)*(.21+.79*day);
 deep+=vec3(.015,.017,.012)*(.54*swell+.48*chop)*day*(1.-smoothstep(54.,310.,d));
 deep*=.912+.26*tx(3,p*.006).g;
 vec3 c=mix(deep,skyCol,.124+.514*fres);
 if(mirrorOn>.5){
   vec4 clip=mirrorVP*vec4(wp.x,mirrorLevel,wp.z,1.);
   vec2 uv=clip.xy/max(.01,clip.w)*.5+.5;
   vec2 ripple=vec2(dot(slope,vec2(.71,-.4)),dot(slope,vec2(.49,.81)));
   uv+=ripple*vec2(.041,.122)*(.591+1.26*f);
   uv.y+=.00124*chop+.00194*swell;
   vec2 edge=min(uv,1.-uv);
   vec4 sampleMirror=texture(mirrorTex,uv);
   float weight=smoothstep(.002,.027,min(edge.x,edge.y))*step(.01,clip.w);
   weight*=1.-smoothstep(.42,1.57,abs(wp.y-mirrorLevel));
   vec3 tint=sampleMirror.rgb/max(.2,sampleMirror.a);
   c=mix(c,mix(deep,tint,.448+.487*fres),sampleMirror.a*weight*(.693+.298*fres));
 }
 float glare=max(0.,dot(r,sunDir));
 float rough=.05+.06*(1.-f)+.011*rain;
 float shape=1.+(1.-glare)/(rough*rough);
 c+=sunColor*(1.832/(shape*shape)+.117*pow(glare,21.));
 float sparkle=smoothstep(.71,1.163,.54*swell+.457*chop+.226*w);
 c+=vec3(.047,.054,.062)*sparkle*day*(1.-smoothstep(87.,204.,d));
 c+=.091*clamp(w-.703,-.25,.25);
 return c;
}
`+groundFinish
export const farFrag=common+ridgeLight+`
void main(){
 vec3 r=wp-cameraPosition;
 if(dot(r.xz,r.xz)<nearRadius*nearRadius)discard;
 float d=length(r);
 r/=d;
 gl_FragColor=vec4(finishColor(ridgeLight(r,d),r,0.),1.);
}`

export const riverFrag=common+groundFrag.slice(common.length,groundFrag.indexOf('void main()'))+distantWater+`
uniform float nearRadius;
void main(){
 vec3 r=wp-cameraPosition;float d=length(r);r/=d;
 if(kind==23&&d<nearRadius*.864)discard;
 vec3 c=distantWater(r,d);
 if(d<431.)c=mix(river(r,d),c,smoothstep(236.,431.,d));
 if(kind==112){
   float ripple=tx(18,wp.xz*.658+time*.027).r;
   float fres=smoothstep(.03,.93,-r.y);
   vec3 blue=vec3(.195,.411,.403)*(.149+.846*day);
   c=mix(c,blue,.12+.46*fres)*(.894+.21*ripple);
   c+=.079*smoothstep(.472,.512,ripple)*day;
 }
 if(kind==102){
   vec2 radial=wp.xz-vec2(-1266.4,-188.7);
   float rim=length(radial);
   float occlusion=smoothstep(.86,1.82,rim)*(1.-smoothstep(5.394,6.23,rim));
   c=mix(c,vec3(.122,.198,.181)*(.22+.78*day),.285+.202*abs(r.y))*(.701+.296*occlusion);
   c+=.016*day*sin(13.71*rim-2.85*time+3.3*tx(3,wp.xz*.155).g);
 }
 float reach=mix(.18,.117,smoothstep(285.,1380.,d));
 gl_FragColor=vec4(finishColor(c,r,d*reach),1.);
}`

export const horizonFrag=common+`
void main(){
 vec3 r=wp-cameraPosition;
 float d=length(r);
 vec3 n=normalize(norm);
 vec3 c=albedo;
 vec3 lights=vec3(0.);
 float ao=1.;
 if(kind==23||kind==108){
   float bottom=smoothstep(-.16,1.336,st.y);
   ao=.483+.489*bottom;
   c*=.93+.126*tx(3,wp.xz*.05+.033*wp.y).r;
   if(kind==23){
     vec2 f=abs(fract(st)-.5);
     vec2 footprint=fwidth(st);
     vec2 spread=clamp(.467*footprint+.025,vec2(.021),vec2(.49));
     vec2 edge=vec2(.231,.283);
     vec2 opening=1.-smoothstep(edge-spread,edge+spread,f);
     float pane=opening.x*opening.y;
     float fine=1.-smoothstep(.231,1.153,max(footprint.x,footprint.y));
     pane=mix(.245,pane,fine)*step(.0,st.y);
     float salt=seed(floor(st)+floor(wp.xz*.011));
     vec3 glass=vec3(.183,.214,.253)+mix(.097,salt*.184,fine);
     c=mix(c,glass,pane);
     lights=vec3(.944,.718,.319)*mix(.211,step(.769,salt),fine)*night*pane;
   }
 }else{
   vec3 grains=tx(4,wp.xz*.071);
   c*=.776+.283*grains.r+.107*grains.g;
 }
 vec3 l=light(c,n,.852)*ao+lights;
 gl_FragColor=vec4(finishColor(l,r/d,d),1.);
}`

// Transmissive glazing used on freestanding street furniture. All glass in a
// block shares one transparent draw, skipped by the depth and mirror passes.
export const paneFrag=common+`
// Integral of a strip [a,b] over the pixel, in metres across a rail.
float ribbon(float x,float w,float a,float b){
 return max(.0,min(x+.5*w,b)-max(x-.5*w,a))/w;
}
void main(){
  vec3 r=wp-cameraPosition;
  float d=length(r);
  r/=max(.001,d);
  vec3 n=normalize(norm);
  if(dot(n,r)>0.)n=-n;
  if(kind==48){
    float px=max(.001,fwidth(st.y));
    float stone=tx(18,wp.xz*1.214).g;
    float flaw=tx(7,wp.xz*.728).g;
    float rough=(stone-.573)*.073+(flaw-.463)*.131;
    float x=st.y;
    float border=ribbon(x,px,-.143+rough,.121-rough);
    float lip=ribbon(x,px,-.064,.061);
    float groove=ribbon(x,px,-.042,-.010);
    float head=ribbon(x,px,-.008,.052);
    float combined=.316*border+.626*lip+.058*groove;
    float fade=(1.-smoothstep(.616,2.38,px))*(1.-smoothstep(44.,121.,d));
    if(combined*fade<.005)discard;
    float metal=head/max(.005,lip);
    float cut=groove/max(.005,combined);
    float seam=1.-smoothstep(.004,.012+.35*fwidth(st.x),abs(fract(st.x/12.5+.5)-.5)*12.5);
    vec3 ballast=mix(vec3(.128,.102,.083),vec3(.244,.209,.179),stone);
    vec3 steel=mix(vec3(.224,.211,.204),vec3(.374,.373,.368),flaw);
    vec3 rail=mix(ballast,steel,metal);
    rail*=1.-.78*cut-.28*seam;
    float sh=shadow(wp,n);
    vec3 c=light(rail,n,sh);
    vec3 refl=reflect(r,n);
    float sheen=(.039+.11*rain)*pow(1.-sat(-dot(n,r)),2.);
    c=mix(c,skySample(refl),sheen*metal);
    c+=metal*sunColor*sh*pow(sat(dot(refl,sunDir)),135.)*.74;
    gl_FragColor=vec4(finishColor(c,r,d),combined*fade);
    return;
  }
${fountainWater}
  bool canopy=albedo.r>.8;
  vec2 coord=canopy?wp.xz:vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
  float dust=tx(3,coord*.52).r;
  float drip=tx(7,coord*vec2(.73,.137)).g;
  float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
  float frost=1.-smoothstep(.0,.034+.03*drip,edge);
  float grime=(1.-smoothstep(.47,.67,drip+frost*.24))*.31+max(0.,dust-.39);
  float glint=pow(1.-sat(-dot(n,r)),3.9);
  vec3 refl=reflect(r,n);
  float sh=shadow(wp,n);
  vec3 tint=light(albedo,n,sh);
  vec3 c=mix(skySample(refl),tint,canopy?.68:.27+grime+.2*frost);
  c=mix(c,vec3(.39,.379,.32)*day,.273*grime);
  c+=sh*sunColor*pow(sat(dot(refl,sunDir)),135.)*1.77;
  float a=canopy?.83:.091+.27*grime+.142*frost+.41*glint+.073*(1.-st.y);
  gl_FragColor=vec4(finishColor(c,r,d),a);
}
`
