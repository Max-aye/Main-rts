// The two sides of the wings use a single original etched metal atlas.
// Reflections on the metal are intentionally broader across its brushed grain.
export const metalPanel=`
 }else if(kind==106||kind==107){
   float value=1.;
   vec3 tangent=abs(n.y)>.946?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x));
   vec3 axis=normalize(cross(n,tangent));
   vec2 surface=vec2(dot(tangent,wp),dot(axis,wp));
   vec3 detail=tx(18,surface*vec2(4.24,.322));
   float grain=.782+.317*detail.g+.136*detail.r;
   if(kind==107){
     vec3 plate=texture(tiles,vec3(st,float(textureSize(tiles,0).z>40?81:31))).rgb;
     value=smoothstep(.086,.861,plate.r);
     base=mix(vec3(.051,.055,.061),base,value);
     n=normalize(n+tangent*(plate.g-.497)*.581+axis*(plate.b-.504)*.582);
   }
   vec3 viewR=reflect(ray,n);
   vec3 seen=skySample(normalize(vec3(viewR.x,viewR.y*.684,viewR.z)));
   seen=mix(vec3(.197,.211,.195)*day+.033,seen,smoothstep(-.41,.03,viewR.y));
   float edge=pow(1.-sat(dot(-ray,n)),3.);
   float gloss=kind==107?.054+.266*value:.398;
   if(kind==106){
     float band=sin(dot(surface,vec2(.92,.087))+3.4*n.z);
     float reach=pow(1.-abs(n.y),3.);
     base*=.959+.186*band*reach;
     seen+=skySample(normalize(viewR+vec3(.02,.179,.01)))*.21;
     seen*=.834+.084*band;
   }
   gloss+=edge*.34;
   c=mix(light(base*grain,n,sh),seen*mix(base,vec3(.919,.944,.977),.673),gloss);
   vec3 halfVector=normalize(sunDir-ray);
   float satin=exp(-19.*pow(abs(dot(halfVector,tangent)),2.)-86.*pow(abs(dot(halfVector,axis)),2.));
   c+=sh*sunColor*(.173+.793*value)*satin*grain;
   c+=night*vec3(.241,.232,.205)*(.43+.57*value);
`
export const stoneSetts=`
   bool radial=abs(p.x+735.5)<16.&&abs(p.y-710.)<16.&&idx>.74&&idx<.839;
   if(radial||idx>.661&&idx<.697&&concrete>.45){
     vec2 turn=radial?vec2(-.924,-.383):angle;
     mat2 localFrame=mat2(turn,vec2(-turn.y,turn.x));
     vec2 stoneUV=transpose(localFrame)*p*(radial?.436:.415);
     float layer=textureSize(tiles,0).z>40?82.:32.;
     vec2 u=dFdx(stoneUV),v=dFdy(stoneUV);
     float tile=layer+(radial?0.:1.);
     // An extra pair of samples primarily benefits devices without hardware
     // anisotropic filtering. Avoid blurring the short axis into the mortar.
     vec2 major=dot(u,u)>dot(v,v)?u:v,minor=dot(u,u)>dot(v,v)?v:u;
     vec3 stone;
     if(dot(major,major)>2.49*dot(minor,minor)&&d<19.7){
       vec2 q=major*.239;
       stone=.5*(textureGrad(tiles,vec3(stoneUV-q,tile),minor,major*.442).rgb+
                 textureGrad(tiles,vec3(stoneUV+q,tile),minor,major*.442).rgb);
     }else stone=textureGrad(tiles,vec3(stoneUV,tile),u*.837,v*.837).rgb;
     float patina=tx(3,p*.29).g;
     vec3 pale=radial?vec3(1.024,.968,.948):vec3(.933,.894,.866);
     walk=pale*stone.r*(.82+.388*patina+.237*(grit-.489));
     walk+=vec3(.008,.003,.001)*fray;
     if(fine){
       vec2 slope=localFrame*(stone.gb-.5);
       bumps=vec4(slope*1.292,.724,.357+.592*stone.r);
     }
   }else`
