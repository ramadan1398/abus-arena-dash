# Abu's Arena Dash 🐱🏟️

A **60-second grey-cat arena runner** built for event booths — Category 3
(Event Mini Game) of the Cloud9 × JetBrains: Sky's The Limit Hackathon.

**▶ Play it live:** https://ramadan1398.github.io/abus-arena-dash/

Booth games live or die on queue throughput: a stranger must understand it in
3 seconds, finish in about a minute, and leave a score worth beating.
Abu's Arena Dash is designed exactly for that loop.

## How to play

| Input | Action |
|---|---|
| Tap / click / Space / ↑ / gamepad A | Jump (tap twice = backflip) |
| Hold ↓ / S / DUCK button / gamepad ↓ | Duck under birds |
| P / Esc | Pause |
| ⛶ button | Fullscreen booth mode |

- **60-second rounds** with a 3-2-1 countdown — the queue always moves.
- Jump bins and dogs, duck birds. 3 lives, brief invincibility after a hit.
- **Fish chains build a combo multiplier** (up to ×3.00); golden fish are
  worth 150 base points. One hit resets the combo — risk vs. greed.
- **Cloud shields** absorb one hit. Grab them when the combo is hot.
- Speed and spawn rate ramp every 12 seconds; spawn spacing has a fairness
  floor so a run never becomes impossible.
- **Local top-5 leaderboard** with 3-letter initials (booth device storage).
- **Attract mode:** an untouched game-over screen resets itself after 20 s,
  so the next person in line always sees the start screen.
- Synthesized sound effects (no audio assets), mute toggle, pause on tab
  switch, responsive canvas for booth screens, tablets, and phones.

All artwork is original and drawn in code on a canvas — no image assets,
no third-party trademarks, no Riot content.

## Run it

No build step, no dependencies:

```bash
npm start          # python3 -m http.server 8000
# open http://localhost:8000
```

Or serve the folder with any static host (GitHub Pages works as-is).

## Test it

```bash
npm test           # node --test — 9 tests, pure logic in src/logic.js
```

Game rules (timer, combo, shield/lives, collision fairness, leaderboard,
attract-mode reset) live in `src/logic.js` with zero DOM access, so they are
unit-tested directly. `src/main.js` is the canvas shell: rendering, input
(keyboard / touch / gamepad), and synthesized audio.

## Project structure

```
index.html          page shell + HUD + booth controls
src/logic.js        pure, tested game rules
src/main.js         canvas engine, original code-drawn art, input, audio
src/style.css       arena-blue booth UI
tests/logic.test.mjs
```

## Background & honesty note

Abu the grey cat first ran in an earlier personal rooftop-runner project by
the same author. This hackathon version is a significant update built for
the booth format: timed 60-second rounds with countdown, combo multiplier
and golden fish, cloud-shield power-up, arena reskin with jumbotron/crowd,
gamepad support, fullscreen booth mode, initials leaderboard, attract-mode
auto-reset, and a tested pure-logic core. Prior work is declared here per
the hackathon's New & Existing rule.

## JetBrains tool usage

This project was opened and indexed in **JetBrains WebStorm 2026.3.2**
(build WS-263.9005.87) on 2026-12-26, and the generated `.idea/` folder
is committed as supporting evidence per the official rules. Unit tests
pass 9/9 (`npm test`). License activation with the author's JetBrains
account is still pending, so further in-IDE development will be recorded
here truthfully as it happens. See `SUBMISSION.md`.

## License

MIT — see `LICENSE`.
