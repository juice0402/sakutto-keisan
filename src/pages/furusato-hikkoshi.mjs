// ふるさと納税で引っ越したら /furusato/hikkoshi/（12/1。10/23 の検索候補の調べ「ふるさと納税 引っ越し」「住所変更」）
// 引っ越しの日と手続き（申請書を出したあと・これから出す・確定申告）から、住民税が減る市区町村と、変更の届け出が要るか・期限
// 計算は src/lib/furusato-hikkoshi.mjs、動きは src/client/furusato-hikkoshi.js、出典は src/data/furusato.mjs の FURUSATO_TETSUZUKI_SOURCES
// 使わない言葉（お得・還元・節税など）は scripts/verify-dist.mjs が見張る
import { toolBySlug } from '../tools.mjs';
import { page, section, faqHtml, faqLd, esc } from '../layout.mjs';
import { relatedHtml, toolLd, themeOf, memoHtml } from '../parts.mjs';
import { dateField } from '../fields.mjs';
import { FURUSATO_TETSUZUKI_SOURCES } from '../data/furusato.mjs';
import { hikkoshiPlan } from '../lib/furusato-hikkoshi.mjs';
import { weekdayOf } from '../lib/hizuke.mjs';
import { TETSUZUKI_YEAR } from '../furusato-year.mjs';
import { stair, zBox, zCal } from '../zukai.mjs';

const YEAR = TETSUZUKI_YEAR; // 本文の例の寄付の年（src/pages/furusato-tetsuzuki.mjs と同じ）
const jaDate = (s) => `${Number(s.slice(0, 4))}年${Number(s.slice(5, 7))}月${Number(s.slice(8))}日`;
const d = (y, m, dd) => ({ y, m, d: dd });
const reiwa = (y) => y - 2018;

// 使う場面の例（tests/furusato-hikkoshi.test.mjs）
export const HK_EX = {
  dec: hikkoshiPlan({ move: d(YEAR, 12, 20), how: 'mae', today: d(YEAR, 12, 1) }),
  jan: hikkoshiPlan({ move: d(YEAR + 1, 1, 5), how: 'mae', today: d(YEAR, 12, 1) }),
  ato: hikkoshiPlan({ move: d(YEAR + 1, 1, 3), how: 'ato', today: d(YEAR + 1, 1, 6) }),
};
const JAN10 = d(YEAR + 1, 1, 10);

// 出典：住民税の1月1日と、変更の届け出（手続きの出典のうち、引っ越しにかかわるもの）
const HK_SRC = ['総務省「個人住民税」', '横浜市', '川崎市', '北九州市', '佐野市', '総務省「ワンストップ特例を申請する皆様へ」'];
const SOURCES = `<ul class="src-list">${FURUSATO_TETSUZUKI_SOURCES.filter((s) => HK_SRC.some((k) => s.name.startsWith(k))).map(
  (s) => `<li><a href="${s.url}" rel="noopener">${esc(s.name)}</a>（${esc(s.what)}、${jaDate(s.checked)}に確認）</li>`,
).join('')}</ul>
<p>個人で作っているツールで、税理士の監修ではありません。結果は目安です。最後は住民税の決定通知書か、寄付先と住んでいる市区町村で確かめてください。</p>`;

const ZUKAI = stair(
  zCal(`${YEAR}年12月`, 20, '引っ越し'),
  { b: '1月1日に', small: '新しい住所にいる' },
  zBox('住民税が減る', '新しい市区町村', true),
  [
    '住民税が減る市区町村 ＝ 寄付した翌年の1月1日に住んでいる所',
    '変更の届け出 ＝ 申請書を出したあと、翌年1月1日までに引っ越したとき',
    `例：${YEAR}年12月20日に引っ越したら、${YEAR + 1}年1月10日（${weekdayOf(JAN10)}）までに寄付先へ変更届出書を出します。`,
  ],
);

const FAQS = [
  {
    q: '同じ市区町村の中で引っ越したら？',
    a: '<p>住所が変わるので、申請書を出したあとなら変更届出書の対象です。住民税が減る市区町村は変わりません。</p>',
  },
  {
    q: '1月10日に間に合わなかったら？',
    a: '<p>ワンストップ特例は使えなくなります。確定申告で寄付を申告すれば、控除を受けられます。</p>',
  },
  {
    q: '変更届出書はどこでもらえますか？',
    a: '<p>寄付先の自治体のページや、寄付のときに届く書類にあります。出す先は、申請書を出した寄付先です。</p>',
  },
  {
    q: '名前が変わったときも届け出が要りますか？',
    a: '<p>要ります。寄付した翌年の1月1日までに名前や住所が変わったら、1月10日までに出します。</p>',
  },
  {
    q: '引っ越したら、上限は変わりますか？',
    a: '<p>上限は所得と家族で決まるので、引っ越しだけでは変わりません。減る住民税の市区町村が変わるだけです。</p>',
  },
  {
    q: 'ちゃんと控除されたか、どこで見ますか？',
    a: '<p>翌年6月ごろに、1月1日に住んでいた市区町村から届く住民税の決定通知書で見ます。</p>',
  },
];

export default function render() {
  const tool = toolBySlug('furusato-hikkoshi');
  const path = '/furusato/hikkoshi/';
  const body = `
<h1>${tool.name}</h1>
<p class="lead">引っ越しの日から、要る届け出を出します。</p>

<div class="calc" id="calc">
  <div class="box-rows">
    ${dateField('move', '引っ越しの日', '住民票を移す日。予定の日でもよい')}
    <div class="tiles" role="group" aria-label="手続き">
      <button type="button" class="tile tile-word" data-how="mae" aria-pressed="true"><b>申請ずみ</b><small>ワンストップ</small></button>
      <button type="button" class="tile tile-word" data-how="ato" aria-pressed="false"><b>これから</b><small>申請書を出す</small></button>
      <button type="button" class="tile tile-word" data-how="kakutei" aria-pressed="false"><b>確定申告</b><small>医療費控除など</small></button>
    </div>
  </div>
  <div class="doc" aria-live="polite">
    <p class="doc-title">引っ越しの手続き</p>
    <button type="button" class="clear-btn doc-clear" id="clear">クリア</button>
    <p class="doc-sum"><span class="doc-sum-k" id="r-cap">変更の届け出</span><span class="doc-sum-v"><b id="r-num">？</b></span></p>
    <p class="doc-info"><span id="r-year"></span><span id="r-left"></span></p>
    <div class="hk-line" aria-hidden="true">
      <p class="hk-box" id="hk-old">前の住所</p>
      <p class="hk-move" id="hk-move">引っ越し</p>
      <p class="hk-box" id="hk-new">新しい住所</p>
    </div>
    <table class="doc-table os-table"><tbody>
      <tr><td>住民税が減る</td><td id="d-v-0">—</td></tr>
      <tr><td id="d-k-1">期限</td><td id="d-v-1">—</td></tr>
    </tbody></table>
    <p class="doc-foot"><span id="r-foot">引っ越しの日を入れてください</span></p>
  </div>
  <p class="tag-note" id="r-note" hidden></p>
  <div class="calc-tools"><a class="tool-btn tool-link span-2" href="/furusato/onestop/">ワンストップ特例の申請</a><a class="tool-btn tool-link" href="/furusato/shimekiri/">締め切り</a></div>
  ${memoHtml(tool, false)}
  <noscript><p class="tag-note is-error">このツールを使うには、JavaScriptを有効にしてください。</p></noscript>
</div>

${section('formula', '決まりのしくみ', ZUKAI)}

${section(
  'days',
  '引っ越しの日と手続き',
  `<div class="tbl-wrap"><table class="tbl-text">
<thead><tr><th>引っ越しの日</th><th>住民税が減る所と、届け出</th></tr></thead>
<tbody>
<tr><td class="nw">${YEAR}年12月31日まで</td><td>新しい住所の市区町村。申請書を出したあとなら、${YEAR + 1}年1月10日までに変更届出書</td></tr>
<tr><td class="nw">${YEAR + 1}年1月1日</td><td>新しい住所の市区町村。1月1日にはもう新しい住所にいるので、申請書を出したあとなら届け出が要ります</td></tr>
<tr><td class="nw">${YEAR + 1}年1月2日から</td><td>前の住所の市区町村。変更の届け出は要りません</td></tr>
</tbody>
</table></div>
<p>表は${YEAR}年の寄付の場合です。住民税は、1月1日に住所のある市区町村がかけるしくみです。だから${YEAR}年の寄付で減る令和${reiwa(YEAR) + 1}年度の住民税は、${YEAR + 1}年1月1日に住んでいる市区町村が計算します。ワンストップ特例では、寄付先の自治体が申請書の住所の市区町村へ知らせるので、その住所が1月1日の住所とちがうと届きません。</p>
<p>確定申告で控除を受ける人は、変更届出書は要りません。引っ越したあとの住所で税務署に申告します。</p>`,
)}

${section(
  'scenes',
  '使う場面の例',
  `<p>${YEAR}年11月にワンストップ特例の申請書を出し、12月20日に引っ越すとき。1月1日には新しい住所にいるので、住民税が減るのは${HK_EX.dec.city === 'new' ? '新しい住所の' : '前の住所の'}市区町村です。申請書を出した寄付先ごとに、${YEAR + 1}年1月10日までに変更届出書を出します。上の欄に12月20日を入れると、期限まで${HK_EX.dec.days}日と出ます。</p>
<p>年明けの${YEAR + 1}年1月5日に引っ越すとき。1月1日はまだ前の住所なので、${YEAR}年の寄付で減るのは前の住所の住民税で、届け出は${HK_EX.jan.needs ? '要ります' : '要りません'}。新しい住所で受ける控除は、${YEAR + 1}年の寄付からです。</p>
<p>1月3日に引っ越してから、1月6日に申請書を書くとき。申請書の住所は1月1日の住所なので、${HK_EX.ato.write === 'old' ? '前の住所' : '新しい住所'}を書きます。届け出は要りません。</p>`,
)}

${section(
  'mistakes',
  'まちがえやすいところ',
  `<h3>年明けに引っ越して、新しい住所で減ると思う</h3>
<p>1月2日からあとの引っ越しなら、その前の年の寄付で減るのは前の住所の住民税です。6月に新しい住所の決定通知書を見ても、前の年の寄付の控除はのっていません。</p>
<h3>変更届出書を、寄付先の1つにだけ出す</h3>
<p>届け出は、申請書を出した寄付先ごとに出します。3つの自治体に申請していたら、3通です。</p>
<h3>確定申告をするのに、変更届出書も出す</h3>
<p>確定申告をすると、ワンストップ特例の申請はぜんぶ使われません。届け出は要らず、新しい住所で申告すれば足ります。</p>`,
)}

${section('faq', 'よくある質問', faqHtml(FAQS))}

${section('sources', '出典', SOURCES)}

${relatedHtml(tool)}
`;
  const html = page({
    path,
    title: 'ふるさと納税で引っ越したら｜住所変更の届け出と住民税が減る市区町村',
    description: `ふるさと納税のあとに引っ越したとき、住民税が減る市区町村と、寄付先への住所変更の届け出が要るかを出します。寄付した翌年の1月1日までに引っ越したら、1月10日までに変更届出書を出します。`,
    breadcrumbs: [
      { name: 'ホーム', path: '/' },
      { name: toolBySlug('furusato').name, path: '/furusato/' },
      { name: tool.name, path },
    ],
    jsonLd: [toolLd(tool, 'ふるさと納税のあとに引っ越したとき、引っ越しの日と手続きから、住民税が減る市区町村と、寄付先への変更の届け出が要るか・期限を出すツール。'), faqLd(FAQS)],
    theme: themeOf(tool),
    ogImage: `/og/${tool.slug}.png`,
    scripts: ['furusato-hikkoshi.js'],
    body,
  });
  return { path, html, sitemap: true, updated: tool.updated };
}
