// 読みもの「引っ越しの届けは14日以内：最後の日を日付で数える」の本文の数字（カレンダーで自分で数えた値と比べる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMS, ROWS, after } from '../src/yomimono/hikkoshi-kigen.mjs';

test('3月27日に移ったとき', () => {
  assert.equal(NUMS.kigen, 14);
  assert.equal(NUMS.last, '2027-04-10');
  assert.equal(NUMS.sameWd, true);
  assert.equal(NUMS.incl, 15);
  assert.equal(NUMS.wrong, '2027-04-09');
});

test('月末・うるう年・年の暮れ', () => {
  assert.equal(NUMS.m31, '2027-04-14');
  assert.equal(NUMS.m30, '2027-05-14');
  assert.equal(NUMS.feb27, '2027-03-06');
  assert.equal(NUMS.feb28, '2028-03-05');
  assert.equal(NUMS.kure, '2027-01-11');
  assert.equal(NUMS.seijin, '2027-01-11');
  assert.equal(after('2027-02-28'), '2027-03-14'); // 2月の最後の日も次の月の14日
  assert.deepEqual(ROWS.map((r) => r.to), ['2027-04-10', '2027-04-14', '2027-05-14', '2027-03-06', '2028-03-05', '2027-01-11']);
});
