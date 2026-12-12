// 読みもの「30％上がって30％下がると、元にもどる？」の本文の数字（自分で確かめた値と比べる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMS, ROWS } from '../src/yomimono/agari-sagari.mjs';

const near = (a, b, d = 0.001) => assert.ok(Math.abs(a - b) < d, `${a} と ${b}`);

test('30％上がって30％下がると91', () => {
  assert.equal(NUMS.up30, 130);
  assert.equal(NUMS.cut30, 39);
  assert.equal(NUMS.both30, 91);
  assert.equal(NUMS.loss30, 9);
  assert.equal(NUMS.rev30, 70);
  assert.equal(NUMS.revAdd30, 21);
  assert.equal(NUMS.revBoth30, 91);
  near(NUMS.need30, (30 / 70) * 100);
  assert.equal(NUMS.small5, 0.25);
  assert.equal(NUMS.need50, 100);
});

test('早見表：a％上がって下がると 100 − a²/100、もどる率は a/(100−a)・a/(100+a)', () => {
  assert.deepEqual(ROWS.map((r) => r.a), [5, 10, 20, 25, 30, 40, 50]);
  for (const r of ROWS) {
    near(r.both, 100 - (r.a * r.a) / 100);
    near(r.needUp, (r.a / (100 - r.a)) * 100);
    near(r.needDown, (r.a / (100 + r.a)) * 100);
    assert.ok(r.needDown < r.a && r.needUp > r.a);
  }
});

test('場面の例とまちがえやすいところ', () => {
  assert.deepEqual(NUMS.price, { up: 1200, down: 960, back: NUMS.price.back });
  near(NUMS.price.back, 50 / 3);
  assert.deepEqual(NUMS.fund, { down: 70, up: 91 });
  assert.equal(NUMS.fx.down, 135);
  assert.equal(NUMS.fx.up, 148.5);
  near(NUMS.fx.need, (15 / 135) * 100);
  near(NUMS.fx.yen, (10000 / 135 / (10000 / 150) - 1) * 100);
  assert.deepEqual(NUMS.seq, [110, 99, 108.9, 98.01]);
  assert.deepEqual(NUMS.half, { up: 150, down: 75 });
});
