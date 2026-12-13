// 印刷用の早見表（A4・1枚のPDF）。表の数字はサイトの計算（src/lib）とデータ（src/data）から作り、手で打ちこまない
// 見た目は「手帳のおまけのページ」（10/26 しょーくんが3案からえらんだ B）：明朝の題、細い罫線、元号が変わる所に黒い線、色は年の赤だけ。絵は入れない
// どのPDFも右下のすみにサイト名と、そのページのURLのQRコード（QRは make-prints.py が segno で作って、HTML の印 <span class="qr" data-url> に入れる）
// PDF は scripts/make-prints.py がこの HTML から作って public/print/ にコミットする。年が入るもの（年齢・学歴）は今年と来年のぶんを置き、
// ページは今年のPDFにリンクする（1月1日の毎日のビルドで自動で次の年に切りかわる）。毎年11月の予約タスクが次の年のPDFを足す
import { existsSync, readdirSync } from 'node:fs';
import { SITE } from './site.mjs';
import { ERA_TABLE } from './lib/wareki.mjs';
import { warekiOf, warekiOfYear, etoOf } from './lib/hizuke.mjs';
import { gakureki } from './lib/gakureki.mjs';
import { volumeText, dilute, QUICK_RATIOS, QUICK_TOTALS, TSUYU_QUICK_AMOUNTS, TSUYU_QUICK_RATIOS } from './lib/kishaku.mjs';
import { calcDiscount, wariLabel, QUICK_PRICES, QUICK_RATES } from './lib/waribiki.mjs';
import { fmt } from './lib/number.mjs';
import { enbun, spoonText, ENBUN_QUICK_BASE, ENBUN_QUICK_PCT, ENBUN_SPOON_GRAMS } from './lib/enbun.mjs';
import { ENBUN_SPOON } from './data/enbun.mjs';
import { kakeritsu, kakeText, KAKE_TILES, KAKE_QUICK } from './lib/kakeritsu.mjs';
import { senzaiOf, SENZAI_QUICK_WATER } from './lib/senzai.mjs';
import { SENZAI, SENZAI_CHECKED } from './data/senzai.mjs';
import { touyu, TOUYU_QUICK_LPH, TOUYU_QUICK_HOURS } from './lib/touyu.mjs';
import { TOUYU_PRICE, TOUYU_HEATERS, TOUYU_HEATERS_CHECKED } from './data/touyu.mjs';
import { HYOHAKU_SRC, HYOHAKU_CAP, HYOHAKU_TARGETS, HYOHAKU_CAUTIONS, HYOHAKU_AMOUNT_SOURCES, HYOHAKU_CAUTION_SOURCES, hyohakuAmount } from './data/hyohakuzai.mjs';

export const THIS_YEAR = Number(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Tokyo', year: 'numeric' }).format(new Date()));
const PRINT_DIR = new URL('../public/print/', import.meta.url);

export const PRINTS = {
  nenrei: { name: '年齢・和暦の早見表', path: '/nenrei/', yearly: true },
  gakureki: { name: '学歴早見表', path: '/gakureki/', yearly: true },
  hyohakuzai: { name: '消毒液の作り方', path: '/hyohakuzai/', yearly: false },
  waribiki: { name: '割引の早見表', path: '/waribiki/', yearly: false },
  kishaku: { name: '薄め方の早見表', path: '/kishaku/', yearly: false },
  enbun: { name: '塩の量の早見表', path: '/enbun-noudo/', yearly: false },
  kakeritsu: { name: '掛け率の早見表', path: '/kakeritsu/', yearly: false },
  senzai: { name: '洗剤の量の早見表', path: '/sentaku-senzai/', yearly: false },
  touyu: { name: '18Lが何日もつかの早見表', path: '/touyu-dai/', yearly: false },
  mentsuyu: { name: 'めんつゆの早見表', path: '/mentsuyu/', yearly: false },
};
export const HYOHAKU_PRINT_WATERS = [500, 1000, 2000];

export const printFile = (kind, year) => (PRINTS[kind].yearly ? `${kind}-${year}.pdf` : `${kind}.pdf`);

/** ページに置く「印刷用のPDF」のリンク。今年のPDFがなければ、いちばん新しい年のPDF（年はリンクの字に出す） */
export function printLink(kind, { year = THIS_YEAR, label = '印刷用のPDF' } = {}) {
  const p = PRINTS[kind];
  let file = printFile(kind, year);
  let y = year;
  if (p.yearly && !existsSync(new URL(file, PRINT_DIR))) {
    const years = readdirSync(PRINT_DIR).map((f) => f.match(new RegExp(`^${kind}-(\\d{4})\\.pdf$`))).filter(Boolean).map((m) => Number(m[1])).filter((n) => n < year);
    if (!years.length) throw new Error(`public/print/${file} がない（python3 scripts/make-prints.py で作る）`);
    y = Math.max(...years);
    file = printFile(kind, y);
  }
  if (!existsSync(new URL(file, PRINT_DIR))) throw new Error(`public/print/${file} がない（python3 scripts/make-prints.py で作る）`);
  return `<p class="print-link"><a href="/print/${file}">${label}（A4・1枚${p.yearly ? `・${y}年` : ''}）</a></p>`;
}

const era = (text) => text.slice(0, 2);
const host = SITE.url.replace(/^https?:\/\//, '');
const split = (rows, sizes) => {
  let i = 0;
  return sizes.map((n) => rows.slice(i, (i += n)));
};

const CSS = `@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#fff;color:#222;font-family:'Noto Serif CJK JP','Noto Serif JP',serif}
.page{position:relative;width:210mm;height:297mm;overflow:hidden;padding:16mm 14mm 0}
header{display:flex;align-items:baseline;justify-content:space-between;border-bottom:.2mm solid #222;padding-bottom:2mm;margin-bottom:.7mm}
.rule2{border-top:.2mm solid #222;margin-bottom:5mm}
h1{margin:0;font-size:7.4mm;font-weight:600;letter-spacing:.6mm}
.ed{font-size:3.6mm}
.ed b{color:#b3262e;font-weight:600}
table{border-collapse:collapse;width:100%;table-layout:fixed}
th,td{padding:0;white-space:nowrap;line-height:1}
th{font-size:2.8mm;font-weight:500;text-align:left;border-bottom:.2mm solid #222;color:#444}
td{border-bottom:.12mm solid #c9c9c9}
tr.era td{border-top:.35mm solid #222}
.r{text-align:right}
.num{font-variant-numeric:tabular-nums}
.sans{font-family:'Noto Sans CJK JP','Noto Sans JP',sans-serif}
.note{font-size:3mm;color:#444;margin:0}
footer{position:absolute;right:12mm;bottom:8mm;display:flex;align-items:flex-end;gap:3mm;text-align:right;line-height:1.5}
footer b{display:block;font-size:3.6mm;font-weight:600;color:#222}
footer small{display:block;font-size:2.6mm;color:#666}
.qr{display:block;width:20mm;height:20mm}
.qr svg{display:block;width:100%;height:100%}`;

/** そのページのURL（QRコードの中身） */
export const printUrl = (kind) => `${SITE.url}${PRINTS[kind].path}`;

const doc = (title, css, body, path) =>
  `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>${title}｜${SITE.name}</title><style>${CSS}\n${css}</style></head><body><div class="page">${body}<footer><div><b>${SITE.name}</b><small>${host}${path}</small></div><span class="qr" data-url="${SITE.url}${path}"></span></footer></div></body></html>`;

// 年齢・和暦：今年の0歳から100歳まで（101行を3列）。年齢は今年の誕生日のあと
function nenreiHtml(year) {
  const rows = Array.from({ length: 101 }, (_, age) => {
    const y = year - age;
    const w = warekiOfYear(y);
    return { y, age, wa: w.text, before: w.before, eto: etoOf(y).kanji };
  });
  const table = (part) => {
    let prev = null;
    const trs = part.map((r) => {
      const cls = prev && era(prev.wa) !== era(r.wa) ? ' class="era"' : '';
      prev = r;
      const wa = r.before ? `<span class="two">${r.before}<br>${r.wa}</span>` : r.wa;
      return `<tr${cls}><td class="num age sans r">${r.age}</td><td class="num">${r.y}</td><td>${wa}</td><td class="eto">${r.eto}</td></tr>`;
    });
    return `<table><colgroup><col style="width:17%"><col style="width:22%"><col style="width:45%"><col style="width:16%"></colgroup><thead><tr><th class="r">年齢</th><th>西暦</th><th>和暦</th><th>干支</th></tr></thead><tbody>${trs.join('')}</tbody></table>`;
  };
  const eras = ERA_TABLE.filter((e) => ['令和', '平成', '昭和'].includes(e.name))
    .reverse()
    .map((e) => `${e.name} ${e.start.y}年${e.start.m}月${e.start.d}日`)
    .join('　');
  const css = `.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:0 6mm}
th{height:6mm}
td{height:6.6mm;font-size:3.5mm}
td.age{font-weight:700;font-size:3.6mm;padding-right:2.2mm}
th.r{padding-right:2.2mm}
td.eto{color:#444}
.two{display:block;font-size:2.5mm;line-height:1.2}
.note{margin-top:4mm}`;
  const body = `<header><h1>年齢早見表</h1><div class="ed"><b>${year}年</b>（${warekiOfYear(year).text}）の誕生日のあとの年齢</div></header><div class="rule2"></div>
<div class="cols">${split(rows, [34, 34, 33]).map(table).join('')}</div>
<p class="note">元号のはじまり　${eras}</p>`;
  return doc(`年齢早見表 ${year}年（${warekiOfYear(year).text}）`, css, body, PRINTS.nenrei.path);
}

// 学歴：去年から66年分の生まれ年（33行を2列）。入学は4月、卒業は3月。小・中・高の卒業は次の学校に入る年と同じ
function gakurekiHtml(year) {
  // 生まれた年の和暦は、この行の人が生まれる4月2日〜12月31日のもの（2019年は平成31年と令和元年）
  const nen = (w) => `${w.era}${w.year === 1 ? '元' : w.year}`;
  const short = (w) => `${w.era[0]}${w.year === 1 ? '元' : w.year}`;
  const rows = Array.from({ length: 66 }, (_, i) => {
    const y = year - 1 - i;
    const g = gakureki({ birth: `${y}-06-01` }).rows;
    const a = warekiOf({ y, m: 4, d: 2 });
    const z = warekiOf({ y, m: 12, d: 31 });
    return { y, wa: z.era, birthWa: a.era === z.era ? nen(z) : `${short(a)}・${short(z)}`, cells: [0, 2, 4, 6, 7].map((k) => g[k]) };
  });
  const head = [['小学校', '入学'], ['小学校卒業', '中学校入学'], ['中学校卒業', '高校入学'], ['高校卒業', '大学入学'], ['大学', '卒業']];
  const table = (part) => {
    let prev = null;
    const trs = part.map((r) => {
      const cls = prev && era(prev.wa) !== era(r.wa) ? ' class="era"' : '';
      prev = r;
      return `<tr${cls}><td class="by"><div><span class="num">${r.y}</span><small>${r.birthWa}</small></div></td>${r.cells.map((c) => `<td><div><span class="num">${c.y}</span><small>${c.wareki}</small></div></td>`).join('')}</tr>`;
    });
    return `<table><colgroup><col style="width:17.5%">${'<col style="width:16.5%">'.repeat(5)}</colgroup><thead><tr><th>生まれた年</th>${head.map(([a, b]) => `<th>${a}<br>${b}</th>`).join('')}</tr></thead><tbody>${trs.join('')}</tbody></table>`;
  };
  const css = `.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 6mm}
th{height:8.6mm;font-size:2.3mm;line-height:1.25;vertical-align:bottom;padding-bottom:1mm}
.page{padding-top:11.5mm}
td{height:6.3mm;font-size:3.2mm}
td div{display:flex;flex-direction:column;justify-content:center;height:6.3mm;line-height:1.05}
td small{font-size:2.1mm;color:#555;margin-top:.45mm}
td.by .num{font-weight:700}
.note{margin-top:3mm}`;
  const body = `<header><h1>学歴早見表</h1><div class="ed">履歴書の入学と卒業の年　入学は4月・卒業は3月</div></header><div class="rule2"></div>
<div class="cols">${split(rows, [33, 33]).map(table).join('')}</div>
<p class="note">4月2日〜12月31日生まれの年です。1月1日〜4月1日生まれは前の年の行を見てください。浪人・留年なしの年です。</p>`;
  return doc(`学歴早見表 ${year}年`, css, body, PRINTS.gakureki.path);
}

// 消毒液：作る濃度ごとに、水500ml・1L・2Lに入れる漂白剤の量
function hyohakuzaiHtml() {
  const trs = HYOHAKU_TARGETS.map(
    (t) => `<tr><td class="pct"><span class="num">${t.pct}％</span><small>${t.ppm}</small></td><td class="use">${t.use}</td>${HYOHAKU_PRINT_WATERS.map((w) => `<td class="ml num sans r">${volumeText(hyohakuAmount(t.pct, w))}</td>`).join('')}</tr>`,
  ).join('');
  const css = `table{margin-top:2mm}
th{height:9mm;font-size:3.4mm;vertical-align:bottom;padding-bottom:1.6mm}
th.r{padding-right:3mm}
td{height:28mm;font-size:4.4mm;vertical-align:middle}
td.pct .num{font-size:7mm;font-weight:600}
td.pct small{display:block;font-size:3mm;color:#555;margin-top:1.4mm}
td.use{white-space:normal;line-height:1.5;padding-right:4mm}
td.ml{font-size:7.4mm;font-weight:700;padding-right:3mm}
.cap{font-size:3.6mm;margin:4mm 0 0;line-height:1.7}
h2{font-size:5.4mm;font-weight:600;margin:16mm 0 3mm;padding-bottom:1.6mm;border-bottom:.2mm solid #222}
ul{margin:0;padding:0;list-style:none;font-size:5mm;line-height:2.2}
li::before{content:"・"}
.src{margin-top:12mm}`;
  const names = [...new Set([...HYOHAKU_AMOUNT_SOURCES, ...HYOHAKU_CAUTION_SOURCES].map(([n]) => n))].join('・');
  const body = `<header><h1>消毒液の作り方</h1><div class="ed">塩素系漂白剤（<b>${HYOHAKU_SRC}％</b>）を水で薄める</div></header><div class="rule2"></div>
<table><colgroup><col style="width:18%"><col style="width:34%"><col style="width:16%"><col style="width:16%"><col style="width:16%"></colgroup>
<thead><tr><th>作る濃度</th><th>使いみちの例</th>${HYOHAKU_PRINT_WATERS.map((w) => `<th class="r">水${volumeText(w)}に</th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="cap">表の量は、水に入れる漂白剤の量です。ハイターのキャップ1杯は約${HYOHAKU_CAP}mlです。<br>古い漂白剤は濃度が下がっています。</p>
<h2>使うときの注意</h2>
<ul>${HYOHAKU_CAUTIONS.map((c) => `<li>${c}</li>`).join('')}</ul>
<p class="note src">出典：${names}</p>`;
  return doc('消毒液の作り方（塩素系漂白剤）', css, body, PRINTS.hyohakuzai.path);
}

// 割引：割引計算のページの早見表と同じ（よくある値段 × 1割引〜半額。割引後の値段、1円未満は切り捨て）
function waribikiHtml() {
  const trs = QUICK_PRICES.map(
    (p) => `<tr><td class="price num sans r">${fmt(p)}円</td>${QUICK_RATES.map((r) => `<td class="num sans r">${fmt(calcDiscount({ price: p, rate: r }).final)}</td>`).join('')}</tr>`,
  ).join('');
  const label = (r) => (r === 50 ? '半額' : wariLabel(r));
  const css = `table{margin-top:2mm}
th{height:9mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.6mm;padding-right:4mm}
th small{display:block;font-size:2.6mm;color:#666;margin-top:.8mm}
td{height:13.6mm;font-size:6mm;padding-right:4mm}
td.price{font-weight:700}
.note{margin-top:4mm}`;
  const body = `<header><h1>割引の早見表</h1><div class="ed">割引後の値段（円）</div></header><div class="rule2"></div>
<table><colgroup><col style="width:24%">${'<col style="width:19%">'.repeat(QUICK_RATES.length)}</colgroup>
<thead><tr><th class="r">元の値段</th>${QUICK_RATES.map((r) => `<th class="r">${label(r)}<small>${r}％オフ</small></th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="note">1円未満は切り捨てです。</p>`;
  return doc('割引の早見表', css, body, PRINTS.waribiki.path);
}

// 希釈：希釈率の計算のページの早見表と同じ（倍率 × できあがり500ml・1L・2L の原液の量）
function kishakuHtml() {
  const trs = QUICK_RATIOS.map(
    (r) => `<tr><td class="ratio num sans">${r.toLocaleString('ja-JP')}倍</td>${QUICK_TOTALS.map((t) => `<td class="num sans r">${volumeText(dilute({ ratio: r, amount: t }).concentrate)}</td>`).join('')}</tr>`,
  ).join('');
  const ex = dilute({ ratio: 100, amount: 1000 });
  const css = `table{margin-top:2mm}
th{height:9mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.6mm;padding-right:5mm}
td{height:20.5mm;font-size:7mm;padding-right:5mm}
td.ratio{font-weight:700}
.note{margin-top:4mm;line-height:1.7}`;
  const body = `<header><h1>薄め方の早見表</h1><div class="ed">できあがりの量ごとの<b>原液</b>の量</div></header><div class="rule2"></div>
<table><colgroup><col style="width:25%">${'<col style="width:25%">'.repeat(QUICK_TOTALS.length)}</colgroup>
<thead><tr><th>倍率</th>${QUICK_TOTALS.map((t) => `<th class="r">できあがり${volumeText(t)}</th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="note">水は、できあがりの量から原液を引いた量です。<br>1Lを100倍なら、原液${volumeText(ex.concentrate)}に水${volumeText(ex.water)}です。</p>`;
  return doc('薄め方の早見表', css, body, PRINTS.kishaku.path);
}

// 塩の量：塩分濃度の計算のページの2つの表と同じ（水や食材の重さ × 1〜3％の塩の重さ、塩の重さとスプーンの目安）
function enbunHtml() {
  const salt = (base, pct) => enbun({ base, pct, salt: null, out: 'salt' }).salt;
  const { tsp, tbsp } = ENBUN_SPOON;
  const trs = ENBUN_QUICK_BASE.map(
    (b) => `<tr><td class="base">${b >= 1000 ? `${b / 1000}L・${b / 1000}kg` : `${b}g`}</td>${ENBUN_QUICK_PCT.map((p) => `<td class="num sans r">${fmt(salt(b, p))}g</td>`).join('')}</tr>`,
  ).join('');
  const spoons = ENBUN_SPOON_GRAMS.map((g) => `<tr><td class="g num sans r">${g}g</td><td class="sp">${spoonText(g, tsp, tbsp)}</td></tr>`).join('');
  const css = `table{margin-top:2mm}
th{height:8mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.4mm;padding-right:5mm}
td{height:14mm;font-size:6.4mm;padding-right:5mm}
td.base{font-weight:700;font-size:5.6mm}
h2{font-size:5.4mm;font-weight:600;margin:11mm 0 0;padding-bottom:1.6mm;border-bottom:.2mm solid #222}
table.spoon td{height:9mm;font-size:4.8mm}
td.g{font-weight:700;padding-right:10mm}
.note{margin-top:3mm;line-height:1.7}`;
  const body = `<header><h1>塩の量の早見表</h1><div class="ed">水や食材の重さに対する<b>塩</b>の重さ</div></header><div class="rule2"></div>
<table><colgroup><col style="width:28%">${'<col style="width:24%">'.repeat(ENBUN_QUICK_PCT.length)}</colgroup>
<thead><tr><th>水や食材</th>${ENBUN_QUICK_PCT.map((p) => `<th class="r">${p}％</th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="note">水は1ml＝1gとしています。</p>
<h2>塩の重さとスプーンの目安</h2>
<table class="spoon"><colgroup><col style="width:28%"><col style="width:72%"></colgroup>
<thead><tr><th class="r">塩</th><th>スプーン</th></tr></thead><tbody>${spoons}</tbody></table>
<p class="note">食塩（小さじ1＝${tsp}g・大さじ1＝${tbsp}g）で、1/4さじ単位の目安です。出典：${ENBUN_SPOON.src}</p>`;
  return doc('塩の量の早見表', css, body, PRINTS.enbun.path);
}

// 掛け率：掛け率の計算のページの早見表と同じ（上代 × 5〜8掛けの下代）
function kakeritsuHtml() {
  const trs = KAKE_QUICK.map(
    (j) => `<tr><td class="jodai num sans r">${fmt(j)}円</td>${KAKE_TILES.map((p) => `<td class="num sans r">${fmt(kakeritsu({ jodai: j, rate: p, gedai: null, out: 'gedai' }).gedai)}</td>`).join('')}</tr>`,
  ).join('');
  const lo = KAKE_TILES[0];
  const hi = KAKE_TILES[KAKE_TILES.length - 1];
  const css = `table{margin-top:2mm}
th{height:9mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.6mm;padding-right:4mm}
th small{display:block;font-size:2.6mm;color:#666;margin-top:.8mm}
td{height:20mm;font-size:7mm;padding-right:4mm}
td.jodai{font-weight:700}
.note{margin-top:4mm}`;
  const body = `<header><h1>掛け率の早見表</h1><div class="ed">上代ごとの<b>下代</b>（円）</div></header><div class="rule2"></div>
<table><colgroup><col style="width:24%">${'<col style="width:19%">'.repeat(KAKE_TILES.length)}</colgroup>
<thead><tr><th class="r">上代</th>${KAKE_TILES.map((p) => `<th class="r">${kakeText(p)}掛け<small>${p}％</small></th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="note">上代で売ったときの粗利率は、${kakeText(lo)}掛けで${100 - lo}％、${kakeText(hi)}掛けで${100 - hi}％です。</p>`;
  return doc('掛け率の早見表', css, body, PRINTS.kakeritsu.path);
}

// 洗剤の量：洗濯洗剤の量の計算のページの早見表と同じ（洗剤 × 水の量ごとの1回の量 mL）。出典はメーカーのページと確認日
function senzaiHtml() {
  const trs = SENZAI.map(
    (s) => `<tr><td class="name">${s.name}</td>${SENZAI_QUICK_WATER.map((w) => `<td class="num sans r">${fmt(senzaiOf(s, w).amount, 1)}</td>`).join('')}</tr>`,
  ).join('');
  const [y, m, d] = SENZAI_CHECKED.split('-').map(Number);
  const srcs = SENZAI.map((s) => `${s.maker} ${s.url.replace(/^https:\/\//, '')}`).join('<br>');
  const css = `table{margin-top:2mm}
th{height:9mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.6mm;padding-right:4mm}
td{height:24mm;font-size:7mm;padding-right:4mm}
td.name{white-space:normal;font-size:5mm;font-weight:600;line-height:1.4}
.note{margin-top:4mm;line-height:1.7}
.src{margin-top:8mm;font-size:2.8mm;line-height:1.7;color:#555}`;
  const body = `<header><h1>洗剤の量の早見表</h1><div class="ed">水の量ごとの<b>洗剤</b>の量（mL）</div></header><div class="rule2"></div>
<table><colgroup><col style="width:36%">${'<col style="width:16%">'.repeat(SENZAI_QUICK_WATER.length)}</colgroup>
<thead><tr><th>洗剤</th>${SENZAI_QUICK_WATER.map((w) => `<th class="r">水${w}L</th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="note">単位は mL です。<br>アタックZEROは花王の水量ごとの表の量、ほかはボトルの表示の割合で出した量です。<br>ドラム式や、すすぎ1回にするときは、ボトルの表示を優先してください。</p>
<p class="note src">出典：${srcs}<br>${y}年${m}月${d}日に確かめた量です。</p>`;
  return doc('洗剤の量の早見表', css, body, PRINTS.senzai.path);
}

// 灯油：灯油代の計算のページの2つの表と同じ（1時間の灯油 × 1日の時間で18Lがもつ日数、ファンヒーターの大きさごとの1時間の灯油）
// 日数は値段で変わらないので、値段は入れない（毎週変わるので紙に残さない。計算に渡すだけ）
function touyuHtml() {
  const days = (lph, hours) => fmt(touyu({ lph, hours, price: TOUYU_PRICE.can }).canDays, 1);
  const trs = TOUYU_QUICK_LPH.map((l) => `<tr><td class="lph num sans">${l}L</td>${TOUYU_QUICK_HOURS.map((h) => `<td class="num sans r">${days(l, h)}日</td>`).join('')}</tr>`).join('');
  const heaters = TOUYU_HEATERS.map(
    (h) => `<tr><td class="name">${h.cond}<small>ダイニチ ${h.model}</small></td><td class="num sans r">${h.max}L</td><td class="num sans r">${h.min}L</td></tr>`,
  ).join('');
  const [y, m, d] = TOUYU_HEATERS_CHECKED.split('-').map(Number);
  const urls = [...new Set(TOUYU_HEATERS.map((h) => h.url.replace(/^https:\/\//, '')))].join('<br>');
  const css = `table{margin-top:2mm}
th{height:8mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.4mm;padding-right:5mm}
td{height:17mm;font-size:7mm;padding-right:5mm}
td.lph{font-weight:700}
h2{font-size:5.4mm;font-weight:600;margin:10mm 0 0;padding-bottom:1.6mm;border-bottom:.2mm solid #222}
table.heater td{height:14mm;font-size:5.6mm}
td.name{white-space:normal;font-size:4.4mm;font-weight:600;line-height:1.4}
td.name small{display:block;font-size:3.2mm;font-weight:400;color:#555}
.note{margin-top:3mm;line-height:1.7}
.src{margin-top:5mm;font-size:3mm;line-height:1.7;color:#555}`;
  const body = `<header><h1>18Lが何日もつかの早見表</h1><div class="ed">1日に使う時間ごとの<b>18L</b>の日数</div></header><div class="rule2"></div>
<table><colgroup><col style="width:28%">${'<col style="width:24%">'.repeat(TOUYU_QUICK_HOURS.length)}</colgroup>
<thead><tr><th>1時間の灯油</th>${TOUYU_QUICK_HOURS.map((h) => `<th class="r">1日${h}時間</th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>
<p class="note">1時間の灯油は、説明書の燃料消費量です。</p>
<h2>ファンヒーターの1時間の灯油</h2>
<table class="heater"><colgroup><col style="width:52%"><col style="width:24%"><col style="width:24%"></colgroup>
<thead><tr><th>大きさ</th><th class="r">強</th><th class="r">弱</th></tr></thead><tbody>${heaters}</tbody></table>
<p class="note src">出典：ダイニチ ${urls}<br>${y}年${m}月${d}日に確かめた燃料消費量です。</p>`;
  return doc('18Lが何日もつかの早見表', css, body, PRINTS.touyu.path);
}

// めんつゆ：めんつゆの薄め方のページの2つの表と同じ（濃縮ごとの割合、つけつゆの量 × 2〜4倍濃縮のつゆと水）
function mentsuyuHtml() {
  const parts = TSUYU_QUICK_RATIOS.map((r) => `<tr><td class="amt">${r}倍</td><td class="num sans r">1：${r - 1}</td><td class="r">${r === 2 ? '1：3' : '製品の表示'}</td></tr>`).join('');
  const trs = TSUYU_QUICK_AMOUNTS.map((a) => {
    const cells = TSUYU_QUICK_RATIOS.map((r) => {
      const d = dilute({ ratio: r, amount: a });
      return `<td class="num sans r">つゆ${volumeText(d.concentrate)}<br>水${volumeText(d.water)}</td>`;
    }).join('');
    return `<tr><td class="amt num sans">${volumeText(a)}</td>${cells}</tr>`;
  }).join('');
  const css = `table{margin-top:2mm}
th{height:8mm;font-size:3.6mm;vertical-align:bottom;padding-bottom:1.4mm;padding-right:5mm}
td{height:13mm;font-size:5.8mm;padding-right:5mm}
td.amt{font-weight:700}
h2{font-size:5.4mm;font-weight:600;margin:10mm 0 0;padding-bottom:1.6mm;border-bottom:.2mm solid #222}
table.quick td{height:28mm;font-size:6mm;line-height:1.5}
.note{margin-top:3mm;line-height:1.7}`;
  const body = `<header><h1>めんつゆの早見表</h1><div class="ed">濃縮ごとの<b>つゆ：水</b></div></header><div class="rule2"></div>
<table><colgroup><col style="width:28%"><col style="width:36%"><col style="width:36%"></colgroup>
<thead><tr><th>濃縮</th><th class="r">つけつゆ</th><th class="r">かけつゆ</th></tr></thead><tbody>${parts}</tbody></table>
<p class="note">割合は「つゆ：水」です。かけつゆや煮物の割合は製品で違うので、ボトルの表示を見てください。</p>
<h2>つけつゆの量ごとの、つゆと水</h2>
<table class="quick"><colgroup><col style="width:28%">${'<col style="width:24%">'.repeat(TSUYU_QUICK_RATIOS.length)}</colgroup>
<thead><tr><th>つけつゆ</th>${TSUYU_QUICK_RATIOS.map((r) => `<th class="r">${r}倍濃縮</th>`).join('')}</tr></thead><tbody>${trs}</tbody></table>`;
  return doc('めんつゆの早見表', css, body, PRINTS.mentsuyu.path);
}

/** 印刷用のHTML（scripts/make-prints.py がPDFにする。tests/prints.test.mjs が作り直し忘れを見張る） */
export function printHtml(kind, year) {
  if (kind === 'nenrei') return nenreiHtml(year);
  if (kind === 'gakureki') return gakurekiHtml(year);
  if (kind === 'hyohakuzai') return hyohakuzaiHtml();
  if (kind === 'waribiki') return waribikiHtml();
  if (kind === 'kishaku') return kishakuHtml();
  if (kind === 'enbun') return enbunHtml();
  if (kind === 'kakeritsu') return kakeritsuHtml();
  if (kind === 'senzai') return senzaiHtml();
  if (kind === 'touyu') return touyuHtml();
  if (kind === 'mentsuyu') return mentsuyuHtml();
  throw new Error(`知らない早見表：${kind}`);
}
