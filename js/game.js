// game.js — Core game loop, state management, collision orchestration

import { Ball } from './ball.js';
import { Paddle } from './paddle.js';
import { ThemeManager } from './themes.js';
import { ParticleSystem } from './particles.js';
import { recordGameEnd } from './settings.js';

// Game states
const STATE = {
  IDLE: 'idle',
  PLAYING: 'playing',
  SCORED: 'scored',     // Brief pause after a point
  GAMEOVER: 'gameover',
};

const WIN_SCORE = 7;
const SCORE_PAUSE = 1.0; // seconds to pause after a point
const MAX_STAGE = 6;

// Paddle shrink config
const PADDLE_SHRINK_STAGE = 5;   // stage 5+ triggers shrink
const PADDLE_SHRINK_FACTOR = 0.80;

// Ghost ball visual effect config
const GHOST_BALL_MIN_STAGE = 4;

// Stage progress dots config
const DOT_RADIUS = 5;
const DOT_CURRENT_RADIUS = 7;
const DOT_SPACING = 24;
const DOT_Y_OFFSET = 18;

export class Game {
  constructor(canvas, sound, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.ui = ui;

    this.state = STATE.IDLE;
    this.paused = false;
    this.playerScore = 0;
    this.aiScore = 0;
    this.scorePauseTimer = 0;
    this.currentStage = 1;

    // Create game objects
    this.ball = new Ball(canvas);
    this.player = new Paddle(canvas, 'left');
    this.ai = new Paddle(canvas, 'right');

    // Theme and particle systems
    this.themeManager = new ThemeManager();
    this.particles = new ParticleSystem();

    this.lastTime = 0;

    // M4: Celebration effect states
    this.screenFlash = { frames: 0, alpha: 0 };
    this.screenShake = { frames: 0, magnitude: 0 };
    this.desaturate = { frames: 0, current: 0 };
    this.rallyCount = 0;

    // Champion mode: rapid theme cycling
    this.championMode = { active: false, frames: 0, totalFrames: 180 }; // 3s at 60fps
  }

  // Called when canvas resizes — rebuild dimensions
  resize() {
    const oldBaseSpeed = this.ball.baseSpeed;
    this.ball.canvas = this.canvas;
    this.ball.radius = Math.max(8, this.canvas.width * 0.008);
    this.ball.baseSpeed = this.canvas.width * 0.006;
    this.player.resize(this.canvas);
    this.ai.resize(this.canvas);

    // Rescale ball velocity proportionally to the new baseSpeed
    if (oldBaseSpeed > 0 && this.state === STATE.PLAYING) {
      const scale = this.ball.baseSpeed / oldBaseSpeed;
      this.ball.vx *= scale;
      this.ball.vy *= scale;
      this.ball.speed *= scale;
    }

    // Re-apply stage settings so paddle shrink persists after resize
    this._applyStageSettings(this.currentStage);

    // Re-center ball if idle
    if (this.state === STATE.IDLE) {
      this.ball.x = this.canvas.width / 2;
      this.ball.y = this.canvas.height / 2;
    }
  }

  start() {
    this.playerScore = 0;
    this.aiScore = 0;
    this.currentStage = 1;
    this.paused = false;
    this.ui.updateScore(0, 0);
    this.ui.updateStage(this.currentStage);
    this.particles.clear();
    this.themeManager.applyTheme(1);

    // Reset M4 celebration states
    this.screenFlash = { frames: 0, alpha: 0 };
    this.screenShake = { frames: 0, magnitude: 0 };
    this.desaturate = { frames: 0, current: 0 };
    this.rallyCount = 0;
    this.championMode = { active: false, frames: 0, totalFrames: 180 };

    // Apply stage-specific settings
    this._applyStageSettings(this.currentStage);
    this.ball.reset();

    this.state = STATE.PLAYING;
    this.ui.showScreen('playing');
    this.ui.announce('Game started. Stage 1.');
  }

  // Toggle pause state
  togglePause() {
    if (this.state !== STATE.PLAYING && this.state !== STATE.SCORED && !this.paused) return;

    this.paused = !this.paused;
    if (this.paused) {
      this.ui.showPause();
      this.ui.announce('Game paused.');
    } else {
      this.ui.hidePause();
      this.ui.announce('Game resumed.');
    }
  }

  // Unpause (called from Resume button)
  unpause() {
    if (!this.paused) return;
    this.paused = false;
    this.ui.hidePause();
    this.ui.announce('Game resumed.');
  }

  // Restart game (called from Restart button in pause menu)
  restart() {
    this.paused = false;
    this.start();
  }

  // Apply all difficulty settings for a given stage
  _applyStageSettings(stage) {
    // Ball speed multiplier is handled inside ball.reset() via ball.stage
    this.ball.setStage(stage);

    // AI difficulty
    this.ai.setStage(stage);

    // Player paddle shrink (stage 5+)
    if (stage >= PADDLE_SHRINK_STAGE) {
      this.player.height = this.player.defaultHeight * PADDLE_SHRINK_FACTOR;
    } else {
      this.player.height = this.player.defaultHeight;
    }
  }

  // Main update — called each frame with delta time (capped at 60fps equivalent)
  update(timestamp) {
    // Skip all updates while paused
    if (this.paused) {
      this.lastTime = timestamp; // Prevent dt spike when unpausing
      return;
    }

    if (this.lastTime === 0) this.lastTime = timestamp;
    // Delta in "frames" at 60fps — keeps physics frame-rate independent
    const rawDt = (timestamp - this.lastTime) / (1000 / 60);
    const dt = Math.min(rawDt, 3); // Cap to prevent spiral of death on tab switch
    this.lastTime = timestamp;

    // Update theme transition
    this.themeManager.updateTransition();

    // Update particles regardless of state (so they fade out during pauses)
    this.particles.update(dt);

    if (this.state === STATE.PLAYING) {
      this._updatePlaying(dt);
    } else if (this.state === STATE.SCORED) {
      this.scorePauseTimer -= dt / 60;
      if (this.scorePauseTimer <= 0) {
        this.ball.reset();
        this.state = STATE.PLAYING;
      }
    }
  }

  _updatePlaying(dt) {
    // Update paddles
    this.player.updatePlayer(dt);
    this.ai.updateAI(dt, this.ball);

    // Update ball and check wall bounces
    const wallHit = this.ball.update(dt);
    const theme = this.themeManager.getCurrentTheme(this.currentStage);

    if (wallHit === 'wall') {
      this.sound.wallBounce(this.currentStage);
      this.particles.emitWallBounce(this.ball, theme);
    }

    // Emit ball trail particles each frame
    this.particles.emitTrail(this.ball, theme);

    // Check paddle collisions — with rally + nice save tracking
    if (this.ball.checkPaddleCollision(this.player)) {
      this.rallyCount++;
      // Combo pitch ramp for rally >= 5
      if (this.rallyCount >= 5) {
        this.sound.paddleBounceCombo(this.currentStage, this.rallyCount);
      } else {
        this.sound.paddleBounce(this.currentStage);
      }
      this.particles.emitPaddleHit(this.ball, this.player, theme);
      if (this.currentStage >= GHOST_BALL_MIN_STAGE) {
        this.particles.emitGhostBalls(this.ball.x, this.ball.y, this.ball.vx, this.ball.vy, theme, this.ball.radius);
      }
      // Nice save detection: ball hits edge of paddle (|hitPos| > 0.75)
      const paddleCenter = this.player.y + this.player.height / 2;
      const hitPos = (this.ball.y - paddleCenter) / (this.player.height / 2);
      if (Math.abs(hitPos) > 0.75) {
        this.ui.showToast('NICE SAVE! 🏓', 1200);
      }
      // Rally milestone announcements
      if (this.rallyCount === 5 || this.rallyCount === 10 || this.rallyCount === 15) {
        this.ui.showRallyText(this.rallyCount);
      }
    }
    if (this.ball.checkPaddleCollision(this.ai)) {
      this.rallyCount++;
      if (this.rallyCount >= 5) {
        this.sound.paddleBounceCombo(this.currentStage, this.rallyCount);
      } else {
        this.sound.paddleBounce(this.currentStage);
      }
      this.particles.emitPaddleHit(this.ball, this.ai, theme);
      if (this.currentStage >= GHOST_BALL_MIN_STAGE) {
        this.particles.emitGhostBalls(this.ball.x, this.ball.y, this.ball.vx, this.ball.vy, theme, this.ball.radius);
      }
    }

    // Check scoring
    const scorer = this.ball.checkScore();
    if (scorer) {
      // Reset rally counter on any point
      this.rallyCount = 0;

      // M4: Score burst particles + screen flash
      const burstCount = 30 + Math.floor(Math.random() * 21); // 30-50
      if (scorer === 'player') {
        this.playerScore++;
        this.sound.playerScore(this.currentStage);
        this.particles.emitScore(this.canvas.width * 0.75, this.canvas.height / 2, theme);
        this.particles.emitScoreBurst(this.canvas.width * 0.75, this.canvas.height / 2, burstCount, theme);
        this.ui.announce(`Player scores. ${this.playerScore} to ${this.aiScore}.`);
      } else {
        this.aiScore++;
        this.sound.opponentScore(this.currentStage);
        this.particles.emitScore(this.canvas.width * 0.25, this.canvas.height / 2, theme);
        this.particles.emitScoreBurst(this.canvas.width * 0.25, this.canvas.height / 2, burstCount, theme);
        this.ui.announce(`Opponent scores. ${this.playerScore} to ${this.aiScore}.`);
      }

      // Trigger screen flash
      this.screenFlash = { frames: 3, alpha: 0.35 };

      this.ui.updateScore(this.playerScore, this.aiScore);

      // Check for round win (player scores 7)
      if (this.playerScore >= WIN_SCORE) {
        this._handlePlayerWin();
        return;
      }
      if (this.aiScore >= WIN_SCORE) {
        this._handleAIWin();
        return;
      }

      // Brief pause after scoring
      this.state = STATE.SCORED;
      this.scorePauseTimer = SCORE_PAUSE;
    }
  }

  // Handle player winning a round — advance stage or game win
  _handlePlayerWin() {
    const theme = this.themeManager.getCurrentTheme(this.currentStage);

    if (this.currentStage >= MAX_STAGE) {
      // Beat all 6 stages — GRAND FINALE
      this.state = STATE.GAMEOVER;
      this.sound.grandFinale();

      // Champion mode: rapid theme cycling + cascade fireworks
      this.championMode = { active: true, frames: 0, totalFrames: 180 };
      this.ui.showOverlay('CHAMPION!', '#ffd700', 3000, 'champion-slide');
      this.ui.announce('Champion! All 6 stages conquered!');

      // Temporarily raise particle cap for firework cascade
      this.particles.raiseParticleCap();

      // Emit massive firework cascade
      for (let i = 0; i < 200; i++) {
        const delay = Math.floor(Math.random() * 120); // stagger over 2s
        setTimeout(() => {
          if (this.championMode.active) {
            this.particles.emitFirework(
              Math.random() * this.canvas.width,
              this.canvas.height * 0.8 + Math.random() * this.canvas.height * 0.2,
              theme
            );
          }
        }, delay * (1000 / 60));
      }

      // Record stats
      recordGameEnd(this.currentStage);

      // Delayed game-over screen after 4 seconds
      setTimeout(() => {
        this.championMode.active = false;
        this.particles.restoreParticleCap();
        this.ui.showGameOver(true, this.currentStage, true);
      }, 4000);
      return;
    }

    // Stage win celebration: confetti + overlay + fanfare + zoom pulse
    this.sound.stageFanfare();
    this.particles.emitConfetti(this.canvas.width, 100, [theme.primary, theme.secondary]);
    this.ui.showOverlay('STAGE CLEAR!', theme.primary, 1500);
    this.ui.pulseCanvas();
    this.ui.announce(`Stage ${this.currentStage} cleared!`);

    // Advance to next stage after a brief delay for celebration
    setTimeout(() => {
      const oldStage = this.currentStage;
      this.currentStage++;
      this.themeManager.startTransition(oldStage, this.currentStage);
      this.sound.themeTransition();

      // Reset scores for new round, keep playing
      this.playerScore = 0;
      this.aiScore = 0;
      this.ui.updateScore(0, 0);
      this.ui.updateStage(this.currentStage);
      this.particles.clear();

      // Apply new stage difficulty settings before resetting ball
      this._applyStageSettings(this.currentStage);
      this.ball.reset();

      this.state = STATE.PLAYING;
    }, 1500);

    // Pause game during celebration
    this.state = STATE.GAMEOVER;
  }

  // Handle AI winning a stage — screen shake + desaturate
  _handleAIWin() {
    this.state = STATE.GAMEOVER;
    this.sound.lose();

    // Screen shake + desaturate effects
    this.screenShake = { frames: 20, magnitude: 8 };
    this.desaturate = { frames: 60, current: 0 };

    // Record stats: stages cleared = currentStage - 1
    recordGameEnd(this.currentStage - 1);

    // Show overlay
    this.ui.showOverlay('STAGE LOST', '#ff3333', 1500);
    this.ui.announce(`Stage ${this.currentStage} lost. Game over.`);
    this.ui.showGameOver(false, this.currentStage);
  }

  // Render everything
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // M4: Apply desaturate filter (frames > 0 means effect is active)
    if (this.desaturate.frames > 0) {
      this.desaturate.frames--;
      if (this.desaturate.frames >= 20) {
        this.desaturate.current = 100; // full desaturation
      } else {
        // Fade back: 100 -> 0 over last 20 frames
        this.desaturate.current = (this.desaturate.frames / 20) * 100;
      }
      const saturation = Math.round(100 - this.desaturate.current);
      ctx.filter = `saturate(${saturation}%)`;
    }

    // M4: Apply screen shake offset
    let shakeX = 0, shakeY = 0;
    if (this.screenShake.frames > 0) {
      shakeX = (Math.random() - 0.5) * 2 * this.screenShake.magnitude;
      shakeY = (Math.random() - 0.5) * 2 * this.screenShake.magnitude;
      this.screenShake.frames--;
    }

    ctx.save();
    if (shakeX || shakeY) {
      ctx.translate(shakeX, shakeY);
    }

    // M4: Champion mode — rapid theme cycling
    if (this.championMode.active) {
      this.championMode.frames++;
      // Cycle through all 6 themes every 8 frames
      const cycleStage = (Math.floor(this.championMode.frames / 8) % MAX_STAGE) + 1;
      this.themeManager.drawBackground(ctx, this.canvas, cycleStage);
      if (this.championMode.frames >= this.championMode.totalFrames) {
        this.championMode.active = false;
      }
    } else {
      // Draw themed background (handles transitions internally)
      this.themeManager.drawBackground(ctx, this.canvas);
    }

    // Center line (dashed) — use theme colors
    const theme = this.themeManager.getCurrentTheme(this.currentStage);
    ctx.setLineDash([h * 0.02, h * 0.02]);
    ctx.strokeStyle = `${theme.primary}26`; // ~15% alpha via hex
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw particles behind game objects
    this.particles.draw(ctx);

    // Draw game objects with theme colors
    this.player.draw(ctx, theme.primary);
    this.ai.draw(ctx, theme.primaryRight || theme.primary);

    // Draw ball with themed trail — add rally glow for combo >= 5
    if (this.state !== STATE.GAMEOVER) {
      if (this.rallyCount >= 5) {
        this.ball.draw(ctx, theme, this.rallyCount);
      } else {
        this.ball.draw(ctx, theme);
      }
    }

    // M5: Stage progress dots
    this._drawStageDots(ctx, w, theme);

    ctx.restore();

    // M4: Screen flash overlay — drawn AFTER restore so it covers full canvas
    if (this.screenFlash.frames > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${this.screenFlash.alpha})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      this.screenFlash.frames--;
    }

    // Reset filter after draw to prevent bleeding into next frame
    ctx.filter = 'none';
  }

  // Draw 6 stage progress dots at top-center
  _drawStageDots(ctx, canvasWidth, theme) {
    if (this.state === STATE.IDLE) return;

    const totalWidth = (MAX_STAGE - 1) * DOT_SPACING;
    const startX = (canvasWidth - totalWidth) / 2;
    const y = DOT_Y_OFFSET;
    const color = theme.primary;

    for (let i = 1; i <= MAX_STAGE; i++) {
      const x = startX + (i - 1) * DOT_SPACING;
      const isCurrent = i === this.currentStage;
      const isCompleted = i < this.currentStage;
      const radius = isCurrent ? DOT_CURRENT_RADIUS : DOT_RADIUS;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);

      if (isCompleted) {
        // Filled circle for completed
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.8;
        ctx.fill();
      } else if (isCurrent) {
        // Filled + slightly larger for current
        ctx.fillStyle = color;
        ctx.globalAlpha = 1.0;
        ctx.fill();
      } else {
        // Hollow circle for remaining
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;
    }
  }
}
