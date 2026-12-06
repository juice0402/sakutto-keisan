#!/usr/bin/env python3
"""入力の流れの点検（10/21 しょーくん「上から下に、どのフォームに何を入れたらいいか、直感でわかるように」）。
スマホの幅（360・390）で、上の欄から順に入れていき、次のことを確かめる。

- 答えの下の案内が、まだ入れていない欄のうち、いちばん上の欄を名指ししているか（下の CASES の文と同じか）
- 案内が1行に入っているか
- さわっている間だけ出す欄の説明（data-hint）が、出て・1行に入って・離れると消えるか
- Enter で、答えの欄（点線の枠）に入らないか

使い方（Claude の作業環境で。Playwright が要る）:
    python3 -m http.server 8766 --directory dist &   # ビルドした dist を出しておく
    python3 scripts/check-flow.py [http://localhost:8766]
ツールを足したら、下の CASES に「操作と、そのあとに出る案内」を足す。
"""
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766'

# slug: [(操作, 案内の場所, 案内の文)]。最初の行は開いたとき（操作なし）。答えが出たら案内は None（見ない）。日によって変わる案内は文のタプル（どれか）
# 操作：('fill', 欄, 数字) か ('click', セレクタ)
CASES = {
    'waribiki': [
        (None, '#t-save', '元の値段を入れてください'),
        (('fill', '#price', '1980'), '#t-save', '値引きをえらんでください'),
        (('click', '.tile[data-pct="30"]'), None, None),
    ],
    'waribiki-ritsu': [
        (None, '#t-save', '元の値段を入れてください'),
        (('fill', '#price', '2000'), '#t-save', '割引後の値段を入れてください'),
        (('fill', '#sale', '1700'), None, None),
    ],
    'shohizei': [
        (None, '#r-foot', '税抜か税込の値段を入れてください'),
        (('fill', '#net', '1980'), None, None),
    ],
    'percent': [
        (None, '#r-foot', 'もとの数を入れてください'),
        (('fill', '#base', '200'), '#r-foot', '割合かその数を入れてください'),
        (('fill', '#pct', '15'), None, None),
    ],
    'waribiki/30': [
        (None, '#t-save', '元の値段を入れてください'),
        (('fill', '#price', '2000'), None, None),
    ],
    'nissu': [
        (None, '#r-foot', '何日後かおわりの日を入れてください'),
        (('fill', '#days', '100'), None, None),
    ],
    'hensachi': [
        (None, '#r-foot', '偏差値か得点を入れてください'),
        (('fill', '#score', '72'), '#r-foot', '平均点を入れてください'),
        (('fill', '#mean', '60'), '#r-foot', '標準偏差を入れてください'),
        (('fill', '#sd', '12'), None, None),
    ],
    'nenrei': [
        (None, '#r-foot', '生年月日を入れてください'),
        (('fill', '#birth', '1987-06-15'), None, None),
    ],
    'shichigosan': [
        (None, '#r-foot', '生年月日を入れてください'),
        (('fill', '#birth-0', '2023-05-12'), '#r-foot', '男の子か女の子をえらんでください'),
        (('click', '#sex-0 [data-sex="girl"]'), None, None),
        (('click', '#add-kid'), '#r-foot', '2人目の生年月日を入れてください'),
        (('fill', '#birth-1', '2021-06-01'), '#r-foot', '2人目の性別をえらんでください'),
        (('click', '#sex-1 [data-sex="boy"]'), None, None),
    ],
    'yakudoshi': [
        (None, '#r-foot', '生まれた年を入れてください'),
        (('fill', '#year', '1985'), '#r-foot', '男性か女性をえらんでください'),
        (('click', '#f-sex [data-sex="male"]'), None, None),
    ],
    'choju': [
        (None, '#r-foot', '生まれた年を入れてください'),
        (('fill', '#year', '1966'), None, None),
    ],
    'okuizome': [
        (None, '#r-foot', '生年月日を入れてください'),
        (('fill', '#birth', '2026-10-27'), None, None),
    ],
    'shijukunichi': [
        (None, '#r-foot', '亡くなった日を入れてください'),
        (('fill', '#death', '2026-10-01'), None, None),
    ],
    'furusato': [
        (None, '#r-foot', '年収を入れてください'),
        (('fill', '#income', '500'), None, None),
    ],
    'furusato/nenshu': [
        (None, '#r-foot', '寄付したい額を入れてください'),
        (('fill', '#target', '50000'), None, None),
    ],
    'furusato/fuufu': [
        (None, '#r-foot', 'あなたの年収を入れてください'),
        (('fill', '#income1', '600'), '#r-foot', '配偶者の年収を入れてください'),
        (('fill', '#income2', '300'), None, None),
    ],
    'furusato/uchiwake': [
        (None, '#r-foot', '寄付の合計を入れてください'),
        (('fill', '#donation', '50000'), '#r-foot', '年収を入れてください'),
        (('fill', '#income', '500'), None, None),
    ],
    'furusato/jougen': [
        (None, '#r-foot', '住民税の所得割を入れてください'),
        (('fill', '#shotokuwari', '235500'), '#r-foot', '所得税の税率をえらんでください'),
        (('click', '.tile[data-rate="0.05"]'), None, None),
    ],
    'furusato/onestop': [
        (None, '#r-foot', '寄付先の数を入れてください'),
        (('fill', '#cities', '3'), None, None),
    ],
    'furusato/shimekiri': [
        (None, None, None),  # 開いたときに、今日からの日数が出ている
    ],
    'furusato/hikkoshi': [
        (None, '#r-foot', '引っ越しの日を入れてください'),
        (('fill', '#move', '2026-12-20'), None, None),
    ],
    'furusato/memo': [
        (None, '#r-foot', '上限を入れてください'),
        (('fill', '#limit', '57000'), '#r-foot', '寄付した自治体と金額を入れてください'),
        (('fill', '#amount-0', '10000'), None, None),
    ],
    'point': [
        (None, '#r-foot', '合計を入れてください'),
        (('fill', '#total', '30000'), '#r-foot', '店舗の数を入れてください'),
        # 上限が公式でわかっている回の前と最中は、上限のマスがはじめからえらばれている（そのときは案内なし）
        (('fill', '#shops', '5'), '#r-foot', ('上限をえらんでください', '')),
        (('click', '.tile[data-cap="7000"]'), None, None),
    ],
    'point/taishou': [
        (None, '#r-foot', '商品の値段を入れてください'),
        (('fill', '#price', '1280'), None, None),
    ],
    'point/shikumi': [
        (None, '#r-foot', '今月の買い物を入れてください'),
        (('fill', '#total', '30000'), '#r-foot', '使っているものをえらんでください'),
        (('click', '.spu-chk[data-k="card"]'), None, None),
    ],
    'point/amazon': [
        (None, '#r-foot', '買い物の額を入れてください'),
        (('fill', '#total', '30000'), '#r-foot', '使っているものをえらんでください'),
        (('fill', '#apct', '1'), None, None),
    ],
    'point/spu': [
        (None, '#r-foot', '今月の買い物を入れてください'),
        (('fill', '#total', '30000'), '#r-foot', '使っているサービスをえらんでください'),
        (('click', '.spu-chk[data-id="mobile"]'), None, None),
    ],
    'gakureki': [
        (None, '#r-foot', '生年月日を入れてください'),
        (('fill', '#birth', '2004-06-10'), None, None),
    ],
    'wareki': [
        (None, None, None),  # 開いたときは、西暦の欄に今年が入っていて答えが出ている
        (('click', '#clear'), '#r-foot', '西暦か和暦を入れてください'),
        (('click', '.tile[data-era="平成"]'), '#r-foot', '平成の年を入れてください'),
        (('fill', '#wareki', '10'), None, None),
    ],
    'jikan': [
        (None, '#r-foot', '1つめの時間を入れてください'),
        (('fill', '#h-0', '3'), '#r-foot', 'もう1つ入れると足せます'),
        (('fill', '#h-1', '2'), None, None),
    ],
    'loan': [
        (None, '#r-foot', '借りる額を入れてください'),
        (('fill', '#man', '3000'), '#r-foot', '金利を入れてください'),
        (('fill', '#rate', '1'), '#r-foot', '返済の年数を入れてください'),
        (('fill', '#years', '35'), None, None),
    ],
    'bmi': [
        (None, '#r-foot', '身長を入れてください'),
        (('fill', '#cm', '170'), '#r-foot', '体重を入れてください'),
        (('fill', '#kg', '65'), None, None),
    ],
    'tanka': [
        (None, '#t-sub', 'Aの値段を入れてください'),
        (('fill', '#qty-a', '500'), '#t-sub', 'Aの値段を入れてください'),
        (('fill', '#price-a', '198'), '#t-sub', 'Bの値段を入れてください'),
        (('fill', '#price-b', '298'), '#t-sub', 'Bの量を入れてください'),
        (('fill', '#qty-b', '1000'), None, None),
    ],
    'matomegai': [
        (None, '#t-sub', 'Aの値段を入れてください'),
        (('fill', '#price-a', '1180'), '#t-sub', 'Aの量か入り数を入れてください'),
        (('fill', '#qty-a', '350'), '#t-sub', 'Bの値段を入れてください'),
        (('fill', '#packs-a', '6'), '#t-sub', 'Bの値段を入れてください'),
        (('fill', '#price-b', '208'), '#t-sub', 'Bの量か入り数を入れてください'),
        (('fill', '#qty-b', '350'), None, None),
    ],
    'warikan': [
        (None, '#r-foot', '合計を入れてください'),
        (('fill', '#total', '10000'), '#r-foot', '人数を入れてください'),
        (('click', '#people-plus'), None, None),
    ],
    'warikan-keisha': [
        (None, '#r-foot', '合計を入れてください'),
        (('fill', '#total', '30000'), '#r-foot', '人数を入れてください'),
        (('fill', '#people-0', '1'), '#r-foot', 'ふつうの人数を入れてください'),
        (('fill', '#people-1', '4'), None, None),
    ],
    'denki-dai': [
        (None, '#r-foot', '家電をえらんでください'),
        (('click', '.tile[data-watt="600"]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'kotatsu': [
        (None, '#r-foot', '強さをえらんでください'),
        (('click', '.tile[data-watt="180"]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'denki-moufu': [
        (None, '#r-foot', '強さをえらんでください'),
        (('click', '.tile[data-watt="32"]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'hot-carpet': [
        (None, '#r-foot', '強さをえらんでください'),
        (('click', '.tile[data-watt="471"]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'ceramic-heater': [
        (None, '#r-foot', '強さをえらんでください'),
        (('click', '.tile[data-watt="1170"]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'oil-heater': [
        (None, '#r-foot', '強さをえらんでください'),
        (('click', '.tile[data-watt="1500"]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'touyu-dai': [
        (None, '#r-foot', 'ヒーターの大きさをえらんでください'),
        (('click', '.tile[data-lph]'), '#r-foot', '1日に使う時間を入れてください'),
        (('fill', '#hours', '8'), None, None),
    ],
    'sentaku-senzai': [
        (None, '#r-foot', '洗剤をえらんでください'),
        (('click', '.tile[data-senzai="nanox"]'), '#r-foot', '水の量をえらんでください'),
        (('click', '.tile[data-wl="45"]'), '#r-foot', '値段と内容量で1回いくらが出ます'),
    ],
    'recipe': [
        (None, None, None),
        (('fill', '#amt-1', '300'), None, None),
    ],
    'kishaku': [
        (None, '#r-ratio', '何倍に薄めるかをえらんでください'),
        (('click', '.tile[data-ratio="100"]'), '#r-hints', 'わかっている量を1つ入れてください'),
        (('fill', '#v-total', '500'), None, None),
    ],
    'mentsuyu': [
        (None, '#r-ratio', '何倍濃縮かをえらんでください'),
        (('click', '.tile[data-ratio="3"]'), '#r-hints', 'わかっている量を1つ入れてください'),
        (('fill', '#v-total', '100'), None, None),
    ],
    'hyohakuzai': [
        (None, '#r-ratio', '作りたい濃度をえらんでください'),
        (('click', '.tile[data-target="0.05"]'), '#r-hints', 'わかっている量を1つ入れてください'),
        (('fill', '#v-water', '1000'), None, None),
    ],
    'ekihi': [
        (None, '#r-ratio', '何倍に薄めるかをえらんでください'),
        (('click', '.tile[data-ratio="1000"]'), '#r-hints', 'わかっている量を1つ入れてください'),
        (('fill', '#v-water', '2000'), None, None),
    ],
    'enbun-noudo': [
        (None, '#r-foot', '水や食材の重さを入れてください'),
        (('fill', '#base', '500'), '#r-foot', '濃度か塩を入れてください'),
        (('click', '.tile[data-pct="3"]'), None, None),
    ],
    'zangyo-dai': [
        (None, '#r-foot', '時給を入れてください'),
        (('fill', '#wage', '1200'), '#r-foot', '残業の時間を入れてください'),
        (('fill', '#over', '20'), None, None),
    ],
    'zangyo-gekkyu': [
        (None, '#r-foot', '月給を入れてください'),
        (('fill', '#salary', '300000'), '#r-foot', '年間休日を入れてください'),
        (('fill', '#holidays', '120'), '#r-foot', '1日の所定時間を入れてください'),
        (('fill', '#daily', '8'), '#r-foot', '残業の時間を入れてください'),
        (('fill', '#over', '20'), None, None),
    ],
    'rieki-ritsu': [
        (None, '#r-foot', '3つのうち2つを入れてください'),
        (('fill', '#price', '1500'), '#r-foot', '原価か利益率を入れてください'),
        (('fill', '#cost', '1000'), None, None),
    ],
    'kakeritsu': [
        (None, '#r-foot', '上代を入れてください'),
        (('fill', '#jodai', '3000'), '#r-foot', '掛け率か下代を入れてください'),
        (('click', '.tile[data-rate="60"]'), None, None),
    ],
    'gensen-choshu': [
        (None, '#r-foot', '報酬か振り込まれる額を入れてください'),
        (('fill', '#fee', '100000'), None, None),
    ],
    'seisou-jikan': [
        (None, '#r-foot', '作業をえらんでください'),
        (('click', '.tile[data-speed="370"]'), '#r-foot', '面積を入れてください'),
        (('fill', '#area', '1000'), '#r-foot', '人数か作業時間を入れてください'),
        (('fill', '#people', '2'), None, None),
    ],
    'genba': [
        (None, '#r-foot', '事務室の面積を入れてください'),
        (('fill', '#ar-0', '600'), '#r-foot', '人数を入れてください'),
        (('fill', '#people', '2'), '#r-foot', 'はじめの時刻を入れてください'),
        (('fill', '#start', '08:00'), '#r-foot', 'おわりの時刻を入れてください'),
        (('fill', '#end', '11:00'), None, None),
    ],
    'seisou-mitsumori': [
        (None, '#r-foot', '回数をえらんでください'),
        (('click', '.tile[data-year="260"]'), '#r-foot', '面積を入れてください'),
        (('fill', '#area', '300'), '#r-foot', '㎡単価か1か月の料金を入れてください'),
        (('click', '.tile[data-price="8"]'), None, None),
    ],
    'fx-iji-ritsu': [
        (None, '#r-need', '口座のお金を入れてください'),
        (('fill', '#money', '100000'), '#r-need', 'いまのレートを入れてください'),
        (('fill', '#rate', '150'), '#r-need', 'レバレッジか通貨の量を入れてください'),
        (('fill', '#lev', '10'), None, None),
    ],
    'fx-losscut': [
        (None, '#r-need', '通貨の量をえらんでください'),
        (('click', '.tile[data-qty="10000"]'), '#r-need', '口座のお金を入れてください'),
        (('fill', '#money', '100000'), '#r-need', 'いまのレートを入れてください'),
        (('fill', '#rate', '150'), None, None),
    ],
    'fx-lot': [
        (None, '#r-need', '口座のお金を入れてください'),
        (('fill', '#money', '100000'), '#r-need', 'いまのレートを入れてください'),
        (('fill', '#rate', '150'), '#r-need', '許せる損を入れてください'),
        (('click', '.tile[data-pct="2"]'), '#r-need', '損切りの幅を入れてください'),
        (('fill', '#width', '0.2'), None, None),
    ],
    'yukyu-fuyo': [
        (None, '#r-foot', '入社日を入れてください'),
        (('fill', '#hire', '2024-04-01'), None, None),
    ],
    'fx-swap': [
        (None, None, None),
        (('click', '.seg-btn[data-side="sell"]'), None, None),
    ],
}

# 文字の行数（Range の四角の上の位置を数える）
LINES = """(sel) => { const e = document.querySelector(sel); if (!e) return 0;
  const r = document.createRange(); r.selectNodeContents(e);
  return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; }"""
HINT = """() => { const h = document.querySelector('.field-hint');
  return h ? { shown: !h.hidden && h.offsetParent !== null, text: h.textContent, one: !h.getClientRects().length || (h.scrollWidth <= h.clientWidth + 1 && h.getClientRects()[0].height < 30) } : null; }"""
OUT_ENTER = """() => { const vis = [...document.querySelectorAll('#calc input')].filter((x) => x.offsetParent !== null && !x.closest('.is-out')); return vis.map((x) => x.id); }"""

bad = 0


def check(ok, msg):
    global bad
    bad += not ok
    if not ok:
        print('NG  ' + msg)


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (360, 390):
        page = browser.new_page(viewport={'width': width, 'height': 800})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        for slug, steps in CASES.items():
            page.goto(f'{BASE}/{slug}/')
            page.wait_for_timeout(60)
            for act, sel, text in steps:
                if act and act[0] == 'fill':
                    page.fill(act[1], act[2])
                elif act:
                    page.click(act[1])
                page.wait_for_timeout(40)
                if sel:
                    got = page.inner_text(sel).strip()
                    where = f'{width}px /{slug}/ {act[1] if act else "はじめ"}'
                    check(got == text if isinstance(text, str) else got in text, f'{where} の案内「{got}」（「{text}」のはず）')
                    check(page.evaluate(LINES, sel) <= 1, f'{where} の案内「{got}」が1行に入らない')
            # Enter：答えの欄（点線の枠）に入らない
            for id_ in page.evaluate(OUT_ENTER):
                page.focus(f'#{id_}')
                page.keyboard.press('Enter')
                page.wait_for_timeout(20)
                into = page.evaluate("() => { const a = document.activeElement; return a && a.closest && a.closest('.is-out') ? a.id : ''; }")
                check(not into, f'{width}px /{slug}/ #{id_} で Enter → 答えの欄 #{into} に入る')
            # さわっている間だけ出す欄の説明
            for id_ in page.eval_on_selector_all('#calc input[data-hint]', 'els => els.filter((e) => e.offsetParent !== null).map((e) => e.id)'):
                page.focus(f'#{id_}')
                page.wait_for_timeout(30)
                h = page.evaluate(HINT)
                check(bool(h and h['shown'] and h['text']), f'{width}px /{slug}/ #{id_} の説明が出ない')
                check(bool(h and h['one']), f'{width}px /{slug}/ #{id_} の説明「{h and h["text"]}」が1行に入らない')
                page.evaluate('document.activeElement.blur()')
                page.wait_for_timeout(250)
                h = page.evaluate(HINT)
                check(bool(h and not h['shown']), f'{width}px /{slug}/ #{id_} から離れても説明が消えない')
        check(not errors, f'{width}px ページのエラー {errors}')
        page.close()
    browser.close()
print('ALL OK' if not bad else f'NG {bad}')
sys.exit(1 if bad else 0)
