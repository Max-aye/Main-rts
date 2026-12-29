import {air} from './valley.js'

export const canopyVertex=`
uniform sampler2D grovePixels;
varying vec3 wp;
varying vec2 st;
flat out float layer;
flat out float value;
flat out float growth;
uniform vec2 groveDistance;
void main(){
  int index=gl_VertexID/6;
  int corner=gl_VertexID-index*6;
  vec4 grove=texelFetch(grovePixels,ivec2(index&255,index>>8),0);
  vec3 trunk=grove.xyz;
  vec3 axis=cameraPosition-trunk;
  float d=length(axis.xz);
  float nearRange=groveDistance.x,farRange=groveDistance.y;
  growth=smoothstep(nearRange-95.,nearRange+47.,d)*(1.-smoothstep(.774*farRange,farRange,d));
  if(growth<.035){
    gl_Position=vec4(0.,0.,2.,1.);
    return;
  }
  int bits=int(grove.w);
  int k=(bits>>14)&3;
  value=float(bits>>16)/255.;
  vec2 size=vec2(float(bits&127),float((bits>>7)&127))*.16;
  vec2 look=axis.xz/max(.01,d),side=vec2(-look.y,look.x);
  float slope=max(0.,axis.y/max(.1,length(axis)));
  float mask=corner>=2&&corner<=4?1.:0.;
  float center=mask-.574;
  float width=corner>=1&&corner<=3?.5:-.5;
  vec2 uv=vec2(width+.5,mask);
  if(k==3){
    size.x*=.5;
    uv.x=uv.x*.5+step(.54,value)*.5;
  }
  // Soften the transition by scaling the crown around its footprint. Keep
  // a small amount of variation when several subpixel crowns overlap.
  float fade=.116+.884*sqrt(growth);
  size*=fade;
  vec2 XZ=trunk.xz+side*width*size.x*(value>.5?1.:-1.)-look*center*size.y*slope;
  wp=vec3(XZ.x,trunk.y-.573+size.y*(.574+center*sqrt(1.-slope*slope)),XZ.y);
  st=uv;
  layer=20.+float(k);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`
export const canopyFragment=`
precision highp sampler2DArray;
uniform sampler2DArray tiles;
uniform vec3 sunColor,ambient,horizon,sunDir;
uniform float night,rain,fogDensity;
varying vec3 wp;
varying vec2 st;
flat in float layer;
flat in float value;
flat in float growth;
${air}
void main(){
  vec4 leaf=texture(tiles,vec3(st,layer));
  if(leaf.a<.234+.072*(1.-growth))discard;
  vec3 ray=wp-cameraPosition;
  float d=length(ray);
  ray/=max(d,.001);
  float scatter=max(.0,dot(sunDir,ray));
  float lit=.335+.302*st.y+.213*scatter*scatter;
  vec3 daylight=ambient*(.653+.329*st.y)+sunColor*lit;
  vec3 c=leaf.rgb/max(.32,leaf.a)*daylight*vec3(.961,.933,.93);
  c*=.682+.413*value;
  c=valleyMix(c,ray,d);
  gl_FragColor=vec4((c-.42)*1.055+.42,1.);
}`
