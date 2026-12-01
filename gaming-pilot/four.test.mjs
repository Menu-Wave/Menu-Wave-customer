import test from "node:test";
import assert from "node:assert/strict";
import {chooseColumn,discLine,dropDisc,newFour} from "./src/gaming/four.mjs";
test("four in a row detects gravity, a vertical win and locks finished matches",()=>{
 let s=newFour("local");
 for(const c of [0,1,0,1,0,1,0])s=dropDisc(s,c);
 assert.deepEqual(s.win,[14,21,28,35]);
 assert.equal(dropDisc(s,1),s);
});
test("detects horizontal and both diagonals; better AI takes wins",()=>{
 for(const line of [[35,36,37,38],[35,29,23,17],[38,30,22,14]]) {
   const board=Array(42).fill(0);line.forEach(i=>board[i]=1);
   assert.equal(discLine(board,line[2]).length,4);
 }
 const board=Array(42).fill(0);board.fill(2,35,38);
 for(const mode of ["medium","hard"])assert.equal(chooseColumn(board,mode),3);
});
test("a full board without a winning line ends in a draw",()=>{
 const board=[..."112211222112211122112221122111221122211221"].map(Number);
 board[0]=0;
 const next=dropDisc({...newFour("local"),board},0);
 assert.equal(next.draw,true);
 assert.deepEqual(next.win,[]);
 assert.equal(dropDisc(next,0),next);
});
