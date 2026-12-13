# brasswake-last-causeway

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/7SteveJohn/brasswake-last-causeway/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/7SteveJohn/brasswake-last-causeway/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

## What it is

Brasswake is a compact deterministic turn-based tactics game about three clockwork wardens holding an old causeway against four flood raiders. Every tile, path, target, shove, and enemy decision is readable and repeatable. The 8×8 chart has causeway, water, and two stone blocks, with no hidden information or upgrades.

## Run it

From this directory, run `node serve.ts` and open `http://localhost:8080` in desktop Chrome. The static game also works by opening `game/index.html` directly from `file://`.

## Controls and rules

The active ally is selected automatically. Click a blue tile to move up to that unit’s Move value, or click an ally, raider, stone, or water tile to inspect it. Press `1` or click Attack, then click a striped red target. Press `2` or click Shove, then click an adjacent striped amber target. `Enter` ends the activation; `Esc` cancels targeting; `R` restarts.

Scout has Move 4 and Range 1, Gunner Move 2 and Range 3 with stone-blocked line of sight, and Ram Move 3 and Range 1. Allies and raiders have 4 and 3 HP respectively. Attacks deal 2 damage. Shoves deal 1 and push one tile; a water push defeats the raider, while stone, an occupied tile, or the edge blocks the push. Living raiders pursue their nearest warden, move at most two tiles, and attack adjacent targets. Win by defeating all four raiders; lose when all wardens fall. `R` restarts after either result.

## Tests and screenshot states

Run `node test/logic.test.mjs`, `node test/shots.test.mjs`, `node test/render.test.mjs`, and `node test/package.test.mjs`, or run the combined `node --test test/*.test.mjs`. The screenshot harness uses 1280×720 Chrome captures and waits for `window.__shotReady === true`.

| Capture | URL query | Expected state |
| --- | --- | --- |
| 1-deploy.jpg | `?shot=deploy` | Round 1, all units, Scout selected |
| 2-shove.jpg | `?shot=shove` | Round 1, one raider sunk, Gunner selected |
| 3-last.jpg | `?shot=last` | Round 3, Scout down, one raider remains |
| 4-win.jpg | `?shot=win` | Round 3, causeway secured |

---
<sub>Entered on [make.fun](https://make.fun/?ref=d13j2mnv&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
