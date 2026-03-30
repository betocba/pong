// main.js — Entry point: sets up canvas, input, and kicks off the game loop

import { Game } from './game.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { getSfxVolume } from './settings.js';

// ── Canvas Setup ────────────────────────────────────────
const canvas = document.getElementById('gameCanvas');

function resizeCanvas() {
  // Canvas dimensions match CSS layout size — CSS handles display scaling
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  if (game) game.resize();
}

// ── Initialize ──────────────────────────────────────────
const sound = new Sound();
const ui = new UI();

// Size canvas before creating game objects so they get correct dimensions
resizeCanvas();
const game = new Game(canvas, sound, ui);

// Show start screen
ui.showScreen('start');

// ── Input Handling ──────────────────────────────────────

// Click/tap to start or restart
function handleActivation(e) {
  // Don't start game if clicking inside pause menu, credits, or settings
  if (e && e.target.closest('#pause-menu')) return;
  if (e && e.target.closest('#credits-overlay')) return;

  // Init audio on first user gesture (browser requirement)
  sound.init();

  if (game.state === 'idle' || game.state === 'gameover') {
    game.start();
  }
}

document.addEventListener('click', handleActivation);
document.addEventListener('touchstart', (e) => {
  // Don't start if tapping UI buttons
  if (e.target.closest('#pause-menu') || e.target.closest('#credits-overlay')) return;
  if (e.target.closest('.diff-btn') || e.target.closest('.credits-link')) return;

  // Prevent duplicate click event on touch devices
  e.preventDefault();
  handleActivation(e);
}, { passive: false });

// Mouse control — player paddle tracks mouse Y
document.addEventListener('mousemove', (e) => {
  if ((game.state === 'playing' || game.state === 'scored') && !game.paused) {
    game.player.targetY = e.clientY;
  }
});

// Touch control — player paddle tracks touch Y
document.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if ((game.state === 'playing' || game.state === 'scored') && !game.paused) {
    game.player.targetY = e.touches[0].clientY;
  }
}, { passive: false });

// Keyboard control
document.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      e.preventDefault();
      if (!game.paused) {
        game.player.moveUp = true;
        game.player.targetY = null; // Keyboard overrides mouse
      }
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      e.preventDefault();
      if (!game.paused) {
        game.player.moveDown = true;
        game.player.targetY = null;
      }
      break;
    case 'Escape':
    case 'p':
    case 'P':
      e.preventDefault();
      if (game.state === 'playing' || game.state === 'scored' || game.paused) {
        // If settings panel is open, close it first
        if (game.paused && ui.settingsPanel && ui.settingsPanel.classList.contains('open')) {
          ui.hideSettingsPanel();
        } else {
          game.togglePause();
        }
      }
      break;
  }
});

document.addEventListener('keyup', (e) => {
  switch (e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      game.player.moveUp = false;
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      game.player.moveDown = false;
      break;
  }
});

// ── Pause Menu Buttons ──────────────────────────────────

ui.btnResume.addEventListener('click', (e) => {
  e.stopPropagation();
  game.unpause();
});

ui.btnRestart.addEventListener('click', (e) => {
  e.stopPropagation();
  game.restart();
});

ui.btnSettings.addEventListener('click', (e) => {
  e.stopPropagation();
  ui.showSettingsPanel();
});

ui.btnSettingsBack.addEventListener('click', (e) => {
  e.stopPropagation();
  ui.hideSettingsPanel();
});

// ── Volume change listener — update sound in real time ──
document.addEventListener('volumechange', (e) => {
  sound.setVolume(e.detail);
});

// Also sync volume slider when opening settings
const volumeSlider = document.getElementById('volume-slider');
if (volumeSlider) {
  volumeSlider.addEventListener('input', () => {
    const val = parseInt(volumeSlider.value, 10);
    sound.setVolume(val);
  });
}

// ── Resize Handling ─────────────────────────────────────
window.addEventListener('resize', resizeCanvas);

// ── Game Loop ───────────────────────────────────────────
function loop(timestamp) {
  game.update(timestamp);
  game.draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
