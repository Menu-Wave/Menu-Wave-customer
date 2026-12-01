import test from "node:test";
import assert from "node:assert/strict";
import { slideTiles, takeTileTurn, tilesCanMove } from "./src/gaming/tiles.mjs";
test("2048 merges each tile once, tracks score, and continues above 2048",()=>{
 const row=[2,2,2,2,...Array(12).fill(0)];
 assert.deepEqual(slideTiles(row,"left").board.slice(0,4),[4,4,0,0]);
 assert.deepEqual(slideTiles(row,"right").board.slice(0,4),[0,0,4,4]);
 assert.equal(slideTiles(row,"left").gain,8);
 row[0]=2048;row[1]=2048;
 assert.equal(slideTiles(row,"left").board[0],4096);
});
test("only valid moves spawn a tile and full alternating boards are dead",()=>{
 const board=[2,...Array(15).fill(0)], state={board,score:0,best:0,over:false};
 assert.equal(takeTileTurn(state,"left",()=>{throw Error("spawned");}).state,state);
 assert.equal(takeTileTurn(state,"right",()=>0).state.board.filter(Boolean).length,2);
 assert(!tilesCanMove(Array.from({length:16},(_,i)=>(i+Math.floor(i/4))%2?2:4)));
});
