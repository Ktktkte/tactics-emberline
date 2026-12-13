// terrain.js — Emberline Tactics: the map layout and terrain rules.
// One clear job: build the 12x8 battlefield and answer terrain questions.

import { COLS, ROWS, TERRAIN } from "./config.js";

// Map legend: . plains  f forest  h hills  ~ water  r ruins
const MAP_ROWS = [
  "............",
  "..f....h....",
  "....~~......",
  "..f.~~..r...",
  "....~~..f...",
  "..h....r....",
  "......f.....",
  "............",
];

const CHAR_TO_TERRAIN = { ".": "plains", f: "forest", h: "hills", "~": "water", r: "ruins" };

// Build the grid: grid[y][x] is a terrain key string.
export function buildGrid() {
  const grid = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) {
      row.push(CHAR_TO_TERRAIN[MAP_ROWS[y][x]] || "plains");
    }
    grid.push(row);
  }
  return grid;
}

export function inBounds(x, y) {
  return x >= 0 && x < COLS && y >= 0 && y < ROWS;
}

export function terrainAt(grid, x, y) {
  return inBounds(x, y) ? grid[y][x] : "plains";
}

export function terrainDef(grid, x, y) {
  return TERRAIN[terrainAt(grid, x, y)].def;
}

// Human-readable terrain name for the hover preview.
export function terrainName(grid, x, y) {
  return TERRAIN[terrainAt(grid, x, y)].name;
}

export function moveCost(grid, x, y) {
  return TERRAIN[terrainAt(grid, x, y)].moveCost;
}

export function isPassable(grid, x, y) {
  return moveCost(grid, x, y) < 99;
}

// Breadth-first reachable tiles for a unit with `move` points, treating
// occupied tiles as blocked destinations (units may not stack).
export function reachableTiles(grid, units, unit) {
  const cost = new Map();
  const key = (x, y) => y * COLS + x;
  const occupied = new Set(units.filter((u) => u !== unit && u.hp > 0).map((u) => key(u.x, u.y)));
  const queue = [{ x: unit.x, y: unit.y, left: unit.move }];
  cost.set(key(unit.x, unit.y), unit.move);
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny) || !isPassable(grid, nx, ny)) continue;
      const left = cur.left - moveCost(grid, nx, ny);
      if (left < 0) continue;
      const k = key(nx, ny);
      if (cost.has(k) && cost.get(k) >= left) continue;
      if (occupied.has(k)) continue;
      cost.set(k, left);
      queue.push({ x: nx, y: ny, left });
    }
  }
  cost.delete(key(unit.x, unit.y));
  return new Set([...cost.keys()].map((k) => `${k % COLS},${Math.floor(k / COLS)}`));
}

// Manhattan distance between two tiles.
export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
