// ui.js — Manages screen transitions, score display, and stage indicator

const THEME_NAMES = [
  '', // 0 unused
  'Classic Arcade',
  'Neon City',
  'Deep Ocean',
  'Fire & Ice',
  'Cosmos',
  'Glitch Matrix',
];

export class UI {
  constructor() {
    this.startScreen = document.getElementById('start-screen');
    this.hud = document.getElementById('hud');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.playerScoreEl = document.getElementById('player-score');
    this.aiScoreEl = document.getElementById('ai-score');
    this.gameoverTitle = document.getElementById('gameover-title');
    this.gameoverSubtitle = document.getElementById('gameover-subtitle');
    this.stageEl = document.getElementById('stage-indicator');
    this.toastEl = document.getElementById('toast');
    this.overlayEl = document.getElementById('canvas-overlay');
    this.canvasEl = document.getElementById('gameCanvas');
    this._toastTimer = null;
    this._overlayTimer = null;
  }

  // Show only the specified screen, hide all others
  showScreen(name) {
    this.startScreen.classList.remove('active');
    this.hud.classList.remove('active');
    this.gameoverScreen.classList.remove('active');

    switch (name) {
      case 'start':
        this.startScreen.classList.add('active');
        break;
      case 'playing':
        this.hud.classList.add('active');
        break;
      case 'gameover':
        this.gameoverScreen.classList.add('active');
        this.hud.classList.add('active'); // Keep scores visible
        break;
    }
  }

  updateScore(playerScore, aiScore) {
    this.playerScoreEl.textContent = playerScore;
    this.aiScoreEl.textContent = aiScore;
  }

  // Update stage indicator text
  updateStage(stage) {
    if (!this.stageEl) return;
    const name = THEME_NAMES[stage] || '';
    this.stageEl.textContent = `Stage ${stage} — ${name}`;
    // Flash the stage indicator briefly
    this.stageEl.classList.remove('stage-flash');
    // Force reflow to restart animation
    void this.stageEl.offsetWidth;
    this.stageEl.classList.add('stage-flash');
  }

  // Show a CSS toast notification (slides down from top, fades out)
  showToast(text, duration = 1200) {
    if (!this.toastEl) return;
    clearTimeout(this._toastTimer);
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('toast-show');
    void this.toastEl.offsetWidth; // force reflow
    this.toastEl.classList.add('toast-show');
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('toast-show');
    }, duration);
  }

  // Show a canvas overlay text (e.g. STAGE CLEAR!, STAGE LOST) that fades out
  showOverlay(text, color = '#fff', duration = 1500) {
    if (!this.overlayEl) return;
    clearTimeout(this._overlayTimer);
    this.overlayEl.textContent = text;
    this.overlayEl.style.color = color;
    this.overlayEl.style.animationDuration = `${duration}ms`;
    this.overlayEl.classList.remove('overlay-show');
    void this.overlayEl.offsetWidth;
    this.overlayEl.classList.add('overlay-show');
    this._overlayTimer = setTimeout(() => {
      this.overlayEl.classList.remove('overlay-show');
    }, duration);
  }

  // Brief zoom pulse on the canvas element (scale 1 → 1.03 → 1 over 0.3s)
  pulseCanvas() {
    if (!this.canvasEl) return;
    this.canvasEl.classList.remove('canvas-pulse');
    void this.canvasEl.offsetWidth;
    this.canvasEl.classList.add('canvas-pulse');
  }

  // Show rally count text
  showRallyText(count) {
    this.showToast(`${count} RALLY!`, 800);
  }

  showGameOver(playerWon, stage = 1, isFinalWin = false) {
    if (isFinalWin) {
      this.gameoverTitle.textContent = 'CHAMPION!';
      this.gameoverSubtitle.textContent = 'All 6 stages conquered!';
    } else if (playerWon) {
      this.gameoverTitle.textContent = 'YOU WIN!';
      this.gameoverSubtitle.textContent = `Stage ${stage} Complete`;
    } else {
      this.gameoverTitle.textContent = 'GAME OVER';
      this.gameoverSubtitle.textContent = `Defeated on Stage ${stage}`;
    }
    this.showScreen('gameover');
  }
}
