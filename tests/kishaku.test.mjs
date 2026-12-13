import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dilute, ratioFromPercent, ratioFromParts, waterPart, volumeText, spoonText, capText, mlValue, literText, bottleTag, TSUYU_QUICK_AMOUNTS, TSUYU_QUICK_RATIOS } from '../src/lib/kishaku.mjs';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { setInlineScripts } from '../src/layout.mjs';

const r = (p) => {
  const x = dilute(p);
  return [volumeText(x.concentrate), volumeText(x.water), volumeText(x.total)];
};

test('作りたい量から（ページの計算例）', () => {
  assert.deepEqual(r({ ratio: 100, amount: 500 }), ['5ml', '495ml', '500ml']);
  assert.deepEqual(r({ ratio: 10, amount: 1000 }), ['100ml', '900ml', '1L']);
  assert.deepEqual(r({ ratio: 1, amount: 300 }), ['300ml', '0ml', '300ml']); // 薄めない
});

test('原液の量から・水の量から（ページの計算例）', () => {
  assert.deepEqual(r({ ratio: 50, amount: 10, from: 'concentrate' }), ['10ml', '490ml', '500ml']);
  assert.deepEqual(r({ ratio: 1000, amount: 2000, from: 'water' }), ['2ml', '2L', '2L']); // 2000 ÷ 999 ≒ 2.0ml
  assert.equal(dilute({ ratio: 1000, amount: 2000, from: 'water' }).concentrate.toFixed(3), '2.002');
  assert.ok(dilute({ ratio: 1, amount: 500, from: 'water' }).error);
  assert.deepEqual(r({ ratio: 2, amount: 100, from: 'concentrate' }), ['100ml', '100ml', '200ml']); // よくある質問「2倍に薄める」
});

test('濃度（%）から倍率（ページの計算例：6％を0.05％に）', () => {
  const p = ratioFromPercent(6, 0.05);
  assert.equal(p.ratio, 120);
  assert.equal(waterPart(p.ratio), '119');
  assert.deepEqual(r({ ratio: p.ratio, amount: 1000 }), ['8.3ml', '992ml', '1L']);
  assert.ok(ratioFromPercent(0.05, 6).error); // 濃くはできない
  assert.ok(ratioFromPercent(120, 1).error);
  assert.equal(ratioFromPercent(null, 1).empty, true);
});

test('何対何から倍率（ページの計算例：1対3で800ml）', () => {
  assert.equal(ratioFromParts(1, 3).ratio, 4);
  assert.deepEqual(r({ ratio: ratioFromParts(1, 3).ratio, amount: 800 }), ['200ml', '600ml', '800ml']);
  assert.equal(ratioFromParts(2, 3).ratio, 2.5);
  assert.equal(ratioFromParts(1, 0).ratio, 1); // 水なし＝薄めない
  assert.ok(ratioFromParts(0, 3).error);
  assert.ok(ratioFromParts(1, NaN).error);
  assert.equal(ratioFromParts(1, null).empty, true);
});

test('まちがった入力', () => {
  assert.equal(dilute({ ratio: null, amount: 500 }).empty, true);
  assert.ok(dilute({ ratio: 0.5, amount: 500 }).error);
  assert.ok(dilute({ ratio: 10, amount: 0 }).error);
  assert.ok(dilute({ ratio: NaN, amount: 500 }).error);
});

test('量の書き方・計量スプーンの目安', () => {
  assert.equal(volumeText(1500), '1.5L');
  assert.equal(volumeText(999.5), '1L'); // 四捨五入で 1,000ml
  assert.equal(volumeText(2.5), '2.5ml');
  assert.equal(spoonText(5), '小さじ1');
  assert.equal(spoonText(15), '大さじ1');
  assert.equal(spoonText(8.33), '小さじ1と⅔');
  assert.equal(spoonText(100), ''); // 大さじ3より多いときは出さない
  assert.equal(spoonText(0.5), ''); // 小さじ¼より少ないときは出さない
  assert.equal(waterPart(10), '9');
});

test('量の欄の数字と L の添え書き', () => {
  assert.equal(mlValue(5), '5');
  assert.equal(mlValue(8.333), '8.3');
  assert.equal(mlValue(2.002), '2');
  assert.equal(mlValue(2002.002), '2,002');
  assert.equal(literText(999), '');
  assert.equal(literText(1000), '＝1L');
  assert.equal(literText(2002.002), '約2L');
  assert.equal(literText(1500), '＝1.5L');
});

// ---- 使いみち別のページの表（src/pages/kishaku-uses.mjs）
const ml = (x) => `${mlValue(x)}ml`;
const fromWater = (ratio, water) => dilute({ ratio, amount: water, from: 'water' });

test('めんつゆ：つけつゆ・かけつゆの量（本文の例：3倍濃縮で100ml）', () => {
  const row = (ratio, amount) => {
    const x = dilute({ ratio, amount });
    return [ml(x.concentrate), ml(x.water)];
  };
  assert.deepEqual(row(ratioFromParts(1, 1).ratio, 100), ['50ml', '50ml']); // 2倍濃縮のつけつゆ
  assert.deepEqual(row(ratioFromParts(1, 3).ratio, 200), ['50ml', '150ml']); // 2倍濃縮のかけつゆ
  assert.deepEqual(row(3, 100), ['33ml', '67ml']); // 3倍濃縮のつけつゆ（1：2）
  assert.deepEqual(row(4, 100), ['25ml', '75ml']); // 4倍濃縮のつけつゆ（1：3）
  assert.equal(waterPart(3), '2');
});

test('塩素系漂白剤の表：6％から0.02・0.05・0.1％（水500ml・1L）', () => {
  const row = (target) => {
    const r = ratioFromPercent(6, target).ratio;
    return [ml(fromWater(r, 500).concentrate), ml(fromWater(r, 1000).concentrate)];
  };
  assert.deepEqual(row(0.02), ['1.7ml', '3.3ml']);
  assert.deepEqual(row(0.05), ['4.2ml', '8.4ml']);
  assert.deepEqual(row(0.1), ['8.5ml', '17ml']);
  // 花王の目安（作ったときの6％）：0.02％は水3Lに約10ml・0.05％は水3Lに約25ml・0.1％は水3Lに約50ml
  assert.equal(Math.round(fromWater(ratioFromPercent(6, 0.02).ratio, 3000).concentrate), 10);
  assert.equal(Math.round(fromWater(ratioFromPercent(6, 0.05).ratio, 3000).concentrate), 25);
  assert.equal(Math.round(fromWater(ratioFromPercent(6, 0.1).ratio, 3000).concentrate), 51);
});

test('ハイターのキャップの杯数（1杯 約25ml）', () => {
  assert.equal(capText(10, 25), '約0.4杯');
  assert.equal(capText(25, 25), '約1杯');
  assert.equal(capText(50.8, 25), '約2杯');
  assert.equal(capText(2, 25), ''); // 0.1杯より少ないときは出さない
});

test('液体肥料の表とマス：水1L・2L・10Lに入れる原液', () => {
  const row = (ratio) => [1000, 2000, 10000].map((w) => ml(fromWater(ratio, w).concentrate));
  assert.deepEqual(row(250), ['4ml', '8ml', '40ml']);
  assert.deepEqual(row(500), ['2ml', '4ml', '20ml']);
  assert.deepEqual(row(1000), ['1ml', '2ml', '10ml']);
  assert.deepEqual(row(2000), ['0.5ml', '1ml', '5ml']);
  // マスの「1Lに◯ml」
  assert.deepEqual([50, 100, 200].map((r) => ml(fromWater(r, 1000).concentrate)), ['20ml', '10ml', '5ml']);
});

test('薄め方の早見表（ページの表：できあがり500ml・1L・2Lの原液の量）', () => {
  const table = {
    2: ['250ml', '500ml', '1L'], 5: ['100ml', '200ml', '400ml'], 10: ['50ml', '100ml', '200ml'], 20: ['25ml', '50ml', '100ml'],
    50: ['10ml', '20ml', '40ml'], 100: ['5ml', '10ml', '20ml'], 200: ['2.5ml', '5ml', '10ml'], 500: ['1ml', '2ml', '4ml'], 1000: ['0.5ml', '1ml', '2ml'],
  };
  for (const [ratio, want] of Object.entries(table)) {
    assert.deepEqual([500, 1000, 2000].map((amount) => volumeText(dilute({ ratio: Number(ratio), amount }).concentrate)), want, `${ratio}倍`);
  }
});

test('希釈率の本文：計算式の例・使う場面の例・まちがえやすいところ・よくある質問', () => {
  assert.deepEqual(r({ ratio: 30, amount: 1500 }), ['50ml', '1.45L', '1.5L']); // 計算式の例：1.5Lを30倍
  assert.equal(dilute({ ratio: 30, amount: 1500 }).water, 1450);
  assert.deepEqual(r({ ratio: 20, amount: 500 }), ['25ml', '475ml', '500ml']); // スプレーボトル
  assert.deepEqual(r({ ratio: 50, amount: 30, from: 'concentrate' }), ['30ml', '1.47L', '1.5L']); // 原液の残り30ml
  assert.equal(dilute({ ratio: 50, amount: 30, from: 'concentrate' }).water, 1470);
  assert.equal(mlValue(dilute({ ratio: 100, amount: 3000, from: 'water' }).concentrate), '30'); // バケツの水3L
  assert.equal(ratioFromParts(1, 4).ratio, 5); // 5倍は原液1：水4（よくある質問も）
  assert.deepEqual(r({ ratio: 5, amount: 500 }), ['100ml', '400ml', '500ml']);
  assert.equal(ratioFromParts(100, 500).ratio, 6); // 原液100mlに水500mlは6倍
  assert.equal(Math.round((ratioFromParts(1, 100).ratio / 100 - 1) * 100), 1); // 1：100は101倍で、差は1％ほど
  assert.equal(dilute({ ratio: 10, amount: 1000 }).concentrate, 100); // できあがり1L
  assert.equal(mlValue(dilute({ ratio: 10, amount: 1000, from: 'water' }).concentrate), '111'); // 水1Lに足す
  assert.equal(volumeText(dilute({ ratio: 10, amount: 1000, from: 'water' }).total), '1.11L');
  assert.equal(ratioFromPercent(6, 0.6).ratio, 10); // 6％を10倍で0.6％
});

test('めんつゆの薄め方の本文：計算のしかたの例・使う場面の例・まちがえやすいところ', () => {
  const row = (ratio, amount, from) => {
    const x = dilute({ ratio, amount, from });
    return [ml(x.concentrate), ml(x.water), ml(x.total)];
  };
  assert.deepEqual(row(4, 240), ['60ml', '180ml', '240ml']); // 4倍濃縮でつけつゆ240ml
  assert.deepEqual(row(3, 400), ['133ml', '267ml', '400ml']); // 3倍濃縮で4人分400ml
  assert.deepEqual(row(2, 60), ['30ml', '30ml', '60ml']); // 2倍濃縮で1人分60ml
  assert.equal(spoonText(30), '大さじ2');
  assert.deepEqual(row(ratioFromParts(1, 3).ratio, 500), ['125ml', '375ml', '500ml']); // かけつゆ1：3で500ml
  assert.equal(dilute({ ratio: 2, amount: 400 }).concentrate / dilute({ ratio: 4, amount: 400 }).concentrate, 2); // 1：1と1：3
  assert.deepEqual([dilute({ ratio: 4, amount: 400 }).concentrate, dilute({ ratio: 2, amount: 400 }).concentrate], [100, 200]);
  assert.deepEqual([dilute({ ratio: 3, amount: 300 }).concentrate, dilute({ ratio: 2, amount: 300 }).concentrate], [100, 150]); // 3倍濃縮を1：1で
  assert.deepEqual(row(3, 15, 'concentrate'), ['15ml', '30ml', '45ml']); // よくある質問：つゆ大さじ1に水大さじ2
  assert.equal(spoonText(15), '大さじ1');
});

test('液体肥料の薄め方の本文：計算のしかたの例・使う場面の例・まちがえやすいところ', () => {
  assert.equal(ml(fromWater(1000, 4000).concentrate), '4ml'); // じょうろの水4Lを1000倍
  assert.equal(ml(fromWater(500, 500).concentrate), '1ml'); // 水500mlを500倍
  assert.equal(ml(fromWater(250, 5000).concentrate), '20ml'); // 水5Lを250倍
  const left = dilute({ ratio: 1000, amount: 10, from: 'concentrate' }); // 原液の残り10ml
  assert.deepEqual([left.water, left.total], [9990, 10000]);
  assert.equal(dilute({ ratio: 2000, amount: 10, from: 'concentrate' }).total, 20000);
  assert.equal(ml(fromWater(2000, 1000).concentrate), '0.5ml');
  assert.equal(2000 / 250, 8); // 250倍は2000倍の8倍の濃さ
  assert.deepEqual([ml(fromWater(1000, 1000).concentrate), ml(fromWater(500, 1000).concentrate)], ['1ml', '2ml']); // 鉢花に500倍は1000倍の2倍
  assert.equal(ratioFromPercent(100, 0.1).ratio, 1000); // 1000倍は0.1％
  assert.equal(ratioFromPercent(100, 1).ratio, 100); // 1％は100倍
  assert.deepEqual([ml(fromWater(500, 2000).concentrate), ml(fromWater(1000, 2000).concentrate)], ['4ml', '2ml']); // よくある質問：水2L
});

test('ボトルに貼る表示の文（#207）：濃度・できあがり・漂白剤の量は答えと同じ', () => {
  const tag = (target, amount, from) => {
    const ratio = ratioFromPercent(6, target).ratio;
    const res = dilute({ ratio, amount, from });
    return [bottleTag(6 / ratio, res), res];
  };
  const [a, ra] = tag(0.02, 500, 'total');
  assert.equal(a.pct, '次亜塩素酸ナトリウム 0.02％');
  assert.equal(a.made, `できあがり 500ml（漂白剤 ${volumeText(ra.concentrate)}＋水）`);
  assert.equal(a.made, 'できあがり 500ml（漂白剤 1.7ml＋水）');
  // 水の量から入れたときも、できあがりの量で書く（水1Lに0.05％ → 漂白剤8.4ml・できあがり1.01L）
  const [b, rb] = tag(0.05, 1000, 'water');
  assert.equal(b.pct, '次亜塩素酸ナトリウム 0.05％');
  assert.equal(b.made, `できあがり ${volumeText(rb.total)}（漂白剤 8.4ml＋水）`);
  assert.equal(b.made, 'できあがり 1.01L（漂白剤 8.4ml＋水）');
  // 2Lで0.1％
  const [c] = tag(0.1, 2000, 'total');
  assert.equal(c.made, `できあがり 2L（漂白剤 ${volumeText(dilute({ ratio: 60, amount: 2000 }).concentrate)}＋水）`);
  // 「その他」に入れた濃度（0.025％）も、3桁まで
  const [d] = tag(0.025, 1000, 'total');
  assert.equal(d.pct, '次亜塩素酸ナトリウム 0.025％');
});

test('ボトルに貼る表示（#207）：札とボタンは /hyohakuzai/ だけ', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  setInlineScripts(Object.fromEntries(readdirSync(join(here, '../src/client')).filter((f) => f.endsWith('.js')).map((f) => [f, '/* */'])));
  const pages = (await import('../src/pages/kishaku-uses.mjs')).default();
  const by = Object.fromEntries(pages.map((p) => [p.path, p.html]));
  const h = by['/hyohakuzai/'];
  const bar = h.match(/<div class="cm-add" id="cm-bar"[^>]*>(.*?)<\/div>/s)[1];
  assert.match(bar, /^<button type="button" class="tool-btn" id="hl-print" hidden>表示を印刷する<\/button>/);
  assert.equal((h.match(/class="hl-tag"/g) || []).length, 8); // 2列×4段の8枚で固定
  assert.equal((h.match(/飲めません/g) || []).length, 8);
  assert.match(h, /@media print\{@page\{size:A4;margin:12mm\}/);
  assert.match(h, /\.calc>:not\(\.hl-sheet\)/); // 印刷では札のほかは出さない
  assert.match(h, /grid-template-columns:1fr 1fr;grid-auto-rows:66mm/);
  assert.match(h, /作った日<span class="hl-blank"><\/span>月/); // 作った日は手で書く空欄
  for (const path of ['/mentsuyu/', '/ekihi/']) {
    assert.ok(!by[path].includes('hl-print'), path);
    assert.ok(!by[path].includes('hl-tag'), path);
    assert.ok(!by[path].includes('hl-sheet'), path);
  }
  const k = (await import('../src/pages/kishaku.mjs')).default();
  const kh = Array.isArray(k) ? k.map((x) => x.html).join('') : k.html;
  assert.ok(!kh.includes('hl-print') && !kh.includes('hl-tag'), '/kishaku/');
});

test('使うときの注意（#210）：注意の行と出典がぜんぶ /hyohakuzai/ に出る・容器の表示は札の「飲めません」と合う', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  setInlineScripts(Object.fromEntries(readdirSync(join(here, '../src/client')).filter((f) => f.endsWith('.js')).map((f) => [f, '/* */'])));
  const { HYOHAKU_CAUTIONS, HYOHAKU_CAUTION_SOURCES } = await import('../src/data/hyohakuzai.mjs');
  const pages = (await import('../src/pages/kishaku-uses.mjs')).default();
  const h = pages.find((p) => p.path === '/hyohakuzai/').html;
  const sec = h.match(/id="caution"[\s\S]*?<\/ul>\s*<p class="note">出典：(.*?)<\/p>/);
  assert.ok(sec, '使うときの注意の節');
  const items = sec[0].match(/<li>[^<]*<\/li>/g) || [];
  assert.equal(items.length, HYOHAKU_CAUTIONS.length);
  assert.equal(HYOHAKU_CAUTIONS.length, 6);
  for (const c of HYOHAKU_CAUTIONS) assert.ok(items.includes(`<li>${c}</li>`), c);
  const links = sec[1].match(/<a href="[^"]+">[^<]+<\/a>/g) || [];
  assert.equal(links.length, HYOHAKU_CAUTION_SOURCES.length);
  assert.equal(HYOHAKU_CAUTION_SOURCES.length, 3);
  assert.ok(sec[1].includes('<a href="https://www.pref.miyagi.jp/documents/3619/378518.pdf">宮城県</a>'));
  // 容器に書く注意と、ボトルに貼る札（#207）の大きな字は同じ「飲めない」
  assert.ok(HYOHAKU_CAUTIONS.some((c) => c.includes('容器') && c.includes('飲めない')));
  assert.match(h, /<span class="hl-big">飲めません<\/span>/);
});

test('めんつゆの早見表：つけつゆの量 × 2〜4倍濃縮のつゆと水（ページの使う場面の例と同じ）', () => {
  assert.deepEqual(TSUYU_QUICK_AMOUNTS, [100, 200, 300, 400, 500]);
  assert.deepEqual(TSUYU_QUICK_RATIOS, [2, 3, 4]);
  const cell = (ratio, amount) => {
    const d = dilute({ ratio, amount });
    return [volumeText(d.concentrate), volumeText(d.water)];
  };
  assert.deepEqual(cell(3, 400), ['133ml', '267ml']);
  assert.deepEqual(cell(2, 100), ['50ml', '50ml']);
  assert.deepEqual(cell(4, 500), ['125ml', '375ml']);
});
