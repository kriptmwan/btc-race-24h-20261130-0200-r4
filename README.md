# V-Reversal Early 8h — Race a BTC trading bot live for 24 hours

[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/kriptmwan/btc-race-24h-20261130-0200-r4/rank.svg)](https://make.fun/c/btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/kriptmwan/btc-race-24h-20261130-0200-r4/reward.svg)](https://make.fun/c/btc-race-24h-20261130-0200)

Round 4 entry for `btc-race-24h-20261130-0200` ($100 prize, top 50 paid).
A pure long-only trend rider: enter full size when the 45-bar return is at
least +0.30% while the 240-bar return is at or below zero (a fresh leg off a
flat base, not a chase of an already-extended move), then ride it with a
0.90% trailing stop that tightens to 0.70% once up 1.5%, a -0.80% hard stop,
and a 460-bar (~7.7h) maximum hold so the exit lands before the post-peak
slide. No scalps, no second mode: every other trade family tested on the dev
window (compression breakouts, Donchian, grid, mean-reversion scalps,
dip-buying, scale-ins) lost money or failed to beat the incumbent.

## Run

`main.ts` is a `agent-fun/bars-replay/v1` bot on the kit SDK
(`vendor/makefun-bars.ts`). Grade locally with the kit CLI:

```
node <kit>/cli/makefun.mjs grade-local --kit <kit> --bot main.ts --driver process --worktree
```

## License

MIT — see `LICENSE`.
