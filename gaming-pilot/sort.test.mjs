import test from "node:test";
import assert from "node:assert/strict";
import {sortLevel,pour,sortSolved} from "./src/gaming/sort.mjs";
test("all 100 distinct Colour Sort levels start unsolved and have legal solutions",()=>{
 const layouts=new Set();
 for(let i=0;i<100;i++){
   let {bottles,solution}=sortLevel(i);
   layouts.add(JSON.stringify(bottles));
   assert(!sortSolved(bottles),`Level ${i+1}`);
   for(const [from,to] of solution){
     const next=pour(bottles,from,to);
     assert.notEqual(next,bottles,`Level ${i+1}: illegal step`);
     bottles=next;
   }
   assert(sortSolved(bottles),`Level ${i+1}: not solved`);
 }
 assert.equal(layouts.size,100);
});
test("pouring rejects colours and respects capacity",()=>{
 const bottles=[[0,0,0,0],[1],[0],[]];
 assert.equal(pour(bottles,1,0),bottles);
 assert.equal(pour(bottles,0,1),bottles);
 assert.deepEqual(pour(bottles,0,2),[[0],[1],[0,0,0,0],[]]);
});
