# LASTLIGHT VALE

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/hadhi2004xx/lastlight-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/hadhi2004xx/lastlight-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original 2D top-down survival game in vanilla JavaScript and canvas. A lone keeper in a pine vale gathers by day and survives the nights.

Play the bounty on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200).

## The game

By day, explore the vale: chop pines for wood, mine rocks for stone, and pick emberberries for food. Spend those resources before dark on a campfire, whose light heals you and repels shadow wolves, and on wooden palisade walls that slow the pack.

At night hunger drains faster, and shadow wolves stalk in from the treeline. They bite anyone caught outside the firelight. Eat berries to keep hunger up, stay near the fire, and survive to dawn. Score is days survived plus what you gathered and built.

Surviving a full night pays a dawn bonus of +25 score, flashed as a DAWN +25 banner and counted on the game-over screen. Fireflies drift inside the firelight after dark. A small synthesized sound layer (no audio files) blips on chopping, mining, picking, building, wolf bites and dawn; it stays silent until your first key press or click.

## Controls

- WASD or arrow keys: move
- E, Space, or mouse click: gather (chop, mine, or pick the nearest node)
- F: build a campfire (5 wood, 3 stone)
- B: build a palisade wall (3 wood)
- Q: eat an emberberry
- M: mute or unmute the sound blips
- Enter or click: start, and restart after game over

## Run it locally

The game is static files with no build step and no network requests. Serve the `game/` folder with any static server, for example:

```sh
cd game
python3 -m http.server 8080
# then open http://localhost:8080 in desktop Chrome
```

Or with Node:

```sh
npx serve game
```

Deterministic screenshot scenes are available for review: open `index.html?shot=cover`, `?shot=night`, `?shot=gather`, or `?shot=dawn`.

## Hand in the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output folder and writes `dossier.json` using `vendor/makefun-game.ts`.

## Layout

- `game/index.html` - the page
- `game/src/config.js` - tuning and palette
- `game/src/rng.js` - seeded mulberry32 RNG
- `game/src/world.js` - vale generation, gathering, building, day and night clock
- `game/src/wolves.js` - shadow wolf AI and firelight repulsion
- `game/src/render.js` - canvas world, firelight, and HUD drawing
- `game/src/input.js` - keyboard and mouse
- `game/src/sound.js` - synthesized WebAudio blips, mute toggle
- `game/src/shots.js` - deterministic screenshot scenes
- `game/src/main.js` - fixed-timestep game loop

## License

MIT. See `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2ym2spy1&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
