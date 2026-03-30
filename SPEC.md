# 🏓 Modern Pong — Game Spec

## Overview
A fully serverless, browser-based Pong game. No backend. No frameworks (or minimal). Pure HTML5 Canvas + Web Audio API. Every level advances in difficulty and transitions into a new visual theme with sound design, celebrations, and juicy feel-good moments.

## Tech Stack
- HTML5 Canvas (2D rendering)
- Web Audio API (procedural + sampled sound)
- Vanilla JS (ES6+ modules)
- CSS3 (for UI layers, transitions, theme switching)
- localStorage (for high scores, settings)
- No build tools required — runs from file:// or any static server

## Project Structure
```
~/dev/games/pong/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js          # Entry point
│   ├── game.js          # Core game loop
│   ├── ball.js          # Ball physics
│   ├── paddle.js        # Paddle + AI
│   ├── sound.js         # Web Audio engine
│   ├── themes.js        # Theme definitions
│   ├── particles.js     # Particle effects
│   └── ui.js            # Score, menus, celebrations
└── SPEC.md
```

---

## Milestones

### Milestone 1 — Core Engine ✅
**Goal:** Playable Pong with working physics
- [ ] HTML5 Canvas fullscreen game board
- [ ] Player paddle (left, mouse/touch/keyboard control)
- [ ] AI paddle (right, tracks ball with configurable difficulty)
- [ ] Ball with velocity, wall bounce, angle deflection based on paddle hit zone
- [ ] Scoring system (first to 7 wins)
- [ ] Basic Web Audio: bounce sound, score sound, win sound
- [ ] Start screen and game-over screen
- [ ] Responsive (works on mobile & desktop)

**Acceptance:** Game is playable start to finish, sounds work, AI is beatable

---

### Milestone 2 — Themes Engine ✅
**Goal:** Stages with distinct visual identities
Define 6 themes — each triggered when advancing to the next stage:

| Stage | Theme | Vibe |
|-------|-------|------|
| 1 | **Classic Arcade** | Black BG, white elements, scanline overlay, CRT glow |
| 2 | **Neon City** | Dark purple BG, hot pink + cyan neons, glow effects |
| 3 | **Deep Ocean** | Deep blue BG, bioluminescent particles, wave trail |
| 4 | **Fire & Ice** | Split court — one half fire, one half ice, contrasting FX |
| 5 | **Cosmos** | Black starfield BG, galaxy trail on ball, nebula explosions |
| 6 | **Glitch Matrix** | Green-on-black, pixel corruption effect, scanline glitches |

- Each theme has its own:
  - Color palette
  - Background (procedurally drawn or CSS)
  - Particle effects on ball trail
  - Paddle visual (shape or glow)
  - Sound character (tone quality for bounces)
- Smooth animated transition between themes (fade + wipe)

**Acceptance:** All 6 themes render correctly, transition animation plays between stages

---

### Milestone 3 — Difficulty Scaling ✅
**Goal:** Each stage is meaningfully harder
- Ball speed increases per stage (+10% per level)
- AI reaction time improves per stage
- Stage 3+: Ball gains slight curve/spin
- Stage 4+: Ball splits briefly after paddle hit (visual only, resolves in 0.5s)
- Stage 5+: Power paddle shrink (player paddle shrinks 20%)
- Stage 6: AI predicts bounce angles (near-perfect AI)

**Acceptance:** Player feels increasing challenge, fair but tense

---

### Milestone 4 — Celebrations & Juice ✅
**Goal:** Every significant moment feels epic
- **Scoring a point:** Explosion of particles in theme colors, screen flash, triumphant sound
- **Winning a stage:** Full-screen celebration animation (confetti, fireworks, theme-colored burst)
- **Losing a stage:** Screen shake, desaturate briefly, "try again" pulse animation
- **Winning the game:** Grand finale — all themes cycle rapidly, fireworks cascade, "CHAMPION" animation
- **Combo rallies:** Track consecutive bounces; at 5+, ball glows brighter; sound pitch ramps up
- **Close call:** If ball grazes paddle edge, "NICE SAVE!" toast pops up

**Acceptance:** All celebration events trigger, animations feel smooth and rewarding

---

### Milestone 5 — Polish & UX ✅
**Goal:** Feels like a real, shippable game
- Main menu with animated title (bouncing pong ball in menu logo)
- Settings panel: Music volume, SFX volume, difficulty (Easy/Medium/Hard)
- High score persistence (localStorage)
- Pause menu (ESC)
- Mobile touch controls (swipe/drag paddle)
- Stage progress indicator (e.g. "Stage 3 of 6")
- Keyboard: Arrow keys + WASD for paddle
- Credits screen (tasteful)
- No console errors, smooth 60fps

**Acceptance:** Full end-to-end experience feels polished and complete

---

## QA Checklist (per Milestone)
For each milestone, QA agent verifies:
- [ ] Feature works as described
- [ ] No JS console errors
- [ ] 60fps maintained (no jank)
- [ ] Mobile responsive
- [ ] Sounds play correctly (no AudioContext issues)
- [ ] Regression: previous milestone features still work

---

## Agent Roles

### 🔨 Developer Agent
- Builds each milestone per spec
- Self-reviews code for clarity and bugs
- Writes inline comments
- Runs a self-check pass before handing off
- Receives QA feedback → fixes → re-hands-off

### 🔍 QA Agent
- Tests milestone features
- Checks for regressions
- Documents bugs clearly (component, symptom, expected vs actual)
- Signs off on milestone when clean
- If major bugs: returns to Developer with detailed feedback

---

## Completion Criteria
All 5 milestones signed off by QA. Game runs clean in Chrome, Firefox, and Safari.
