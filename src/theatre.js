import {edge,random,TAU} from './geo.js'
import {M,local,tint,pos} from './mesh.js'
import {roofSurface} from './buildings.js'

// The position, width, returns and outline of the rear wing are surveyed.
// The height of the fly tower, bay spacing and details are estimates from
// views of the east entrance, the north walk and the service court.
const pale=0xbcb7ad,linen=0xccc6bc,grey=0x9e9a90,marble=0x86776b
const slate=0x3c4041,metal=0xa7a6a0,zinc=0x858985,patina=0x555d5d
const bay=5.964
const cut=(b,f,x,y,d,w,h,col=slate,m=M.plain)=>b.face(f,x,y,d,w,h,col,m)
function cap(b,f,x,y,d,w,depth=.51){
  b.box(f,x,y,d,w,.112,depth,slate,M.metal,5)
  b.box(f,x,y+.062,d+.036,w+.078,.078,depth+.079,zinc,M.metal,5)
}
function wing(b,o,y,near,medium){
  const ring=o.rings[0],rnd=random(o.id)
  for(let i=0;i<ring.length*.5;i++){
    const f=edge(ring,i),w=f.len
    if(i===10)continue
    const stage=i<5||i===6||i===8||i===12||i===14
    const stone=stage?0xafa99d:i===7||i===13?0xc1bcb2:pale
    b.face(f,w*.5,y-2.27,0,w,17.92,tint(stone,.746),M.revetment,null,stone)
    cut(b,f,w*.5,y-.53,.036,w,1.52,marble,M.formed)
    if(medium)cap(b,f,w*.5,y+15.627,0,w+.12,.284)
    if(stage){
      if(i===2){
        b.box(f,w*.5,y-.1,.1,8.52,7.63,.464,grey,M.formed)
        cut(b,f,w*.5,y+.24,.372,6.42,6.73,0x596165,M.gate)
        if(medium)b.box(f,w*.5,y+7.13,.934,8.146,.23,2.284,grey,M.formed,1)
      }
      if(w>6)for(let k=1;k<=Math.floor(w/4.5);k++)
        cut(b,f,k*w/(1+Math.floor(w/4.5)),y+12.96,.053,1.77,.951,slate,M.vent)
      continue
    }
    const n=i===7||i===13?6:8
    for(let k=0;k<n;k++){
      const left=w*(k+.5)/n
      const returnWall=i===7||i===13
      const width=returnWall?1.38:1.817
      const hasWindow=!returnWall||k%3===0
      if(medium)b.box(f,w*k/n+.163,y+.3,.104,.352,15.46,.375,linen,M.revetment,1)
      if(!hasWindow)continue
      const height=returnWall?2.36:3.413
      for(let j=0;j<3;j++){
        const Y=y+1.31+4.442*j
        if(returnWall&&j<1)continue
        cut(b,f,left,Y,.045,width+.18,height+.174,0x505150)
        cut(b,f,left,Y+.073,.062,width,height,tint(0x7d8485,.77+.227*rnd()),M.foyer)
        if(near){
          cut(b,f,left,Y+.072,.085,.064,height,metal,M.metal)
          cut(b,f,left,Y+height*.764,.086,width,.062,metal,M.metal)
          b.box(f,left,Y-.013,.112,width+.32,.114,.262,zinc,M.metal,5)
        }
      }
      if(medium&&!returnWall){
        const x=left+w*.38/n
        b.box(f,x,y+.63,.122,.113,15.007,.461,grey,M.formed,1)
        if(near&&k%3===1){
          b.pole(f,x+.116,y+.16,.246,.086,15.379,zinc,M.metal,6)
          for(let j=0;j<6;j++)b.pole(f,x+.116,y+.52+j*2.7,.246,.099,.063,slate,M.metal,6)
        }
      }
    }
  }
  roofSurface(b,o.rings,y+15.593,0x696b66)
}
function flyTower(b,f,y,near,medium){
  const X=.406,D=-38.08
  b.box(f,X,y+15.424,D,20.86,10.392,18.423,0xbdb6a9,M.revetment,4)
  b.box(f,X,y+25.8,D,21.08,.256,18.624,0x696e6f,M.roof,4)
  for(const s of [-1,1]){
    b.box(f,X+s*9.146,y+15.491,D,3.519,10.534,18.713,0xaaa79d,M.revetment,4)
    if(medium){
      cap(b,f,X+s*9.146,y+25.908,D,3.63,18.801)
      for(let k=0;k<4;k++)cut(b,f,X+s*9.173,y+23.53+k*.308,D+9.412,1.683,.186,0x525354,M.vent)
    }
  }
  if(!medium)return
  b.box(f,X,y+26,D,3.756,1.69,4.632,0x737371,M.metalSkin,4)
  for(const s of [-1,1]){
    b.pole(f,X+s*1.74,y+26.03,D+.799,.084,3.525,zinc,M.metal,6)
    b.pole(f,X+s*.985,y+26.58,D-.813,.057,4.116,zinc,M.metal,6)
    for(const n of [-1,1])b.box(f,X+s*1.74,y+28,D+.799+n*.38,.189,1.377,.234,0xbfbbb2,M.metal)
    for(const t of [-1,1]){
      const x=s*13.43,d=t>0?-15.3:-53.49
      b.box(f,x,y+15.56,d,2.235,1.03,1.651,0x92918a,M.vent,4)
      b.box(f,x,y+16.58,d,2.376,.102,1.778,0xb9b5b1,M.metal)
    }
    if(near)for(let j=0;j<4;j++){
      const x=s*(4.4+j*1.917)
      b.box(f,x,y+15.51,-12.1,1.145,.753,6.619,0x828684,M.metal,4)
      for(let k=-2;k<3;k++)b.box(f,x,y+16.258,-12.1+k*1.413,1.279,.049,.048,slate,M.metal)
    }
  }
}
// Tall window modules. Their interior drapes are evaluated in the local
// glazing coordinates and remain behind the glass during a camera pan.
function pane(b,f,x,y,d,w,h,near,flank=false){
  cut(b,f,x,y-.082,d,w+.162,h+.16,0x313236)
  cut(b,f,x,y,d+.014,w,h,flank?0x919da3:0x727d84,M.foyer)
  if(near){
    for(const s of [-1,1])b.box(f,x+s*w*.5,y-.024,d+.067,.052,h+.046,.181,slate,M.metal,5)
    b.box(f,x,y-.111,d+.107,w+.235,.129,.332,zinc,M.metal,5)
  }
}
// Five cast reliefs. These are small, original silhouette studies, not
// facsimiles of the sculptors' portrait details.
function relief(b,f,x,y,i,near){
  b.box(f,x,y-1.339,.765,2.822,2.678,.695,0x354044,M.formed,1)
  b.box(f,x,y-1.291,1.108,2.721,2.555,.154,0x60696a,M.formed,1)
  const p=(u,v,d)=>pos(f,x+u,y+v,d)
  const at=(a,rx,ry,z)=>p(rx*Math.cos(a),ry*Math.sin(a),z)
  const n=near?20:10
  for(let j=0;j<n;j++){
    const a=TAU*j/n,z=a+TAU/n
    b.tri(at(a,.96,1.064,1.211),at(z,.96,1.064,1.211),p(0,0,1.211),0x293535)
    b.quad(at(a,1.001,1.103,1.174),at(z,1.001,1.103,1.174),
      at(z,.95,1.06,1.307),at(a,.95,1.06,1.307),0x899190)
    if(near)b.quad(at(a,.95,1.06,1.307),at(z,.95,1.06,1.307),at(z,.91,1.012,1.199),at(a,.91,1.012,1.199),patina)
  }
  const side=i===-2||i===1?-1:1,offset=i===0?0:side*.097
  function raised(u,v,d,w,h,depth,c){
    const [X,Y,Z]=p(u,v,d)
    b.ball(X,Y,Z,w,h,depth,c,M.plain,near?10:6,near?7:4)
  }
  raised(0,-.669,1.261,.684,.314,.215,0x667474)
  raised(offset*.35,-.303,1.313,.254,.346,.166,0x606e6c)
  raised(offset,.186,1.319,.389,.526,.214,0x89918c)
  raised(-offset,.413,1.306,.395+i*.013,.372,.171,patina)
  if(near){
    raised(offset*2.35,.116,1.503,.138,.13,.091,0x909a96)
    raised(offset*.15,-.862,1.403,.507,.088,.054,0x485957)
    for(const s of [-1,1])b.rod(p(.383*s,-.443,1.406),p(0,-.796,1.49),.054,0xa0aaa4,M.plain,5)
    for(let k=0;k<6;k++){
      const a=TAU*(.226+.093*k)
      raised(.341*Math.cos(a)-offset*.7,.21+.429*Math.sin(a),1.462,.103,.119,.052,tint(patina,1.14+.09*(k%2)))
    }
  }
}
function grille(b,f,x,y,d,w,near){
  // Paired fan-like metal straps across the lower entrance glazing.
  const col=0xb6a477
  const p=(u,v)=>pos(f,x+u*w,y+v,d)
  function strap(a,c,g,h,width=.034){
    const len=Math.hypot((a-g)*w,c-h),u=(c-h)*width*.5/len/w,v=(g-a)*w*width*.5/len
    b.quad(p(a-u,c-v),p(g-u,h-v),p(g+u,h+v),p(a+u,c+v),col,M.metal,null,[-f.v,0,f.u])
  }
  for(const s of [-1,1]){
    strap(0,.01,s*.446,1.871)
    strap(.448*s,.023,0,1.807)
    if(near){
      strap(.409*s,.01,.231*s,.941)
      strap(.23*s,.94,.46*s,1.297)
      strap(.412*s,.199,.13*s,.708)
      strap(.004*s,1.134,.436*s,1.795)
    }
  }
  if(near){
    cut(b,f,x,y,d+.006,.032,1.884,col,M.metal)
    cut(b,f,x,y+.201,d+.004,w,.053,col,M.metal)
  }
}
function gates(b,f,x,y,w,near,medium){
  cut(b,f,x,y+.367,.291,w,2.734,0x141d20)
  const pitch=(w-.157)/4
  for(let j=0;j<4;j++){
    const t=x+pitch*(j-1.5)
    cut(b,f,t,y+.472,.339,pitch-.068,2.365,0x1d2121,M.glass)
    b.box(f,t+pitch*.484,y+.411,.387,.057,2.613,.078,patina,M.metal,5)
    if(near)b.box(f,t,y+2.416,.388,pitch,.065,.091,metal,M.metal,5)
    if(medium)grille(b,f,t,y+.453,.463,pitch-.05,near)
    if(near)b.pole(f,t+(j%2?-.371:.371),y+1.236,.564,.033,.518,0xd7c998,M.metal,6)
  }
  b.box(f,x,y+2.963,.482,w,.423,.542,0x332e27,M.formed,1)
  if(near){
    cut(b,f,x,y+2.997,.779,w*.273,.253,0x25231f,M.metal)
    for(const s of [-1,1])b.box(f,x+s*w*.343,y+3.173,.852,.466,.054,.146,0xf5c990,M.light)
  }
}
function doors(b,g,f,y,near){
  b.contacts?.stairs(f,0,-.03,39.971,2.372,3.396,y,y+.413)
  b.box(f,0,y-.318,1.138,39.99,.664,2.55,0x7f746d,M.formed,5)
  b.box(f,0,y+.34,1.181,40.014,.073,2.5,0xa8988b,M.formed,5)
  for(let i=0;i<3;i++){
    const h=y+.411-i*.137,d=2.403+i*.341
    b.box(f,0,h-.154,d,40.067,.106,.428,0x706459,M.formed,5)
    b.box(f,0,h-.051,d+.064,40.094,.051,.391,0xa29588,M.formed,5)
    if(near)for(let k=-13;k<=13;k++){
      cut(b,f,k*1.442,h-.137,d+.217,.014,.091,slate)
      b.flat(f,k*1.442,h+.003,d+.059,.013,.362,0x5d584f)
    }
  }
  if(near)for(const [x,name] of [[-6.03,'Н. П. ЗАДОРНОВ'],[4.30,'Н. Н. ЯРЦЕВА']]){
    // The survey locates the plaques to the nearest bay, not the centimetre.
    const t=x<0?-8.943:2.983
    b.box(f,t,y+1.803,1.924,.788,.618,.074,0x343e3b,M.formed,1)
    b.face(f,t,y+2.064,1.967,.729,.102,0xffffff,M.sign,g.lettering.label(name,'#38423e','#cac4ae','raw'))
    for(let j=0;j<4;j++)cut(b,f,t,y+1.918+j*.032,1.968,.452+.036*(j%3),.007,0x948e80)
  }
}
function entrance(b,g,f,y,near,medium){
  cut(b,f,0,y-1.42,.0,40.061,17.1,grey,M.revetment)
  doors(b,g,f,y,near)
  // Recesses in front of the five sets of paired doors.
  for(let i=-2;i<=2;i++){
    const x=i*bay
    b.box(f,x,y+3.46,.327,bay-.552,12.189,.591,pale,M.revetment,1)
    b.box(f,x,y+4.404,.684,3.291,11.31,.172,linen,M.revetment,1)
    b.box(f,x,y+3.133,.694,2.139,1.187,.278,0x514b44,M.formed,1)
    for(const s of [-1,1]){
      const t=x+1.75*s
      b.box(f,t,y+3.201,.776,1.552,12.644,.528,pale,M.revetment,1)
      if(medium){
        b.box(f,x+2.331*s,y+3.612,.937,.332,12.145,.827,grey,M.revetment,1)
        b.box(f,x+1.51*s,y+3.297,1.064,.061,12.538,.112,0xa9a397,M.formed,1)
      }
    }
    gates(b,f,x,y,bay-1.147,near,medium)
    pane(b,f,x,y+5.661,.802,2.474,3.985,near)
    pane(b,f,x,y+12.826,.802,2.363,1.677,near)
    if(medium)relief(b,f,x,y+11.226,i,near)
    else cut(b,f,x,y+9.928,1.009,2.864,2.62,patina,M.formed)
  }
  for(let j=0;j<=5;j++){
    const x=(j-2.5)*bay
    const outer=j===0||j===5
    b.box(f,x,y+.358,.994,1.005,15.804,1.801,linen,M.revetment,5)
    b.contacts?.rect(f,x,.948,1.025,1.904)
    if(medium){
      b.box(f,x,y+.392,1.017,1.039,.435,1.868,marble,M.formed,5)
      b.box(f,x+.296,y+.833,1.889,.142,15.275,.152,pale,M.revetment,5)
      cap(b,f,x,y+16.146,.963,1.077,1.949)
      const s=j<3?-1:1
      b.box(f,x+s*.633,y+3.62,.789,.26,12.18,1.326,grey,M.revetment,1)
      if(!outer)b.box(f,x-s*.696,y+3.513,.785,.211,12.216,1.024,metal,M.revetment,1)
    }
  }
  for(const s of [-1,1]){
    const x=17.568*s
    b.box(f,x,y+.318,.209,4.676,14.818,.391,pale,M.revetment,5)
    b.box(f,x,y+.369,.403,4.521,.544,.288,marble,M.formed,5)
    b.box(f,s*19.668,y+.42,.553,.684,15.264,1.33,linen,M.revetment,5)
    b.contacts?.rect(f,s*19.688,.539,.712,1.421)
    for(const t of [-1,1])for(const [a,h] of [[1.168,1.926],[5.49,3.874],[11.52,2.492]]){
      pane(b,f,x+.971*t,y+a,.446,1.62,h,near,true)
    }
    b.box(f,x,y+.517,.591,.338,14.873,.504,grey,M.revetment,5)
    if(medium){
      cap(b,f,x,y+15.096,.263,4.358,.39)
      b.box(f,s*19.63,y+.364,.523,.774,.449,1.493,marble,M.formed,5)
      for(let j=0;j<4;j++)cut(b,f,x,y+3.47+j*.423,.412,4.17,.071,0xaaa79c,M.metal)
    }
  }
}
export function theatre(b,g,city,o,lod=0){
  const y=city.height(o.x,o.z)
  const front=edge(o.rings[0],10),f=local(front,front.len*.5)
  const near=lod===0,medium=lod<2
  wing(b,o,y,near,medium)
  flyTower(b,f,y,near,medium)
  entrance(b,g,f,y,near,medium)
}

// Separate service building on the south-east side of the square.
export function theatreService(b,g,city,o,lod=0){
  const y=city.height(o.x,o.z),ring=o.rings[0]
  for(let i=0;i<4;i++){
    const f=edge(ring,i),w=f.len
    b.face(f,w*.5,y-1.798,0,w,7.86,0x868783,M.revetment,null,0xdedbcf)
    b.box(f,w*.5,y-.47,.016,w,1.029,.184,0x948c80,M.formed,5)
    cap(b,f,w*.5,y+5.988,.041,w+.573,.864)
    const n=w>21?9:5
    for(let k=0;k<n;k++){
      const t=(k+.5)*w/n
      b.box(f,t-w*.5/n+.183,y+.501,.145,.472,5.457,.571,linen,M.revetment,5)
      if(lod===2)continue
      if(i===2&&k>2&&k<6){
        b.box(f,t,y+.226,.136,2.706,3.76,.303,0x797771,M.formed,1)
        cut(b,f,t,y+.393,.314,2.335,3.438,0x666762,M.gate)
      }else if(k%2===1){
        b.box(f,t,y+2.856,.029,1.6,1.444,.291,0xc0bcb2,M.revetment,1)
        cut(b,f,t,y+3.066,.181,1.284,1.122,0x424547,M.vent)
      }
    }
  }
  roofSurface(b,o.rings,y+6.062,0x848682)
}
