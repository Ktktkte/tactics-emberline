// config.js — Emberline Tactics: constants, terrain types and unit classes.
// One clear job: every tunable number lives here so balance changes touch one file.

export const TILE = 44;            // pixels per grid tile (board 528x352 fits a 1280x480 shot)
export const COLS = 12;            // grid width in tiles
export const ROWS = 8;             // grid height in tiles

// Terrain types. def = bonus subtracted from an attacker's hit chance when the
// defender stands here. moveCost = movement points to enter the tile.
// blocksSight is unused by the rules but kept for the renderer's hill shading.
export const TERRAIN = {
  plains: { name: "Plains", def: 0,  moveCost: 1, color: "#7fae62", dark: "#6b9a52" },
  forest: { name: "Forest", def: 15, moveCost: 2, color: "#3f7d44", dark: "#336b38" },
  hills:  { name: "Hills",  def: 10, moveCost: 1, color: "#b09a6a", dark: "#9c865a" },
  water:  { name: "Water",  def: 0,  moveCost: 99, color: "#3d7ea6", dark: "#32698c" },
  ruins:  { name: "Ruins",  def: 20, moveCost: 1, color: "#8d8578", dark: "#7a7266" },
};

// Unit classes. Shared by both sides; side only changes colors and names.
export const CLASSES = {
  vanguard: {
    name: "Vanguard", glyph: "V", move: 4, range: 1, damage: 9, hp: 34,
    ability: { name: "Shield Wall", key: "1", cooldown: 3,
      desc: "Brace: +25 hit-chance penalty for attackers this round." },
  },
  ranger: {
    name: "Ranger", glyph: "R", move: 3, range: 4, damage: 8, hp: 22,
    ability: { name: "Aimed Shot", key: "2", cooldown: 2,
      desc: "Next attack: +6 damage, +15 hit chance." },
  },
  mystic: {
    name: "Mystic", glyph: "M", move: 3, range: 3, damage: 7, hp: 20,
    ability: { name: "Ember Burst", key: "3", cooldown: 3,
      desc: "Blast a 3x3 area for 6 damage to every enemy inside." },
  },
};

// Hills give ranged units +1 range when they stand on one.
export const HILL_RANGE_BONUS = 1;
// Base hit chance before terrain defense and ability modifiers.
export const BASE_HIT = 85;
// A unit that just moved may still attack in the same turn.
export const CAN_ATTACK_AFTER_MOVE = true;
// Victory scoring: per surviving ally, minus a per-turn penalty from a base.
export const SCORE_PER_SURVIVOR = 100;
export const SCORE_BASE = 500;
export const SCORE_PER_TURN = 40;
