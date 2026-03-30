// ball.js — Ball physics, movement, and collision logic

// Speed multiplier per stage: +10% per stage above 1
const SPEED_PER_STAGE = 0.10;

// Spin config
const SPIN_MIN_STAGE = 3;
const SPIN_FACTOR = 0.08;       // spin = hitPos * SPIN_FACTOR
const MAX_VY_VX_RATIO = 2.0;    // clamp |vy/vx| to prevent runaway angles

export class Ball {
  constructor(canvas) {
    this.canvas = canvas;
    this.stage = 1;
    this.spin = 0;
    this.reset();
  }

  // Set current stage — affects speed multiplier and spin eligibility
  setStage(stage) {
    this.stage = stage;
  }

  // Reset ball to center with a random-ish launch direction
  // Speed multiplier is applied based on current stage
  reset() {
    this.x = this.canvas.width / 2;
    this.y = this.canvas.height / 2;
    this.radius = Math.max(8, this.canvas.width * 0.008);

    // Base speed scales with canvas width so gameplay feels consistent
    this.baseSpeed = this.canvas.width * 0.006;

    // Apply stage speed multiplier: +10% per stage above 1
    const stageMultiplier = 1 + SPEED_PER_STAGE * (this.stage - 1);
    this.speed = this.baseSpeed * stageMultiplier;

    // Reset spin
    this.spin = 0;

    // Launch toward a random side with slight vertical variation
    const angle = (Math.random() * Math.PI / 4) - Math.PI / 8; // ±22.5°
    const dir = Math.random() < 0.5 ? 1 : -1;
    this.vx = Math.cos(angle) * this.speed * dir;
    this.vy = Math.sin(angle) * this.speed;
  }

  // Called each frame — move and bounce off top/bottom walls
  // Uses fixed substeps (2-3 per frame) to prevent tunneling at high speed
  // Returns 'wall' if wall bounce occurred, null otherwise
  update(dt) {
    const SUBSTEPS = 3;
    const subDt = dt / SUBSTEPS;
    let wallHit = false;

    // Apply spin as a subtle curve (stage 3+)
    if (this.stage >= SPIN_MIN_STAGE && this.spin !== 0) {
      this.vy += this.spin * dt;

      // Clamp vy to prevent runaway angles
      const maxVy = Math.abs(this.vx) * MAX_VY_VX_RATIO;
      this.vy = Math.max(-maxVy, Math.min(maxVy, this.vy));
    }

    for (let i = 0; i < SUBSTEPS; i++) {
      this.x += this.vx * subDt;
      this.y += this.vy * subDt;

      // Top/bottom wall bounce
      if (this.y - this.radius <= 0) {
        this.y = this.radius;
        this.vy = Math.abs(this.vy);
        wallHit = true;
      }
      if (this.y + this.radius >= this.canvas.height) {
        this.y = this.canvas.height - this.radius;
        this.vy = -Math.abs(this.vy);
        wallHit = true;
      }
    }

    return wallHit ? 'wall' : null;
  }

  // Check collision with a paddle and deflect.
  // Returns true if collision occurred.
  checkPaddleCollision(paddle) {
    const px = paddle.x;
    const py = paddle.y;
    const pw = paddle.width;
    const ph = paddle.height;

    // Only check when ball is moving toward this paddle
    const movingLeft = this.vx < 0;
    const movingRight = this.vx > 0;
    const isLeftPaddle = px < this.canvas.width / 2;

    if (isLeftPaddle && !movingLeft) return false;
    if (!isLeftPaddle && !movingRight) return false;

    // AABB overlap test with ball center ± radius
    if (
      this.x - this.radius < px + pw &&
      this.x + this.radius > px &&
      this.y + this.radius > py &&
      this.y - this.radius < py + ph
    ) {
      // Deflect: angle depends on where ball hits the paddle
      // hitPos: -1 (top edge) to +1 (bottom edge)
      const paddleCenter = py + ph / 2;
      const hitPos = (this.y - paddleCenter) / (ph / 2);

      // Max deflection angle: 60°
      const maxAngle = Math.PI / 3;
      const angle = hitPos * maxAngle;

      // Slightly increase speed each hit for escalating tension
      // Stage multiplier is already baked into this.speed from reset()
      this.speed = Math.min(this.speed * 1.03, this.baseSpeed * 2.0);

      const dir = isLeftPaddle ? 1 : -1;
      this.vx = Math.cos(angle) * this.speed * dir;
      this.vy = Math.sin(angle) * this.speed;

      // Apply spin based on hit position (stage 3+)
      if (this.stage >= SPIN_MIN_STAGE) {
        this.spin = hitPos * SPIN_FACTOR;
      }

      // Push ball out of paddle to prevent double-hit
      if (isLeftPaddle) {
        this.x = px + pw + this.radius;
      } else {
        this.x = px - this.radius;
      }

      return true;
    }

    return false;
  }

  // Check if ball has gone past left or right edge → someone scored
  // Returns 'player' if player scored (ball past right), 'ai' if AI scored (ball past left)
  checkScore() {
    if (this.x + this.radius < 0) return 'ai';       // Player missed
    if (this.x - this.radius > this.canvas.width) return 'player'; // AI missed
    return null;
  }

  // Draw ball with theme-appropriate glow color
  // rallyCount >= 5 triggers enhanced glow effect
  draw(ctx, theme, rallyCount = 0) {
    const color = theme ? theme.primary : '#fff';
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    // Enhanced glow when rally is high
    ctx.shadowBlur = rallyCount >= 5 ? 15 + rallyCount * 2 : 15;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    // Extra bright outer glow for combo rallies
    if (rallyCount >= 5) {
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
