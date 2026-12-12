# drowning-atlas-maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/sixthin016/drowning-atlas-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/sixthin016/drowning-atlas-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**The Drowning Atlas** — a maze game about charting a sunken city before the tide closes it. You are the last cartographer: walk the corridors and your atlas inks itself in beside you, lift the brass seals hidden in the far dead ends to unlock the gold exit gate, and get out before the bell. Blue water breaches the southern wall and claims corridors one by one, so the route home is a decision, not a memory. Tide eels patrol the halls, cracked floors collapse after one step, currents shove you sideways in the deeper vaults, and your tools — flares that reveal the map and scatter eels, chalk marks that show on the atlas, and a dash — all change which route is possible. Five depths, each larger, faster-flooding and better guarded than the last; every run is timed, step-counted and graded.

Controls: WASD/arrows move, Shift/Space dash, F or click flare, C or right-click chalk, P pause, R restart, N new seed, M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step and no dependencies: plain canvas JavaScript under `game/`, synthesised WebAudio sound, and `main.ts` hands the game in by copying `game/` and `screenshots/` to the output directory and writing `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=srjdnn16&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
