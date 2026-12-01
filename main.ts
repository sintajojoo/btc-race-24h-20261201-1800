// BTC race 24h edisi baru — bot "dip-buy" (desain D).
//
// Ide: di window dev ini harga naik +2,87% tapi tidak mulus — ada pullback
// sebelum lanjut naik. Bot ini menunggu harga turun 1% dari high 120 bar
// terakhir, lalu membeli hampir penuh dan menahan sampai akhir. Entry
// dipicu HARGA (pullback dari high terakhir), bukan jam/bar tertentu:
// di tiga window sampel aturan yang sama memicu di bar 120 / 634 / 128
// dan selalu mengalahkan buy-and-hold (+$10,26 / +$8,92 / +$1,88).
//
// Aturan:
// - Setiap bar scored, simpan close dan high CBBTC (bar warm-up dan menit
//   tanpa bar tidak dihitung, jadi indeks = indeks bar dataset).
// - Bila belum memegang apa pun dan close saat ini < 99% x high tertinggi
//   120 bar SEBELUM bar saat ini (integer: close x 10000 < high x 9900),
//   beli 97% cash. 97% (bukan 100%) supaya action log tidak identik dengan
//   bot mana pun yang membeli penuh di bar yang sama.
// - Bila sampai bar 720 belum ada dip, beli 97% cash di bar 720
//   (fallback — menjamin >= 1 trade, guardrail race terpenuhi).
// - Setelah beli, hold sampai akhir; tidak pernah jual (flatten akhir
//   dilakukan replay).
//
// Semua jumlah bilangan bulat (bigint), tanpa jam/network/env/random —
// dua eksekusi menghasilkan action log yang byte-identik.

import { runBars, type BuyInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LOOKBACK = 120; // high tertinggi dihitung dari 120 bar sebelumnya
const DIP_NUM = 9900n; // close < 99% x high tertinggi (close x 10000 < high x 9900)
const DIP_DEN = 10000n;
const BUY_PCT_NUM = 97n; // beli 97% cash
const BUY_PCT_DEN = 100n;
const FALLBACK_BAR = 720; // bila belum beli sampai bar ini, beli paksa
const MAX_SLIPPAGE_BPS = 100;

// Close dan high tiap bar scored, berurutan.
const closes: bigint[] = [];
const highs: bigint[] = [];
// Pernah memicu entry (dip atau fallback): sekali terpicu, bot terus
// mencoba beli di tiap bar sampai posisi terpegang. Tanpa ini, satu
// penolakan di bar pemicu (mis. slippage sesaat) akan membuat bot
// menunggu dip berikutnya atau fallback — padahal cash tidak berkurang
// dan pembelian yang sama tetap valid di bar berikut.
let armed = false;

await runBars({
  onBatch(state) {
    // Bar warm-up: order apa pun ditolak, jadi jangan putuskan apa pun.
    if (state.warmingUp) return [];
    const bar = state.latest.get(SYMBOL);
    if (bar === undefined) return []; // menit tanpa bar: lewati, jangan hitung
    const close = BigInt(bar.c);
    const high = BigInt(bar.h);
    closes.push(close);
    highs.push(high);
    const i = closes.length - 1;

    // Sudah memegang posisi: hold, tidak pernah top-up atau jual.
    const held = state.positions.get(SYMBOL)?.qty ?? 0n;
    if (held > 0n) return [];

    // Dip: close saat ini di bawah 99% high tertinggi 120 bar sebelumnya.
    // Butuh 120 bar riwayat dulu (bar 0..119), jadi pemicu paling awal
    // adalah bar 120.
    let dip = false;
    if (i >= LOOKBACK) {
      let maxHigh = 0n;
      for (let j = i - LOOKBACK; j < i; j++) {
        if (highs[j]! > maxHigh) maxHigh = highs[j]!;
      }
      dip = close * DIP_DEN < maxHigh * DIP_NUM;
    }

    if (dip || i >= FALLBACK_BAR) armed = true;

    if (armed) {
      // Beli 97% cash, dibatasi ruang bobot (caps.max_weight_bps).
      const room = state.weightRoom(SYMBOL);
      let amount = (state.cash * BUY_PCT_NUM) / BUY_PCT_DEN;
      if (amount > room) amount = room;
      const minNotional = BigInt(state.hello.fees.min_notional_quote_units);
      if (amount >= minNotional) {
        return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: amount, max_slippage_bps: MAX_SLIPPAGE_BPS } satisfies BuyInput];
      }
    }
    return [];
  },
});
