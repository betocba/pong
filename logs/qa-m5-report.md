# M5 QA Report — Final Polish & UX

**Date:** 2026-03-30
**Tester:** QA Agent (Claude)
**Branch:** master @ f77ee74

---

## Prior QA Fixes (M4 regressions)

### 1. game.js resize handler calls `_applyStageSettings()`
**PASS** — `game.js:87` calls `this._applyStageSettings(this.currentStage)` inside `resize()`. Paddle shrink persists correctly after resize at stage 5+.

### 2. `emitGhostBalls` uses `ball.radius` not hardcoded 8
**PASS** — `particles.js:310` uses `ballRadius` parameter with `|| 8` as fallback only. Caller at `game.js:225` passes `this.ball.radius`.

### 3. CHAMPION text uses dedicated `champion-slide` @keyframes
**PASS** — `style.css:325-330` defines `@keyframes champion-slide-anim` (slides from `translate(-50%, -200%)` to center). `game.js:305` passes `'champion-slide'` animClass. NOT the scale animation.

### 4. Firework batch temporarily bumps MAX_PARTICLES to 1200
**PASS** — `particles.js:5-6` defines caps. `raiseParticleCap()` / `restoreParticleCap()` methods toggle. `game.js:309` raises before cascade, `game.js:331` restores after 4s.

---

## New M5 Features

### 5. Pulse text CSS animation
**PASS** — `index.html:22` class `pulse-text`. `style.css:103` `animation: pulse-opacity 1.5s ease-in-out infinite` (opacity 1.0 → 0.5 → 1.0).

### 6. Difficulty selector pills
**PASS** — `index.html:25-29` — Easy/Medium/Hard buttons in `.difficulty-selector` with `role="radiogroup"`. Medium selected by default.

### 7. settings.js exports with try/catch
**PASS** — All 5 required exports present: `getDifficulty`, `setDifficulty`, `getSfxVolume`, `setSfxVolume`, `getDifficultyMultiplier`. All localStorage ops wrapped in try/catch. Also exports `getStats`, `recordGameEnd`.

### 8. Difficulty multiplier in paddle.js
**PASS** — `paddle.js:104` calls `getDifficultyMultiplier()`, applies `speedFactor` (Easy: 0.75 slows AI, Hard: 1.15 speeds AI) and `reactionDelayOffset` (Hard: -1 less delay).

### 9. masterGain in sound.js
**PASS** — `sound.js:19` `masterGain` node created in `init()`, connected to `ctx.destination`. All `_tone`, `_toneWithVibrato`, `_toneBitCrush` methods plus `playerScore`, `opponentScore`, `win`, `lose`, `stageFanfare`, `grandFinale`, `themeTransition` route through `masterGain`. `setVolume()` maps 0-100 to gain 0-1.

### 10. Pause menu
**PASS** — `index.html:62-88` `#pause-menu` with Resume/Restart/Settings buttons plus settings sub-panel.

### 11. ESC/P toggle pause
**PASS** — `main.js:92-103` handles Escape/P/p. `game.js:168-171` returns early from `update()` when `paused`, resets `lastTime` to prevent dt spike.

### 12. Settings volume slider real-time
**PASS** — Volume slider dispatches `volumechange` event. `main.js:146-157` calls `sound.setVolume()` immediately. masterGain updates in real time.

### 13. localStorage stats
**PASS** — `settings.js` stores `{ bestStreak, gamesPlayed }` under `'pong_stats'`. `recordGameEnd()` called on champion win (`game.js:326`) and AI win (`game.js:379`). bestStreak shown on start screen via `ui.js:147-155`.

### 14. Mobile touch indicator
**PASS** — `index.html:99` "drag here" text. `ui.js:134-143` shows on touch devices, fades after first `touchmove` via `body.touched` class and CSS transition.

### 15. Stage progress dots
**PASS** — `game.js:479-515` draws 6 dots at top-center. Completed: filled 80% alpha. Current: filled, larger radius (7 vs 5). Remaining: hollow 40% alpha. Uses theme primary color.

### 16. Credits overlay
**PASS** — `index.html:35` Credits button on start screen. `index.html:91-96` overlay. `ui.js:106-130` show/hide with click-anywhere dismiss.

### 17. aria-live region + announce()
**PASS** — `index.html:103` `<div id="aria-status" aria-live="polite" class="sr-only">`. `ui.js:163-167` `announce()` called on: game start, pause, resume, score changes, champion, stage clear, stage lost.

### 18. Focus outlines
**PASS** — `style.css:449-453` `button:focus-visible, input:focus-visible` with 2px white outline + 2px offset.

---

## Regression Checks

| Area | Status |
|------|--------|
| Ball physics (velocity, bounce, angle deflection) | PASS |
| Scoring (first to 7 wins) | PASS |
| Mouse/touch/keyboard controls | PASS |
| Web Audio sounds (6 stage variants) | PASS |
| 6 themes with backgrounds + transitions | PASS |
| Ball speed +10%/stage | PASS |
| AI difficulty progression | PASS |
| Spin (stage 3+), ghost balls (stage 4+) | PASS |
| Paddle shrink (stage 5+), AI prediction (stage 6) | PASS |
| Score explosions + screen flash | PASS |
| Stage win confetti/fanfare | PASS |
| Stage loss shake/desaturate | PASS |
| Champion finale (theme cycling + fireworks) | PASS |
| Combo rallies (glow at 5+) | PASS |
| Nice save toast | PASS |
| All imports resolved, no circular deps | PASS |
| No JS syntax errors | PASS |

---

## ✅ PASSING — 22/22

All 4 prior QA fixes + 14 new M5 features + 4 regression areas.

## ❌ BUGS / ISSUES

None.

## ⚠️ CONCERNS (non-blocking)

1. **gamesPlayed not displayed:** `gamesPlayed` is tracked in localStorage but only `bestStreak` is shown on the start screen. Minor UX gap — could show "Games: N" alongside best streak.

2. **Volume slider double-binding:** `main.js` has two listeners for volume changes (custom `volumechange` event + direct `input` listener). Harmless but slightly redundant.

3. **Mid-game difficulty change deferred:** Changing difficulty in the settings panel takes effect on next stage/restart, not immediately. Acceptable behavior.

---

## VERDICT — ✅ PASS

All 4 prior QA fixes verified resolved. All 14 new M5 features implemented correctly. All M1-M4 features intact. No JS errors, no missing imports. **The game is ready to ship.**
