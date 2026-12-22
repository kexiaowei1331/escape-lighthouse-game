# The Tidebound Lighthouse

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/kexiaowei1331/escape-lighthouse-game/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/kexiaowei1331/escape-lighthouse-game/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An escape room in a lighthouse lamp room, built for the make.fun
"Make the best escape room game" bounty. A storm has taken the lamp
and harbour orders have chained the stair door. You have ten minutes
of tide to get out — and to leave the light turning behind you.

## The escape chain

Every answer is earned from the step before it:

1. **Light** — matches hide in the keeper's coat pocket; light the oil lamp.
2. **Read** — the logbook names the counterweight notch; the tide table
   circles the hour the sea lets go.
3. **Winch** — a wrench from the toolbox frees the rusted winch. Set
   NOTCH III and the great Fresnel lens turns, its beam painting three
   digits under the pedestal.
4. **Drawer** — low tide, 03:17, opens the desk drawer: an iron key and
   a signal card.
5. **Morse** — key dot–dash–dot–dash on the Morse key; the harbour fog
   bell answers and the door chain drops.
6. **Door** — the iron key, then the three digits the beam painted.

Score starts at 1000 and drains with time; hints cost 75 (two levels
per step, so nobody stays stuck), wrong codes and rhythms cost 25.
Finish for a grade from S, Keeper of the Light, down to C.

## Play

Open `game/index.html` in a desktop browser — or `node serve.ts` and
visit http://localhost:8080. No network, no build step, no assets:
the room is hand-drawn SVG, the rain and dust are generated, and
every sound (rain wash, struck match, winch creak, Morse clicks, the
fog bell) is synthesized with WebAudio.

- Mouse / touch: click objects in the room; click inventory to inspect
- `N`: clue notebook · `H`: hint · `Esc`: close a close-up
- Screenshot states: `?shot=cover`, `?shot=drawer`, `?shot=morse`, `?shot=win`

## Layout

- `main.ts` — Node 22, standard library only; copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun kit library, unmodified
- `game/index.html` + `game/style.css` — the lamp room, hand-drawn SVG
- `game/src/state.js` — game state, puzzle chain, hints, scoring
- `game/src/puzzles.js` — the six-step escape chain
- `game/src/scene.js` — hotspots, rain, dust, painting state onto the room
- `game/src/panels.js` — close-ups: papers, code pads, Morse key, notebook
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/main.js` — HUD, inventory, timer, end screens
- `screenshots/` — 1280×720 screenshots, first by name is the cover

MIT licensed.
