// 読みもの：引っ越しの届けは14日以内：最後の日を日付で数える
// 転入届・転居届の「14日以内」を、はじめの日を数えない数え方（民法140条・141条）で日付にする
// 日付は src/lib/nissu.mjs の nissu()、成人の日は src/lib/dai-nan-youbi.mjs の ybNth()。確かめは tests/yomimono-hikkoshi-kigen.test.mjs
import { section } from '../layout.mjs';
import { nissu } from '../lib/nissu.mjs';
import { ybNth } from '../lib/dai-nan-youbi.mjs';
import { parseYmd, dayNum, dateOfDay, ymdValue, weekdayOf, WEEKDAYS } from '../lib/hizuke.mjs';

const KIGEN = 14; // 転入届・転居届の日数（総務省の案内）

/** 引っ越した日から n 日後（はじめの日は数えない） */
export const after = (ymd, n = KIGEN) => ymdValue(nissu({ start: ymd, days: n, end: '', out: 'end' }).end);
/** はじめの日もおわりの日もふくめた日数 */
const incl = (s, e) => nissu({ start: s, days: null, end: e, out: 'days' }).inclusive;
const add = (ymd, n) => ymdValue(dateOfDay(dayNum(parseYmd(ymd)) + n));
const wd = (ymd) => weekdayOf(parseYmd(ymd));
/** 「3月27日（土）」の形 */
const md = (ymd) => {
  const d = parseYmd(ymd);
  return `${d.m}月${d.d}日（${wd(ymd)}）`;
};
/** 年もつけた形 */
const ymd2 = (ymd) => `${parseYmd(ymd).y}年${md(ymd)}`;

const MOVE = '2027-03-27';
const SEIJIN = `2027-01-${String(ybNth(2027, 1, 2, 1)).padStart(2, '0')}`; // 2027-01-11

export const ROWS = [
  { label: '春に移る', from: MOVE },
  { label: '月末の31日', from: '2027-03-31' },
  { label: '月末の30日', from: '2027-04-30' },
  { label: '2月をまたぐ', from: '2027-02-20' },
  { label: 'うるう年の2月', from: '2028-02-20' },
  { label: '年の暮れ', from: '2026-12-28' },
].map((r) => ({ ...r, to: after(r.from) }));

export const NUMS = {
  kigen: KIGEN,
  move: MOVE,
  last: after(MOVE), // 2027-04-10
  sameWd: wd(MOVE) === wd(after(MOVE)), // true
  incl: incl(MOVE, after(MOVE)), // 15
  wrong: add(MOVE, KIGEN - 1), // 2027-04-09（はじめの日を1日目に数えたとき）
  m31: after('2027-03-31'), // 2027-04-14
  m30: after('2027-04-30'), // 2027-05-14
  feb27: after('2027-02-20'), // 2027-03-06
  feb28: after('2028-02-20'), // 2028-03-05
  kure: after('2026-12-28'), // 2027-01-11
  seijin: SEIJIN,
};
const N = NUMS;

// カレンダーの図：2027年3月21日（日）から4月17日（土）まで。数える14日に黄色のマーカー、最後の日に赤ペンの丸
const CELLS = Array.from({ length: 28 }, (_, i) => {
  const d = add('2027-03-21', i);
  const p = parseYmd(d);
  const cls = ['yb-d'];
  if (wd(d) === '日') cls.push('is-sun');
  else if (wd(d) === '土') cls.push('is-sat');
  if (d === N.last) cls.push('is-on');
  else if (d > MOVE && d < N.last) cls.push('is-col');
  return `<span class="${cls.join(' ')}">${p.d === 1 ? `${p.m}/1` : p.d}</span>`;
}).join('');
const CAL = `<figure class="fzf" role="img" aria-label="2027年3月21日から4月17日までのカレンダー。3月27日に引っ越したとき、次の日の3月28日から数えて14日目の4月10日が最後の日">
<div class="yb-cal"><div class="yb-head">${WEEKDAYS.map((w) => `<span>${w}</span>`).join('')}</div><div class="yb-grid">${CELLS}</div></div>
<figcaption class="fz-cap"><span>3月27日に移ったとき。色の日が数える14日、丸の日が最後の日です。</span></figcaption>
</figure>`;

const sh = (ymd) => {
  const d = parseYmd(ymd);
  return `${d.y === 2027 ? '' : `${d.y}年`}${d.m}月${d.d}日（${wd(ymd)}）`;
};
const row = (r) => `<tr><td>${sh(r.from)}</td><td>${sh(r.to)}</td></tr>`;

const SOUMU = 'https://www.soumu.go.jp/menu_kyotsuu/important/topics081127.html';

export default {
  slug: 'hikkoshi-kigen',
  title: '引っ越しの届けは14日以内：最後の日を日付で数える',
  lead: '引っ越した日の2週間後の同じ曜日です。',
  category: 'seikatsu',
  tools: ['nissu'],
  published: '2026-12-31',
  updated: '2026-12-31',
  description: `転入届と転居届は、引っ越した日から14日以内です。はじめの日を数えないので、2027年3月27日に移ったら4月10日が最後の日で、2週間後の同じ曜日です。月末やうるう年、年の暮れをまたぐ例もカレンダーと表で数えました。`,
  body: `
${section(
  'kotae',
  '3月27日に移ったら、4月10日まで',
  `<p>転入届と転居届は、引っ越した日から${N.kigen}日以内に出す届けです。はじめの日を数えずに${N.kigen}日を足すので、${ymd2(MOVE)}に新しい住所へ移った人の最後の日は、${md(N.last)}です。</p>
${CAL}
<p>${N.kigen}日後は、いつも引っ越した日と同じ曜日になります。${N.kigen}日はちょうど2週間なので、土曜日に移った人は2週間後の土曜日、水曜日に移った人は2週間後の水曜日が最後の日です。壁のカレンダーなら、引っ越した日の2段下のます目を見れば見つかります。</p>`,
)}
${section(
  'todoke',
  '14日の期限がある届けと、ない届け',
  `<p>総務省の案内では、日数の期限があるのは、新しい住所の側で出す転入届と転居届です。ほかの市区町村へ移るときは、前に住んでいた市区町村で転出届を先に出し、受け取った転出証明書を添えて、新しい市区町村で転入届を出します。同じ市区町村の中で移るときは、転居届だけです。</p>
<div class="tbl-wrap"><table>
<thead><tr><th>届け</th><th>出すとき</th><th>出す所</th></tr></thead>
<tbody>
<tr><td>転出届</td><td>引っ越す前</td><td>前の市区町村</td></tr>
<tr><td>転入届</td><td>転入した日から${N.kigen}日以内</td><td>新しい市区町村</td></tr>
<tr><td>転居届</td><td>転居した日から${N.kigen}日以内</td><td>同じ市区町村</td></tr>
</tbody>
</table></div>
<p>同じページには、住所の届け出は法律上の義務で、正当な理由なく出さないと5万円以下の過料になることがあると書かれています。窓口でどの書類が要るか、マイナンバーカードを使った手続きができるかは、引っ越し先の市区町村の案内で確かめてください。</p>`,
)}
${section(
  'kazoekata',
  'なぜ14日後の日付になるのか',
  `<p>民法の期間の決まりでは、日で数える期間は、はじめの日を数えません。そして、期間は最後の日が終わったときに終わります。この数え方にあてはめると、3月27日に引っ越した人の1日目は3月28日で、${N.kigen}日目が4月10日です。4月10日のうちに出せば、${N.kigen}日以内に入ります。</p>
<p>日付の引き算で考えることもできます。4月10日から3月27日を引くと${N.kigen}日で、引き算の答えがちょうど${N.kigen}になる日が最後の日です。はじめの日も数えると、3月27日から4月10日までは${N.incl}日あります。カレンダーのます目を数えて${N.incl}になったときは、はじめの日まで入れて数えています。</p>`,
)}
${section(
  'rei',
  '月末やうるう年をまたぐとき',
  `<p>月をまたぐと、日付の数字だけでは数えにくくなります。いくつかの引っ越しの日で、最後の日を出しました。年を書いていない日付は2027年です。</p>
<div class="tbl-wrap"><table>
<thead><tr><th>引っ越した日</th><th>最後の日</th></tr></thead>
<tbody>
${ROWS.map(row).join('\n')}
</tbody>
</table></div>
<p>月の最後の日に移った人は、次の月の14日が最後の日です。3月31日なら${md(N.m31)}、4月30日なら${md(N.m30)}で、その月が30日まででも31日まででも同じになります。4月30日に移った人は、数える14日の中に5月の連休が入ります。</p>
<p>2月をまたぐときは、うるう年かどうかで1日ずれます。2月20日に移った人の最後の日は、2027年は${md(N.feb27)}です。2028年はうるう年で2月29日がはさまるので、${md(N.feb28)}になります。</p>
<p>年の暮れの${md('2026-12-28')}に移った人の最後の日は、${ymd2(N.kure)}です。この日は1月の第2月曜日で、成人の日の祝日にあたります。最後の日が土日や祝日にあたるとき、窓口があいているか、期限をどう扱うかは、市区町村ごとに案内がちがいます。引っ越し先の市区町村のページで、窓口のあく日と時間を先に見ておくと、最後の日に閉まっていて出せなかった、ということを防げます。</p>`,
)}
${section(
  'mistakes',
  'まちがえやすいところ',
  `<p>数えはじめは、引っ越した日です。総務省の案内の言葉は「転入した日」で、家の契約をした日や鍵を受け取った日とは書かれていません。契約の日と、実際に住みはじめた日がちがうときに、どちらの日を届けに書くかは、市区町村の窓口で確かめてください。</p>
<p>はじめの日を1日目に数えると、最後の日を1日早く思いこみます。3月27日を1日目にすると、${N.kigen}日目は${md(N.wrong)}です。早めに出すぶんには困りませんが、家族に期限を伝えるときは、2週間後の同じ曜日と言うと数えちがいが起きません。</p>
<p>転出届には日数の期限は書かれていませんが、引っ越す前に出す届けです。転出証明書を添えて出す転入届は、前の住所で転出届を出していないと出せません。引っ越しの前の週に転出届、移った日から2週間のうちに転入届、という順で予定に入れておくと、引っ越しの片づけで忙しい時期でも出しわすれにくくなります。</p>
<p><a href="/nissu/">日数の計算</a>で、はじめの日に引っ越した日を、日数に${N.kigen}を入れると、最後の日と曜日が出ます。</p>`,
)}
`,
  faqs: [
    { q: '転入届の14日以内は、引っ越した日を数えますか？', a: `<p>数えません。引っ越した日の次の日が1日目で、2週間後の同じ曜日が最後の日です。</p>` },
    { q: '月末に引っ越したら、いつまでに転入届を出しますか？', a: `<p>月の最後の日に移ったなら、次の月の14日が最後の日です。3月31日に移った人は${md(N.m31)}までです。</p>` },
  ],
  sources: [
    { name: '総務省「住所の異動届は正しく行われていますか？」', url: SOUMU, checked: '2026-12-31', what: '転入届と転居届は14日以内、転出届は転出前、届け出をしないと5万円以下の過料になることがあること' },
    { name: '総務省 住民票の異動届の手続方法', url: 'https://www.soumu.go.jp/main_content/000731260.pdf', checked: '2026-12-31', what: '転出証明書を添えて転入した日から14日以内に転入届を出すこと' },
    { name: 'e-Gov法令検索 民法', url: 'https://laws.e-gov.go.jp/data/Act/129AC0000000089/637374_1/129AC0000000089_20260624_508AC0000000045_h1.pdf', checked: '2026-12-31', what: '第140条の初日を数えない決まりと、第141条の末日の終わりで期間が満了する決まり' },
    { name: '内閣府「国民の祝日」について', url: 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html', checked: '2026-12-31', what: '2027年の成人の日が1月11日であること' },
  ],
};
