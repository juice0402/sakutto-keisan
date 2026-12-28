// 灯油代の計算：ファンヒーターの大きさのマス（メーカーの燃料消費量）・1時間に使う灯油・1日に使う時間・灯油の値段から、1か月の灯油代と18Lが何日もつか
// 結果は青いポリタンクの絵：ラベルに「18Lで何日」、横にいちばん大きな1か月の灯油代と、1か月に使うポリタンクの数
// マスの数字は src/data/touyu.mjs（出典つき）。値段のはじめの値は src/touyu-now.mjs（毎週取った最新の週か、src/data/touyu.mjs の値）。ページに載せる計算例は tests/touyu.test.mjs で確かめる
import { toolBySlug } from '../tools.mjs';
import { page, section, faqHtml, faqLd } from '../layout.mjs';
import { relatedHtml, toolLd, themeOf, memoHtml } from '../parts.mjs';
import { boxField } from '../fields.mjs';
import { TOUYU_HEATERS } from '../data/touyu.mjs';
import { touyuNow, touyuHistory, winterDay } from '../touyu-now.mjs';
import { touyu, literPrice, TOUYU_QUICK_LPH, TOUYU_QUICK_HOURS } from '../lib/touyu.mjs';
import { printLink } from '../prints.mjs';
import { fmt, yenBand } from '../lib/number.mjs';
import { stair, band, zBox, zReceipt, lineChart } from '../zukai.mjs';

const tool = toolBySlug('touyu-dai');
const path = '/touyu-dai/';
const esc = (s) => s.replace(/&/g, '&amp;');
export const TOUYU_NOW = touyuNow();
const TOUYU_PRICE = TOUYU_NOW;
const P18 = TOUYU_PRICE.can; // 18Lの値段（はじめの値）
const P1 = literPrice(P18);
const yen = (x) => fmt(x, x < 100 ? 1 : 0);

// 青いポリタンク（ラベルの白い所に「18Lで何日」を重ねる。.tk-label の位置とそろえる）
const TANK = `<svg viewBox="0 0 120 140" aria-hidden="true"><rect x="16" y="2" width="50" height="32" rx="9" fill="#2e6fb7"/><rect x="25" y="10" width="32" height="13" rx="5" fill="#fff"/><rect x="80" y="10" width="20" height="20" fill="#2e6fb7"/><rect x="76" y="2" width="28" height="11" rx="3" fill="#1c2f4a"/><rect x="4" y="26" width="112" height="112" rx="11" fill="#2e6fb7"/><path d="M10 44h100M10 128h100" stroke="#1d4f8c" stroke-width="2.5" opacity=".55"/><rect x="18" y="53" width="84" height="60" rx="4" fill="#fff"/></svg>`;

const TILES = TOUYU_HEATERS.map((h) => `<button type="button" class="tile tile-word" data-lph="${h.max}" aria-pressed="false"><b>${h.short}</b><small>${h.max}L</small></button>`).join('');

// ファンヒーターの大きさごとの1時間の灯油（強〜弱）と灯油代。リンク先は出典のメーカーの仕様のページ
const cell = (l) => `<td class="num">${l}L<br><small>${yen(touyu({ lph: l, hours: 1, price: P18 }).hour)}円</small></td>`;
const HEATER_ROWS = TOUYU_HEATERS.map(
  (h) => `<tr><td class="wrap">${h.cond}<br><small><a href="${esc(h.url)}">ダイニチ ${h.model}</a></small></td>${cell(h.max)}${cell(h.min)}</tr>`,
).join('\n');

// 18Lが何日もつかの早見表（tests/touyu.test.mjs と同じ。印刷用のPDFも同じ数字）
const QUICK_ROWS = TOUYU_QUICK_LPH.map(
  (l) => `<tr><td>${l}L</td>${TOUYU_QUICK_HOURS.map((h) => `<td class="num">${fmt(touyu({ lph: l, hours: h, price: P18 }).canDays, 1)}</td>`).join('')}</tr>`,
).join('\n');

const EX = touyu({ lph: 0.3, hours: 8, price: P18 });

// 図解（#82）：1日の灯油 → 1か月の灯油代の絵の式と、18Lを1日の灯油ずつに分けた帯。数字は tests/zukai-kurashi.test.mjs
export const Z_TOUYU = { litersDay: EX.litersDay, canDays: EX.canDays, month: Math.round(EX.month) };
const ZUKAI = stair(zBox('1時間0.3L・1日8時間', `${fmt(EX.litersDay, 1)}L`), { b: `×30日×${fmt(P1, 1)}円`, small: `18L ${fmt(P18)}円の1L` }, zReceipt('1か月', `約${fmt(EX.month, 0)}円`, true), ['1日の灯油 ＝ 1時間の灯油 × 1日の時間', '1か月 ＝ 1日の灯油 × 30日 × 1Lの値段', '18Lで何日 ＝ 18 ÷ 1日の灯油', `例：1時間0.3Lを1日8時間、18L ${fmt(P18)}円（1L ${fmt(P1, 1)}円）なら、1か月は72Lで約${fmt(EX.month, 0)}円です。18Lは${fmt(EX.canDays, 1)}日でなくなります。`], `18Lのポリタンクは <b class="fz-red">${fmt(EX.canDays, 1)}日</b> でなくなる`);
const dayW = Number(((EX.litersDay / 18) * 100).toFixed(2));
const fullDays = Math.floor(EX.canDays);
const BAND = band({ head: '18L（1缶）', parts: [...Array.from({ length: fullDays }, (_, i) => ({ w: dayW, kind: i % 2 ? 'alt' : 'pay', text: '' })), { w: Number((100 - dayW * fullDays).toFixed(2)), kind: 'off', text: '' }], ruler: [[0, '0'], [dayW, `1日 ${fmt(EX.litersDay, 1)}L`], [100, '18L']], ans: `18 ÷ ${fmt(EX.litersDay, 1)} → <b>${fmt(EX.canDays, 1)}日</b>`, label: `18Lの帯を、1日に使う${fmt(EX.litersDay, 1)}Lずつに分けた図。${fmt(EX.canDays, 1)}日分` });

// 灯油の値段の記録（#180）：この冬と前の冬の週ごとの値段の折れ線と、直近12週の表。取れなかったときは節を出さない
const md = (date) => `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日`;
const diffText = (d) => (d === null ? '—' : d > 0 ? `+${fmt(d)}円` : d < 0 ? `−${fmt(-d)}円` : '0円');
const WINTER_DAYS = 182; // 10月1日から3月31日まで
const MONTHS = [[0, '10月'], [31, '11月'], [61, '12月'], [92, '1月'], [123, '2月'], [151, '3月']];
export function kirokuHtml(rec) {
  if (!rec) return '';
  const ws = [rec.cur, rec.prev].filter(Boolean);
  const cans = ws.flatMap((w) => w.weeks.map((x) => x.can));
  const lo = Math.floor((Math.min(...cans) - 30) / 100) * 100;
  const hi = Math.ceil((Math.max(...cans) + 30) / 100) * 100;
  const step = hi - lo > 600 ? 200 : 100;
  const y = (v) => (v - lo) / (hi - lo);
  const pts = (w) => w.weeks.map((x) => [winterDay(x.date, w.year) / WINTER_DAYS, y(x.can)]);
  const ticks = [];
  for (let v = lo + step; v <= hi; v += step) ticks.push([y(v), `${fmt(v)}円`]);
  const span = (w) => `${md(w.weeks[0].date)}の${fmt(w.weeks[0].can)}円から${md(w.weeks[w.weeks.length - 1].date)}の${fmt(w.weeks[w.weeks.length - 1].can)}円`;
  const last = rec.cur.weeks[rec.cur.weeks.length - 1];
  const chart = lineChart({
    lines: [...(rec.prev ? [{ cls: 'lc-b', pts: pts(rec.prev) }] : []), { cls: 'lc-a', pts: pts(rec.cur), end: `${fmt(last.can)}円` }],
    keys: [['lc-a', `この冬（${rec.cur.year}年10月から）`], ...(rec.prev ? [['lc-b', `前の冬（${rec.prev.year}年10月から）`]] : [])],
    yTicks: ticks,
    xTicks: MONTHS.map(([d, t]) => [d / WINTER_DAYS, t]),
    label: `灯油18Lの全国の店頭の値段の週ごとの折れ線。この冬は${span(rec.cur)}。${rec.prev ? `前の冬は${span(rec.prev)}。` : ''}`,
  });
  const rows = rec.rows.map((r) => `<tr><td>${md(r.date)}</td><td class="num">${fmt(r.can)}円</td><td class="num">${diffText(r.diff)}</td></tr>`).join('\n');
  return `${chart}<div class="tbl-wrap"><table>
<thead><tr><th>調査日</th><th class="num">18L</th><th class="num">前の週から</th></tr></thead>
<tbody>
${rows}
</tbody>
</table></div>
<p>資源エネルギー庁が毎週月曜に調べている、全国の給油所の店頭の灯油の値段です。${rec.prev ? '赤い線がこの冬、青い点線が前の冬で、横の目もりは10月1日からの月です。同じ時期の値段を前の冬とくらべられます。' : '赤い線がこの冬で、横の目もりは10月1日からの月です。前の冬の記録は取れなかったので、この冬だけをのせています。'}</p>
<p>表は新しい週から${rec.rows.length}週分で、前の週からの差は円の増減です。店ごとの値段や配達の値段は、この数字とちがいます。上の計算の灯油の値段の欄には、いちばん新しい週の値段が入っています。</p>
<p>出典：<a href="${esc(TOUYU_PRICE.url)}">資源エネルギー庁「石油製品価格調査」</a>をもとに作成${rec.unit === '1L' ? '（1Lの値段の18倍）' : ''}</p>`;
}
const KIROKU = kirokuHtml(touyuHistory());

const FAQS = [
  {
    q: '1時間に使う灯油はどこに書いてありますか？',
    a: '<p>説明書やカタログの「燃料消費量」に、1時間あたりのLで書いてあります。「0.311～0.072」のように2つあるときは、大きいほうが強、小さいほうが弱のときです。</p>',
  },
  {
    q: 'ずっと強のままで計算していますか？',
    a: '<p>大きさのマスは、強のときの量です。部屋が暖まると火が弱くなるので、実際の灯油代はこれより安くなることがあります。弱のときの量は下の表にあります。</p>',
  },
  {
    q: '石油ストーブはどう入れますか？',
    a: '<p>ストーブの説明書の「燃料消費量」を、1時間の灯油の欄に入れてください。マスの数字は石油ファンヒーターのものです。</p>',
  },
  {
    q: '灯油の値段は1Lと18L、どちらで入れますか？',
    a: `<p>どちらでも計算できます。500円より高い値段は18Lの値段として、18で割って1Lの値段にします。はじめの${fmt(P18)}円は、${TOUYU_PRICE.date}の全国平均の店頭価格（18L）です。</p>`,
  },
  {
    q: '18Lで何日もちますか？',
    a: `<p>18Lを、1日に使う灯油で割った日数です。1時間0.3Lで1日8時間なら、1日2.4Lで、18Lは${fmt(EX.canDays, 1)}日でなくなります。</p>`,
  },
  {
    q: '1か月は何日で計算していますか？',
    a: '<p>30日です。冬のあいだずっと使うときは、1か月の額に使う月の数をかけてください。</p>',
  },
  {
    q: '電気のヒーターとくらべるには？',
    a: '<p><a href="/denki-dai/">電気代の計算</a>で、同じ時間を入れてくらべられます。<a href="/oil-heater/">オイルヒーター</a>や<a href="/ceramic-heater/">セラミックヒーター</a>は、強さごとの電気代のページがあります。</p>',
  },
];

export default function render() {
  const body = `
<h1>${tool.name}</h1>
<p class="lead">灯油代と、18Lが何日もつかを計算します。</p>

<div class="calc" id="calc">
  <div class="field" id="f-tiles"><div class="tiles tiles-4" role="group" aria-label="ファンヒーターの大きさをえらぶ">${TILES}</div></div>
  <div class="box-rows">
    ${boxField('lph', '1時間の灯油', 'L', '0.3', '', '説明書の「燃料消費量」')}
    <div class="pair">${boxField('hours', '1日に使う時間', '時間', '8')}${boxField('price', '灯油の値段', '円', fmt(P18), fmt(P18), TOUYU_PRICE.line)}</div>
  </div>
  <div class="slip pic" aria-live="polite">
    <p class="slip-title"><span>灯油代<small>目安</small></span><button type="button" class="clear-btn" id="clear">クリア</button></p>
    <div class="pic-row">
      <div class="tk-tank">${TANK}<p class="tk-label"><span class="tk-k">18Lで</span><span class="tk-n"><b id="t-days">？</b><span id="t-unit">日</span></span></p></div>
      <div class="pic-side">
        <p class="slip-k" id="r-cap">1か月</p>
        <p class="slip-v"><small>約</small><b id="r-num">？</b><small>円</small></p>
        <p class="tk-cans" id="t-cans" aria-hidden="true"></p>
        <p class="tk-liters" id="t-liters"></p>
      </div>
    </div>
    <table class="slip-table"><thead><tr><th>1時間</th><th>1日</th><th>1L</th></tr></thead><tbody><tr><td id="d-hour">—</td><td id="d-day">—</td><td id="d-liter">—</td></tr></tbody></table>
    <p class="slip-foot" id="r-foot">ヒーターの大きさをえらんでください</p>
  </div>
  <p class="tag-note" id="r-note" hidden></p>
  ${memoHtml(tool)}
  <noscript><p class="tag-note is-error">このツールを使うには、JavaScriptを有効にしてください。</p></noscript>
</div>

${section('formula', '計算式', ZUKAI)}

${KIROKU ? section('kiroku', '灯油の値段の記録', KIROKU) : ''}

${section(
  'days',
  '18Lが何日もつかの早見表',
  `${printLink('touyu')}${BAND}<div class="tbl-wrap"><table>
<thead><tr><th>1時間の灯油</th>${TOUYU_QUICK_HOURS.map((h) => `<th class="num">${h}時間</th>`).join('')}</tr></thead>
<tbody>
${QUICK_ROWS}
</tbody>
</table></div>
<p class="note">1日に使う時間ごとの、18Lがもつ日数です。</p>
<p>1時間の灯油は、ファンヒーターやストーブの説明書の「燃料消費量」です。</p>`,
)}

${section(
  'heaters',
  'ファンヒーターの1時間の灯油',
  `<div class="tbl-wrap"><table>
<thead><tr><th>大きさ</th><th class="num">強</th><th class="num">弱</th></tr></thead>
<tbody>
${HEATER_ROWS}
</tbody>
</table></div>
<p>ダイニチの2025年モデルの燃料消費量（1時間）と、18L ${fmt(P18)}円のときの1時間の灯油代です。製品によって違うので、使っている暖房の説明書の数字を入れるのがいちばん正確です。型番のリンク先は、出典のメーカーの仕様のページです。</p>
<p class="note">値段の出典：<a href="${esc(TOUYU_PRICE.url)}">${TOUYU_PRICE.src}</a></p>`,
)}

${section('faq', 'よくある質問', faqHtml(FAQS))}

${relatedHtml(tool)}
`;
  const html = page({
    path,
    title: '灯油代の計算｜ファンヒーター・ストーブの1か月の灯油代と18Lで何日もつか',
    description: `灯油代を、ファンヒーターが1時間に使う灯油と使う時間から計算します。18Lが${yenBand(P18)}（資源エネルギー庁の${TOUYU_PRICE.date}）なら、1時間0.3Lを1日8時間で1か月${yenBand(EX.month)}、18Lは${fmt(EX.canDays, 1)}日でなくなります。`,
    breadcrumbs: [
      { name: 'ホーム', path: '/' },
      { name: tool.name, path },
    ],
    jsonLd: [toolLd(tool, '暖房の燃料消費量と使う時間と灯油の値段から、1時間・1日・1か月の灯油代と、18Lが何日もつかを出す計算ツール。'), faqLd(FAQS)],
    theme: themeOf(tool),
    ogImage: `/og/${tool.slug}.png`,
    scripts: ['touyu.js'],
    body,
  });
  return { path, html, sitemap: true, updated: tool.updated };
}
