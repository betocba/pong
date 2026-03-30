// ball.js — Ball physics, movement, and collision logic

export class Ball {
  constructor(canvas) {
    this.canvas = canvas;
    this.reset();
  }

  // Reset ball to center with a random-ish launch direction
  reset() {
    this.x = this.canvas.width / 2;
    this.y = this.canvas.height / 2;
    this.radius = Math.max(8, this.canvas.width * 0.008);

    // Base speed scales with canvas width so gameplay feels consistent
    this.baseSpeed = this.canvas.width * 0.006;
    this.speed = this.baseSpeed;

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
      this.speed = Math.min(this.speed * 1.03, this.baseSpeed * 2.0);

      const dir = isLeftPaddle ? 1 : -1;
      this.vx = Math.cos(angle) * this.speed * dir;
      this.vy = Math.sin(angle) * this.speed;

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
  draw(ctx, theme) {
    const color = theme ? theme.primary : '#fff';
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
