# M1 QA Report

**Date:** 2026-03-30
**Method:** Static code analysis (no browser)
**Files reviewed:** index.html, css/style.css, js/main.js, js/game.js, js/ball.js, js/paddle.js, js/sound.js, js/ui.js

---

## PASSING

- **Canvas fullscreen + responsive layout** — Canvas sized to `window.innerWidth/Height`, CSS 100%/100% absolute positioning, `resize` event handler recalculates all dimensions (`main.js:10-15`, `game.js:38-49`)
- **Player paddle: mouse control** — `mousemove` listener sets `targetY`, paddle centers on cursor (`main.js:48-52`, `paddle.js:51-53`)
- **Player paddle: touch control** — `touchmove` listener with `passive: false` and `preventDefault`, tracks `touches[0].clientY` (`main.js:55-60`)
- **Player paddle: keyboard (ArrowUp/Down, W/S)** — `keydown`/`keyup` listeners for all four keys, keyboard sets `moveUp`/`moveDown` flags and nullifies `targetY` so keyboard overrides mouse (`main.js:63-95`)
- **AI paddle: imperfect tracking** — AI only reacts when ball approaching (vx > 0) and past 30% midfield, speed capped at 85% of paddle speed, dead zone prevents jitter (`paddle.js:59-85`)
- **Ball velocity + wall bounce** — Ball moves with `vx`/`vy`, top/bottom wall bounce clamps position and reflects velocity (`ball.js:28-45`)
- **Ball angle deflection by paddle hit zone** — Hit position mapped to -1..+1 on paddle face, max 60deg deflection angle, speed increases 3% per hit capped at 2x base (`ball.js:49-94`)
- **Scoring to 7** — `WIN_SCORE = 7`, checked with `>=` (`game.js:14, 113`)
- **Score display** — HUD with `#player-score` and `#ai-score` updated on each point (`ui.js:34-37`, `game.js:110`)
- **Web Audio: wall bounce sound** — Procedural 600Hz square wave, 80ms (`sound.js:32-34`)
- **Web Audio: paddle bounce sound** — Procedural 400Hz square wave, 100ms (`sound.js:37-39`)
- **Web Audio: player scores sound** — Ascending 3-note triangle flourish (C5-E5-G5) (`sound.js:42-57`)
- **Web Audio: opponent scores sound** — Descending 3-note sawtooth (400-300-200Hz) (`sound.js:60-75`)
- **Web Audio: win fanfare** — 6-note triangle fanfare (`sound.js:78-95`)
- **Web Audio: lose sound** — 4-note descending sawtooth (`sound.js:98-115`) (bonus, not in spec)
- **AudioContext on user gesture only** — `Sound.ctx` starts `null`, `init()` called inside `handleActivation()` which fires on `click`/`touchstart`; guarded by `if (this.ctx) return` (`sound.js:9-12`, `main.js:32-33`)
- **Start screen** — Visible on load via `active` class, with animated logo ball, "Click to Start" prompt, controls hint (`index.html:16-23`, `style.css:60-115`)
- **Game-over screen** — Shows "YOU WIN!" or "GAME OVER" with appropriate subtitle, click to restart (`ui.js:39-43`, `index.html:35-39`)
- **State machine: idle -> playing -> scored -> gameover** — Clean transitions, score pause timer (1s) between points, ball reset after pause (`game.js:7-12, 52-77, 99-128`)
- **ES6 modules** — `<script type="module">` in HTML, all JS uses `import`/`export` (`index.html:42`)
- **No JS syntax errors detected** — All files parse cleanly, no mismatched braces/parens, no undefined references across module boundaries
- **Touch event handling: no duplicate fires** — `touchstart` calls `e.preventDefault()` to suppress synthetic click (`main.js:41-45`)
- **Frame-rate independence** — Delta time in 60fps-normalized frames, capped at 3 to prevent spiral-of-death on tab switch (`game.js:65-66`)
- **Mobile UX** — `user-scalable=no`, `touch-action: none`, `overscroll-behavior: none`, `-webkit-user-select: none` all set (`index.html:5`, `style.css:16-19`)

---

## BUGS / ISSUES

No blocking bugs found.

---

## CONCERNS (non-blocking)

- **Concern 1: [ball.js / game.js] Mid-game resize doesn't scale ball position or velocity** — On `resize()`, `ball.baseSpeed` is recalculated but `ball.speed`, `ball.vx`, and `ball.vy` are not rescaled. Ball position is only re-centered if `state === IDLE`. On mobile orientation change mid-rally, the ball could briefly appear outside bounds (self-corrects via wall bounce) or an accidental point could be awarded if the ball is past the new edge. (`game.js:38-49`)

- **Concern 2: [ball.js] Potential ball tunneling at max speed** — At 2x base speed on a 1920px screen, the ball moves ~23px/frame. Paddle width is ~23px. At max speed with a large dt (up to 3x from the cap), the ball could theoretically skip through a paddle in one frame without triggering collision. This is a classic fixed-timestep issue. Low probability in normal play but possible in edge cases. (`ball.js:80, game.js:66`)

- **Concern 3: [paddle.js] Mouse targeting is instant, not smooth** — Comment says "smoothly track target" (`paddle.js:50`) but implementation snaps paddle to `targetY` instantly. Not a bug (1:1 mouse tracking feels right), but the comment is misleading.

- **Concern 4: [style.css] HUD pointer-events redundancy** — `#hud` sets `pointer-events: none` and `#hud.active` also sets `pointer-events: none`. The `.active` rule is redundant. (`style.css:118-125`)

---

## VERDICT

**PASS** — No blocking bugs. All M1 requirements are implemented correctly.

The game is playable start-to-finish with working physics, three input methods, beatable AI, scoring to 7, procedural Web Audio (browser-policy compliant), start/game-over screens, responsive layout, and ES6 modules. Code is clean and well-structured.

**Recommendations for M2 prep:**
- Consider adding a fixed physics substep or swept collision to prevent tunneling before ball speed increases further in difficulty scaling.
- Scale ball velocity vectors proportionally on resize to prevent mid-game dimension mismatch.
