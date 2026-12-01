# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ichasultan970-art/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ichasultan970-art/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

SOLAR SHEAR is a complete original arcade game that runs offline in a desktop browser from static files: pilot a lone ship through escalating enemy waves, aim with the mouse, fire with a click, and time the shear parry to deflect incoming fire. Waves get denser and faster, score and lives are tracked with a persistent high score, and a game-over screen closes each run. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Play it in a desktop browser with `node serve.ts`, then open http://localhost:8080.

---

# SOLAR SHEAR — Arcade

Cut through the swarm: move, aim, fire, and parry at the perfect moment.

## Play

- **Waves**: enemies arrive in escalating waves. Clear a wave to face the next, denser one.
- **Shear parry**: time the parry (Space or right-click) to deflect enemy fire instead of taking the hit.
- **Score & lives**: every kill adds score, a persistent high score is kept, and the run ends when your lives run out.

## Controls

- **WASD / Arrow keys**: move
- **Mouse**: aim
- **Left-click**: fire
- **Space / Right-click**: shear parry
- **R**: instant restart
- **P**: pause
- **M**: mute

## Running Locally

Serve the static game directory cleanly with Node (requires no build step and makes zero external network requests):

```bash
npx --yes serve game
```

Or run the headless packaging script directly to generate `dossier.json` into `out`:

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT ([LICENSE](LICENSE))

---

<sub>Entered on [make.fun](https://make.fun/?ref=3zq4d6ah&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
