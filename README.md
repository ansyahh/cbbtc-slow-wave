# CBBTC SlowWave

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/ansyahh/cbbtc-slow-wave/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/ansyahh/cbbtc-slow-wave/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

CBBTC SlowWave is a patient, long-only trend-riding trading bot for Coinbase Wrapped BTC (cbBTC) on Solana, entered on [make.fun](https://make.fun/bounty/btc-race-24h-20261201-1800). It trades 1-minute cbBTC/USDC bars from an Orca Whirlpool, starting with $1,000 of paper money, and is ranked by net PnL on the 24-hour race window.

## How it works

It sits in cash through chop and only boards a move once three facts agree:

- **Slow trend in place** — the 60-bar EMA is above the 180-bar EMA.
- **Trend is real** — that EMA spread is at least 20 basis points wide. A full-size round trip costs roughly 26 bps in fees, slippage and pool impact, so a thinner spread is not worth paying for.
- **Breakout confirms it** — the close prints a fresh 60-bar high, instead of a sideways drift.

It leaves when the trend breaks — the fast EMA crosses back under the slow one — or when the close gives back 1.5% from the peak it reached since entry. At most one open position, entered with all available cash; long only, no leverage, no shorts.

**Deterministic** — every decision is a pure function of the closes seen so far. No wall clock, no randomness, no network and no environment reads, so two runs on the same window produce identical orders.

## Dev-window result

On the published 24-hour dev window (30 Nov–1 Dec 2026) it makes one round trip — long at ~$58,780, out at ~$60,842 — for a net PnL of **+$30.81** on $1,000, with a maximum drawdown of 1.12%. Neighbouring settings (slow EMA 180–210, spread 10–30 bps) all land between +$25 and +$33, so the result is a plateau, not a tuned point.

## Run it

`main.ts` (Node 22, standard library only) speaks the `agent-fun/bars-replay/v1` protocol on stdin/stdout; `vendor/makefun-bars.ts` is the kit's own SDK shim, copied byte for byte. Grade it locally with the kit:

```sh
node <kit>/cli/makefun.mjs grade-local --kit <kit> --bot . --driver process
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
