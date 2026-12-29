import lines from './transit-data.json' with {type:'json'}

// Each signed index denotes an existing directed road, not a resampled
// spline through houses. Routes break at gaps in the public street data.
export const routes=lines
export function attachRoutes(ways){
  const starts=new Map()
  for(let id=0;id<lines.length;id++){
    for(const [ids,stops] of lines[id][4]){
      const paths=ids.map(i=>ways.get(Math.abs(i)-1)?.[i<0?1:0])
      if(paths.some((w,j)=>!w||j>0&&paths[j-1].to!==w.from))continue
      let previous=null
      for(let j=paths.length-1;j>=0;j--){
        const w=paths[j]
        const calls=stops.filter(s=>s[0]===j).map(s=>s[1]).filter(x=>x<w.len+.21)
        const node={id,w,calls,next:previous,remaining:w.len+(previous?.remaining||0)}
        if(node.remaining>194){
          if(!starts.has(w))starts.set(w,[])
          starts.get(w).push(node)
        }
        previous=node
      }
    }
  }
  return starts
}
export function nextCall(c){
  let node=c.service,d=-c.t
  while(node&&d<68){
    for(const x of node.calls){
      const delta=d+x
      if(delta<-.62||c.sinceStop+delta<32)continue
      return delta
    }
    d+=node.w.len;node=node.next
  }
  return Infinity
}
export function boardPhase(delay,total){
  if(!(delay>.36))return 0
  const t=Math.max(0,Math.min(1,(total-.19-delay)*1.39,(delay-.36)*1.43))
  return t*t*(3-2*t)
}
