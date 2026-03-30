# M2 QA Report — Themes Engine & Particle System

**Date:** 2026-03-30
**Tester:** QA Agent (Claude)
**Branch:** master
**Commit:** e92e7ef

---

## PASSING

- **[1] themes.js exists with ThemeManager class and getCurrentTheme(stage)** — `ThemeManager` exported, `getCurrentTheme(stage)` returns correct theme config for stages 1-6 with bounds clamping.
- **[2] particles.js exists with ParticleSystem class, update(), draw()** — All present. Five particle types implemented: `spark`, `bubble`, `ember`, `star`, `pixel` — each with distinct draw behavior.
- **[3] All 6 themes defined with correct color palettes** — Verified against SPEC.md:
  - Stage 1 Classic Arcade: black BG `#000000`, white `#ffffff`
  - Stage 2 Neon City: dark purple `#0d0020`, hot pink `#ff00ff` + cyan `#00ffff`
  - Stage 3 Deep Ocean: deep blue `#001830`, bioluminescent `#00d4ff`
  - Stage 4 Fire & Ice: dark `#0a0a0a`, fire `#ff4400` + ice `#00aaff` (split)
  - Stage 5 Cosmos: near-black `#000010`, purple `#c084fc` + gold `#fbbf24`
  - Stage 6 Glitch Matrix: black `#000000`, green `#00ff41`
- **[4] Each theme has distinct background rendering** — Verified: scanlines (1), gradient+neon streaks (2), ocean waves (3), fire/ice split gradient (4), procedural starfield (5), matrix rain characters (6).
- **[5] Particle trail emits behind ball each frame** — `particles.emitTrail()` called every frame in `game.js:123` during PLAYING state. 1-2 particles per frame with velocity opposing ball direction.
- **[6] Particles emitted on paddle hit, wall bounce, score** — All three emitters wired: `emitPaddleHit` (game.js:128,131), `emitWallBounce` (game.js:119), `emitScore` (game.js:141,145).
- **[7] Memory safety: particles removed when life <= 0** — Dead particles spliced in reverse loop (`particles.js:166-177`). Hard cap at `MAX_PARTICLES = 500` prevents unbounded growth.
- **[8] Theme transition: flash + fade on stage advance** — 2-frame white flash + 30-frame crossfade implemented in `_drawTransition()`. Triggered by `startTransition()` in `_handlePlayerWin()`.
- **[9] Stage advancement: 7 points advances, max 6, stage 6 = GAME WIN** — `WIN_SCORE=7`, `MAX_STAGE=6`. `_handlePlayerWin()` advances stage or triggers CHAMPION screen. AI win at 7 shows GAME OVER.
- **[10] Sound has per-theme character** — Each stage uses a different waveform: square (1), sine+vibrato (2), triangle (3), sawtooth (4), pure sine (5), square+bit-crush (6). Routed via `_themedTone()`.
- **[11a] M1 fix: Ball vx/vy rescaled on resize** — `game.js:55-60` scales `vx`, `vy`, and `speed` proportionally to new `baseSpeed`.
- **[11b] M1 fix: Physics substep in ball.js** — `SUBSTEPS = 3` with per-substep movement and wall collision (`ball.js:30-49`).
- **[11c] M1 fix: Misleading comment fixed in paddle.js** — Comment at `paddle.js:50` now accurately describes mouse/touch snap behavior.
- **Imports/exports consistent** — `game.js` imports `ThemeManager` from `themes.js` and `ParticleSystem` from `particles.js`. No missing module references.
- **No JS syntax errors** — All 8 JS files parse cleanly (verified by code review).
- **Stage counter tracked in game state** — `game.currentStage` passed to `themeManager`, `particles`, `sound`, and `ui` where needed.
- **Stage 1 regression check** — Stage 1 uses Classic Arcade theme with spark particles and square wave sounds. Ball physics, paddle controls, scoring, AI, and start/gameover screens unchanged from M1.

---

## BUGS / ISSUES

- **Bug 1: [themes.js] Missing `applyTheme()` public method** — QA requirement specifies `ThemeManager` should expose `applyTheme()`. No such method exists. The functionality is split across `drawBackground()`, `startTransition()`, and the private `_initThemeBackground()`. The `game.js:78` start method directly calls the private `_initThemeBackground(1)` as a workaround.
  - **Expected:** Public `applyTheme(stage)` method that sets the active theme and initializes background elements.
  - **Actual:** No `applyTheme()` — caller must know to call private `_initThemeBackground()` and set `currentStage` manually.

- **Bug 2: [themes.js:103-108] Starfield/matrix background regenerated at transition end causing visual pop** — When transitioning TO stage 5 or 6, the background elements (starfield/matrixColumns) are lazily created during the crossfade by `_drawCosmosBg`/`_drawMatrixBg`. Then `updateTransition()` line 107 calls `_initThemeBackground(newStage)` again, which unconditionally regenerates the arrays with new random values. This causes a visible position jump in stars/matrix characters at the exact frame the transition completes.
  - **Expected:** Background elements remain stable after crossfade completes.
  - **Actual:** Stars/matrix columns snap to new random positions on the frame transition ends.

---

## CONCERNS (non-blocking)

- **Game objects use new theme colors instantly during transition** — `game.draw()` line 205 fetches theme via `game.currentStage` (already incremented), so paddles, ball glow, and center line switch to new-stage colors immediately during the flash, while the background crossfades. This may be intentional (snappy feel) but creates a brief visual mismatch.

- **`particles.splice()` in reverse loop is O(n) per removal** — Correct but potentially slow at MAX_PARTICLES. For 500 particles this is fine at 60fps. If MAX_PARTICLES ever increases, consider swap-and-pop pattern.

- **Module-level mutable state in themes.js** — `starfield` and `matrixColumns` are module-scoped variables rather than instance properties of `ThemeManager`. Multiple ThemeManager instances would share/conflict on these. Not a problem currently (single instance), but a design fragility.

---

## VERDICT

**FAIL** — 2 bugs found.

**Bug 1** (missing `applyTheme()` API) is a spec compliance issue — add the public method and route `game.js:78` through it instead of calling the private `_initThemeBackground` directly.

**Bug 2** (starfield/matrix pop on transition end) is a visual glitch — guard `_initThemeBackground` to skip re-initialization if elements already exist, or don't call it at transition end when lazy init already handled it.

Both are straightforward fixes. After addressing, M2 should pass.
