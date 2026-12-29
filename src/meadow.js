import {bloomScatter} from './bloom.js'
import {strandScatter} from './strand.js'
import {Lawn} from './lawn.js'
import {Sward} from './sward.js'
import {PatchView} from './patch-view.js'
import * as T from 'three'
import {Batch,frame,M} from './mesh.js'
import {hash,random,TAU,dist2,mix} from './geo.js'
import {Land} from './surface.js'
import {Underfoot,height,dirty} from './underfoot.js'

const m=new T.Matrix4(),col=new T.Color()
const lattice=(x,z)=>hash(x+z*64903)/4294967296
function patch(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
  const u=a*a*(3-2*a),v=b*b*(3-2*b)
  return mix(mix(lattice(i,j),lattice(i+1,j),u),mix(lattice(i,j+1),lattice(i+1,j+1),u),v)
}
// Width/height scale of each patch in the 4x4 atlas. Ratios were recovered
// from the original grass, dandelion, nettle and broadleaf meshes.
const profile=[1.54,1.98,1.713,1.52,1.185,1.441,1.018,1.51,1.034,1.278,1.38,1.69,2.51,2.94,1.71,1.23]
export class Meadow{
  constructor(city,g){
    this.g=g;this.city=city
    const b=new Batch()
    b.face(frame(0,0,1,0),0,-.091,0,1,1.091,0xffffff,M.grass)
    const mesh=this.mesh=new T.InstancedMesh(b.geometry(),g.solid,10300)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,col)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false;mesh.userData.grass=true;mesh.count=0;mesh.renderOrder=3
    g.scene.add(mesh)
    this.detail=new Underfoot(city,g)
    this.sward=new Sward(city,g)
    this.lawn=new Lawn(city,g)
    this.view=g.patches=new PatchView([mesh,...this.detail.meshes])
  }
  clear(){
    this.mesh.count=0;this.last=null
    this.sward.clear();this.lawn.clear()
    for(const mesh of this.detail.meshes)mesh.count=0
    this.view.capture()
  }
  update(cells,p,force=false){
    const {mesh,city,g,detail}=this
    if(p.alt>21){if(this.last)this.clear();return}
    this.sward.lift.value=p.alt
    if(!force&&this.last&&this.last.low===(p.alt<7)&&dist2(p.x,p.z,this.last.x,this.last.z)<1.86**2)return
    this.last={x:p.x,z:p.z,low:p.alt<7}
    this.sward.update(cells,p,force)
    this.lawn.update(cells,p,force)
    const q=g.qualityIndex,rad=[11,17,23][q]
    g.uniforms.meadowRange.value=rad
    mesh.count=0
    detail.begin(p)
    let habitat=null,kx=null,kz=null
    const centerX=Math.floor(p.x),centerZ=Math.floor(p.z)
    for(let j=centerZ-rad;j<=centerZ+rad;j++){
      const reach=Math.ceil(Math.sqrt(Math.max(0,rad*rad-(j-centerZ)**2)))
      for(let i=centerX-reach;i<=centerX+reach;i++){
        const a=Math.round(i/192),b=Math.round(j/192)
        if(a!==kx||b!==kz){
          habitat=cells.get(a+':'+b)?.habitat;kx=a;kz=b
        }
        if(!habitat)continue
        const k=2*(i-a*192+96)+2*(j-b*192+96)*384
        const d2=(p.x-i)**2+(p.z-j)**2
        const seed=hash(i+32613*j)
        const canopy=city.vegetation(i,j,true)
        const damp=.613*patch(i*.153,j*.153)+.387*patch(i*.588+37,j*.588+1)
        const vitality=city.vegetation(i,j)
        if(p.alt<7)detail.scatter(i,j,seed,habitat,k,d2,canopy,damp,vitality)
        // No regular metre-spaced tufts along a path. Test each root at the
        // sampled half metre and distribute height in coherent damp patches.
        const r=random(seed)
        const growth=.373*damp+.415*vitality+.213*patch(i*.469,j*.469)
        const n=Math.floor((q===0?4.1:q===1?7.84:6.17)*(.396+.819*growth+.43*r()))
        for(let l=0;l<n&&mesh.count<mesh.instanceMatrix.count;l++){
          const dx=r(),dz=r()
          const value=habitat[k+(dx>.5?1:0)+(dz>.5?384:0)]
          const grass=value&15
          if(!grass||grass>Land.margin)continue
          const verge=grass===Land.margin
          if(verge&&r()>.218)continue
          const X=i+dx,Z=j+dz
          const mode=value&192
          const field=mode===Land.tall||mode===Land.marsh
          if(field&&q&&!g.small&&r()<.861)continue
          const woodland=!field&&(grass===Land.wood||canopy>.67)
          const broad=woodland?.065:.013
          const wild=field||verge||woodland||damp>.655
          const k1=r()
          const species=k1<broad?(r()<.623?12:8)+(r()>.551?1:0):
            k1<broad+.017&&damp>.47?r()<.56?10:11:
            !wild&&r()<.614?r()<.5?0:1:
            r()<.475?Math.floor(r()*8):r()<.66?14:15
          const size=(mode===Land.marsh?.281:mode===Land.tall?.251:mode===Land.short?.081:woodland?.251:wild?.212:.136)*(.521+growth*.789+r()*.754)*(verge?.607:1)*
            (species>=12&&species<=13?.512:species===8||species===9?1.5:1)
          const angle=r()*TAU,w=size*profile[species]*(.90+.498*r())
          const ca=Math.cos(angle)*w,sa=Math.sin(angle)*w
          m.set(ca,0,-sa,X,0,size,0,height(city,X,Z)-.011,sa,0,ca,Z,0,0,0,1)
          mesh.setMatrixAt(mesh.count,m)
          const sun=.733+r()*.296
          mesh.setColorAt(mesh.count++,col.setRGB(species,sun,field?.641+.365*damp:.749+.331*damp))
        }
      }
    }
    strandScatter(detail,cells,p)
    bloomScatter(detail,cells,p)
    dirty(mesh);detail.end();this.view.capture()
  }
}
