import {pavementAge,footAsphalt,edgeWeather,footMix} from './walk-wear.js'
import {plazaWalk} from './theatre-paving.js'
import {stoneSetts} from './memorial-metal.js'
import {redWalk} from './brick-walk.js'
import {shallows,swash,wetSand,quayCut} from './shore-material.js'
import {paintDistance} from './paint.js'
import {afterRain,wetFinish} from './weather.js'
// All UVs are attached to the city grid, including at the boundary of a
// streamed tile. The derived relief layers are omitted in the economy tier.
export const groundFinish=paintDistance+footMix+`
float fleck(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(seed(a),seed(a+vec2(1.,0.)),f.x),
            mix(seed(a+vec2(0.,1.)),seed(a+vec2(1.)),f.x),f.y);
}
// Tangent normal slope, surface roughness and height/occlusion.
vec4 relief(int k,vec2 uv,vec2 axis){
 vec4 sample4=texture(tiles,vec3(uv,float(k)));
 vec2 q=(sample4.rg-.5)*1.292;
 return vec4(mat2(axis,vec2(-axis.y,axis.x))*q,sample4.b,sat((sample4.a-.507)*2.09));
}
#ifdef ROAD_GROUND
 ${shallows}
#endif
void main(){
 vec3 ray=wp-cameraPosition;
 float d=max(.001,length(ray)); ray/=d;
 vec3 n=normalize(norm);
 vec3 mask=texture(layoutTex,st).rgb;
 float road=mask.r;
 float sh=shadow(wp,n);
 vec4 groundSky=texture(aoTex,st);
 if(wetTile>.5){
 ${quayCut}
 if(mask.b>.84&&mask.g<.12&&mask.r<.1) {
   vec3 c=foreshore(river(ray,d),ray,d,groundSky.a*7.65);
   gl_FragColor=vec4(finishColor(c*(.7+.3*sh),ray,d*.18),1.);
   return;
 }
 }
 vec2 p=wp.xz;
 vec3 irradiance=groundSky.rgb;
 float ao=irradiance.r;
 float close=1.-smoothstep(15.,42.+18.*microDetail,d);
 bool fine=microDetail>.1&&close>.0;
 float coarse=tx(0,p*.045).r;
 float r=tx(3,p*.043).r;
 float mottling=tx(18,p*.249).g;
 vec2 tilted=mat2(.78,-.626,.626,.78)*p;
 vec2 pebbles=tilted*.827;
 vec3 fines=tx(10,pebbles);
 float grit=fines.r;
 float drift=fleck(p*.321+17.1);
 float patchNoise=fleck(p*.095);
 float fray=clamp(1.22*(grit-.676)+1.62*(coarse-.56)+.47*(drift-.5),-.53,.53);
 float lod=max(0.,log2(float(textureSize(layoutTex,0).x)*.0071));
 vec3 area=textureLod(layoutTex,st,lod).rgb;
 float concrete=mask.g;
 float edge=sat(1.78*(area.r+area.g));
 float wear=sat(.49*patchNoise+.41*drift+.53*(coarse-.423));
 vec3 base=vec3(.317);
 vec4 bumps=vec4(.0,.0,.879,.61);
 float gloss=0.,damp=0.;
 float well=(.8-albedo.b)*.1314433;
 if(road<.998&&concrete<.998){
   vec2 luv=(p+vec2(12288.,17408.))/vec2(28672.,32768.);
   vec3 landColor=texture(land,luv).rgb;
   float fertility=albedo.r;
   float woods=albedo.g;
   // Variable grass, old stems and exposed loam. Break up both the texture
   // grid and the rasterized trail shoulders at their natural scale.
   vec2 lawn=p*.337,fieldUV=tilted*.259;
   float clumps=smoothstep(.285,.74,.51*patchNoise+.36*drift+.166*fertility+fray*.27);
   vec3 grass=tx(6,lawn)*vec3(.841,1.076,.842);
   vec3 field=tx(11,fieldUV)*vec3(1.047,1.573,1.694);
   vec3 soil=tx(9,p*.327);
   base=mix(grass,field,clumps);
   base*=mix(vec3(1.05,.936,.915),vec3(.728,.879,.898),.327*fertility+.421*woods+.251*patchNoise);
   base*=.346+.47*grit+.499*r+.246*wear;
   float b=mask.b;
   // Distort only the dirt shoulder, never the positions of hard kerbs,
   // markings or the shoreline. Use world coordinates to hide tile edges.
   float blue=mix(b,area.b,.32*close);
   if(b<.779&&close>.0&&b+area.b>.17){
     vec2 jitter=vec2(drift+fray*.53,fleck(p*.76)+fray*.51)-.5;
     vec3 offset=texture(layoutTex,st+jitter*(.73/195.)*close).rgb;
     if(offset.r+offset.g<.13&&offset.b<.781)blue=mix(blue,offset.b,.61);
   }
   float trail=smoothstep(.081,.438,blue+fray*.367*close);
   float edgeDirt=smoothstep(.176,.933,edge+fray*.364)*(.197+.658*drift);
   float bald=(1.-smoothstep(.095,.58,fertility))*.59*smoothstep(.19,.835,wear);
   float compressed=sat(max(edgeDirt,max(bald,trail)));
   float gravel=smoothstep(.485,.543,b)*(1.-smoothstep(.566,.609,b));
   float sand=smoothstep(.636,.72,b)*(1.-smoothstep(.782,.804,b));
   // The tree-foot shadow field is painted by the same generator as
   // the trunks. Moss and last year's leaves soften the collar in shade.
   float rootZone=1.-smoothstep(.29,.571,ao+.203*(grit-.538)+.162*fray);
   float undertree=max(rootZone,smoothstep(.36,.88,woods)*smoothstep(.14,.79,wear+.213));
   if(microDetail>.1){
     vec3 duff=tx(47,p*.41)*vec3(.633,.749,.623);
     base=mix(base,duff,undertree*.551);
     if(rootZone>.01){
       vec3 earth=tx(49,tilted*.572)*vec3(.881,.735,.621);
       base=mix(base,mix(duff,earth,smoothstep(.198,.856,wear+.111)),rootZone*.823);
     }
     soil=mix(soil,tx(49,tilted*.38)*vec3(.816,.84,.83),.124+(.613-.381*woods)*drift);
   }
   vec3 dirt=soil*(.623+.62*wear+.126*grit)*vec3(1.012,.961,.909);
   dirt=mix(dirt,fines*vec3(.692,.623,.545),.161+.471*gravel+.082*edge);
   // Loose coarse aggregate and oxidised stone on unsealed gravel beds.
   vec2 bedUV=tilted*.674+vec2(.31,.17);
   if(gravel>.01){
     vec3 stone=fines*vec3(.69,.656,.643);
     if(microDetail>.1){
       vec3 coarseStone=tx(72,bedUV)*vec3(.981,1.017,1.093);
       stone=mix(coarseStone,tx(70,p*.23)*vec3(1.13,1.073,1.052),sat(.524*(wear-.109)));
     }
     stone=mix(stone,stone*vec3(1.099,.88,.681),smoothstep(.557,.869,drift)*.524);
     dirt=mix(dirt,stone*(.77+.441*grit),gravel*.947);
   }
   if(sand>.0){
     vec3 coast=tx(19,p*.36)*vec3(1.094,1.208,1.334);
     float tide=bankClimate.y*(1.-bankClimate.x*.716);
     coast=mix(coast,coast*vec3(.633,.63,.604),tide*.684);
     dirt=mix(dirt,coast*(.906+.162*drift+.18*(grit-.54)),sand);
   }
   float hard=smoothstep(.563,.618,blue+.047*(drift-.449))*(1.-smoothstep(.628,.702,blue));
   if(hard>.0){
     vec3 dust=vec3(.417,.389,.337)*(.331+.68*mottling+.43*grit+.151*drift);
     vec3 yard=mix(dust,landColor*1.07,smoothstep(42.,380.,d)*.79);
     dirt=mix(dirt,yard,hard*.827);
   }
   if(fine){
     const vec2 x=vec2(1.,0.);
     bumps=clumps>.5?relief(34,fieldUV,vec2(.78,.626)):relief(29,lawn,x);
     if(undertree>.39)bumps=mix(bumps,relief(48,p*.41,x),undertree);
     if(compressed>.028){
       vec4 path=sand>.5?relief(37,p*.36,x):relief(32,p*.327,x);
       if(sand<.5)path=mix(path,relief(50,tilted*.38,vec2(.78,.626)),.124+(.613-.381*woods)*drift);
       vec4 grains=relief(33,pebbles,vec2(.78,.626));
       path=mix(path,grains,.221+gravel*.379);
       if(gravel>.01){
         vec4 chips=relief(73,bedUV,vec2(.78,.626));
         chips.xy*=1.834;
         path=mix(path,chips,gravel*.934);
       }
       compressed=sat(compressed+(.44-bumps.w)*.52*compressed*(1.-compressed));
       bumps=mix(bumps,path,compressed);
     }
   }
   base=mix(base,dirt,compressed);
   base=mix(base,landColor*1.49,.674*smoothstep(118.,636.,d));
   damp=compressed*smoothstep(.696,.898,wear-.142*grit+.068);
   if(b>.675)damp*=.35;
   gloss=.064+.085*compressed;
 }
 if(concrete>.001&&road<.998){
   vec2 uv=vec2(dot(p,vec2(.744,-.668)),dot(p,vec2(.668,.744)));
   float idx=pavingCode(mask.b/max(concrete,.081),area,d);
   bool blacktop=idx>.137&&idx<.358;
   bool brick=idx>.358;
   vec2 angle=vec2(.744,-.668);
   vec3 walk;
   ${pavementAge}
   ${stoneSetts} ${redWalk} ${plazaWalk} if(blacktop){
     ${footAsphalt}
   }else if(idx>.939){
     // Rectangular pavers in alternating groups, aligned with the kerb.
     vec2 grid=uv/.281;
     vec2 pair=floor(grid);
     float orientation=mod(pair.x+pair.y,2.);
     vec2 axis=mix(vec2(1.,2.),vec2(2.,1.),orientation);
     vec2 k=grid*axis;
     vec2 tile=floor(k);
     vec2 q=fract(k)-.5;
     vec2 dist=(.5-abs(q))/axis;
     float s=min(dist.x,dist.y);
     float var1=seed(tile+pair*3.17);
     float var2=seed(pair);
     float warmth=smoothstep(.31,.82,var1*.537+var2*.288+drift*.22);
     vec3 tileColor=mix(vec3(.591,.534,.474),vec3(.56,.389,.326),warmth);
     float dye=tx(3,uv*.83).r,detail=tx(7,uv*1.593).r;
     tileColor*=(.833+.147*var1+.327*dye+.175*detail);
     float feather=clamp(.318*(fwidth(grid.x)+fwidth(grid.y)),.0008,.116);
     float seams=1.-smoothstep(.007-feather,.023+feather,s);
     float fade=1.-smoothstep(.033,.15,feather);
     walk=mix(tileColor,vec3(.22,.197,.167),seams*.57*fade);
     if(fine){
       vec2 ledge=sign(q)*vec2(1.-smoothstep(.009,.051,dist.x),1.-smoothstep(.009,.051,dist.y));
       vec2 slope=ledge*.328*fade;
       bumps=relief(41,uv*.83,angle);
       bumps.xy+=angle*slope.x+vec2(-angle.y,angle.x)*slope.y;
     }
   }else if(brick){
     bool square=idx>.762;
     vec2 grid=uv*(square?.396:idx>.618?.471:.374);
     if(microDetail>.1){
       grid=uv*.387;
       walk=tx(45,grid)*vec3(1.034,1.178,1.305);
       if(square)walk*=vec3(1.022,1.011,.984);
       if(fine)bumps=relief(46,grid,angle);
     }else{
       walk=tx(15,grid)*vec3(1.052,1.174,1.252);
       if(fine)bumps=relief(35,grid,angle);
     }
   }else{
     walk=tx(8,uv*.391)*vec3(1.063,1.089,1.138);
     if(fine)bumps=relief(31,uv*.391,angle);
   }
   ${edgeWeather}
   float verge=sat(1.-area.r-area.g);
   float dusty=smoothstep(.176,.591,verge+fray*.27)*(.353+.387*drift);
   walk*=.376+.428*r+.454*mottling+.198*wear+.158*grit;
   walk=mix(walk,fines*vec3(.619,.511,.373),dusty);
   base=mix(base,walk,concrete);
   damp=smoothstep(.687,.87,wear)*.62+.196*sedge;
   gloss=blacktop?.219:.314;
   if(rain>.0&&(radial||idx>.661&&idx<.697&&concrete>.45)){
     float joint=1.-smoothstep(.527,.646,bumps.w);
     damp=max(damp,.369*rain*joint);
     gloss+=.117*rain*(1.-joint);
   }
 }
 if(road>.001){
   vec2 angle=vec2(.8,-.6);
   vec2 uv=vec2(dot(p,angle),dot(p,vec2(.6,.8)));
   vec3 trafficPaint=markings(mask,d);
   float paint=trafficPaint.x,yellow=trafficPaint.y,code=trafficPaint.z;
   // Break up rasterised outlines with aggregate and loose grains. Keep the
   // centre of a repair aligned to the physical depression underneath it.
   float wearBand=smoothstep(.006,.19,code)*(1.-smoothstep(.64,.99,code));
   if(wearBand>.0&&fine&&d<21.){
     vec2 jitter=vec2(.831*(grit-.592)+.774*(mottling-.488),1.252*(coarse-.55)+.912*(grit-.672));
     vec3 brokenEdge=textureLod(layoutTex,st+jitter*.33/195.,.0).rgb;
     code=mix(code,brokenEdge.g,wearBand*.69*smoothstep(.87,.99,brokenEdge.r));
   }
   float rehabilitation=1.-smoothstep(.169,.432,area.g);
   float refurbishment=smoothstep(.031,.132,code)*(1.-smoothstep(.228,.389,code))*rehabilitation;
   float damage=smoothstep(.308,.438,code);
   float broken=smoothstep(.43,.861,code+fray*.251);
   vec2 large=uv*.149+vec2(.113*(patchNoise-.5),.05*(drift-.5));
   vec2 gritUV=tilted*.414;
   float cracks=sat(.61+damage*.311-refurbishment*.517+(wear-.49)*.865);
   vec3 asphalt=mix(tx(18,gritUV)*vec3(.603,.627,.687),tx(7,large)*vec3(.873,.876,.93),cracks);
   asphalt+=vec3(.066,.072,.077)*(mottling-.422);
   asphalt*=.358+.358*r+.294*coarse+.298*grit+.265*wear;
   asphalt*=1.-refurbishment*(.143+code*.49);
   vec3 tint=mix(vec3(.861,.843,.794),vec3(.949,.738,.242),yellow);
   float erosion=1.137-(.627-grit)*1.342-.313*r-.213*damage-.119*wear;
   asphalt=mix(asphalt,tint,paint*sat(erosion-.497*yellow));
   float lip=smoothstep(.12,.428,1.-area.r+fray*.166);
   asphalt=mix(asphalt,asphalt*vec3(.859,.737,.643)+fines*vec3(.253,.19,.132),lip*.411+damage*.244);
   if(damage>.0&&microDetail>.1){
     vec3 old=tx(51,p*.122)*vec3(.887,1.097,1.421);
     asphalt=mix(asphalt,old,damage*(.233+.276*wear));
   }
   float sunken=smoothstep(.002,.051,well);
   float ledge=smoothstep(.004,.016,well)*(1.-smoothstep(.017,.041,well));
   float rim=(1.-smoothstep(.012,.065,abs(code-.298)))*rehabilitation;
   float ragged=sat(.627+2.123*(grit-.63)+.906*(coarse-.556));
   float tear=max(sunken,broken);
   vec3 ballast=fines*vec3(.512,.524,.536);
   if(fine){
     vec4 raw=relief(30,large,angle);
     vec4 gravel=relief(33,pebbles,vec2(.78,.626));
     bumps=mix(relief(36,gritUV,vec2(.78,.626)),raw,cracks);
     if(damage>.0)bumps=mix(bumps,relief(52,p*.122,vec2(1.,0.)),damage*(.32+.34*wear));
     bumps=mix(bumps,gravel,.175+broken*.451);
     vec2 tarUV=tilted*.583;
     vec3 tar=tx(70,tarUV)*vec3(1.184,1.247,1.375);
     float bind=sat(.228+refurbishment*.424+damage*.14)*(1.-paint*.91);
     asphalt=mix(asphalt,tar*(.942-.137*refurbishment),bind*close);
     bumps=mix(bumps,relief(71,tarUV,vec2(.78,.626)),bind);
     if(tear>.0||well<-.001){
       vec2 looseUV=uv*.711;
       vec3 stones=tx(72,looseUV);
       vec4 loose=relief(73,looseUV,angle);
       float grain=smoothstep(.347,.754,stones.g+.16*drift);
       ballast=mix(tar*.875,stones*vec3(.921,.924,.963),.396+.582*grain);
       float chips=sat(tear*.918+smoothstep(.001,.01,-well)*.448);
       bumps=mix(bumps,loose,chips);
       asphalt*=1.-chips*(.071+.192*(1.-loose.w));
     }
     if(damage>.02||refurbishment>.02){
       float hair=tx(67,uv*.299+.027*wear).b;
       asphalt*=1.-smoothstep(.138,.527,hair)*.583*close*(.484+damage*.51);
     }
   }
   asphalt=mix(asphalt,ballast,(.314+.557*tear)*tear);
   asphalt*=1.-ledge*(.137+.186*ragged)-.192*rim*ragged*close;
   asphalt*=1.-.096*sunken+.023*smoothstep(.001,.012,-well);
   base=mix(base,asphalt,road);
   gloss=.409+.347*paint+.093*refurbishment;
   damp=sat(.126*lip+.279*broken+.51*smoothstep(.743,.91,wear));
 }
 float contact=0.;
 if(wetTile>.5){
 ${swash}
 }
 vec2 slope=bumps.xy*mix(.428,.888,close);
 ${afterRain}
 n=normalize(n+vec3(slope.x,0.,slope.y)*close);
 float occlusion=1.-close*max(0.,.642-bumps.w)*.516;
 base*=occlusion*(1.-damp*.266);
 vec3 c=light(base,n,sh);
 c*=.98+.021*sin(wp.x*.052+wp.z*.11);
 c*=pow(ao,.92);
 // Warm, wide lamps and cooler pools outside shop windows.
 vec2 pools=max(vec2(0.),vec2(ao)-irradiance.gb);
 c+=(night+(1.-day)*.14)*(.12+base)*(
    vec3(1.09,.759,.428)*pools.r+vec3(.871,.738,.613)*pools.g);
 float facing=sat(dot(n,-ray));
 float fresnel=pow(1.-facing,4.);
 float roughness=max(.236,bumps.z-damp*.29);
 float power=4.+(1.-roughness)*(1.-roughness)*89.;
 float highlight=pow(sat(dot(normalize(sunDir-ray),n)),power);
 c+=sh*sunColor*(.067*gloss+.198*damp)*highlight*occlusion;
 c+=(gloss*.084+damp*.156)*mix(horizon,vec3(.56,.61,.702),.36)*fresnel*day;
 if(wetTile>.5){
 ${wetSand}
 }
 ${wetFinish}
}`
