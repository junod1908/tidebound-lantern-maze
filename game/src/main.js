// Tidebound Lantern — boot, game state and the main loop. You are the
// crimson-hooded lantern keeper escaping a flooding stone maze across five
// depths: reach the golden EXIT door before the water, spending lantern oil
// as you go, dodging violet tide sentries that steal oil on contact,
// gathering tide pearls, and detouring for the brass key (shortcut gate)
// and the sluice valve (drains the flood) when the risk is worth it.
//
// ?seed=N fixes the mazes. ?shot=1..4 stages a frozen screenshot scene.

import { ARENA, CELL_PIXELS, DEPTHS, OIL_PER_BOTTLE, SENTRY_OIL_STEAL, SENTRY_TIME_PENALTY, SUBMERGED_LIMIT, SWEEP_TIME_PENALTY, TOTAL_PEARLS, VIEW } from './config.js';
import { createRng } from './rng.js';
import { bfsPath, cellDegree, cellIndex, chooseStartAndExit, generateMaze, placeShortcutGate } from './maze.js';
import { createFlood, drainFlood, isFullySubmerged, isInWater, updateFlood } from './flood.js';
import { placePickups } from './pickups.js';
import { placeSentries, updateSentries } from './sentries.js';
import { createPlayer, placePlayerAtCell, updatePlayerMovement } from './player.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotParam = Number.parseInt(params.get('shot') ?? '', 10);
const shotNumber = shotParam >= 1 && shotParam <= 4 ? shotParam : 0;
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (shotNumber ? 57001 : Math.floor(Math.random() * 4294967296));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const audio = createAudio();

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

const state = {
  seed,
  mode: 'play', // play | pause | win — the game starts playing immediately, no menu
  frozen: false,
  depthIndex: 0,
  maze: null,
  start: { x: 0, y: 0 },
  exit: { x: 0, y: 0 },
  gate: null,
  key: { x: 0, y: 0, taken: false, seen: false },
  valve: { x: 0, y: 0, used: false, seen: false },
  oils: [],
  pearls: [],
  sentries: [],
  pearlsCollected: 0,
  sentryHits: 0,
  sentryInvuln: 0,
  player: createPlayer(0, 0),
  camera: { x: 0, y: 0 },
  explored: new Uint8Array(0),
  seenDeadEnds: new Set(),
  flood: createFlood(15, 0.06),
  oil: 100,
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
  shake: 0,
  flicker: 0,
  submerged: 0,
  bellCooldown: 0,
  dripTimer: 2,
  winAge: 0,
  muted: false,
  ui: {},
};

function announce(message) {
  if (status) status.textContent = message;
}

function snapCamera() {
  const mazeWidth = state.maze.cols * CELL_PIXELS;
  const mazeHeight = state.maze.rows * CELL_PIXELS;
  state.camera.x = Math.max(0, Math.min(mazeWidth - ARENA.width, state.player.x * CELL_PIXELS - ARENA.width / 2));
  state.camera.y = Math.max(0, Math.min(mazeHeight - ARENA.height, state.player.y * CELL_PIXELS - ARENA.height / 2));
}

function markExploredAroundPlayer(radius = 2.3) {
  const cx = Math.floor(state.player.x);
  const cy = Math.floor(state.player.y);
  for (let y = cy - 3; y <= cy + 3; y += 1) {
    for (let x = cx - 3; x <= cx + 3; x += 1) {
      if (x < 0 || y < 0 || x >= state.maze.cols || y >= state.maze.rows) continue;
      if (Math.hypot(x + 0.5 - state.player.x, y + 0.5 - state.player.y) <= radius) {
        state.explored[cellIndex(state.maze, x, y)] = 1;
      }
    }
  }
  if (state.explored[cellIndex(state.maze, state.key.x, state.key.y)]) state.key.seen = true;
  if (state.explored[cellIndex(state.maze, state.valve.x, state.valve.y)]) state.valve.seen = true;
}

function loadDepth(depthIndex) {
  const config = DEPTHS[depthIndex];
  const rng = createRng((seed ^ Math.imul(depthIndex + 1, 0x9e3779b9)) >>> 0);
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
  state.sentryInvuln = 0;
  state.explored = new Uint8Array(config.cols * config.rows);
  state.seenDeadEnds = new Set();
  state.flood = createFlood(config.rows, config.floodSpeed);
  state.hasKey = false;
  state.path = [];
  state.prompt = '';
  state.submerged = 0;
  state.depthTimer = 0;
  state.oil = Math.max(state.oil, 65);
  placePlayerAtCell(state.player, start.x, start.y);
  state.player.facing = 1;
  markExploredAroundPlayer();
  snapCamera();
  state.banner = { title: config.name, subtitle: 'Reach the golden EXIT. Dodge the tide sentries!' };
  state.bannerAlpha = 1;
  state.bannerAge = 0;
  announce(`${config.name}. Reach the golden exit door before the flood.`);
}

function resetRun() {
  state.timer = 0;
  state.steps = 0;
  state.bottles = 0;
  state.sweeps = 0;
  state.pearlsCollected = 0;
  state.sentryHits = 0;
  state.oil = 100;
  state.mode = 'play';
  state.winAge = 0;
  state.floaters = [];
  state.particles = [];
  loadDepth(0);
}

function restartDepth() {
  const explored = state.explored;
  loadDepth(state.depthIndex);
  state.explored = explored; // the map you drew stays drawn
  state.oil = Math.max(state.oil, 60);
  addFloater(state.player.x, state.player.y - 1, 'Back at the entrance', '#9fd8ff');
}

function addFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, life: 1.6, color });
}

function burstParticles(x, y, count, color, speed = 1.6) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.8),
      vy: Math.sin(angle) * speed * 0.7 - 0.7,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.1,
      size: 2.6 + Math.random() * 2.4,
      color,
    });
  }
}

function distanceToCellCentre(cell) {
  return Math.hypot(state.player.x - (cell.x + 0.5), state.player.y - (cell.y + 0.5));
}

function gateMidpoint() {
  if (!state.gate) return null;
  return { x: (state.gate.ax + state.gate.bx) / 2 + 0.5, y: (state.gate.ay + state.gate.by) / 2 + 0.5 };
}

function nearValve() {
  return distanceToCellCentre(state.valve) < 1.35;
}

function nearGate() {
  const mid = gateMidpoint();
  return mid && Math.hypot(state.player.x - mid.x, state.player.y - mid.y) < 1.3;
}

function refreshPrompt() {
  if (nearValve() && !state.valve.used) {
    state.prompt = 'Press E — turn sluice valve (drains the flood)';
  } else if (nearGate() && state.gate && !state.gate.open) {
    state.prompt = state.hasKey
      ? 'Press E — unlock the shortcut gate'
      : 'Locked gate — the brass key opens this shortcut';
  } else {
    state.prompt = '';
  }
}

function tryInteract() {
  if (nearValve() && !state.valve.used) {
    state.valve.used = true;
    const drained = drainFlood(state.flood);
    state.shake = 0.55;
    audio.valveTurn();
    burstParticles(state.valve.x + 0.5, state.valve.y + 0.5, 22, '#57d7ff');
    addFloater(state.player.x, state.player.y - 1.1,
      `Sluice open — flood drained ${drained.toFixed(0)} rows!`, '#57d7ff');
    return;
  }
  if (nearGate() && state.gate && !state.gate.open) {
    const mid = gateMidpoint();
    if (state.hasKey) {
      state.gate.open = true;
      state.hasKey = false;
      state.shake = 0.5;
      audio.gateOpen();
      burstParticles(mid.x, mid.y, 20, '#ffc93c');
      addFloater(state.player.x, state.player.y - 1.1, 'Shortcut gate unlocked!', '#ffc93c');
    } else {
      audio.deadEndThud();
      state.flicker = 0.5;
      addFloater(state.player.x, state.player.y - 1.1, 'Locked — find the brass key', '#ffb03a');
    }
  }
}

function collectPickups() {
  if (!state.key.taken && distanceToCellCentre(state.key) < 0.62) {
    state.key.taken = true;
    state.hasKey = true;
    audio.keyPickup();
    burstParticles(state.key.x + 0.5, state.key.y + 0.5, 16, '#ffc93c');
    addFloater(state.player.x, state.player.y - 1.1, 'Brass key! Find the locked gate', '#ffc93c');
  }
  for (const pearl of state.pearls) {
    if (!pearl.taken && distanceToCellCentre(pearl) < 0.58) {
      pearl.taken = true;
      state.pearlsCollected += 1;
      audio.pearlPickup();
      burstParticles(pearl.x + 0.5, pearl.y + 0.5, 16, '#ffd7ef');
      addFloater(state.player.x, state.player.y - 1.1,
        `Tide pearl! ${state.pearlsCollected} / ${TOTAL_PEARLS}`, '#ffd7ef');
    }
  }
  for (const oil of state.oils) {
    if (!oil.taken && distanceToCellCentre(oil) < 0.58) {
      oil.taken = true;
      state.bottles += 1;
      state.oil = Math.min(100, state.oil + OIL_PER_BOTTLE);
      audio.oilPickup();
      burstParticles(oil.x + 0.5, oil.y + 0.5, 12, '#ffb03a');
      addFloater(state.player.x, state.player.y - 1.1, `+${OIL_PER_BOTTLE} lantern oil`, '#ffb03a');
    }
  }
}

// A tide sentry's claw lands: it steals lantern oil, the clock jumps, and
// the keeper is knocked back down the corridor. A short invulnerable window
// plus the sentry's own stun make escape always possible — the cost is
// real, never a death spiral.
function checkSentryContact() {
  if (state.sentryInvuln > 0) return;
  for (const sentry of state.sentries) {
    const dx = state.player.x - sentry.x;
    const dy = state.player.y - sentry.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= 0.58) continue;
    state.sentryHits += 1;
    state.oil = Math.max(0, state.oil - SENTRY_OIL_STEAL);
    state.timer += SENTRY_TIME_PENALTY;
    state.sentryInvuln = 2.5;
    sentry.stun = 1.6;
    const push = dist > 0.01 ? 5.2 / dist : 5.2;
    state.player.knockX = (dist > 0.01 ? dx * push : 5.2);
    state.player.knockY = (dist > 0.01 ? dy * push : 0);
    state.path = [];
    state.shake = 0.6;
    state.flicker = 0.8;
    audio.sentryHit();
    burstParticles(state.player.x, state.player.y, 20, '#c86bff', 2.0);
    addFloater(state.player.x, state.player.y - 1.1,
      `Tide sentry! -${SENTRY_OIL_STEAL} oil, +${SENTRY_TIME_PENALTY}s`, '#e3b3ff');
    announce('A tide sentry stole lantern oil.');
    return;
  }
}

function sweepBackToEntrance() {
  state.sweeps += 1;
  state.timer += SWEEP_TIME_PENALTY;
  state.submerged = 0;
  state.path = [];
  state.shake = 0.8;
  audio.splash();
  burstParticles(state.player.x, state.player.y, 30, '#57b6ff', 2.2);
  placePlayerAtCell(state.player, state.start.x, state.start.y);
  state.flood.surface = Math.min(state.maze.rows + 1.2, state.flood.surface + 2); // mercy drain
  snapCamera();
  addFloater(state.player.x, state.player.y - 1.1,
    `Swept back to the entrance! +${SWEEP_TIME_PENALTY}s`, '#ff8a7a');
  announce('Swept back to the entrance by the flood.');
}

function reachExit() {
  burstParticles(state.exit.x + 0.5, state.exit.y + 0.5, 42, '#ffc93c', 2.4);
  if (state.depthIndex < DEPTHS.length - 1) {
    audio.doorOpen();
    loadDepth(state.depthIndex + 1);
  } else {
    state.mode = 'win';
    state.winAge = 0;
    audio.fanfare();
    announce(`You escaped the tide in ${Math.round(state.timer)} seconds.`);
  }
}

function handleClick(point) {
  audio.unlock();
  const inRect = (rect) => rect && point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.height;
  if (inRect(state.ui.muteRect)) {
    state.muted = audio.toggleMute();
    return;
  }
  if (state.mode === 'win') {
    if (inRect(state.ui.playAgainRect)) resetRun();
    return;
  }
  if (state.mode !== 'play') return;
  if (point.x < ARENA.x || point.x > ARENA.x + ARENA.width
    || point.y < ARENA.y || point.y > ARENA.y + ARENA.height) return;
  const worldX = (point.x - ARENA.x + state.camera.x) / CELL_PIXELS;
  const worldY = (point.y - ARENA.y + state.camera.y) / CELL_PIXELS;
  // Clicking the valve or gate you are standing by uses it.
  const mid = gateMidpoint();
  if ((nearValve() && Math.hypot(worldX - (state.valve.x + 0.5), worldY - (state.valve.y + 0.5)) < 1)
    || (mid && nearGate() && Math.hypot(worldX - mid.x, worldY - mid.y) < 1)) {
    tryInteract();
    return;
  }
  const targetX = Math.max(0, Math.min(state.maze.cols - 1, Math.floor(worldX)));
  const targetY = Math.max(0, Math.min(state.maze.rows - 1, Math.floor(worldY)));
  const path = bfsPath(state.maze, state.player.cellX, state.player.cellY, targetX, targetY, state.gate);
  state.path = path.slice(1);
}

function handlePress(action) {
  audio.unlock();
  if (action === 'mute') state.muted = audio.toggleMute();
  else if (action === 'pause' && state.mode === 'play') state.mode = 'pause';
  else if (action === 'pause' && state.mode === 'pause') state.mode = 'play';
  else if (action === 'restart' && state.mode === 'win') resetRun();
  else if (action === 'restart' && state.mode === 'play') restartDepth();
  else if (action === 'interact' && state.mode === 'play') tryInteract();
  else if (action === 'confirm' && state.mode === 'win') resetRun();
  else if (action === 'confirm' && state.mode === 'pause') state.mode = 'play';
}

const input = createInput(canvas, toLogical);

function update(dt) {
  for (const action of input.takePresses()) handlePress(action);
  for (const point of input.takeClicks()) handleClick(point);

  // Ambient motion that runs even while paused/won (particles, floaters).
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 2.2 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const floater of state.floaters) {
    floater.y -= dt * 0.32;
    floater.life -= dt / 1.7;
  }
  state.floaters = state.floaters.filter((floater) => floater.life > 0);
  state.shake = Math.max(0, state.shake - dt * 2.4);
  state.flicker = Math.max(0, state.flicker - dt);
  if (state.bannerAlpha > 0) {
    state.bannerAge += dt;
    if (state.bannerAge > 2.6) state.bannerAlpha = Math.max(0, 1 - (state.bannerAge - 2.6) / 0.7);
  }
  if (state.mode === 'win') state.winAge += dt;
  if (state.mode !== 'play') return;

  state.timer += dt;
  state.depthTimer += dt;
  updateFlood(state.flood, dt);

  const inWater = isInWater(state.flood, state.player.y);
  const sprinting = input.isSprinting();
  const config = DEPTHS[state.depthIndex];
  const drain = config.oilDrain * (sprinting && state.player.moving ? 2.1 : 1) * (inWater ? 1.9 : 1);
  state.oil = Math.max(0, state.oil - drain * dt);

  // Movement: keyboard wins; otherwise follow a clicked corridor path.
  let desired = input.moveVector();
  if (desired.x !== 0 || desired.y !== 0) {
    state.path = [];
  } else if (state.path.length > 0) {
    const target = state.path[0];
    const dx = target.x + 0.5 - state.player.x;
    const dy = target.y + 0.5 - state.player.y;
    if (Math.hypot(dx, dy) < 0.14) state.path.shift();
    else desired = { x: dx / Math.hypot(dx, dy), y: dy / Math.hypot(dx, dy) };
  }
  const movement = updatePlayerMovement(state.player, state.maze, state.gate, desired,
    { sprinting, inWater, dt });
  if (movement.stride) {
    audio.footstep(inWater);
    if (inWater) burstParticles(state.player.x, state.player.y + 0.3, 3, '#9fd8ff', 0.8);
  }
  if (movement.enteredNewCell) {
    state.steps += 1;
    markExploredAroundPlayer();
    const { cellX, cellY } = state.player;
    const isSpecial = (cellX === state.start.x && cellY === state.start.y)
      || (cellX === state.exit.x && cellY === state.exit.y);
    const key = cellIndex(state.maze, cellX, cellY);
    if (!isSpecial && cellDegree(state.maze, cellX, cellY) === 1 && !state.seenDeadEnds.has(key)) {
      state.seenDeadEnds.add(key);
      state.flicker = 0.7;
      audio.deadEndThud();
      addFloater(state.player.x, state.player.y - 1.1, 'Dead end — the water gains', '#ffb03a');
    }
  }

  updateSentries(state.sentries, state.maze, state.gate, dt);
  state.sentryInvuln = Math.max(0, state.sentryInvuln - dt);
  checkSentryContact();
  collectPickups();
  refreshPrompt();

  // Flood pressure: warning bell, then the sweep if you stay under.
  state.bellCooldown -= dt;
  const rowsBelow = state.flood.surface - state.player.y;
  if (rowsBelow > 0.4 && rowsBelow < 2.4 && state.bellCooldown <= 0) {
    audio.warningBell();
    state.bellCooldown = 6;
  }
  if (isFullySubmerged(state.flood, state.player.y)) {
    state.submerged += dt;
    if (state.submerged >= SUBMERGED_LIMIT) sweepBackToEntrance();
  } else {
    state.submerged = Math.max(0, state.submerged - dt * 2);
  }

  state.dripTimer -= dt;
  if (state.dripTimer <= 0) {
    audio.ambientDrip();
    state.dripTimer = 1.6 + Math.random() * 3.2;
  }

  // Smooth camera follow, clamped to the maze.
  const targetX = Math.max(0, Math.min(state.maze.cols * CELL_PIXELS - ARENA.width,
    state.player.x * CELL_PIXELS - ARENA.width / 2));
  const targetY = Math.max(0, Math.min(state.maze.rows * CELL_PIXELS - ARENA.height,
    state.player.y * CELL_PIXELS - ARENA.height / 2));
  const follow = Math.min(1, dt * 6);
  state.camera.x += (targetX - state.camera.x) * follow;
  state.camera.y += (targetY - state.camera.y) * follow;

  if (distanceToCellCentre(state.exit) < 0.48) reachExit();
}

function publishGameSummary() {
  let exploredCount = 0;
  for (const cell of state.explored) exploredCount += cell;
  window.__game = {
    title: "The Sluicekeeper's Escape",
    mode: state.mode,
    depth: state.depthIndex + 1,
    timer: Math.round(state.timer * 10) / 10,
    steps: state.steps,
    oil: Math.round(state.oil),
    hasKey: state.hasKey,
    gateOpen: Boolean(state.gate && state.gate.open),
    player: { x: state.player.x, y: state.player.y, cellX: state.player.cellX, cellY: state.player.cellY },
    start: state.start,
    exit: state.exit,
    floodSurface: Math.round(state.flood.surface * 100) / 100,
    exploredCells: exploredCount,
    totalCells: state.maze.cols * state.maze.rows,
    depthsTotal: DEPTHS.length,
    pearls: state.pearlsCollected,
    pearlsTotal: TOTAL_PEARLS,
    pearlsInDepth: state.pearls.filter((p) => !p.taken).map((p) => ({ x: p.x, y: p.y })),
    sentryHits: state.sentryHits,
    camera: { x: state.camera.x, y: state.camera.y },
    mazeCols: state.maze.cols,
    mazeRows: state.maze.rows,
    mazeWalls: Array.from(state.maze.walls),
    gate: state.gate ? { ax: state.gate.ax, ay: state.gate.ay, bx: state.gate.bx, by: state.gate.by, open: state.gate.open } : null,
    sentries: state.sentries.map((s) => ({
      x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100, stun: Math.round(s.stun * 10) / 10,
    })),
  };
}

state.loadDepth = loadDepth;
state.snapCamera = snapCamera;
resetRun();

if (shotNumber) {
  stageShot(state, shotNumber);
  let painted = 0;
  const paintShot = () => {
    drawGame(ctx, state, 1.234);
    publishGameSummary();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paintShot);
} else {
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    drawGame(ctx, state, now / 1000);
    publishGameSummary();
  };
  requestAnimationFrame(frame);
}
