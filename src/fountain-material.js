// Rings of stone paving. Distances are in metres around the nozzle rows.
export const fountainPaving=`
   if(kind==97){
     float radius=length(st),az=atan(st.y,st.x);
     float arcWidth=max(.001,fwidth(radius));
     float intake=min(abs(radius-10.61),min(abs(radius-6.68),abs(radius-2.88)));
     vec2 grid=abs(fract(st*vec2(1.3,1.45))-.5);
     float joint=smoothstep(.486-max(.002,arcWidth)*.7,.498,max(grid.x,grid.y));
     joint*=1.-smoothstep(.056,.172,arcWidth);
     float dark=min(abs(radius-15.56),min(abs(radius-14.44),min(abs(radius-12.31),abs(radius-4.47))));
     float ring=1.-smoothstep(.067,.091+arcWidth,dark);
     float band=1.-smoothstep(.19,.241+arcWidth,intake);
     float grate=1.-smoothstep(.122,.173+arcWidth,intake);
     float grill=smoothstep(.39,.714,sin(az*floor(radius/3.82+.42)*628.)*.5+.5)*(1.-smoothstep(.006,.078,arcWidth));
     vec3 stone=tx(3,wp.xz*.193);
     float dirt=tx(7,wp.xz*.53).r;
     base*=mix(vec3(.976),stone*vec3(2.32,2.39,2.64),.452);
     base=mix(base,vec3(.477,.437,.405)*(.878+.354*dirt),ring*.83);
     base*=1.-.178*joint;
     base=mix(base,vec3(.446,.464,.461),band*.774);
     base=mix(base,vec3(.271,.291,.294)+.143*grill,grate*.873);
     float impact=min(abs(radius-.907),min(abs(radius-5.53),abs(radius-9.472)));
     float flow=min(intake,.84*impact);
     float wet=1.-smoothstep(.17,1.29,flow+1.35*(dirt-.49));
     base*=1.-.197*rain-.169*wet;
     float f=pow(1.-sat(dot(-ray,n)),3.);
     vec3 reflected=skySample(reflect(ray,n));
     float wave=sin(impact*63.3-time*9.+dirt*8.34)*exp(-impact*3.);
     base+=reflected*(.063+.259*f+.107*wave)*max(wet,.469*rain);
     base*=1.-.092*wet;
     if(d<44.)texturedRelief(base,n,41,wp.xz*.334,d,.73);
   }
`
// A stream is two crossed ribbons following a parabolic trajectory. The
// breakup moves with the horizontal time parameter, accelerating as it falls.
export const fountainWater=`
  if(kind==96||kind==111){
    if(st.y>1.5){
      float a=st.y-2.;
      float phase=time*.96+albedo.r;
      float plume=tx(18,st*vec2(.433,.51)-vec2(.0,phase)).r;
      float section=smoothstep(.316,.681,plume+.176*(1.-a));
      float side=1.-smoothstep(.11,.533,abs(st.x-.5));
      float opacity=.756*section*(1.-a)*side;
      if(opacity<.028)discard;
      vec3 foam=vec3(.791,.864,.933)*(.558+.56*day);
      gl_FragColor=vec4(finishColor(foam,r,d),opacity);
      return;
    }
    float a=st.y;
    float phase=albedo.r;
    float travel=time*.724+phase*23.39;
    float edge=abs(st.x-.5)*2.;
    vec2 sampleAt=vec2(phase*.58+st.x*.102,a*.949-travel);
    vec3 drop=tx(7,sampleAt);
    float foam=tx(18,sampleAt*vec2(1.03,1.97)).r;
    float spread=.611+.61*(foam+drop.r-.823);
    float scatter=smoothstep(.02,.78,a);
    float mask=1.-smoothstep(.12,spread+.44*scatter,edge);
    float fade=smoothstep(.931,1.052,a);
    float fleck=smoothstep(.4,.781,drop.g+.56*foam);
    float alpha=mask*mix(.882,.235+.478*fleck,scatter)*(1.-fade);
    if(alpha<.03)discard;
    vec3 c=mix(vec3(.481,.678,.711),vec3(.901,.948,.962),.253+.629*fleck);
    c*=.479+.624*day+.26*foam;
    c+=sunColor*pow(max(0.,dot(-r,sunDir)),9.)*.369;
    c+=vec3(.136,.533,.796)*night*(1.058-a);
    gl_FragColor=vec4(finishColor(c,r,d),alpha);
    return;
  }
`
