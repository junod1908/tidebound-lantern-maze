# The Sluicekeeper's Escape

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/junod1908/tidebound-lantern-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/junod1908/tidebound-lantern-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entered in the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

Escape a flooding stone maze as the crimson-hooded lantern keeper. Five
depths, each bigger than the last, each flooding faster and patrolled by
more violet tide sentries. Reach the golden EXIT door in every depth to
climb into dry morning light. Crimson is you; gold is the exit — the two
can never be confused.

## How to play

- **Move:** WASD / arrow keys, or click a corridor to walk there
- **Sprint:** hold Shift (burns lantern oil faster)
- **Interact:** E — unlock the shortcut gate with the brass key, or turn the
  sluice valve to drain the flood
- **Pause:** P · **Restart depth:** R · **Mute:** M

## The systems

- **Rising flood** — water climbs from below the maze. Wading slows you and
  burns oil faster; stay fully under for 2.5 seconds and you are swept back
  to the depth entrance with a +15 second penalty (your map stays drawn).
  Wrong turns cost time, and time is water.
- **Lantern oil** — drains as you play, faster while sprinting or wading.
  Oil bottles refill it; the light radius shrinks as oil falls.
- **Tide sentries** — violet tide-crabs patrol real corridor routes (1 in
  Depth 1, up to 6 in Depth 5, faster every depth). Contact steals 18
  lantern oil, adds 5 seconds and knocks you back down the corridor, so you
  time crossings, sprint past, or take the long way round. Explored
  sentries show as violet dots on your map.
- **Tide pearls** — 30 optional pearls hide in dead ends across the five
  depths. Every detour is a wager against the flood and the patrols; the
  HUD and the dawn tally count what you carried out.
- **Brass key & locked gate** — the key hides in a far dead end and opens a
  shortcut gate. The long way round always stays open, so the detour is a
  choice, not a requirement.
- **Sluice valve** — another dead-end detour: one turn drains the flood by
  several rows.
- **Map** — the side panel fills in as you explore. The golden exit is
  always marked; a compass arrow points to it when it is off camera.
- **Scored run** — total time, steps, pearls, sentry steals, bottles and
  sweeps are counted across all five depths, with a 1–3 star rating and a
  dawn tally screen for a fast escape.

Mazes are generated from a seed (`?seed=N` replays the same run), sound is
synthesised with WebAudio (no files), and everything runs offline from
`game/index.html`.
