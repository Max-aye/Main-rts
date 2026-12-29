// OSM multipolygons can consist of several separate, closed basins.
export const theatreBasins=-23728595
export const roundBasins=new Set([151804389,151804392,151808976])
export const stoneBasin=o=>o.id===theatreBasins||roundBasins.has(o.id)||o.id===-8465649
