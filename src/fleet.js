// Metres, facing -Z. Axle positions are measured from the centre of
// the body. The windscreen, side pillars and DLO are model specific.
// These are original silhouettes, not licensed models of particular cars.
export const fleet=[
  {
    name:'saloon',w:1.75,l:4.54,h:1.464,tyre:.302,tread:.195,axles:[-1.355,1.306],
    sill:.162,hip:.87,lift:.144,curve:.24,nose:.214,tail:.137,
    feet:[-1.265,1.704],eaves:[-.412,.864],crown:.076,taper:.174,
    pillar:.149,door:1.177,bonnet:.037,boot:.059,rim:0,face:0,
  },{
    name:'crossover',w:1.827,l:4.578,h:1.688,tyre:.363,tread:.224,axles:[-1.373,1.274],
    sill:.209,hip:1.002,lift:.192,curve:.266,nose:.245,tail:.115,
    feet:[-1.314,2.139],eaves:[-.519,1.698],crown:.072,taper:.144,
    pillar:.011,door:1.039,quarter:1.292,bonnet:.05,boot:.043,rim:1,face:1,clad:true,rails:true,
  },{
    name:'hatch',w:1.686,l:3.913,h:1.512,tyre:.295,tread:.182,axles:[-1.212,1.292],
    sill:.157,hip:.841,lift:.207,curve:.298,nose:.277,tail:.162,
    feet:[-1.272,1.824],eaves:[-.369,1.154],crown:.096,taper:.168,
    pillar:.169,door:1.19,bonnet:.035,boot:.046,rim:2,face:2,
  },{
    name:'shuttle',w:1.872,l:5.046,h:2.031,tyre:.335,tread:.205,axles:[-1.428,1.466],
    sill:.217,hip:1.086,lift:.04,curve:.123,nose:.178,tail:.106,
    feet:[-2.198,2.412],eaves:[-1.654,2.09],crown:.077,taper:.105,
    pillar:-.565,door:.75,quarter:.787,bonnet:.036,boot:.038,rim:2,face:3,slide:true,
  },{
    name:'bus',w:2.474,l:10.286,h:3.037,tyre:.484,tread:.261,axles:[-2.645,2.406],
    sill:.298,hip:1.327,lift:.008,curve:.052,nose:.189,tail:.105,
    feet:[-4.935,5.011],eaves:[-4.839,4.929],crown:.119,taper:.055,
    pillar:-3.67,door:-2.89,bonnet:.02,boot:.02,rim:3,face:4,bus:true,
  },{
    name:'estate',w:1.703,l:4.417,h:1.494,tyre:.3,tread:.188,axles:[-1.292,1.301],
    sill:.168,hip:.886,lift:.107,curve:.19,nose:.222,tail:.1,
    feet:[-1.291,2.103],eaves:[-.516,1.658],crown:.069,taper:.138,
    pillar:.046,door:1.023,quarter:1.084,bonnet:.034,boot:.042,rim:1,face:5,rails:true,
  },{
    name:'hybrid',w:1.763,l:4.496,h:1.492,tyre:.309,tread:.194,axles:[-1.345,1.341],
    sill:.154,hip:.844,lift:.263,curve:.317,nose:.283,tail:.132,
    feet:[-1.436,2.01],eaves:[-.27,.739],crown:.087,taper:.18,
    pillar:.166,door:1.245,bonnet:.038,boot:.055,rim:4,face:6,
  }
]
export const axleGap=car=>car.axles[1]-car.axles[0]
export const trackHalf=car=>car.w*.5-car.tread*.5-(car.bus?.051:.029)
export const archR=car=>car.tyre+(car.bus?.114:car.clad?.082:.057)
