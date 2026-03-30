// game.js — Core game loop, state management, collision orchestration

import { Ball } from './ball.js';
import { Paddle } from './paddle.js';
import { ThemeManager } from './themes.js';
import { ParticleSystem } from './particles.js';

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

export class Game {
  constructor(canvas, sound, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.ui = ui;

    this.state = STATE.IDLE;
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
    this.ui.updateScore(0, 0);
    this.ui.updateStage(this.currentStage);
    this.particles.clear();
    this.themeManager.applyTheme(1);

    // Apply stage-specific settings
    this._applyStageSettings(this.currentStage);
    this.ball.reset();

    this.state = STATE.PLAYING;
    this.ui.showScreen('playing');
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

    // Check paddle collisions
    if (this.ball.checkPaddleCollision(this.player)) {
      this.sound.paddleBounce(this.currentStage);
      this.particles.emitPaddleHit(this.ball, this.player, theme);
      if (this.currentStage >= GHOST_BALL_MIN_STAGE) {
        this.particles.emitGhostBalls(this.ball.x, this.ball.y, this.ball.vx, this.ball.vy, theme);
      }
    }
    if (this.ball.checkPaddleCollision(this.ai)) {
      this.sound.paddleBounce(this.currentStage);
      this.particles.emitPaddleHit(this.ball, this.ai, theme);
      if (this.currentStage >= GHOST_BALL_MIN_STAGE) {
        this.particles.emitGhostBalls(this.ball.x, this.ball.y, this.ball.vx, this.ball.vy, theme);
      }
    }

    // Check scoring
    const scorer = this.ball.checkScore();
    if (scorer) {
      if (scorer === 'player') {
        this.playerScore++;
        this.sound.playerScore(this.currentStage);
        this.particles.emitScore(this.canvas.width * 0.75, this.canvas.height / 2, theme);
      } else {
        this.aiScore++;
        this.sound.opponentScore(this.currentStage);
        this.particles.emitScore(this.canvas.width * 0.25, this.canvas.height / 2, theme);
      }

      this.ui.updateScore(this.playerScore, this.aiScore);

      // Check for round win (player scores 7)
      if (this.playerScore >= WIN_SCORE) {
        this._handlePlayerWin();
        return;
      }
      if (this.aiScore >= WIN_SCORE) {
        this.state = STATE.GAMEOVER;
        this.sound.lose();
        this.ui.showGameOver(false, this.currentStage);
        return;
      }

      // Brief pause after scoring
      this.state = STATE.SCORED;
      this.scorePauseTimer = SCORE_PAUSE;
    }
  }

  // Handle player winning a round — advance stage or game win
  _handlePlayerWin() {
    if (this.currentStage >= MAX_STAGE) {
      // Beat all 6 stages — GAME WIN
      this.state = STATE.GAMEOVER;
      this.sound.win();
      this.ui.showGameOver(true, this.currentStage, true); // true = final win
      return;
    }

    // Advance to next stage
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
  }

  // Render everything
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Draw themed background (handles transitions internally)
    this.themeManager.drawBackground(ctx, this.canvas);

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

    // Draw ball with themed trail (ball handles its own glow color)
    if (this.state !== STATE.GAMEOVER) {
      this.ball.draw(ctx, theme);
    }
  }
}
