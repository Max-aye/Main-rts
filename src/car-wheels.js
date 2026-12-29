import {mix,TAU} from './geo.js'
import {trackHalf} from './fleet.js'
import {V,style,trim,dark,chrome,rim,side} from './coachwork.js'

const tread=style(V.tread,0x353639),rubber=style(V.tyre,0x2d3034),cavity=style(V.base,0x101216)
const grey=style(V.wheel,0x63696c),rotor=style(V.disc,0x727170),nut=style(V.metal,0xbec4c5)

// The hub, sidewall, shoulder and tread are surfaces of revolution. The
// face has open spaces between the spokes through to the recessed rotor.
export function wheels(c,S){
  const bus=c.bus,r=c.tyre,H=c.tread*.5,R=r*(bus?.575:c.rim===2?.606:c.clad?.654:.671)
  const spokes=[6,5,8,10,5][c.rim]
  const n=S.steps(40,20,10)
  const x0=trackHalf(c)
  for(const s of [-1,1])for(let axle=0;axle<2;axle++){
    const z=c.axles[axle],x=x0*s
    S.joint=1+axle*2+Number(s>0)
    const wheel=(a,size,step)=>[x+s*step,r+size*Math.cos(a*TAU),z+size*Math.sin(a*TAU)]
    const face=side(s)
    const ring=(mat,profile,reverse=false,tiles)=>{
      S.patch(mat,face,n,profile.length-1,(u,v,i,j)=>{
        const [radius,d,shade=1]=profile[j]
        const p=wheel(u,radius,d)
        p.push(shade)
        return p
      },{
        flip:reverse?s<0:s>0,tiles
      })
    }
    const disc=(mat,r0,r1,depth)=>ring(mat,[[r0,depth],[r1,depth]])
    // Positive tangent around the X axis. Cross(tangent, radial)=-X.
    if(S.far){
      ring(rubber,[[R,H],[r*.961,H],[r,H*.38],[r,-H]])
      disc(rim,.001,R,H+.002)
      continue
    }
    const a=H*.81,back=-H*.876
    ring(tread,S.near?[[r*.961,back],[r*.997,-H*.566],[r,0],[r*.997,H*.56],[r*.961,H*.876]]:
                          [[r*.967,back],[r,0],[r*.967,H*.876]],true)
    ring(rubber,S.near?[[R*.979,a,.74],[R+.008,H*.931,.87],[r*.817,H*1.011,1.3],[r*.886,H,.94],[r*.961,H*.876,.98]]:
                         [[R,a],[r*.842,H],[r*.967,H*.876]])
    ring(cavity,[[.001,-H*.905],[r*.77,-H],[r*(S.near?.961:.967),back]],true)
    ring(rim,[[R*.878,a],[R*.956,a+.004],[R,a,.84],[R+.003,a-.004,.44]])
    const h=a+.001
    disc(cavity,.001,R*.931,h-.054)
    if(S.near){
      ring(grey,[[R*.891,h-.06,.32],[R*.896,h,.82]])
      disc(rotor,.02,R*.738,h-.042)
      ring(grey,[[R*.244,h-.043],[R*.23,h-.012]])
      for(const i of [0,.5]){
        ring(dark,[[R+.01+i*.011,H*.958],[R+.012+i*.011,H*.964]])
      }
    }else disc(cavity,.001,R*.888,h-.021)
    if(bus){
      const ext=axle===0?1:0
      ring(grey,[[.001,h+.029*ext],[R*.406,h+.026*ext],[R*.551,h-.02],[R*.836,h-.025],[R*.85,h]])
      for(let j=0;j<spokes;j++){
        const sum=j/spokes
        if(S.near){
          S.ball(dark,wheel(sum,R*.693,h-.019),[.009,R*.103,R*.103],6,4)
          S.ball(nut,wheel(sum,R*.36,h+.031*ext),[.023,.014,.014],6,3)
        }
      }
      continue
    }
    const dual=c.rim===1||c.rim===4
    for(let i=0;i<spokes;i++){
      const origin=(i+.5)/spokes
      for(const offset of dual?[-1,1]:[0]){
        const u=S.near?[0,.22,.52,.83,1]:[0,1]
        const path=(t,v,d)=>{
          const e=R*mix(.186,.903,t)
          const wide=(c.rim===0?.025:c.rim===2?.014:.0125)+(.006-.012*t)*(1-Math.abs(offset)*.38)
          const theta=(wide*v/e+(c.rim===4?.086:0)*t+offset*(.065+.201*t))/TAU
          return wheel(origin+theta,e,h+.007-.008*t+.014*Math.sin(t*Math.PI)-d)
        }
        if(S.near){
          S.patch(rim,face,u,[-1,-.74,.65,1],(t,v)=>path(t,v,.005*v*v))
          for(const j of [-1,1]){
            S.patch(grey,face,u,1,(t,q)=>path(t,j,.005+.024*q),{flip:s===-j})
          }
        }else S.patch(rim,face,1,1,(t,v)=>path(t,2*v-1,0))
      }
    }
    ring(rim,[[.001,h+.019],[R*.187,h+.016],[R*.259,h+.012],[R*.318,h-.003]])
    if(S.near){
      disc(trim,.001,R*.143,h+.021)
      disc(chrome,R*.101,R*.121,h+.022)
      for(let i=0;i<5;i++){
        const angle=(i+.5)/5
        const base=wheel(angle,R*.215,h+.014)
        S.ball(dark,base,[.0034,.0124,.0124],5,3)
        S.tube(nut,[base,wheel(angle,R*.215,h+.022)],.0078,6,true)
      }
    }
  }
  S.joint=0
}
