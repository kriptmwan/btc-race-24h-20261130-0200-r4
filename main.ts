// V-Reversal Early 8h — round 4 entry for btc-race-24h-20261130-0200.
//
// Idea (pure trend rider, no scalps): the dev window's tradeable edge is a single
// slow +2.5-4% leg that starts from a flat base. Catch it early with a short
// momentum window plus a "came from flat or down" filter, then ride it with a
// wide trailing stop and a fixed maximum hold so the exit lands before the
// post-peak slide. One shot per window: after an exit the momentum signal has
// decayed, so no re-entry is expected.
//
// Entry (flat only): 45-bar return >= +0.30% AND 240-bar return <= 0.
//   The 240-bar filter kills false bursts that fire while price is already up.
// Exit (holding): first of
//   - hard stop: close <= entry * 0.992 (-0.80%)
//   - trailing stop: close <= peak * (1 - trail), trail 0.90% until the close
//     is >= entry * 1.015, then 0.70%
//   - time stop: 460 bars held (~7.7h)
// Size: full cash on the single entry (long only, no leverage).
// Cooldown: 90 bars after any exit before a new entry is considered.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';

// Entry / exit parameters (chosen from a scratch-simulator plateau search;
// final numbers come from the official grade-local run, never from the sim).
const ENTRY_WIN = 45; // bars for the momentum return
const ENTRY_THR = 0.003; // +0.30%
const BASE_WIN = 240; // bars for the came-from-flat filter
const BASE_CAP = 0; // 240-bar return must be <= 0
const HARD_STOP = 0.008; // -0.80% from entry
const TRAIL_LOOSE = 0.009; // 0.90% from the running peak
const TRAIL_TIGHT = 0.007; // 0.70% once up 1.5%
const ARM_GAIN = 0.015; // tighten the trail once +1.5%
const MAX_HOLD = 460; // bars (~7.7h)
const COOLDOWN = 90; // bars after an exit before re-entering
const MAX_SLIPPAGE_BPS = 100;

const closes: number[] = [];
let barNo = 0;
let entryPrice = 0;
let peakPrice = 0;
let holdBars = 0;
let lastExitBar = -100000;
let holding = false;

function closeOf(state: BarsState): number | null {
  const raw = state.close(SYMBOL);
  if (raw === null) return null;
  return Number(raw) / 1e5;
}

function ret(win: number): number | null {
  if (closes.length <= win) return null;
  const now = closes[closes.length - 1];
  const then = closes[closes.length - 1 - win];
  if (then <= 0) return null;
  return now / then - 1;
}

const bot = {
  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    for (const bar of batch.bars) {
      if (bar.symbol !== SYMBOL) continue;
      closes.push(Number(BigInt(bar.c)) / 1e5);
      barNo += 1;
    }
    if (state.warmingUp) return [];
    const px = closeOf(state);
    if (px === null) return [];

    const pos = state.positions.get(SYMBOL);
    const qty = pos ? pos.qty : 0n;

    if (holding && qty > 0n) {
      holdBars += 1;
      if (px > peakPrice) peakPrice = px;
      const trail = px >= entryPrice * (1 + ARM_GAIN) ? TRAIL_TIGHT : TRAIL_LOOSE;
      const stopOut = px <= entryPrice * (1 - HARD_STOP);
      const trailOut = px <= peakPrice * (1 - trail);
      const timeOut = holdBars >= MAX_HOLD;
      if (stopOut || trailOut || timeOut) {
        holding = false;
        lastExitBar = barNo;
        return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat: consider an entry.
    holding = false;
    if (barNo - lastExitBar < COOLDOWN) return [];
    if (closes.length <= BASE_WIN) return [];
    const r45 = ret(ENTRY_WIN);
    const r240 = ret(BASE_WIN);
    if (r45 === null || r240 === null) return [];
    if (r45 < ENTRY_THR || r240 > BASE_CAP) return [];
    if (state.cash <= 0n) return [];
    const room = state.weightRoom(SYMBOL);
    const notional = state.cash < room ? state.cash : room;
    if (notional <= 0n) return [];
    entryPrice = px;
    peakPrice = px;
    holdBars = 0;
    holding = true;
    return [
      {
        side: 'buy',
        symbol: SYMBOL,
        notional_quote_units: notional.toString(),
        max_slippage_bps: MAX_SLIPPAGE_BPS,
      },
    ];
  },
};

await runBars(bot);
