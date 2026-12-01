export function spawnTile(board, random = Math.random) {
  const empty = board.flatMap((value, i) => value ? [] : [i]);
  if (!empty.length) return board;
  const next = [...board];
  next[empty[Math.floor(random()*empty.length)]] = random()<.9 ? 2 : 4;
  return next;
}
export function newTiles(best = 0, random = Math.random) {
  return { board:spawnTile(spawnTile(Array(16).fill(0),random),random), score:0, best, over:false };
}
export function tilesCanMove(board) {
  return board.some((value,i)=> !value || (i%4<3 && board[i+1]===value) || (i<12&&board[i+4]===value));
}
export function slideTiles(board,direction) {
  const vertical = direction==="up"||direction==="down";
  const reverse = direction==="right"||direction==="down";
  const next = Array(16).fill(0);
  const movement = [];
  const merged = [];
  let gain=0;
  for(let line=0;line<4;line++) {
    const positions = Array.from({length:4},(_,i)=>{
      const j=reverse?3-i:i;
      return vertical?j*4+line:line*4+j;
    });
    const items=positions.filter(i=>board[i]);
    let dest=0;
    for(let cursor=0;cursor<items.length;cursor++) {
      const from=items[cursor], to=positions[dest++];
      next[to]=board[from];
      movement.push({from,to,value:board[from]});
      if(board[items[cursor+1]]===board[from]) {
        movement.push({from:items[++cursor],to,value:board[from]});
        next[to]*=2;
        gain+=next[to];
        merged.push(to);
      }
    }
  }
  return {board:next,movement,merged,gain,changed:next.some((value,i)=>value!==board[i])};
}
export function takeTileTurn(state,direction,random=Math.random) {
  const slide=slideTiles(state.board,direction);
  if(state.over||!slide.changed) return {state,slide};
  const board=spawnTile(slide.board,random);
  const score=state.score+slide.gain;
  return {slide,state:{board,score,best:Math.max(state.best,score),over:!tilesCanMove(board)}};
}
