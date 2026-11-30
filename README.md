# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/akuraposo/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/akuraposo/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original, playable web app for the make.fun bounty
**"Lullock: the bedtime puzzle that dims you to sleep"**.

## The idea

One slow puzzle before sleep — the **Moon Dial**. Three rings turn around a soft
moon: a ring of stars, a ring of moons, a ring of fireflies. Turn each ring until
its gold crescent meets the marker at the top. Every ring that settles dims the
sky a little more, lets the stars rise, and quiets the low drone underneath.
When the third ring settles, the night exhales: three slow breaths — breathe in,
hold, breathe out, rest — and then goodnight.

There is no score, no timer, no fail state and no fast action. The whole session
is one unhurried wind-down for a tired adult.

## How to play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

- **Drag a ring** with the mouse to turn it, slowly.
- Or press **1**, **2**, **3** to pick a ring and turn it with **← →** (or A / D).
- **M** toggles the sound (a soft generated drone and a low bell per settled ring).
- **R** starts a fresh night after the breathing cue.
- Click or press **Space** to begin.

Everything is drawn and sounded in code: vanilla JavaScript + canvas + WebAudio,
no libraries, no downloaded assets, no network requests.

## Layout

- `game/index.html` — the page; `game/src/` holds one module per job:
  - `config.js` — tuning numbers and the palette
  - `random.js` — the seeded generator behind `?seed=`
  - `audio.js` — the generated drone and the settling bell
  - `puzzle.js` — the rings, the settling, the dimming, the breathing cue
  - `render.js` — all canvas drawing
  - `input.js` — pointer drags and the keyboard
  - `shots.js` — the deterministic `?shot=start|play|end` scenes
  - `main.js` — boot and the one loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library
  (`vendor/makefun-game.ts`).
- `screenshots/` — three real renders of the app: the bright start, the dimmed
  middle, the closing breathing cue.
- `serve.ts` — a tiny static server for local play.

## Screenshots

Deterministic scenes, staged with `?shot=…&seed=7` (the seed fixes the stars and
the rings' starting angles, so the same URL always stages the same frame):

| scene | what it shows |
| --- | --- |
| `1-start.jpg` | the bright opening, rings unaligned |
| `2-play.jpg` | two rings settled, the sky already dimmed |
| `3-end.jpg` | the breathing cue, breath 2 of 3 |

## License

MIT — see [LICENSE](LICENSE).
