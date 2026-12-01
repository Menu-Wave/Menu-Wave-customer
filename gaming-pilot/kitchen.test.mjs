import assert from "node:assert/strict";
import test from "node:test";
import { bonusWords, canSpell, levels } from "./src/gaming/levels.mjs";
import { finishRound, newVisit } from "./src/gaming/visit.mjs";

test("100 unique recipes progress through six difficulty bands", () => {
  assert.equal(levels.length, 100);
  assert.equal(new Set(levels.map((level) => level.letters)).size, 100);
  assert.equal(new Set(levels.map(({letters}) => [...letters].sort().join(""))).size, 100);
  for (const [index, { letters, targets }] of levels.entries()) {
    assert.match(letters, /^[A-Z]+$/);
    assert(letters.length >= 4 && letters.length <= 7);
    assert.equal(targets[0], letters);
    assert.equal(new Set(targets).size, targets.length);
    for (const word of targets) {
      assert.match(word, /^[A-Z]{3,7}$/);
      if (index >= 30) assert(word.length >= 4 || letters === "SUYA");
      assert(canSpell(letters, word), `Level ${index + 1} cannot spell ${word}`);
    }
  }
  assert.equal(canSpell("TEA", "TAT"), false);
  assert(bonusWords.has("ATE"));
});

test("table points cap each award and respect the cooldown and visit limit", () => {
  let visit = newVisit();
  const round = { native: 1000, competitive: 300, now: 100 };
  visit = finishRound(visit, round);
  assert.equal(visit.points, 100);
  visit = finishRound(visit, { ...round, now: 20_099 });
  assert.equal(visit.points, 100);
  assert.equal(visit.nativeScore, 2000);
  for (let i = 1; i < 10; i++) visit = finishRound(visit, { ...round, now: 100 + 20_000 * i });
  assert.equal(visit.rounds, 10);
  assert.equal(finishRound(visit, { ...round, now: 300_000 }).points, 1000);
  assert.equal(finishRound(newVisit(), { ...round, multiplayer: true }).points, 0);
  assert.deepEqual(newVisit().word.found, []);
});
