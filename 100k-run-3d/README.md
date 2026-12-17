# THE $100K RUN — 3D

The business roguelite from `../100k-run/`, as a three.js world with animated
characters, one model per business, four seasons and synthesized audio.

## Run

```sh
bun server.mjs          # → http://localhost:8092/100k-run-3d/
```

No build step and no network access needed: three.js r180 and the fonts are in
`vendor/`. Add `?seed=foxtrot` to pre-fill a seed.

## Play

| Place | Stage | Click |
| --- | --- | --- |
| Dusk market | Scout | a stall to probe or commit |
| Garage workshop | Build | one of three prototypes |
| District | Go-to-market | a channel site to run a campaign |
| Summit / beach / rainy office | Win / flip / loss | debrief |

Drag to look, scroll to zoom. `1`–`5` pick a stall or channel, `Esc` goes back,
`M` mutes. **Pip** (bottom left) suggests the next move; **Autoplay** plays for you.

## Rules are shared with the 2D game

`engine.js`, `data.js`, `bots.js` and `abbr.js` are imported from
`../100k-run/src/`. Change a rule or a number there and both games get it.

## Where to edit

| To change | Edit |
| --- | --- |
| Colours, quality (bloom, shadows) | `src/config.js` |
| A business's 3D model | `src/props/cards/*.js` (one function per card id) |
| An environment | `src/worlds/{market,workshop,district,finale}.js` |
| Channel buildings and positions | `src/worlds/channels.js` |
| Sky and lighting moods | `src/gfx/sky.js` |
| Characters and poses | `src/actors/character.js` |
| Trees, houses, furniture | `src/props/{nature,furniture}.js` |
| Music themes | `src/audio/music.js` (chords + 16-step patterns) |
| Ambience / sound effects | `src/audio/{ambience,sfx}.js` |
| Tooltip behaviour / look | `src/ui/tooltip.js`, `#tooltip` in `styles/base.css` |
| Side panels, dialogs, screens | `src/ui/` and `styles/` |
| What triggers which effect or sound | `src/main.js` (`session.on("change")`) |

**New business card:** add it in `../100k-run/src/data.js`, then add a model
under the same id in `src/props/cards/`. Without one you get a magenta cube.

**New environment:** extend `World` (`src/worlds/World.js`) and register it in
`WORLDS` in `src/main.js`.

## How it fits together

```
engine (2D src) ─ game/session.js ─┬─ worlds/*   (3D: sync + react)
                  game/assist.js   ├─ ui/*       (HTML HUD)
                                   └─ audio/*
core/  renderer, camera, picking, tweens      gfx/  mesh kit, textures, sky, particles
```

Anything that changes the game calls `session.sync()`, which diffs the state.
Effects and sounds follow that diff, so clicks, Pip and autoplay look alike.

## Debug

`__run3d` in the console: `session`, `state`, `world`, `rig`, `assist`, `audio`.
For example `__run3d.assist.follow()` takes Pip's next step.
