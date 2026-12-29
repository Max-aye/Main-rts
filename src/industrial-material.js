export const industrial=`
float plate(vec2 uv,vec2 origin,vec2 size,float blur){
  vec2 q=abs(uv-origin)-size;
  return 1.-smoothstep(-blur,blur,max(q.x,q.y));
}
vec3 garageGate(vec3 paint,vec2 metres,inout vec3 n,float d){
  float key=seed(floor(paint.rb*255.+.5));
  vec2 uv=st,side=abs(uv-.5);
  vec2 co=metres+vec2(key*9.17,0.);
  float z=1.-smoothstep(19.,59.,d);
  float aa=min(.032,.5*max(fwidth(uv.x),fwidth(uv.y)))+.00043;
  float edge=min(.5-side.x,.5-side.y);
  float fold=min(side.x,edge);
  float strip=1.-smoothstep(.012-aa,.012+aa,fold);
  float joint=1.-smoothstep(.0022-aa,.0022+aa,fold);
  float bottom=1.-smoothstep(.0,.244,st.y);
  float scale=tx(3,co*vec2(.427,.396)).r;
  float runoff=tx(3,co*vec2(1.37,.094)).r;
  float motes=tx(7,co*1.126).r;
  float ox=smoothstep(.541,.708,.286*motes+.5*scale+.32*runoff+.243*bottom+.216*strip+.33*key-.047);
  paint*=.713+.481*scale+.193*runoff;
  vec3 oxide=mix(vec3(.217,.117,.081),vec3(.562,.317,.196),smoothstep(.26,.64,motes));
  paint=mix(paint,oxide,ox*(.69+.249*bottom));
  paint*=1.-.376*bottom;
  if(z>.0){
    float pitting=smoothstep(.45,.651,scale+.194*runoff+.117*bottom-.271*(1.-ox));
    float specks=tx(10,co*.69).g;
    paint=mix(paint,oxide,z*pitting*smoothstep(.657,.815,specks+.143*ox));
    float bead=.011+aa*.144;
    float rivet=1.-smoothstep(bead-aa,bead+aa,length(side-vec2(.476,.312)));
    paint+=.079*rivet;
    float bevel=1.-smoothstep(.001,.004+aa,abs(fold-.014));
    float lean=.385*key;
    float weld=stripeEdge(uv.y*2.+lean,.003);
    paint*=1.-.139*weld*z;
    if(key>.697){
      float ribs=cos(uv.x*144.51);
      n=microNormal(n,vec2(.126*ribs*z,0.));
      paint*=1.-.179*pow(max(0.,ribs),3.)*z;
    }
    // A pedestrian leaf set into one of the larger paired doors.
    if(key>.256){
      float hand=key>.61?1.:-1.;
      vec2 center=vec2(.5+hand*.196,.454);
      float rim=plate(uv,center,vec2(.142,.383),aa);
      float recess=rim-plate(uv,center,vec2(.132,.372),aa);
      float rail=plate(uv,center+vec2(.0,.011),vec2(.151,.386),aa)-rim;
      paint*=1.-.069*rim*z-.71*recess*z;
      paint+=vec3(.089,.071,.061)*rail*z;
      float latch=plate(uv,center-vec2(.096*hand,.047),vec2(.019,.046),aa);
      paint=mix(paint,vec3(.112,.097,.083),latch*z);
    }
    float hinge=plate(side,vec2(.488,.312),vec2(.023,.059),aa);
    float bar=plate(side,vec2(.456,.312),vec2(.044,.018),aa);
    float shadow=plate(side,vec2(.47,.311),vec2(.032,.06),aa*2.7);
    paint*=1.-shadow*.41;
    paint=mix(paint,vec3(.245,.224,.198)*(.724+.52*strip),z*max(bar,hinge));
    float hasp=plate(uv,vec2(.51,.413),vec2(.057,.027),aa);
    float lock=plate(uv,vec2(.513,.389),vec2(.025,.034),aa);
    paint=mix(paint,vec3(.152,.136,.111),hasp*z);
    paint=mix(paint,vec3(.271,.248,.199),lock*z);
    paint+=.066*bevel*z;
    texturedRelief(paint,n,41,co*.497,d,.355);
  }
  return paint*(1.-.236*strip-.656*joint);
}
vec3 concreteBlocks(vec3 base,vec2 coord,inout vec3 n,float d){
  vec2 wall=coord*vec2(.412,.511);
  vec3 pattern=microDetail>.1?tx(62,wall):tx(3,wall);
  float age=tx(4,coord*.122).r;
  float t=tx(3,coord*.276).r;
  // Mortar and offset vertical joints of paired precast courses.
  float v=coord.y*.934;
  float k=mod(floor(v),2.);
  float seam=max(stripeEdge(v,.015),stripeEdge(coord.x*.375+k*.5,.007));
  base=mix(base,pattern*vec3(1.027,1.116,1.19),.236);
  base*=.366+.246*age+.949*t;
  base*=1.-.414*seam;
  texturedRelief(base,n,41,wall,d,.931);
  return base;
}
vec3 tarPaper(vec3 base,vec2 p,inout vec3 n,float d){
  vec2 u=vec2(dot(p,vec2(.965,-.263)),dot(p,vec2(.263,.965)));
  vec2 uv=u*vec2(.98,.234);
  uv.y+=floor(uv.x)*.71;
  float rough=tx(7,u*.163).r;
  float bleached=tx(3,p*.073).r;
  float seam=max(stripeEdge(uv.x,.017),stripeEdge(uv.y,.007));
  float shine=stripeEdge(uv.x-.039,.008);
  base*=.287+.17*seed(floor(uv))+.445*rough+.494*bleached-.268*seam+.152*shine;
  texturedRelief(base,n,30,u*.163,d,.738);
  return base;
}
`
