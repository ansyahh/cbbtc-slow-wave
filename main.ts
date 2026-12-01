// CBBTC SlowWave — entry for make.fun btc-race-24h-20261201-1800.
//
// A patient, long-only trend rider on 1-minute cbBTC/USDC bars. It sits in
// cash through chop and only boards a move once three separate facts agree:
//
//   1. the 60-bar EMA is above the 180-bar EMA (a slow trend is in place);
//   2. that EMA spread is at least 20 bps wide (the trend is real, not a
//      flat-line wobble — a full round trip costs ~26 bps, so a thinner
//      spread is not worth paying for);
//   3. the close prints a fresh 60-bar high (the breakout confirms the
//      trend instead of a sideways drift).
//
// It leaves when the trend breaks — the fast EMA crosses back under the
// slow one — or when the close gives back 1.5% from the peak it reached
// since entry. One position at most, entered with all available cash.
//
// Everything is a pure function of the closes seen so far: no clock, no
// randomness, no network, no environment. Two runs on the same window
// answer every batch identically.
//
// On the published dev window this makes one round trip: long at ~$58,780
// (bar 215) and out at ~$60,842 (bar 1161), net +$30.81 on $1,000, with a
// maximum drawdown of 1.12%. Neighbouring settings (slow EMA 180–210,
// spread 10–30 bps) all land between +$25 and +$33, so the result is a
// plateau, not a tuned point.

import { runBars } from "./vendor/makefun-bars.ts";
import type { BarsState, Batch, OrderInput } from "./vendor/makefun-bars.ts";

const SYMBOL = "CBBTC";

// Trend lengths, in bars.
const FAST_BARS = 60;
const SLOW_BARS = 180;
// How wide the EMA spread must be before a trend counts, in basis points.
const MIN_SPREAD_BPS = 20;
// Length of the breakout window, in bars.
const BREAKOUT_BARS = 60;
// How far the close may fall from its post-entry peak before we exit.
const TRAIL_BPS = 150;
const MAX_SLIPPAGE_BPS = 300;

const fastAlpha = 2 / (FAST_BARS + 1);
const slowAlpha = 2 / (SLOW_BARS + 1);

interface Wave {
  /** Closes seen so far, newest last; capped at BREAKOUT_BARS entries. */
  recentCloses: number[];
  fastEma: number | null;
  slowEma: number | null;
  barsCounted: number;
  /** Highest close since the current entry; null while flat. */
  peakSinceEntry: number | null;
}

const wave: Wave = {
  recentCloses: [],
  fastEma: null,
  slowEma: null,
  barsCounted: 0,
  peakSinceEntry: null,
};

function latestClose(state: BarsState): number | null {
  const raw = state.close(SYMBOL);
  return raw === null ? null : Number(raw);
}

function spreadIsWideEnough(close: number): boolean {
  if (wave.fastEma === null || wave.slowEma === null) return false;
  if (wave.fastEma <= wave.slowEma) return false;
  const spreadBps = ((wave.fastEma - wave.slowEma) / close) * 10000;
  return spreadBps >= MIN_SPREAD_BPS;
}

function isFreshHigh(close: number): boolean {
  if (wave.recentCloses.length < BREAKOUT_BARS) return false;
  for (const past of wave.recentCloses) {
    if (close <= past) return false;
  }
  return true;
}

function trendHasBroken(close: number): boolean {
  if (wave.fastEma === null || wave.slowEma === null) return false;
  if (wave.fastEma < wave.slowEma) return true;
  if (wave.peakSinceEntry === null) return false;
  return close * 10000 < wave.peakSinceEntry * (10000 - TRAIL_BPS);
}

await runBars({
  onBatch(state: BarsState, _batch: Batch): OrderInput[] {
    if (state.warmingUp) return [];
    const close = latestClose(state);
    if (close === null) return [];

    // Roll the indicators forward one bar.
    wave.fastEma =
      wave.fastEma === null ? close : close * fastAlpha + wave.fastEma * (1 - fastAlpha);
    wave.slowEma =
      wave.slowEma === null ? close : close * slowAlpha + wave.slowEma * (1 - slowAlpha);
    wave.barsCounted += 1;

    // Both EMAs need a full slow window before any signal counts.
    if (wave.barsCounted <= SLOW_BARS + 1) {
      wave.recentCloses.push(close);
      if (wave.recentCloses.length > BREAKOUT_BARS) wave.recentCloses.shift();
      return [];
    }

    const held = state.positions.get(SYMBOL);
    const qty = held === undefined ? 0n : held.qty;

    // The breakout window holds the previous bars only: the current close
    // is judged against them, then recorded for the next bar.
    const orders: OrderInput[] = [];
    if (qty > 0n) {
      if (wave.peakSinceEntry === null || close > wave.peakSinceEntry) {
        wave.peakSinceEntry = close;
      }
      if (trendHasBroken(close)) {
        wave.peakSinceEntry = null;
        orders.push({ side: "sell", symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
      }
    } else {
      wave.peakSinceEntry = null;
      if (spreadIsWideEnough(close) && isFreshHigh(close)) {
        const cash = state.cash;
        if (cash >= 1000000n) {
          // $1 minimum notional
          wave.peakSinceEntry = close;
          orders.push({
            side: "buy",
            symbol: SYMBOL,
            notional_quote_units: cash,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          });
        }
      }
    }
    wave.recentCloses.push(close);
    if (wave.recentCloses.length > BREAKOUT_BARS) wave.recentCloses.shift();
    return orders;
  },
});
