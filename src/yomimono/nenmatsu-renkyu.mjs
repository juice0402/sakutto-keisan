// 読みもの：年末年始の休みは何日？有給休暇をつなげると
// 2026年から2027年の暦で、会社の休み・土日・祝日に有給休暇を足したときの連休の日数を数える
// 日数は src/lib/nissu.mjs の nissu()（初日もふくむ日数）、成人の日は src/lib/dai-nan-youbi.mjs の ybNth()。確かめは tests/yomimono-nenmatsu-renkyu.test.mjs
import { section } from '../layout.mjs';
import { nissu } from '../lib/nissu.mjs';
import { ybNth } from '../lib/dai-nan-youbi.mjs';
import { parseYmd, dayNum, dateOfDay, ymdValue, weekdayOf, WEEKDAYS } from '../lib/hizuke.mjs';

const CAO = 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html';

/** はじめの日からおわりの日まで、両はしをふくめた日数 */
export const span = (start, end) => nissu({ start, end, days: null, out: 'days' }).inclusive;

const add = (ymd, n) => ymdValue(dateOfDay(dayNum(parseYmd(ymd)) + n));
const wd = (ymd) => weekdayOf(parseYmd(ymd));
/** 「12月26日（土）」の形 */
const md = (ymd) => {
  const d = parseYmd(ymd);
  return `${d.m}月${d.d}日（${wd(ymd)}）`;
};

// 祝日（内閣府「国民の祝日について」の一覧と、成人の日は1月の第2月曜日）
const SEIJIN = `2027-01-${String(ybNth(2027, 1, 2, 1)).padStart(2, '0')}`; // 2027-01-11
const SEIJIN28 = `2028-01-${String(ybNth(2028, 1, 2, 1)).padStart(2, '0')}`; // 2028-01-10
const HOLIDAYS = new Set(['2027-01-01', SEIJIN, '2028-01-01', SEIJIN28]);

/** 会社の休み（start〜end）に、有給休暇の日（yukyu）を足したときの、ひとつながりの休み */
export function renkyu(start, end, yukyu = []) {
  const off = new Set(yukyu);
  for (let d = start; d <= end; d = add(d, 1)) off.add(d);
  const isOff = (d) => off.has(d) || HOLIDAYS.has(d) || ['土', '日'].includes(wd(d));
  let a = start;
  while (isOff(add(a, -1))) a = add(a, -1);
  let b = end;
  while (isOff(add(b, 1))) b = add(b, 1);
  const days = span(a, b);
  return { from: a, to: b, days, yukyu: yukyu.length };
}

const BASE = ['2026-12-29', '2027-01-03']; // 会社の休みの例
const Y28 = '2026-12-28';
const JAN = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'];

const r0 = renkyu(...BASE);
const r1 = renkyu(...BASE, [Y28]);
const r5 = renkyu(...BASE, JAN);
const r6 = renkyu(...BASE, [Y28, ...JAN]);

// 休みの形がちがう会社
const s30 = renkyu('2026-12-30', '2027-01-03');
const s30y = renkyu('2026-12-30', '2027-01-03', ['2026-12-28', '2026-12-29']);
const s4 = renkyu('2026-12-29', '2027-01-04');
const s4y = renkyu('2026-12-29', '2027-01-04', ['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08']);

// 次の年の暮れ（2027年から2028年）
const n0 = renkyu('2027-12-29', '2028-01-03');
const n2 = renkyu('2027-12-29', '2028-01-03', ['2027-12-27', '2027-12-28']);
const n4 = renkyu('2027-12-29', '2028-01-03', ['2028-01-04', '2028-01-05', '2028-01-06', '2028-01-07']);

export const ROWS = [
  { add: '足さない', r: r0 },
  { add: '12月28日', r: r1 },
  { add: '1月4日〜8日', r: r5 },
  { add: '両方', r: r6 },
];

export const NUMS = {
  base: r0.days, // 6
  r1: r1.days, // 9
  r1from: r1.from,
  r5: r5.days, // 14
  r5to: r5.to,
  r6: r6.days, // 17
  r6to: r6.to,
  seijin: SEIJIN,
  gain1: r1.days - r0.days, // 3
  gain5: r5.days - r0.days, // 8
  s30: s30.days, // 5
  s30y: s30y.days, // 9
  s4: s4.days, // 7
  s4y: s4y.days, // 14
  n0: n0.days, // 6
  n2: n2.days, // 10
  n2from: n2.from,
  n4: n4.days, // 13
  n4to: n4.to,
  seijin28: SEIJIN28,
  diffDays: nissu({ start: r6.from, end: r6.to, days: null, out: 'days' }).days, // 16
  workdays: r6.yukyu, // 6
  span12: span(Y28, JAN[4]), // 12
};
const N = NUMS;

// カレンダーの図：2026年12月20日（日）から2027年1月16日（土）まで。17連休の例に、休みは黄色のマーカー、有給休暇は赤ペンの丸
const YK = new Set([Y28, ...JAN]);
const CELLS = Array.from({ length: 28 }, (_, i) => {
  const d = add('2026-12-20', i);
  const p = parseYmd(d);
  const cls = ['yb-d'];
  if (HOLIDAYS.has(d) || wd(d) === '日') cls.push('is-sun');
  else if (wd(d) === '土') cls.push('is-sat');
  if (YK.has(d)) cls.push('is-on');
  else if (d >= r6.from && d <= r6.to) cls.push('is-col');
  return `<span class="${cls.join(' ')}">${p.d === 1 ? `${p.m}/1` : p.d}</span>`;
}).join('');
const CAL = `<figure class="fzf" role="img" aria-label="2026年12月20日から2027年1月16日までのカレンダー。12月26日から1月11日までの17日がつながった休みで、そのうち12月28日と1月4日から8日の6日が有給休暇">
<div class="yb-cal"><div class="yb-head">${WEEKDAYS.map((w) => `<span>${w}</span>`).join('')}</div><div class="yb-grid">${CELLS}</div></div>
<figcaption class="fz-cap"><span>2026年12月20日〜2027年1月16日。色の日が休み、丸の日が有給休暇です。</span></figcaption>
</figure>`;

const sh = (ymd) => {
  const d = parseYmd(ymd);
  return `${d.m}/${d.d}`;
};
const row = (x) => `<tr><td>${x.add}</td><td class="num">${x.r.yukyu}日</td><td class="num">${x.r.days}日</td><td>${sh(x.r.from)}〜${sh(x.r.to)}</td></tr>`;

export default {
  slug: 'nenmatsu-renkyu',
  title: '年末年始の休みは何日？有給休暇をつなげると',
  lead: '有給を足した連休を暦で数えます。',
  category: 'shigoto',
  tools: ['nissu', 'yukyu-fuyo'],
  published: '2026-11-29',
  updated: '2026-11-29',
  description: `2026年の暮れ、12月29日から1月3日が休みの会社なら6連休です。12月28日に有給休暇を1日足すと9連休、1月4日から8日も足すと成人の日まで17連休。足し方ごとの日数をカレンダーと表で数えました。`,
  body: `
${section(
  'kotae',
  '2026年の暮れは6連休、有給1日で9連休',
  `<p>会社の休みが12月29日から1月3日までなら、2026年の暮れは${md(BASE[0])}から${md(BASE[1])}までの${N.base}連休です。${md(Y28)}に有給休暇を1日足すと、前の土日とつながって${md(N.r1from)}から${N.r1}連休になります。さらに1月4日から8日の5日も足すと、${md(N.r6to)}の成人の日まで休みが続き、${N.r6}連休です。</p>
${CAL}
<p>12月29日から1月3日を休みにするかどうかは、会社やお店ごとに決まっています。ここでの日数は、その6日が休みの会社を例にした数です。自分の勤め先の休みの日に置きかえて数えてください。</p>`,
)}
${section(
  'koyomi',
  'この冬の暦の並び',
  `<p>内閣府の祝日の一覧では、2026年の祝日は11月23日の勤労感謝の日が最後で、12月には祝日がありません。年が明けると1月1日の元日が金曜日で、1月2日と3日は土曜日と日曜日です。</p>
<p>1月3日は日曜日ですが、祝日ではないので、次の月曜日が振替休日になることはありません。振替休日になるのは、祝日が日曜日に重なったときだけです。そのため、12月29日から1月3日が休みの会社では、${md(JAN[0])}が仕事始めです。</p>
<p>次の祝日は、1月の第2月曜日の成人の日で、2027年は${md(N.seijin)}です。1月4日から8日までの5日を休むと、その後ろの土日と成人の日がつながります。12月29日から31日、1月2日と3日は祝日ではなく、会社が決めた休みか土日です。</p>`,
)}
${section(
  'hayami',
  '有給休暇の足し方ごとの日数',
  `<p>会社の休みが12月29日から1月3日の場合です。どの日に有給休暇を足すと、何連休になるかを並べました。</p>
<div class="tbl-wrap"><table>
<thead><tr><th>足す日</th><th class="num">有給</th><th class="num">連休</th><th>休み</th></tr></thead>
<tbody>
${ROWS.map(row).join('\n')}
</tbody>
</table></div>
<p class="note">連休は、はじめとおわりの日もふくむ日数。</p>
<p>12月28日の1日だけで、休みは${N.gain1}日ふえます。月曜日を1日休むと、その前の土日の2日もつながるからです。1月4日から8日の5日を足すと、うしろの土日と成人の日がついて${N.gain5}日ふえます。両方を足すと、有給休暇の6日で${N.r6}日の休みになります。</p>`,
)}
${section(
  'rei',
  '休みの形がちがう会社と、次の年の暮れ',
  `<p>休みが12月30日から1月3日の会社は、何も足さないと${N.s30}連休です。12月28日だけを休んでも、29日の出勤ではさまれてつながりません。28日と29日の2日を足すと、12月26日から${N.s30y}連休になります。</p>
<p>休みが12月29日から1月4日の会社は、それだけで${N.s4}連休です。1月5日から8日の4日を足すと、成人の日まで${N.s4y}連休です。上の表の会社が5日の有給休暇で作る${N.r5}連休と同じ長さを、4日で作れます。</p>
<p>次の年の暮れは並びが変わります。2027年の12月29日は水曜日なので、前の土日につなげるには12月27日と28日の2日が要り、${md(N.n2from)}から${N.n2}連休です。年明けは2028年1月3日が月曜日で、1月4日から7日の4日を足すと、${md(N.n4to)}の成人の日まで${N.n4}連休になります。同じ12月29日から1月3日の休みでも、曜日の並びで足す日数が変わるので、毎年カレンダーで数え直します。</p>`,
)}
${section(
  'mistakes',
  'まちがえやすいところ',
  `<p>連休の日数は、はじめの日も数えます。12月26日から1月11日までを、おわりの日からはじめの日を引いて数えると${N.diffDays}日で、1日足りません。<a href="/nissu/">日数の計算</a>では、おわりの日を入れると、初日もふくむ日数として${N.r6}日が出ます。</p>
<p>有給休暇の日数は、暦の日数ではなく、休んだ働く日の数です。12月28日から1月8日までの${N.span12}日のうち、有給休暇を使うのは土日と会社の休みをのぞいた${N.workdays}日です。シフトで働く人は、自分の出勤の日だけを数えます。</p>
<p>有給休暇が何日残っているか、いつ新しく付くかは、勤めはじめた日で変わります。<a href="/yukyu-fuyo/">有給休暇の付与日数の計算</a>で、今もらえる日数と次に付く日を確かめられます。休む日をいつ申し出るか、会社の休みに有給休暇をあてる決まりがあるかは、勤め先の就業規則で確かめてください。</p>`,
)}
`,
  faqs: [
    { q: '2026年から2027年の年末年始は何連休ですか？', a: `<p>12月29日から1月3日が休みの会社なら${N.base}連休です。12月28日に有給休暇を1日足すと、12月26日から${N.r1}連休になります。</p>` },
    { q: '2027年の成人の日はいつですか？', a: `<p>1月の第2月曜日で、${md(N.seijin)}です。1月4日から8日を休むと、年末からの休みとつながります。</p>` },
  ],
  sources: [
    { name: '内閣府「国民の祝日」について', url: CAO, checked: '2026-11-29', what: '2026年と2027年の祝日の日付と、振替休日の決まり' },
  ],
};
