import {terraceGrades,stepDensity} from './terrace-grade.js'
// Plan distances along and across the axis of the river station. Knots are
// taken from the OSM rail alignment, stair landings and banks in the 2026
// extract. Heights are relative to the rendered water, not flood-gauge data.
const fence=[
 -792,73,-735,60,-680,55,-656,59,-634,53,-521,43,-498,47,-476,41,-423,36,-360,34,
 -299,29,-288,37,-277,40,-267,39,-256,35,-245,24,-198,24,-104,22
]
const shore=[
 -792,89,-771,85,-739,81,-732,71,-680,66,-663,70,-644,68,-630,62,-521,55,-505,58,-485,57,
 -471,52,-309,41,-294,52,-285,55,-272,56,-260,54,-248,48,-235,37,-120,33,-108,33,-94,55,-81,60,58,58,
 59,54,92,53,93,56,110,56,118,40,128,35,150,37,201,46,215,50,254,68,267,71,284,73,298,72,326,65,
 381,68,436,74,438,87,474,98,501,103,531,102,546,96,553,87,558,102,566,102,571,98,591,99,611,107,
 641,112,646,117,664,119,692,125,710,125,729,132,750,135,775,145,805,154,809,171,820,171,833,164,855,165,881,185
]
const apron=[122,10.8,142,10.06,180,13.07,217,15.77,250,18.02,276,21.64,303,25.33,341,31.54,371,38.64,401,42.84,424,45.89]
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=x=>{const a=clamp(x);return a*a*(3-2*a)}
export function linear(line,t){
  if(t<=line[0])return line[1]
  const n=line.length
  if(t>=line[n-2])return line[n-1]
  let i=0,j=n-2
  while(j-i>2){
    const c=((i+j)>>2)*2
    if(line[c]<=t)i=c
    else j=c
  }
  return line[i+1]+(line[j+1]-line[i+1])*(t-line[i])/(line[j]-line[i])
}
export const rail=[424,38,429,51,439,64,452,74,466,82,482,86,498,86,514,82,528,75,540,65,547,55,553,58,555,74,578,80,610,90,633,95,654,98,691,109,709,114,725,116]
// Inner and outer cable rails, following the two paths around the rotunda.
export const highRail=[552,56.2,571,60.3,587,63.9,599,66.5,604,71.3,608,76.8,614,79.7,621,80.3,625,78.8,629,73.1,634,74.4,649,77.6,680,84.2,696,87.7,707,90.6,727,97.6,742,102.9,771,115.1,796,122.2,811,127.6,830,123,852,130]
export const lowRail=[548,78.6,552,72.2,583,79.2,596,82.1,603,86.7,615,90.8,622,90.8,629,89.3,662,96.9,702,106.1,706,107.5,722,112.6,761,125.3,792,137.9,807,142.4,821,153.6,831,151]
export const lip=t=>linear(fence,t)
export const waterline=t=>linear(shore,t)
export const highWalk=t=>linear(apron,t)
export const upper=8.5,lower=3.5
export const courtLimit=430
export function plaza(t){
  if(t<416)return lower
  const raised=ramp((t-415)/43)
  const east=ramp((t-505)/93)
  return lower+raised*(3.52+1.23*east)
}
export function sideGrades(t,d,h,centre){
  const reach=waterline(t)
  const influence=ramp(Math.min((t+805)/63,(872-t)/58,(d+25)/18,(reach+14-d)/10))
  if(influence===0)return h
  let grade=centre
  if(t< -61){
    // South promenade: the path along the rail is level. A sloping bank
    // remains between this path and the river polygon.
    const top=lip(t)
    const a=clamp((d-top-1.42)/Math.max(5,reach-1.64-top))
    const y=upper-.156*clamp((d+12)/45)-(upper-.84)*a
    grade+=ramp((-61-t)/43)*(y-grade)
  }
  if(t>73){
    // The stair axes and bleachers separate the upper pavement from
    // volleyball courts and the skate park, with 5 m retaining walls.
    const landing=highWalk(t)
    const run=9.6+.58*ramp((t-189)/70)
    const retaining=ramp((t-136)/7)*ramp((434-t)/8)
    const w=clamp((d-landing-1.55*retaining)/(run*(1-retaining)+3.68*retaining))
    const next=plaza(t)
    const bowl=upper+(lower-upper)*w-.187*clamp(7*Math.min(w,1-w))
    const raised=1.031*ramp((t-206)/43)*ramp((346-t)/43)*(1-ramp((d+3)/17))
    let y=bowl+raised
    if(t>414){
      const cross=clamp((d-33-(t-430)*.112)/8.5)
      const ridge=upper+1.228*ramp((t-448)/151)
      const platform=ridge+(next-ridge)*cross
      y+=ramp((t-425)/20)*(platform-y)
      if(t<512&&t>450){
        const r=Math.hypot(t-481.58,d-63.45)
        y+=ramp((20-r)*.4)*(7.02-y)
      }
      if(t>529&&d>45){
        const top=t>547?linear(highRail,t):linear(rail,t),base=linear(lowRail,t)
        const f=ramp((t-529)/17)
        const a=ramp((d-top-1.47)/Math.max(3,base-top-6.61))
        const lower=4.04-.217*ramp((t-556)/54)-1.4*ramp((t-670)/35)+1.2*ramp((t-707)/87)
        y+=f*a*(Math.min(y,lower)-y)
      }
    }
    const inshore=t>548?linear(lowRail,t):t>529?linear(rail,t)+(linear(lowRail,t)-linear(rail,t))*ramp((t-529)/17):linear(rail,t)
    const edge=t>432?Math.min(reach,inshore+2.45):reach+1
    if(t>432&&d>edge){
      const f=clamp((d-edge)/Math.max(5,reach-edge))
      y+=(.524-y)*f*ramp((t-438)/17)
    }
    grade+=ramp((t-73)/60)*(terraceGrades(y,t,d)-grade)
  }
  return h+(grade-h)*influence
}
export function refinement(t,d){
  if(t< -790||t>870||d< -18||d>180)return 8
  if(t< -100){
    const i=lip(t)
    return d>=i-7&&d<=i+28?2:4
  }
  if(t<119){
    if(d>19&&d<42&&t> -2&&t<40)return .5
    return d>14&&d<62?2:4
  }
  const i=highWalk(t)
  if(stepDensity(t,d)===1)return 1
  if(d>i-8&&d<i+25||d>60&&d<171)return 2
  return 4
}
