import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ROUND_SECONDS, createState, levelFor, speedForLevel, spawnInterval,
  comboMultiplier, collectFish, applyHit, tick, scoreFor, collides,
  sanitizeInitials, insertScore, qualifies, shouldAutoReset,
} from "../src/logic.js";

test("round is a booth-friendly 60 seconds and ends on time", () => {
  const s = createState();
  s.phase = "playing";
  tick(s, ROUND_SECONDS - 1);
  assert.equal(s.phase, "playing");
  tick(s, 2);
  assert.equal(s.phase, "over");
  assert.equal(s.timeLeft, 0);
});

test("combo raises fish value and caps multiplier", () => {
  const s = createState();
  const first = collectFish(s);
  const second = collectFish(s);
  assert.ok(second > first);
  assert.equal(comboMultiplier(999), 3);
  assert.equal(collectFish(s, true) > 150, true);
});

test("shield absorbs one hit, then lives drain to game over", () => {
  const s = createState();
  s.phase = "playing";
  s.shield = true;
  assert.equal(applyHit(s), "shielded");
  assert.equal(s.lives, 3);
  s.invincibleFor = 0;
  assert.equal(applyHit(s), "hurt");
  s.invincibleFor = 0; applyHit(s);
  s.invincibleFor = 0;
  assert.equal(applyHit(s), "gameover");
  assert.equal(s.phase, "over");
});

test("hits are ignored while invincible or not playing", () => {
  const s = createState();
  assert.equal(applyHit(s), "ignored");
  s.phase = "playing"; s.invincibleFor = 1;
  assert.equal(applyHit(s), "ignored");
  assert.equal(s.lives, 3);
});

test("difficulty ramps but spawn fairness floor holds", () => {
  assert.equal(levelFor(0), 1);
  assert.ok(levelFor(48) > levelFor(12));
  assert.ok(speedForLevel(5) > speedForLevel(1));
  assert.ok(spawnInterval(99, () => 0) >= 0.78);
});

test("collision uses shrink so near-misses feel fair", () => {
  const cat = { x: 100, y: 100, w: 60, h: 50 };
  assert.equal(collides(cat, { x: 150, y: 110, w: 40, h: 40 }), true);
  assert.equal(collides(cat, { x: 158, y: 110, w: 40, h: 40 }), false);
});

test("leaderboard sanitizes, sorts, trims, and qualifies", () => {
  let board = [];
  board = insertScore(board, { name: "vivo!", score: 900, fish: 4 });
  board = insertScore(board, { name: "ab", score: 1200, fish: 6 });
  assert.deepEqual(board.map((b) => b.name), ["AB", "VIV"]);
  assert.equal(sanitizeInitials(""), "ABU");
  assert.equal(qualifies(board, 10), true);
  const full = Array.from({ length: 5 }, (_, i) => ({ name: "AAA", score: 1000 - i, fish: 0 }));
  assert.equal(qualifies(full, 500), false);
  assert.equal(qualifies(full, 5000), true);
});

test("score combines distance and fish bonus", () => {
  const s = createState();
  s.distance = 1600;
  assert.equal(scoreFor(s, 250), 350);
});

test("booth attract mode auto-resets only an idle game-over screen", () => {
  const s = createState();
  s.phase = "over";
  tick(s, 21);
  assert.equal(shouldAutoReset(s), true);
  const p = createState(); p.phase = "playing"; p.idleFor = 99;
  assert.equal(shouldAutoReset(p), false);
});
