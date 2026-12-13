// main.js — Emberline Tactics: bootstrap, game loop and turn flow.
// One clear job: wire the modules together and run the game.

import { TILE, COLS, ROWS } from "./config.js";
import {
  createGame, applyShotPreset, endPlayerTurn, startPlayerTurn, checkEnd, logLine,
} from "./state.js";
import { drawBoard, renderPanels } from "./render.js";
import { tileFromEvent, handleTileClick, useAbility, cycleUnit } from "./input.js";
import { runEnemyPhase } from "./ai.js";
import { sfx } from "./audio.js";

let state = createGame();

const canvas = document.getElementById("board");
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;

const els = {
  turnOrder: document.getElementById("turnOrder"),
  unitCard: document.getElementById("unitCard"),
  preview: document.getElementById("preview"),
  log: document.getElementById("log"),
  turnLabel: document.getElementById("turnLabel"),
  phaseLabel: document.getElementById("phaseLabel"),
  objective: document.getElementById("objective"),
  endTurn: document.getElementById("endTurn"),
  endScreen: document.getElementById("endScreen"),
  help: document.getElementById("help"),
};

// Screenshot states: ?shot=1..4 loads a fixed preset (see state.js).
const shot = Number(new URLSearchParams(location.search).get("shot") || 0);
if (shot >= 1 && shot <= 4) applyShotPreset(state, shot);

function refresh() {
  drawBoard(canvas, state);
  renderPanels(state, els);
  wireRestart();
}

function wireRestart() {
  const btn = document.getElementById("restartBtn");
  if (btn) btn.onclick = () => { state = createGame(); refresh(); };
}

function endTurn() {
  if (state.phase !== "player") return;
  sfx.turn();
  endPlayerTurn(state);
  refresh();
  // Enemy phase runs after a short beat so the player sees the phase change.
  setTimeout(() => {
    runEnemyPhase(state);
    if (!state.result) startPlayerTurn(state);
    checkEnd(state);
    if (state.result === "victory") sfx.victory();
    if (state.result === "defeat") sfx.defeat();
    refresh();
  }, 450);
}

canvas.addEventListener("click", (e) => {
  const { x, y } = tileFromEvent(canvas, e);
  handleTileClick(state, x, y, refresh);
});

canvas.addEventListener("mousemove", (e) => {
  const { x, y } = tileFromEvent(canvas, e);
  if (!state.hovered || state.hovered.x !== x || state.hovered.y !== y) {
    state.hovered = { x, y };
    refresh();
  }
});

els.endTurn.addEventListener("click", endTurn);

document.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { endTurn(); }
  else if (e.key === "Escape") { state.selectedId = null; state.targeting = null; refresh(); }
  else if (e.key === "Tab") { e.preventDefault(); cycleUnit(state, refresh); }
  else if (e.key === "1" || e.key === "2" || e.key === "3") { useAbility(state, e.key, refresh); }
  else if (e.key === "h" || e.key === "H" || e.key === "?") {
    els.help.classList.toggle("show");
  }
});

document.getElementById("helpBtn").addEventListener("click", () => els.help.classList.toggle("show"));
document.getElementById("helpClose").addEventListener("click", () => els.help.classList.remove("show"));

logLine(state, "— Turn 1: your move —");
logLine(state, "Objective: rout every enemy unit on the Emberline.");
refresh();
