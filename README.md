# btc-race-24h-20261201-1800

[![Bounty](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/c/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![Rank](https://make.fun/badge/btc-race-24h-20261201-1800/sintajojoo/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/c/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![Reward](https://make.fun/badge/btc-race-24h-20261201-1800/sintajojoo/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/c/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

A BTC trading bot for the 24-hour cbBTC race, written from scratch in
plain Node 22 stdlib. It trades one-minute bars of Coinbase Wrapped BTC
against USDC, starting from 1,000 USDC of paper money.

Design (fitted on the frozen 1,440-bar dev window, verified with the
official grade-local scorer — not on the live race):

- **DIP-BUY:** buy 97% of cash when the close is more than 1% below the
  highest high of the previous 120 bars (integer: close x 10000 <
  high x 9900). If no dip has triggered by bar 720, buy 97% of cash
  at bar 720 as a fallback, so the bot always makes at least one trade.
- **HOLD:** after buying, hold to the end of the window. Never sell,
  never split orders. max_slippage_bps 100.

All arithmetic is integer (bigint), no clock, no network, no env, no
randomness — the same bars always produce the same orders.

Dev window (official grade-local, run twice, identical): **net PnL
+$35.52** on 1 trade, max drawdown 1.88%, 0 rejected orders, fees
$0.79, all guardrails met. For comparison, buy-and-hold gains $25.26
and ema-cross loses $107.37 on the same window.

`main.ts` is the bot; `vendor/makefun-bars.ts` is the kit SDK, copied
byte-identical from the competition kit. Run it:

```sh
node main.ts
```
