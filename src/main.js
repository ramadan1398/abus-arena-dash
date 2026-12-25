import {
  createState, tick, levelFor, speedForLevel, spawnInterval,
  collectFish, applyHit, scoreFor, collides, insertScore, qualifies,
  sanitizeInitials, shouldAutoReset, comboMultiplier,
} from "./logic.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const stage = document.getElementById("stage");
const overlay = document.getElementById("overlay");
const el = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

let W = 900, H = 450;
function resize() {
  const r = stage.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
new ResizeObserver(resize).observe(stage); resize();

// ---------- leaderboard (local, booth device) ----------
let board = [];
try { board = JSON.parse(localStorage.getItem("abu-arena-board") || "[]"); } catch { board = []; }
function renderBoard() {
  el("board").innerHTML = board.length
    ? board.map((b) => `<li>${b.name} <b>${b.score}</b> · ${b.fish} fish</li>`).join("")
    : "<li>No scores yet — be the first!</li>";
}
renderBoard();

// ---------- sound (synth, no assets) ----------
let soundOn = localStorage.getItem("abu-arena-sound") !== "off";
let actx;
function beep(f1, f2, dur = 0.15, type = "sine", vol = 0.1) {
  if (!soundOn) return;
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch { /* optional */ }
}
el("soundBtn").textContent = soundOn ? "🔊" : "🔇";
el("soundBtn").onclick = () => {
  soundOn = !soundOn;
  localStorage.setItem("abu-arena-sound", soundOn ? "on" : "off");
  el("soundBtn").textContent = soundOn ? "🔊" : "🔇";
};
el("fsBtn").onclick = () => document.documentElement.requestFullscreen?.().catch(() => {});

// ---------- game world ----------
let s = createState();
let bonus = 0, scroll = 0, catY = 0, vy = 0, jumps = 0, ducking = false, flip = -1;
let obstacles = [], fishes = [], clouds = [], texts = [], particles = [];
let spawnIn = 1, cloudIn = 14, countdown = 0, saved = false, tGlobal = 0;

function reset(phase) {
  s = createState(); s.phase = phase;
  bonus = 0; catY = 0; vy = 0; jumps = 0; ducking = false; flip = -1;
  obstacles = []; fishes = []; clouds = []; texts = []; particles = [];
  spawnIn = 1.1; cloudIn = 12 + Math.random() * 8; saved = false;
}

function showReady() {
  reset("ready");
  overlay.className = "show";
  overlay.innerHTML = `<div class="card">
    <h2>🐱 Abu's Arena Dash</h2>
    <p><b>60 seconds</b> on the arena roof. Jump the bins &amp; dogs,
    duck the birds, chain fish for combo points, grab a cloud shield.</p>
    <p>Tap / Space = jump · tap twice = backflip · hold ↓ = duck</p>
    <button class="cta" id="startBtn">▶ START — 60s</button></div>`;
  el("startBtn").onclick = startCountdown;
}

function startCountdown() {
  reset("countdown"); countdown = 3.2;
  overlay.className = ""; overlay.innerHTML = "";
  beep(520, 1040, 0.2, "triangle", 0.12);
}

function showOver() {
  const final = scoreFor(s, bonus);
  const canSave = qualifies(board, final);
  overlay.className = "show";
  overlay.innerHTML = `<div class="card">
    <h2>${s.timeLeft <= 0 ? "⏱ Time!" : "Abu is tired!"}</h2>
    <div class="big">${final}</div>
    <p>${s.fish + s.goldenFish} fish · best combo ×${comboMultiplier(s.bestCombo).toFixed(2)} · level ${levelFor(s.elapsed)}</p>
    ${canSave ? `<p>Top-5 score! Enter initials:</p>
      <input id="initials" maxlength="3" value="ABU" aria-label="Your initials">
      <button class="cta" id="saveBtn">SAVE SCORE</button>` : ""}
    <button class="cta" id="againBtn">↻ PLAY AGAIN</button>
    <p style="opacity:.6;font-size:12px">Next player: this screen resets itself in 20s.</p></div>`;
  el("againBtn").onclick = startCountdown;
  if (canSave) el("saveBtn").onclick = () => {
    board = insertScore(board, { name: sanitizeInitials(el("initials").value), score: final, fish: s.fish + s.goldenFish });
    try { localStorage.setItem("abu-arena-board", JSON.stringify(board)); } catch { /* private mode */ }
    saved = true; renderBoard(); showReady();
  };
  beep(620, 180, 0.5, "triangle", 0.12);
}

function jump() {
  if (s.phase === "ready" || s.phase === "over") { startCountdown(); return; }
  if (s.phase !== "playing") return;
  const u = clamp(H / 430, 0.68, 1.18);
  if (catY <= 2) { vy = 900 * u; jumps = 1; ducking = false; beep(380, 760); }
  else if (jumps < 2) { vy = 780 * u; jumps = 2; flip = 0; beep(560, 1150); }
}
function togglePause() {
  if (s.phase === "playing") { s.phase = "paused"; overlay.className = "show";
    overlay.innerHTML = `<div class="card"><h2>Paused</h2><button class="cta" id="resumeBtn">▶ RESUME</button></div>`;
    el("resumeBtn").onclick = togglePause;
  } else if (s.phase === "paused") { s.phase = "playing"; overlay.className = ""; overlay.innerHTML = ""; }
}

addEventListener("keydown", (e) => {
  if (e.repeat || e.target.tagName === "INPUT") return;
  if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { e.preventDefault(); jump(); }
  else if (["ArrowDown", "KeyS"].includes(e.code)) { e.preventDefault(); ducking = true; }
  else if (e.code === "KeyP" || e.code === "Escape") togglePause();
  else if (e.code === "Enter" && s.phase !== "playing") startCountdown();
});
addEventListener("keyup", (e) => { if (["ArrowDown", "KeyS"].includes(e.code)) ducking = false; });
document.addEventListener("visibilitychange", () => { if (document.hidden && s.phase === "playing") togglePause(); });
canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); jump(); });
const hold = (id, down, up) => {
  const b = el(id);
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); down(); });
  if (up) ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, up));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
};
hold("jumpBtn", jump);
hold("duckBtn", () => { ducking = true; }, () => { ducking = false; });

// gamepad: A / dpad-up jump, dpad-down duck (booth controller friendly)
let padPrev = [];
function pollPad() {
  const pad = navigator.getGamepads?.().find(Boolean);
  if (!pad) return;
  const now = pad.buttons.map((b) => b.pressed);
  if ((now[0] || now[12]) && !(padPrev[0] || padPrev[12])) jump();
  ducking = ducking || !!now[13];
  if (!now[13] && padPrev[13]) ducking = false;
  padPrev = now;
}

// ---------- update ----------
function burst(x, y, color, n = 8) {
  for (let i = 0; i < n; i++) particles.push({
    x, y, vx: (Math.random() - 0.5) * 240, vy: (Math.random() - 0.5) * 240,
    life: 0.45, color, size: 2 + Math.random() * 3,
  });
}

function step(dt) {
  tGlobal += dt;
  for (const p of particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 480 * dt; }
  particles = particles.filter((p) => p.life > 0);
  for (const ft of texts) { ft.life -= dt; ft.y -= 44 * dt; }
  texts = texts.filter((ft) => ft.life > 0);

  if (s.phase === "countdown") {
    countdown -= dt; scroll += 60 * dt;
    if (countdown <= 0) { s.phase = "playing"; }
    return;
  }
  if (s.phase === "ready") { scroll += 30 * dt; tick(s, dt); return; }
  if (s.phase === "over") {
    tick(s, dt);
    if (shouldAutoReset(s)) showReady();
    return;
  }
  if (s.phase !== "playing") return;

  const wasPlaying = s.phase;
  tick(s, dt);
  const level = levelFor(s.elapsed);
  const speed = speedForLevel(level, W) * (s.invincibleFor > 1.1 ? 0.45 : 1);
  scroll += speed * dt;
  const u = clamp(H / 430, 0.68, 1.18);
  const groundY = H - 56 * u;
  const catX = clamp(W * 0.24, 76, 210);

  if (catY > 0 || vy > 0) {
    vy -= (ducking ? 4600 : 2450) * u * dt;
    catY += vy * dt;
    if (catY <= 0) { catY = 0; vy = 0; jumps = 0; flip = -1; burst(catX, groundY, "#bcd9f2", 5); }
  }
  if (flip >= 0) { flip += dt / 0.42; if (flip >= 1) flip = -1; }

  spawnIn -= dt;
  if (spawnIn <= 0) {
    const roll = Math.random();
    const kind = roll < 0.38 ? "bin" : roll < 0.72 ? "dog" : "bird";
    const dims = kind === "bin" ? [46, 60] : kind === "dog" ? [72, 50] : [58, 34];
    obstacles.push({ kind, x: W + 60, w: dims[0] * u, h: dims[1] * u, hit: false, phase: Math.random() * 10 });
    if (Math.random() < 0.6) {
      const n = 3 + Math.floor(Math.random() * 3);
      const goldenAt = Math.random() < 0.16 ? Math.floor(Math.random() * n) : -1;
      for (let i = 0; i < n; i++) {
        const arc = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        fishes.push({
          x: W + 150 * u + (i - (n - 1) / 2) * 46 * u,
          y: groundY - (56 + arc * 80) * u,
          golden: i === goldenAt, taken: false, phase: Math.random() * 6,
        });
      }
    }
    spawnIn = spawnInterval(level);
  }
  cloudIn -= dt;
  if (cloudIn <= 0 && !s.shield) {
    clouds.push({ x: W + 60, y: groundY - 120 * u, taken: false });
    cloudIn = 16 + Math.random() * 10;
  }

  for (const ob of obstacles) ob.x -= speed * dt * (ob.kind === "dog" ? 1.14 : ob.kind === "bird" ? 1.08 : 1);
  for (const f of fishes) f.x -= speed * dt;
  for (const c of clouds) c.x -= speed * dt;
  obstacles = obstacles.filter((o) => o.x + o.w > -80);
  fishes = fishes.filter((f) => f.x > -60 && !f.taken);
  clouds = clouds.filter((c) => c.x > -80 && !c.taken);

  const duck = ducking && catY === 0;
  const catBox = {
    x: catX - (duck ? 31 : 25) * u, y: groundY - catY - (duck ? 40 : 62) * u,
    w: (duck ? 62 : 50) * u, h: (duck ? 36 : 58) * u,
  };
  const catCx = catX, catCy = groundY - catY - 30 * u;

  for (const f of fishes) {
    if (!f.taken && Math.hypot(f.x - catCx, f.y - catCy) < 54 * u) {
      f.taken = true;
      const pts = collectFish(s, f.golden);
      bonus += pts;
      beep(f.golden ? 1240 : 920, f.golden ? 1980 : 1560, 0.14, "triangle", 0.13);
      texts.push({ x: f.x, y: f.y - 24 * u, life: 0.9, text: `+${pts}`, color: f.golden ? "#ffe27a" : "#ffc53d" });
      burst(f.x, f.y, f.golden ? "#ffe27a" : "#ff8a3d");
    }
  }
  for (const c of clouds) {
    if (!c.taken && Math.hypot(c.x - catCx, c.y - catCy) < 58 * u) {
      c.taken = true; s.shield = true;
      beep(660, 1320, 0.22, "triangle", 0.13);
      texts.push({ x: c.x, y: c.y - 30 * u, life: 1.1, text: "SHIELD!", color: "#7be0ff" });
      burst(c.x, c.y, "#bfe9ff", 12);
    }
  }
  for (const ob of obstacles) {
    if (ob.hit) continue;
    const obY = ob.kind === "bird"
      ? groundY - 56 * u - ob.h / 2 + Math.sin(tGlobal * 6 + ob.phase) * 4 * u
      : groundY - ob.h;
    if (collides(catBox, { x: ob.x, y: obY, w: ob.w, h: ob.h }, 9 * u)) {
      const result = applyHit(s);
      if (result !== "ignored") {
        ob.hit = true;
        beep(220, 70, 0.28, "sawtooth", 0.1);
        texts.push({
          x: catX, y: groundY - catY - 84 * u, life: 1,
          text: result === "shielded" ? "Shield saved you!" : ob.kind === "dog" ? "Ouch! Dog!" : ob.kind === "bird" ? "Bird hit!" : "Bin crash!",
          color: result === "shielded" ? "#7be0ff" : "#ff8fa3",
        });
        burst(catCx, catCy, "#ffd166", 12);
      }
    }
  }
  if (wasPlaying === "playing" && s.phase === "over" && !saved) showOver();
}

// ---------- drawing (all original, code-drawn) ----------
function ellipse(x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }

function drawCat(x, groundY, u) {
  const airborne = catY > 2, duck = ducking && !airborne;
  const run = s.phase === "playing" && !airborne && !duck;
  const bob = run ? Math.abs(Math.sin(tGlobal * 14)) * 3 * u : Math.sin(tGlobal * 2.4) * 1.6 * u;
  ctx.save();
  ctx.translate(x, groundY - catY - bob);
  if (flip >= 0) ctx.rotate(-flip * Math.PI * 2);
  else if (airborne) ctx.rotate(clamp(-vy / 5200, -0.22, 0.3));
  if (s.invincibleFor > 0 && Math.floor(tGlobal * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.scale(u, u);
  if (duck) ctx.scale(1.12, 0.72);
  const grey = "#8b9099", dark = "#5d626c", cream = "#f4efe6";
  // shield ring
  if (s.shield) {
    ctx.strokeStyle = "rgba(123,224,255,0.85)"; ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -tGlobal * 30;
    ellipse(2, -34, 52, 44); ctx.stroke(); ctx.setLineDash([]);
  }
  // tail
  const wag = Math.sin(tGlobal * (run ? 10 : 3.2)) * 7;
  ctx.strokeStyle = grey; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-30, -30); ctx.quadraticCurveTo(-52, -38 + wag, -50, -62 + wag); ctx.stroke();
  // legs
  const swing = run ? Math.sin(tGlobal * 14) * 13 : 0;
  ctx.lineWidth = 8;
  const leg = (lx, sw, lift, color) => { ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(lx, -18); ctx.lineTo(lx + sw, -2 - lift); ctx.stroke(); };
  if (airborne) { leg(-20, -8, 8, dark); leg(18, 10, 4, dark); }
  else { leg(-20, -swing, Math.max(0, -swing) * 0.4, dark); leg(18, swing, Math.max(0, swing) * 0.4, dark); }
  // body
  ctx.fillStyle = grey; ellipse(0, -30, 36, 21); ctx.fill();
  ctx.fillStyle = cream; ellipse(6, -20, 24, 11); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 4;
  for (const sx of [-18, -6, 6]) { ctx.beginPath(); ctx.arc(sx, -44, 8, 0.3, Math.PI - 0.6); ctx.stroke(); }
  if (airborne) { leg(-14, -12, 10, grey); leg(24, 14, 6, grey); }
  else { leg(-14, swing, Math.max(0, swing) * 0.4, grey); leg(24, -swing, Math.max(0, -swing) * 0.4, grey); }
  // head
  const hx = 34, hy = duck ? -34 : -46;
  ctx.fillStyle = grey;
  for (const [ex, tilt] of [[hx - 13, -0.25], [hx + 9, 0.3]]) {
    ctx.save(); ctx.translate(ex, hy - 13); ctx.rotate(tilt);
    ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(0, -15); ctx.lineTo(9, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2a7b8";
    ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(0, -9); ctx.lineTo(5, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = grey; ctx.restore();
  }
  ellipse(hx, hy, 20, 18); ctx.fill();
  ctx.fillStyle = cream; ellipse(hx + 10, hy + 7, 11, 8); ctx.fill();
  ctx.fillStyle = "#e56b8c";
  ctx.beginPath(); ctx.moveTo(hx + 16, hy + 3); ctx.lineTo(hx + 21, hy + 3); ctx.lineTo(hx + 18.5, hy + 7); ctx.closePath(); ctx.fill();
  const blink = tGlobal % 3.4 > 3.25;
  if (blink || s.phase === "over") {
    ctx.strokeStyle = "#2b2b33"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(hx + 4, hy - 3); ctx.lineTo(hx + 12, hy - 3); ctx.stroke();
  } else {
    ctx.fillStyle = "#2b2b33"; ellipse(hx + 8, hy - 3, 3.6, 4.6); ctx.fill();
    ctx.fillStyle = "#fff"; ellipse(hx + 9.4, hy - 5, 1.4, 1.8); ctx.fill();
  }
  // blue arena scarf
  ctx.strokeStyle = "#1b9be4"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(hx - 8, hy + 13, 11, 0.4, Math.PI * 0.95); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx - 16, hy + 18);
  ctx.quadraticCurveTo(hx - 30, hy + 22 + Math.sin(tGlobal * 8) * 3, hx - 38, hy + 14); ctx.stroke();
  ctx.restore();
}

function drawObstacle(ob, groundY, u) {
  ctx.save();
  if (ob.kind === "bird") {
    ctx.translate(ob.x + ob.w / 2, groundY - 56 * u + Math.sin(tGlobal * 6 + ob.phase) * 4 * u);
    ctx.scale(u, u);
    const flap = Math.sin(tGlobal * 22 + ob.phase) * 0.85;
    ctx.fillStyle = "#6d5bb5";
    ctx.save(); ctx.rotate(-flap * 0.7); ellipse(4, -12, 16, 6, -0.5); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#8b76d6"; ellipse(0, 0, 20, 12); ctx.fill();
    ctx.fillStyle = "#d9d0f7"; ellipse(-4, 5, 12, 6); ctx.fill();
    ctx.fillStyle = "#6d5bb5";
    ctx.beginPath(); ctx.moveTo(16, -2); ctx.lineTo(30, -8); ctx.lineTo(28, 3); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8b76d6"; ellipse(-18, -6, 10, 9); ctx.fill();
    ctx.fillStyle = "#ffb03a";
    ctx.beginPath(); ctx.moveTo(-26, -7); ctx.lineTo(-37, -4); ctx.lineTo(-26, -1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#241d3d"; ellipse(-20, -8, 2.6, 3.2); ctx.fill();
    ctx.fillStyle = "#7a63c9";
    ctx.save(); ctx.rotate(flap); ellipse(2, -13, 17, 6.5, -0.45); ctx.fill(); ctx.restore();
  } else if (ob.kind === "dog") {
    ctx.translate(ob.x + ob.w / 2, groundY); ctx.scale(u, u);
    const run = Math.sin(tGlobal * 16 + ob.phase) * 10;
    ctx.strokeStyle = "#8a5a34"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (const [lx, sw] of [[-16, run], [14, -run]]) {
      ctx.beginPath(); ctx.moveTo(lx, -14); ctx.lineTo(lx + sw, -1); ctx.stroke();
    }
    ctx.strokeStyle = "#a06a3c"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(26, -34);
    ctx.quadraticCurveTo(40, -44, 38 + Math.sin(tGlobal * 12 + ob.phase) * 5, -54); ctx.stroke();
    ctx.fillStyle = "#b07a45"; ellipse(0, -30, 30, 17); ctx.fill();
    ctx.fillStyle = "#e8d3ae"; ellipse(-4, -21, 18, 9); ctx.fill();
    ctx.fillStyle = "#b07a45"; ellipse(-30, -44, 16, 14); ctx.fill(); ellipse(-44, -38, 10, 7); ctx.fill();
    ctx.fillStyle = "#3a2a1c"; ellipse(-52, -40, 3.6, 3.2); ctx.fill();
    ctx.fillStyle = "#7c4f28"; ellipse(-22, -46, 7, 13, 0.35); ctx.fill();
    ctx.fillStyle = "#2b1d10"; ellipse(-36, -48, 3, 3.8); ctx.fill();
    ctx.fillStyle = "#f28ba8"; ctx.beginPath(); ctx.roundRect(-50, -33, 7, 10, 3); ctx.fill();
  } else {
    ctx.translate(ob.x + ob.w / 2, groundY); ctx.scale(u, u);
    ctx.strokeStyle = "#f4efe6"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(6, -56); ctx.lineTo(16, -72); ctx.stroke();
    ctx.fillStyle = "#1b7fa8";
    ctx.beginPath(); ctx.moveTo(-20, -52); ctx.lineTo(20, -52); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#14617f";
    for (const rx of [-11, 0, 11]) { ctx.beginPath(); ctx.roundRect(rx - 2, -48, 4, 42, 2); ctx.fill(); }
    ctx.fillStyle = "#25a5d8"; ctx.beginPath(); ctx.roundRect(-23, -58, 46, 8, 3); ctx.fill();
  }
  ctx.restore();
}

function draw() {
  const u = clamp(H / 430, 0.68, 1.18);
  const groundY = H - 56 * u;
  const catX = clamp(W * 0.24, 76, 210);
  // arena sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#061a33"); sky.addColorStop(0.55, "#0d3a66"); sky.addColorStop(1, "#1b9be4");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // floodlights + crowd dots
  for (let i = 0; i < 90; i++) {
    const cx = hash(i * 3 + 1) * W, cy = 18 + hash(i * 7 + 2) * H * 0.3;
    ctx.fillStyle = ["#7be0ff", "#ffc53d", "#ffffff", "#ff8fa3"][i % 4];
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(tGlobal * 2 + i));
    ellipse(cx, cy, 2.2, 2.2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // skyline stands
  let bx = -((scroll * 0.25) % 150), idx = Math.floor(scroll * 0.25 / 150);
  while (bx < W + 160) {
    const bw = 80 + hash(idx * 5 + 9) * 70;
    const bh = (70 + hash(idx * 9 + 9) * 120) * u;
    ctx.fillStyle = "#0a2c50"; ctx.fillRect(bx, groundY - bh, bw, bh);
    ctx.fillStyle = "rgba(255,213,130,0.9)";
    for (let c = 0; c < Math.floor(bw / 20); c++) for (let r = 0; r < Math.floor(bh / (24 * u)); r++) {
      if (hash(idx * 101 + c * 17 + r * 31) > 0.6) ctx.fillRect(bx + 8 + c * 20, groundY - bh + 10 * u + r * 24 * u, 8, 11 * u);
    }
    bx += bw + 6; idx++;
  }
  // jumbotron banner
  ctx.fillStyle = "#07182e";
  ctx.beginPath(); ctx.roundRect(W / 2 - 150 * u, 16 * u, 300 * u, 44 * u, 10 * u); ctx.fill();
  ctx.strokeStyle = "#1b9be4"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#7be0ff"; ctx.textAlign = "center";
  ctx.font = `900 ${Math.round(21 * u)}px system-ui, sans-serif`;
  ctx.fillText(s.phase === "playing" ? `LEVEL ${levelFor(s.elapsed)}` : "ARENA DASH", W / 2, 45 * u);
  // roof track
  ctx.fillStyle = "#10283f"; ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = "#1b9be4"; ctx.fillRect(0, groundY, W, 4);
  ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2;
  const tile = 54 * u, off = -(scroll % tile);
  for (let x = off; x < W + tile; x += tile) {
    ctx.beginPath(); ctx.moveTo(x, groundY + 8 * u); ctx.lineTo(x - 10 * u, H); ctx.stroke();
  }
  // pickups
  for (const f of fishes) {
    if (f.taken) continue;
    ctx.save();
    ctx.translate(f.x, f.y + Math.sin(tGlobal * 4 + f.phase) * 4 * u);
    ctx.scale(u, u); ctx.rotate(Math.sin(tGlobal * 3 + f.phase) * 0.18);
    ctx.fillStyle = f.golden ? "rgba(255,226,122,0.4)" : "rgba(255,170,80,0.25)";
    ellipse(0, 0, 23, 17); ctx.fill();
    ctx.fillStyle = f.golden ? "#e8b400" : "#f2702c";
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(24, -10); ctx.lineTo(24, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = f.golden ? "#ffd94d" : "#ff8a3d"; ellipse(0, 0, 16, 10); ctx.fill();
    ctx.fillStyle = "#40240a"; ellipse(-9, -2, 2.4, 2.8); ctx.fill();
    ctx.restore();
  }
  for (const c of clouds) {
    if (c.taken) continue;
    ctx.save(); ctx.translate(c.x, c.y + Math.sin(tGlobal * 3) * 5 * u); ctx.scale(u, u);
    ctx.fillStyle = "rgba(191,233,255,0.95)";
    ellipse(0, 0, 26, 15); ctx.fill(); ellipse(-16, 4, 17, 11); ctx.fill(); ellipse(16, 4, 18, 12); ctx.fill();
    ctx.fillStyle = "#0d5f8c"; ctx.font = "900 15px system-ui"; ctx.textAlign = "center";
    ctx.fillText("🛡", 0, 6);
    ctx.restore();
  }
  for (const ob of obstacles) drawObstacle(ob, groundY, u);
  // shadow + cat
  const sh = clamp(1 - catY / (260 * u), 0.35, 1);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ellipse(catX, groundY + 6 * u, 38 * u * sh, 7 * u * sh); ctx.fill();
  drawCat(catX, groundY, u);
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / 0.45, 0, 1);
    ctx.fillStyle = p.color; ellipse(p.x, p.y, p.size, p.size); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.font = `800 ${Math.round(19 * u)}px system-ui, sans-serif`;
  for (const ft of texts) {
    ctx.globalAlpha = clamp(ft.life, 0, 1);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
  if (s.phase === "countdown") {
    ctx.fillStyle = "rgba(4,16,31,0.45)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.round(92 * u)}px system-ui`;
    ctx.fillText(countdown > 0.4 ? String(Math.ceil(countdown - 0.2)) : "GO!", W / 2, H / 2);
  }
}

function hud() {
  el("score").textContent = scoreFor(s, bonus);
  const t = Math.ceil(s.phase === "ready" ? 60 : s.timeLeft);
  el("timer").textContent = `⏱ ${t}`;
  el("timer").className = s.phase === "playing" && t <= 10 ? "low" : "";
  el("combo").textContent = s.combo >= 2 ? `COMBO ×${comboMultiplier(s.combo).toFixed(2)}` : (s.shield ? "🛡 SHIELD" : "");
  el("lives").textContent = "♥".repeat(Math.max(0, s.lives)) + "♡".repeat(Math.max(0, 3 - s.lives));
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  pollPad();
  step(dt);
  draw();
  hud();
}
showReady();
requestAnimationFrame(loop);
