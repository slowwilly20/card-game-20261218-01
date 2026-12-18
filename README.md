# Nine Lanterns — best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/slowwilly20/card-game-20261218-01/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/slowwilly20/card-game-20261218-01/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for the make.fun "Make the best card game" bounty
(slug `best-card-game-20261218-0000`, window 18 Dec 2026 07:00 –
19 Dec 2026 07:00 WIB, $100 over 50 places, no entry fee).

**Nine Lanterns** is an original card duel of open hands: both hands lie
revealed under the lanterns, so every placement across the three lanes
(Harbor, Market, Volcano) is a decision the rival can read and counter.
Four elements cycle (Ember burns Gale, Gale scatters Tide, Tide douses
Ember, Stone endures), same-element pairs gain synergy, favored lanes
boost their element, and each round the losing side of a lane takes
damage. Reduce the rival from 20 life to 0, or lead after 8 rounds.
The AI rival evaluates every affordable placement against the live
damage forecast before it commits.

Play offline: `node serve.ts`, then open the local address it prints.
Mouse (click a card, then a lane) and keyboard (1–7 select, Q/W/E play
to a lane, D discards for +1 ember, Enter ends the turn, R restarts).
No network, no libraries, no build step: `game/` is plain static files.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to the output and writes `dossier.json`
with the kit's vendored `vendor/makefun-game.ts`, unchanged.

## License

MIT — see `LICENSE`.
