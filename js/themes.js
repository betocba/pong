// themes.js — Theme definitions and background rendering for each stage

const THEME_DEFS = [
  // Stage 1: Classic Arcade
  {
    name: 'Classic Arcade',
    bg: '#000000',
    primary: '#ffffff',
    secondary: '#aaaaaa',
    trailType: 'spark',
    trailColor: '#ffffff',
    waveType: 'square',
  },
  // Stage 2: Neon City
  {
    name: 'Neon City',
    bg: '#0d0020',
    primary: '#ff00ff',
    secondary: '#00ffff',
    trailType: 'spark',
    trailColor: '#00ffff',
    waveType: 'sine',
  },
  // Stage 3: Deep Ocean
  {
    name: 'Deep Ocean',
    bg: '#001830',
    primary: '#00d4ff',
    secondary: '#0066cc',
    trailType: 'bubble',
    trailColor: '#00d4ff',
    waveType: 'triangle',
  },
  // Stage 4: Fire & Ice
  {
    name: 'Fire & Ice',
    bg: '#0a0a0a',
    primary: '#ff4400',        // Left/player side
    primaryRight: '#00aaff',   // Right/AI side
    secondary: '#ff4400',
    trailType: 'ember',
    trailColor: '#ff4400',
    trailColorRight: '#00aaff',
    waveType: 'sawtooth',
  },
  // Stage 5: Cosmos
  {
    name: 'Cosmos',
    bg: '#000010',
    primary: '#c084fc',
    secondary: '#fbbf24',
    trailType: 'star',
    trailColor: '#c084fc',
    waveType: 'sine',
  },
  // Stage 6: Glitch Matrix
  {
    name: 'Glitch Matrix',
    bg: '#000000',
    primary: '#00ff41',
    secondary: '#003b00',
    trailType: 'pixel',
    trailColor: '#00ff41',
    waveType: 'square',
  },
];

// Pre-generated starfield positions (created once per theme apply)
let starfield = null;
// Matrix columns state for stage 6
let matrixColumns = null;

export class ThemeManager {
  constructor() {
    this.currentStage = 1;
    // Transition state
    this.transitioning = false;
    this.transitionFrame = 0;
    this.oldStage = 1;
    this.newStage = 1;
  }

  // Public entry point for switching themes — sets stage and initializes background
  applyTheme(stage) {
    this.currentStage = stage;
    this._initThemeBackground(stage);
  }

  // Returns theme config for a given stage (1-indexed)
  getCurrentTheme(stage) {
    const idx = Math.max(0, Math.min(stage - 1, THEME_DEFS.length - 1));
    return THEME_DEFS[idx];
  }

  // Trigger a theme transition from old stage to new stage
  startTransition(oldStage, newStage) {
    this.transitioning = true;
    this.transitionFrame = 0;
    this.oldStage = oldStage;
    this.newStage = newStage;
  }

  // Update transition state each frame, returns true while transitioning
  updateTransition() {
    if (!this.transitioning) return false;
    this.transitionFrame++;
    const FLASH_FRAMES = 2;
    const FADE_FRAMES = 30;
    if (this.transitionFrame > FLASH_FRAMES + FADE_FRAMES) {
      this.transitioning = false;
      this.currentStage = this.newStage;
      // Regenerate background elements for new theme
      this._initThemeBackground(this.newStage);
    }
    return true;
  }

  // Draw the themed background (includes transition handling)
  // Optional overrideStage for champion mode rapid cycling
  drawBackground(ctx, canvas, overrideStage) {
    if (overrideStage) {
      this._drawThemeBg(ctx, canvas, overrideStage, 1.0);
      return;
    }
    if (this.transitioning) {
      this._drawTransition(ctx, canvas);
      return;
    }
    this._drawThemeBg(ctx, canvas, this.currentStage, 1.0);
  }

  // Initialize background elements when a theme is first applied
  // Guards against regenerating arrays that were lazily created during crossfade
  _initThemeBackground(stage) {
    if (stage === 5 && (!starfield || starfield.length === 0)) {
      // Generate 200 random starfield positions
      starfield = [];
      for (let i = 0; i < 200; i++) {
        starfield.push({
          x: Math.random(),
          y: Math.random(),
          size: Math.random() * 2 + 0.5,
          brightness: Math.random() * 0.6 + 0.4,
        });
      }
    }
    if (stage === 6 && (!matrixColumns || matrixColumns.length === 0)) {
      // Initialize ~20 matrix columns
      const COLUMN_COUNT = 20;
      matrixColumns = [];
      for (let i = 0; i < COLUMN_COUNT; i++) {
        matrixColumns.push({
          x: Math.random(),
          y: Math.random(),
          speed: Math.random() * 0.01 + 0.005,
          chars: Array.from({ length: 15 }, () => String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96))),
        });
      }
    }
  }

  // Draw transition effect: white flash then crossfade
  _drawTransition(ctx, canvas) {
    const FLASH_FRAMES = 2;
    const FADE_FRAMES = 30;
    const frame = this.transitionFrame;

    if (frame <= FLASH_FRAMES) {
      // White flash
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      // Crossfade: old theme fading out, new theme fading in
      const progress = (frame - FLASH_FRAMES) / FADE_FRAMES;
      this._drawThemeBg(ctx, canvas, this.oldStage, 1.0 - progress);
      this._drawThemeBg(ctx, canvas, this.newStage, progress);
    }
  }

  // Draw a single theme's background at given opacity
  _drawThemeBg(ctx, canvas, stage, alpha) {
    const w = canvas.width;
    const h = canvas.height;
    const theme = this.getCurrentTheme(stage);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Base fill
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    switch (stage) {
      case 1: this._drawClassicBg(ctx, w, h); break;
      case 2: this._drawNeonBg(ctx, w, h); break;
      case 3: this._drawOceanBg(ctx, w, h); break;
      case 4: this._drawFireIceBg(ctx, w, h); break;
      case 5: this._drawCosmosBg(ctx, w, h); break;
      case 6: this._drawMatrixBg(ctx, w, h); break;
    }

    ctx.restore();
  }

  // Stage 1: Subtle scanline overlay — horizontal lines every 4px at 5% alpha
  _drawClassicBg(ctx, w, h) {
    const SCANLINE_GAP = 4;
    const SCANLINE_ALPHA = 0.05;
    ctx.fillStyle = `rgba(255, 255, 255, ${SCANLINE_ALPHA})`;
    for (let y = 0; y < h; y += SCANLINE_GAP) {
      ctx.fillRect(0, y, w, 1);
    }
  }

  // Stage 2: Dark purple gradient + occasional vertical neon streak
  _drawNeonBg(ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0d0020');
    grad.addColorStop(1, '#1a0040');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Random neon streaks (3-5 per frame, drawn randomly so they flicker)
    const STREAK_COUNT = 4;
    for (let i = 0; i < STREAK_COUNT; i++) {
      if (Math.random() > 0.3) continue; // Only ~70% chance each streak appears
      const sx = Math.random() * w;
      const streakH = Math.random() * h * 0.4 + h * 0.1;
      const sy = Math.random() * (h - streakH);
      ctx.fillStyle = Math.random() > 0.5
        ? 'rgba(255, 0, 255, 0.03)'
        : 'rgba(0, 255, 255, 0.03)';
      ctx.fillRect(sx, sy, 2, streakH);
    }
  }

  // Stage 3: Deep blue gradient + subtle wave pattern at bottom
  _drawOceanBg(ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#001830');
    grad.addColorStop(1, '#002850');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Wave pattern at bottom third
    const WAVE_ALPHA = 0.06;
    const waveY = h * 0.7;
    ctx.strokeStyle = `rgba(0, 212, 255, ${WAVE_ALPHA})`;
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 5; row++) {
      ctx.beginPath();
      const baseY = waveY + row * 20;
      // Use a time-independent pattern so it doesn't flicker
      for (let x = 0; x <= w; x += 4) {
        const y = baseY + Math.sin(x * 0.02 + row * 1.5) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // Stage 4: Split gradient — left orange-red, right blue
  _drawFireIceBg(ctx, w, h) {
    // Left half: fire gradient
    const fireGrad = ctx.createLinearGradient(0, 0, w / 2, 0);
    fireGrad.addColorStop(0, '#1a0800');
    fireGrad.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = fireGrad;
    ctx.fillRect(0, 0, w / 2, h);

    // Right half: ice gradient
    const iceGrad = ctx.createLinearGradient(w / 2, 0, w, 0);
    iceGrad.addColorStop(0, '#0a0a0a');
    iceGrad.addColorStop(1, '#001020');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(w / 2, 0, w / 2, h);
  }

  // Stage 5: Procedural starfield — 200 random white dots
  _drawCosmosBg(ctx, w, h) {
    if (!starfield) this._initThemeBackground(5);
    for (const star of starfield) {
      ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
      ctx.fillRect(star.x * w, star.y * h, star.size, star.size);
    }
  }

  // Stage 6: Green matrix-style falling characters
  _drawMatrixBg(ctx, w, h) {
    if (!matrixColumns) this._initThemeBackground(6);
    const CHAR_SIZE = Math.max(10, h * 0.018);
    ctx.font = `${CHAR_SIZE}px monospace`;

    for (const col of matrixColumns) {
      // Advance column position downward
      col.y += col.speed;
      if (col.y > 1.5) col.y = -0.5;

      const cx = col.x * w;
      for (let i = 0; i < col.chars.length; i++) {
        const cy = (col.y + i * CHAR_SIZE / h) * h;
        if (cy < 0 || cy > h) continue;
        // Fade from bright to dim down the column
        const fade = 1.0 - (i / col.chars.length);
        ctx.fillStyle = `rgba(0, 255, 65, ${fade * 0.15})`;
        ctx.fillText(col.chars[i], cx, cy);
      }
      // Randomly mutate one character per frame
      const mutIdx = Math.floor(Math.random() * col.chars.length);
      col.chars[mutIdx] = String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96));
    }
  }
}
