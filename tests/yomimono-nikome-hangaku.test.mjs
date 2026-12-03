// 読みもの「2個目半額は何％オフ？まとめ売りを1個あたりに直す」の本文の数字（自分で確かめた値と比べる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMS, DEALS, PRICES } from '../src/yomimono/nikome-hangaku.mjs';

const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) < d, `${a} と ${b}`);

test('売り方ごとの率：n個目がr％オフなら r÷n ％オフ', () => {
  const r = Object.fromEntries(DEALS.map((d) => [d.name, d]));
  near(r['2個目半額'].rate, 25);
  near(r['2個目30％オフ'].rate, 15);
  near(r['2個目無料'].rate, 50);
  near(r['3個目半額'].rate, 50 / 3);
  near(r['3個目無料'].rate, 100 / 3);
  near(r['4個目無料'].rate, 25);
  near(r['2個目半額'].per, 750);
  near(r['3個目無料'].per, 2000 / 3);
  for (const d of DEALS) near(d.rate, d.r / d.n);
  near(NUMS.r2, 25);
  near(NUMS.r3free, 100 / 3);
});

test('2個目半額の早見表：1個あたりの差は1個の値段の4分の1', () => {
  assert.deepEqual(PRICES.map((x) => x.total), [237, 297, 447, 597, 897, 1470]);
  for (const x of PRICES) near(x.sa, x.p / 4);
  near(PRICES[0].per, 118.5);
});

test('場面の例とまちがえやすいところ', () => {
  assert.equal(NUMS.drinkTotal, 237);
  near(NUMS.drinkPer, 118.5);
  near(NUMS.sixPer, 698 / 6);
  near(NUMS.set3Rate, (94 / 594) * 100);
  near(NUMS.set3Per, 500 / 3);
  assert.equal(NUMS.free3Total, 560);
  near(NUMS.free3Per, 560 / 3);
  assert.equal(NUMS.mixCheap, 547);
  near(NUMS.mixCheapRate, (149 / 696) * 100);
  assert.equal(NUMS.mixHigh, 497);
  near(NUMS.mixHighRate, (199 / 696) * 100);
  assert.deepEqual(NUMS.odd, { floor: 298, ceil: 299 });
  assert.equal(NUMS.one25, 298);
  assert.equal(NUMS.hangaku2, 597);
});
