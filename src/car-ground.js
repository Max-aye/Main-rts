import * as T from 'three'
import {baseHeight,streetOffset} from './road-profile.js'
import {fleet,trackHalf,axleGap} from './fleet.js'

export function roadSurface(city,x,z){
  const deck=city.bridge?.sample(x,z)
  const base=(x>590&&x<2100&&z>1575&&z<2756?city.height(x,z):baseHeight(city,x,z))+streetOffset(city,x,z)
  return deck==null?base:Math.max(base,deck)
}
// Least-squares plane through the four tyre contacts. A depression under
// one tyre compresses the suspension rather than pitching the whole body.
export function setChassis(city,object,c,near){
  const model=fleet[c.type],span=trackHalf(model)
  const {x,z,yaw}=c,s=Math.sin(yaw),d=Math.cos(yaw)
  const [a,b]=model.axles
  let pitch,roll=0,h
  if(near){
    const sample=(w,l)=>roadSurface(city,x+w*d+l*s,z-w*s+l*d)
    const fl=sample(-span,a),fr=sample(span,a),rl=sample(-span,b),rr=sample(span,b)
    const front=(fl+fr)*.5,rear=(rl+rr)*.5
    const rise=(front-rear)/axleGap(model)
    pitch=Math.atan(rise)
    roll=Math.atan((fr+rr-fl-rl)/(4*span))
    h=front+a*rise
  }else{
    h=city.walkHeight(x,z)
    pitch=Math.atan((city.walkHeight(x+a*s,z+a*d)-city.walkHeight(x+b*s,z+b*d))/axleGap(model))
  }
  object.position.set(x,h-.002,z)
  object.rotation.set(pitch,yaw,roll,'YXZ')
  object.scale.set(1,1,1)
  object.updateMatrix()
  return h
}

// Contact occlusion stays underneath parked cars even under a canopy,
// with four denser patches where the tyres actually touch the asphalt.
export function contacts(){
  const geometry=new T.PlaneGeometry(1,1)
  geometry.rotateX(-Math.PI*.5)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    uniforms:{},
    vertexShader:`
      varying vec2 st;
      flat out vec3 pads;
      void main(){
       st=position.xz;
       pads=instanceColor;
       gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*((instanceMatrix*vec4(position,1.)).xyz-cameraPosition),1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      flat in vec3 pads;
      void main(){
        vec2 p=abs(st);
        float d=length(max((p-vec2(.208,.279))*vec2(.971,1.37),vec2(.0)));
        float base=1.-smoothstep(.013,.267,d);
        vec2 pad=vec2(p.x-pads.x,min(abs(st.y-pads.y),abs(st.y-pads.z)));
        float contact=1.-smoothstep(.014,.104,length(pad*vec2(1.,1.31)));
        float a=base*.611+contact*(.922-.534*base);
        gl_FragColor=vec4(.023,.026,.031,a);
      }`
  })
  const mesh=new T.InstancedMesh(geometry,mat,144)
  mesh.frustumCulled=false;mesh.renderOrder=10;mesh.count=0
  mesh.setColorAt(0,new T.Color())
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
export function addContact(shadows,c,v,color){
  const car=fleet[c.type]
  const sx=car.w*1.491,sz=car.l*1.234
  v.position.y+=.028
  v.scale.set(sx,1,sz)
  v.updateMatrix()
  color.setRGB(trackHalf(car)/sx,car.axles[0]/sz,car.axles[1]/sz)
  shadows.setColorAt(shadows.count,color)
  shadows.setMatrixAt(shadows.count++,v.matrix)
}
