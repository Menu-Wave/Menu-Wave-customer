const shapes = [
  [[0,0]], [[0,0],[1,0]], [[0,0],[0,1]], [[0,0],[1,0],[2,0]],
  [[0,0],[0,1],[0,2]], [[0,0],[1,0],[0,1],[1,1]], [[0,0],[1,0],[0,1]],
  [[0,0],[1,0],[2,0],[1,1]], [[0,0],[0,1],[1,1],[1,2]],
  [[0,0],[1,0],[2,0],[3,0]], [[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[1,0],[2,0],[2,1],[2,2]], [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],
];
export const newBlock = (best = 0) => ({
  board: Array(64).fill(0), pieces: [1,2,5], score: 0, best, combo: 0, batches: 0, over: false,
});
export const pieceShape = (piece) => shapes[piece];
export function blockFits(board, piece, col, row) {
  return shapes[piece].every(([x,y]) => col+x>=0 && col+x<8 && row+y>=0 && row+y<8 && !board[(row+y)*8+col+x]);
}
export function canPlaceBlock(board, pieces) {
  return pieces.some((piece) => piece !== null && board.some((_, i) => blockFits(board,piece,i%8,Math.floor(i/8))));
}
export function placeBlock(state, slot, col, row, random = Math.random) {
  const piece = state.pieces[slot];
  if (state.over || piece == null || !blockFits(state.board,piece,col,row)) return state;
  const board = [...state.board];
  for (const [x,y] of shapes[piece]) board[(row+y)*8+col+x] = piece%5+1;
  const rows = Array.from({length:8},(_,i)=>i).filter(y=>board.slice(y*8,y*8+8).every(Boolean));
  const columns = Array.from({length:8},(_,i)=>i).filter(x=>board.every((v,i)=>i%8!==x||v));
  const lines = rows.length+columns.length;
  const combo = lines ? state.combo+1 : 0;
  for (let i=0;i<64;i++) if (rows.includes(Math.floor(i/8)) || columns.includes(i%8)) board[i]=0;
  let pieces = state.pieces.map((value,i)=>i===slot?null:value);
  let batches = state.batches;
  if (pieces.every(piece=>piece===null)) {
    batches++;
    const limit = Math.min(shapes.length, 7 + Math.floor(batches/2));
    pieces = Array.from({length:3},()=>Math.floor(random()*limit));
  }
  const score = state.score+shapes[piece].length+lines*10*combo;
  return {board,pieces,score,best:Math.max(state.best,score),combo,batches,over:!canPlaceBlock(board,pieces)};
}
