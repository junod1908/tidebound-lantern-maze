// Palettes: one bright daylight palette per depth, three colours never move.
// Floors stay warm golden sand (#f3d894 / #eac97e family) under saturated capped
// walls — teal Shallows, royal-blue Sunlit Halls, coral Coral Vault, jade
// Vault, indigo Deep — so corridors read instantly at thumbnail size. Walls,
// caps, edges, arena wash and flood sit a step deeper than the first bright
// pass: the frame stays daylight, but wall-vs-floor and water-vs-sand keep
// real luminance separation instead of washing out at thumbnail size.
// Crimson #e11d48 is always the keeper, gold #ffc21c always the exit,
// violet #a855f7 always a tide sentry, and flood water is always sky blue.

export const DEPTH_PALETTES = [
  { // The Shallows — teal stone over warm sand
    wall: '#0b5e6e', wallTop: '#1d9e92', wallEdge: '#06333d', arena: '#a9dcc9',
    floors: ['#f3d894', '#eac97e', '#f6e0a4', '#dcb05c', '#f9e7b8'],
    water: 'rgba(14, 165, 233, 0.58)', waterDeep: 'rgba(2, 105, 185, 0.78)',
  },
  { // The Sunlit Halls — royal blue over warm sand
    wall: '#274fc0', wallTop: '#5b8ef2', wallEdge: '#17337a', arena: '#b3cbf2',
    floors: ['#f3d894', '#eac97e', '#f0d69c', '#dcb05c', '#f9e7b8'],
    water: 'rgba(14, 165, 233, 0.58)', waterDeep: 'rgba(2, 105, 185, 0.78)',
  },
  { // The Coral Vault — coral stone over warm sand
    wall: '#cf5526', wallTop: '#f59a52', wallEdge: '#8f3312', arena: '#f6c892',
    floors: ['#f3d894', '#eac97e', '#f6e0a4', '#dcb05c', '#e8eaa8'],
    water: 'rgba(14, 165, 233, 0.58)', waterDeep: 'rgba(2, 105, 185, 0.78)',
  },
  { // The Jade Vault — jade stone over warm sand
    wall: '#0e6e4f', wallTop: '#34bd85', wallEdge: '#07452f', arena: '#a5dcbb',
    floors: ['#f3d894', '#eac97e', '#f0d69c', '#dcb05c', '#f9e7b8'],
    water: 'rgba(14, 165, 233, 0.58)', waterDeep: 'rgba(2, 105, 185, 0.78)',
  },
  { // The Indigo Deep — indigo stone over warm sand, dawn above
    wall: '#3140ad', wallTop: '#6f7df2', wallEdge: '#1e2868', arena: '#b6bdf0',
    floors: ['#f3d894', '#eac97e', '#f6e0a4', '#dcb05c', '#f9e7b8'],
    water: 'rgba(14, 165, 233, 0.58)', waterDeep: 'rgba(29, 78, 216, 0.80)',
  },
];

export const COLORS = {
  page: '#6fb9d9', // pale sky daylight around the arena
  pageDeep: '#f6dfae', // warm sand the page gradient falls to
  panel: '#ffd894', // saturated cream HUD panel
  panelEdge: '#c98f2e',
  parchment: '#eec987',
  ink: '#22303c', // dark slate text on cream
  muted: '#5f7180',
  gold: '#ffc21c', // the exit, and nothing else
  goldDark: '#b97e10',
  cloak: '#e11d48', // crimson keeper — never confused with the golden exit
  cloakDark: '#9f1239',
  sentry: '#a855f7', // violet tide-crab shell
  sentryDark: '#6b21a8',
  sentryClaw: '#ff7ad9',
  pearl: '#ffeef7',
  danger: '#dc2626',
  oil: '#f59e0b',
  floodBlue: '#0284c7',
};
