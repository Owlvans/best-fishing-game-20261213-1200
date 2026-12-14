# Ambermere — One Evening at the Lake

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/owlvans/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/owlvans/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

A complete fishing game on a lantern-lit lake at dusk. Pick a spot —
Reed Shallows, the Sunken Log, or the Deep Channel — charge your cast
into the amber sweet spot, watch the shadow gather under the bobber,
strike on the plunge, then reel against a fish that runs in surges:
hold to gain line, release to give it, and keep the tension in the
green or the line snaps. Nine species keep their own hours as the
clock turns dawn, day, dusk and night; every catch lands on a card,
fills the day's log, and goes in the bucket to sell. Spend the coins
on rod, lure and line, and chase the 300-coin day goal across
12 casts.

Play locally: `node serve.ts`, then open http://localhost:8080.
Controls: hold/release SPACE or mouse to cast and reel, 1–3 choose a
spot, S sells the bucket, H help, M mute, P pause.

Source layout: `game/src/species.js` (fish, spots, gear, odds),
`game/src/game.js` (cast–bite–reel state machine and economy),
`game/src/scene.js` (sky, water, dock, angler), `game/src/fish-art.js`
(each species drawn as itself), `game/src/hud.js` (meters, catch card,
log and shop panel), `game/src/audio.js` (synthesised sound, no
assets), `game/src/main.js` (boot, loop, input).
