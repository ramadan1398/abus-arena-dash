// Pure, testable game logic for Abu's Arena Dash (Cloud9 Event Mini Game).
// No DOM access here: the canvas shell in main.js drives this state.

export const ROUND_SECONDS = 60;
export const START_LIVES = 3;
export const FISH_POINTS = 50;
export const GOLDEN_FISH_POINTS = 150;
export const MAX_COMBO = 8;

export function createState() {
  return {
    phase: "ready", // ready | countdown | playing | paused | over
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    lives: START_LIVES,
    fish: 0,
    goldenFish: 0,
    combo: 0,
    bestCombo: 0,
    distance: 0,
    shield: false,
    invincibleFor: 0,
    idleFor: 0,
  };
}

export function levelFor(elapsed) {
  return 1 + Math.floor(Math.max(0, elapsed) / 12);
}

export function speedForLevel(level, width = 900) {
  const base = Math.min(340 + (level - 1) * 45, 700);
  const scale = Math.min(1.25, Math.max(0.78, width / 760));
  return base * scale;
}

export function spawnInterval(level, rand = Math.random) {
  // Fairness floor: never spawn faster than a player can react to.
  return Math.max(0.78, 1.4 - level * 0.07) + rand() * 0.5;
}

export function comboMultiplier(combo) {
  return 1 + Math.min(Math.max(0, combo), MAX_COMBO) * 0.25;
}

export function collectFish(state, golden = false) {
  state.combo = Math.min(state.combo + 1, MAX_COMBO * 2);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (golden) state.goldenFish += 1; else state.fish += 1;
  const base = golden ? GOLDEN_FISH_POINTS : FISH_POINTS;
  return Math.round(base * comboMultiplier(state.combo));
}

export function applyHit(state) {
  if (state.invincibleFor > 0 || state.phase !== "playing") return "ignored";
  state.combo = 0;
  state.invincibleFor = 1.5;
  if (state.shield) {
    state.shield = false;
    return "shielded";
  }
  state.lives -= 1;
  if (state.lives <= 0) {
    state.phase = "over";
    return "gameover";
  }
  return "hurt";
}

export function tick(state, dt) {
  if (state.phase === "ready" || state.phase === "over") {
    state.idleFor += dt;
    return state.phase;
  }
  if (state.phase !== "playing") return state.phase;
  state.elapsed += dt;
  state.timeLeft = Math.max(0, ROUND_SECONDS - state.elapsed);
  state.invincibleFor = Math.max(0, state.invincibleFor - dt);
  state.distance += speedForLevel(levelFor(state.elapsed)) * dt;
  if (state.timeLeft <= 0) state.phase = "over";
  return state.phase;
}

export function scoreFor(state, bonusPoints = 0) {
  return Math.floor(state.distance / 16) + bonusPoints;
}

export function collides(a, b, shrink = 8) {
  return (
    a.x < b.x + b.w - shrink &&
    a.x + a.w > b.x + shrink &&
    a.y < b.y + b.h - shrink * 0.6 &&
    a.y + a.h > b.y + shrink * 0.6
  );
}

export function sanitizeInitials(raw) {
  const clean = String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  return clean || "ABU";
}

export function insertScore(board, entry, limit = 5) {
  const clean = {
    name: sanitizeInitials(entry.name),
    score: Math.max(0, Math.floor(entry.score || 0)),
    fish: Math.max(0, Math.floor(entry.fish || 0)),
  };
  return [...board, clean].sort((x, y) => y.score - x.score).slice(0, limit);
}

export function qualifies(board, score, limit = 5) {
  return score > 0 && (board.length < limit || score > board[board.length - 1].score);
}

// Booth attract mode: an untouched finished/ready screen resets itself
// so the next person in the queue always sees the start screen.
export function shouldAutoReset(state, idleLimit = 20) {
  return (state.phase === "over") && state.idleFor >= idleLimit;
}
