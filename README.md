# Gobble Dash — A Turkey's Great Escape

![Gobble Dash](https://make.fun/badge/turkey-run-game-01.svg)
![Gobble Dash rank](https://make.fun/badge/turkey-run-game-01/Berachain1/turkey-run-game-01/rank.svg)
![Gobble Dash reward](https://make.fun/badge/turkey-run-game-01/Berachain1/turkey-run-game-01/reward.svg)

A turkey escape game for the [make.fun bounty](https://make.fun/bounty/turkey-run-game-01): one turkey, one hungry farmer, and 1,500 metres of farmyard, barn and kitchen between dinner and freedom.

## Play

- Arrow keys / WASD — run and jump (press jump again in the air for a double jump)
- Shift or click — dash (a brief speed burst, short cooldown)
- H near a haystack — hide until the farmer loses your trail
- M — mute

Dodge the oven and the falling carving knives, grab corn for points, and don't let the farmer catch you. Reach the woods at 1,500 m to escape.

## Run it

No build step, no dependencies. `node serve.ts`, then open http://localhost:8080. `main.ts` (Node 22+) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## License

MIT
