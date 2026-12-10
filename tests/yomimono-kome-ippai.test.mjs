// 読みもの「お米5kgの値段は、茶わん1杯でいくら？」の本文の数字（自分で確かめた値と比べる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMS, TABLE, BAGS, MAFF, CUP_G } from '../src/yomimono/kome-ippai.mjs';

const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) < d, `${a} と ${b}`);

test('1杯は65g、5kgは約77杯、4,000円なら52円', () => {
  assert.equal(CUP_G, 65);
  near(NUMS.cups5, 5000 / 65);
  assert.equal(Math.round(NUMS.cups5), 77);
  near(NUMS.ex, 52);
  near(NUMS.step, 6.5);
});

test('早見表：5kgの値段×0.013', () => {
  assert.deepEqual(TABLE.map((x) => x.p), [2000, 2500, 3000, 3500, 4000, 4500, 5000]);
  for (const x of TABLE) near(x.cup, x.p * 0.013);
  near(TABLE[0].cup, 26);
  near(TABLE[6].cup, 65);
});

test('農林水産省の資料の数字と合う（約25円・約40円）', () => {
  assert.deepEqual(MAFF.map((m) => m.price), [1897, 3105]);
  assert.equal(Math.round(NUMS.maff[0]), 25);
  assert.equal(Math.round(NUMS.maff[1]), 40);
  near(NUMS.maff[0], 24.661);
  near(NUMS.maff[1], 40.365);
  near(NUMS.maffDiff, 15.704);
});

test('袋のくらべと1か月の例', () => {
  near(BAGS[0].cup, 54.6);
  near(BAGS[1].cup, 51.74);
  near(BAGS[2].cup, 50.57);
  assert.deepEqual(BAGS.map((b) => Math.round(b.cups)), [31, 77, 154]);
  near(NUMS.bagGap, 4.03);
  assert.equal(NUMS.month, 150);
  near(NUMS.monthKg, 9.75);
  near(NUMS.monthYen, 7761);
  near(NUMS.bagDays, 15.38);
  near(NUMS.bigCups, 62.5);
  near(NUMS.bigCup, 64);
});
