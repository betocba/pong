// particles.js — Particle system for trails, hits, and score effects

// Max particles to prevent memory leaks
let MAX_PARTICLES = 800;
const DEFAULT_MAX_PARTICLES = 800;
const FIREWORK_MAX_PARTICLES = 1200;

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

  // Burst — fast-moving sparks that spread radially and fade quickly
  burst(ctx, p) {
    const s = p.size * (0.5 + p.life * 0.5);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s, 0, Math.PI * 2);
    ctx.fill();
  },

  // Confetti — rotating rectangles that fall and fade
  confetti(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle || 0);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  },

  // Firework spark — bright dot with glow trail
  firework(ctx, p) {
    const s = p.size * p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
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

  // M4: Score burst — 30-50 fast radial sparks from scoring side
  emitScoreBurst(x, y, count, theme) {
    const colors = [theme.primary, theme.secondary, '#ffffff'];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 1.0 / 30, // fade in ~0.5s at 60fps
        size: 2 + Math.random() * 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: 'burst',
      });
    }
  }

  // M4: Confetti — rectangular rotating particles falling from top
  emitConfetti(canvasW, count, themeColors) {
    const colors = [...themeColors, '#ffd700', '#ffffff'];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      this.particles.push({
        x: Math.random() * canvasW,
        y: -10,
        vx: (Math.random() - 0.5) * 2,
        vy: 1 + Math.random() * 2,
        life: 1.0,
        decay: 1.0 / 120, // fade over ~2s
        size: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: 'confetti',
        angle: Math.random() * Math.PI * 2,
        angularVelocity: (Math.random() - 0.5) * 0.15,
      });
    }
  }

  // M4: Firework — shoots upward, explodes at peak into sparks
  emitFirework(x, y, theme) {
    if (this.particles.length >= MAX_PARTICLES) return;
    const colors = [theme.primary, theme.secondary, '#ffd700', '#ffffff'];
    // Launcher particle — moves upward then triggers explosion
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -(3 + Math.random() * 3),
      life: 1.0,
      decay: 1.0 / 40, // lives ~40 frames before exploding
      size: 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      type: 'firework',
      isLauncher: true,
      explodeColors: colors,
    });
  }

  // Internal: explode a launcher into sparks
  _explodeLauncher(p) {
    const SPARK_COUNT = 20;
    const colors = p.explodeColors || ['#fff'];
    for (let i = 0; i < SPARK_COUNT; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 1.0 / 40,
        size: 1.5 + Math.random() * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: 'firework',
      });
    }
  }

  // Emit 2 ghost balls that diverge from the real ball (stage 4+ visual effect)
  emitGhostBalls(x, y, vx, vy, theme, ballRadius) {
    if (this.particles.length >= MAX_PARTICLES - 2) return;

    const speed = Math.sqrt(vx * vx + vy * vy);
    const baseAngle = Math.atan2(vy, vx);
    const color = theme.primary;
    const size = ballRadius || 8;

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
    const toExplode = [];
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;

      // Confetti: apply gravity + rotation
      if (p.type === 'confetti') {
        p.vy += 0.02 * dt; // gravity
        p.angle = (p.angle || 0) + (p.angularVelocity || 0) * dt;
      }

      // Firework launcher: explode when life drops below threshold
      if (p.isLauncher && p.life <= 0.3) {
        toExplode.push({ ...p });
        p.life = 0; // kill the launcher
      }

      // Remove dead particles to prevent memory leak
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
    // Explode launchers after iteration to avoid mutation during loop
    for (const lp of toExplode) {
      this._explodeLauncher(lp);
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

  // Temporarily raise particle cap for firework cascades
  raiseParticleCap() {
    MAX_PARTICLES = FIREWORK_MAX_PARTICLES;
  }

  // Restore default particle cap
  restoreParticleCap() {
    MAX_PARTICLES = DEFAULT_MAX_PARTICLES;
  }

  // Clear all particles (on reset)
  clear() {
    this.particles.length = 0;
  }
}
