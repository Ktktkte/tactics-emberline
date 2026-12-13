# Emberline Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ktktkte/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Ktktkte/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete original 2D turn-based tactics game built for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
Command the blue Emberline against the red Ember Horde on a 12×8 battlefield
of plains, forests, hills, water and ruins. Position matters: terrain gives
cover, hills extend ranged fire, and every shot shows its damage and hit
chance before you commit.

## How to play

- **Select** a unit by clicking it — blue tiles are where it can move, red
  tiles are its attack range.
- **Move** by clicking a blue tile, then **attack** by clicking an enemy inside
  the red ring. A preview shows expected damage and hit chance first.
- **Terrain matters:** forests (+15 cover, costs 2 move) and ruins (+20 cover)
  make units harder to hit, hills give ranged units +1 range, water blocks
  movement entirely.
- **Abilities (1 / 2 / 3):** Vanguard **Shield Wall** (−25 hit chance for
  attackers), Ranger **Aimed Shot** (+6 damage, +15 hit chance), Mystic
  **Ember Burst** (6 damage to every enemy in a 3×3 blast).
- **Tab** cycles your units, **Esc** deselects, **Enter** ends your turn and the
  enemy AI plays its phase. **H** shows help.
- **Win** by routing every enemy unit; **lose** if all your units fall. The
  victory screen shows turns used, allies standing and your score.

## The squads

| Side | Units |
|---|---|
| Emberline (you) | Bram & Sella (Vanguard), Kite & Wren (Ranger), Ember & Ash (Mystic) |
| Ember Horde (AI) | Ghor & Malk (Vanguard), Vex & Nyx (Ranger), Cinder & Rook (Mystic) |

The enemy AI advances on your nearest unit, attacks when in range, braces
with Shield Wall on the front line and fires Ember Bursts at clustered units.

## Screenshots

Four real renders of the game (`?shot=1`–`?shot=4`): battle start, mid-battle
with move/attack ranges and a damage preview, Ember Burst targeting, and the
victory screen.

## Run it

Serve `game/` with any static server and open `game/index.html` in a desktop
browser — no build step, no network requests, all art drawn on canvas and all
sound synthesized with WebAudio.

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Screenshot states: `?shot=1` battle start, `?shot=2` mid-battle with ranges,
`?shot=3` Ember Burst targeting, `?shot=4` victory screen.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `game/index.html`, `game/style.css` — page and HUD styling.
- `game/src/config.js` — constants, terrain types, unit classes.
- `game/src/terrain.js` — the map and movement rules.
- `game/src/units.js` — units, damage and hit-chance math.
- `game/src/state.js` — game state, turn flow, endings, screenshot presets.
- `game/src/ai.js` — the enemy phase.
- `game/src/render.js` — canvas drawing and DOM panels.
- `game/src/input.js` — mouse and keyboard controls.
- `game/src/audio.js` — WebAudio sound effects.
- `game/src/main.js` — bootstrap and game loop.
- `vendor/makefun-game.ts` — make.fun's dossier library (kit copy, unchanged).
