import assert from "node:assert/strict";
import test from "node:test";
import { blockFits, canPlaceBlock, newBlock, placeBlock } from "./src/gaming/block.mjs";
test("block placement clears intersecting lines exactly once", () => {
  const state = {...newBlock(),pieces:[0,null,null]};
  for(let i=1;i<8;i++){state.board[i]=1;state.board[i*8]=1;}
  const next=placeBlock(state,0,0,0,()=>0);
  assert.equal(next.board.filter(Boolean).length,0);
  assert.equal(next.score,21);
  assert.equal(next.combo,1);
  assert.deepEqual(next.pieces,[0,0,0]);
});
test("invalid pieces return and game-over checks every remaining piece", () => {
  const state=newBlock();
  assert.equal(placeBlock(state,0,7,7),state);
  const board=Array(64).fill(1);board[0]=0;
  assert.equal(blockFits(board,1,0,0),false);
  assert(canPlaceBlock(board,[1,null,0]));
  assert(!canPlaceBlock(board,[1,null,2]));
});
