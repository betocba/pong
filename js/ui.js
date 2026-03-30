// ui.js — Manages screen transitions and score display

export class UI {
  constructor() {
    this.startScreen = document.getElementById('start-screen');
    this.hud = document.getElementById('hud');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.playerScoreEl = document.getElementById('player-score');
    this.aiScoreEl = document.getElementById('ai-score');
    this.gameoverTitle = document.getElementById('gameover-title');
    this.gameoverSubtitle = document.getElementById('gameover-subtitle');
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

  showGameOver(playerWon) {
    this.gameoverTitle.textContent = playerWon ? 'YOU WIN!' : 'GAME OVER';
    this.gameoverSubtitle.textContent = playerWon ? 'Stage Complete' : 'Try Again?';
    this.showScreen('gameover');
  }
}
