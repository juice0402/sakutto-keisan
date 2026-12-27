// ふるさと納税のページの年（ビルドした日の日本時間で決める。毎朝の返礼品の取り直しでビルドされるので、1月1日の朝に入れかわる）
// FURUSATO_TODAY=2027-01-05 のように env で日付を変えて、年が変わったときのページを試せる
import { FURUSATO_YEARS } from './data/furusato.mjs';
import { hikkoshiYear } from './lib/furusato-hikkoshi.mjs';
import { jstToday } from './pages/furusato-calendar.mjs';

const fake = /^(\d{4})-(\d{2})-(\d{2})$/.exec(process.env.FURUSATO_TODAY || '');
export const FURUSATO_TODAY = fake ? { y: Number(fake[1]), m: Number(fake[2]), d: Number(fake[3]) } : jstToday(Date.now());

// 上限の目安・控除上限額・制度の変更点の年：今年（数字がまだない年なら、数字のあるいちばん新しい年）
export const FURUSATO_YEAR = Math.min(FURUSATO_TODAY.y, Math.max(...Object.keys(FURUSATO_YEARS).map(Number)));

// 締め切り・ワンストップ特例・寄付メモ・引っ越しの本文の年：1月10日（申請書の必着）までは前の年の寄付
export const TETSUZUKI_YEAR = hikkoshiYear(FURUSATO_TODAY);
