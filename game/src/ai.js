// ai.js — Emberline Tactics: the enemy phase.
// One clear job: decide what each enemy unit does, in plain steps.

import { CLASSES } from "./config.js";
import { reachableTiles, manhattan } from "./terrain.js";
import {
  aliveUnits, effectiveRange, inAttackRange, resolveAttack, emberBurst,
} from "./units.js";
import { nextRoll, logLine, checkEnd } from "./state.js";

// Run the whole enemy phase, one unit at a time, then hand back the turn.
export function runEnemyPhase(state) {
  const enemies = aliveUnits(state.units, "enemy");
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    takeEnemyTurn(state, enemy);
    if (checkEnd(state)) return;
  }
  // Refresh enemies for their next phase and start the player's turn.
  for (const u of state.units) {
    if (u.side !== "enemy" || u.hp <= 0) continue;
    u.hasMoved = false;
    u.hasActed = false;
    u.braced = false;
    if (u.cooldown > 0) u.cooldown -= 1;
  }
}

function nearestAlly(state, enemy) {
  const allies = aliveUnits(state.units, "ally");
  if (!allies.length) return null;
  return allies.reduce((best, u) =>
    manhattan(enemy, u) < manhattan(enemy, best) ? u : best, allies[0]);
}

function takeEnemyTurn(state, enemy) {
  const target = nearestAlly(state, enemy);
  if (!target) return;

  // Mystic: burst when two or more allies sit in one 3x3 patch.
  if (enemy.cls === "mystic" && enemy.cooldown === 0) {
    const centre = bestBurstCentre(state, enemy);
    if (centre) {
      const victims = emberBurst(state.units, enemy, centre.x, centre.y);
      logLine(state, `${enemy.name} unleashes Ember Burst — ${victims.length} allies caught in the blast.`);
      return;
    }
  }

  // Vanguard with nothing to hit: brace on the front line, then hold.
  if (enemy.cls === "vanguard" && manhattan(enemy, target) > 2 && enemy.cooldown === 0) {
    enemy.braced = true;
    enemy.cooldown = CLASSES.vanguard.ability.cooldown;
    enemy.hasActed = true;
    logLine(state, `${enemy.name} raises Shield Wall.`);
    return;
  }

  // Ranger: take aim when a shot is lined up, for the bonus damage.
  if (enemy.cls === "ranger" && enemy.cooldown === 0 && inAttackRange(state.grid, enemy, target)) {
    enemy.aimed = true;
    enemy.cooldown = CLASSES.ranger.ability.cooldown;
    logLine(state, `${enemy.name} takes aim.`);
  }

  // Move toward the target until in attack range (or out of movement).
  if (!inAttackRange(state.grid, enemy, target)) {
    stepToward(state, enemy, target);
  }

  // Attack if now in range; Rangers prefer to stay put and shoot.
  if (inAttackRange(state.grid, enemy, target)) {
    attack(state, enemy, target);
  }
}

function bestBurstCentre(state, enemy) {
  const allies = aliveUnits(state.units, "ally");
  let best = null, bestCount = 0;
  for (const a of allies) {
    let count = 0;
    for (const b of allies) {
      if (Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1) count++;
    }
    if (count >= 2 && manhattan(enemy, a) <= effectiveRange(state.grid, enemy) + 1 && count > bestCount) {
      best = a; bestCount = count;
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

// Walk the reachable tile that gets closest to the target.
function stepToward(state, enemy, target) {
  const tiles = reachableTiles(state.grid, state.units, enemy);
  let best = null, bestDist = manhattan(enemy, target);
  for (const key of tiles) {
    const [x, y] = key.split(",").map(Number);
    const d = Math.abs(x - target.x) + Math.abs(y - target.y);
    if (d < bestDist) { best = { x, y }; bestDist = d; }
  }
  if (best) {
    enemy.x = best.x; enemy.y = best.y;
    enemy.hasMoved = true;
    logLine(state, `${enemy.name} advances to (${best.x + 1}, ${best.y + 1}).`);
  }
}

function attack(state, enemy, target) {
  const roll = nextRoll(state);
  const res = resolveAttack(state.grid, enemy, target, roll);
  if (res.hit) {
    logLine(state, `${enemy.name} hits ${target.name} for ${res.damage} (${res.chance}% to hit).`);
  } else {
    const why = res.mods.length ? ` — ${res.mods.join(", ")}` : "";
    logLine(state, `${enemy.name} misses ${target.name} (${res.chance}% to hit)${why}.`);
  }
  if (target.hp <= 0) logLine(state, `${target.name} has fallen!`);
}
