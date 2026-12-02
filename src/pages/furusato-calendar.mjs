// /furusato/calendar.ics：ふるさと納税の締め切りのカレンダー（#215。site-principles の「呼び戻せる入口」・連絡板 C-016 の②）
// 中身は src/lib/furusato-tetsuzuki.mjs の furusatoDeadlines・kakuteiEnd で出す日だけ（ここで日付を書かない）。ビルドした日（日本時間）から見て、これから来る3つ
//   年内の寄付の締め切り（12月31日）・ワンストップ特例の申請書の必着日（翌年1月10日）・確定申告の期間（翌年2月16日〜kakuteiEnd）。終わったものは次の年の分になる
// UID は furusato-<key>-<寄付の年>、DTSTAMP は出典の確認日の新しいものから作るので、ビルドのたびには変わらない。通知（VALARM）は入れない（使う人のカレンダーの設定にまかせる）
// 寄付メモや上限の数字は入れない。リンクは /furusato/ と /furusato/shimekiri/ の FURUSATO_CAL_LINKS。Content-Type は public/_headers
import { SITE } from '../site.mjs';
import { FURUSATO_TETSUZUKI_SOURCES } from '../data/furusato.mjs';
import { furusatoDeadlines } from '../lib/furusato-tetsuzuki.mjs';
import { dayNum, dateOfDay, ymdValue } from '../lib/hizuke.mjs';
import { icsCalendar, icsEscape, icsDate } from '../lib/ics.mjs';

export const FURUSATO_CAL_PATH = '/furusato/calendar.ics';
const HOST = new URL(SITE.url).host;
const WEBCAL = `webcal://${HOST}${FURUSATO_CAL_PATH}`;
// /furusato/ と /furusato/shimekiri/ の本文の1行
export const FURUSATO_CAL_LINKS = `<p>寄付と申請の締め切りを、<a href="${WEBCAL}">iPhone のカレンダーに入れる</a>か<a href="https://calendar.google.com/calendar/render?cid=${encodeURIComponent(WEBCAL)}">Google カレンダーに入れる</a>と、次の年の分も入ります。</p>`;

const SHIMEKIRI_URL = `${SITE.url}/furusato/shimekiri/`;
const COMMON = '目安です。くわしくは寄付した自治体と国税庁・総務省のページで確かめてください。';
const TEXT = {
  kifu: { summary: 'ふるさと納税：年内の寄付の締め切り', text: 'この年の寄付として数えるのは、12月31日までに入金（クレジットカードは決済）したもの。自治体や払い方で受付の終わりが早いことがあります。' },
  onestop: { summary: 'ふるさと納税：ワンストップ特例の申請書の必着日', text: '寄付した翌年の1月10日までに届くように出します（土日でも同じ）。' },
  kakutei: { summary: 'ふるさと納税：確定申告の期間', text: '寄付した翌年の2月16日から3月15日まで（3月15日が土日のときは次の月曜まで）に、寄付の受領証明書をつけて申告します。' },
};
// DTSTAMP：出典の確認日のいちばん新しい日
const STAMP = `${icsDate(FURUSATO_TETSUZUKI_SOURCES.map((s) => s.checked).sort().at(-1))}T000000Z`;
const ymd = (d) => icsDate(ymdValue(d));

// nowMs の日本時間の日付
export function jstToday(nowMs) {
  const d = new Date(nowMs + 9 * 3600000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

function eventLines(e) {
  const { summary, text } = TEXT[e.key];
  const start = e.from || e.date;
  return [
    ['UID', `furusato-${e.key}-${e.forYear}@${HOST}`],
    ['DTSTAMP', STAMP],
    ['DTSTART;VALUE=DATE', ymd(start)],
    ['DTEND;VALUE=DATE', ymd(dateOfDay(dayNum(e.date) + 1))], // 終日：終わりの日の次の日
    ['SUMMARY', icsEscape(summary)],
    ['DESCRIPTION', icsEscape([text, COMMON, SHIMEKIRI_URL].join('\n'))],
    ['URL', SHIMEKIRI_URL],
    ['TRANSP', 'TRANSPARENT'],
  ];
}

// nowMs の時点で入れる3つ（始まりの早い順）
export const furusatoCalendarEvents = (nowMs) =>
  furusatoDeadlines(jstToday(nowMs)).sort((a, b) => dayNum(a.from || a.date) - dayNum(b.from || b.date));

export function furusatoIcs(nowMs = Date.now()) {
  return icsCalendar({
    head: [
      ['PRODID', `-//${HOST}//furusato calendar//JA`],
      ['CALSCALE', 'GREGORIAN'],
      ['METHOD', 'PUBLISH'],
      ['X-WR-CALNAME', icsEscape('サクッと計算 ふるさと納税の締め切り')],
      ['X-WR-CALDESC', icsEscape(`公的なページで確かめた締め切りの目安です。${SHIMEKIRI_URL}`)],
      ['X-WR-TIMEZONE', 'Asia/Tokyo'],
      ['REFRESH-INTERVAL;VALUE=DURATION', 'P1D'],
      ['X-PUBLISHED-TTL', 'P1D'],
    ],
    events: furusatoCalendarEvents(nowMs).map(eventLines),
  });
}

export default function render() {
  return { path: FURUSATO_CAL_PATH, raw: furusatoIcs() };
}
