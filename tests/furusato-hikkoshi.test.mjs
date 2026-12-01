import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hikkoshiPlan, hikkoshiYear } from '../src/lib/furusato-hikkoshi.mjs';
import { HK_EX } from '../src/pages/furusato-hikkoshi.mjs';

const d = (y, m, dd) => ({ y, m, d: dd });
const plan = (move, how, today = d(2026, 12, 1)) => hikkoshiPlan({ move, how, today });

test('引っ越し：寄付の年は、1月10日までは前の年', () => {
  assert.equal(hikkoshiYear(d(2026, 12, 1)), 2026);
  assert.equal(hikkoshiYear(d(2027, 1, 10)), 2026);
  assert.equal(hikkoshiYear(d(2027, 1, 11)), 2027);
});

test('引っ越し：翌年1月1日までなら新しい住所の市区町村、申請のあとなら1月10日までに届け出', () => {
  const r = plan(d(2026, 12, 20), 'mae');
  assert.deepEqual([r.year, r.city, r.needs, r.due, r.days], [2026, 'new', true, d(2027, 1, 10), 40]);
  assert.equal(plan(d(2027, 1, 1), 'mae').city, 'new'); // 1月1日の引っ越しは新しい住所
  assert.equal(plan(d(2027, 1, 1), 'mae').needs, true);
});

test('引っ越し：1月2日からあとは前の住所の市区町村で、届け出は要らない', () => {
  const r = plan(d(2027, 1, 2), 'mae');
  assert.deepEqual([r.city, r.needs], ['old', false]);
  assert.deepEqual([plan(d(2027, 3, 31), 'mae').city, plan(d(2027, 3, 31), 'mae').needs], ['old', false]);
});

test('引っ越し：これから出す申請書には1月1日の住所、確定申告なら届け出は要らない', () => {
  assert.deepEqual([plan(d(2026, 12, 20), 'ato').write, plan(d(2026, 12, 20), 'ato').needs], ['new', false]);
  assert.equal(plan(d(2027, 1, 5), 'ato', d(2027, 1, 6)).write, 'old');
  const k = plan(d(2026, 12, 20), 'kakutei');
  assert.deepEqual([k.city, k.needs, k.write], ['new', false, '']);
});

test('引っ越し：1月10日の当日は前の年の寄付であと0日、まちがった入力', () => {
  assert.equal(plan(d(2026, 12, 20), 'mae', d(2027, 1, 10)).days, 0);
  assert.equal(plan(null, 'mae').empty, true);
  assert.equal(plan(d(2024, 5, 1), 'mae').field, 'move');
  assert.equal(plan(d(2028, 1, 1), 'mae').field, 'move');
});

test('引っ越し：ページに載せる例', () => {
  assert.deepEqual([HK_EX.dec.city, HK_EX.dec.needs], ['new', true]);
  assert.deepEqual([HK_EX.jan.city, HK_EX.jan.needs], ['old', false]);
  assert.deepEqual([HK_EX.ato.write, HK_EX.ato.needs], ['old', false]);
});
