// Main: boot the canvas, wire input, and run the frame loop.
// The game itself lives in state.js (the run), actions.js (what the keeper
// triggers), update.js (one frame of simulation) and render.js (drawing).
// You are the crimson-hooded lantern keeper escaping five bright flooding
// depths: reach the golden EXIT before the water, dodge violet sentries
// that steal oil and hunt up close from Depth 3, ride the current channels
// from Depth 2, and chain tide pearls for bonus oil. ?seed=N replays a run.

import { DEPTHS, TOTAL_PEARLS, VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createState, resetRun } from './state.js';
import { updateGame } from './update.js';
import { drawGame } from './render.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const audio = createAudio();
const state = createState(seed, (message) => {
  if (status) status.textContent = message;
});

// The logical frame is always 1280x720; the canvas scales to the window
// keeping its aspect, so layout and type never distort.
function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
fitCanvasToWindow();
window.addEventListener('resize', fitCanvasToWindow);

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW.width,
    y: ((clientY - rect.top) / rect.height) * VIEW.height,
  };
}

const input = createInput(canvas, toLogical);

// A small read-only summary of the run, refreshed every frame. Handy for
// debugging and for automated playtests driving real keyboard input.
function publishGameSummary() {
  let exploredCount = 0;
  for (const cell of state.explored) exploredCount += cell;
  window.__game = {
    title: "The Sluicekeeper's Escape",
    mode: state.mode,
    depth: state.depthIndex + 1,
    depthName: DEPTHS[state.depthIndex].name,
    timer: Math.round(state.timer * 10) / 10,
    steps: state.steps,
    oil: Math.round(state.oil),
    hasKey: state.hasKey,
    gateOpen: Boolean(state.gate && state.gate.open),
    sluiceGateOpen: Boolean(state.sluiceGate && state.sluiceGate.open),
    valveUsed: Boolean(state.valve && state.valve.used),
    deadEndCue: state.deadEndCue
      ? { x: state.deadEndCue.x, y: state.deadEndCue.y, dist: state.deadEndCue.dist } : null,
    player: {
      x: state.player.x, y: state.player.y,
      cellX: state.player.cellX, cellY: state.player.cellY,
      moving: state.player.moving,
    },
    start: state.start,
    exit: state.exit,
    floodSurface: Math.round(state.flood.surface * 100) / 100,
    exploredCells: exploredCount,
    totalCells: state.maze.cols * state.maze.rows,
    depthsTotal: DEPTHS.length,
    pearls: state.pearlsCollected,
    pearlsTotal: TOTAL_PEARLS,
    pearlStreak: state.pearlStreak,
    pearlsInDepth: state.pearls.filter((p) => !p.taken).map((p) => ({ x: p.x, y: p.y })),
    sentryHits: state.sentryHits,
    sentries: state.sentries.map((s) => ({
      x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100,
      hunting: Boolean(s.hunting), stun: Math.round(s.stun * 10) / 10,
    })),
    currents: state.currents.length,
    inCurrent: state.inCurrent,
    hunting: state.sentries.filter((s) => s.hunting).length,
    camera: { x: state.camera.x, y: state.camera.y },
    mazeCols: state.maze.cols,
    mazeRows: state.maze.rows,
  };
}

resetRun(state);

let last = performance.now();
const frame = (now) => {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateGame(state, input, audio, dt);
  drawGame(ctx, state, now / 1000);
  publishGameSummary();
};
requestAnimationFrame(frame);
