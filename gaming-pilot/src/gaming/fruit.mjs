export const fruitNames=["Strawberry","Lemon","Grape","Apple","Orange","Blueberry"];
const size=7;
const cells=49;
const kind=tile=>tile%10;
const power=tile=>Math.floor(tile/10);
export const fruitGoals=index=>{
  const count=index<15?1:index<35?2:3;
  return Array.from({length:count},(_,i)=>({fruit:(index+i*2)%6,count:7+Math.floor(index/6)+i}));
};
export function fruitRuns(board) {
  const runs=[];
  for(const stride of [1,7])for(let line=0;line<size;line++){
    const indices=Array.from({length:size},(_,i)=>stride===1?line*7+i:i*7+line);
    let start=0;
    for(let end=1;end<=7;end++){
      if(end<7&&kind(board[indices[end]])===kind(board[indices[start]]))continue;
      if(end-start>=3&&board[indices[start]]!=null)runs.push({indices:indices.slice(start,end),power:stride===1?1:2});
      start=end;
    }
  }
  return runs;
}
const adjacent=(a,b)=>a>=0&&a<49&&b>=0&&b<49&&
  Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7))===1;
const swapped=(board,a,b)=>board.map((v,i)=>i===a?board[b]:i===b?board[a]:v);
export function fruitSwaps(board) {
  const swaps=[];
  for(let a=0;a<cells;a++)for(const b of [a+1,a+7]){
    if(!adjacent(a,b))continue;
    const match=fruitRuns(swapped(board,a,b)).flatMap(run=>run.indices);
    if(match.includes(a)||match.includes(b)||power(board[a])===3||power(board[b])===3||(power(board[a])&&power(board[b])))swaps.push([a,b]);
  }
  return swaps;
}
function nextSeed(seed) {
  return (Math.imul(seed,1664525)+1013904223)>>>0;
}
function freshBoard(seed) {
  for(let attempt=0;attempt<500;attempt++){
    const board=[];
    for(let i=0;i<cells;i++){
      const blocked=[];
      if(i%7>=2&&board[i-1]===board[i-2])blocked.push(board[i-1]);
      if(i>=14&&board[i-7]===board[i-14])blocked.push(board[i-7]);
      const available=fruitNames.map((_,i)=>i).filter(i=>!blocked.includes(i));
      seed=nextSeed(seed);
      board.push(available[Math.floor(seed/2**32*available.length)]);
    }
    if(fruitSwaps(board).length)return {board,seed};
  }
  throw new Error("Unable to generate a Fruit Match board");
}
export function newFruit(level=0,cleared={}) {
  return {level,...freshBoard((level+1)*3659),moves:23-Math.floor(level/8),score:0,
    counts:Array(6).fill(0),cleared,result:null};
}
export function fruitTurn(state,a,b) {
  if(state.result||!adjacent(a,b))return null;
  const board=swapped(state.board,a,b);
  const frames=[{board:[...board],type:"swap",previous:{[a]:b,[b]:a}}];
  let runs=fruitRuns(board);
  const rainbow=[a,b].filter(i=>power(board[i])===3);
  const combo=Boolean(power(board[a])&&power(board[b]));
  if(!rainbow.length&&!combo&&!runs.some(r=>r.indices.includes(a)||r.indices.includes(b)))return null;
  const counts=[...state.counts];
  let seed=state.seed, score=state.score, reshuffled=false;
  for(let cascade=0;cascade<24;cascade++){
    const clear=new Set(runs.flatMap(run=>run.indices));
    const specials=new Map();
    for(const run of [...runs].sort((a,b)=>b.indices.length-a.indices.length)){
      if(run.indices.length<4)continue;
      const choices=cascade===0?[b,a,...run.indices]:run.indices;
      const spot=choices.find(i=>run.indices.includes(i)&&!power(board[i])&&!specials.has(i));
      if(spot!==undefined)specials.set(spot,(run.indices.length>=5?3:run.power)*10+kind(board[spot]));
    }
    const activated=new Set();
    function activate(i,colour=kind(board[i])) {
      if(activated.has(i))return;
      activated.add(i);clear.add(i);
      const p=power(board[i]);
      for(let j=0;j<cells;j++){
        if((p===1&&Math.floor(i/7)===Math.floor(j/7))||(p===2&&i%7===j%7)||(p===3&&kind(board[j])===colour))clear.add(j);
      }
    }
    if(cascade===0){
      for(const i of rainbow)activate(i,kind(board[i===a?b:a]));
      if(combo){activate(a);activate(b);}
    }
    if(!clear.size)break;
    for(const i of clear)if(power(board[i]))activate(i);
    frames.push({board:[...board],type:"pop",clear:[...clear]});
    for(const i of clear){
      counts[kind(board[i])]++;
      board[i]=specials.get(i)??null;
    }
    score+=clear.size*10*(cascade+1);
    const previous={};
    for(let col=0;col<7;col++){
      const stacked=[];
      for(let i=42+col;i>=0;i-=7)if(board[i]!=null)stacked.push({tile:board[i],from:i});
      for(let i=42+col;i>=0;i-=7){
        if(stacked.length){
          const {tile,from}=stacked.shift();
          board[i]=tile;
          if(from!==i)previous[i]=from;
        } else {
          seed=nextSeed(seed);
          board[i]=Math.floor(seed/2**32*6);
          previous[i]=i-7;
        }
      }
    }
    frames.push({board:[...board],type:"fall",previous});
    runs=fruitRuns(board);
  }
  if(runs.length||!fruitSwaps(board).length){
    const fresh=freshBoard(seed);
    board.splice(0,cells,...fresh.board);
    seed=fresh.seed;reshuffled=true;
    frames.push({board:[...board],type:"shuffle"});
  }
  const win=fruitGoals(state.level).every(goal=>counts[goal.fruit]>=goal.count);
  const moves=state.moves-1;
  return {frames,reshuffled,state:{...state,board,seed,score,counts,moves,result:win?"win":moves===0?"loss":null,
    cleared:win?{...state.cleared,[state.level]:true}:state.cleared}};
}
