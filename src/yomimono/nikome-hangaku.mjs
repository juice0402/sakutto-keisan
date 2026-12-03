// 読みもの：2個目半額は何％オフ？まとめ売りを1個あたりに直す
// ％は src/lib/waribiki.mjs の calcRate・calcDiscount、1個あたりは src/lib/tanka.mjs の calcUnitPrice で出す。確かめは tests/yomimono-nikome-hangaku.test.mjs
// 値段はどれも税込の例（総額表示は国税庁 タックスアンサー No.6902。2026-12-03 に開いて確かめた）
import { section } from '../layout.mjs';
import { band } from '../zukai.mjs';
import { calcRate, calcDiscount } from '../lib/waribiki.mjs';
import { calcUnitPrice } from '../lib/tanka.mjs';
import { fmt } from '../lib/number.mjs';

const rate = (price, sale) => calcRate({ price, sale }).rate;
const half = (price, rounding = 'floor') => calcDiscount({ price, rate: 50, rounding }).final;
const perOne = (price, n) => calcUnitPrice({ price, qty: null, unit: '個', packs: n }).per;

/** n 個目が r％オフの売り方を、n 個まとめて買ったときの率と、1個1,000円のときの1個あたりにする */
export function matome(n, r) {
  const total = (n - 1) * 1000 + calcDiscount({ price: 1000, rate: r }).final;
  return { n, r, total, rate: rate(n * 1000, total), per: perOne(total, n) };
}

export const DEALS = [
  { name: '2個目半額', n: 2, r: 50 },
  { name: '2個目30％オフ', n: 2, r: 30 },
  { name: '2個目無料', n: 2, r: 100 },
  { name: '3個目半額', n: 3, r: 50 },
  { name: '3個目無料', n: 3, r: 100 },
  { name: '4個目無料', n: 4, r: 100 },
].map((d) => ({ ...d, ...matome(d.n, d.r) }));

/** 2個目半額の早見表：1個の値段ごとに、2個の支払い・1個あたり・1個だけ買うときとの差 */
export const PRICES = [158, 198, 298, 398, 598, 980].map((p) => {
  const total = p + half(p);
  const per = perOne(total, 2);
  return { p, total, per, sa: p - per };
});

const S = {
  drink: 158 + half(158),
  six: 698,
};
export const NUMS = {
  r2: DEALS[0].rate,
  r3free: DEALS[4].rate,
  drinkTotal: S.drink,
  drinkPer: perOne(S.drink, 2),
  sixPer: perOne(S.six, 6),
  set3Rate: rate(198 * 3, 500),
  set3Per: perOne(500, 3),
  free3Total: 280 * 2,
  free3Per: perOne(280 * 2, 3),
  mixCheap: 398 + half(298),
  mixCheapRate: rate(398 + 298, 398 + half(298)),
  mixHigh: half(398) + 298,
  mixHighRate: rate(398 + 298, half(398) + 298),
  odd: { floor: 199 + half(199, 'floor'), ceil: 199 + half(199, 'ceil') },
  one25: calcDiscount({ price: 398, rate: 25 }).final,
  hangaku2: 398 + half(398),
};
const N = NUMS;
const p1 = (x) => fmt(x, 1);
const yen = (x) => `${fmt(x)}円`;

const dealRow = (d) => `<tr><td>${d.name}</td><td class="num">${d.n}個</td><td class="num">${p1(d.rate)}％</td><td class="num">${p1(d.per)}円</td></tr>`;
const priceRow = (x) => `<tr><td class="num">${yen(x.p)}</td><td class="num">${yen(x.total)}</td><td class="num">${p1(x.per)}円</td><td class="num">${p1(x.sa)}円</td></tr>`;

export default {
  slug: 'nikome-hangaku',
  title: '2個目半額は何％オフ？まとめ売りを1個あたりに直す',
  lead: '値札の売り方を、1個あたりの率にします。',
  category: 'seikatsu',
  tools: ['waribiki-ritsu', 'matomegai', 'waribiki-50', 'waribiki'],
  published: '2026-12-03',
  updated: '2026-12-03',
  description: `2個目半額は2個買って25％オフ、3個目無料は約33.3％オフです。2個目30％オフや4個目無料までの率と、1個198円が3個で500円のときの約15.8％オフを、帯の図と1個あたりの早見表でくらべました。`,
  body: `
${section(
  'kotae',
  'n個目の値引きを、n個で割る',
  `<p>2個目半額は、2個まとめて買うと全体で${p1(N.r2)}％オフです。3個目無料なら、3個で約${p1(N.r3free)}％オフになります。値引きされるのは1個分だけなので、その値引きを買った個数で分けると、1個あたりの率になります。</p>
${band({
  head: '2個目半額で2個買う',
  parts: [
    { w: 50, kind: 'pay', text: '1個目' },
    { w: 25, kind: 'pay', text: '半額' },
    { w: 25, kind: 'off', text: '25％' },
  ],
  ruler: [[0, '0'], [50, '1個分'], [100, '2個分']],
  ans: `2個で<b>${p1(N.r2)}％オフ</b>`,
  label: '2個分の帯のうち、2個目の半分の25％が値引き',
})}
${band({
  head: '3個目無料で3個買う',
  parts: [
    { w: 33.34, kind: 'pay', text: '1個目' },
    { w: 33.33, kind: 'pay', text: '2個目' },
    { w: 33.33, kind: 'off', text: '無料' },
  ],
  ruler: [[0, '0'], [100, '3個分']],
  ans: `3個で<b>約${p1(N.r3free)}％オフ</b>`,
  label: '3個分の帯のうち、3個目の1個分の約33.3％が値引き',
})}
<p>帯の横の長さは、値引き前の値段を合わせたものです。2個目半額では、2個分の帯のうち1個分の半分が値引きなので、帯の4分の1にあたります。式にすると、n個目がr％オフの売り方は、n個買って r÷n ％オフです。2個目半額の考え方は<a href="/waribiki/50/">半額の計算</a>のページにも1行ありますが、ここではほかの売り方まで広げて、同じ物差しで並べます。</p>`,
)}
${section(
  'hyou',
  '売り方ごとの率の早見表',
  `<div class="tbl-wrap"><table>
<thead><tr><th>売り方</th><th class="num">買う数</th><th class="num">全体の率</th><th class="num">1個あたり</th></tr></thead>
<tbody>
${DEALS.map(dealRow).join('\n')}
</tbody>
</table></div>
<p class="note">1個あたりは、1個1,000円の品のときです。</p>
<p>2個目無料は、1つ買うともう1つ付いてくる売り方と同じで、2個で半額です。3個目半額は、名前に「半額」が入っていても全体では約16.7％オフにとどまり、2個目30％オフの15％と近い数字になります。表の全体の率は、売り方の％を買う数で割った数で、ここに書いていない売り方も同じ割り算で出せます。</p>`,
)}
${section(
  'sa',
  '1個だけ買うときとの差',
  `<div class="tbl-wrap"><table>
<thead><tr><th class="num">1個の値段</th><th class="num">2個で</th><th class="num">1個あたり</th><th class="num">差</th></tr></thead>
<tbody>
${PRICES.map(priceRow).join('\n')}
</tbody>
</table></div>
<p class="note">2個目半額で、1円未満は切り捨てです。</p>
<p>1個だけ買うと値引きはないので、右の差の列が1個あたりで下がる額です。この表の値段では、どれも1個の値段の4分の1になります。ただし、2個目を使い切れないなら話は変わります。2個買うと、1個だけのときの1.5倍を払います。2個目は半額で手に入りますが、要らない物なら、その半額の分だけ支払いがふえただけです。</p>`,
)}
${section(
  'rei',
  '場面ごとの計算の例',
  `<h3>2本目半額と6本入りの箱</h3>
<p>同じ500mlの飲み物が、1本158円の2本目半額と、6本入り${yen(S.six)}で並んでいるとします。2本目半額なら2本で${yen(N.drinkTotal)}、1本あたり${p1(N.drinkPer)}円です。箱は1本あたり約${p1(N.sixPer)}円なので、本数が要るなら箱のほうが下がります。入り数のちがう品は<a href="/matomegai/">まとめ買いの単価比較</a>でそろえられます。2本目半額の品は、2本の支払いを値段の欄に入れ、入り数を2にします。</p>
<h3>3個で500円</h3>
<p>1個198円の品が3個で500円なら、3個分の594円が500円になる形です。何％オフかは約${p1(N.set3Rate)}％で、1個あたりは約${p1(N.set3Per)}円です。「3個で◯円」の値札は、1個の値段を3倍した額とくらべると率が出ます。2つの値段を<a href="/waribiki-ritsu/">割引率の計算</a>に入れても同じ答えです。</p>
<h3>3個目無料</h3>
<p>1個280円の品が3個目無料なら、3個で${yen(N.free3Total)}、1個あたり約${p1(N.free3Per)}円です。2個だけ買うと値引きはなく、1個あたり280円のままです。3個目は払う額をふやさずに付いてくるので、使い切れるかどうかで決められます。</p>`,
)}
${section(
  'mistakes',
  'まちがえやすいところ',
  `<h3>値段のちがう品を組み合わせる</h3>
<p>選んでよい品の値段がちがうと、どちらが半額になるかで率が変わります。398円と298円の品で、安いほうが半額になる決まりなら${yen(N.mixCheap)}で約${p1(N.mixCheapRate)}％オフです。高いほうが半額なら${yen(N.mixHigh)}で約${p1(N.mixHighRate)}％オフになります。どちらになるかは店の決まりなので、売り場の説明を読んでから計算します。</p>
<h3>1円未満の扱い</h3>
<p>199円の品の半額は99.5円です。切り捨てなら2個で${yen(N.odd.floor)}、切り上げなら${yen(N.odd.ceil)}で、1円ずれます。扱いは店によってちがいます。</p>
<p>この読みものの値段は、どれも税込の例です。消費税の率が同じ品どうしなら、税込でくらべても税抜でくらべても％は変わりません。ずれるのは、1円未満の扱いの分だけです。</p>
<h3>2個目半額と25％オフは同じではない</h3>
<p>2個買うときは、ほぼ同じ額になります。398円の品なら、2個目半額は${yen(N.hangaku2)}、1個ずつ25％オフにすると、298.5円を切り捨てた${yen(N.one25)}の2つで${yen(N.one25 * 2)}です。1個だけ買うときは、25％オフなら${yen(N.one25)}で、2個目半額は398円のままです。</p>`,
)}
`,
  faqs: [
    { q: '2個目半額は何％オフですか？', a: `<p>2個まとめて買うと、全体で${p1(N.r2)}％オフです。1個だけ買うときは値引きがありません。</p>` },
    { q: '3個目無料は何％オフですか？', a: `<p>3個買うと約${p1(N.r3free)}％オフです。3個分の値段のうち、1個分が引かれる形です。</p>` },
  ],
  sources: [
    { name: '国税庁 No.6902 「総額表示」の義務付け', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6902.htm', checked: '2026-12-03', what: '消費者に前もって示す値段は税込の総額で表示する決まり' },
  ],
};
