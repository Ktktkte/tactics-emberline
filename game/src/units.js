// units.js — Emberline Tactics: unit definitions, damage and hit-chance math.
// One clear job: everything about a single unit and one attack against another.

import { CLASSES, BASE_HIT, HILL_RANGE_BONUS } from "./config.js";
import { terrainAt, terrainDef, manhattan } from "./terrain.js";

let nextId = 1;

export function makeUnit(side, cls, name, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, side, cls, name,
    x, y, hp: c.hp, maxHp: c.hp,
    move: c.move, range: c.range, damage: c.damage,
    hasMoved: false, hasActed: false,
    cooldown: 0,            // turns until the ability is ready again
    braced: false,          // Shield Wall active this round
    aimed: false,           // Aimed Shot armed for the next attack
    initiative: cls === "ranger" ? 3 : cls === "mystic" ? 2 : 1,
  };
}

// The two starting squads. Allies start on the left, enemies on the right.
export function startingSquads() {
  nextId = 1;
  const allies = [
    makeUnit("ally", "vanguard", "Bram", 1, 2),
    makeUnit("ally", "vanguard", "Sella", 1, 5),
    makeUnit("ally", "ranger", "Kite", 0, 3),
    makeUnit("ally", "ranger", "Wren", 0, 6),
    makeUnit("ally", "mystic", "Ember", 1, 4),
    makeUnit("ally", "mystic", "Ash", 0, 1),
  ];
  const enemies = [
    makeUnit("enemy", "vanguard", "Ghor", 10, 2),
    makeUnit("enemy", "vanguard", "Malk", 10, 5),
    makeUnit("enemy", "ranger", "Vex", 11, 3),
    makeUnit("enemy", "ranger", "Nyx", 11, 6),
    makeUnit("enemy", "mystic", "Cinder", 10, 4),
    makeUnit("enemy", "mystic", "Rook", 11, 1),
  ];
  return [...allies, ...enemies];
}

export function aliveUnits(units, side) {
  return units.filter((u) => u.side === side && u.hp > 0);
}

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Effective attack range: hills grant ranged units +1.
export function effectiveRange(grid, unit) {
  const bonus = terrainAt(grid, unit.x, unit.y) === "hills" && unit.range > 1
    ? HILL_RANGE_BONUS : 0;
  return unit.range + bonus;
}

export function inAttackRange(grid, attacker, target) {
  return manhattan(attacker, target) <= effectiveRange(grid, attacker);
}

// Hit chance for attacker -> target, with every modifier named for the log.
export function hitChance(grid, attacker, target) {
  let chance = BASE_HIT;
  const mods = [];
  const def = terrainDef(grid, target.x, target.y);
  if (def > 0) { chance -= def; mods.push(`-${def} ${terrainAt(grid, target.x, target.y)} cover`); }
  if (target.braced) { chance -= 25; mods.push("-25 Shield Wall"); }
  if (attacker.aimed) { chance += 15; mods.push("+15 Aimed Shot"); }
  if (manhattan(attacker, target) > attacker.range + 1) { chance -= 10; mods.push("-10 long shot"); }
  return { chance: Math.max(5, Math.min(98, chance)), mods };
}

// Expected damage shown in the preview (before the roll).
export function expectedDamage(attacker) {
  return attacker.damage + (attacker.aimed ? 6 : 0);
}

// Resolve one attack. `roll` is 0-99 supplied by the caller (testable, seeded).
// Returns { hit, damage, chance, mods } and mutates the target's hp on a hit.
export function resolveAttack(grid, attacker, target, roll) {
  const { chance, mods } = hitChance(grid, attacker, target);
  const hit = roll < chance;
  const damage = hit ? expectedDamage(attacker) : 0;
  if (hit) target.hp = Math.max(0, target.hp - damage);
  attacker.hasActed = true;
  attacker.aimed = false;
  return { hit, damage, chance, mods };
}

// Ember Burst: 6 damage to every enemy unit inside the 3x3 centred on (cx, cy).
export function emberBurst(units, caster, cx, cy) {
  const victims = [];
  for (const u of units) {
    if (u.side === caster.side || u.hp <= 0) continue;
    if (Math.abs(u.x - cx) <= 1 && Math.abs(u.y - cy) <= 1) {
      u.hp = Math.max(0, u.hp - 6);
      victims.push(u);
    }
  }
  caster.hasActed = true;
  caster.cooldown = CLASSES.mystic.ability.cooldown;
  return victims;
}

// A unit is spent when it has both moved and acted this turn.
export function isSpent(unit) {
  return unit.hasMoved && unit.hasActed;
}

// Turn order: initiative first, then allies before enemies on a tie.
export function turnOrder(units) {
  return [...units].filter((u) => u.hp > 0)
    .sort((a, b) => b.initiative - a.initiative || (a.side === "ally" ? -1 : 1));
}
