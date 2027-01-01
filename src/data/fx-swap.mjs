// スワップポイントの目安に使う数字（各国の中央銀行の政策金利と、参考のレート）
// 毎月1日、予約タスク「サクッと計算 スワップの金利の更新（Claude）」が中央銀行のページで確かめて、変わっていれば直す（日付も）
// ページの表と出典のリンクは、ここから作る

/** 金利を確かめた日 */
export const FX_RATES_CHECKED = '2027-01-01';

/**
 * 政策金利（％）。rate：いまの金利　since：その金利に決めた日（発表の日）　bank：中央銀行の名前　url：出典
 * アメリカは誘導目標の幅のまん中（4.00〜4.25％ → 4.125）、ユーロ圏は預金ファシリティ金利
 * 南アフリカは 10/19 に公式のページが開けなかったので、報道（Reuters など）で確かめた
 * 11/2：カナダ（10/28 利上げ）・トルコ（10/22 利下げ）は公式の発表で確かめた。ほかは 10/19 のあとの会合で据え置き、または会合なし（報道で確かめた）
 * 12/1：イングランド銀行（11/5 利上げ）・オーストラリア（11/3 利上げ）は公式の発表で確かめた。メキシコ（11/5 利下げ）は報道（El Financiero など）で確かめた。南アフリカ（11/19）は据え置き（報道で確かめた）。ほかは 11/2 のあと会合なし
 * 1/1：FRB（12/9）・カナダ（12/9）・ニュージーランド（12/9）・欧州中央銀行（12/17）・日本銀行（12/18）の利上げは公式の発表で確かめた。スイス（12/10）・トルコ（12/10）・メキシコ（12/17）の据え置きは公式、イングランド銀行（12/17）・オーストラリア（12/8）の据え置きは報道で確かめた。南アフリカは 11/19 のあと会合なし
 */
export const POLICY_RATES = {
  JPY: { rate: 1.5, since: '2026-12-18', bank: '日本銀行', url: 'https://www.boj.or.jp/en/mopo/mpmdeci/mpr_2026/k261218a.pdf' },
  USD: { rate: 4.125, since: '2026-12-09', bank: 'FRB', url: 'https://www.federalreserve.gov/monetarypolicy/openmarket.htm' },
  EUR: { rate: 2.75, since: '2026-12-17', bank: '欧州中央銀行', url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html' },
  GBP: { rate: 4, since: '2026-11-05', bank: 'イングランド銀行', url: 'https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/november-2026' },
  AUD: { rate: 4.85, since: '2026-11-03', bank: 'オーストラリア準備銀行', url: 'https://www.rba.gov.au/media-releases/2026/mr-26-30.html' },
  NZD: { rate: 3, since: '2026-12-09', bank: 'ニュージーランド準備銀行', url: 'https://www.rbnz.govt.nz/monetary-policy/about-monetary-policy/the-official-cash-rate' },
  CAD: { rate: 2.75, since: '2026-12-09', bank: 'カナダ銀行', url: 'https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/' },
  CHF: { rate: 0, since: '2025-06-19', bank: 'スイス国立銀行', url: 'https://www.snb.ch/en/the-snb/mandates-goals/statistics/statistics-pub/current_interest_exchange_rates' },
  ZAR: { rate: 7.25, since: '2026-09-23', bank: '南アフリカ準備銀行', url: 'https://www.resbank.co.za/' },
  MXN: { rate: 6.25, since: '2026-11-05', bank: 'メキシコ銀行', url: 'https://www.banxico.org.mx/SieInternet/consultarDirectorioInternetAction.do?sector=18&accion=consultarCuadro&idCuadro=CF101&locale=en' },
  TRY: { rate: 36, since: '2026-10-22', bank: 'トルコ中央銀行', url: 'https://www.tcmb.gov.tr/wps/wcm/connect/en/tcmb+en/main+menu/announcements/press+releases/2026/ano2026-45' },
};

/** 参考のレート（1通貨＝何円）。欧州中央銀行の参照レートから円の通貨ペアを出したもの */
export const FX_SPOT_DATE = '2026-12-31';
export const FX_SPOT_URL = 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html';
// 1ユーロあたり JPY 172.11・USD 1.0585・GBP 0.83300・AUD 1.6330・NZD 1.9824・CAD 1.5278・CHF 0.9209・ZAR 19.1336・MXN 21.2019・TRY 54.8701
export const FX_SPOT = {
  usdjpy: 162.6,
  eurjpy: 172.11,
  gbpjpy: 206.61,
  audjpy: 105.39,
  nzdjpy: 86.82,
  cadjpy: 112.65,
  chfjpy: 186.89,
  zarjpy: 8.995,
  mxnjpy: 8.118,
  tryjpy: 3.137,
};
