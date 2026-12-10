// 読みもの：お米5kgの値段は、茶わん1杯でいくら？
// 1杯の値段は src/lib/tanka.mjs の calcUnitPrice（100gあたり）に 0.65 をかけて出す。確かめは tests/yomimono-kome-ippai.test.mjs
// 1杯＝精米65g と、農林水産省の2つの時点の平均小売価格は、農林水産省の資料（2026-12-10 に開いて確かめた）
// 値段の例は、どれも税込の例
import { section } from '../layout.mjs';
import { stair, zTag, zBox } from '../zukai.mjs';
import { calcUnitPrice } from '../lib/tanka.mjs';
import { fmt } from '../lib/number.mjs';

/** 茶わん1杯のごはんを炊く前のお米（精米）の重さ（農林水産省） */
export const CUP_G = 65;
/** 農林水産省の資料の平均小売価格（5kgあたり・POSデータ） */
export const MAFF = [
  { when: '2021年12月', price: 1897 },
  { when: '2024年9月', price: 3105 },
];

/** 袋の値段と重さ（kg）から、茶わん1杯（精米 g グラム）の値段 */
export const perCup = (price, kg = 5, g = CUP_G) => (calcUnitPrice({ price, qty: kg, unit: 'kg' }).per * g) / 100;
/** 袋で何杯分か */
export const cups = (kg, g = CUP_G) => (kg * 1000) / g;

/** 5kgの値段ごとの早見表 */
export const TABLE = [2000, 2500, 3000, 3500, 4000, 4500, 5000].map((p) => ({ p, cup: perCup(p) }));

/** 袋の大きさのくらべ（例の値段） */
export const BAGS = [
  { kg: 2, price: 1680 },
  { kg: 5, price: 3980 },
  { kg: 10, price: 7780 },
].map((b) => ({ ...b, cups: cups(b.kg), cup: perCup(b.price, b.kg) }));

const DAY = 5; // 例の家族が1日に食べる杯数
const big = 80; // 大きめの茶わんの例（精米の g）
export const NUMS = {
  cups5: cups(5),
  ex: perCup(4000),
  step: perCup(500),
  maff: MAFF.map((m) => perCup(m.price)),
  maffDiff: perCup(MAFF[1].price) - perCup(MAFF[0].price),
  month: DAY * 30,
  monthKg: (DAY * 30 * CUP_G) / 1000,
  monthYen: DAY * 30 * perCup(3980),
  bagDays: cups(5) / DAY,
  bigCups: cups(5, big),
  bigCup: perCup(4000, 5, big),
  bagGap: perCup(1680, 2) - perCup(7780, 10),
};
const N = NUMS;
const p1 = (x) => fmt(x, 1);
const yen = (x) => `${fmt(x)}円`;
const tableRow = (x) => `<tr><td class="num">${yen(x.p)}</td><td class="num">${p1(x.cup)}円</td><td class="num">${yen(Math.round(x.cup * 100))}</td></tr>`;
const bagRow = (b) => `<tr><td class="num">${b.kg}kg</td><td class="num">${yen(b.price)}</td><td class="num">約${Math.round(b.cups)}杯</td><td class="num">${p1(b.cup)}円</td></tr>`;

export default {
  slug: 'kome-ippai',
  title: 'お米5kgの値段は、茶わん1杯でいくら？',
  lead: '袋の値段を、1杯あたりに直します。',
  category: 'seikatsu',
  tools: ['tanka', 'matomegai'],
  published: '2026-12-10',
  updated: '2026-12-10',
  description: `茶わん1杯のごはんは炊く前のお米で約65g、5kgで約77杯分です。5kgが4,000円なら1杯${p1(N.ex)}円。2,000円から5,000円までの早見表と、袋の大きさや1か月のお米代の例で、1杯の値段を出しました。`,
  body: `
${section(
  'kotae',
  '5kgの値段に0.013をかける',
  `<p>5kgで4,000円のお米なら、茶わん1杯は${p1(N.ex)}円です。茶わん1杯のごはんは、炊く前のお米で約${CUP_G}gと農林水産省の資料にあり、5kgはその約${Math.round(N.cups5)}杯分にあたります。</p>
${stair(zTag('5kgの値段', '4,000円'), { b: '×0.013', small: '65g÷5,000g' }, zBox('茶わん1杯', `${p1(N.ex)}円`, true), ['1杯 ＝ 5kgの値段 × 65 ÷ 5,000', `4,000 × 65 ÷ 5,000 ＝ ${p1(N.ex)}`])}
<p>0.013は、1杯の${CUP_G}gが5kgの何分の1かを小数にした数です。袋の値段にこれをかけると1杯分の値段になり、77で割ってもほぼ同じ答えが出ます。2kgや10kgの袋なら、0.013ではなく、${CUP_G}を袋のgで割った数をかけます。</p>`,
)}
${section(
  'hyou',
  '5kgの値段ごとの早見表',
  `<div class="tbl-wrap"><table>
<thead><tr><th class="num">5kgの値段</th><th class="num">1杯</th><th class="num">100杯</th></tr></thead>
<tbody>
${TABLE.map(tableRow).join('\n')}
</tbody>
</table></div>
<p>5kgの値段が500円上がるごとに、1杯は${p1(N.step)}円ずつ上がります。表のいちばん上と下では5kgの値段が2.5倍ちがい、1杯の値段も同じ2.5倍です。100杯の列は、1杯の値段を100倍したものです。下の1か月の例のように杯数が多い家は、この列から大まかな額をつかめます。</p>`,
)}
${section(
  'maff',
  '農林水産省の資料の2つの時点',
  `<p>農林水産省は、同じ${CUP_G}gの考え方で、店で売られたお米の平均の値段から1杯の値段を出しています。</p>
<div class="tbl-wrap"><table>
<thead><tr><th>時点</th><th class="num">5kgの平均</th><th class="num">1杯</th></tr></thead>
<tbody>
${MAFF.map((m, i) => `<tr><td>${m.when}</td><td class="num">${yen(m.price)}</td><td class="num">${p1(N.maff[i])}円</td></tr>`).join('\n')}
</tbody>
</table></div>
<p>資料では、${MAFF[0].when}が約25円、${MAFF[1].when}が約40円と丸めて書かれています。丸める前の数で、1杯は${p1(N.maff[0])}円から${p1(N.maff[1])}円へ、約${p1(N.maffDiff)}円上がった計算です。2つとも、店のレジのデータを集めた平均の値段なので、銘柄や店によってはこの表より高い袋も安い袋もあります。いま買っている袋が5kgなら、上の早見表か、値段に0.013をかけると1杯の値段がわかります。</p>`,
)}
${section(
  'rei',
  '場面ごとの計算の例',
  `<h3>2kg・5kg・10kgの袋をくらべる</h3>
<div class="tbl-wrap"><table>
<thead><tr><th class="num">袋</th><th class="num">値段</th><th class="num">杯数</th><th class="num">1杯</th></tr></thead>
<tbody>
${BAGS.map(bagRow).join('\n')}
</tbody>
</table></div>
<p class="note">値段は計算のための例です。</p>
<p>この例では10kgの袋がいちばん下がりますが、2kgとの差は1杯${p1(N.bagGap)}円です。重さのちがう袋は、<a href="/tanka/">実質単価の比較</a>で100gあたりにそろえてもくらべられます。100gあたりの値段に0.65をかけると、1杯の値段になります。2袋セットのように入り数があるときは、<a href="/matomegai/">まとめ買いの単価比較</a>で入り数を入れます。</p>
<h3>1か月のお米代</h3>
<p>家族で1日${DAY}杯食べる家なら、30日で${N.month}杯です。お米にすると約${p1(N.monthKg)}kgで、5kgの袋は約${p1(N.bagDays)}日でなくなります。5kgが3,980円の袋なら、1か月のお米代は約${yen(Math.round(N.monthYen))}です。1日の杯数を家族の人数に合わせて変え、30日分の杯数に1杯の値段をかければ、どの家でも同じように計算できます。</p>`,
)}
${section(
  'mistakes',
  'まちがえやすいところ',
  `<h3>炊いたあとのごはんの重さで割る</h3>
<p>${CUP_G}gは、炊く前のお米の重さです。お米は炊くと水を吸って重くなります。袋の重さの代わりに炊いたごはんの重さを使って1杯分を出すと、1杯の値段が実際より安く出ます。袋に書いてある重さも炊く前のものなので、どちらも炊く前の重さでそろえます。</p>
<h3>茶わんの大きさ</h3>
<p>${CUP_G}gは目安で、大きめの茶わんによそう家では1杯のお米がもっと多くなります。1杯${big}gとすると、5kgは約${p1(N.bigCups)}杯分で、5kgが4,000円なら1杯${p1(N.bigCup)}円です。ふだんの1杯を知りたいときは、炊く前のお米を量った重さと、炊いてよそえた杯数から出せます。</p>
<p>この読みものの値段は、どれも税込の例です。送料のかかる通販の袋は、送料を足した額を値段にしてから計算します。</p>`,
)}
`,
  faqs: [
    { q: 'お米5kgは茶わん何杯分ですか？', a: `<p>茶わん1杯を炊く前のお米${CUP_G}gとすると、約${Math.round(N.cups5)}杯分です。農林水産省の資料も同じ数を使っています。</p>` },
    { q: 'お米5kgが4,000円なら、茶わん1杯はいくらですか？', a: `<p>炊く前のお米${CUP_G}gで1杯とすると、${p1(N.ex)}円です。5kgの値段に0.013をかけると出ます。</p>` },
  ],
  sources: [
    { name: '農林水産省 茶わん1杯のお米の値段（2024年9月の価格）', url: 'https://www.maff.go.jp/j/council/seisaku/syokuryo/2410/attach/pdf/241030-94.pdf', checked: '2026-12-10', what: '茶わん1杯は精米約65g、5kgは約77杯、2024年9月の平均小売価格5kgあたり3,105円で1杯約40円' },
    { name: '農林水産省 茶わん1杯のお米の値段（2021年12月の価格）', url: 'https://www.maff.go.jp/j/council/seisaku/syokuryo/220302/attach/pdf/220302-23.pdf', checked: '2026-12-10', what: '2021年12月の平均小売価格5kgあたり1,897円で1杯約25円' },
  ],
};
