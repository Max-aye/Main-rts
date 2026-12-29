export const roadFurniture=`
vec3 streetSurface(vec3 base,vec2 coord,inout vec3 n,float d){
  if(kind==71){
    float t=st.x;
    float zoom=1.-smoothstep(8.,39.,d);
    vec3 concrete=tx(3,coord*.79)*vec3(2.42,2.63,2.87);
    float wear=tx(7,coord*.437).r;
    float age=seed(vec2(floor(t),floor(dot(wp.xz,vec2(.045,.044)))));
    float crack=stripeEdge(t,.004+.011*smoothstep(.262,.698,wear));
    float joint=stripeEdge(t+.006,.021+.039*concrete.r);
    float foot=1.-smoothstep(-.037,.631,st.y+wear*.286);
    float cap=stripeEdge(st.y*.487-.473,.056);
    float bruise=smoothstep(.456,.771,wear+joint*.123+cap*.085+.096*age);
    base*=mix(vec3(1.),concrete,.456)*(.762+.193*age+.39*wear);
    base=mix(base,vec3(.372,.317,.272)*concrete,(.437*bruise+.45*foot)*zoom);
    base*=1.-zoom*(crack*.573+joint*.081);
    texturedRelief(base,n,41,coord*.79,d,1.31);
    return base;
  }
  if(kind==72){
    vec2 uv=st*.987;
    float tiles=max(stripeEdge(uv.x/.3,.023),stripeEdge(uv.y/.3,.023));
    vec2 p=fract(uv/.05)-.5;
    float r=length(p);
    float w=min(.35,fwidth(r));
    float rise=smoothstep(.151-w,.182+w,r)*(1.-smoothstep(.234-w,.264+w,r));
    float zoom=1.-smoothstep(5.,17.,d);
    n=microNormal(n,p*rise*4.*zoom);
    return base*(.751+.49*tx(7,coord*.657).r)*(1.-.443*tiles-.217*rise*zoom);
  }
  if(kind==73){
    vec2 p=st-.5;
    float r=length(p);
    float noise=tx(7,coord*1.142).r;
    if(r>.483+.038*(noise-.4))discard;
    float w=min(.024,.654*fwidth(r));
    float edge=smoothstep(.373-w,.382+w,r)*(1.-smoothstep(.395-w,.402+w,r));
    float ring=smoothstep(.297-w,.305+w,r)*(1.-smoothstep(.356-w,.364+w,r));
    float ridges=stripeEdge(r*16.,.135)*(1.-smoothstep(.29,.348,r))*smoothstep(.054,.072,r);
    float bars=stripeEdge(atan(p.y,p.x)*1.90986,.058)*smoothstep(.057,.085,r)*(1.-smoothstep(.304,.322,r));
    float bolts=1.-smoothstep(.016,.023,length(vec2(abs(p.x)-.237,p.y)));
    float raised=max(ring,max(bars,ridges));
    n=microNormal(n,vec2(dFdx(raised),dFdy(raised))*.456);
    vec3 rust=vec3(.372,.266,.179);
    base=mix(base,rust,smoothstep(.3,.624,noise)*.736);
    base=mix(base,vec3(.293,.269,.235),smoothstep(.408,.451,r));
    return base*(.549+.854*noise+.296*raised)*(1.-.773*max(edge,bolts));
  }
  if(kind==74){
    vec2 p=wp.xz;
    float wear=tx(7,p*.427).r;
    float bar=step(abs(fract(st.y)-.5),.248)*step(abs(st.x),1.83);
    float bevel=smoothstep(2.25,2.32,abs(st.x))*(1.-smoothstep(3.21,3.349,abs(st.x)));
    vec3 asphalt=tx(7,p*.218)*vec3(.963,.967,.986);
    asphalt*=.918+.262*wear-.202*bevel;
    return mix(asphalt,vec3(.857,.844,.77),bar*min(1.,.112+wear*1.579));
  }
  if(kind==75){
    vec2 p=abs(st-.5);
    float frame=max(p.x,p.y);
    float edge=smoothstep(.413,.433,frame);
    float ribs=max(stripeEdge(st.x*11.,.229),stripeEdge(st.y*2.,.064));
    float slot=(1.-edge)*(1.-ribs);
    float grit=tx(7,wp.xz*.737).g;
    n=microNormal(n,vec2(dFdx(slot),dFdy(slot))*.343);
    return base*(.723+.887*grit)*(1.-.847*slot)*(1.-.514*smoothstep(.474,.485,frame));
  }
  float grain=tx(10,coord*.951).r;
  float edge=sat(st.y+.663*(grain-.463));
  if(edge>.879||d>84.)discard;
  vec3 asphalt=tx(7,coord*.149)*vec3(.831,.858,.913);
  vec3 dirt=mix(base*1.093,vec3(.618,.566,.467),grain);
  float mask=1.-smoothstep(.096,.851,edge);
  return mix(asphalt,dirt,mask*.858)*(.34+.658*smoothstep(.03,.397,st.y))*(.618+.796*grain);
}
`
