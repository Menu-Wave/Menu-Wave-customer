import assert from "node:assert/strict";
import test from "node:test";
import {newVisit,saveGame,startNewVisit,tableScores,tableTotal} from "./src/gaming/visit.mjs";

test("synthetic overall is the sum of all game categories across visits",()=>{
 let visit={...newVisit(),points:50};
 visit=saveGame(visit,"tiles",{over:true},999,0);
 visit=saveGame(visit,"tiles",{over:true},999,21_000);
 visit=saveGame(visit,"block",{over:true},80,0);
 assert.deepEqual(tableScores(visit),{word:50,tiles:100,block:80});
 assert.equal(tableTotal(visit),230);
 visit=startNewVisit(visit);
 assert.equal(tableTotal(visit),230);
 assert.equal(visit.games,undefined);
 assert.equal(visit.awards,undefined);
});
test("awards are capped, per game, and gated by cooldown and round limit",()=>{
 let visit=newVisit();
 for(let i=0;i<11;i++){
   visit=saveGame(visit,"tiles",{over:false},0,i*20_000);
   visit=saveGame(visit,"tiles",{over:true},150,i*20_000);
 }
 assert.equal(tableScores(visit).tiles,1000);
 visit=saveGame(visit,"block",{over:true},60,210_000);
 visit=saveGame(visit,"block",{over:false},0,215_000);
 visit=saveGame(visit,"block",{over:true},100,215_000);
 assert.equal(tableScores(visit).block,60);
});
