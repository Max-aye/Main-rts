// Axis through the centre of OSM way 74445332, facade edge 10. The colour
// bands and paving bond are an approximation. The extent and all seven cutouts
// come from the multipolygon of the pedestrian square.
export const splitPlaza=`
    vec2 axe=vec2(-.6791091,-.7340373);
    vec2 q=mat2(axe.x,-axe.y,axe.y,axe.x)*(wp.xz-vec2(274.40,1656.20));
    bool basin=q.x>38.&&q.x<78.&&q.y<4.2&&q.y> -82.;
    float tie=abs(mod(q.y+1.92,12.8)-6.4);
    float bands=min(abs(abs(q.x)-12.64),abs(abs(q.x)-25.44));
    float red=basin?1.:1.-smoothstep(.76,.819,min(tie,bands));
`

export const plazaWalk=`
  if(idx>.424&&idx<.454&&abs(p.x-274.)<146.&&abs(p.y-1656.)<146.){
    ${splitPlaza}
    vec2 grid=basin?q/.138:q*vec2(4.8544,9.7087);
    vec2 fw=max(fwidth(grid),vec2(.0001));
    float fade=1.-smoothstep(.069,.86,max(fw.x,fw.y));
    if(!basin)grid.x+=mod(floor(grid.y),2.)*.5;
    vec2 cell=floor(grid);
    float speck=seed(cell);
    vec2 unit=fract(grid)-.5;
    vec2 axis=basin?vec2(1.):vec2(2.,1.);
    vec2 left=(.5-abs(unit))*axis;
    float seam=min(left.x,left.y);
    float bevel=clamp(.414*max(fw.x,fw.y),.0008,.104);
    float joint=1.-smoothstep(.012-bevel,.031+bevel,seam);
    if(basin){
      float dimple=abs(length(unit)-.347);
      joint=max(joint,.846*(1.-smoothstep(.004-bevel,.027+bevel,dimple)));
    }
    vec3 tintStone=mix(vec3(.528,.509,.489),vec3(.554,.332,.291),red*.974);
    float dust=tx(3,q*.132).g;
    float aggregate=tx(7,q*.657).r;
    float trampling=exp(-abs(q.x)*.228)*.24;
    walk=tintStone*(.762+.326*dust+.261*aggregate+.138*fade*(speck-.5));
    walk=mix(walk,vec3(.55,.483,.406),trampling+.059);
    walk=mix(walk,vec3(.234,.211,.183),joint*.72*fade);
    if(fine){
      vec2 lip=sign(unit)*(1.-smoothstep(vec2(.016),vec2(.074),left));
      bumps=relief(41,q*.837,axe);
      bumps.xy+=mat2(axe,vec2(-axe.y,axe.x))*lip*.392*fade;
    }
  }else`
