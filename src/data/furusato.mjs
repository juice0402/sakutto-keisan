// ふるさと納税の上限の計算に使う、年ごとの税の数字（寄付した年で分ける）
// 2026年の寄付は、令和8年分の所得税と令和9年度の住民税で計算する。2027年の寄付は令和9年分と令和10年度。数字はどれも下の出典で確かめた（確認日は FURUSATO_SOURCES）
// ページの年はビルドした日（日本時間）で決める（src/furusato-year.mjs）。次の年の分は、その年の1月1日より前に足しておく
// 帯の表は [その金額以下, 値] の並び。最後は Infinity

export const FURUSATO_YEARS = {
  2026: {
    year: 2026,
    incomeTaxYear: '令和8年分',
    residentTaxYear: '令和9年度',
    // 給与所得控除：最低保障額69万円に、令和8年分・令和9年度分は5万円を足して74万円。ほかの帯は変わらない
    kyuyoMin: 740000,
    kyuyoBands: [
      [3600000, 0.3, 80000],
      [6600000, 0.2, 440000],
      [8500000, 0.1, 1100000],
      [Infinity, 0, 1950000],
    ],
    round4000: false, // 令和9年度の住民税の表（柏市）は4,000円きざみにしていない
    socialRate: 0.15, // 社会保険料は年収の15%と仮定（大手の早見表と同じ置き方）
    // 所得税の基礎控除（令和8年分。合計所得金額で決まる）
    basicIncomeTax: [
      [4890000, 1040000],
      [6550000, 670000],
      [23500000, 620000],
      [24000000, 480000],
      [24500000, 320000],
      [25000000, 160000],
      [Infinity, 0],
    ],
    // 住民税の基礎控除（変わらない）
    basicResident: [
      [24000000, 430000],
      [24500000, 290000],
      [25000000, 150000],
      [Infinity, 0],
    ],
    // 配偶者控除（配偶者の合計所得62万円以下・70歳未満。本人の合計所得で決まる）
    spouseIncomeTax: [[9000000, 380000], [9500000, 260000], [10000000, 130000], [Infinity, 0]],
    spouseResident: [[9000000, 330000], [9500000, 220000], [10000000, 110000], [Infinity, 0]],
    // 配偶者控除になる配偶者の合計所得の上限（令和8年分・令和9年度から62万円。給与だけなら年収136万円）と、配偶者特別控除の上限（133万円）
    spouseLimit: 620000,
    spouseSpecialMax: 1330000,
    // 配偶者特別控除（配偶者の合計所得の区分ごとに、本人の合計所得 900万円以下・950万円以下・1,000万円以下の額。1,000万円をこえると0）
    // 所得税は国税庁 No.1195 の令和8年分の表。住民税は日の出町の表の額を、名古屋市の令和9年度の62万円の区分に合わせたもの。調整控除の人的控除の差はない（綾川町の令和8年度以降の表）
    spouseSpecialIncomeTax: [
      [950000, [380000, 260000, 130000]],
      [1000000, [360000, 240000, 120000]],
      [1050000, [310000, 210000, 110000]],
      [1100000, [260000, 180000, 90000]],
      [1150000, [210000, 140000, 70000]],
      [1200000, [160000, 110000, 60000]],
      [1250000, [110000, 80000, 40000]],
      [1300000, [60000, 40000, 20000]],
      [1330000, [30000, 20000, 10000]],
    ],
    spouseSpecialResident: [
      [1000000, [330000, 220000, 110000]],
      [1050000, [310000, 210000, 110000]],
      [1100000, [260000, 180000, 90000]],
      [1150000, [210000, 140000, 70000]],
      [1200000, [160000, 110000, 60000]],
      [1250000, [110000, 80000, 40000]],
      [1300000, [60000, 40000, 20000]],
      [1330000, [30000, 20000, 10000]],
    ],
    // 扶養控除（高校生＝16〜18歳の一般、大学生＝19〜22歳の特定）
    koukou: { incomeTax: 380000, resident: 330000 },
    daigaku: { incomeTax: 630000, resident: 450000 },
    // 調整控除の人的控除の差（基礎控除は合計所得2,500万円以下で5万円、配偶者は本人の合計所得で、扶養は一般5万・特定18万）
    diffBasic: [[25000000, 50000], [Infinity, 0]],
    diffSpouse: [[9000000, 50000], [9500000, 40000], [10000000, 20000], [Infinity, 0]],
    diffKoukou: 50000,
    diffDaigaku: 180000,
    // 特例控除の割合を決める人的控除差調整額には、所得税の基礎控除から48万円を引いた額（0円より下は0円）も足す
    basicIncomeTaxBase: 480000,
    // 住民税の所得割がかからない：総所得金額等が 35万円×人数＋10万円（扶養する人がいれば＋32万円）以下
    hikazei: { per: 350000, plus: 100000, family: 320000 },
    // 住民税の特例控除の上限（なし）
    tokureiMax: Infinity,
  },
};

// 2027年の寄付（令和9年分の所得税・令和10年度の住民税）：控除の数字は2026年と同じ（財務省の令和8年度・令和9年度の税制改正の大綱、国税庁 No.1199）
//   給与所得控除の最低保障額の5万円の上乗せは、所得税は令和8年・令和9年、住民税は令和9年度分・令和10年度分。所得税の基礎控除の上乗せも令和9年分まで
// 住民税の特例控除に193万円の上限がつく（道府県民税77万2千円＋市町村民税115万8千円。指定都市は38万6千円＋154万4千円で同じ193万円。令和10年度分から）
FURUSATO_YEARS[2027] = {
  ...FURUSATO_YEARS[2026],
  year: 2027,
  incomeTaxYear: '令和9年分',
  residentTaxYear: '令和10年度',
  tokureiMax: 1930000,
};

// 出典（ページの下に出す。checked は Claude が本文を開いて確かめた日。90日、11〜1月は30日たったらテストで止まる）
export const FURUSATO_SOURCES = [
  { name: '総務省「ふるさと納税の仕組み（税金の控除について）」', url: 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/mechanism/deduction.html', checked: '2026-12-14', what: '控除の計算式' },
  { name: '国税庁「No.1199 基礎控除」', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1199.htm', checked: '2026-12-27', what: '令和8年分・令和9年分の基礎控除' },
  { name: '財務省「令和8年度税制改正の大綱」', url: 'https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2026/20251226taikou.pdf', checked: '2026-12-27', what: '給与所得控除の最低保障額・特例控除の上限' },
  { name: '財務省「令和9年度税制改正の大綱」', url: 'https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2027/20261225taikou.pdf', checked: '2026-12-27', what: '2027年の寄付の控除は変わらない' },
  { name: '渋谷区「令和9年度住民税の税制改正のお知らせ」', url: 'https://www.city.shibuya.tokyo.jp/kurashi/juminzei/zesei/zeisei_kaisei09.html', checked: '2026-12-14', what: '住民税の給与所得控除・基礎控除' },
  { name: '各務原市「税額控除」', url: 'https://www.city.kakamigahara.lg.jp/life/zeikin/1001574/1001580.html', checked: '2026-12-14', what: '調整控除と人的控除差調整額' },
  { name: '練馬区「寄附金税額控除」', url: 'https://www.city.nerima.tokyo.jp/kurashi/zei/jyuminzei/zeigakukojo/kifukinzeigakukojo.html', checked: '2026-12-14', what: '特例控除の割合' },
  { name: '練馬区「住民税が非課税となる方」', url: 'https://www.city.nerima.tokyo.jp/kurashi/zei/jyuminzei/hikazeikijun/juuminzei-hikazei.html', checked: '2026-12-27', what: '所得割がかからない基準' },
];

// 制度の変更点（/furusato/seido/）の出典。確認日の決まりは FURUSATO_SOURCES と同じ。2026年の寄付の控除の見直しは FURUSATO_SOURCES の国税庁・財務省・渋谷区
export const FURUSATO_SEIDO_SOURCES = [
  { name: '総務省「ふるさと納税指定制度における令和元年6月1日以降の指定等について」', url: 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/file/report20190514_02.pdf', checked: '2026-12-14', what: '指定制度・返礼品は3割以下の地場産品' },
  { name: '総務省「令和8年度地方税制改正(案)について」', url: 'https://www.soumu.go.jp/main_content/001047636.pdf', checked: '2026-12-14', what: '特例控除の193万円の上限' },
  { name: '総務省「ふるさと納税について（指定基準に係る告示改正）」', url: 'https://www.soumu.go.jp/main_content/001070694.pdf', checked: '2026-12-14', what: '自治体が使えるお金の割合・指定の取り消し' },
  { name: '財務省「令和8年度税制改正の解説（所得税法等の改正）」', url: 'https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2026/explanation/PDF/p0011-0088.pdf', checked: '2026-12-27', what: '2028年の寄付からの基礎控除と給与所得控除' },
];

// 共働き・夫婦の上限（/furusato/fuufu/）の出典：配偶者控除と配偶者特別控除。確認日の決まりは FURUSATO_SOURCES と同じ
export const FURUSATO_FUUFU_SOURCES = [
  { name: '国税庁「No.1195 配偶者特別控除」', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1195.htm', checked: '2026-12-14', what: '令和8年分の配偶者特別控除の表と62万円' },
  { name: '名古屋市「令和9年度以降適用される市民税・県民税に関する主な税制改正」', url: 'https://www.city.nagoya.jp/kurashi/zeikin/1037356/1011880/1011899/1045304.html', checked: '2026-12-14', what: '住民税の配偶者控除の62万円・配偶者特別控除の範囲' },
  { name: '日の出町「個人住民税の配偶者控除・配偶者特別控除」', url: 'https://www.town.hinode.tokyo.jp/0000000518.html', checked: '2026-12-14', what: '住民税の配偶者特別控除の額' },
  { name: '綾川町「税額控除の種類と控除額（令和8年度以降）」', url: 'https://www.town.ayagawa.lg.jp/docs/2025112600014/', checked: '2026-12-14', what: '調整控除の人的控除の差' },
];

// 手続き（ワンストップ特例・締め切り・寄付メモ）の出典。確認日の決まりは FURUSATO_SOURCES と同じ
export const FURUSATO_TETSUZUKI_SOURCES = [
  { name: '総務省「ふるさと納税の流れ」', url: 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/mechanism/procedure.html', checked: '2026-12-14', what: 'ワンストップ特例の条件と確定申告' },
  { name: '総務省「ふるさと納税ワンストップ特例の取扱いについて」', url: 'https://www.soumu.go.jp/main_content/000362730.pdf', checked: '2026-12-14', what: '寄付ごとの申請・同じ自治体は1つ・特例が使えなくなるとき' },
  { name: '総務省「ワンストップ特例を申請する皆様へ」', url: 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/file/20160818.pdf', checked: '2026-12-14', what: '6つ以上・確定申告・引っ越したとき' },
  { name: '名古屋市「インターネットから寄附をされた方のワンストップ特例申請方法」', url: 'https://www.city.nagoya.jp/shisei/furusatonozei/1003647/1003650.html', checked: '2026-12-14', what: '1月10日必着・オンライン申請・添える書類' },
  { name: '長岡市「ワンストップ特例申請書」', url: 'https://www.city.nagaoka.niigata.jp/furusato/assets/pdf/onestop-01a-240403.pdf', checked: '2026-12-14', what: '申請書に書くこと・変更の届出' },
  { name: '佐野市「佐野市へふるさと納税された方へ（引越し等で変更が生じた場合）」', url: 'https://www.city.sano.lg.jp/soshikiichiran/sougou/seisakuchoseika/gyomuannai/2/sanoshifurusatonouzeisita/23599.html', checked: '2026-12-14', what: '1月2日より後の引っ越し' },
  { name: '函館市「年末年始のふるさと納税について」', url: 'https://www.city.hakodate.hokkaido.jp/assets/files/hometown-tax/20251209_nenmatsunenshi.pdf', checked: '2026-12-14', what: '年内の入金・年末の申請書' },
  { name: '総務省「個人住民税」', url: 'https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/149767_03.html', checked: '2026-12-16', what: '1月1日に住所のある市町村がかける' },
  { name: '横浜市「ワンストップ特例の申請後に住所が変わった場合」', url: 'https://www.city.yokohama.lg.jp/faq/kukyoku/seisaku/seisaku-zaigen/20211022100939956.html', checked: '2026-12-16', what: '翌年1月1日までの変更・1月10日まで・確定申告のとき' },
  { name: '川崎市「ワンストップ特例申請書・変更届書（寄附金税額控除に係る申告特例申請書・変更届書）を御利用の方へ」', url: 'https://www.city.kawasaki.jp/230/page/0000117428.html', checked: '2026-12-22', what: '変更届の対象・1月10日まで・出す先' },
  { name: '北九州市「ワンストップ特例申請書の書き方」', url: 'https://www.city.kitakyushu.lg.jp/files/000949621.pdf', checked: '2026-12-16', what: '1月1日の住所を書く・届け出がないと使えない' },
  { name: '国税庁「No.2020 確定申告」', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2020.htm', checked: '2026-12-14', what: '確定申告の期間' },
];
