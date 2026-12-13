// Flood: the rising water surface that climbs from below.
// The rising flood: a water surface (in cell rows, measured from the top of
// the maze) that climbs from below. Wading slows you and burns oil faster;
// staying fully under too long sweeps you back to the depth entrance.

import { VALVE_DRAIN_ROWS } from './config.js';

export function createFlood(rows, riseSpeed) {
  return {
    rows,
    surface: rows + 1.2, // starts just below the maze floor
    riseSpeed,
    graceSeconds: 7, // breathing room before the water starts climbing
    totalDrained: 0,
  };
}

export function updateFlood(flood, dt) {
  if (flood.graceSeconds > 0) {
    flood.graceSeconds -= dt;
    return;
  }
  flood.surface = Math.max(-0.5, flood.surface - flood.riseSpeed * dt);
}

// Turning the sluice valve pushes the surface back down a few rows, once.
export function drainFlood(flood) {
  const before = flood.surface;
  flood.surface = Math.min(flood.rows + 1.2, flood.surface + VALVE_DRAIN_ROWS);
  flood.totalDrained += flood.surface - before;
  return flood.surface - before;
}

export function isInWater(flood, playerY) {
  return playerY + 0.25 > flood.surface;
}

export function isFullySubmerged(flood, playerY) {
  return playerY - 0.1 > flood.surface;
}

// Fraction of the maze height that is under water: 0 = surface still at or
// below the maze floor, 1 = surface has reached the top. The HUD gauge, the
// minimap line and the visible waterline all read this same number.
export function floodProgress(flood) {
  return Math.max(0, Math.min(1, (flood.rows - flood.surface) / flood.rows));
}
