// particles.js — Particle system for trails, hits, and score effects

// Max particles to prevent memory leaks
const MAX_PARTICLES = 500;

// Ghost ball config (stage 4+ visual effect)
const GHOST_BALL_MIN_STAGE = 4;
const GHOST_DIVERGE_ANGLE = Math.PI / 18; // ±10 degrees
const GHOST_LIFETIME_FRAMES = 30;         // 0.5s at 60fps

// Particle types and their draw behaviors
const PARTICLE_DRAW = {
  // Classic white dot
  spark(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  },

  // Bioluminescent circle with glow
  bubble(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life * 0.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    // Bright inner core
    ctx.globalAlpha = p.life * 0.9;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  },

  // Fire ember — shrinks as it rises
  ember(ctx, p) {
    const s = p.size * p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  },

  // Star — small cross shape
  star(ctx, p) {
    const s = p.size * p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.fillRect(p.x - s / 2, p.y - 0.5, s, 1);
    ctx.fillRect(p.x - 0.5, p.y - s / 2, 1, s);
  },

  // Pixel block — square with occasional glitch offset
  pixel(ctx, p) {
    const s = p.size;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    // Occasional corruption: shift position randomly
    const glitch = Math.random() > 0.9 ? (Math.random() - 0.5) * 6 : 0;
    ctx.fillRect(p.x - s / 2 + glitch, p.y - s / 2, s, s);
  },

  // Ghost ball — fading circle that mimics the real ball
  ghost(ctx, p) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life * 0.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    // Bright core
    ctx.globalAlpha = p.life * 0.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
    ctx.fill();
  },
};

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  // Emit N particles at a position with given properties
  emit(count, config) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;

      const spread = config.spread || 1;
      this.particles.push({
        x: config.x + (Math.random() - 0.5) * (config.spreadX || 0),
        y: config.y + (Math.random() - 0.5) * (config.spreadY || 0),
        vx: (config.vx || 0) + (Math.random() - 0.5) * spread,
        vy: (config.vy || 0) + (Math.random() - 0.5) * spread,
        life: 1.0,
        decay: config.decay || 0.02,
        size: config.size || 3,
        color: config.color || '#fff',
        type: config.type || 'spark',
      });
    }
  }

  // Emit trail particles behind the ball each frame
  emitTrail(ball, theme) {
    const trailType = theme.trailType;
    const isFireIce = theme.name === 'Fire & Ice';

    // Choose color based on ball position for Fire & Ice theme
    let color = theme.trailColor;
    if (isFireIce) {
      color = ball.x < ball.canvas.width / 2
        ? theme.trailColor
        : theme.trailColorRight;
    }

    // 1-2 trail particles per frame
    const count = Math.random() > 0.5 ? 2 : 1;
    this.emit(count, {
      x: ball.x,
      y: ball.y,
      vx: -ball.vx * 0.02,
      vy: (Math.random() - 0.5) * 0.5,
      spread: 0.3,
      decay: 0.03,
      size: ball.radius * 0.6,
      color,
      type: trailType,
    });
  }

  // Emit burst on paddle hit
  emitPaddleHit(ball, paddle, theme) {
    const BURST_COUNT = 12;
    const dir = paddle.x < ball.canvas.width / 2 ? 1 : -1;
    this.emit(BURST_COUNT, {
      x: ball.x,
      y: ball.y,
      vx: dir * 2,
      vy: 0,
      spread: 3,
      spreadX: 4,
      spreadY: paddle.height * 0.3,
      decay: 0.04,
      size: ball.radius * 0.8,
      color: theme.primary,
      type: theme.trailType,
    });
  }

  // Emit burst on wall bounce
  emitWallBounce(ball, theme) {
    const BURST_COUNT = 8;
    this.emit(BURST_COUNT, {
      x: ball.x,
      y: ball.y,
      vx: 0,
      vy: ball.vy > 0 ? -1 : 1,
      spread: 2,
      spreadX: 10,
      decay: 0.05,
      size: ball.radius * 0.5,
      color: theme.secondary,
      type: theme.trailType,
    });
  }

  // Emit celebration on score
  emitScore(x, y, theme) {
    const BURST_COUNT = 25;
    this.emit(BURST_COUNT, {
      x,
      y,
      vx: 0,
      vy: 0,
      spread: 5,
      spreadX: 20,
      spreadY: 20,
      decay: 0.015,
      size: 5,
      color: theme.primary,
      type: theme.trailType,
    });
  }

  // Emit 2 ghost balls that diverge from the real ball (stage 4+ visual effect)
  emitGhostBalls(x, y, vx, vy, theme) {
    if (this.particles.length >= MAX_PARTICLES - 2) return;

    const speed = Math.sqrt(vx * vx + vy * vy);
    const baseAngle = Math.atan2(vy, vx);
    const color = theme.primary;
    const size = 8; // Approximate ball radius for visual

    for (const sign of [-1, 1]) {
      const angle = baseAngle + sign * GHOST_DIVERGE_ANGLE;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 1.0 / GHOST_LIFETIME_FRAMES,
        size,
        color,
        type: 'ghost',
      });
    }
  }

  // Update all particles — remove dead ones
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;

      // Remove dead particles to prevent memory leak
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  // Draw all living particles
  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const drawFn = PARTICLE_DRAW[p.type] || PARTICLE_DRAW.spark;
      drawFn(ctx, p);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Clear all particles (on reset)
  clear() {
    this.particles.length = 0;
  }
}
