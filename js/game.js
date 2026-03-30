// game.js — Core game loop, state management, collision orchestration

import { Ball } from './ball.js';
import { Paddle } from './paddle.js';

// Game states
const STATE = {
  IDLE: 'idle',
  PLAYING: 'playing',
  SCORED: 'scored',     // Brief pause after a point
  GAMEOVER: 'gameover',
};

const WIN_SCORE = 7;
const SCORE_PAUSE = 1.0; // seconds to pause after a point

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

    // Create game objects
    this.ball = new Ball(canvas);
    this.player = new Paddle(canvas, 'left');
    this.ai = new Paddle(canvas, 'right');

    this.lastTime = 0;
  }

  // Called when canvas resizes — rebuild dimensions
  resize() {
    this.ball.canvas = this.canvas;
    this.ball.radius = Math.max(8, this.canvas.width * 0.008);
    this.ball.baseSpeed = this.canvas.width * 0.006;
    this.player.resize(this.canvas);
    this.ai.resize(this.canvas);

    // Re-center ball if idle
    if (this.state === STATE.IDLE) {
      this.ball.x = this.canvas.width / 2;
      this.ball.y = this.canvas.height / 2;
    }
  }

  start() {
    this.playerScore = 0;
    this.aiScore = 0;
    this.ui.updateScore(0, 0);
    this.ball.reset();
    this.state = STATE.PLAYING;
    this.ui.showScreen('playing');
  }

  // Main update — called each frame with delta time (capped at 60fps equivalent)
  update(timestamp) {
    if (this.lastTime === 0) this.lastTime = timestamp;
    // Delta in "frames" at 60fps — keeps physics frame-rate independent
    const rawDt = (timestamp - this.lastTime) / (1000 / 60);
    const dt = Math.min(rawDt, 3); // Cap to prevent spiral of death on tab switch
    this.lastTime = timestamp;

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
    if (wallHit === 'wall') {
      this.sound.wallBounce();
    }

    // Check paddle collisions
    if (this.ball.checkPaddleCollision(this.player)) {
      this.sound.paddleBounce();
    }
    if (this.ball.checkPaddleCollision(this.ai)) {
      this.sound.paddleBounce();
    }

    // Check scoring
    const scorer = this.ball.checkScore();
    if (scorer) {
      if (scorer === 'player') {
        this.playerScore++;
        this.sound.playerScore();
      } else {
        this.aiScore++;
        this.sound.opponentScore();
      }

      this.ui.updateScore(this.playerScore, this.aiScore);

      // Check for game over
      if (this.playerScore >= WIN_SCORE || this.aiScore >= WIN_SCORE) {
        const playerWon = this.playerScore >= WIN_SCORE;
        this.state = STATE.GAMEOVER;
        if (playerWon) {
          this.sound.win();
        } else {
          this.sound.lose();
        }
        this.ui.showGameOver(playerWon);
        return;
      }

      // Brief pause after scoring
      this.state = STATE.SCORED;
      this.scorePauseTimer = SCORE_PAUSE;
    }
  }

  // Render everything
  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, w, h);

    // Center line (dashed)
    ctx.setLineDash([h * 0.02, h * 0.02]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw game objects
    this.player.draw(ctx);
    this.ai.draw(ctx);

    // Always draw ball unless game is over
    if (this.state !== STATE.GAMEOVER) {
      this.ball.draw(ctx);
    }
  }
}
