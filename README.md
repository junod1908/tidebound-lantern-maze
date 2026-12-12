# The Sluicekeeper's Escape

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/junod1908/tidebound-lantern-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/junod1908/tidebound-lantern-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entered in the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

Escape a flooding stone maze as the orange-hooded lantern keeper. Three
depths, each bigger than the last, each flooding faster. Reach the golden
EXIT door in every depth to climb into dry morning light.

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
- **Brass key & locked gate** — the key hides in a far dead end and opens a
  shortcut gate. The long way round always stays open, so the detour is a
  choice, not a requirement.
- **Sluice valve** — another dead-end detour: one turn drains the flood by
  several rows.
- **Map** — the side panel fills in as you explore. The golden exit is
  always marked; a compass arrow points to it when it is off camera.
- **Scored run** — total time, steps, bottles and sweeps are counted across
  all three depths, with a 1–3 star rating for a fast escape.

Mazes are generated from a seed (`?seed=N` replays the same run), sound is
synthesised with WebAudio (no files), and everything runs offline from
`game/index.html`.
