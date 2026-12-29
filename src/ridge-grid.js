// Absolute metres east/south in the city's projection. The outer field is
// used solely for scenery. All movement and local collision use the 16 m grid.
export const ridgeEdge=40960
const span=128, side=641, total=side*side
export class RidgeGrid{
  constructor(data){
    if(data.byteLength!==total*3)throw new Error('Повреждены данные дальнего рельефа')
    this.elevation=new Int16Array(data,0,total)
    this.surface=new Uint8Array(data,total*2)
    const h=this.elevation
    for(let i=0;i<total;i+=side)for(let k=i+1;k<i+side;k++)h[k]+=h[k-1]
  }
  height(x,z){
    const u=Math.max(0,Math.min(side-1.00001,(x+ridgeEdge)/span))
    const v=Math.max(0,Math.min(side-1.00001,(z+ridgeEdge)/span))
    const col=u|0,row=v|0,i=col+row*side,fu=u-col,fv=v-row,a=this.elevation
    return (a[i]*(1-fu)+a[i+1]*fu)*(1-fv)+(a[i+side]*(1-fu)+a[i+side+1]*fu)*fv
  }
  colourIndex(x,z){
    const a=Math.max(0,Math.min(side-1,Math.round((x+ridgeEdge)/span)))
    const b=Math.max(0,Math.min(side-1,Math.round((z+ridgeEdge)/span)))
    return this.surface[a+b*side]
  }
}
