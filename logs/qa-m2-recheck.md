# QA Recheck — Milestone 2: Themes Engine + Particle System

**Date:** 2026-03-30
**Revision:** Recheck after fix commit `bafae22`
**Result:** FAIL (1 of 2 bugs not fully resolved)

---

## Bug #1: Missing applyTheme() public method

| Check | Status |
|---|---|
| `applyTheme(stage)` exists as public method on ThemeManager | PASS — `themes.js:84-87` |
| `game.js` calls `applyTheme()` instead of `_initThemeBackground()` | **FAIL** — `game.js:78` still calls `this.themeManager._initThemeBackground(1)` directly |

### Detail

`applyTheme()` was added correctly — it sets `currentStage` and delegates to `_initThemeBackground()`. However, `game.js:78` in the `start()` method was not updated to use it:

```js
// game.js:77-78 (current)
this.themeManager.currentStage = 1;
this.themeManager._initThemeBackground(1);

// Expected
this.themeManager.applyTheme(1);
```

Lines 77-78 duplicate the two operations that `applyTheme()` encapsulates, and directly access a private method. This defeats the purpose of the fix.

Additionally, `updateTransition()` at `themes.js:113` calls `_initThemeBackground()` internally — this is acceptable since it is a private-to-private call within ThemeManager.

---

## Bug #2: Starfield / matrix pop at transition end

| Check | Status |
|---|---|
| `_initThemeBackground()` guards starfield array | PASS — `themes.js:130`: `(!starfield \|\| starfield.length === 0)` |
| `_initThemeBackground()` guards matrixColumns array | PASS — `themes.js:142`: `(!matrixColumns \|\| matrixColumns.length === 0)` |
| Lazy init in `_drawCosmosBg` creates on first draw | PASS — `themes.js:277`: `if (!starfield) this._initThemeBackground(5)` |
| Lazy init in `_drawMatrixBg` creates on first draw | PASS — `themes.js:286`: `if (!matrixColumns) this._initThemeBackground(6)` |
| No regeneration pop during crossfade | PASS — arrays survive transition because guard prevents overwrite |

---

## Syntax & Other Issues

- No JS syntax errors detected.
- No new issues introduced by the fixes.
- Module exports/imports are consistent.

---

## Action Required

Replace `game.js:77-78` with a single `this.themeManager.applyTheme(1)` call to complete Bug #1 fix.

---

## Verdict

**M2 Status: FAIL** — Bug #2 is fully resolved, Bug #1 is partially resolved (public method exists but game.js does not use it).
