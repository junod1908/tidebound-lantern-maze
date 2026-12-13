// Update: one frame of simulation — timers, flood, oil, movement, sentries.
// Ambient juice (particles, floaters, banner, shake, squash, the golden
// depth sweep) keeps moving even while paused or won; the run itself only
// advances in play mode.

import { ARENA, CELL_PIXELS, CURRENT_PUSH, DEPTHS, SUBMERGED_LIMIT } from './config.js';
import { cellDegree, cellIndex, deadEndWarning } from './maze.js';
import { isFullySubmerged, isInWater, updateFlood } from './flood.js';
import { updatePlayerMovement } from './player.js';
import { updateSentries } from './sentries.js';
import { burstParticles, splashParticles, updateParticles } from './particles.js';
import { activeGates, addFloater, markExploredAroundPlayer } from './state.js';
import {
  checkSentryContact, collectPickups, handleClick, handlePress,
  reachExit, refreshPrompt, sweepBackToEntrance, tryInteract,
} from './actions.js';

export function updateGame(state, input, audio, dt) {
  for (const action of input.takePresses()) handlePress(state, audio, action);
  for (const point of input.takeClicks()) handleClick(state, audio, point);

  state.particles = updateParticles(state.particles, dt);
  for (const floater of state.floaters) {
    floater.y -= dt * 0.32;
    floater.life -= dt / 1.7;
  }
  state.floaters = state.floaters.filter((floater) => floater.life > 0);
  state.shake = Math.max(0, state.shake - dt * 2.4);
  state.flicker = Math.max(0, state.flicker - dt);
  state.squash = Math.max(0, state.squash - dt * 2.6);
  state.transition = Math.max(0, state.transition - dt);
  if (state.bannerAlpha > 0) {
    state.bannerAge += dt;
    if (state.bannerAge > 2.6) state.bannerAlpha = Math.max(0, 1 - (state.bannerAge - 2.6) / 0.7);
  }
  if (state.mode === 'win') state.winAge += dt;
  if (state.mode !== 'play') return;

  state.timer += dt;
  state.depthTimer += dt;
  updateFlood(state.flood, dt);
  if (state.pearlStreakTimer > 0) {
    state.pearlStreakTimer -= dt;
    if (state.pearlStreakTimer <= 0) state.pearlStreak = 0;
  }
  if (state.interactBuffer > 0) {
    state.interactBuffer -= dt;
    if (tryInteract(state, audio)) state.interactBuffer = 0;
  }

  const inWater = isInWater(state.flood, state.player.y);
  const sprinting = input.isSprinting();
  const config = DEPTHS[state.depthIndex];
  const drain = config.oilDrain * (sprinting && state.player.moving ? 2.1 : 1) * (inWater ? 1.9 : 1);
  state.oil = Math.max(0, state.oil - drain * dt);
  if (state.oil < 25 && !state.lowOilWarned) {
    state.lowOilWarned = true;
    audio.lowOil();
    addFloater(state, state.player.x, state.player.y - 1.1, 'Lantern low — find oil!', '#b45309');
  }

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
  const current = state.currentMap.get(cellIndex(state.maze, state.player.cellX, state.player.cellY));
  const wasInCurrent = state.inCurrent;
  state.inCurrent = Boolean(current);
  if (state.inCurrent && !wasInCurrent) {
    audio.currentSplash();
    splashParticles(state.particles, state.player.x, state.player.y + 0.3, 12);
  }
  const movement = updatePlayerMovement(state.player, state.maze, activeGates(state), desired, {
    sprinting, inWater, dt,
    pushX: current ? current.dx * CURRENT_PUSH : 0,
    pushY: current ? current.dy * CURRENT_PUSH : 0,
  });
  // Fading wake behind the keeper: splash trail in water, dust on stone.
  state.trailTimer -= dt;
  if (state.player.moving && state.trailTimer <= 0) {
    state.trailTimer = 0.055;
    state.trail.push({ x: state.player.x, y: state.player.y + 0.34, life: 0.55, wet: inWater });
    if (state.trail.length > 26) state.trail.shift();
  }
  for (const drop of state.trail) drop.life -= dt;
  state.trail = state.trail.filter((drop) => drop.life > 0);
  if (movement.stride) {
    audio.footstep(inWater);
    if (inWater) splashParticles(state.particles, state.player.x, state.player.y + 0.34, 5);
    else if (sprinting) burstParticles(state.particles, state.player.x, state.player.y + 0.34, 3, '#fff3c4', 0.7);
  }
  if (movement.enteredNewCell) {
    state.steps += 1;
    markExploredAroundPlayer(state);
    const { cellX, cellY } = state.player;
    const isSpecial = (cellX === state.start.x && cellY === state.start.y)
      || (cellX === state.exit.x && cellY === state.exit.y);
    const key = cellIndex(state.maze, cellX, cellY);
    if (!isSpecial && cellDegree(state.maze, cellX, cellY) === 1 && !state.seenDeadEnds.has(key)) {
      state.seenDeadEnds.add(key);
      state.flicker = 0.7;
      state.squash = Math.max(state.squash, 0.3);
      audio.deadEndThud();
      addFloater(state, state.player.x, state.player.y - 1.1, 'Dead end — the water gains', '#b45309');
    }
  }

  // Still-air telegraph: a dead end within two corridor steps announces
  // itself BEFORE the keeper commits — the lantern gutters in pulses, dust
  // motes hang in the corridor mouth (render.js), a faint echo sounds, and
  // a small floater whispers once per dead end. Entering one still thuds.
  state.deadEndWarnCooldown = Math.max(0, state.deadEndWarnCooldown - dt);
  const cue = deadEndWarning(state.maze, state.player.cellX, state.player.cellY, activeGates(state));
  state.deadEndCue = cue
    && !(cue.x === state.start.x && cue.y === state.start.y)
    && !(cue.x === state.exit.x && cue.y === state.exit.y)
    ? cue : null;
  if (state.deadEndCue) {
    const { dist } = state.deadEndCue;
    // Lantern flicker pulses, quicker and deeper the closer the dead end.
    const period = dist === 1 ? 0.55 : 0.95;
    if ((state.timer % period) < 0.22) {
      state.flicker = Math.max(state.flicker, dist === 1 ? 0.34 : 0.2);
    }
    const cueKey = cellIndex(state.maze, state.deadEndCue.x, state.deadEndCue.y);
    if (!state.warnedDeadEnds.has(cueKey) && state.deadEndWarnCooldown <= 0) {
      state.warnedDeadEnds.add(cueKey);
      state.deadEndWarnCooldown = 4;
      audio.deadEndEcho(dist);
      addFloater(state,
        (state.player.x + state.deadEndCue.x + 0.5) / 2,
        (state.player.y + state.deadEndCue.y + 0.5) / 2 - 0.55,
        dist === 1 ? 'Still air — dead end ahead' : 'Faint echo — dead end near',
        '#92600f', { size: 16, alpha: 0.88 });
    }
  }

  updateSentries(state.sentries, state.maze, activeGates(state), dt, state.player, config.huntRadius, config.huntSpeed);
  state.sentryInvuln = Math.max(0, state.sentryInvuln - dt);
  // A sentry closing in warns before it bites: a short two-tone cue, at
  // most once every few seconds, so the hunt is heard as well as seen.
  state.warnCooldown -= dt;
  const sentryNear = state.sentries.some((sentry) => sentry.stun <= 0
    && Math.hypot(state.player.x - sentry.x, state.player.y - sentry.y) < 2.8);
  if (sentryNear && state.warnCooldown <= 0 && state.sentryInvuln <= 0) {
    audio.sentryWarn();
    state.warnCooldown = 3.5;
  }
  checkSentryContact(state, audio);
  collectPickups(state, audio);
  refreshPrompt(state);

  // Flood pressure: warning bell, then the sweep if you stay under.
  state.bellCooldown -= dt;
  const rowsBelow = state.flood.surface - state.player.y;
  if (rowsBelow > 0.4 && rowsBelow < 2.4 && state.bellCooldown <= 0) {
    audio.warningBell();
    state.bellCooldown = 6;
  }
  if (isFullySubmerged(state.flood, state.player.y)) {
    state.submerged += dt;
    if (state.submerged >= SUBMERGED_LIMIT) sweepBackToEntrance(state, audio);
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

  if (Math.hypot(state.player.x - (state.exit.x + 0.5), state.player.y - (state.exit.y + 0.5)) < 0.48) {
    reachExit(state, audio);
  }
}
