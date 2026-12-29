// Bond on the plaza, rotated into the railway building's local axes.
// Mortar is analytically filtered as the spacing drops below one pixel.
export const redWalk=`
   if(idx>.457&&idx<.486&&abs(p.x+1270.)<92.&&abs(p.y+195.)<94.){
     vec2 q=mat2(.936267,.351289,-.351289,.936267)*(p+vec2(1286.65,242.5));
     vec2 grid=mat2(.707107,-.707107,.707107,.707107)*q*vec2(4.80769,9.61538);
     vec2 halfWidth=clamp(.553*fwidth(grid),vec2(.0002),vec2(1.));
     grid.x+=.5*mod(floor(grid.y),2.);
     vec2 cell=floor(grid);
     float n1=seed(cell),n2=seed(cell+92.73);
     vec2 side=fract(grid)-.5;
     vec2 face=.5-abs(side);
     float lod=1.-smoothstep(.154,.659,max(halfWidth.x,halfWidth.y));
     vec3 sand=vec3(.503,.421,.343);
     vec3 clinker=mix(vec3(.463,.336,.306),vec3(.589,.424,.381),n1);
     clinker=mix(clinker,sand,smoothstep(.71,.966,n2)*.61);
     float clay=.821+.198*tx(7,q*.784).g+.242*tx(0,q*1.52).r;
     vec3 stone=clinker*clay;
     vec2 border=vec2(.011,.022);
     vec2 span=clamp((halfWidth+border-face)/(.00001+2.*halfWidth),vec2(.0),vec2(1.));
     span-=clamp((halfWidth-border-face)/(.00001+2.*halfWidth),vec2(.0),vec2(1.));
     float joints=span.x+span.y-span.x*span.y;
     walk=mix(vec3(.488,.362,.329),mix(stone,vec3(.233,.185,.146),joints*.713),lod);
     float worn=1.-smoothstep(.41,2.351,abs(length(q-vec2(.06,57.48))-9.95));
     float center=1.-smoothstep(1.47,6.14,abs(q.x+.52));
     float foot=max(worn,center*step(q.y,49.));
     float patina=tx(3,q*.177).g;
     walk=mix(walk,vec3(.533,.458,.387),.298*foot+.237*patina);
     walk*=.867+.237*patina;
     if(fine){
       vec2 lip=1.-smoothstep(vec2(.012),vec2(.051),face*vec2(2.,1.));
       vec2 ledge=sign(side)*lip*.319*(1.-smoothstep(vec2(.012),vec2(.107),halfWidth));
       vec2 bump=mat2(.707,.707,-.707,.707)*ledge;
       bumps=vec4(mat2(.936267,-.351289,.351289,.936267)*bump,.64+.135*joints,.498+(clay-.998)*.37);
     }
   }else`
