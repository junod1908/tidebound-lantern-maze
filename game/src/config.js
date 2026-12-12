// Tidebound Lantern — shared layout, depth tuning and palette.
// Logical canvas is 1280x720; the maze arena sits left, the info panel right,
// and a hint bar along the bottom always shows controls and goal.

export const VIEW = { width: 1280, height: 720 };
export const ARENA = { x: 24, y: 24, width: 856, height: 616 };
export const PANEL = { x: 896, y: 24, width: 360, height: 616 };
export const HINT_BAR = { x: 24, y: 652, width: 1232, height: 44 };
export const CELL_PIXELS = 52;

// Each depth is bigger, floods faster and burns lantern oil quicker, so the
// same systems (flood, oil, key, sluice) press harder for a stated reason.
export const DEPTHS = [
  { cols: 21, rows: 15, floodSpeed: 0.060, oilDrain: 0.50, name: 'Depth 1 — The Shallows' },
  { cols: 27, rows: 19, floodSpeed: 0.076, oilDrain: 0.58, name: 'Depth 2 — The Sunken Halls' },
  { cols: 33, rows: 23, floodSpeed: 0.092, oilDrain: 0.66, name: 'Depth 3 — The Drowned Vault' },
];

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
  cloak: '#f26d1d',
  cloakDark: '#c24e0e',
  danger: '#ff5a4e',
  oil: '#ffb03a',
};
