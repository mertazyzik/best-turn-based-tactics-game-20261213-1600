# EMBER BANNER — a turn-based tactics campaign

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mertazyzik/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mertazyzik/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**EMBER BANNER** is an original turn-based tactics game built for the
[make.fun bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
Five heroes — an ember blade, a thorn archer, a pyre mage, a dawn mender
and a banner rider — fight the ash host across three battles: a river
ford, a chapel of ashes, and the Ash Warlord's court. Every unit acts
in initiative order, terrain changes every plan, and no strike is a
surprise: damage, hit chance, crit and counterattack are forecast
before you commit.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. No build step, no
network requests, no libraries — plain static files.

| Input | Action |
|---|---|
| Click blue tile | Move the acting hero |
| Click a foe | Preview the strike (auto-advances into range); click again to attack |
| Click a wounded ally (Mira) | Mend them |
| Q / Special button | Class special: Cinder Arc, Thorn Volley, Bannerfire, Radiant Mend, Full Charge |
| E / Wait button | End this hero's turn |
| Esc | Cancel targeting / undo an unspent move |
| Arrows or WASD + Enter | Aim and confirm by keyboard |
| H / P / M / R | Help / pause / mute / restart campaign |

## The game

- **Initiative turn order** — heroes and foes interleave by speed in
  the top bar; the acting unit is crowned in gold, spent units tick ✓.
- **Readable ranges** — blue movement, red attack range, orange dots
  for tiles you can reach and hit after moving; AoE specials preview
  their blast footprint.
- **Forecast before commitment** — damage, hit %, crit %, remaining
  HP, lethal warnings and the enemy counterattack, with cover named
  when a shot misses because of it.
- **Terrain that matters** — cinderwood cover, banner forts that heal,
  watch hills that extend ranged fire, glasswater and its one bridge.
- **Five classes, five specials** — burning arcs, thorn volleys, a
  3×3 Bannerfire that can hurt your own, radiant healing, and a
  cavalry charge that hits harder the farther it rides.
- **A campaign that ends** — three maps, XP and levels carried
  between battles, a boss with a sceptre, victory and defeat screens,
  retry with levels kept.
- **Enemy AI** — foes pick tiles and targets by expected damage, kill
  chances, cover and counter risk; hexers and stingers save their
  area specials for clustered heroes.
- **Sound** — synthesised WebAudio only; `M` mutes.
- **Staging** — `?shot=cover|title|boss|victory&seed=1` poses the
  real game for screenshots.

## Layout

- `game/` — the static game: `index.html` plus one-job modules in
  `src/` (`config`, `random`, `audio`, `game`, `render`, `shots`,
  `main`).
- `main.ts` — the make.fun entrypoint (Node 22, stdlib only): copies
  `game/` + `screenshots/` to `/output` and writes `dossier.json`. It
  clears only the contents of the output directory, never the
  directory itself (the grader mounts `/output`).
- `screenshots/` — four real renders of the game in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
