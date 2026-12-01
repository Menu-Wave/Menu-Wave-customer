export const capacity=4;
export const colourNames=["Coral","Lemon","Lagoon","Leaf","Violet","Peach","Rose","Ocean"];
export const sortSolved = bottles => bottles.every(bottle=>!bottle.length || (bottle.length===capacity && bottle.every(value=>value===bottle[0])));
export function pour(bottles,from,to) {
  const source=bottles[from], dest=bottles[to];
  if(from===to||!source?.length||!dest||dest.length>=capacity)return bottles;
  const color=source.at(-1);
  if(dest.length&&dest.at(-1)!==color)return bottles;
  let count=0;
  while(count<capacity-dest.length&&source[source.length-1-count]===color)count++;
  return bottles.map((bottle,index)=>index===from?source.slice(0,source.length-count):index===to?[...dest,...Array(count).fill(color)]:bottle);
}
export function sortLevel(index) {
  const colors=Math.min(8,2+Math.floor(index/14));
  let seed=(index===6?107:index+1)*1789;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  const bottles=Array.from({length:colors+2},(_,i)=>i<colors?Array(4).fill(i):[]);
  const reverse=[];
  const seen=new Set([JSON.stringify(bottles)]);
  const target=8+Math.floor(index/4);
  for(let step=0;step<target;step++){
    const moves=[];
    for(const [from,source] of bottles.entries()){
      const color=source.at(-1);
      if(color===undefined)continue;
      for(const [to,dest] of bottles.entries()){
        if(from===to||dest.at(-1)===color)continue;
        for(let count=1; count<=Math.min(source.length,4-dest.length); count++){
          if(source[source.length-count]!==color)break;
          if(source.length!==count&&source[source.length-count-1]!==color)continue;
          if(!dest.length&&count===source.length)continue;
          const next=bottles.map((bottle,i)=>i===from?source.slice(0,-count):i===to?[...dest,...Array(count).fill(color)]:bottle);
          const key=JSON.stringify(next);
          if(!seen.has(key))moves.push({from,to,next,key});
        }
      }
    }
    if(!moves.length)break;
    const move=moves[Math.floor(random()*moves.length)];
    bottles.splice(0,bottles.length,...move.next);
    seen.add(move.key);
    reverse.push([move.to,move.from]);
  }
  return {bottles,solution:reverse.reverse()};
}
export function newSort(level=0, cleared={}) {
  return {level,bottles:sortLevel(level).bottles,history:[],extra:false,cleared,moves:0,complete:false};
}
