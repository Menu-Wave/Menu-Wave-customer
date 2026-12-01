const order=[3,2,4,1,5,0,6];
export function newFour(mode="easy",score=0) {
  return {board:Array(42).fill(0),mode,turn:1,win:[],draw:false,last:-1,score};
}
export function discLine(board,index) {
  const player=board[index];
  if(!player)return [];
  const origin=[index%7,Math.floor(index/7)];
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
    const line=[index];
    for(const sign of [-1,1]) {
      let x=origin[0]+dx*sign, y=origin[1]+dy*sign;
      while(x>=0&&x<7&&y>=0&&y<6&&board[y*7+x]===player) {
        if(sign<0)line.unshift(y*7+x);
        else line.push(y*7+x);
        x+=dx*sign;y+=dy*sign;
      }
    }
    if(line.length>=4)return line;
  }
  return [];
}
export function insertDisc(board,column,player) {
  if(column<0||column>6||board[column])return null;
  const next=[...board];
  let index=column;
  while(index<35&&!board[index+7])index+=7;
  next[index]=player;
  return {board:next,index,win:discLine(next,index)};
}
export function dropDisc(state,column) {
  if(state.win.length||state.draw)return state;
  const move=insertDisc(state.board,column,state.turn);
  if(!move)return state;
  return {...state,board:move.board,last:move.index,turn:3-state.turn,win:move.win,
    score:state.score+Number(move.win.length>0&&state.turn===1),
    draw:!move.win.length&&move.board.slice(0,7).every(Boolean)};
}
function potential(board) {
  let total=0;
  for(let y=0;y<6;y++)for(let x=0;x<7;x++)for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]) {
    if(x+dx*3>=7||y+dy*3>=6||y+dy*3<0)continue;
    let a=0,b=0;
    for(let p=0;p<4;p++) {
      const cell=board[(y+dy*p)*7+x+dx*p];
      if(cell===1)a++;
      if(cell===2)b++;
    }
    if(!a)total+=b*b;
    if(!b)total-=a*a;
  }
  return total;
}
function search(board,player,depth,alpha,beta) {
  if(!depth)return potential(board);
  let best=player===2?-Infinity:Infinity;
  for(const column of order) {
    const move=insertDisc(board,column,player);
    if(!move)continue;
    const value=move.win.length?(player===2?1:-1)*(1000+depth):search(move.board,3-player,depth-1,alpha,beta);
    if(player===2){best=Math.max(best,value);alpha=Math.max(alpha,best);}
    else {best=Math.min(best,value);beta=Math.min(beta,best);}
    if(alpha>=beta)break;
  }
  return Number.isFinite(best)?best:0;
}
export function chooseColumn(board,mode,random=Math.random) {
  const legal=order.filter(column=>!board[column]);
  if(!legal.length)return -1;
  if(mode==="easy")return legal[Math.floor(random()*legal.length)];
  const win=legal.find(column=>insertDisc(board,column,2)?.win.length);
  if(win!==undefined)return win;
  const block=legal.find(column=>insertDisc(board,column,1)?.win.length);
  if(mode==="medium")return block??legal[0];
  let best=-Infinity;
  let chosen=legal[0];
  for(const column of legal) {
    const move=insertDisc(board,column,2);
    const value=search(move.board,1,4,best,Infinity);
    if(value>best){best=value;chosen=column;}
  }
  return chosen;
}
