// settings.js — Persistent settings via localStorage (difficulty, volume, stats)

const STORAGE_KEY_DIFFICULTY = 'pong_difficulty';
const STORAGE_KEY_VOLUME = 'pong_sfx_volume';
const STORAGE_KEY_STATS = 'pong_stats';

const DEFAULT_DIFFICULTY = 'medium';
const DEFAULT_VOLUME = 80;
const MAX_VOLUME = 100;

// Difficulty multipliers applied to AI config
const DIFFICULTY_MULTIPLIERS = {
  easy:   { speedFactor: 0.75, reactionDelayOffset: 0 },
  medium: { speedFactor: 1.0,  reactionDelayOffset: 0 },
  hard:   { speedFactor: 1.15, reactionDelayOffset: -1 },
};

// ── Difficulty ──────────────────────────────────────────

export function getDifficulty() {
  try {
    const val = localStorage.getItem(STORAGE_KEY_DIFFICULTY);
    if (val && DIFFICULTY_MULTIPLIERS[val]) return val;
  } catch (_) { /* storage unavailable */ }
  return DEFAULT_DIFFICULTY;
}

export function setDifficulty(val) {
  try {
    if (DIFFICULTY_MULTIPLIERS[val]) {
      localStorage.setItem(STORAGE_KEY_DIFFICULTY, val);
    }
  } catch (_) { /* storage unavailable */ }
}

export function getDifficultyMultiplier() {
  const diff = getDifficulty();
  return DIFFICULTY_MULTIPLIERS[diff] || DIFFICULTY_MULTIPLIERS.medium;
}

// ── SFX Volume ──────────────────────────────────────────

export function getSfxVolume() {
  try {
    const val = parseInt(localStorage.getItem(STORAGE_KEY_VOLUME), 10);
    if (!isNaN(val) && val >= 0 && val <= MAX_VOLUME) return val;
  } catch (_) { /* storage unavailable */ }
  return DEFAULT_VOLUME;
}

export function setSfxVolume(val) {
  try {
    const clamped = Math.max(0, Math.min(MAX_VOLUME, Math.round(val)));
    localStorage.setItem(STORAGE_KEY_VOLUME, String(clamped));
  } catch (_) { /* storage unavailable */ }
}

// ── Stats (bestStreak, gamesPlayed) ─────────────────────

function _getStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STATS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestStreak: parsed.bestStreak || 0,
        gamesPlayed: parsed.gamesPlayed || 0,
      };
    }
  } catch (_) { /* storage unavailable or corrupt */ }
  return { bestStreak: 0, gamesPlayed: 0 };
}

function _saveStats(stats) {
  try {
    localStorage.setItem(STORAGE_KEY_STATS, JSON.stringify(stats));
  } catch (_) { /* storage unavailable */ }
}

export function getStats() {
  return _getStats();
}

export function recordGameEnd(stagesCleared) {
  const stats = _getStats();
  stats.gamesPlayed++;
  if (stagesCleared > stats.bestStreak) {
    stats.bestStreak = stagesCleared;
  }
  _saveStats(stats);
  return stats;
}
