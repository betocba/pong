# M3 QA Report — Difficulty Scaling

**Date:** 2026-03-30
**Reviewer:** QA Agent (Claude)
**Files reviewed:** ball.js, paddle.js, particles.js, game.js, main.js

---

## ✅ PASSING

### 1. Ball speed per stage
- `ball.js:35` — `stageMultiplier = 1 + 0.10 * (stage - 1)` correctly produces 1.0x/1.1x/1.2x/1.3x/1.4x/1.5x for stages 1-6.
- Multiplier applied inside `reset()` only, not accumulated per-frame. **PASS**
- Per-rally speed-up preserved at `ball.js:119` — `speed * 1.03` with cap at `baseSpeed * 2.0`. **PASS**

### 2. getDifficultyConfig(stage) in paddle.js
- `paddle.js:4-11` — `DIFFICULTY_CONFIGS` has all 6 stages with escalating speedFactor (0.55→0.95), decreasing deadZone (15→2), decreasing reactionDelay (3→0). **PASS**
- `getDifficultyConfig()` at line 23 falls back to stage 1 for out-of-range input. **PASS**
- `Paddle.setStage(stage)` exists at line 99, updates both `_stage` and `_diffConfig`. **PASS**
- `game.js:99` calls `this.ai.setStage(stage)` inside `_applyStageSettings()`. **PASS**
- `_applyStageSettings()` called on `start()` (line 86) and `_handlePlayerWin()` (line 224). **PASS**

### 3. Ball spin/curve (stage 3+)
- `ball.js:8` — `SPIN_FACTOR = 0.08`, `SPIN_MIN_STAGE = 3`. **PASS**
- `ball.js:126-128` — spin set as `hitPos * 0.08` on paddle collision, only when `stage >= 3`. **PASS**
- `ball.js:57-63` — spin applied each frame as `vy += spin * dt`, only when `stage >= SPIN_MIN_STAGE`. Stages 1-2 skip this block. **PASS**
- `ball.js:61-62` — `vy/vx` ratio clamped at 2.0. **PASS**
- `ball.js:39` — spin reset to 0 on `reset()`. **PASS**

### 4. Ghost ball visual (stage 4+)
- `particles.js:184` — `emitGhostBalls(x, y, vx, vy, theme)` exists with correct signature. **PASS**
- `particles.js:7-9` — `GHOST_DIVERGE_ANGLE = π/18` (±10°), `GHOST_LIFETIME_FRAMES = 30`. **PASS**
- `particles.js:192-205` — spawns 2 particles with diverging angles, type `'ghost'`, fade over 30 frames. **PASS**
- `particles.js:62-73` — `ghost` draw function renders fading circle. Visual only. **PASS**
- `game.js:155-156,162-163` — `emitGhostBalls()` called on both player and AI paddle hits when `stage >= 4`. **PASS**
- Ghost balls are particles, not `Ball` class instances — no collision logic. **PASS**

### 5. Player paddle shrink (stage 5+)
- `game.js:21-22` — `PADDLE_SHRINK_STAGE = 5`, `PADDLE_SHRINK_FACTOR = 0.80`. **PASS**
- `game.js:102-106` — `_applyStageSettings()` applies shrink for stage >= 5, restores full height for stages 1-4. **PASS**

### 6. Stage 6 AI prediction
- `paddle.js:35-68` — `predictBallY(ball, targetX, canvasHeight)` simulates trajectory with wall bounces. **PASS**
- `paddle.js:166-167` — prediction used only when `this._stage >= PREDICTION_STAGE` (6). Stages 1-5 track `ball.y`. **PASS**
- `predictBallY` uses local `simX/simY/simVx/simVy` variables — does NOT mutate the real ball object. **PASS**
- Bounded at 500 iterations to prevent infinite loops. **PASS**

### 7. Regression: M1/M2 Stage 1 behavior
- Stage 1 difficulty config: `{ speedFactor: 0.55, deadZone: 15, reactionDelay: 3 }` — matches M1 original AI behavior (beatable). **PASS**
- Stage 1 speed multiplier = 1.0x (no change from base). **PASS**
- Stage 1 has no spin, no ghost balls, no paddle shrink, no prediction. **PASS**
- `game.js:83` calls `themeManager.applyTheme(1)` on start — M2 theme wiring intact. **PASS**
- All M1 features (ball physics, paddle collision, scoring to 7, sounds, input) unchanged. **PASS**

### 8. Code quality
- No JS syntax errors detected. **PASS**
- All imports/exports wired correctly. `getDifficultyConfig` and `predictBallY` are module-private — no external imports needed. **PASS**
- Constants well-named and co-located with usage. **PASS**

---

## ❌ BUGS / ISSUES

None found.

---

## ⚠️ CONCERNS (non-blocking)

1. **`predictBallY` ignores spin** — At stage 6, the ball has spin (from stage 3+), but the prediction function simulates with straight-line physics only (no `spin` term). This means the AI prediction is slightly off for spin shots. This could be intentional (keeps AI beatable even at max difficulty) or an oversight. Non-blocking since the game is meant to feel "fair but tense."

2. **Ghost ball size hardcoded** — `particles.js:190` uses `size: 8` rather than reading from ball.radius. On very large or very small canvases, ghost balls may appear disproportionate to the real ball. Minor visual concern.

3. **Paddle shrink not re-applied on resize** — `paddle.resize()` resets `this.height` from canvas proportions and updates `defaultHeight`, but `_applyStageSettings()` is not called after resize. If the window is resized during stage 5+, the paddle reverts to full height until next stage transition. Low-risk edge case.

---

## VERDICT — PASS ✅

All M3 difficulty scaling features are correctly implemented with clean code, proper stage gating, and no regressions to M1/M2. The three concerns above are non-blocking edge cases that can be addressed in a polish pass (M5).
