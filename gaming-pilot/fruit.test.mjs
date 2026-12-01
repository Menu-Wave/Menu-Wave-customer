import test from "node:test";
import assert from "node:assert/strict";
import {fruitGoals,fruitRuns,fruitSwaps,fruitTurn,newFruit} from "./src/gaming/fruit.mjs";
test("all 50 Fruit Match levels have a clean board, valid goals and a greedy solution",()=>{
 const layouts=new Set();
 for(let level=0;level<50;level++){
   let state=newFruit(level);
   layouts.add(state.board.join(","));
   assert.equal(fruitRuns(state.board).length,0);
   const goals=fruitGoals(level);
   assert(goals.every(goal=>goal.fruit>=0&&goal.fruit<6&&goal.count>0));
   while(!state.result) {
     const moves=fruitSwaps(state.board);
     assert(moves.length);
     const current=state;
     const candidates=moves.map(move=>fruitTurn(current,...move));
     const merit=next=>goals.reduce((sum,g)=>sum+Math.min(next.counts[g.fruit],g.count)-Math.min(current.counts[g.fruit],g.count),0)*1000+next.score-current.score;
     candidates.sort((a,b)=>merit(b.state)-merit(a.state));
     state=candidates[0].state;
   }
   assert.equal(state.result,"win",`Level ${level+1}`);
 }
 assert.equal(layouts.size,50);
});
test("non-adjacent and invalid swaps spend no moves",()=>{
 const state=newFruit();
 assert.equal(fruitTurn(state,0,48),null);
 const legal=fruitSwaps(state.board);
 const bad=Array.from({length:48},(_,i)=>i).find(i=>i%7<6&&!legal.some(([a,b])=>a===i&&b===i+1));
 assert.equal(fruitTurn(state,bad,bad+1),null);
 assert.equal(fruitTurn(state,...legal[0]).state.moves,state.moves-1);
});
test("four and five in a row create line and colour power-ups",()=>{
 const state=newFruit();
 assert(fruitTurn(state,10,11).state.board.some(tile=>tile>=10&&tile<30));
 assert(fruitTurn(state,33,34).state.board.some(tile=>tile>=30));
});
test("valid final move ends a level that falls short of its objective",()=>{
 const state={...newFruit(49),moves:1};
 const result=fruitTurn(state,...fruitSwaps(state.board)[0]).state;
 assert.equal(result.moves,0);
 assert.equal(result.result,"loss");
});
