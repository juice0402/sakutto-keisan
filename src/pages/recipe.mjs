import { toolBySlug } from '../tools.mjs';
import { page, section, faqHtml, faqLd, icon, absUrl } from '../layout.mjs';
import { relatedHtml, toolLd, themeOf, memoHtml } from '../parts.mjs';
import { RECIPE_UNITS, peopleRatio, scaleRecipe } from '../lib/recipe.mjs';
import { stair, band, zBox } from '../zukai.mjs';
import { ENBUN_SPOON } from '../data/enbun.mjs';

const tool = toolBySlug('recipe');
const path = '/recipe/';
const MAX = 20; // 材料は最初5つ、「＋材料を追加」で20まで
const FIRST = 5;
// 入力欄のうすい例（どの行にも入れて見た目をそろえる）[材料, 分量, 単位]。単位は最初からこの単位にしておく
const RECIPE_EXAMPLES = [
  ['鶏もも肉', '300', 'g'], ['玉ねぎ', '1', '個'], ['しょうゆ', '2', '大さじ'], ['砂糖', '1', '大さじ'], ['水', '200', 'ml'],
  ['にんじん', '1', '本'], ['酒', '1', '大さじ'], ['みりん', '1', '大さじ'], ['しょうが', '1', '片'], ['塩', '0.5', '小さじ'],
  ['じゃがいも', '2', '個'], ['豚こま肉', '200', 'g'], ['牛乳', '1', 'カップ'], ['お米', '2', '合'], ['卵', '2', '個'],
  ['ベーコン', '50', 'g'], ['ピーマン', '2', '個'], ['白ワイン', '1', '大さじ'], ['バター', '10', 'g'], ['豆腐', '1', '丁'],
];

// 印刷（#230）：作る分量のメモだけを A4 1枚に。形は清掃の作業時間（#197・seisou-jikan.mjs）と現場手帳（genba.mjs）。このページだけの CSS（site.css に書くと全ページに残る）
// 「印刷する」が出ているときだけ、メモの段を3つに分ける。どこで作ったかの1行は紙のいちばん下（position:fixed は下まで読み進めてから印刷すると紙に出ないので、メモの台を紙の高さにのばして下に置く）
// 材料20こでも1枚に収まるよう、印刷のときだけ行を詰める（字は12px より小さくしない）。ちぎったメモの紙とテープの絵は印刷に出さず、白い紙に黒い字
export const PRINT_CSS = [
  '.cm-add:has(#rc-print:not([hidden])){grid-template-columns:repeat(3,1fr)}', // 画面：「印刷する」が出たら段を3つに
  '.rc-made{display:none}', // 画面：どこで作ったかの1行は印刷のときだけ
  '@media print{@page{size:A4;margin:14mm}',
  '.site-header,.site-footer,.crumbs,.pc-right,.pc-left>:not(.calc),main>:not(.pc-left):not(.calc),.calc>:not(.dish-stage),.calc::before,.dish-stage>:not(.memo):not(.rc-made){display:none!important}',
  'main.wrap{max-width:none;padding:0}',
  '.calc{margin:0;padding:0;border:0}',
  '.dish-stage{display:flex;flex-direction:column;min-height:260mm;margin:0}',
  '.memo{max-width:none;margin:0;padding:0;border:0!important;border-image:none!important;box-shadow:none;background:#fff!important;color:#000}',
  '.memo::before{display:none}',
  '.memo-title{font-size:18px;margin-bottom:6px!important}',
  '.memo-row{padding:5px 2px;border-bottom:1px solid #000}',
  '.memo-name{font-size:15px}',
  '.memo-amt{font-size:18px;color:#000}',
  '.memo-sub{font-size:12px;color:#000}',
  '.memo-approx{font-size:12px}',
  '.rc-made{display:block;margin:auto 0 0;padding-top:12px;font-size:10px;color:#000;text-align:center}}',
].join('');

// 図解（#81）：メモの式（2人分の鶏もも肉300gを3人分に）と、3人分の450gを1人分ずつに分けた帯。数字は tests/zukai-seikatsu.test.mjs
const ZR = peopleRatio(2, 3).ratio;
const [ZC] = scaleRecipe([{ name: '鶏もも肉', amount: 300, unit: 'g' }], ZR);
const [ZONE] = scaleRecipe([{ name: '鶏もも肉', amount: 300, unit: 'g' }], peopleRatio(2, 1).ratio);
export const Z_RECIPE = { ratio: ZR, to: ZC.to, one: ZONE.to };
const ZUKAI = stair(zBox('2人分の鶏もも肉', '300g'), { b: `×${ZR}`, small: '3人分 ÷ 2人分' }, zBox('3人分', ZC.to, true), ['倍率 ＝ 作る人数 ÷ レシピの人数', '作る分量 ＝ レシピの分量 × 倍率', `例：2人分を3人分にするなら${ZR}倍。鶏もも肉300g → ${ZC.to}。`]);
const BAND = band({ head: `3人分 ${ZC.to}`, parts: [1, 2, 3].map((n) => ({ w: n === 3 ? 33.34 : 33.33, kind: n === 2 ? 'alt' : 'pay', text: ZONE.to })), ans: `1人分は ${ZONE.to} → 3人分は <b>${ZC.to}</b>`, label: `3人分の鶏もも肉${ZC.to}の帯を、1人分${ZONE.to}ずつ3つに分けた図` });

const numInput = (id, placeholder, extra = '') =>
  `<input id="${id}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" placeholder="${placeholder}"${extra}>`;

// 人数：大きな −／＋ と、名前を中に書いたまん中の欄（ほかの欄と左右のはしをそろえる）
const stepper = (id, label, value, who) => `<div class="stepper box-stepper">
  <button type="button" class="step-btn" id="${id}-minus" aria-label="${who}を1人へらす">${icon('<path d="M5 12h14"/>')}</button>
  <div class="field box-field" id="f-${id}"><label for="${id}">${label}</label><div class="input">${numInput(id, value, ` value="${value}"`)}<span class="unit">人分</span></div></div>
  <button type="button" class="step-btn" id="${id}-plus" aria-label="${who}を1人ふやす">${icon('<path d="M5 12h14M12 5v14"/>')}</button>
</div>`;

// 材料の行：名前（文字）と分量（数字＋単位）
const row = ([name, amount, unit], i) => {
  const n = i + 1;
  return `<div class="ing" id="row-${n}"${i >= FIRST ? ' hidden' : ''}>
  <div class="pair" role="group" aria-label="材料${n}">
    <div class="field"><label class="sr-only" for="name-${n}">材料${n}の名前</label><div class="input input-name"><input id="name-${n}" type="text" inputmode="text" autocomplete="off" enterkeyhint="next" maxlength="20" placeholder="${name}"></div></div>
    <div class="field" id="f-amt-${n}"><label class="sr-only" for="amt-${n}">材料${n}の分量</label><div class="input input-sel">${numInput(`amt-${n}`, amount)}<select id="unit-${n}" class="unit-select" aria-label="材料${n}の単位">${RECIPE_UNITS.map((u) => `<option value="${u}"${u === unit ? ' selected' : ''}>${u}</option>`).join('')}</select></div></div>
  </div>
  <p class="ing-out" id="out-${n}" aria-hidden="true"></p>
</div>`;
};

const toolBtn = (id, label, toggle = true) =>
  `<button type="button" class="tool-btn" id="${id}"${toggle ? ' aria-pressed="false"' : ''}><span>${label}</span></button>`;

const FAQS = [
  {
    q: '調味料も人数分そのままかけ算していいですか？',
    a: '<p>基本はそのままで大丈夫です。煮物は味が濃くなりやすいので、少なめに入れて味をみてください。</p>',
  },
  {
    q: '2人分のレシピを1人分にするには？',
    a: '<p>分量をすべて半分の0.5倍にします。大さじ1なら大さじ½です。</p>',
  },
  {
    q: '大さじ1・小さじ1・1カップは何mlですか？',
    a: '<p>大さじ1＝15ml、小さじ1＝5ml、1カップ＝200mlです。</p>',
  },
  {
    q: '「1と½個」のような半端な数になったら？',
    a: '<p>だいたいの量で大丈夫です。「約」は近い量に丸めた目安です。</p>',
  },
  {
    q: '加熱時間も人数に合わせて変えますか？',
    a: '<p>変えません。量が多いと時間がかかるので、様子を見て調整してください。</p>',
  },
  {
    q: 'レシピサイトや写真から入力できますか？',
    a: '<p>できます。「レシピの文字・写真から入力」から、写真をえらぶか文字を貼り付けてください。写真は送信しません。</p>',
  },
];

export default function render() {
  const body = `
<h1>${tool.name}</h1>
<p class="lead">レシピの分量を、人数に合わせて直します。</p>

<div class="calc" id="calc">
  <div class="people">
    ${stepper('from', 'レシピ', 2, 'レシピの人数')}
    ${stepper('to', 'つくる', 4, '作る人数')}
    <div class="match" id="match" hidden>
      <div class="field">
        <label for="base">どの材料に合わせる？</label>
        <select id="base" class="big-select"></select>
      </div>
      <div class="field" id="f-have">
        <label for="have">手元にある量</label>
        <div class="input">${numInput('have', '450')}<span class="unit" id="have-unit">g</span></div>
      </div>
    </div>
  </div>

  <button type="button" class="wide-btn" id="to-paste" aria-pressed="false" aria-controls="paste">レシピの文字・写真から入力</button>
  <div class="paste" id="paste" hidden>
    <label class="wide-btn photo-btn" for="photo" id="photo-btn"><span>写真・スクショから読み取る</span></label>
    <input type="file" id="photo" accept="image/*" class="sr-only">
    <p class="paste-help">写真は送信せず、端末の中で読み取ります。</p>
    <div class="crop" id="crop" hidden>
      <p class="crop-help">四すみの丸で材料のところを囲んでください</p>
      <div class="crop-stage"><div class="crop-frame"><img id="crop-img" alt="えらんだ写真" draggable="false"><div class="crop-box" id="crop-box"><span class="crop-h" data-h="nw"></span><span class="crop-h" data-h="ne"></span><span class="crop-h" data-h="sw"></span><span class="crop-h" data-h="se"></span></div></div></div>
      <button type="button" class="wide-btn is-main" id="crop-go">この範囲を読み取る</button>
    </div>
    <div class="ocr-status" id="ocr-status" role="status" hidden><p id="ocr-text"></p><div class="ocr-bar" aria-hidden="true"><span id="ocr-fill"></span></div></div>
    <label for="paste-text">または、レシピの材料の文字を貼り付け</label>
    <textarea id="paste-text" rows="7" maxlength="3000" autocomplete="off" placeholder="材料（2人分）&#10;鶏もも肉 300g&#10;玉ねぎ 1個&#10;しょうゆ 大さじ2"></textarea>
    <p class="paste-help">読み取った文字は直してから入れてください</p>
    <button type="button" class="wide-btn is-main" id="paste-go">材料に入れる</button>
  </div>
  <p class="paste-msg" id="paste-msg" hidden></p>
  <div class="cols cols-ing"><span aria-hidden="true">材料</span><span class="cols-r"><span aria-hidden="true">レシピの分量</span><button type="button" class="clear-btn" id="clear">クリア</button></span></div>
  ${RECIPE_EXAMPLES.slice(0, MAX).map(row).join('\n')}

  <div class="dish-stage" aria-live="polite">
    <div class="plates" id="plates" aria-hidden="true"></div>
    <p class="ratio" id="ratio"></p>
    <div class="memo is-empty" id="memo">
      <p class="memo-title" id="memo-title">4人分の材料</p>
      <ul class="memo-list" id="memo-list"></ul>
      <p class="memo-empty" id="memo-empty">材料を入れると、ここに出ます</p>
    </div>
    <p class="tag-note" id="r-note" hidden></p>
    <p class="rc-made">サクッと計算 レシピの人数換算　${absUrl(path)}</p>
  </div>

  <div class="calc-tools">
    ${toolBtn('to-add', '＋材料を追加', false)}
    ${toolBtn('to-match', '手元の量から')}
    ${toolBtn('to-copy', '結果をコピー', false)}
  </div>
  ${memoHtml(tool, true, '<button type="button" class="tool-btn" id="rc-print" hidden>印刷する</button>')}
  <noscript><p class="tag-note is-error">このツールを使うには、JavaScriptを有効にしてください。</p></noscript>
</div>

${section(
  'formula',
  '計算式',
  `${ZUKAI}
<p>材料はどれも同じ割合でふやしたりへらしたりするので、作る人数をレシピの人数で割った倍率を、すべての分量にかけます。手元の量に合わせるときは、その材料の手元の量をレシピの量で割った数が倍率です。例：4人分のレシピの水800mlを3人分にするなら、0.75倍で600mlです。</p>
<ul>
<li>大さじ½未満は小さじに、小さじ¼未満は「少々」に直します</li>
<li>半端な量は¼・½などに丸めて「約」をつけます</li>
</ul>`,
)}

${section(
  'examples',
  '計算例',
  `${BAND}<div class="tbl-wrap"><table>
<thead><tr><th>材料</th><th class="num">2人分</th><th class="num">3人分</th></tr></thead>
<tbody>
<tr><td>鶏もも肉</td><td class="num">300g</td><td class="num">450g</td></tr>
<tr><td>玉ねぎ</td><td class="num">1個</td><td class="num">1と½個</td></tr>
<tr><td>しょうゆ</td><td class="num">大さじ2</td><td class="num">大さじ3</td></tr>
<tr><td>砂糖</td><td class="num">大さじ1</td><td class="num">大さじ1と½</td></tr>
<tr><td>水</td><td class="num">200ml</td><td class="num">300ml</td></tr>
</tbody>
</table></div>
<div class="tbl-wrap"><table>
<thead><tr><th>材料</th><th class="num">4人分</th><th class="num">1人分</th></tr></thead>
<tbody>
<tr><td>しょうゆ</td><td class="num">大さじ2</td><td class="num">大さじ½</td></tr>
<tr><td>酒</td><td class="num">大さじ1</td><td class="num">小さじ¾</td></tr>
<tr><td>卵</td><td class="num">3個</td><td class="num">¾個</td></tr>
</tbody>
</table></div>`,
)}

${section(
  'measure',
  '計量の目安',
  `<div class="tbl-wrap"><table>
<thead><tr><th>はかり</th><th class="num">ml</th><th>ほかの言い方</th></tr></thead>
<tbody>
<tr><td>大さじ1</td><td class="num">15ml</td><td>小さじ3</td></tr>
<tr><td>小さじ1</td><td class="num">5ml</td><td>大さじ⅓</td></tr>
<tr><td>1カップ</td><td class="num">200ml</td><td>大さじ13と⅓</td></tr>
<tr><td>お米1合</td><td class="num">180ml</td><td>白米で約150g</td></tr>
</tbody>
</table></div>`,
)}

${section(
  'scenes',
  '使う場面の例',
  `<p>2人分のレシピで5人分作るときは2.5倍です。豚こま肉200gは500g、しょうゆ大さじ1と½は大さじ3と¾になります。</p>
<p>鶏もも肉300gで2人分のレシピなのに、手元に360gあるとき。「手元の量から」で鶏もも肉に合わせると1.2倍で、水200mlは240ml、玉ねぎ1個は約1と¼個です。</p>
<p>お米3合のレシピを半分の量で作るときは、1と½合です。重さにすると約225gです。</p>`,
)}

${section(
  'mistakes',
  'まちがえやすいところ',
  `<h3>大さじ1は15gとはかぎりません</h3>
<p>大さじ1は15mlで、重さは材料でちがいます。<a href="${ENBUN_SPOON.url}">${ENBUN_SPOON.src}</a>のページでは、食塩は大さじ1が${ENBUN_SPOON.tbsp}gです。レシピの「塩15g」を大さじ1で量ると、${ENBUN_SPOON.tbsp - 15}g多くなります。塩の重さとスプーンの表は、<a href="/enbun-noudo/">塩分濃度の計算</a>にあります。</p>
<h3>料理の1カップと、お米の1合はちがいます</h3>
<p>料理の1カップは200ml、お米の1合は180mlです。お米を量る1合のカップで牛乳1カップを量ると、20ml少なくなります。</p>`,
)}

${section('faq', 'よくある質問', faqHtml(FAQS))}

${relatedHtml(tool)}
`;

  const html = page({
    path,
    title: 'レシピの人数換算｜材料の分量を何人分にも計算',
    description:
      '2人分のレシピを3人分や4人分にするときの材料の分量を計算します。2人分を3人分にするなら1.5倍で、鶏もも肉300gは450gです。大さじ・小さじ・カップにも対応し、レシピの写真から材料をまとめて入れられます。',
    breadcrumbs: [
      { name: 'ホーム', path: '/' },
      { name: tool.name, path },
    ],
    jsonLd: [toolLd(tool, 'レシピの人数と作る人数から、材料の分量を計算するツール。大さじ・小さじ・カップ・個の換算にも対応。'), faqLd(FAQS)],
    theme: themeOf(tool),
    ogImage: `/og/${tool.slug}.png`,
    scripts: ['recipe.js'],
    css: PRINT_CSS,
    body,
  });
  return { path, html, sitemap: true, updated: tool.updated };
}
