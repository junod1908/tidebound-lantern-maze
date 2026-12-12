// Deterministic screenshot staging behind ?shot=1..4 (with ?seed=). Each shot
// freezes the timer and flood and poses a real mid-game state:
//   1 cover — Depth 3 mid-run: crimson keeper, dry golden EXIT, flood below,
//             a violet tide sentry patrolling the same frame, pearls counted
//   2 start — Depth 1 entrance: keeper, goal, controls and threat readable
//   3 sluice — Depth 4 at the valve, key in hand, sentry closing in
//   4 win   — dawn escape screen with the full run tally
// Flood levels are set as a fraction of the maze height, exactly what the
// HUD gauge reports, so gauge, minimap line and visible water always agree.
// The boot code attaches loadDepth/snapCamera to the state.

import { ARENA, CELL_PIXELS } from './config.js';
import { bfsPath, cellIndex, openNeighbours } from './maze.js';

function markRadius(state, centreX, centreY, radius) {
  for (let y = Math.floor(centreY - radius); y <= centreY + radius; y += 1) {
    for (let x = Math.floor(centreX - radius); x <= centreX + radius; x += 1) {
      if (x < 0 || y < 0 || x >= state.maze.cols || y >= state.maze.rows) continue;
      if (Math.hypot(x - centreX, y - centreY) <= radius) {
        state.explored[cellIndex(state.maze, x, y)] = 1;
      }
    }
  }
}

function markExploredAlongPath(state, path, uptoIndex, radius) {
  for (let i = 0; i <= Math.min(uptoIndex, path.length - 1); i += 1) {
    markRadius(state, path[i].x, path[i].y, radius);
  }
}

function exploredFraction(state) {
  let count = 0;
  for (const cell of state.explored) count += cell;
  return count / state.explored.length;
}

function posePlayer(state, cell) {
  state.player.x = cell.x + 0.5;
  state.player.y = cell.y + 0.5;
  state.player.cellX = cell.x;
  state.player.cellY = cell.y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.moving = false;
  state.snapCamera();
}

function sprinkleParticles(state, count, color) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: state.player.x + Math.sin(i * 2.4) * 0.9,
      y: state.player.y + Math.cos(i * 1.7) * 0.8,
      vx: 0, vy: -0.4, life: 0.9, maxLife: 1.2, size: 3.4, color,
    });
  }
}

// Surface row for a flooded fraction of the maze height (gauge definition).
function setFloodFraction(state, fraction) {
  state.flood.surface = state.maze.rows * (1 - fraction);
  state.flood.graceSeconds = 0;
}

// Camera top-left in cell units if the keeper stood at `cell` (snap rules).
function cameraCellsFor(state, cell) {
  const maxX = (state.maze.cols * CELL_PIXELS - ARENA.width) / CELL_PIXELS;
  const maxY = (state.maze.rows * CELL_PIXELS - ARENA.height) / CELL_PIXELS;
  return {
    x: Math.max(0, Math.min(maxX, cell.x + 0.5 - ARENA.width / CELL_PIXELS / 2)),
    y: Math.max(0, Math.min(maxY, cell.y + 0.5 - ARENA.height / CELL_PIXELS / 2)),
  };
}

function inView(state, cam, wx, wy, pad) {
  return wx > cam.x + pad && wx < cam.x + ARENA.width / CELL_PIXELS - pad
    && wy > cam.y + pad && wy < cam.y + ARENA.height / CELL_PIXELS - pad;
}

// Cover pose: a cell on the true route where one frame holds the keeper, the
// dry EXIT door above, flood water below the keeper, and the locked gate or
// the brass key. Returns { index, gateVisible, keyVisible } or null.
function chooseCoverPose(state, path) {
  const surface = state.flood.surface;
  const gateMid = state.gate
    ? { x: (state.gate.ax + state.gate.bx) / 2 + 0.5, y: (state.gate.ay + state.gate.by) / 2 + 0.5 }
    : null;
  let best = null;
  let bestScore = -Infinity;
  const from = Math.floor(path.length * 0.12);
  const to = Math.floor(path.length * 0.94);
  for (let i = from; i <= to; i += 1) {
    const cell = path[i];
    const cam = cameraCellsFor(state, cell);
    const viewBottom = cam.y + ARENA.height / CELL_PIXELS;
    // EXIT door and its label fully in frame, dry above the waterline.
    // The whole door + EXIT pill must sit inside the frame, not clipped
    // under the compass at a corner.
    const exitViewX = state.exit.x + 0.5 - cam.x;
    const exitViewY = state.exit.y + 0.5 - cam.y;
    if (exitViewX < 0.9 || exitViewX > ARENA.width / CELL_PIXELS - 0.9) continue;
    if (exitViewY < 1.1 || exitViewY > ARENA.height / CELL_PIXELS - 0.9) continue;
    // EXIT label pill is clamped into frame by the renderer, even at row 0.
    if (state.exit.y + 1 > surface - 1) continue;
    // Keeper dry, flood surface visible below/behind them.
    const gap = surface - (cell.y + 0.5);
    if (gap < 0.9 || gap > 4.8) continue;
    if (surface > viewBottom - 0.35) continue;
    const gateVisible = Boolean(gateMid && inView(state, cam, gateMid.x, gateMid.y, 0.85));
    const keyVisible = inView(state, cam, state.key.x + 0.5, state.key.y + 0.5, 0.6);
    // Gate/key are a bonus now — the staged tide sentry is the second
    // headline in frame, so the EXIT + flood + keeper trio decides.
    let score = (gateVisible ? 30 : 0) + (keyVisible ? 12 : 0);
    score -= Math.abs(gap - 2.4) * 6; // water close behind, not touching
    score -= Math.abs(i / path.length - 0.55) * 10; // mid-run feel
    score -= Math.hypot(cell.x - state.exit.x, cell.y - state.exit.y) < 3 ? 25 : 0;
    if (score > bestScore) {
      bestScore = score;
      best = { index: i, gateVisible, keyVisible };
    }
  }
  return best;
}

// Pose the first sentry on a real corridor cell near the keeper (its patrol
// route stays genuine; only the frozen frame is staged).
function poseSentry(state, cell) {
  if (!state.sentries.length || !cell) return;
  const sentry = state.sentries[0];
  sentry.x = cell.x + 0.5;
  sentry.y = cell.y + 0.5;
  sentry.cellX = cell.x;
  sentry.cellY = cell.y;
  sentry.path = [];
  sentry.stun = 0;
  sentry.facing = cell.x >= state.player.x ? -1 : 1;
  markRadius(state, cell.x, cell.y, 1.6);
}

export function stageShot(state, shotNumber) {
  state.frozen = true;
  state.banner = null;
  state.bannerAlpha = 0;
  state.prompt = '';
  state.floaters = [];
  state.particles = [];

  if (shotNumber === 2) {
    state.loadDepth(0);
    state.timer = 12;
    state.steps = 9;
    state.oil = 94;
    state.hasKey = false;
    setFloodFraction(state, 0.08); // water just entering below the entrance
    markRadius(state, state.start.x, state.start.y, 2.4);
    posePlayer(state, state.start);
    state.banner = { title: 'Depth 1 — The Shallows', subtitle: 'Reach the golden EXIT. Dodge the tide sentries!' };
    state.bannerAlpha = 1;
    return;
  }

  if (shotNumber === 3) {
    state.loadDepth(3);
    state.bannerAlpha = 0;
    const neighbours = openNeighbours(state.maze, state.valve.x, state.valve.y, state.gate);
    // Stand on the highest neighbour: dry side of the valve, flood below.
    const stand = neighbours.slice().sort((a, b) => a.y - b.y)[0] || state.start;
    const path = bfsPath(state.maze, state.start.x, state.start.y, stand.x, stand.y, state.gate);
    markExploredAlongPath(state, path, path.length - 1, 2.1);
    const exitPath = bfsPath(state.maze, state.start.x, state.start.y, state.exit.x, state.exit.y, state.gate);
    markExploredAlongPath(state, exitPath, Math.floor(exitPath.length * 0.45), 1.8);
    state.key.taken = true;
    state.key.seen = true;
    state.valve.seen = true;
    state.hasKey = true;
    state.timer = 264;
    state.steps = 341;
    state.bottles = 5;
    state.pearlsCollected = 9;
    state.sentryHits = 1;
    state.oil = 48;
    posePlayer(state, stand);
    state.player.x -= 0.34; // beside the valve, so YOU never covers its wheel
    state.player.y += 0.3;
    state.snapCamera();
    // A sentry closing in down the same corridor sells the sluice decision.
    for (const back of [6, 5, 7, 4, 8]) {
      const sentryCell = path[Math.max(0, path.length - back)];
      if (sentryCell && Math.hypot(sentryCell.x - stand.x, sentryCell.y - stand.y) >= 3
        && !(sentryCell.x === state.valve.x && sentryCell.y === state.valve.y)) {
        poseSentry(state, sentryCell);
        break;
      }
    }
    // Waterline just below the keeper: the valve, sentry and prompt all read
    // in dry light with the flood visibly arriving underneath.
    state.flood.surface = stand.y + 2.1;
    state.flood.graceSeconds = 0;
    state.prompt = 'Press E — turn sluice valve (drains the flood)';
    sprinkleParticles(state, 7, '#57d7ff');
    return;
  }

  if (shotNumber === 4) {
    state.loadDepth(4);
    state.bannerAlpha = 0;
    const path = bfsPath(state.maze, state.start.x, state.start.y, state.exit.x, state.exit.y, state.gate);
    markExploredAlongPath(state, path, path.length - 1, 2.4);
    state.timer = 412;
    state.steps = 618;
    state.bottles = 9;
    state.pearlsCollected = 21;
    state.sentryHits = 2;
    state.sweeps = 1;
    state.oil = 55;
    state.hasKey = true;
    state.key.taken = true;
    posePlayer(state, state.exit);
    setFloodFraction(state, 0.40);
    state.mode = 'win';
    state.winAge = 2;
    sprinkleParticles(state, 12, '#ffc93c');
    return;
  }

  // Shot 1 (cover): Depth 3 mid-run, flood at 38% chasing from below, the
  // dry EXIT door, the locked gate (or key) and a patrolling tide sentry
  // all in the same frame — every headline system visible at once.
  state.loadDepth(2);
  state.bannerAlpha = 0;
  const path = bfsPath(state.maze, state.start.x, state.start.y, state.exit.x, state.exit.y, state.gate);
  // Try several flood heights until one frame holds keeper + dry EXIT +
  // visible waterline together; the gauge reports whichever was chosen.
  let pose = null;
  for (const fraction of [0.38, 0.45, 0.32, 0.5, 0.26, 0.56]) {
    setFloodFraction(state, fraction);
    pose = chooseCoverPose(state, path);
    if (pose) break;
  }
  if (!pose) {
    setFloodFraction(state, 0.38);
    pose = { index: Math.floor(path.length * 0.52), gateVisible: false, keyVisible: false };
  }
  // Grow the mapped area until the minimap reads roughly half explored.
  for (let radius = 1.3; radius <= 3.3 && exploredFraction(state) < 0.44; radius += 0.25) {
    markExploredAlongPath(state, path, pose.index, radius);
  }
  markRadius(state, state.exit.x, state.exit.y, 1.3);
  if (state.gate) {
    markRadius(state, state.gate.ax, state.gate.ay, 1.3);
    markRadius(state, state.gate.bx, state.gate.by, 1.3);
  }
  if (pose.gateVisible || !pose.keyVisible) {
    // Key already in hand, locked gate ahead in frame.
    state.key.taken = true;
    state.key.seen = true;
    state.hasKey = true;
  } else {
    // Key still waiting in frame.
    state.key.taken = false;
    state.key.seen = true;
    state.hasKey = false;
    markRadius(state, state.key.x, state.key.y, 1.3);
  }
  state.timer = 171;
  state.steps = 238;
  state.bottles = 3;
  state.pearlsCollected = 7;
  state.sentryHits = 1;
  state.oil = 62;
  posePlayer(state, path[pose.index]);
  // Stage the nearest sentry a few corridor cells ahead of the keeper, in
  // frame and unmistakable, plus mark a pearl cell explored for the map.
  const cam = cameraCellsFor(state, path[pose.index]);
  let sentryCell = null;
  for (const offset of [4, 5, 3, 6, -4, -5, 7, -3]) {
    const cell = path[pose.index + offset];
    if (cell && inView(state, cam, cell.x + 0.5, cell.y + 0.5, 0.7)
      && Math.hypot(cell.x - path[pose.index].x, cell.y - path[pose.index].y) >= 2.2) {
      sentryCell = cell;
      break;
    }
  }
  poseSentry(state, sentryCell);
  const visiblePearl = state.pearls.find((pearl) => !pearl.taken
    && inView(state, cam, pearl.x + 0.5, pearl.y + 0.5, 0.6));
  if (visiblePearl) markRadius(state, visiblePearl.x, visiblePearl.y, 1.2);
  sprinkleParticles(state, 8, '#ffd76e');
}
