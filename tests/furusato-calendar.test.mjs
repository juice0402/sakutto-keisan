// ふるさと納税の締め切りのカレンダー /furusato/calendar.ics（#215）：ビルドした日ごとの中身・終わったものは次の年の分・3月15日が土日の年・ics の形
import { test } from 'node:test';
import assert from 'node:assert/strict';
import render, { furusatoIcs, jstToday, FURUSATO_CAL_LINKS, FURUSATO_CAL_PATH } from '../src/pages/furusato-calendar.mjs';

const at = (s) => Date.parse(`${s}+09:00`);
const unfold = (s) => s.replace(/\r\n /g, '').split('\r\n');
const blocks = (s) => unfold(s).join('\n').split('BEGIN:VEVENT').slice(1);
const prop = (b, k) => (b.match(new RegExp(`\\n${k}:([^\\n]*)`)) || [])[1];
// [UID, DTSTART, DTEND] の並び
const events = (when) => blocks(furusatoIcs(at(when))).map((b) => [prop(b, 'UID').replace('@sakutto-keisan.com', ''), prop(b, 'DTSTART;VALUE=DATE'), prop(b, 'DTEND;VALUE=DATE')]);

test('11/18 にビルド：年内の寄付・申請書・確定申告の3つ', () => {
  assert.deepEqual(events('2026-11-18T09:00'), [
    ['furusato-kifu-2026', '20261231', '20270101'],
    ['furusato-onestop-2026', '20270110', '20270111'],
    ['furusato-kakutei-2026', '20270216', '20270316'],
  ]);
});

test('12月31日にビルド：まだ年内の寄付が入る', () => {
  assert.deepEqual(events('2026-12-31T23:00')[0], ['furusato-kifu-2026', '20261231', '20270101']);
});

test('1月5日にビルド：年内の寄付は次の年の分・申請書と確定申告は前の年の寄付の分', () => {
  assert.deepEqual(events('2027-01-05T09:00'), [
    ['furusato-onestop-2026', '20270110', '20270111'],
    ['furusato-kakutei-2026', '20270216', '20270316'],
    ['furusato-kifu-2027', '20271231', '20280101'],
  ]);
});

test('1月11日にビルド：終わった申請書は入らず、次の年の分になる', () => {
  assert.deepEqual(events('2027-01-11T09:00'), [
    ['furusato-kakutei-2026', '20270216', '20270316'],
    ['furusato-kifu-2027', '20271231', '20280101'],
    ['furusato-onestop-2027', '20280110', '20280111'],
  ]);
});

test('3月16日にビルド：終わった確定申告は入らず、次の年の分になる', () => {
  assert.deepEqual(events('2027-03-16T09:00'), [
    ['furusato-kifu-2027', '20271231', '20280101'],
    ['furusato-onestop-2027', '20280110', '20280111'],
    ['furusato-kakutei-2027', '20280216', '20280316'],
  ]);
});

test('3月15日が土日の年：確定申告の終わりは次の月曜（DTEND はその次の日）', () => {
  // 2026-03-15 は日曜 → 3月16日まで
  assert.deepEqual(events('2025-11-18T09:00').at(-1), ['furusato-kakutei-2025', '20260216', '20260317']);
  // 2026-03-16 はまだ間に合う
  assert.deepEqual(events('2026-03-16T12:00')[0], ['furusato-kakutei-2025', '20260216', '20260317']);
  // 2031-03-15 は土曜 → 3月17日まで
  assert.deepEqual(events('2030-11-18T09:00').at(-1), ['furusato-kakutei-2030', '20310216', '20310318']);
});

test('日本時間の日付で決める（UTC ではまだ前の日）', () => {
  assert.deepEqual(jstToday(at('2027-01-11T00:30')), { y: 2027, m: 1, d: 11 });
  assert.equal(events('2027-01-11T00:30')[0][0], 'furusato-kakutei-2026');
});

test('ファイルの形：CRLF だけ・75オクテット・頭の行・題と説明', () => {
  const s = furusatoIcs(at('2026-11-18T09:00'));
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(s.endsWith('END:VCALENDAR\r\n'));
  assert.equal(s.replace(/\r\n/g, '').includes('\n'), false);
  for (const l of s.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75);
  const lines = unfold(s);
  for (const h of ['X-WR-CALNAME:サクッと計算 ふるさと納税の締め切り', 'X-WR-TIMEZONE:Asia/Tokyo', 'REFRESH-INTERVAL;VALUE=DURATION:P1D']) assert.ok(lines.includes(h), h);
  assert.equal(s.includes('VALARM'), false);
  const [k, o, c] = blocks(s);
  assert.equal(prop(k, 'SUMMARY'), 'ふるさと納税：年内の寄付の締め切り');
  assert.equal(prop(o, 'SUMMARY'), 'ふるさと納税：ワンストップ特例の申請書の必着日');
  assert.equal(prop(c, 'SUMMARY'), 'ふるさと納税：確定申告の期間');
  assert.ok(prop(k, 'DESCRIPTION').startsWith('この年の寄付として数えるのは、12月31日までに入金（クレジットカードは決済）したもの。'));
  for (const b of [k, o, c]) {
    assert.ok(prop(b, 'DESCRIPTION').includes('目安です。くわしくは寄付した自治体と国税庁・総務省のページで確かめてください。'));
    assert.ok(prop(b, 'DESCRIPTION').endsWith('\\nhttps://sakutto-keisan.com/furusato/shimekiri/'));
    assert.equal(prop(b, 'URL'), 'https://sakutto-keisan.com/furusato/shimekiri/');
    assert.match(prop(b, 'DTSTAMP'), /^\d{8}T000000Z$/);
  }
  assert.ok(prop(o, 'DESCRIPTION').includes('1月10日までに届くように'));
});

test('中身はビルドの日が変わっても同じ（3つが入れかわらないあいだ）', () => {
  assert.equal(furusatoIcs(at('2026-11-18T09:00')), furusatoIcs(at('2026-12-31T09:00')));
  assert.notEqual(furusatoIcs(at('2026-12-31T09:00')), furusatoIcs(at('2027-01-01T09:00')));
});

test('ページの返り値は { path, raw }・リンクの行', () => {
  const p = render();
  assert.equal(p.path, FURUSATO_CAL_PATH);
  assert.equal(p.html, undefined);
  assert.equal(blocks(p.raw).length, 3);
  assert.ok(FURUSATO_CAL_LINKS.includes('href="webcal://sakutto-keisan.com/furusato/calendar.ics"'));
  assert.ok(FURUSATO_CAL_LINKS.includes('href="https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fsakutto-keisan.com%2Ffurusato%2Fcalendar.ics"'));
  assert.ok(FURUSATO_CAL_LINKS.includes('>iPhone のカレンダーに入れる<'));
  assert.ok(FURUSATO_CAL_LINKS.includes('>Google カレンダーに入れる<'));
});
