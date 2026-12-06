// ふるさと納税のあとの引っ越し（ブラウザとテストの両方で使う。DOM は触らない）
// 決まりの出典は src/data/furusato.mjs の FURUSATO_TETSUZUKI_SOURCES（総務省・横浜市・川崎市・北九州市・佐野市）
//   住民税は、1月1日に住所のある市区町村がかける。寄付した年の翌年1月1日の住所の市区町村で、翌年度の住民税が減る
//   ワンストップ特例の申請のあと、寄付した翌年の1月1日までに住所が変わったら、翌年1月10日までに変更届出書を寄付先に出す
//   申請書の住所は、寄付した翌年の1月1日の住所を書く。届け出がないと特例は使えず、確定申告で控除を受ける
//   確定申告では、変更後の住所で税務署に出す（変更届出書は要らない）
import { dayNum } from './hizuke.mjs';

export const HK_HOWS = ['mae', 'ato', 'kakutei']; // 申請書を出したあとに引っ越した・これから出す・確定申告

/** 今日から見た寄付の年（1月10日までは前の年の寄付の手続き） */
export const hikkoshiYear = (today) => (dayNum(today) <= dayNum({ y: today.y, m: 1, d: 10 }) ? today.y - 1 : today.y);

/**
 * 引っ越しの日と手続きから、住民税が減る市区町村と、変更の届け出が要るか
 * @param {{ move:{y,m,d}|null, how:'mae'|'ato'|'kakutei', today:{y,m,d} }} p
 */
export function hikkoshiPlan({ move, how, today }) {
  if (!move) return { ok: false, empty: true };
  const year = hikkoshiYear(today);
  if (move.y < year - 1 || move.y > year + 1) return { ok: false, error: `引っ越しの日は${year - 1}年から${year + 1}年の間で入れてください。`, field: 'move' };
  const jan1 = { y: year + 1, m: 1, d: 1 };
  const due = { y: year + 1, m: 1, d: 10 };
  const toNew = dayNum(move) <= dayNum(jan1); // 1月1日に新しい住所にいる
  const days = dayNum(due) - dayNum(today);
  const needs = how === 'mae' && toNew;
  return {
    ok: true,
    year,
    jan1,
    due,
    days,
    toNew,
    city: toNew ? 'new' : 'old', // 住民税が減る市区町村
    needs, // 変更届出書が要る
    write: how === 'ato' ? (toNew ? 'new' : 'old') : '', // これから出す申請書に書く住所
  };
}
