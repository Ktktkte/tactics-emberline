// state.js — Emberline Tactics: the whole game state and the turn rules.
// One clear job: create state, run player/enemy phases, and decide the ending.

import { SCORE_PER_SURVIVOR, SCORE_BASE, SCORE_PER_TURN } from "./config.js";
import { buildGrid } from "./terrain.js";
import { startingSquads, aliveUnits } from "./units.js";

export function createGame() {
  return {
    grid: buildGrid(),
    units: startingSquads(),
    turn: 1,
    phase: "player",          // "player" | "enemy" | "over"
    selectedId: null,
    hovered: null,            // { x, y } tile under the cursor
    targeting: null,          // "burst" while the Mystic picks a blast centre
    log: [],
    result: null,             // "victory" | "defeat" once the map ends
    score: 0,
    banner: "Defeat the Ember Horde — rout every enemy unit.",
    rngSeed: 123456789,
  };
}

// Small deterministic RNG (mulberry32) so screenshot states play out the same.
export function nextRoll(state) {
  state.rngSeed = (state.rngSeed + 0x6D2B79F5) | 0;
  let t = state.rngSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % 100;
}

export function logLine(state, text) {
  state.log.unshift(text);
  if (state.log.length > 40) state.log.length = 40;
}

export function selectedUnit(state) {
  return state.units.find((u) => u.id === state.selectedId && u.hp > 0) || null;
}

export function checkEnd(state) {
  if (aliveUnits(state.units, "enemy").length === 0) {
    state.result = "victory";
    state.phase = "over";
    const survivors = aliveUnits(state.units, "ally").length;
    state.score = survivors * SCORE_PER_SURVIVOR
      + Math.max(0, SCORE_BASE - (state.turn - 1) * SCORE_PER_TURN);
    logLine(state, `Victory! ${survivors} allies standing. Score ${state.score}.`);
  } else if (aliveUnits(state.units, "ally").length === 0) {
    state.result = "defeat";
    state.phase = "over";
    logLine(state, "Defeat — the Emberline has fallen.");
  }
  return state.result;
}

// End the player phase: refresh allies, hand the board to the enemy AI.
export function endPlayerTurn(state) {
  if (state.phase !== "player") return;
  state.selectedId = null;
  state.targeting = null;
  state.phase = "enemy";
  logLine(state, `— Turn ${state.turn}: enemy phase —`);
}

// Start a fresh player turn after the enemy phase resolves.
export function startPlayerTurn(state) {
  state.turn += 1;
  state.phase = "player";
  for (const u of state.units) {
    if (u.side !== "ally" || u.hp <= 0) continue;
    u.hasMoved = false;
    u.hasActed = false;
    u.braced = false;
    if (u.cooldown > 0) u.cooldown -= 1;
  }
  logLine(state, `— Turn ${state.turn}: your move —`);
}

export function allAlliesDone(state) {
  return aliveUnits(state.units, "ally").every((u) => u.hasMoved && u.hasActed);
}

// --- Screenshot presets (?shot=1..4). Fixed states, no randomness. ---

export function applyShotPreset(state, shot) {
  if (shot === 1) return; // fresh start, as created
  const byName = (n) => state.units.find((u) => u.name === n);
  if (shot === 2) {
    // Mid-battle: two enemies down, Kite selected with ranges shown.
    byName("Vex").hp = 0; byName("Rook").hp = 0;
    byName("Kite").x = 4; byName("Kite").y = 3;
    byName("Bram").x = 4; byName("Bram").y = 2; byName("Bram").hp = 26;
    byName("Ghor").x = 7; byName("Ghor").y = 3; byName("Ghor").hp = 18;
    byName("Malk").x = 8; byName("Malk").y = 5;
    byName("Cinder").x = 8; byName("Cinder").y = 4;
    byName("Ember").x = 3; byName("Ember").y = 4;
    state.turn = 3;
    state.selectedId = byName("Kite").id;
    state.hovered = { x: 7, y: 3 };
    logLine(state, "Kite looses an arrow — 8 damage to Ghor (hit, 85%).");
    logLine(state, "Ghor closes in through the ruins (+20 cover).");
    logLine(state, "— Turn 3: your move —");
  } else if (shot === 3) {
    // Ability moment: Ember the Mystic is targeting an Ember Burst.
    byName("Vex").hp = 0;
    byName("Ember").x = 6; byName("Ember").y = 3;
    byName("Ghor").x = 8; byName("Ghor").y = 3; byName("Ghor").hp = 20;
    byName("Cinder").x = 9; byName("Cinder").y = 4; byName("Cinder").hp = 14;
    byName("Malk").x = 9; byName("Malk").y = 2;
    byName("Bram").x = 5; byName("Bram").y = 3; byName("Bram").hp = 22;
    byName("Kite").x = 5; byName("Kite").y = 5;
    state.turn = 4;
    state.selectedId = byName("Ember").id;
    state.targeting = "burst";
    state.hovered = { x: 8, y: 3 };
    logLine(state, "Ember channels Ember Burst — pick a 3x3 blast centre.");
    logLine(state, "Bram holds the ruins line (+20 cover).");
    logLine(state, "— Turn 4: your move —");
  } else if (shot === 4) {
    // Victory: every enemy defeated, the end screen up.
    for (const u of state.units) if (u.side === "enemy") u.hp = 0;
    byName("Bram").hp = 18; byName("Sella").hp = 30;
    state.turn = 6;
    state.result = "victory";
    state.phase = "over";
    state.score = 940;
    logLine(state, "Victory! 6 allies standing. Score 940.");
    logLine(state, "Ember's burst scatters the last of the horde.");
  }
}
