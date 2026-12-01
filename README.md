# 🌻 Sunnybrook Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/iosai2035/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/iosai2035/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game that plays offline in a desktop browser from its
own files. Till the soil, plant seeds, water them, and sell the harvest before the
Harvest Festival on Day 28 — reach **300 coins to win**.

**Play it:** `node serve.ts`, then open http://localhost:8080 — no build step,
no install, no network needed.

## How to play

You are the gardener of Sunnybrook, a little fenced garden with 16 plots. A neighbour
left you a half-grown starter garden, 40 coins, and a watering can.

- **Till** bare grass into soil, **plant** a seed, **water** it, and **harvest** when
  it is ripe. A crop only grows while its soil is wet — dry soil stalls it, a whole
  dry day wilts it, and another dry day kills it.
- **Rain** waters every bed for free. **Winter** slows all growth; each season pays a
  **1.5× bonus** on its own crop, so what to plant is a real choice: fast cheap
  lettuce against slow rich pumpkin, a Spring strawberry against a Summer tomato.
- **Sell** the harvest basket at the market stall (the shop) to earn coins for more
  seeds. Tomatoes and strawberries **regrow** after the first pick.
- **Sleep** (N) to end the day and watch the garden grow; or let the day clock run
  out on its own. The festival is judged after Day 28.

## Controls

| Key / mouse | Action |
|---|---|
| WASD / arrow keys | Walk the gardener |
| E or Space, or click a plot | Use the tool: till, plant, water, harvest |
| 1–6, or click a seed slot | Choose which seed to plant |
| B | Open / close the seed shop and market stall |
| V | Sell the whole harvest basket |
| N | Sleep — end the day |
| P / Esc | Pause |
| M | Sound on / off |
| Click the pond | Refill the watering can (free) |

## Crops

| Crop | Grows | Seed | Sells | Loves |
|---|---|---|---|---|
| Lettuce | 2 days | 2¢ | 7¢ | Spring |
| Carrot | 2 days | 3¢ | 8¢ | Autumn |
| Strawberry | 3 days | 6¢ | 14¢ | Spring, regrows |
| Tomato | 3 days | 4¢ | 12¢ | Summer, regrows |
| Sunflower | 4 days | 5¢ | 15¢ | Summer |
| Pumpkin | 5 days | 8¢ | 25¢ | Autumn |

## Screenshots

The four screenshots under `screenshots/` are real renders of this game's own code,
taken in headless Chrome at 1280×720 from the game's deterministic scene staging
(`game/src/shots.js`, `?shot=…&seed=1`):

1. **1-overview.jpg** — the garden overview: beds with crops at every stage of
   growth, the gardener holding the watering can, the seed and harvest inventories,
   and the season calendar.
2. **2-watering.jpg** — mid-play: the gardener watering a thirsty bed in Summer,
   with ripe tomatoes ready to pick.
3. **3-shop.jpg** — the seed shop and market stall open over an Autumn garden.
4. **4-harvest.jpg** — the harvest moment: a full Autumn garden, a basket worth
   456¢, and 262 coins toward the festival goal.

## Tech notes

- Plain static files under `game/` — no build step, no library, no network request.
  Every script, image, sound and font is a file under `game/` or a `data:` URI
  (there are no images or fonts at all: all art is drawn procedurally on canvas,
  and all sound is synthesised with WebAudio).
- Source is split into one file per job: `config.js` (tuning), `crops.js` (the
  seed catalogue), `garden.js` (plots, soil, the farm clock), `player.js` (the
  gardener), `input.js` (keyboard and mouse), `audio.js` (synth sounds), `shop.js`
  (the economy), `render.js` (all drawing), `shots.js` (screenshot scenes),
  `main.js` (boot and the game loop).
- The simulation runs on a fixed 1/60 s step with a seeded random source, so the
  same seed always grows the same garden.
- `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- Play it locally: `node serve.ts`, then open http://localhost:8080.

## License

MIT — see [LICENSE](LICENSE).
