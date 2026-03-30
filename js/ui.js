// ui.js — Manages screen transitions, score display, pause menu, settings, and accessibility

import { getDifficulty, setDifficulty, getSfxVolume, setSfxVolume, getStats } from './settings.js';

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
    // Existing elements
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

    // M5: Pause menu elements
    this.pauseMenu = document.getElementById('pause-menu');
    this.settingsPanel = document.getElementById('settings-panel');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestart = document.getElementById('btn-restart');
    this.btnSettings = document.getElementById('btn-settings');
    this.btnSettingsBack = document.getElementById('btn-settings-back');
    this.volumeSlider = document.getElementById('volume-slider');
    this.volumeValue = document.getElementById('volume-value');

    // M5: Credits
    this.creditsOverlay = document.getElementById('credits-overlay');
    this.creditsBtn = document.getElementById('credits-btn');

    // M5: Best streak display
    this.bestStreakEl = document.getElementById('best-streak');

    // M5: Touch indicator
    this.touchIndicator = document.getElementById('touch-indicator');

    // M5: Aria live region
    this.ariaStatus = document.getElementById('aria-status');

    // Initialize UI state
    this._initDifficultyButtons();
    this._initVolumeSlider();
    this._initCredits();
    this._initMobileIndicator();
    this._showBestStreak();
  }

  // ── Difficulty Buttons ────────────────────────────────

  _initDifficultyButtons() {
    const current = getDifficulty();
    // Select all difficulty buttons (start screen + settings panel)
    const allBtns = document.querySelectorAll('.diff-btn');
    allBtns.forEach(btn => {
      if (btn.dataset.diff === current) {
        btn.classList.add('selected');
      } else {
        btn.classList.remove('selected');
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const diff = btn.dataset.diff;
        setDifficulty(diff);
        // Update all difficulty buttons across all selectors
        document.querySelectorAll('.diff-btn').forEach(b => {
          b.classList.toggle('selected', b.dataset.diff === diff);
        });
      });
    });
  }

  // ── Volume Slider ─────────────────────────────────────

  _initVolumeSlider() {
    if (!this.volumeSlider) return;
    const vol = getSfxVolume();
    this.volumeSlider.value = vol;
    if (this.volumeValue) this.volumeValue.textContent = vol;

    this.volumeSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      setSfxVolume(val);
      if (this.volumeValue) this.volumeValue.textContent = val;
      // Notify sound system in real time (game.sound.setVolume called from main.js listener)
      this.volumeSlider.dispatchEvent(new CustomEvent('volumechange', { detail: val, bubbles: true }));
    });
  }

  // ── Credits ───────────────────────────────────────────

  _initCredits() {
    if (this.creditsBtn) {
      this.creditsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.showCredits();
      });
    }
    if (this.creditsOverlay) {
      this.creditsOverlay.addEventListener('click', () => {
        this.hideCredits();
      });
    }
  }

  showCredits() {
    if (this.creditsOverlay) {
      this.creditsOverlay.classList.add('active');
    }
  }

  hideCredits() {
    if (this.creditsOverlay) {
      this.creditsOverlay.classList.remove('active');
    }
  }

  // ── Mobile Touch Indicator ────────────────────────────

  _initMobileIndicator() {
    if ('ontouchstart' in window && this.touchIndicator) {
      this.touchIndicator.classList.add('visible');
      const handler = () => {
        document.body.classList.add('touched');
        document.removeEventListener('touchmove', handler);
      };
      document.addEventListener('touchmove', handler, { once: true });
    }
  }

  // ── Best Streak ───────────────────────────────────────

  _showBestStreak() {
    if (!this.bestStreakEl) return;
    const stats = getStats();
    if (stats.bestStreak > 0) {
      this.bestStreakEl.textContent = `Best: ${stats.bestStreak} stage${stats.bestStreak === 1 ? '' : 's'}`;
    } else {
      this.bestStreakEl.textContent = '';
    }
  }

  refreshBestStreak() {
    this._showBestStreak();
  }

  // ── Aria Announcements ────────────────────────────────

  announce(text) {
    if (this.ariaStatus) {
      this.ariaStatus.textContent = text;
    }
  }

  // ── Screen Management ─────────────────────────────────

  // Show only the specified screen, hide all others
  showScreen(name) {
    this.startScreen.classList.remove('active');
    this.hud.classList.remove('active');
    this.gameoverScreen.classList.remove('active');
    this.pauseMenu.classList.remove('active');

    // Always hide settings sub-panel when switching screens
    if (this.settingsPanel) this.settingsPanel.classList.remove('open');

    switch (name) {
      case 'start':
        this.startScreen.classList.add('active');
        this._showBestStreak();
        break;
      case 'playing':
        this.hud.classList.add('active');
        break;
      case 'gameover':
        this.gameoverScreen.classList.add('active');
        this.hud.classList.add('active'); // Keep scores visible
        break;
      case 'paused':
        this.pauseMenu.classList.add('active');
        this.hud.classList.add('active');
        break;
    }
  }

  // ── Pause Menu ────────────────────────────────────────

  showPause() {
    this.showScreen('paused');
  }

  hidePause() {
    this.pauseMenu.classList.remove('active');
    if (this.settingsPanel) this.settingsPanel.classList.remove('open');
    this.hud.classList.add('active');
  }

  showSettingsPanel() {
    if (this.settingsPanel) {
      // Hide pause buttons, show settings
      const btns = this.pauseMenu.querySelector('.pause-buttons');
      const title = this.pauseMenu.querySelector('.pause-title');
      if (btns) btns.style.display = 'none';
      if (title) title.style.display = 'none';
      this.settingsPanel.classList.add('open');
    }
  }

  hideSettingsPanel() {
    if (this.settingsPanel) {
      this.settingsPanel.classList.remove('open');
      const btns = this.pauseMenu.querySelector('.pause-buttons');
      const title = this.pauseMenu.querySelector('.pause-title');
      if (btns) btns.style.display = '';
      if (title) title.style.display = '';
    }
  }

  // ── Score & Stage ─────────────────────────────────────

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

  // ── Toast & Overlay ───────────────────────────────────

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
  showOverlay(text, color = '#fff', duration = 1500, animClass = 'overlay-show') {
    if (!this.overlayEl) return;
    clearTimeout(this._overlayTimer);
    this.overlayEl.textContent = text;
    this.overlayEl.style.color = color;
    this.overlayEl.style.animationDuration = `${duration}ms`;
    this.overlayEl.classList.remove('overlay-show', 'champion-slide');
    void this.overlayEl.offsetWidth;
    this.overlayEl.classList.add(animClass);
    this._overlayTimer = setTimeout(() => {
      this.overlayEl.classList.remove('overlay-show', 'champion-slide');
    }, duration);
  }

  // Brief zoom pulse on the canvas element (scale 1 -> 1.03 -> 1 over 0.3s)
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
