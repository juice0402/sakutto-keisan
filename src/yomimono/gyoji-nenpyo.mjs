// 読みもの：一家の行事を1枚の年表に：七五三・入学・厄年・長寿祝い
// 例の家族6人の、2027年から2033年の行事を、src/lib/gyoji.mjs（七五三・厄年・長寿祝い）と src/lib/gakureki.mjs（入学）で並べる
// 本文の数字は NUMS。確かめは tests/yomimono-gyoji-nenpyo.test.mjs
import { section } from '../layout.mjs';
import { band } from '../zukai.mjs';
import { shichigosan, yakudoshi, choju } from '../lib/gyoji.mjs';
import { gakureki } from '../lib/gakureki.mjs';
import { printFile } from '../prints.mjs';
import { SHICHIGOSAN_SOURCES, YAKU_SOURCES, CHOJU_SOURCES } from '../data/gyoji.mjs';

const FROM = 2027;
const TO = 2033;
const KOYOMI = 'https://eco.mtk.nao.ac.jp/koyomi/wiki/CDD7C1C72F1C7AFA4C8A4CFA1A92FC7AFCEF0.html';

// 例の家族（子どもは生年月日、大人は生まれた年）
export const FAMILY = [
  { who: '上の子', birth: '2022-06-10', sex: 'girl' },
  { who: '下の子', birth: '2025-02-20', sex: 'boy' },
  { who: '父', year: 1986, sex: 'male' },
  { who: '母', year: 1996, sex: 'female' },
  { who: '祖父', year: 1957, sex: 'male' },
  { who: '祖母', year: 1960, sex: 'female' },
];

/**
 * 七五三と長寿祝いを style（'man' 満年齢・'kazoe' 数え年）で祝うときの、FROM〜TO 年の行事
 * main：数える行事（七五三・入学・本厄・長寿祝い）。前厄と後厄は年表にだけ出す。choice：数え年か満年齢かを選べる行事
 * 女性の61歳の厄年と緑寿（一部の神社・資料だけ）は入れない
 */
export function events(style) {
  const out = [];
  for (const p of FAMILY) {
    if (p.birth) {
      const s = shichigosan([{ birth: p.birth, sex: p.sex }], FROM);
      for (const r of s.rows) for (const it of r.items) if (it.style === style) out.push({ year: it.year, who: p.who, what: `${it.age}歳の七五三`, main: true, choice: true });
      for (const g of gakureki({ birth: p.birth }).rows) if (g.kind === '入学') out.push({ year: g.y, who: p.who, what: `${g.school}入学`, main: true, choice: false });
    } else {
      for (const y of yakudoshi(p.year, p.sex, FROM).list) {
        if (y.some) continue;
        out.push({ year: y.mae, who: p.who, what: '前厄', main: false, choice: false });
        out.push({ year: y.hon, who: p.who, what: `本厄（${y.age}歳）`, main: true, choice: false });
        out.push({ year: y.ato, who: p.who, what: '後厄', main: false, choice: false });
      }
      for (const c of choju(p.year, FROM).list) {
        if (c.some) continue;
        out.push({ year: style === 'man' ? c.manYear : c.kazoeYear, who: p.who, what: c.name, main: true, choice: c.kazoe !== 61 });
      }
    }
  }
  return out.filter((e) => e.year >= FROM && e.year <= TO);
}

export const YEARS = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);
const MAN = events('man');
const KAZOE = events('kazoe');
const countOf = (list) => YEARS.map((y) => list.filter((e) => e.main && e.year === y).length);
export const COUNT_MAN = countOf(MAN);
export const COUNT_KAZOE = countOf(KAZOE);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const maxK = Math.max(...COUNT_KAZOE);

const find = (list, who, what) => list.find((e) => e.who === who && e.what === what)?.year ?? null;
const g = (birth) => gakureki({ birth }).rows.find((r) => r.school === '小学校' && r.kind === '入学').y;
const gp = choju(1957, FROM).list;
const gm = choju(1960, FROM).list;
const koki = (l) => l.find((c) => c.name === '古希');
/** 母（1996年生まれ）が前厄・本厄・後厄のどれかにあたる年の数 */
function motherYakuYears() {
  const ys = new Set();
  for (const y of yakudoshi(1996, 'female', FROM).list) if (!y.some) for (const n of [y.mae, y.hon, y.ato]) if (n >= FROM && n <= TO) ys.add(n);
  return ys.size;
}
// 2023年2月生まれ（早生まれ）の女の子：入学の年と、7歳の七五三の年
const early = shichigosan([{ birth: '2023-02-15', sex: 'girl' }], FROM).rows.flatMap((r) => r.items).filter((it) => it.age === 7);
const earlyEntry = g('2023-02-15');
const earlyMan7 = early.find((it) => it.style === 'man').year;

export const NUMS = {
  totalMan: sum(COUNT_MAN), // 10
  totalKazoe: sum(COUNT_KAZOE), // 10
  busyKazoe: YEARS[COUNT_KAZOE.indexOf(maxK)], // 2029
  maxKazoe: maxK, // 3
  emptyKazoe: YEARS[COUNT_KAZOE.indexOf(0)], // 2030
  manRun: COUNT_MAN.slice(0, 4).every((c) => c === 2), // 2027〜2030年は毎年2つ
  motherYaku: motherYakuYears(), // 6
  fatherHon: find(MAN, '父', '本厄（42歳）'), // 2027
  fatherManAtHon: find(MAN, '父', '本厄（42歳）') - 1986, // 41
  motherHon33: find(MAN, '母', '本厄（33歳）'), // 2028
  motherHon37: find(MAN, '母', '本厄（37歳）'), // 2032
  girlEntry: find(MAN, '上の子', '小学校入学'), // 2029
  girl7man: find(MAN, '上の子', '7歳の七五三'), // 2029
  girl7kazoe: find(KAZOE, '上の子', '7歳の七五三'), // 2028
  boy3man: find(MAN, '下の子', '3歳の七五三'), // 2028
  boy3kazoe: find(KAZOE, '下の子', '3歳の七五三'), // 2027
  boyEntry: find(MAN, '下の子', '小学校入学'), // 2031
  boyEntryApr: g('2025-04-10'), // 2032
  gpKokiKazoe: koki(gp).kazoeYear, // 2026
  gpKokiMan: koki(gp).manYear, // 2027
  gmKokiKazoe: koki(gm).kazoeYear, // 2029
  gmKokiMan: koki(gm).manYear, // 2030
  earlyEntry, // 2029
  earlyMan7, // 2030
  earlyKazoe7: early.find((it) => it.style === 'kazoe').year, // 2029
  earlyGrade: earlyMan7 - earlyEntry + 1, // 2
  printGakureki: printFile('gakureki', FROM),
};
const N = NUMS;

// 帯の図：7年を7つにわけて、年ごとの行事の数
const W = Number((100 / YEARS.length).toFixed(3));
const bar = (counts, head, ans, label) => {
  const max = Math.max(...counts);
  const one = counts.filter((c) => c === max).length === 1;
  return band({
    head,
    parts: counts.map((c) => ({ w: W, text: String(c), kind: c === 0 ? 'alt' : one && c === max ? 'off' : 'pay' })),
    ruler: [[0, `${FROM}年`], [100, `${TO}年`]],
    ans,
    label,
  });
};
const BAR_MAN = bar(COUNT_MAN, '満年齢で祝うと', `${FROM}〜2030年は毎年<b>2つ</b>`, `満年齢で祝うときの、${FROM}年から${TO}年の年ごとの行事の数。${COUNT_MAN.join('、')}`);
const BAR_KAZOE = bar(COUNT_KAZOE, '数え年で祝うと', `いちばん重なるのは<b>${N.busyKazoe}年</b>`, `数え年で祝うときの、${FROM}年から${TO}年の年ごとの行事の数。${COUNT_KAZOE.join('、')}`);

// 年表：年ごとに、子どもと大人の行事。選べる行事には（満）（数え）を付ける
const cell = (y, kids) => {
  const isKid = (e) => (kids ? e.who === '上の子' || e.who === '下の子' : !(e.who === '上の子' || e.who === '下の子'));
  const items = [
    ...MAN.filter((e) => e.year === y && isKid(e)).map((e) => `${e.who} ${e.what}${e.choice ? '（満）' : ''}`),
    ...KAZOE.filter((e) => e.year === y && isKid(e) && e.choice).map((e) => `${e.who} ${e.what}（数え）`),
  ];
  return items.length ? items.join('<br>') : '−';
};
export const TABLE = YEARS.map((y) => ({ y, kids: cell(y, true), adults: cell(y, false) }));

export default {
  slug: 'gyoji-nenpyo',
  title: '一家の行事を1枚の年表に：七五三・入学・厄年・長寿祝い',
  lead: '家族6人の行事を、7年の年表にします。',
  category: 'gyoji',
  tools: ['shichigosan', 'yakudoshi', 'choju', 'gakureki'],
  published: '2026-12-17',
  updated: '2026-12-17',
  description: `子ども2人と親と祖父母の6人の例で、${FROM}年から${TO}年の七五三・小学校の入学・厄年・長寿祝いを1枚の年表にしました。満年齢なら毎年2つずつ、数え年なら${N.busyKazoe}年に${N.maxKazoe}つ重なります。`,
  body: `
${section(
  'kotae',
  '例の家族の7年に、行事はいくつあるか',
  `<p>子ども2人と親と祖父母の6人の家族を例に、${FROM}年から${TO}年の7年の行事を並べると、七五三・小学校の入学・本厄・長寿祝いが合わせて${N.totalMan}回ありました。七五三と長寿祝いを満年齢で祝うと${FROM}年から2030年まで毎年2つずつ並び、数え年で祝うと${N.busyKazoe}年に${N.maxKazoe}つ重なって、次の${N.emptyKazoe}年は何もない年になります。</p>
${BAR_MAN}
${BAR_KAZOE}
<p>例の家族は、2022年6月生まれの女の子と2025年2月生まれの男の子、1986年生まれの父、1996年生まれの母、1957年生まれの祖父と1960年生まれの祖母です。帯の数は、厄年を本厄だけで数えています。前厄と後厄も入れると、母はこの7年のうち${N.motherYaku}年が厄年のどれかにあたります。</p>`,
)}
${section(
  'nenpyo',
  '1枚にした年表',
  `<p>同じ家族の行事を年ごとに並べました。七五三と長寿祝いは数え年でも満年齢でも祝うことがあるので、両方の年を書いています。厄年は数え年で決まっていて、小学校の入学は生年月日で決まるので、どちらも年は1つです。</p>
<div class="tbl-wrap"><table>
<thead><tr><th>年</th><th>子ども</th><th>大人</th></tr></thead>
<tbody>
${TABLE.map((r) => `<tr><td class="num">${r.y}</td><td>${r.kids}</td><td>${r.adults}</td></tr>`).join('\n')}
</tbody>
</table></div>
<p class="note">満は満年齢で、数えは数え年で祝うときの年。</p>
<p>表を縦に見ると、父の本厄と母の前厄が${N.fatherHon}年に重なります。母の本厄の${N.motherHon33}年は、上の子の数え年の7歳と、下の子の満年齢の3歳の年でもあります。上の子は${N.girlEntry}年に小学校に入り、満年齢の7歳の七五三も同じ年の秋です。</p>`,
)}
${section(
  'erabu',
  '数え年か満年齢かを選べる行事、選べない行事',
  `<p>厄年は、明治神宮や日枝神社の表では数え年で決まっています。数え年は生まれた年を1歳として元日ごとに1つ上がる数え方なので、同じ年に生まれた人は、誕生日に関係なく同じ年が厄年です。父の42歳の本厄は${N.fatherHon}年で、その年の誕生日を過ぎても満年齢では${N.fatherManAtHon}歳です。</p>
<p>七五三について明治神宮は、昔は数え年で、いまは満年齢で祝うことが多いとしています。住吉大社のように、どちらでも受け付ける神社もあります。男の子の3歳は、地方によって祝う所があり、例の家族の下の子は数え年なら${N.boy3kazoe}年、満年齢なら${N.boy3man}年です。</p>
<p>長寿祝いは、還暦だけが満60歳と数え61歳で同じ年になり、古希から先は数え年と満年齢で1年ずれます。国立国会図書館のレファレンス協同データベースでは数え年で祝うとする資料が多いと紹介されていて、高島屋は満年齢で祝うことも多いと書いています。例の祖父の古希は、数え年なら今年の${N.gpKokiKazoe}年、満年齢なら来年の${N.gpKokiMan}年です。</p>
<p>どちらで祝うかは、神社やお寺、家ごとの考えでちがいます。年表を作るときは、年が決まっている厄年と入学を先に置き、選べる七五三と長寿祝いをどちらの年にするかをあとから決めると、重なりを見ながら選べます。</p>`,
)}
${section(
  'scenes',
  '入学の年と、7歳の七五三の年',
  `<p>上の子のように4月2日から12月31日に生まれた女の子は、満年齢の7歳の七五三が小学1年生の秋に来ます。数え年の7歳なら、入学の前の年の秋です。上の子なら、数え年で${N.girl7kazoe}年、満年齢で${N.girl7man}年になります。</p>
<p>1月1日から4月1日に生まれた早生まれの子は、1つ上の学年に入るので、ずれ方が変わります。たとえば2023年2月生まれの女の子は${N.earlyEntry}年に小学校に入り、満年齢の7歳は${N.earlyMan7}年で小学${N.earlyGrade}年生の秋です。数え年の7歳なら${N.earlyKazoe7}年で、1年生の秋に来ます。</p>
<p>下の子は2025年2月生まれの早生まれなので、小学校の入学は${N.boyEntry}年です。同じ2025年でも4月10日生まれなら${N.boyEntryApr}年で、1年ちがいます。年齢は誕生日の前の日が終わるときに1つ上がるので、4月1日生まれまでが早生まれです。七五三は生まれた年で分けるので、2月生まれでも4月生まれでも同じ年になります。</p>`,
)}
${section(
  'mistakes',
  'まちがえやすいところ',
  `<p>女性の厄年の33歳と37歳は、間が4年しかありません。前厄と後厄を入れると、例の母は2027年から2029年と2031年から2033年が厄年のどれかで、7年のうち${N.motherYaku}年になります。37歳の本厄は${N.motherHon37}年です。成田山新勝寺の厄除けの表には女性の37歳がないように、お寺や神社で年齢がちがうことがあります。</p>
<p>長寿祝いの年を、数え年の年齢を生まれた年に足して出すと1年遅れます。数え年の70歳の年は、生まれた年に69を足した年です。1960年生まれの祖母なら、数え年の古希は${N.gmKokiKazoe}年で、満年齢の古希は${N.gmKokiMan}年です。</p>
<p>自分の家族の年は、<a href="/shichigosan/">七五三の計算</a>できょうだいをまとめて出せます。<a href="/yakudoshi/">厄年の計算</a>と<a href="/choju/">長寿祝いの計算</a>は、生まれた年を入れるだけです。小学校から大学までの入学と卒業の年は<a href="/gakureki/">入学・卒業年の計算</a>で出せて、生まれた年ごとの表は<a href="/print/${N.printGakureki}">学歴早見表の印刷用PDF</a>にもあります。</p>`,
)}
`,
  faqs: [
    { q: '女性の33歳と37歳の厄年は、合わせて何年ですか？', a: `<p>前厄から後厄までを入れると、33歳の3年と37歳の3年で6年です。1996年生まれなら、2027年から2029年と2031年から2033年です。</p>` },
    { q: '満年齢の7歳の七五三は、小学何年生のときですか？', a: `<p>4月2日から12月31日生まれは小学1年生の秋、早生まれは小学${N.earlyGrade}年生の秋です。数え年で祝うと、どちらも1年早くなります。</p>` },
  ],
  sources: [
    { name: SHICHIGOSAN_SOURCES[0].name, url: SHICHIGOSAN_SOURCES[0].url, checked: '2026-10-27', what: '七五三はいまは満年齢で祝うことが多いこと、男の子の3歳は地方によること、厄年の年齢' },
    { name: SHICHIGOSAN_SOURCES[2].name, url: SHICHIGOSAN_SOURCES[2].url, checked: '2026-10-27', what: '七五三は数え年でも満年齢でもよいこと' },
    { name: YAKU_SOURCES[1].name, url: YAKU_SOURCES[1].url, checked: '2026-10-27', what: '厄年の年齢' },
    { name: YAKU_SOURCES[3].name, url: YAKU_SOURCES[3].url, checked: '2026-10-27', what: '厄除けの表に女性の37歳がないこと' },
    { name: YAKU_SOURCES[4].name, url: YAKU_SOURCES[4].url, checked: '2026-10-27', what: '数え年は元日ごとに1つ上がること' },
    { name: CHOJU_SOURCES[0].name, url: CHOJU_SOURCES[0].url, checked: '2026-10-27', what: '長寿祝いは数え年で祝うとする資料が多いこと、還暦は満60歳' },
    { name: CHOJU_SOURCES[2].name, url: CHOJU_SOURCES[2].url, checked: '2026-10-27', what: '長寿祝いを満年齢で祝うことも多いこと' },
    { name: '国立天文台 暦Wiki（年齢の数え方）', url: KOYOMI, checked: '2026-12-17', what: '年齢は誕生日の前の日が終わるときに上がること、4月1日生まれまでが早生まれになること、小学校に入る時期' },
  ],
};
