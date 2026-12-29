import {theatreTrees} from './theatre-square.js'
import {CrownSheet} from './crown-sheet.js'
import {parkGroves} from './stele.js'
import {stationGarden,stationPlanting} from './station-frame.js'
import {openApron} from './quay-profile.js'
import {residence,garden} from './yards.js'
import * as T from 'three'
import {foliage} from './foliage.js'
import {height} from './underfoot.js'
import {plantingAreas,specimen,speciesAt,shelter} from './planting.js'
import {treeModel} from './saplings.js'
import {Batch} from './mesh.js'
import {hash,random,dist2,TAU,inArea,clamp,along} from './geo.js'
import {SIZE,HALF,spot} from './ground.js'

// Wrap each baked silhouette loosely. A slim lower trunk and tapered tips
// save a significant amount of empty fragment work inside a dense park.
const outlines=[
  [[.004,.448,.552],[.298,.422,.58],[.428,.012,.972],[.69,.013,.969],[.998,.234,.782]],
  [[.004,.461,.552],[.095,.412,.561],[.165,.122,.878],[.71,.105,.882],[.998,.271,.73]],
  [[.004,.441,.575],[.203,.401,.589],[.415,.185,.771],[.998,.273,.716]],
  [[.004,.251,.749],[.586,.251,.749],[.998,.407,.592]],
  [[.014,.042,.998],[.636,.006,.996]]
]
const highPine=[[.004,.446,.559],[.266,.439,.562],[.326,.251,.749],[.998,.251,.749]]
function farTree(k,pine=false){
  const b=new Batch()
  for(const [v,x1,x2] of pine?highPine:outlines[k]){
    const j=b.count
    for(const u of [x1,x2])
      b.vertex([(u-.5)*13.2,v*13.2-.42,0],[0,0,1],0xf1f0eb,35+k,k===3?u+(pine?.25:-.25):u,v)
    if(j)b.i.push(j-2,j-1,j+1,j-2,j+1,j)
  }
  return b.geometry()
}

const shade=new T.Color(),matrix=new T.Matrix4(),rotation=new T.Matrix4()
export class Trees {
  constructor(g){
    this.g=g
    this.points=[]
    if(g.cpu)this.remote=new CrownSheet(g)
    this.groups=[]
    this.buckets=Array.from({length:64},()=>[])
    const live=foliage(g,false),flat=foliage(g,true)
    for(let i=0;i<16;i++){
      const far=i>=10,k=i===15?3:i%5
      if(this.remote&&far){
        this.groups.push({geometry:farTree(k,i===15),capacity:i===15?2700:6200,count:0,visible:false})
        continue
      }
      const mesh=new T.InstancedMesh(far?farTree(k,i===15):treeModel(k,i>=5?1:0),far?flat:live,far?(i===15?2700:6200):128)
      mesh.userData.tree=true;mesh.userData.category=i;mesh.castShadow=true;mesh.layers.enable(1)
      mesh.frustumCulled=false;mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.setColorAt(0,shade.setRGB(1,1,1))
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.renderOrder=far?3:2
      this.groups.push(mesh)
      g.scene.add(mesh)
    }
  }
  update(cells,p){
    const q=this.g.quality,limit=(q.radius+17+Math.min(290,p.alt*1.4))**2
    const nr=[24,43,64][this.g.qualityIndex]**2-p.alt*p.alt
    const low=(Math.min(277,q.radius*.5)+p.alt*1.275)**2
    this.points.length=0
    for(const mesh of this.groups)mesh.count=0
    for(const bucket of this.buckets)bucket.length=0
    for(const cell of cells.values())for(const tree of cell.flora||[]){
      const d=dist2(p.x,p.z,tree.x,tree.z)
      if(d>limit||tree.k===4&&d>low)continue
      this.buckets[Math.sqrt(d)>>4].push(tree)
    }
    // Process a foreground ring before its background. Never starve the
    // foreground of instances, even when streaming large woodland tiles.
    const sectors=new Uint16Array(154)
    const extent=24+p.alt*1.44
    for(const bucket of this.buckets)for(const tree of bucket){
      const {x,y,z,k,a,scale,tone,wide}=tree
      const d=dist2(p.x,p.z,x,z)
      if(tree.low&&d>72**2)continue
      if(d<254**2&&(!tree.low||d<44**2))this.points.push(tree)
      if(d>197**2&&p.alt<77){
        const index=Math.floor((Math.atan2(x-p.x,z-p.z)+Math.PI)*24)
        if(++sectors[index]>extent&&a<4.96)continue
      }
      const j=k===3?(tree.pine?8:3):k+(a>Math.PI?5:0)
      const full=d<nr&&(!tree.low||d<246)&&this.groups[j].count<128
      tree.model=full?j:tree.pine?15:k+10
      const mesh=this.groups[tree.model]
      tree.instance=mesh.count
      if(!full&&this.remote){
        if(mesh.count<mesh.capacity){this.remote.write(tree);mesh.count++}
        continue
      }
      if(mesh.count>=mesh.instanceMatrix.count)continue
      const w=scale*wide*(k===4&&!full?.55:1)
      matrix.makeScale(w,scale*(k===4&&!full?.62:1),w)
      matrix.premultiply(rotation.makeRotationY(a))
      matrix.setPosition(x,y,z)
      mesh.setMatrixAt(mesh.count,matrix)
      if(full)shade.setRGB(tone,tree.dx,tree.dz)
      else shade.setRGB(tone*1.02,tone*.94,tone*.93)
      mesh.setColorAt(mesh.count++,shade)
    }
    this.remote?.finish()
    for(const mesh of this.groups){
      if(mesh.capacity)continue
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,mesh.count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
}
function onTile(X,Z,x,z){return X>=x-HALF&&X<x+HALF&&Z>=z-HALF&&Z<z+HALF}
export function grow(city,data,pixel,ao,lod,quality){
  const {x,z,props,lines}=data
  const flora=[]
  const habitat=plantingAreas(data.areas)
  const seed=hash((x*1543+z*3081+172873)|0)
  const randAt=(X,Z)=>random(hash(Math.round(X*19)*58123+Math.round(Z*19)*3261))
  const plant=(X,Z,k,scale,force=false,low=false,kind=null)=>{
    if(!onTile(X,Z,x,z))return
    const shade=pixel(X,Z)
    if(!force){
      if(shade<0||shade>46)return
      if(openApron(X,Z)||stationGarden(X,Z))return
      // Unobstructed lawns in front of the surveyed Moscow Avenue slabs.
      if(X>3194&&X<3232&&((Z>-3467&&Z<-3390)||(Z>-3246&&Z<-3212)))return
      if(X>3639&&X<3674&&Z>-4588&&Z<-4547&&k!==4)return
      if(X>-64&&X<-15&&Z>1116&&Z<1169&&Math.abs((X+28)*.648+(Z-1133)*.755)<11)return
      if(dist2(X,Z,64.5,12.1)<32**2||dist2(X,Z,1006,2298)<23**2)return
      if(X>1068&&X<1270&&Math.abs(.809*X+Z-3224)<17)return
      if(X<5&&X>-85&&Math.abs(.668*X+.744*Z-17)<14)return
      if(X>6&&X<23&&Z>5&&Z<25)return
      if(dist2(X,Z,249,-9)<17**2)return
      if(X>76&&X<106&&Z>24&&Z<51&&Math.abs((X-89)*.74-(Z-39)*.67)<6.71)return
      if(Z>888&&Z<949&&Math.abs(.961*(X-1185)-.275*(Z-882))<9.5)return
      if(pixel(X+.69,Z)>49||pixel(X-.69,Z)>49||pixel(X,Z+.69)>49||pixel(X,Z-.69)>49)return
      if(city.buildings.at(X,Z).some(o=>inArea(X,Z,o)))return
      if(flora.some(o=>dist2(o.x,o.z,X,Z)<(low?.969:k===4?2:12)))return
      if(!kind)kind=habitat(X,Z)
      if(kind.type==='clear')return
      if(kind.type==='needleleaved'&&k!==4)k=3
      if(kind.type==='broadleaved'&&k===3)k=0
      if(['scrub','shrubbery','grassland','wetland','heath'].includes(kind.type)&&k!==4){
        k=4;scale*=.367
      }
    }
    const rnd=randAt(X,Z)
    const a=rnd()*TAU,pine=k===3&&(stationGarden(X,Z)||a>Math.PI)
    const tone=(.816+.28*rnd())*(pine?1.091:1),wide=(.786+.489*rnd())*(pine?.885:1)
    const ground=lod===0?height(city,X,Z):city.height(X,Z)
    let dx=0,dz=0
    if(lod===0&&k!==4){
      dx=clamp(height(city,X+.5,Z)-height(city,X-.5,Z),-.51,.51)
      dz=clamp(height(city,X,Z+.5)-height(city,X,Z-.5),-.51,.51)
    }
    const bed=force&&k!==4&&shade>0x007000&&shade!==0x0000ff
    flora.push({x:X,z:Z,y:ground-Math.min(.128,.087*scale),k,a,scale,tone,wide,pine,low,dx,dz,bed})
    if(lod<2){
      spot(ao,X,Z,scale*(k===4?3.984:5.2),scale*(k===4?3.784:5),.35)
      spot(ao,X,Z,scale,scale,.65)
    }
  }
  parkGroves(city,data,plant)
  stationPlanting(data,plant)
  theatreTrees(city,data,plant)
  for(const p of props)if(p.type==='tree'||p.type==='shrub'){
    const r=randAt(p.x,p.z),kind=r()
    const k=p.type==='tree'?specimen(p.tags,kind<.18?1:kind<.33?2:0):4
    // Mapped shrubs of a recently planted flowerbed should not have
    // the same canopy as mature, freestanding roadside bushes.
    const border=data.areas.some(q=>q.tags?.landuse==='flowerbed'&&inArea(p.x,p.z,q))
    const scale=border&&!(p.h>0)?(k===4?.101+.055*r():.391):p.h>0?clamp(p.h/(k===4?4.7:12.4),.117,2.489):p.type==='tree'?.823+.38*r():.32+.25*r()
    plant(p.x,p.z,k,scale,true)
  }
  for(const o of lines)if(o.k===12||o.k>=3&&o.k<=6){
    const p=o.p
    for(let j=2;j<p.length;j+=2){
      const X=p[j-2],Z=p[j-1],len=Math.hypot(p[j]-X,p[j+1]-Z)
      if(len<5||Math.min(X,p[j])>x+122||Math.max(X,p[j])<x-122||Math.min(Z,p[j+1])>z+122||Math.max(Z,p[j+1])<z-122)continue
      const u=(p[j]-X)/len,v=(p[j+1]-Z)/len,spacing=o.k===12?6.7:11.2
      const near=Math.max(0,u*(x-X)+v*(z-Z)-157)
      for(let a=Math.floor(near/spacing)*spacing+6;a<len-2&&a<near+342;a+=spacing){
        for(const s of o.k===12?[0]:[-1,1]){
          // Deterministic station and side, independent of tile or LOD.
          const rnd=random(hash(o.id*85393+j*13781+Math.round(a*13)+s*193))
          const d=s*(o.w*.5+3.45+rnd()*3.15)
          const bx=X+u*a-v*d,bz=Z+v*a+u*d
          if(!onTile(bx,bz,x,z))continue
          const canopy=city.vegetation(bx,bz,true)
          if(o.k!==12&&rnd()>.034+1.481*canopy)continue
          const species=hash(o.id*917+Math.floor(a/67)*331+s*763)/4294967296
          const k=rnd()<.79?(species<.205?1:species<.478?2:0):rnd()<.7?1:0
          plant(bx,bz,specimen(o.tags,k),.599+.352*canopy+.47*rnd())
        }
      }
    }
  }
  // The actual garden edge on Oktyabrsky is set back from the corner.
  const planted=[[-1,65],[2,71],[8,84],[10,90],[13,99],[22,76],[19,82],[26,101],[19,106],[25,112],[-72,71],[-83,85],[-95,94],
    [-117,109],[-135,123],[32,14],[34,21],[38,27],[47,32],[50,41],[77,28],[85,18],[4,-23],[-1,-35],
    [883.79,761.49],[882.29,755.68],[880.79,749.87],[879.04,743.09],[877.29,736.32],[874.79,726.63],[873.29,720.82],
    [888.3,784.1],[885.5,791.9],[3694.8,-4593.7],[3691.3,-4592],[3694.7,-4581.22],[3692.6,-4569.4]]
  for(let i=0;i<planted.length;i++){
    const [X,Z]=planted[i]
    if(onTile(X,Z,x,z)&&!city.blocked(X,Z))plant(X,Z,i%3===0?1:0,.82+.34*randAt(X,Z)(),true)
  }
  // Edges of cottage plots carry wind shelter and fruit trees. Avoid
  // pedestrian gaps, porches and the surveyed gate approaches.
  for(const o of data.buildings){
    if(!residence(o))continue
    const q=garden(city,o)
    if(!q.f)continue
    const r=random(o.id^0x52d34f)
    const density=city.vegetation(o.x,o.z,true)
    for(const side of [-1,1]){
      const t=side<0?q.low+1.383:q.high-1.574
      const a=along(q.f,t,-Math.min(q.depth+1.683,2.51+r()*3.413))
      if((q.gas||r()<.206+.935*density)&&!city.blocked(...a))plant(...a,r()<.313?1:0,.51+.381*r())
      const n=Math.floor(2.723+r()*3.251)
      for(let j=0;j<n;j++){
        const d=t+(.5-r())*2.983
        if(Math.abs(d-q.walk)<1.02||Math.abs(d-q.gate)<1.969)continue
        const pt=along(q.f,d,-.97-.816*j)
        if((r()<.34+density*.779||q.gas)&&!city.blocked(...pt))plant(...pt,4,.219+.444*r())
      }
    }
    if(q.gas){
      for(const [t,h] of [[-5.39,.58],[7.8,.72],[8.43,.611]]){
        const p=along(q.f,t,-2.39)
        if(!city.blocked(...p))plant(...p,4,h,true)
      }
    }
  }
  const nearCenter=Math.hypot(x,z)<130
  const grid=SIZE/29
  for(let i=0;i<29;i++)for(let j=0;j<29;j++){
    // Stable stratified points. Changing viewing distance can't reroll a tree
    // or move it a few metres sideways at the edge of a tile.
    const rnd=random(hash(seed^((i*29+j+1)*863)))
    const X=x-HALF+(i+.06+rnd()*.88)*grid,Z=z-HALF+(j+.06+rnd()*.88)*grid
    const color=pixel(X,Z)
    if(color<0||color>48)continue
    const canopy=city.vegetation(X,Z,true)
    const forest=color>11||canopy>.705
    const density=color>11?.483+.553*canopy:.013+.931*canopy**1.69
    const chance=(nearCenter?.36:1)*(lod===2?.625:1)*quality.trees*density
    if(rnd()>chance)continue
    const aspect=hash(Math.floor(X/61)*737+Math.floor(Z/57)*11173)/4294967296
    const kind=habitat(X,Z)
    if(kind.type==='clear')continue
    const old=forest&&aspect<.34&&rnd()<.61?3:rnd()<.18+.31*aspect?1:rnd()<.26?2:0
    const k=speciesAt(kind.type,forest,aspect,randAt(X,Z)(),old)
    const shrub=rnd()<(forest?.099:.374)
    if(kind.type==='grassland'||kind.type==='heath'){
      if(canopy>.61&&rnd()<.174)plant(X,Z,4,.119+.326*rnd(),false,false,kind)
    }else if(k===4||shrub&&kind.type!=='needleleaved'){
      const size=kind.type==='scrub'?.234+.431*rnd():.208+.4*rnd()
      plant(X,Z,4,size,false,false,kind)
    }else{
      const age=clamp(.467+.479*canopy+.238*aspect+.41*rnd(),.41,1.52)
      plant(X,Z,k,age*(rnd()<.109?.553:1),false,false,kind)
    }
  }
  // Juveniles are deliberately generated last. Changing detail must never
  // displace a collidable adult tree or give an old tree a different age.
  if(lod===0)for(let i=0;i<36;i++)for(let j=0;j<36;j++){
    const rnd=random(hash(seed^((i*36+j+1)*137869)))
    const X=x-HALF+(i+rnd())*SIZE/36,Z=z-HALF+(j+rnd())*SIZE/36
    const color=pixel(X,Z)
    if(color<0||color>46)continue
    const canopy=city.vegetation(X,Z,true)
    if(color<11&&canopy<.58)continue
    const h=habitat(X,Z)
    const brush=h.type==='scrub'||h.type==='shrubbery'
    if(!brush&&(h.type==='grassland'||h.type==='heath'||h.type==='clear'))continue
    const chance=(brush?.83:h.park?.081:color>11?.616:.346)*quality.trees
    const density=shelter(X,Z)
    if(rnd()>chance*(.17+density*1.418))continue
    const n=1+Math.floor(rnd()*(brush?4:3)*density)
    for(let i=0;i<n;i++){
      const d=i>0?2.894:0
      const scale=(.088+.304*rnd())*(brush?1.39:.445+density)
      plant(X+d*(rnd()-.5),Z+d*(rnd()-.5),4,scale,false,true,h)
    }
  }
  return flora
}
