// Player: keeper movement — acceleration, wall sliding, knockback, currents.
// Feel tuning, measured: acceleration blend 30/s reaches 90% of top speed
// in ~77ms (answers at once, no skating), stopping blend 36/s halts in
// ~64ms, and a 120ms input buffer (actions.js) honours an E press made
// just before stepping into valve/gate range. Position is in cell units.

import { PLAYER_RADIUS, SPRINT_MULTIPLIER, WALK_SPEED, WATER_SPEED_FACTOR } from './config.js';
import { circleHitsRects, wallRectsNear } from './maze.js';

export function createPlayer(cellX, cellY) {
  return {
    x: cellX + 0.5,
    y: cellY + 0.5,
    vx: 0,
    vy: 0,
    facing: 1, // 1 = right, -1 = left (lantern side)
    bobPhase: 0,
    moving: false,
    cellX,
    cellY,
    strideAccumulator: 0,
    knockX: 0, // sentry knockback velocity (cells/sec), decays fast
    knockY: 0,
  };
}

export function placePlayerAtCell(player, cellX, cellY) {
  player.x = cellX + 0.5;
  player.y = cellY + 0.5;
  player.vx = 0;
  player.vy = 0;
  player.cellX = cellX;
  player.cellY = cellY;
}

// desired: unit vector the player wants to move in (keyboard or click-path).
// Returns { enteredNewCell, stride } so the caller can count steps and play
// footstep sounds.
export function updatePlayerMovement(player, maze, gate, desired, { sprinting, inWater, dt, pushX = 0, pushY = 0 }) {
  let speed = WALK_SPEED;
  if (sprinting) speed *= SPRINT_MULTIPLIER;
  if (inWater) speed *= WATER_SPEED_FACTOR;
  const accel = desired.x !== 0 || desired.y !== 0 ? 30 : 36; // 90% speed in ~77ms
  const blend = Math.min(1, accel * dt);
  player.vx += (desired.x * speed - player.vx) * blend;
  player.vy += (desired.y * speed - player.vy) * blend;
  if (Math.abs(player.vx) < 0.02) player.vx = 0;
  if (Math.abs(player.vy) < 0.02) player.vy = 0;

  // Sentry knockback shoves the keeper before voluntary movement applies.
  if (player.knockX !== 0 || player.knockY !== 0) {
    const kRects = wallRectsNear(maze, Math.floor(player.x), Math.floor(player.y), gate);
    const kx = player.x + player.knockX * dt;
    if (!circleHitsRects(kx, player.y, PLAYER_RADIUS, kRects)) player.x = kx;
    const ky = player.y + player.knockY * dt;
    if (!circleHitsRects(player.x, ky, PLAYER_RADIUS, kRects)) player.y = ky;
    const decay = Math.exp(-7 * dt);
    player.knockX *= decay;
    player.knockY *= decay;
    if (Math.hypot(player.knockX, player.knockY) < 0.15) { player.knockX = 0; player.knockY = 0; }
  }
  // A current channel shoves the keeper whether they walk or stand; the
  // shove resolves against walls like any other motion, so it can pin you
  // against a bend but never push you through stone.
  if (pushX !== 0 || pushY !== 0) {
    const pRects = wallRectsNear(maze, Math.floor(player.x), Math.floor(player.y), gate);
    const px = player.x + pushX * dt;
    if (!circleHitsRects(px, player.y, PLAYER_RADIUS, pRects)) player.x = px;
    const py = player.y + pushY * dt;
    if (!circleHitsRects(player.x, py, PLAYER_RADIUS, pRects)) player.y = py;
  }
  const rects = wallRectsNear(maze, Math.floor(player.x), Math.floor(player.y), gate);
  const nextX = player.x + player.vx * dt;
  if (!circleHitsRects(nextX, player.y, PLAYER_RADIUS, rects)) player.x = nextX;
  else player.vx = 0;
  const nextY = player.y + player.vy * dt;
  if (!circleHitsRects(player.x, nextY, PLAYER_RADIUS, rects)) player.y = nextY;
  else player.vy = 0;
  player.x = Math.max(PLAYER_RADIUS, Math.min(maze.cols - PLAYER_RADIUS, player.x));
  player.y = Math.max(PLAYER_RADIUS, Math.min(maze.rows - PLAYER_RADIUS, player.y));

  const speedNow = Math.hypot(player.vx, player.vy);
  player.moving = speedNow > 0.25 || Math.hypot(pushX, pushY) > 0.1;
  if (player.vx > 0.2) player.facing = 1;
  else if (player.vx < -0.2) player.facing = -1;
  if (player.moving) player.bobPhase += dt * (sprinting ? 13 : 9.5);
  player.strideAccumulator += speedNow * dt;
  let stride = false;
  if (player.strideAccumulator > 0.52) {
    player.strideAccumulator = 0;
    stride = player.moving;
  }

  const cellX = Math.floor(player.x);
  const cellY = Math.floor(player.y);
  const enteredNewCell = cellX !== player.cellX || cellY !== player.cellY;
  player.cellX = cellX;
  player.cellY = cellY;
  return { enteredNewCell, stride, speedNow };
}
