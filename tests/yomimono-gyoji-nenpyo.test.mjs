// 読みもの「一家の行事を1枚の年表に」の本文の数字（例の家族の生まれた年から、手で数えた値と比べる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMS, COUNT_MAN, COUNT_KAZOE, TABLE } from '../src/yomimono/gyoji-nenpyo.mjs';

test('年ごとの行事の数', () => {
  assert.deepEqual(COUNT_MAN, [2, 2, 2, 2, 1, 1, 0]);
  assert.deepEqual(COUNT_KAZOE, [2, 2, 3, 0, 1, 1, 1]);
  assert.equal(NUMS.totalMan, 10);
  assert.equal(NUMS.totalKazoe, 10);
  assert.equal(NUMS.busyKazoe, 2029);
  assert.equal(NUMS.maxKazoe, 3);
  assert.equal(NUMS.emptyKazoe, 2030);
  assert.equal(NUMS.manRun, true);
});

test('厄年（数え年）', () => {
  assert.equal(NUMS.fatherHon, 2027); // 1986 + 42 − 1
  assert.equal(NUMS.fatherManAtHon, 41);
  assert.equal(NUMS.motherHon33, 2028); // 1996 + 33 − 1
  assert.equal(NUMS.motherHon37, 2032);
  assert.equal(NUMS.motherYaku, 6); // 2027〜2029・2031〜2033
});

test('七五三・入学', () => {
  assert.equal(NUMS.girl7kazoe, 2028);
  assert.equal(NUMS.girl7man, 2029);
  assert.equal(NUMS.girlEntry, 2029);
  assert.equal(NUMS.boy3kazoe, 2027);
  assert.equal(NUMS.boy3man, 2028);
  assert.equal(NUMS.boyEntry, 2031); // 2025年2月生まれは早生まれ
  assert.equal(NUMS.boyEntryApr, 2032);
  assert.equal(NUMS.earlyEntry, 2029); // 2023年2月生まれ
  assert.equal(NUMS.earlyMan7, 2030);
  assert.equal(NUMS.earlyKazoe7, 2029);
  assert.equal(NUMS.earlyGrade, 2);
});

test('長寿祝い（古希）', () => {
  assert.equal(NUMS.gpKokiKazoe, 2026); // 1957 + 70 − 1
  assert.equal(NUMS.gpKokiMan, 2027);
  assert.equal(NUMS.gmKokiKazoe, 2029);
  assert.equal(NUMS.gmKokiMan, 2030);
});

test('年表', () => {
  assert.equal(TABLE.length, 7);
  assert.match(TABLE[0].adults, /父 本厄（42歳）/);
  assert.match(TABLE[1].kids, /上の子 7歳の七五三（数え）/);
  assert.match(TABLE[6].adults, /祖父 喜寿（数え）/);
  assert.equal(NUMS.printGakureki, 'gakureki-2027.pdf');
});
