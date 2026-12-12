// Tidebound Lantern — shared layout, depth tuning and palette.
// Logical canvas is 1280x720; the maze arena sits left, the info panel right,
// and a hint bar along the bottom always shows controls and goal.

export const VIEW = { width: 1280, height: 720 };
export const ARENA = { x: 24, y: 24, width: 856, height: 616 };
export const PANEL = { x: 896, y: 24, width: 360, height: 616 };
export const HINT_BAR = { x: 24, y: 652, width: 1232, height: 44 };
export const CELL_PIXELS = 52;

// Five depths, each bigger than the last, flooding faster, burning lantern
// oil quicker and patrolled by more, faster tide sentries — the same systems
// (flood, oil, key, sluice, sentries, pearls) press harder for a stated reason.
export const DEPTHS = [
  { cols: 21, rows: 15, floodSpeed: 0.050, oilDrain: 0.48, sentries: 1, sentrySpeed: 1.10, pearls: 4, name: 'Depth 1 — The Shallows' },
  { cols: 25, rows: 17, floodSpeed: 0.062, oilDrain: 0.54, sentries: 2, sentrySpeed: 1.30, pearls: 5, name: 'Depth 2 — The Sunken Halls' },
  { cols: 29, rows: 21, floodSpeed: 0.075, oilDrain: 0.60, sentries: 3, sentrySpeed: 1.50, pearls: 6, name: 'Depth 3 — The Crab Galleries' },
  { cols: 33, rows: 23, floodSpeed: 0.088, oilDrain: 0.66, sentries: 4, sentrySpeed: 1.70, pearls: 7, name: 'Depth 4 — The Drowned Vault' },
  { cols: 37, rows: 27, floodSpeed: 0.102, oilDrain: 0.72, sentries: 6, sentrySpeed: 1.90, pearls: 8, name: 'Depth 5 — The Keeper\'s Deep' },
];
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

export const COLORS = {
  page: '#0b1220',
  panel: '#13202e',
  panelEdge: '#2b4a5e',
  parchment: '#e8d5a8',
  ink: '#f4ecd8',
  muted: '#9db8c4',
  wall: '#14505c',
  wallTop: '#1e7282',
  wallEdge: '#0a2e38',
  floorA: '#d9c49a',
  floorB: '#cdb586',
  water: 'rgba(24, 110, 190, 0.55)',
  waterDeep: 'rgba(10, 64, 140, 0.72)',
  gold: '#ffc93c',
  goldDark: '#b97e10',
  cloak: '#e0113a', // crimson — never confused with the golden exit
  cloakDark: '#8f021d',
  sentry: '#7b2ff7', // violet tide-crab shell
  sentryDark: '#4a148c',
  sentryClaw: '#ff7ad9',
  pearl: '#ffeef7',
  danger: '#ff5a4e',
  oil: '#ffb03a',
};
