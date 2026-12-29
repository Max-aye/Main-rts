// Subtract a convex volume from the indexed triangles added to a batch.
// Interpolate the original material, texture coordinates and normal at a
// cut. Whole triangles outside any one plane are reused without allocation.
function intersection(b,i,j,t){
  const k=b.count
  const channel=m=>b.v[i*8+m]+(b.v[j*8+m]-b.v[i*8+m])*t
  const color=m=>Math.round(b.c[i*4+m]+(b.c[j*4+m]-b.c[i*4+m])*t)
  const rgb=color(0)<<16|color(1)<<8|color(2)
  b.vertex([channel(0),channel(1),channel(2)],[channel(3),channel(4),channel(5)],
    rgb,b.c[i*4+3],channel(6),channel(7))
  return k
}
export function cutOpening(b,first,f,len,half,h,margin=2.527){
  const {x,z,u,v}=f,a=x*u+z*v,d=z*u-x*v
  const planes=[
    [0,-1,0,h],[u,0,v,margin-a],[-u,0,-v,len+margin+a],
    [-v,0,u,half-d],[v,0,-u,half+d]
  ]
  const signed=(p,i)=>p[0]*b.v[i*8]+p[1]*b.v[i*8+1]+p[2]*b.v[i*8+2]+p[3]
  const triangles=b.i.splice(first)
  loop:for(let k=0;k<triangles.length;k+=3){
    const i=triangles[k],j=triangles[k+1],l=triangles[k+2]
    for(const p of planes)if(signed(p,i)<0&&signed(p,j)<0&&signed(p,l)<0){
      b.i.push(i,j,l);continue loop
    }
    let rest=[i,j,l]
    for(const p of planes){
      const inside=[],outside=[]
      let from=rest.at(-1),s=signed(p,from)
      for(const to of rest){
        const t=signed(p,to)
        if((s<0)!==(t<0)){
          const id=intersection(b,from,to,s/(s-t))
          inside.push(id);outside.push(id)
        }
        if(t<0)outside.push(to)
        else inside.push(to)
        from=to;s=t
      }
      for(let m=2;m<outside.length;m++)b.i.push(outside[0],outside[m-1],outside[m])
      rest=inside
      if(rest.length<3)break
    }
  }
}
