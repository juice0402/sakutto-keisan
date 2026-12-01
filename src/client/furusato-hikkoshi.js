import { hikkoshiPlan } from '../lib/furusato-hikkoshi.mjs';
import { parseYmd, weekdayOf } from '../lib/hizuke.mjs';
import { $, focusHints } from './ui.mjs';
import { memoOnly } from './choimemo.mjs';

const memo = memoOnly();

// ふるさと納税で引っ越したら：引っ越しの日と手続きから、住民税が減る市区町村と、変更の届け出が要るか
// 寄付の年は、見た人のブラウザの今日から（1月10日までは前の年の寄付）
let how = 'mae';
const now = new Date();
const TODAY = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
const CITY = { new: '新しい住所の市区町村', old: '前の住所の市区町村' };
const ADDR = { new: '新しい住所', old: '前の住所' };
const jd = (x) => `${x.y}年${x.m}月${x.d}日（${weekdayOf(x)}）`;

function setNote(text = '') {
  $('r-note').hidden = !text;
  $('r-note').textContent = text;
  $('r-note').classList.toggle('is-error', !!text);
}

function update() {
  document.querySelectorAll('.tile[data-how]').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.how === how)));
  const move = parseYmd($('move').value);
  const r = hikkoshiPlan({ move, how, today: TODAY });
  $('f-move').classList.toggle('has-error', r.field === 'move');
  setNote(r.error || '');
  $('r-cap').textContent = how === 'ato' ? '申請書に書く住所' : '変更の届け出';
  if (!r.ok) {
    $('r-num').textContent = '？';
    ['r-year', 'r-left'].forEach((id) => { $(id).textContent = ''; });
    $('hk-move').textContent = '引っ越し';
    $('hk-old').classList.remove('is-on');
    $('hk-new').classList.remove('is-on');
    $('d-v-0').textContent = '—';
    $('d-v-1').textContent = '—';
    $('r-foot').textContent = r.empty ? '引っ越しの日を入れてください' : '';
    memo(null);
    return;
  }
  const big = how === 'ato' ? ADDR[r.write] : r.needs ? '要る' : '要らない';
  $('r-num').textContent = big;
  $('r-year').textContent = `${r.year}年の寄付・赤は${r.jan1.y}年1月1日の住所`;
  $('r-left').textContent = r.needs || how === 'ato' ? (r.days > 0 ? `1月10日まであと${r.days}日` : '1月10日が期限の日') : '';
  $('hk-move').textContent = `${move.m}月${move.d}日`;
  $('hk-old').classList.toggle('is-on', !r.toNew);
  $('hk-new').classList.toggle('is-on', r.toNew);
  $('d-v-0').textContent = CITY[r.city];
  if (how === 'kakutei') {
    $('d-k-1').textContent = '確定申告';
    $('d-v-1').textContent = '引っ越したあとの住所で出す';
    $('r-foot').textContent = '変更届出書は要りません';
  } else if (how === 'ato') {
    $('d-k-1').textContent = '申請書の期限';
    $('d-v-1').textContent = `${jd(r.due)}必着`;
    $('r-foot').textContent = `${r.jan1.y}年1月1日の住所を書きます`;
  } else {
    $('d-k-1').textContent = r.needs ? '期限' : '届け出';
    $('d-v-1').textContent = r.needs ? jd(r.due) : '要りません';
    $('r-foot').textContent = r.needs ? '申請書を出した寄付先ごとに出します' : '1月2日からあとの引っ越しです';
  }
  memo({ q: `${move.y}年${move.m}月${move.d}日に引っ越し`, a: `${$('r-cap').textContent} ${big}・${CITY[r.city]}で住民税が減る` });
}

$('move').addEventListener('input', update);
$('move').addEventListener('change', update);
document.querySelector('.tiles[aria-label="手続き"]').addEventListener('click', (e) => {
  const t = e.target.closest('.tile[data-how]');
  if (!t) return;
  how = t.dataset.how;
  update();
});
$('clear').addEventListener('click', () => {
  $('move').value = '';
  update();
});
focusHints(document.querySelector('.box-rows'));
update();
