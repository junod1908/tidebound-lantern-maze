// Config: canvas layout and per-depth tuning numbers.
// Logical canvas is 1280x720; the maze arena sits left (916px wide), a slim
// 300px info panel right, and a hint bar along the bottom always shows the
// controls and the goal. Colours live in palettes.js, not here.

import { COLORS, DEPTH_PALETTES } from './palettes.js';

export { COLORS };

export const VIEW = { width: 1280, height: 720 };
export const ARENA = { x: 24, y: 24, width: 916, height: 616 };
export const PANEL = { x: 956, y: 24, width: 300, height: 616 };
export const HINT_BAR = { x: 24, y: 652, width: 1232, height: 44 };
export const CELL_PIXELS = 52;

// Five depths, each bigger than the last, flooding faster, burning lantern
// oil quicker and patrolled by more, faster tide sentries. New systems land
// early and then press harder: current channels arrive in Depth 2, sentries
// start hunting up close in Depth 3. Flood and oil-drain rates are the
// gentler V2 numbers, so a wrong turn costs time without ending the run.
export const DEPTHS = [
  { cols: 21, rows: 15, floodSpeed: 0.050, oilDrain: 0.48, sentries: 1, sentrySpeed: 1.10, pearls: 4,
    name: 'The Shallows', currents: 0, huntRadius: 0, huntSpeed: 1,
    intro: 'Reach the golden EXIT. Dodge the tide sentry!',
    palette: DEPTH_PALETTES[0] },
  { cols: 25, rows: 17, floodSpeed: 0.062, oilDrain: 0.54, sentries: 2, sentrySpeed: 1.30, pearls: 5,
    name: 'The Sunlit Halls', currents: 6, huntRadius: 0, huntSpeed: 1,
    intro: 'Cyan currents shove you — sprint through or route around!',
    palette: DEPTH_PALETTES[1] },
  { cols: 29, rows: 21, floodSpeed: 0.075, oilDrain: 0.60, sentries: 3, sentrySpeed: 1.50, pearls: 6,
    name: 'The Coral Vault', currents: 11, huntRadius: 5, huntSpeed: 1.28,
    intro: 'Sentries HUNT when you come close. Keep moving!',
    palette: DEPTH_PALETTES[2] },
  { cols: 33, rows: 23, floodSpeed: 0.088, oilDrain: 0.66, sentries: 4, sentrySpeed: 1.70, pearls: 7,
    name: 'The Jade Vault', currents: 15, huntRadius: 6, huntSpeed: 1.32,
    intro: 'Faster flood, keener hunters. Reach the golden EXIT!',
    palette: DEPTH_PALETTES[3] },
  { cols: 37, rows: 27, floodSpeed: 0.102, oilDrain: 0.72, sentries: 6, sentrySpeed: 1.90, pearls: 8,
    name: 'The Indigo Deep', currents: 19, huntRadius: 7, huntSpeed: 1.38,
    intro: 'Currents, hunters, rising water. Climb to the dawn!',
    palette: DEPTH_PALETTES[4] },
];
export const CURRENT_PUSH = 1.7; // cells/sec a current channel shoves the keeper
export const TOTAL_PEARLS = DEPTHS.reduce((sum, d) => sum + d.pearls, 0);
export const SENTRY_OIL_STEAL = 18; // lantern oil lost on sentry contact
export const SENTRY_TIME_PENALTY = 5; // seconds added on sentry contact

export const PLAYER_RADIUS = 0.27; // in cell units
export const WALK_SPEED = 4.15; // cells per second
export const SPRINT_MULTIPLIER = 1.55;
export const WATER_SPEED_FACTOR = 0.52;
export const SUBMERGED_LIMIT = 2.5; // seconds fully under before being swept back
export const SWEEP_TIME_PENALTY = 15; // seconds added to the run timer
export const OIL_PER_BOTTLE = 38;
export const VALVE_DRAIN_ROWS = 4;
export const PEARL_STREAK_WINDOW = 12; // seconds to chain tide pearls
export const PEARL_STREAK_OIL = 6; // bonus oil from the third chained pearl on
