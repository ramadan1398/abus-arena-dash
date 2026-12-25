# Cloud9 × JetBrains — Submission Pack (Vivo)

Status 2026-12-26: game built + tested (9/9), Vivo registered on Devpost,
JetBrains WebStorm 2026.3.2 installed and project opened/indexed in it
(`.idea/` generated and committed). License activation (Vivo's JetBrains
account / All Products Pack code) and Devpost submission still pending.

## Verified rules (official Devpost rules page, checked 2026-12-26)

- Category 3 (Event Mini Game): mini game playable at a Cloud9 booth/event,
  built with a JetBrains tool (Rider recommended; WebStorm/IntelliJ/PyCharm/
  DataGrip/JetBrains Air/Junie also count). GRID data optional — we use none.
- Registration + submission period ends **Jan 12, 2027 11:00 PT =
  Jan 13, 2027 02:00 WIB**. Judging Jan 27–Feb 3 PT, winners ~Feb 8 PT.
- Indonesia is not in the excluded list (Brazil, Quebec, Russia, Crimea,
  Cuba, Iran, North Korea, OFAC-sanctioned). Solo individual entry allowed.
- Prizes (from listing research, re-verify on Devpost): $25,000 cash total,
  3 categories, winner $6,000 + runner-up $2,000 per category, $1,000 bonus
  (Best AI-Powered Workflow Story).
- Required: public open-source repo (GitHub/GitLab/Bitbucket) with license
  visible, text description incl. JetBrains tool use, working demo link,
  **public YouTube demo video < 3 minutes**, methodology write-up.
  Commit `.idea/` / `.junie/` / `.air/` as supporting evidence (encouraged).
- Existing projects must be **significantly updated** after Nov 17, 2026 —
  declared honestly in README (booth format is the significant update).
- Original names/art/assets only; no Riot content recreation; no third-party
  trademarks or copyrighted music in the video. Our art is code-drawn,
  audio is synthesized — clean.
- All submission materials in English. Game UI is already English.

## What was built (2026-12-26)

`Abu's Arena Dash` — 60-second booth runner adapted from Vivo's grey-cat
rooftop game: countdown rounds, combo multiplier + golden fish, cloud
shield, arena reskin, gamepad + touch + keyboard, fullscreen booth mode,
local top-5 initials leaderboard, 20-second attract-mode auto-reset,
synthesized SFX. Pure logic in `src/logic.js`, **9/9 unit tests pass**
(`npm test`), static serve smoke-tested (HTTP 200).

## Vivo's gates — in order

1. **Register** on Devpost: https://cloud9.devpost.com → Join Hackathon
   (free account; registrants get All Products Pack + AI Ultimate codes
   while supplies last — register early, codes may run out).
2. **JetBrains tool** — DONE partially 2026-12-26: WebStorm 2026.3.2
   installed (official tarball, SHA-256 verified), project opened and
   indexed, `.idea/` committed. Remaining: Vivo activates the license
   (free non-commercial login or All Products Pack code from Devpost
   registration), then run game + tests inside the IDE and make at least
   one real improvement there before submitting.
3. **Public repo** under github.com/ramadan1398 (e.g. `abus-arena-dash`),
   MIT license already included. Enable GitHub Pages for the demo link.
4. **Demo video < 3 min** (public YouTube): 0:00 booth problem (queue,
   60-second rounds) → 0:20 full run with combo/shield/leaderboard →
   2:00 attract mode + JetBrains workflow shot → 2:40 close. Voiceover,
   no copyrighted music.
5. **Devpost form**: category = Event Mini Game, repo + demo + video links,
   description + methodology (draft below), submit hours before
   Jan 13 02:00 WIB — not minutes.
6. Optional bonus: `AI_SHOWCASE.md` workflow story for the $1,000 bonus
   prize — only claim JetBrains AI/Junie usage that actually happened.

## Draft description (paste-ready, edit after JetBrains step)

> Abu's Arena Dash is a 60-second mini game designed for a Cloud9 event
> booth, where queue throughput is everything. A stranger learns it in
> three seconds — tap to jump, hold to duck — finishes a full round in
> about a minute, and leaves a top-5 initials score for the next person
> to beat. Fish chains build a combo multiplier up to ×3, golden fish
> reward risky lines, and cloud shields protect a hot combo. The booth
> details matter: countdown start, gamepad/touch/keyboard input,
> fullscreen mode, pause-on-tab-switch, and an attract mode that resets
> an untouched game-over screen after 20 seconds so the line never stalls.
> All art is original and drawn in code; sound is synthesized. Game rules
> live in a pure, unit-tested logic module (9 tests). Built and refined
> in [JetBrains tool — fill in truthfully] .

## Methodology (short)

Designed backwards from the booth constraint (60 s, one-button learning,
self-resetting) rather than shrinking a bigger game. Rules were extracted
into a DOM-free logic module first and unit-tested (timer, combo, shield,
collision fairness floor, leaderboard, attract reset), then a canvas shell
added rendering/input/audio. Difficulty ramps on a 12-second level clock
with a spawn-spacing fairness floor so high scores reflect skill, not luck.

## Risks / honest odds

- ~5,683 registered by Dec 24 — crowded; mini-game category is the
  friendliest of the three but still competitive. Odds are low; the build
  cost was low and the game is reusable for other events.
- JetBrains gate is real: no genuine tool use = ineligible. Do step 2
  before investing in video/repo polish.
- Payout route to Indonesia not stated in rules read — confirm if
  shortlisted; do not assume.
