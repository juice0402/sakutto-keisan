// 読みもの：30％上がって30％下がると、元にもどる？
// 数字はどれも src/lib/percent.mjs の percent で出す（外のデータは使わない）。確かめは tests/yomimono-agari-sagari.test.mjs
// 変化率は基準の時点の値を分母にする（富山県 統計用語－5。2026-12-13 に開いて確かめた）
import { section } from '../layout.mjs';
import { band } from '../zukai.mjs';
import { percent } from '../lib/percent.mjs';
import { fix, fmt } from '../lib/number.mjs';

const part = (base, pct) => percent({ base, pct, part: null, out: 'part' }).part;
const pctOf = (base, q) => percent({ base, pct: null, part: q, out: 'pct' }).pct;
/** v が p％上がった数・下がった数 */
export const up = (v, p) => fix(v + part(v, p));
export const down = (v, p) => fix(v - part(v, p));
/** 100 が a％下がったあと、100 にもどるまでに要る上がり方（％） */
export const needUp = (a) => pctOf(100 - a, a);
/** 100 が a％上がったあと、100 にもどる下がり方（％） */
export const needDown = (a) => pctOf(100 + a, a);

/** 早見表：率ごとに、上がって下がった数と、もどるまでの率 */
export const ROWS = [5, 10, 20, 25, 30, 40, 50].map((a) => ({ a, both: down(up(100, a), a), needUp: needUp(a), needDown: needDown(a) }));

const seq = [];
for (let i = 0, v = 100; i < 4; i += 1) {
  v = i % 2 === 0 ? up(v, 10) : down(v, 10);
  seq.push(v);
}

export const NUMS = {
  up30: up(100, 30),
  cut30: part(up(100, 30), 30),
  both30: down(up(100, 30), 30),
  loss30: fix(100 - down(up(100, 30), 30)),
  rev30: down(100, 30),
  revBoth30: up(down(100, 30), 30),
  revAdd30: part(down(100, 30), 30),
  need30: needUp(30),
  price: { up: up(1000, 20), down: down(up(1000, 20), 20), back: needDown(20) },
  fund: { down: down(100, 30), up: up(down(100, 30), 30) },
  fx: { down: down(150, 10), up: up(down(150, 10), 10), need: needUp(10), yen: pctOf(down(150, 10), 150 - down(150, 10)) },
  seq,
  half: { up: up(100, 50), down: down(up(100, 50), 50) },
  small5: fix(100 - down(up(100, 5), 5)),
  need50: needUp(50),
};
const N = NUMS;
const p1 = (x) => fmt(x, 1);
const row = (r) => `<tr><td class="num">${r.a}％</td><td class="num">${fmt(r.both)}</td><td class="num">${p1(r.needUp)}％</td><td class="num">${p1(r.needDown)}％</td></tr>`;
const at100 = fix((100 / N.up30) * 100);

export default {
  slug: 'agari-sagari',
  title: '30％上がって30％下がると、元にもどる？',
  lead: '上がって下がると、元より減ります。',
  category: 'seikatsu',
  tools: ['percent', 'waribiki'],
  published: '2026-12-13',
  updated: '2026-12-13',
  description: `100が30％上がって130、そこから30％下がると91で、元にはもどりません。下がったあと元にもどるのに要る上がり方は、30％で約${p1(N.need30)}％、50％で${p1(N.need50)}％です。値上げや株、ドルと円の例と、率ごとの早見表もあります。`,
  body: `
${section(
  'kotae',
  '上がったあとの数から下がるので、もどらない',
  `<p>30％上がって30％下がると、元にはもどりません。100は${N.up30}になり、${N.up30}の30％の${N.cut30}が引かれて${N.both30}になります。はじめの100から見ると、${N.loss30}％少ないところで止まります。</p>
${band({
  head: `${N.up30}から30％下がる`,
  parts: [
    { w: 70, kind: 'pay', text: `${N.both30}` },
    { w: 30, kind: 'off', text: `${N.cut30}` },
  ],
  ruler: [[0, '0'], [at100, '100', true], [100, `${N.up30}`]],
  ans: `100にもどらず<b>${N.both30}</b>`,
  label: `${N.up30}の帯のうち30％の${N.cut30}が引かれ、残りは100の目もりより手前の${N.both30}`,
})}
<p>下がるときの30％は、上がったあとの${N.up30}を元にして数えます。上がるときにふえた30は100の30％なので、下がるときに引かれる${N.cut30}のほうが${fix(N.cut30 - 30)}だけ大きくなります。富山県の統計用語の解説にも、変化率は基準の時点の値を分母にして出すと書かれています。1回めと2回めで分母が変わるので、同じ30％でも動く量がちがうわけです。</p>
<p>式にすると、100 × 1.3 × 0.7 ＝ ${N.both30} です。同じ率で上がって下がると、元の数の、率 × 率の割合だけ小さくなります。30％なら0.3 × 0.3 ＝ 0.09 で、元の${N.loss30}％です。率が小さいと差は目立たず、5％では${N.small5}％しか減りませんが、50％では${fix(100 - N.half.down)}％も減ります。</p>`,
)}
${section(
  'hyou',
  '元にもどる上がり方・下がり方の早見表',
  `<div class="tbl-wrap"><table>
<thead><tr><th class="num">率</th><th class="num">上がって下がると</th><th class="num">下がったあと</th><th class="num">上がったあと</th></tr></thead>
<tbody>
${ROWS.map(row).join('\n')}
</tbody>
</table></div>
<p class="note">はじめを100としたときです。</p>
<p>右の2列は、100にもどるまでの率です。「下がったあと」の列は、その率で下がった数を100にもどすのに要る上がり方です。下がったあとの数が小さいほど、同じ差をうめるのに大きな率が要ります。50％下がると、残った50を倍にしないと100にならないので、要る上がり方は${p1(N.need50)}％です。「上がったあと」の列はその逆で、上がった数が何％下がると100になるかを表します。こちらはどの行でも、上がった率より小さくなっています。</p>
<p>もどるまでの率は、100との差を、いまの数で割って出します。30％下がって${N.rev30}になったなら、差の30を${N.rev30}で割って約${p1(N.need30)}％です。<a href="/percent/">パーセントの計算</a>で、もとの数に${N.rev30}、その数に30を入れると同じ答えが出ます。</p>`,
)}
${section(
  'rei',
  '場面ごとの計算の例',
  `<h3>値上げのあとの20％値下げ</h3>
<p>1,000円の品が20％値上げで${fmt(N.price.up)}円になり、しばらくして20％値下げになると${fmt(N.price.down)}円です。値上げ前の1,000円にもどすなら、${fmt(N.price.up)}円から約${p1(N.price.back)}％下げることになります。値札の％がどの値段に対する率なのかで、払う額が変わります。</p>
<h3>投資信託や株の評価額</h3>
<p>100万円の評価額が30％下がると${N.fund.down}万円です。そこから30％上がっても${N.fund.up}万円で、100万円にもどるには約${p1(N.need30)}％の上がり方が要ります。これは計算の話で、この先の値動きの見通しをいうものではありません。</p>
<h3>ドルと円のレート</h3>
<p>1ドル150円が10％下がると${N.fx.down}円、そこから10％上がると${N.fx.up}円です。150円にもどるには、${N.fx.down}円から約${p1(N.fx.need)}％上がらなければなりません。</p>
<h3>上がり下がりをくり返す</h3>
<p>10％上がって10％下がるのを2回くり返すと、100は${N.seq.slice(0, 3).map((v) => fmt(v)).join('、')}とたどり、${fmt(N.seq[3])}になります。1往復ごとに、その時の数の1％ずつ減るので、回数がふえるほど元の数から離れていきます。</p>`,
)}
${section(
  'mistakes',
  'まちがえやすいところ',
  `<h3>順番を入れかえても同じ</h3>
<p>30％下がってから30％上がっても、100は${N.rev30}になり、${N.rev30}の30％の${N.revAdd30}がふえて${N.revBoth30}です。かける数の順番を入れかえただけなので、答えは変わりません。</p>
<h3>％を足して平均しない</h3>
<p>50％上がって50％下がったとき、＋50と−50を足して平均0％と考えると、ずれます。実際は100が${N.half.up}になり、${N.half.down}まで下がるので、${fix(100 - N.half.down)}％減っています。何回分かの動きをまとめるときは、率を足すのではなく、倍率をかけます。1.5 × 0.5 ＝ 0.75 なので、${fix(100 - N.half.down)}％の減りです。</p>
<h3>円から見るか、ドルから見るか</h3>
<p>1ドル150円が${N.fx.down}円になると、ドルの値段は10％下がっています。円の側から見ると、同じ額の円で買えるドルが約${p1(N.fx.yen)}％ふえました。どちらの通貨を元にするかで分母が変わり、同じ動きでも％の数がちがって見えます。</p>
<p>引かれたあとの値段に同じ％を足してももどらない例は、<a href="/percent/">パーセントの計算</a>のページにも1つあります。割引を2回重ねるときの率は、<a href="/waribiki/">割引計算</a>で出せます。</p>`,
)}
`,
  faqs: [
    { q: '30％上がって30％下がると、いくつになりますか？', a: `<p>100なら${N.both30}で、${N.loss30}％少なくなります。下がるときは、上がったあとの${N.up30}の30％が引かれるからです。</p>` },
    { q: '50％下がったら、何％上がると元にもどりますか？', a: `<p>${p1(N.need50)}％、つまり2倍になると元にもどります。残った半分を元にして上がり方を数えるためです。</p>` },
  ],
  sources: [
    { name: '富山県 統計用語－5 変化率と寄与度・寄与率、弾性値', url: 'https://www.pref.toyama.jp/sections/1015/lib/kandokoro/1-05.pdf', checked: '2026-12-13', what: '変化率は基準の時点の値を分母にして出す比率であること' },
  ],
};
