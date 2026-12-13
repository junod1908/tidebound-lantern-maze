// State: the whole run in one object, plus depth loading and the map memory.
// loadDepth builds a depth from the run seed (same seed, same mazes),
// markExploredAroundPlayer fills the map only where the keeper has really
// walked, and resetRun starts a fresh five-depth escape.

import { ARENA, CELL_PIXELS, DEPTHS } from './config.js';
import { createRng } from './rng.js';
import { cellIndex, chooseStartAndExit, generateMaze, openNeighbours, placeShortcutGate } from './maze.js';
import { createFlood } from './flood.js';
import { placePickups } from './pickups.js';
import { placeSentries } from './sentries.js';
import { currentLookup, placeCurrents } from './currents.js';
import { createPlayer, placePlayerAtCell } from './player.js';

export function createState(seed, announce) {
  return {
    seed,
    announce,
    mode: 'play', // play | pause | win — the game starts playing, no menu
    depthIndex: 0,
    maze: null,
    start: { x: 0, y: 0 },
    exit: { x: 0, y: 0 },
    gate: null, // brass key gate
    sluiceGate: null, // valve gate — a second, independent shortcut route
    key: { x: 0, y: 0, taken: false, seen: false },
    valve: { x: 0, y: 0, used: false, seen: false },
    oils: [],
    pearls: [],
    sentries: [],
    currents: [],
    currentMap: new Map(),
    inCurrent: false,
    trail: [],
    trailTimer: 0,
    pearlsCollected: 0,
    pearlStreak: 0,
    pearlStreakTimer: 0,
    sentryHits: 0,
    sentryInvuln: 0,
    warnCooldown: 0,
    player: createPlayer(0, 0),
    camera: { x: 0, y: 0 },
    explored: new Uint8Array(0),
    seenDeadEnds: new Set(),
    warnedDeadEnds: new Set(), // dead ends already telegraphed by still air
    deadEndCue: null, // {x,y,dist,viaX,viaY} nearest dead end within 2 cells
    deadEndWarnCooldown: 0,
    flood: createFlood(15, 0.05),
    oil: 100,
    lowOilWarned: false,
    hasKey: false,
    timer: 0,
    depthTimer: 0,
    steps: 0,
    bottles: 0,
    sweeps: 0,
    path: [],
    prompt: '',
    floaters: [],
    particles: [],
    banner: null,
    bannerAlpha: 0,
    bannerAge: 0,
    bannerSlot: null,
    bannerSlotFor: null,
    shake: 0,
    flicker: 0,
    squash: 0, // keeper squash-and-stretch timer, set by impacts and pickups
    transition: 0, // golden depth-change sweep, seconds remaining
    interactBuffer: 0, // buffered E press, honoured for 120ms (see player.js)
    submerged: 0,
    bellCooldown: 0,
    dripTimer: 2,
    winAge: 0,
    muted: false,
    ui: {},
  };
}

export function addFloater(state, x, y, text, color, opts = {}) {
  // Floaters ride well above the keeper's head so a message never covers
  // the sprite it is talking about, even mid-stride in a screenshot.
  // opts.size / opts.alpha make a whisper instead of a shout (still-air cue).
  state.floaters.push({
    x, y: y - 1.0, text, life: 1.6, color,
    size: opts.size || 21, alpha: opts.alpha ?? 1,
  });
}

// Both shortcut gates as one list for pathing/collision: brass (key) and
// sluice (valve). Either, both, or neither may be open.
export function activeGates(state) {
  return [state.gate, state.sluiceGate].filter(Boolean);
}

export function snapCamera(state) {
  const mazeWidth = state.maze.cols * CELL_PIXELS;
  const mazeHeight = state.maze.rows * CELL_PIXELS;
  state.camera.x = Math.max(0, Math.min(mazeWidth - ARENA.width, state.player.x * CELL_PIXELS - ARENA.width / 2));
  state.camera.y = Math.max(0, Math.min(mazeHeight - ARENA.height, state.player.y * CELL_PIXELS - ARENA.height / 2));
}

// The map fills only where the keeper has really been: cells within two
// corridor-steps of the keeper, reached through open passages — never
// through a wall, never a disconnected patch ahead of the route.
export function markExploredAroundPlayer(state) {
  const startX = Math.floor(state.player.x);
  const startY = Math.floor(state.player.y);
  const seen = new Set([cellIndex(state.maze, startX, startY)]);
  let frontier = [{ x: startX, y: startY }];
  state.explored[cellIndex(state.maze, startX, startY)] = 1;
  for (let step = 0; step < 2; step += 1) {
    const next = [];
    for (const cell of frontier) {
      for (const nb of openNeighbours(state.maze, cell.x, cell.y, activeGates(state))) {
        const idx = cellIndex(state.maze, nb.x, nb.y);
        if (seen.has(idx)) continue;
        seen.add(idx);
        state.explored[idx] = 1;
        next.push(nb);
      }
    }
    frontier = next;
  }
  if (state.explored[cellIndex(state.maze, state.key.x, state.key.y)]) state.key.seen = true;
  if (state.explored[cellIndex(state.maze, state.valve.x, state.valve.y)]) state.valve.seen = true;
}

export function loadDepth(state, depthIndex) {
  const config = DEPTHS[depthIndex];
  const rng = createRng((state.seed ^ Math.imul(depthIndex + 1, 0x9e3779b9)) >>> 0);
  state.depthIndex = depthIndex;
  state.maze = generateMaze(config.cols, config.rows, rng);
  const { start, exit } = chooseStartAndExit(state.maze, rng);
  state.start = start;
  state.exit = exit;
  state.gate = placeShortcutGate(state.maze, rng, start, exit);
  const pickups = placePickups(state.maze, rng, start, exit, config.pearls);
  state.key = pickups.key;
  state.valve = pickups.valve;
  state.oils = pickups.oils;
  state.pearls = pickups.pearls;
  state.sentries = placeSentries(state.maze, rng, start, exit,
    config.sentries, config.sentrySpeed, [pickups.key, pickups.valve]);
  state.currents = placeCurrents(state.maze, rng, start, exit,
    config.currents, [pickups.key, pickups.valve]);
  state.currentMap = currentLookup(state.maze, state.currents);
  // The sluice gate is placed last (after pickups/sentries/currents) so the
  // valve route is a second genuine shortcut without reshuffling the rest
  // of the depth: turning the valve grinds this gate open wherever it is.
  state.sluiceGate = placeShortcutGate(state.maze, rng, start, exit,
    { exclude: state.gate, targetFraction: 0.18, via: pickups.valve });
  state.inCurrent = false;
  state.trail = [];
  state.sentryInvuln = 0;
  state.warnCooldown = 0;
  state.explored = new Uint8Array(config.cols * config.rows);
  state.seenDeadEnds = new Set();
  state.warnedDeadEnds = new Set();
  state.deadEndCue = null;
  state.deadEndWarnCooldown = 0;
  state.flood = createFlood(config.rows, config.floodSpeed);
  state.hasKey = false;
  state.path = [];
  state.prompt = '';
  state.submerged = 0;
  state.depthTimer = 0;
  state.oil = Math.max(state.oil, 65);
  state.lowOilWarned = false;
  placePlayerAtCell(state.player, start.x, start.y);
  state.player.facing = 1;
  markExploredAroundPlayer(state);
  snapCamera(state);
  state.banner = {
    title: `DEPTH ${depthIndex + 1} / ${DEPTHS.length} — ${config.name.toUpperCase()}`,
    subtitle: config.intro,
  };
  state.bannerAlpha = 1;
  state.bannerAge = 0;
  state.announce(`Depth ${depthIndex + 1}, ${config.name}. Reach the golden exit door before the flood.`);
}

export function resetRun(state) {
  state.timer = 0;
  state.steps = 0;
  state.bottles = 0;
  state.sweeps = 0;
  state.pearlsCollected = 0;
  state.pearlStreak = 0;
  state.pearlStreakTimer = 0;
  state.sentryHits = 0;
  state.oil = 100;
  state.mode = 'play';
  state.winAge = 0;
  state.floaters = [];
  state.particles = [];
  state.transition = 0;
  loadDepth(state, 0);
}

export function restartDepth(state) {
  const explored = state.explored;
  loadDepth(state, state.depthIndex);
  state.explored = explored; // the map you drew stays drawn
  state.oil = Math.max(state.oil, 60);
  addFloater(state, state.player.x, state.player.y - 1, 'Back at the entrance', '#0369a1');
}
