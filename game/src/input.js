// input.js — Emberline Tactics: mouse and keyboard controls.
// One clear job: turn clicks and keys into game actions.

import { TILE } from "./config.js";
import { CLASSES } from "./config.js";
import { reachableTiles, manhattan } from "./terrain.js";
import {
  unitAt, inAttackRange, resolveAttack, emberBurst,
} from "./units.js";
import { nextRoll, logLine, selectedUnit, checkEnd } from "./state.js";
import { sfx } from "./audio.js";

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * canvas.width / TILE);
  const y = Math.floor((event.clientY - rect.top) / rect.height * canvas.height / TILE);
  return { x, y };
}

// Click handling: select / move / attack / burst, in that priority.
export function handleTileClick(state, x, y, refresh) {
  if (state.phase !== "player" || state.result) return;
  const clicked = unitAt(state.units, x, y);

  // Burst targeting: any tile click blasts the 3x3 around it.
  if (state.targeting === "burst") {
    const caster = selectedUnit(state);
    if (caster) {
      const victims = emberBurst(state.units, caster, x, y);
      sfx.ability();
      logLine(state, `${caster.name} casts Ember Burst — ${victims.length} enem${victims.length === 1 ? "y" : "ies"} hit for 6.`);
      state.targeting = null;
      state.selectedId = null;
      checkEnd(state);
      refresh();
    }
    return;
  }

  // Click an enemy in range: attack with a damage preview already shown.
  const sel = selectedUnit(state);
  if (sel && clicked && clicked.side === "enemy" && !sel.hasActed && inAttackRange(state.grid, sel, clicked)) {
    const roll = nextRoll(state);
    const res = resolveAttack(state.grid, sel, clicked, roll);
    if (res.hit) {
      sfx.hit();
      logLine(state, `${sel.name} hits ${clicked.name} for ${res.damage} (${res.chance}% to hit).`);
    } else {
      sfx.miss();
      const why = res.mods.length ? ` — ${res.mods.join(", ")}` : "";
      logLine(state, `${sel.name} misses ${clicked.name} (${res.chance}% to hit)${why}.`);
    }
    if (clicked.hp <= 0) logLine(state, `${clicked.name} is defeated!`);
    state.selectedId = null;
    checkEnd(state);
    refresh();
    return;
  }

  // Click one of your own units: select it.
  if (clicked && clicked.side === "ally") {
    sfx.select();
    state.selectedId = clicked.id;
    state.targeting = null;
    refresh();
    return;
  }

  // Click an empty reachable tile: move the selected unit there.
  if (sel && !sel.hasMoved && !clicked) {
    const tiles = reachableTiles(state.grid, state.units, sel);
    if (tiles.has(`${x},${y}`)) {
      sel.x = x; sel.y = y;
      sel.hasMoved = true;
      sfx.move();
      logLine(state, `${sel.name} moves to (${x + 1}, ${y + 1}).`);
      refresh();
      return;
    }
  }

  // Anything else: deselect.
  state.selectedId = null;
  state.targeting = null;
  refresh();
}

// Abilities on keys 1-3. Each is armed or fired by the selected unit.
export function useAbility(state, key, refresh) {
  const sel = selectedUnit(state);
  if (!sel || state.phase !== "player" || state.result) return;
  const cls = CLASSES[sel.cls];
  if (cls.ability.key !== key) return;
  if (sel.cooldown > 0) { logLine(state, `${cls.ability.name} is on cooldown (${sel.cooldown} turn(s) left).`); refresh(); return; }
  if (sel.hasActed) { logLine(state, `${sel.name} has already acted this turn.`); refresh(); return; }

  if (sel.cls === "vanguard") {
    sel.braced = true;
    sel.cooldown = cls.ability.cooldown;
    sel.hasActed = true;
    sfx.ability();
    logLine(state, `${sel.name} raises Shield Wall — attackers suffer -25 hit chance.`);
  } else if (sel.cls === "ranger") {
    sel.aimed = true;
    sel.cooldown = cls.ability.cooldown;
    sfx.ability();
    logLine(state, `${sel.name} takes aim — next attack +6 damage, +15 hit chance.`);
  } else if (sel.cls === "mystic") {
    state.targeting = "burst";
    sfx.ability();
    logLine(state, `${sel.name} channels Ember Burst — click a tile to blast its 3×3.`);
  }
  refresh();
}

// Tab cycles through the player's unspent units.
export function cycleUnit(state, refresh) {
  const candidates = state.units.filter((u) => u.side === "ally" && u.hp > 0 && (!u.hasMoved || !u.hasActed));
  if (!candidates.length) return;
  const idx = candidates.findIndex((u) => u.id === state.selectedId);
  const next = candidates[(idx + 1) % candidates.length];
  state.selectedId = next.id;
  state.targeting = null;
  refresh();
}
