// Actions: everything the keeper can trigger — valve, gate, pickups,
// sentry contact, the flood sweep, reaching the exit, clicks and key
// presses. Each action pays out in sound, particles and a floater at once,
// so cause and effect land in the same frame.

import {
  ARENA, CELL_PIXELS, DEPTHS, OIL_PER_BOTTLE, PEARL_STREAK_OIL,
  PEARL_STREAK_WINDOW, SENTRY_OIL_STEAL, SENTRY_TIME_PENALTY,
  SWEEP_TIME_PENALTY, TOTAL_PEARLS,
} from './config.js';
import { bfsPath, cellIndex } from './maze.js';
import { drainFlood } from './flood.js';
import { placePlayerAtCell } from './player.js';
import { burstParticles, confettiBurst, ringParticle, splashParticles } from './particles.js';
import { activeGates, addFloater, loadDepth, resetRun, restartDepth, snapCamera } from './state.js';

function distanceToCellCentre(state, cell) {
  return Math.hypot(state.player.x - (cell.x + 0.5), state.player.y - (cell.y + 0.5));
}

export function gateMidpoint(state, gate = state.gate) {
  if (!gate) return null;
  return { x: (gate.ax + gate.bx) / 2 + 0.5, y: (gate.ay + gate.by) / 2 + 0.5 };
}

export function nearValve(state) {
  return distanceToCellCentre(state, state.valve) < 1.35;
}

export function nearGate(state, gate = state.gate) {
  const mid = gateMidpoint(state, gate);
  return mid && Math.hypot(state.player.x - mid.x, state.player.y - mid.y) < 1.3;
}

export function nearSluiceGate(state) {
  return nearGate(state, state.sluiceGate);
}

export function refreshPrompt(state) {
  if (state.inCurrent) {
    state.prompt = 'Current! It shoves you — sprint against it or ride it';
  } else if (nearValve(state) && !state.valve.used) {
    state.prompt = 'Press E — valve: drain + open sluice gate';
  } else if (nearGate(state) && state.gate && !state.gate.open) {
    state.prompt = state.hasKey
      ? 'Press E — unlock the brass shortcut gate'
      : 'Locked brass gate — the brass key opens this shortcut';
  } else if (nearSluiceGate(state) && state.sluiceGate && !state.sluiceGate.open) {
    state.prompt = 'Sluice gate — turn the valve to open this route';
  } else {
    state.prompt = '';
  }
}

// Returns true when something actually happened, so a buffered E press
// (120ms) can keep trying until the keeper steps into range.
export function tryInteract(state, audio) {
  if (nearValve(state) && !state.valve.used) {
    state.valve.used = true;
    const drained = drainFlood(state.flood);
    // The valve is a route choice, not just a drain: it also grinds the
    // sluice gate open somewhere in the maze — a second shortcut that
    // rivals the brass-key route, marked cyan on the map.
    const sluiceOpened = Boolean(state.sluiceGate && !state.sluiceGate.open);
    if (sluiceOpened) {
      state.sluiceGate.open = true;
      const mid = gateMidpoint(state, state.sluiceGate);
      burstParticles(state.particles, mid.x, mid.y, 24, '#22d3ee', 1.9, 'drop');
      ringParticle(state.particles, mid.x, mid.y, '#22d3ee');
      audio.gateOpen();
    }
    state.shake = 0.45;
    state.squash = 0.35;
    audio.valveTurn();
    burstParticles(state.particles, state.valve.x + 0.5, state.valve.y + 0.5, 22, '#38bdf8', 1.8, 'drop');
    splashParticles(state.particles, state.valve.x + 0.5, state.valve.y + 0.6, 16);
    ringParticle(state.particles, state.valve.x + 0.5, state.valve.y + 0.5, '#38bdf8');
    addFloater(state, state.player.x, state.player.y - 1.1,
      sluiceOpened
        ? `Sluice gate open — new route! Flood drained ${drained.toFixed(0)} row${Math.round(drained) === 1 ? '' : 's'}`
        : `Sluice open — flood drained ${drained.toFixed(0)} row${Math.round(drained) === 1 ? '' : 's'}!`, '#0369a1');
    return true;
  }
  if (nearGate(state) && state.gate && !state.gate.open) {
    const mid = gateMidpoint(state);
    if (state.hasKey) {
      state.gate.open = true;
      state.hasKey = false;
      state.shake = 0.4;
      state.squash = 0.35;
      audio.gateOpen();
      burstParticles(state.particles, mid.x, mid.y, 20, '#ffc21c', 1.8, 'spark');
      ringParticle(state.particles, mid.x, mid.y, '#ffc21c');
      addFloater(state, state.player.x, state.player.y - 1.1, 'Shortcut gate unlocked!', '#92400e');
    } else {
      audio.deadEndThud();
      state.flicker = 0.5;
      state.squash = 0.3;
      addFloater(state, state.player.x, state.player.y - 1.1, 'Locked — find the brass key', '#92400e');
    }
    return true;
  }
  return false;
}

export function collectPickups(state, audio) {
  if (!state.key.taken && distanceToCellCentre(state, state.key) < 0.62) {
    state.key.taken = true;
    state.hasKey = true;
    state.squash = 0.4;
    audio.keyPickup();
    burstParticles(state.particles, state.key.x + 0.5, state.key.y + 0.5, 16, '#ffc21c', 1.7, 'spark');
    addFloater(state, state.player.x, state.player.y - 1.1, 'Brass key! Find the locked gate', '#92400e');
  }
  for (const pearl of state.pearls) {
    if (!pearl.taken && distanceToCellCentre(state, pearl) < 0.58) {
      pearl.taken = true;
      state.pearlsCollected += 1;
      // Pearl streak: chain pearls inside the window and the chime climbs;
      // from the third link the streak itself refills lantern oil, so a
      // brave dead-end detour can pay for the next one.
      state.pearlStreak = state.pearlStreakTimer > 0 ? state.pearlStreak + 1 : 1;
      state.pearlStreakTimer = PEARL_STREAK_WINDOW;
      state.squash = 0.4;
      audio.pearlPickup(state.pearlStreak);
      burstParticles(state.particles, pearl.x + 0.5, pearl.y + 0.5, 18, '#f9a8d4', 1.7, 'spark');
      burstParticles(state.particles, pearl.x + 0.5, pearl.y + 0.5, 8, '#ffffff', 1.1, 'spark');
      if (state.pearlStreak >= 3) {
        state.oil = Math.min(100, state.oil + PEARL_STREAK_OIL);
        audio.streakBonus();
        addFloater(state, state.player.x, state.player.y - 1.1,
          `Pearl streak x${state.pearlStreak}! +${PEARL_STREAK_OIL} oil`, '#be185d');
      } else {
        addFloater(state, state.player.x, state.player.y - 1.1,
          `Tide pearl! ${state.pearlsCollected} / ${TOTAL_PEARLS}`, '#be185d');
      }
    }
  }
  for (const oil of state.oils) {
    if (!oil.taken && distanceToCellCentre(state, oil) < 0.58) {
      oil.taken = true;
      state.bottles += 1;
      state.oil = Math.min(100, state.oil + OIL_PER_BOTTLE);
      state.lowOilWarned = false;
      state.squash = 0.4;
      audio.oilPickup();
      burstParticles(state.particles, oil.x + 0.5, oil.y + 0.5, 14, '#f59e0b', 1.6, 'spark');
      addFloater(state, state.player.x, state.player.y - 1.1, `+${OIL_PER_BOTTLE} lantern oil`, '#92400e');
    }
  }
}

// A tide sentry's claw lands: it steals lantern oil, the clock jumps, and
// the keeper is knocked back down the corridor. A short invulnerable window
// plus the sentry's own stun make escape always possible — the cost is
// real, never a death spiral.
export function checkSentryContact(state, audio) {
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
    state.shake = 0.55;
    state.flicker = 0.8;
    state.squash = 0.6;
    audio.sentryHit();
    burstParticles(state.particles, state.player.x, state.player.y, 22, '#a855f7', 2.1);
    ringParticle(state.particles, state.player.x, state.player.y, '#e11d48');
    addFloater(state, state.player.x, state.player.y - 1.1,
      `Tide sentry! -${SENTRY_OIL_STEAL} oil, +${SENTRY_TIME_PENALTY}s`, '#6b21a8');
    state.announce('A tide sentry stole lantern oil.');
    return;
  }
}

export function sweepBackToEntrance(state, audio) {
  state.sweeps += 1;
  state.timer += SWEEP_TIME_PENALTY;
  state.submerged = 0;
  state.path = [];
  state.shake = 0.7;
  state.squash = 0.6;
  audio.splash();
  splashParticles(state.particles, state.player.x, state.player.y, 26);
  burstParticles(state.particles, state.player.x, state.player.y, 24, '#38bdf8', 2.2, 'drop');
  placePlayerAtCell(state.player, state.start.x, state.start.y);
  state.flood.surface = Math.min(state.maze.rows + 1.2, state.flood.surface + 2); // mercy drain
  snapCamera(state);
  addFloater(state, state.player.x, state.player.y - 1.1,
    `Swept back to the entrance! +${SWEEP_TIME_PENALTY}s`, '#b91c1c');
  state.announce('Swept back to the entrance by the flood.');
}

// Reaching the golden door pays out immediately — confetti, a chime and a
// golden sweep into the next depth — so the finish of each depth lands
// before the next maze even settles.
export function reachExit(state, audio) {
  if (state.depthIndex < DEPTHS.length - 1) {
    audio.doorOpen();
    audio.depthChime();
    loadDepth(state, state.depthIndex + 1);
    state.transition = 0.9;
    state.squash = 0.5;
    confettiBurst(state.particles, state.player.x, state.player.y - 0.4, 46);
    ringParticle(state.particles, state.player.x, state.player.y, '#ffc21c');
  } else {
    state.mode = 'win';
    state.winAge = 0;
    state.transition = 0.9;
    audio.fanfare();
    confettiBurst(state.particles, state.exit.x + 0.5, state.exit.y + 0.3, 60);
    state.announce(`You escaped the tide in ${Math.round(state.timer)} seconds.`);
  }
}

export function handleClick(state, audio, point) {
  audio.unlock();
  const inRect = (rect) => rect && point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.height;
  if (inRect(state.ui.muteRect)) {
    state.muted = audio.toggleMute();
    return;
  }
  if (state.mode === 'win') {
    if (inRect(state.ui.playAgainRect)) resetRun(state);
    return;
  }
  if (state.mode !== 'play') return;
  if (point.x < ARENA.x || point.x > ARENA.x + ARENA.width
    || point.y < ARENA.y || point.y > ARENA.y + ARENA.height) return;
  const worldX = (point.x - ARENA.x + state.camera.x) / CELL_PIXELS;
  const worldY = (point.y - ARENA.y + state.camera.y) / CELL_PIXELS;
  // Clicking the valve or gate you are standing by uses it.
  const mid = gateMidpoint(state);
  if ((nearValve(state) && Math.hypot(worldX - (state.valve.x + 0.5), worldY - (state.valve.y + 0.5)) < 1)
    || (mid && nearGate(state) && Math.hypot(worldX - mid.x, worldY - mid.y) < 1)) {
    tryInteract(state, audio);
    return;
  }
  const targetX = Math.max(0, Math.min(state.maze.cols - 1, Math.floor(worldX)));
  const targetY = Math.max(0, Math.min(state.maze.rows - 1, Math.floor(worldY)));
  // Click-to-walk only routes through corridors already on your map: the
  // maze must be explored on foot before it can be retraced by click.
  if (!state.explored[cellIndex(state.maze, targetX, targetY)]) {
    state.path = [];
    addFloater(state, state.player.x, state.player.y - 1.1, 'Uncharted — walk there first', '#475569');
    return;
  }
  const path = bfsPath(state.maze, state.player.cellX, state.player.cellY,
    targetX, targetY, activeGates(state), state.explored);
  state.path = path.slice(1);
}

export function handlePress(state, audio, action) {
  audio.unlock();
  if (action === 'mute') state.muted = audio.toggleMute();
  else if (action === 'pause' && state.mode === 'play') state.mode = 'pause';
  else if (action === 'pause' && state.mode === 'pause') state.mode = 'play';
  else if (action === 'restart' && state.mode === 'win') resetRun(state);
  else if (action === 'restart' && state.mode === 'play') restartDepth(state);
  else if (action === 'interact' && state.mode === 'play') {
    if (!tryInteract(state, audio)) state.interactBuffer = 0.12; // 120ms input buffer
  } else if (action === 'confirm' && state.mode === 'win') resetRun(state);
  else if (action === 'confirm' && state.mode === 'pause') state.mode = 'play';
}
