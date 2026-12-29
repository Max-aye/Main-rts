// Architectural materials in metres. Carved window frames use geometry,
// while corrugations, saw cuts and eroded courses are below mesh resolution.
export const finishes=`
float stripeEdge(float u,float w){
 float dx=min(.62,fwidth(u));
 return (1.-smoothstep(w-.48*dx,w+.014+.48*dx,abs(fract(u+.5)-.5)))*(1.-smoothstep(.41,.89,dx));
}
vec3 microNormal(vec3 n,vec2 slopes){
 vec3 along=abs(n.y)>.75?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x));
 vec3 up=abs(n.y)>.75?vec3(0.,0.,1.):normalize(cross(n,along));
 return normalize(n+slopes.x*along+slopes.y*up);
}
void texturedRelief(inout vec3 base,inout vec3 n,int id,vec2 uv,float d,float scale){
 if(microDetail>.1&&d<39.){
   vec4 layer=texture(tiles,vec3(uv,float(id)));
   float height=sat((layer.a-.507)*2.09);
   float strength=1.-smoothstep(17.,39.,d);
   base*=1.-strength*.412*max(.62-height,.0);
   n=microNormal(n,(layer.rg-.5)*scale*strength);
 }
}
vec3 paintedCourse(vec3 base,vec2 co,inout vec3 n,float d){
 // Erosion of a plinth is strongest at ground level. Vertical drying marks
 // are long, while exposed aggregate has the scale of millimetres.
 vec2 uv=co*.272;
 float drip=tx(0,co*vec2(.565,.048)).r;
 float grit=tx(3,co*1.1).b;
 float s=tx(0,co*.412).g;
 float damp=1.-smoothstep(-.043,.391+drip*.174,st.y+(.5-s)*.533);
 float moss=smoothstep(.103,.414,damp*(.31+.46*drip));
 base*=.527+.48*s+.514*grit;
 base*=1.-.134*damp-.187*moss;
 if(microDetail>.1){
   vec3 cloth=tx(58,uv);
   vec3 chalk=tx(4,uv*1.19);
   float depth=smoothstep(.193,.307,(cloth.r-cloth.g)+.43*damp*(1.-s)+.31*(.53-grit));
   base=mix(base,cloth*vec3(.923,.814,.74),depth*.934);
   float salts=smoothstep(.642,.762,drip+(.454-grit)*.47)*(1.-smoothstep(.211,.52,st.y));
   base=mix(base,chalk*.938,salts*.578);
   texturedRelief(base,n,42,uv*1.19,d,1.22);
 }
 return base;
}
vec3 corrugated(vec3 base,vec2 co,inout vec3 n,float d){
 bool roof=kind==59||kind==60,cement=kind==60;
 vec2 meters=roof||kind==63?st:co;
 float cyl=meters.x*(cement?6.58:roof?7.617:9.035);
 float frequency=fwidth(cyl);
 float factor=1.-smoothstep(.195,.857,frequency);
 float wave=sin(6.2831853*cyl);
 float h=fract(cyl);
 float flank=cement?wave:clamp(wave*1.67,-1.,1.);
 float slope=cement?cos(6.2831853*cyl)*.417:step(abs(wave),.68)*cos(6.2831853*cyl)*.503;
 float join=meters.y/(cement?1.672:2.08);
 float seam=stripeEdge(join,.017);
 float splice=stripeEdge(meters.x/(cement?1.07:1.04),.019);
 float wear=tx(3,meters*vec2(.619,.118)).b;
 vec3 grade=tx(0,meters*.176)*vec3(1.82,1.918,2.184);
 base*=mix(vec3(1.),grade,cement?.651:.406)*(.95+factor*flank*.081);
 base*=1.-(seam+splice)*.24;
 if(microDetail>.1){
   vec3 sheet=tx(57,meters*vec2(.179,.274));
   base*=mix(vec3(1.),sheet*vec3(2.36,2.172,2.152),.456);
   float stain=smoothstep(.057,.118,sheet.r-sheet.b+.057*seam);
   if(!cement)base=mix(base,vec3(.341,.195,.101),stain*(.34+wear));
   else base*=.824+.515*wear;
 }
 // Fasteners along joints catch light at eye level.
 if(d<15.){
   float dots=stripeEdge(meters.x*1.828,.027)*stripeEdge(join+.073,.008);
   base=mix(base,vec3(.335,.34,.344),dots);
 }
 n=microNormal(n,vec2(-slope,.063*(step(.5,h)-.5))*factor);
 return base;
}
vec3 timber(vec3 base,vec2 co,inout vec3 n,float d){
 bool upright=kind==62;
 bool stripped=kind==57;
 vec2 meters=upright?st:co;
 float cut=upright?meters.x*7.25:meters.y*(kind==58?4.749:kind==56?5.408:6.126);
 float band=floor(cut);
 float id=seed(vec2(band,floor(wp.x+wp.z)*.0));
 float width=fwidth(cut);
 float slit=stripeEdge(cut,.029);
 float bevel=stripeEdge(cut+.065,.033);
 if(upright&&d<24.&&width<.32){
   if(min(fract(cut),1.-fract(cut))<.021&&st.y>.04)discard;
   if(st.y>1.031&&fract(st.y*4.+.138)<.146&&id>.99&&fract(cut)<.046)discard;
 }
 float weather=tx(0,meters*vec2(.357,.122)).r;
 float dark=tx(3,meters*vec2(1.169,.482)).g;
 base*=.86+.25*id;
 if(microDetail>.1){
   if(upright){
     vec3 boards=tx(54,meters*vec2(.522,.463));
     vec3 dust=tx(61,meters*vec2(.447,.498));
     base*=mix(boards*vec3(2.582,2.94,3.54),dust*vec3(1.96,2.091,2.39),.282);
     base*=1.-.309*(1.-smoothstep(.0,.432,st.y+weather*.086-.028));
     float nail=stripeEdge(cut-.48,.031)*stripeEdge(st.y-.28,.008);
     base*=1.-.493*nail;
     float broken=smoothstep(.176,.342,boards.r-boards.b+.54*(.367-dark));
     base=mix(base,boards,broken*.618);
   }else if(kind==58){
     vec3 logWood=tx(53,meters*.336);
     base*=mix(vec3(1.),logWood*vec3(3.35,4.16,4.98),.723);
   }else{
     bool blue=stripped&&albedo.b>albedo.r;
     vec3 worn=blue?tx(56,meters*.493)*vec3(3.,2.524,2.47):tx(55,meters*.361)*vec3(2.756,2.327,2.624);
     base*=mix(vec3(1.),worn,stripped?.694:.274);
     if(stripped){
       float peeled=smoothstep(1.173,1.456,worn.r);
       base=mix(base,vec3(.607,.46,.302),peeled*.712);
     }
   }
 }else base*=.515+.622*weather+.367*dark;
 base*=1.-.359*slit+.101*bevel;
 float roundness=kind==58?.612:.087;
 float slope=roundness*(fract(cut)-.5)*(1.-smoothstep(.264,.72,width));
 n=microNormal(n,upright?vec2(slope,0.):vec2(0.,slope));
 return base;
}
`
