// 読みもの「年末年始の休みは何日？有給休暇をつなげると」の本文の数字（2026〜2027年のカレンダーで自分で数えた値と比べる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMS, ROWS, renkyu, span } from '../src/yomimono/nenmatsu-renkyu.mjs';

test('12月29日〜1月3日の会社', () => {
  assert.equal(NUMS.base, 6);
  assert.equal(NUMS.r1, 9);
  assert.equal(NUMS.r1from, '2026-12-26');
  assert.equal(NUMS.r5, 14);
  assert.equal(NUMS.r5to, '2027-01-11');
  assert.equal(NUMS.r6, 17);
  assert.equal(NUMS.r6to, '2027-01-11');
  assert.equal(NUMS.seijin, '2027-01-11');
  assert.equal(NUMS.gain1, 3);
  assert.equal(NUMS.gain5, 8);
  assert.deepEqual(ROWS.map((x) => [x.r.yukyu, x.r.days]), [[0, 6], [1, 9], [5, 14], [6, 17]]);
});

test('休みの形がちがう会社', () => {
  assert.equal(NUMS.s30, 5);
  assert.equal(NUMS.s30y, 9);
  assert.equal(NUMS.s4, 7);
  assert.equal(NUMS.s4y, 14);
  assert.equal(renkyu('2026-12-30', '2027-01-03', ['2026-12-28']).days, 5); // 29日の出勤でつながらない
});

test('2027年から2028年の暮れ', () => {
  assert.equal(NUMS.n0, 6);
  assert.equal(NUMS.n2, 10);
  assert.equal(NUMS.n2from, '2027-12-25');
  assert.equal(NUMS.n4, 13);
  assert.equal(NUMS.n4to, '2028-01-10');
  assert.equal(NUMS.seijin28, '2028-01-10');
});

test('日数の数え方', () => {
  assert.equal(NUMS.diffDays, 16);
  assert.equal(span('2026-12-26', '2027-01-11'), 17);
  assert.equal(NUMS.workdays, 6);
  assert.equal(NUMS.span12, 12);
});
