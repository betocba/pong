// main.js — Entry point: sets up canvas, input, and kicks off the game loop

import { Game } from './game.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';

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
function handleActivation() {
  // Init audio on first user gesture (browser requirement)
  sound.init();

  if (game.state === 'idle' || game.state === 'gameover') {
    game.start();
  }
}

document.addEventListener('click', handleActivation);
document.addEventListener('touchstart', (e) => {
  // Prevent duplicate click event on touch devices
  e.preventDefault();
  handleActivation();
}, { passive: false });

// Mouse control — player paddle tracks mouse Y
document.addEventListener('mousemove', (e) => {
  if (game.state === 'playing' || game.state === 'scored') {
    game.player.targetY = e.clientY;
  }
});

// Touch control — player paddle tracks touch Y
document.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (game.state === 'playing' || game.state === 'scored') {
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
      game.player.moveUp = true;
      game.player.targetY = null; // Keyboard overrides mouse
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      e.preventDefault();
      game.player.moveDown = true;
      game.player.targetY = null;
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

// ── Resize Handling ─────────────────────────────────────
window.addEventListener('resize', resizeCanvas);

// ── Game Loop ───────────────────────────────────────────
function loop(timestamp) {
  game.update(timestamp);
  game.draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
