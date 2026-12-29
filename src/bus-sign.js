import * as T from 'three'
import {routes} from './transit.js'

export function directionAtlas(){
  const cn=document.createElement('canvas'),s=cn.getContext('2d',{alpha:false})
  const w=512,h=64
  cn.width=w*2;cn.height=h*32
  s.fillStyle='#0a0d0e';s.fillRect(0,0,cn.width,cn.height)
  for(const [i,[,ref,,to]] of routes.entries()){
    const x=(i%2)*w,y=(i>>1)*h
    s.save();s.translate(x,y)
    s.fillStyle='#fdb955'
    s.textBaseline='middle'
    s.font='800 52px "Manrope Variable", Arial, sans-serif'
    s.textAlign='center'
    s.fillText(ref,46,31,76)
    s.fillStyle='#ffd57c'
    s.font='750 38px "Manrope Variable", Arial, sans-serif'
    s.fillText(to.toLocaleUpperCase('ru-RU'),301,32,396)
    s.restore()
  }
  const tex=new T.CanvasTexture(cn)
  tex.anisotropy=4
  return tex
}

export const display=`
#ifdef COACH
uniform sampler2D directions;
vec3 board(vec2 uv){
  float j=unit.w;
  vec2 p=vec2(mod(j,2.)+uv.x,31.-floor(.5*j)+uv.y)/vec2(2.,32.);
  vec3 c=texture(directions,p).rgb;
  vec2 led=fract(uv*vec2(162.,21.));
  float fade=smoothstep(.72,2.77,fwidth(uv.x)*162.);
  c*=mix(1.-.377*smoothstep(.315,.557,length(led-.5)),1.,fade);
  return c*(.84+.24*night)+.029*ambient;
}
#endif
`
