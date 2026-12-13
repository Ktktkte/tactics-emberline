// render.js — Emberline Tactics: everything drawn on the board canvas.
// One clear job: turn the game state into pixels (tiles, overlays, units).

import { TILE, COLS, ROWS, TERRAIN, CLASSES } from "./config.js";
import { terrainAt, terrainName, reachableTiles, manhattan } from "./terrain.js";
import { effectiveRange, inAttackRange, hitChance, expectedDamage, aliveUnits, isSpent } from "./units.js";
import { selectedUnit } from "./state.js";

const ALLY_COLORS = {
  vanguard: "#2f6fd0", ranger: "#2f9e6e", mystic: "#8a5fd0",
};
const ENEMY_COLORS = {
  vanguard: "#c0392b", ranger: "#c96a1e", mystic: "#7a3fa0",
};

export function drawBoard(canvas, state) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawTiles(ctx, state);
  drawOverlays(ctx, state);
  drawUnits(ctx, state);
  drawHover(ctx, state);
}

function drawTiles(ctx, state) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = TERRAIN[terrainAt(state.grid, x, y)];
      const px = x * TILE, py = y * TILE;
      ctx.fillStyle = (x + y) % 2 === 0 ? t.color : t.dark;
      ctx.fillRect(px, py, TILE, TILE);
      // Terrain dressing so each type reads at a glance.
      if (terrainAt(state.grid, x, y) === "forest") {
        ctx.fillStyle = "#2c5c31";
        ctx.beginPath(); ctx.arc(px + 16, py + 20, 9, 0, 7); ctx.arc(px + 34, py + 30, 10, 0, 7); ctx.fill();
        ctx.fillStyle = "#4c8a52";
        ctx.beginPath(); ctx.arc(px + 16, py + 17, 7, 0, 7); ctx.arc(px + 34, py + 27, 8, 0, 7); ctx.fill();
      } else if (terrainAt(state.grid, x, y) === "hills") {
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath(); ctx.arc(px + 26, py + 30, 16, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.beginPath(); ctx.arc(px + 26, py + 26, 10, Math.PI, 0); ctx.fill();
      } else if (terrainAt(state.grid, x, y) === "water") {
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 16); ctx.quadraticCurveTo(px + 26, py + 10, px + 44, py + 16);
        ctx.moveTo(px + 8, py + 34); ctx.quadraticCurveTo(px + 26, py + 28, px + 44, py + 34);
        ctx.stroke();
      } else if (terrainAt(state.grid, x, y) === "ruins") {
        ctx.fillStyle = "rgba(60,50,40,0.55)";
        ctx.fillRect(px + 8, py + 10, 12, 30);
        ctx.fillRect(px + 32, py + 16, 12, 24);
        ctx.fillStyle = "rgba(255,240,200,0.35)";
        ctx.fillRect(px + 8, py + 10, 12, 4);
      }
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    }
  }
}

function drawOverlays(ctx, state) {
  const sel = selectedUnit(state);
  if (!sel || state.phase !== "player") return;
  // Blue move range, drawn first so the red attack ring sits on top.
  if (!sel.hasMoved) {
    const tiles = reachableTiles(state.grid, state.units, sel);
    ctx.fillStyle = "rgba(70,140,255,0.45)";
    for (const key of tiles) {
      const [x, y] = key.split(",").map(Number);
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  // Red attack range ring around the unit.
  const range = effectiveRange(state.grid, sel);
  ctx.fillStyle = "rgba(255,70,60,0.32)";
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
      if (d > 0 && d <= range) ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  // Burst targeting: the 3x3 blast patch under the cursor.
  if (state.targeting === "burst" && state.hovered) {
    ctx.fillStyle = "rgba(255,150,40,0.45)";
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = state.hovered.x + dx, y = state.hovered.y + dy;
        if (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
          ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
        }
      }
    }
  }
  // Selection ring.
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.strokeRect(sel.x * TILE + 2, sel.y * TILE + 2, TILE - 4, TILE - 4);
}

function drawUnits(ctx, state) {
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const cx = u.x * TILE + TILE / 2, cy = u.y * TILE + TILE / 2;
    const color = u.side === "ally" ? ALLY_COLORS[u.cls] : ENEMY_COLORS[u.cls];
    // Distinct silhouette per class: square shield, triangle arrow, circle orb.
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (u.cls === "vanguard") {
      ctx.rect(cx - 13, cy - 13, 26, 26);
    } else if (u.cls === "ranger") {
      ctx.moveTo(cx, cy - 15); ctx.lineTo(cx + 14, cy + 12); ctx.lineTo(cx - 14, cy + 12); ctx.closePath();
    } else {
      ctx.arc(cx, cy, 14, 0, 7);
    }
    ctx.fill(); ctx.stroke();
    // Class glyph + name initial.
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(CLASSES[u.cls].glyph, cx, cy - 1);
    // HP bar under the unit.
    const w = 30, pct = u.hp / u.maxHp;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(cx - w / 2, cy + 16, w, 5);
    ctx.fillStyle = pct > 0.5 ? "#58d158" : pct > 0.25 ? "#f0b429" : "#e5484d";
    ctx.fillRect(cx - w / 2, cy + 16, w * pct, 5);
    // Acted-out units are dimmed so the player sees who is spent.
    if (isSpent(u)) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fill();
    }
  }
}

function drawHover(ctx, state) {
  if (!state.hovered || state.phase !== "player") return;
  const { x, y } = state.hovered;
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
}

// --- DOM panels (turn order, unit card, combat log, preview) ---

export function renderPanels(state, els) {
  // Turn order strip: initiative order, current side highlighted.
  const order = [...state.units].filter((u) => u.hp > 0)
    .sort((a, b) => b.initiative - a.initiative || (a.side === "ally" ? -1 : 1));
  els.turnOrder.innerHTML = order.map((u) =>
    `<span class="order-chip ${u.side} ${u.id === state.selectedId ? "sel" : ""}" title="${u.name} — ${CLASSES[u.cls].name}">${u.name}</span>`
  ).join("");

  // Selected unit card.
  const sel = selectedUnit(state);
  if (sel) {
    const cls = CLASSES[sel.cls];
    const range = effectiveRange(state.grid, sel);
    els.unitCard.innerHTML = `
      <div class="unit-name ${sel.side}">${sel.name} · ${cls.name}</div>
      <div class="unit-stats">HP ${sel.hp}/${sel.maxHp} &nbsp; Move ${sel.move} &nbsp; Range ${range} &nbsp; Dmg ${sel.damage}</div>
      <div class="unit-ability">${cls.ability.name} [${cls.ability.key}] — ${cls.ability.desc}</div>
      <div class="unit-state">${sel.cooldown > 0 ? `Ability ready in ${sel.cooldown} turn(s).` : "Ability ready."} ${sel.hasMoved ? "Moved. " : ""}${sel.hasActed ? "Acted." : ""}</div>`;
  } else {
    els.unitCard.innerHTML = `<div class="unit-name">No unit selected</div><div class="unit-stats">Click one of your blue units to command it.</div>`;
  }

  // Damage preview: hovered enemy while a unit is selected. Burst targeting
  // takes priority: while aiming a blast, the preview explains the blast.
  const hov = state.hovered ? state.units.find((u) => u.hp > 0 && u.x === state.hovered.x && u.y === state.hovered.y) : null;
  if (sel && state.targeting === "burst" && state.hovered) {
    els.preview.innerHTML = `<b>Ember Burst</b> — 6 damage to every enemy in the orange 3×3. Click a tile to blast it.`;
    els.preview.classList.add("show");
  } else if (sel && hov && hov.side === "enemy" && inAttackRange(state.grid, sel, hov)) {
    const { chance, mods } = hitChance(state.grid, sel, hov);
    els.preview.innerHTML = `<b>Attack ${hov.name}</b> — ${expectedDamage(sel)} dmg · ${chance}% to hit${mods.length ? ` (${mods.join(", ")})` : ""} · ${hov.name} HP ${hov.hp}/${hov.maxHp}`;
    els.preview.classList.add("show");
  } else if (state.hovered) {
    // Idle hover: name the terrain under the cursor so the board stays readable.
    els.preview.innerHTML = `Tile (${state.hovered.x + 1}, ${state.hovered.y + 1}) — ${terrainName(state.grid, state.hovered.x, state.hovered.y)}`;
    els.preview.classList.add("show");
  } else {
    els.preview.textContent = "";
    els.preview.classList.remove("show");
  }

  // Combat log.
  els.log.innerHTML = state.log.map((l) => `<div>${escapeHtml(l)}</div>`).join("");

  // Top bar: turn, phase, objective, end-turn state.
  els.turnLabel.textContent = `Turn ${state.turn}`;
  els.phaseLabel.textContent = state.phase === "player" ? "Your phase"
    : state.phase === "enemy" ? "Enemy phase…" : "Battle over";
  els.objective.textContent = state.banner;
  els.endTurn.disabled = state.phase !== "player";

  // End screens.
  if (state.result === "victory") {
    els.endScreen.innerHTML = `<h2>VICTORY</h2><p>The Ember Horde is routed.</p><p>Turns used: ${state.turn} · Allies standing: ${aliveUnits(state.units, "ally").length} · Score: ${state.score}</p><button id="restartBtn">Play again</button>`;
    els.endScreen.classList.add("show");
  } else if (state.result === "defeat") {
    els.endScreen.innerHTML = `<h2>DEFEAT</h2><p>The Emberline has fallen.</p><p>Turns used: ${state.turn}</p><button id="restartBtn">Try again</button>`;
    els.endScreen.classList.add("show");
  } else {
    els.endScreen.classList.remove("show");
    els.endScreen.innerHTML = "";
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
