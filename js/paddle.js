// paddle.js — Player and AI paddle logic

export class Paddle {
  constructor(canvas, side) {
    this.canvas = canvas;
    this.side = side; // 'left' (player) or 'right' (AI)
    this.width = Math.max(10, canvas.width * 0.012);
    this.height = Math.max(60, canvas.height * 0.15);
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
  }

  // Recalculate dimensions when canvas resizes
  resize(canvas) {
    const oldH = this.canvas.height;
    this.canvas = canvas;
    this.width = Math.max(10, canvas.width * 0.012);
    this.height = Math.max(60, canvas.height * 0.15);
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

  // AI update — tracks ball with intentional imperfection
  updateAI(dt, ball) {
    const paddleCenter = this.y + this.height / 2;
    const diff = ball.y - paddleCenter;

    // AI reaction: only moves when ball is coming toward it and past midfield
    // This slight delay makes the AI beatable
    const ballApproaching = ball.vx > 0;
    const ballPastMid = ball.x > this.canvas.width * 0.3;

    if (ballApproaching && ballPastMid) {
      // AI speed is slightly slower than ball → beatable at sharp angles
      const aiSpeed = this.speed * 0.85;
      const deadZone = this.height * 0.1; // Don't jitter on small differences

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
