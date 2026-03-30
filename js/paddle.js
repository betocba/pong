// paddle.js — Player and AI paddle logic

import { getDifficultyMultiplier } from './settings.js';

// AI difficulty configuration per stage
const DIFFICULTY_CONFIGS = {
  1: { speedFactor: 0.55, deadZone: 15, reactionDelay: 3 },
  2: { speedFactor: 0.65, deadZone: 12, reactionDelay: 2 },
  3: { speedFactor: 0.72, deadZone: 9,  reactionDelay: 2 },
  4: { speedFactor: 0.80, deadZone: 6,  reactionDelay: 1 },
  5: { speedFactor: 0.87, deadZone: 4,  reactionDelay: 1 },
  6: { speedFactor: 0.95, deadZone: 2,  reactionDelay: 0 },
};

const PREDICTION_STAGE = 6;

/**
 * Returns the AI difficulty configuration for a given stage.
 * @param {number} stage - Stage number (1-6)
 * @returns {{ speedFactor: number, deadZone: number, reactionDelay: number }}
 *   - speedFactor: fraction of paddle base speed the AI can use (0.55–0.95)
 *   - deadZone: pixel threshold below which AI won't move (prevents jitter)
 *   - reactionDelay: frames AI waits before reacting to ball direction change
 */
function getDifficultyConfig(stage) {
  return DIFFICULTY_CONFIGS[stage] || DIFFICULTY_CONFIGS[1];
}

/**
 * Predicts the Y position where the ball will reach the AI paddle's X.
 * Simulates trajectory step-by-step, accounting for wall bounces.
 * @param {Object} ball - Ball object with x, y, vx, vy, radius properties
 * @param {number} targetX - X position of the AI paddle face
 * @param {number} canvasHeight - Height of the canvas for wall bounce calculation
 * @returns {number} Predicted Y position
 */
function predictBallY(ball, targetX, canvasHeight) {
  // Only predict if ball is moving toward AI
  if (ball.vx <= 0) return ball.y;

  let simX = ball.x;
  let simY = ball.y;
  let simVx = ball.vx;
  let simVy = ball.vy;
  const radius = ball.radius;

  // Step simulation until ball reaches targetX (max 500 steps to prevent infinite loops)
  const stepSize = 2;
  for (let i = 0; i < 500; i++) {
    simX += simVx * stepSize;
    simY += simVy * stepSize;

    // Wall bounces
    if (simY - radius <= 0) {
      simY = radius;
      simVy = Math.abs(simVy);
    }
    if (simY + radius >= canvasHeight) {
      simY = canvasHeight - radius;
      simVy = -Math.abs(simVy);
    }

    // Reached AI paddle X
    if (simX >= targetX) {
      return simY;
    }
  }

  return simY;
}

export class Paddle {
  constructor(canvas, side) {
    this.canvas = canvas;
    this.side = side; // 'left' (player) or 'right' (AI)
    this.width = Math.max(10, canvas.width * 0.012);
    this.height = Math.max(60, canvas.height * 0.15);
    this.defaultHeight = this.height;
    this.speed = canvas.height * 0.009;

    // Position: centered vertically, flush to edge with small margin
    const margin = canvas.width * 0.02;
    this.x = side === 'left' ? margin : canvas.width - margin - this.width;
    this.y = (canvas.height - this.height) / 2;

    // Input state for keyboard
    this.moveUp = false;
    this.moveDown = false;

    // Target Y for mouse/touch and AI
    this.targetY = null;

    // AI difficulty state
    this._diffConfig = getDifficultyConfig(1);
    this._reactionFrames = 0;     // frames since last ball direction change
    this._lastBallVx = 0;         // track direction changes
    this._stage = 1;
  }

  // Apply difficulty settings for the given stage, scaled by user difficulty
  setStage(stage) {
    this._stage = stage;
    const base = getDifficultyConfig(stage);
    const mult = getDifficultyMultiplier();

    this._diffConfig = {
      speedFactor: base.speedFactor * mult.speedFactor,
      deadZone: base.deadZone,
      reactionDelay: Math.max(0, base.reactionDelay + mult.reactionDelayOffset),
    };
    this._reactionFrames = 0;
  }

  // Recalculate dimensions when canvas resizes
  resize(canvas) {
    const oldH = this.canvas.height;
    this.canvas = canvas;
    this.width = Math.max(10, canvas.width * 0.012);
    this.height = Math.max(60, canvas.height * 0.15);
    this.defaultHeight = this.height;
    this.speed = canvas.height * 0.009;

    const margin = canvas.width * 0.02;
    this.x = this.side === 'left' ? margin : canvas.width - margin - this.width;

    // Scale Y position proportionally
    this.y = (this.y / oldH) * canvas.height;
    this.clamp();
  }

  clamp() {
    this.y = Math.max(0, Math.min(this.canvas.height - this.height, this.y));
  }

  // Player update — handles keyboard and mouse/touch target
  updatePlayer(dt) {
    // Keyboard movement
    if (this.moveUp) this.y -= this.speed * dt;
    if (this.moveDown) this.y += this.speed * dt;

    // Mouse/touch — snap paddle directly to mouse target position
    if (this.targetY !== null) {
      this.y = this.targetY - this.height / 2;
    }

    this.clamp();
  }

  // AI update — tracks ball with difficulty-scaled imperfection
  updateAI(dt, ball) {
    const config = this._diffConfig;

    // Track ball direction changes for reaction delay
    const ballDirChanged = (ball.vx > 0) !== (this._lastBallVx > 0);
    if (ballDirChanged) {
      this._reactionFrames = 0;
    } else {
      this._reactionFrames++;
    }
    this._lastBallVx = ball.vx;

    // AI reaction: only moves when ball is coming toward it and past midfield
    const ballApproaching = ball.vx > 0;
    const ballPastMid = ball.x > this.canvas.width * 0.3;

    if (ballApproaching && ballPastMid) {
      // Apply reaction delay — don't move until enough frames have passed
      if (this._reactionFrames < config.reactionDelay) {
        this.clamp();
        return;
      }

      // Determine target Y: prediction in stage 6, otherwise track ball.y
      let targetBallY;
      if (this._stage >= PREDICTION_STAGE) {
        targetBallY = predictBallY(ball, this.x, this.canvas.height);
      } else {
        targetBallY = ball.y;
      }

      const paddleCenter = this.y + this.height / 2;
      const diff = targetBallY - paddleCenter;

      // AI speed scaled by difficulty
      const aiSpeed = this.speed * config.speedFactor;
      const deadZone = config.deadZone;

      if (Math.abs(diff) > deadZone) {
        const move = Math.sign(diff) * aiSpeed * dt;
        // Limit to not overshoot
        if (Math.abs(move) > Math.abs(diff)) {
          this.y += diff;
        } else {
          this.y += move;
        }
      }
    }

    this.clamp();
  }

  draw(ctx, color = '#fff') {
    ctx.fillStyle = color;

    // Rounded rectangle for modern feel
    const r = this.width / 2;
    ctx.beginPath();
    ctx.moveTo(this.x + r, this.y);
    ctx.lineTo(this.x + this.width - r, this.y);
    ctx.arcTo(this.x + this.width, this.y, this.x + this.width, this.y + r, r);
    ctx.lineTo(this.x + this.width, this.y + this.height - r);
    ctx.arcTo(this.x + this.width, this.y + this.height, this.x + this.width - r, this.y + this.height, r);
    ctx.lineTo(this.x + r, this.y + this.height);
    ctx.arcTo(this.x, this.y + this.height, this.x, this.y + this.height - r, r);
    ctx.lineTo(this.x, this.y + r);
    ctx.arcTo(this.x, this.y, this.x + r, this.y, r);
    ctx.closePath();
    ctx.fill();
  }
}
