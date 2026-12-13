# The Sluicekeeper's Escape

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/junod1908/tidebound-lantern-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/junod1908/tidebound-lantern-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entered in the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

Escape a flooding maze as the crimson-hooded lantern keeper. Five bright
depths — teal Shallows, royal-blue Sunlit Halls, coral Coral Vault, jade
Vault, indigo Deep — each bigger and faster-flooding. Crimson is you, gold
is the exit, violet is a tide sentry; the three never change.

**Play:** WASD/arrows, or click a corridor you have already explored to walk
back through it (exploration happens on foot). Shift sprints (burns oil
faster), E uses the brass key or sluice valve, P pauses, R restarts the
depth, M mutes.

**Systems:** rising flood (wading slows you; 2.5s fully under sweeps you to
the entrance, +15s) · lantern oil that softly dims the arena as it drains
(ambient light never drops below ~62%, so the exit stays findable) ·
current channels from Depth 2 that shove you along corridors · violet
sentries that steal 18 oil on contact and hunt up close from Depth 3 ·
30 tide pearls in dead ends, chained within 12s for a climbing chime and
bonus oil from the third link · two alternative shortcut routes — brass
key gate, or sluice valve that drains the flood AND grinds open the cyan
sluice gate · dead ends telegraphed two cells out (lantern flicker, dust
motes in still air, a faint echo) before you commit · a map that fills
only where you have walked, explored corridors in thick dark outline
against pale hatched parchment, flood hatched in blue ·
timed, counted run (time, steps, pearls, steals) with a 1–3 star dawn tally.

Seeded mazes (`?seed=N` replays a run), synthesised WebAudio sound, runs
offline from `game/index.html`. One job per file: `state.js` the run,
`actions.js` triggers, `update.js` simulation, `render.js` arena,
`actors.js` keeper/sentries, `sprites.js` door/props, `particles.js` juice,
`palettes.js` colour, `hud.js` panel, `endscreen.js` dawn card,
`minimap.js` map, `maze.js` generation/paths, `sentries.js` patrol/hunt AI,
`currents.js` channels, `flood.js` water, `player.js` movement.
