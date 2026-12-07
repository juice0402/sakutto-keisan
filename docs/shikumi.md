# しくみのくわしいこと

公開・見張り・点検・予約タスク・入力した数字の扱いのくわしいことと経緯。言葉で検索して、さわる所だけ読む。返礼品の取り方は furusato.md の「返礼品のしくみ」。

## 予約タスクと Actions の一覧
| 名前 | いつ | すること | Merge |
|---|---|---|---|
| 予約タスク「サクッと計算 公式ページの見張りの対応（Claude）」 | 毎日8:32 | 見張りの Issue・「出典の点検」の Issue・ふるさと納税の出典の確認日・本番の公開の失敗を見て直す。なければすぐ終わる | CI が緑なら自分で（`src/lib/` を変えるときはしない） |
| 予約タスク「サクッと計算 スワップの金利の更新（Claude）」 | 毎月1日 | `src/data/fx-swap.mjs` だけを直す | CI が緑なら自分で |
| 予約タスク「サクッと計算 消費税の引き下げの見張り（Claude）」 | 毎週火曜9:32 | 法案の成立を確かめ、成立したら PR を作って止まる（tools.md の「消費税」） | しょーくん |
| 予約タスク「サクッと計算 2027年の寄付の準備（Claude）」 | 12/27 に1回 | 2027年の寄付の数字とページの年を合わせる PR（furusato.md の「年が変わるとき」） | しょーくん（年明け） |
| 予約タスク（印刷用の早見表） | 毎年11月1日 | 早見表の PDF に次の年を足す（files.md の `src/prints.mjs` の行） | ふつうの流れ |
| `deploy.yml` | PR・main | PR → プレビュー、main → 本番。本番では IndexNow も | — |
| `watch.yml` | 3時間おき・毎日6:53・月曜の朝 | 公式のページの見張り（下の節） | — |
| `check-links.yml` | src を変える PR・毎週月曜7:41 | 出典・外部リンクの点検（下の節） | — |
| `henreihin-daily.yml` | 毎日6:07（12月は18:07も） | 返礼品の取り直しの本番の公開 | — |
| `henreihin-check.yml` | 手で・返礼品の探し方を変えた PR | 楽天から取れるかの確かめ | — |
| `mihari.yml` | 上の workflow が main で終わったとき・3時間ごと（毎時11分）・毎朝5:47 | 見張り（下の節）。失敗・日付・ページを見て、あるときだけ Issue | — |
| `merge-ok.yml` | PR に merge-ok が付いたとき・PR の点検が終わったとき | マージの印（下の節）。点検が通ったら squash でマージして公開を動かす | 印の付いた PR |

## 見張り（mihari.yml）
- 2026-11-02 司令塔：見張りだけの Claude の予約タスクをやめ、`.github/workflows/mihari.yml` と `scripts/mihari.mjs`（テストは `tests/mihari.test.mjs`）に移した。何もなければ何もしない。Issue のラベルは2つ：`mihari`＝知らせるだけ（毎朝の「朝の確認」が知らせる）、`night`＝直すことが決まったもの（題「【夜】…」・本文は夜のメモ。毎晩の「夜のまとめ作業」が PR まで）
- 失敗：Build and Deploy・Watch official pages・出典の点検・Henreihin daily が main で失敗 → `mihari`（成功したら「直った」で閉じる）。PR の CI は見ない
- 3時間ごとにも見る（2026-11-13・#161）：マージの印などが GITHUB_TOKEN で動かした公開は、終わっても workflow_run が来ない（GitHub の決まり）。そこで schedule `11 */3 * * *` の job `latest`（`node scripts/mihari.mjs latest`）が、見張る workflow ごとに main のいちばん新しい完了した実行（cancelled・skipped は飛ばす。`pickLatest`）を workflow_run と同じ判定に通す。同じ題の Issue が開いていれば1日1回だけ「まだ続いている」（今日作った Issue にはコメントしない。`notedToday`）。その失敗のあとに閉じられた同じ題の Issue があれば作り直さない（`closedAfter`）。毎朝の点検（daily）は `47 20 * * *` の回だけ（`github.event.schedule` で分ける）。手で動かすと両方動く
- 毎朝5:47：出典の確認日（ふるさと納税・SPU。テストと同じ決まりで期限を出し、残り10日以内で `night`）・Kドリームスの SPU のページ（11/22 まで。cap が null でメンテナンスの文がなければ `night`）・国税庁の消費税率引下げ特設サイト（火曜・1/31 まで。「成立しました」「公布されました」などがはっきり出たら `night`、「成立した場合」の文が消えただけなら `mihari`）・お買い物マラソンの記録（15日。終わった回6・上限がわかっている回4で `night`）・早見表の PDF（11/1〜12/20。来年の PDF がなく PR もなければ `night`）・灯油の値段（10月〜3月。本番の /touyu-dai/ の「◯月◯日調査」が14日より古いか見つからなければ `mihari`「灯油代のページの灯油の値段が古いままです」、新しくなれば閉じる。#180）。外のページが7日見られないと `mihari`
- watch.yml・check-links.yml の Issue も題「【夜】…」・ラベル night・本文は夜のメモ（`node scripts/mihari.mjs memo`）。夜のメモの中身は `scripts/mihari.mjs` の `MEMO`
- いじるとき：確認日のテスト（tests/furusato.test.mjs・tests/spu.test.mjs）の日数を変えたら `passesChecked` も直す。手で試すときは Actions の「見張り」を `dry_run`（と `today`）で動かす
- Google からの訪問（2026-11-02 司令塔・#120）：`.github/workflows/mihari-google.yml`（毎朝5:13）・`scripts/mihari-google.mjs`（テストは `tests/mihari-google.test.mjs`）。全6サイトの「日本から・Google 経由の訪問」を Cloudflare Web Analytics の GraphQL で「直近3日（UTC のきのうまで）」と「その前の7日」の2回に分けて聞く（7日をこえると倍率が1でなくなるため）。前の7日の1日平均が20未満のサイトは見ない。直近3日がどれも平均の半分以下ならサイトごとに `mihari` の Issue「Google からの訪問が急に減った：<ドメイン>」（本文に `<!-- baseline: … -->`）。開いていれば1日1回「まだ続いている」、きのうが baseline の70%以上で「戻った」と閉じる。鍵の権限がない（401・403・権限の言葉）ときは Issue「Cloudflare の鍵にアクセス解析を見る権限がない」で、workflow は失敗にしない（読めた回に閉じる）。つながらない・5xx・回数の上限はログに1行だけ。サイトと site_tag は `SITES`。手で試すときは Actions の「見張り（Google からの訪問）」を `dry_run` で（ログに判定の表）

## マージの印（merge-ok.yml）
- 2026-11-02 司令塔：しょーくんが司令塔で「マージして」と言ったら、司令塔は PR にラベル `merge-ok` を付けるだけ。`.github/workflows/merge-ok.yml`・`scripts/merge-ok.mjs`（テストは `tests/merge-ok.test.mjs`）が点検（Build and Deploy・出典の点検・Henreihin check）の合格を待って squash でマージし、公開（deploy.yml）を main で1回動かす。夜の作業・予約タスクはこのラベルを付けない
- 2026-11-02 司令塔：ラベルを付けると「マージの印」が動き、マージから公開まで流れることを本番で確かめた（試しの PR）
- 本文の「#12 の PR #34 のあとにマージ」などの順番を守る。点検が通らない・main とぶつかった → コメントして `merge-blocked`（司令塔が見る）。check-runs が1つもない PR は印から10分でマージ
- 試すときは Actions の「マージの印」を `dry_run` で動かす（`pr` を入れるとその PR だけ）。main とぶつかっている PR は GitHub の決まりで印を付けても動かないので、ほかの PR の点検が終わったときか手で動かしたときに見る

## Merge の例外（元の文）
- 流れの例外のくわしいこと
  - 例外：毎月1日の予約タスク「サクッと計算 スワップの金利の更新（Claude）」は、`src/data/fx-swap.mjs` だけを直したPRを、CI が緑なら自分で Merge して、しょーくんに報告する（10/19 しょーくんが「金利は毎月、予約タスクで確かめて更新」をえらんだ）
  - 例外：毎日の予約タスク「サクッと計算 公式ページの見張りの対応（Claude）」のPRも、CI が緑なら自分で Merge して報告する。税金の数字や手続きが変わったときも同じ（10/22 しょーくんが「全部自動でマージ」をえらんだ）

## 公開（deploy.yml）と IndexNow
- 灯油の値段（#178）：deploy.yml がビルドの前に `scripts/fetch-touyu.mjs` を動かし、灯油の店頭・全国の18Lを `.touyu/price.json` に置く（コミットしない・成果物に上げない・ログは「灯油：◯月◯日調査 ◯円（◯週）」だけ）。取れなかったときはビルドを止めず、注意書きに1行出して `TOUYU_PRICE` のまま。HENREIHIN_LIVE とは関係なく PR・本番の公開のたびに取る（本番は毎日の返礼品の取り直しの公開でも新しくなる。返礼品を出していない時期は main の公開のときだけ）
- 公開のくわしいこと
  - 家電別の電気代の5ページの型番の値段（#172）：ビルドの前に `scripts/fetch-kaden.mjs` が楽天市場を型番ごとに1回（返礼品と同じアプリ・同じ呼び方）探して `.kaden/data.json`（.gitignore・成果物に上げない・ビルドのあと消す）に置く。ログは型番ごとの件数だけ。キーがない・取れない日は `continue-on-error` で節を出さずに進む（見張りの issue にしない）。毎日6:07の返礼品の取り直しで新しくなる
  - 本番では、アップロードの前後に `scripts/indexnow.mjs` が動き、**中身が変わったページだけ**を IndexNow（Bing・Yandex・Naver・Seznam・Yep）に知らせる。前回の指紋は本番の `/indexnow-pages.json`、鍵は `SITE.indexnowKey`（ビルドが `/<鍵>.txt` を置く）。結果は Actions の注意書き（IndexNow）で見る。Google は IndexNow に入っていないので、サイトマップとリンクで見つけてもらう

## 公式のページの見張り（watch.yml）
- 公式のページの見張り（10/22 統合の設計）：`.github/workflows/watch.yml` が `scripts/watch-pages.mjs` を動かす（結果の数は Actions の注意書きにも出る）。3時間おきにお買い物マラソンの公式のページ（日付・時刻・「◯ポイント」「◯倍」の数字だけ）、毎日（朝6:53）に SPU の公式のページ（`SPU_SOURCES`。日付・「◯ポイント」「◯pt」「◯円」「◯倍」の数字だけ）、週1回（月曜の朝）にふるさと納税の出典のページ（本文の指紋だけ）を前回とくらべ、変わったら Issue（開いている同じ Issue があればコメント）。前回の数字は Actions のキャッシュ（リポジトリに入れない）。公式の文は保存しない・Issue に貼らない。Issue の対応は、毎日8:32の予約タスク「サクッと計算 公式ページの見張りの対応（Claude）」がする（10/22 しょーくん「見張りの部分は自動化できる？」）：開いている見張りの Issue と、ふるさと納税の出典の確認日（残り7日以内）と、本番の公開の失敗を gh api で見て、なければすぐ終わる。あれば公式を開いて確かめ、`src/data/point.mjs`・`src/data/spu.mjs`・`src/data/furusato.mjs`・ふるさと納税とマラソンと SPU のページの文・テストだけを直して PR → CI が緑なら Merge して、Issue を閉じる。計算のしくみ（`src/lib/`）まで変える必要があるときは Merge せずに報告

## 出典・外部リンクの点検（check-links.yml）
- 出典・外部リンクの点検（10/27 連絡 C-005）：`.github/workflows/check-links.yml` が `scripts/check-links.mjs` を動かす。ビルドしたページの外部リンクを GitHub から開く（WebFetch は古い写しで消えたページも開けるので）。src を変える PR はその PR で足した・変えたリンクだけで、結果は注記（PR は止めない）。毎週月曜7:41はぜんぶ（約110件）と、SPU・Amazon・買いまわり・ふるさと納税の確認日が残り14日のもの。404・ドメインなし・トップへ飛ばされた・確認日は Issue「出典の点検」にし、毎日8:32の予約タスクが同じ発行元の新しいページに差しかえる。403 や時間切れは消えたとは限らないので Issue にしない（書くだけ）。楽天の返礼品のリンクは API で作るので見ない

## 検索結果での見え方（説明文）
- 検索結果での見え方（10/26 全サイト共通の決まり。プロジェクトの `claude/site-principles.md`）：説明文（meta description）はページごとに、そのページの計算例・早見表・出典の日・件数から作る（数字は本文の計算例と同じ計算の値を入れて、データが変わると説明文も変わるように）。全角80〜120文字・数字を入れる・ほかのページと同じにしない・使わない言葉を入れない（`verify-dist.mjs` が点検。noindex のページはのぞく）。値段は `yenBand`（`src/lib/number.mjs`）で「2,500円台」「1万円台から」のような幅に。ツールの数は `CALC_COUNT`、いちばん新しい更新日は `LAST_UPDATED`（`src/tools.mjs`）。サイト名は、トップの WebSite の構造化データ（name と alternateName は `SITE`）と、全ページの og:site_name

## 入力した数字と外部の読み込み
- 計算はブラウザの中だけ。**入力した数字を送らない**。保存するのは3つだけで、どれもこの端末のブラウザの localStorage（送らない）：ちょいメモ（「メモする」を押したときの1行と日時）と寄付メモ `/furusato/memo/` と現場手帳 `/genba/`（`sakutto-genba`。現場10件と、印刷・画像で送るを押した回数と最初の日）（フッターの1行は `page({ footNote })` でそのページだけ差しかえる）。プライバシーポリシーにも書いた。外部のスクリプト・画像・フォントを読み込まない。例外はページの印 `<html data-ext>` で決めた2つだけ（10/22 統合の設計）：`adsense`＝AdSense のスクリプト（`SITE.adsense` に運営者IDを入れると、noindex と `noAds` のページをのぞく全ページに入り、ビルドが `/ads.txt` を置く。空のあいだは何も入らない）、`rakuten-img`＝返礼品のページの楽天の商品画像。2つを同じページに入れない。`verify-dist.mjs` が見張る

## CLAUDE.md から移した元の文（2026-11-16・#174）
CLAUDE.md を短くしたときに、元の節を文のまま移したもの。CLAUDE.md には要点と「くわしくは」の1行だけを残した。決まりはここにも CLAUDE.md にも有効。

### しくみ
- **依存パッケージなし**の Node だけのビルド（`scripts/build.mjs`）。npm install は不要。クラウド環境では npm レジストリに届かないことがあるので、パッケージを足さない
- コマンド：`npm run check`（テスト → ビルド → 全ページ点検）。PR前に必ず緑にする
- 軽さ：CSS とスクリプトは各ページに埋め込み（読み込みはHTMLの1回だけ）。スクリプトはまとめるときに使われていない関数を自動で落とし（ツリーシェイキング。部品のファイルは行頭の宣言だけで書く）、コメント・字下げを取る。CSS もページごとに、そのページの HTML とスクリプトに出てこないクラス・id のルールと、ほかのテーマの色を自動で落とす（**クラス名は HTML か JS にそのままの形で書く**。`'is-' + x` のように組み立てない）。画面外の本文は `content-visibility` で後回し。使わなくなったCSS・関数はその場で消す
- 公開：GitHub Actions（`.github/workflows/deploy.yml`）が Cloudflare Pages へ **Direct Upload**。Cloudflare 側のビルドは使わない（あそびトーク・FANZA・ヤセ活と共有の「月500回」のビルド枠を使わないため）
  - PR → プレビュー（PRに自動でURLのコメント）／ main → 本番
  - Secrets：`CLOUDFLARE_API_TOKEN`（Pages の編集だけ）・`CLOUDFLARE_ACCOUNT_ID`
  - 本番では IndexNow に、中身が変わったページだけを知らせる
- 返礼品のページ（楽天の商品検索API）は、公開のときにビルドの中で取ってHTMLにするだけ。取ったデータ（`.henreihin/`）はコミットしない・成果物に上げない・ログには件数だけ。Secrets は `RAKUTEN_APPLICATION_ID`・`RAKUTEN_ACCESS_KEY`・`RAKUTEN_AFFILIATE_ID`（値はどこにも出さない）。楽天のアプリの有効期限は2027年10月22日。くわしくは docs/furusato.md の「返礼品のしくみ」
- 見張り（`watch.yml`）・リンクの点検（`check-links.yml`）・返礼品の毎日の取り直し（`henreihin-daily.yml`）も Actions で動く。くわしくは docs/shikumi.md
- 見張り（`mihari.yml`・`scripts/mihari.mjs`）：公開などの失敗は Issue（ラベル mihari。終わるたびと3時間ごとにも見る。マージの印が動かした公開は終わっても知らせが来ないため）、確認日・外のページで直すことが決まったら Issue「【夜】…」（ラベル night）。くわしくは docs/shikumi.md の「見張り（mihari.yml）」
- 見張り（Google からの訪問。`mihari-google.yml`・`scripts/mihari-google.mjs`）：全6サイトの日本から Google 経由の訪問（Cloudflare Web Analytics）が直近3日どれも前の7日の平均の半分以下ならサイトごとに Issue（ラベル mihari）。くわしくは docs/shikumi.md の同じ節
- 流れ：ブランチ `claude/...` → PR → CI が緑・プレビューで確認 → **しょーくんに知らせてから Merge**
  - 例外は2つだけ（CI が緑なら自分で Merge して、しょーくんに報告）。毎月1日の予約タスク「サクッと計算 スワップの金利の更新（Claude）」の、`src/data/fx-swap.mjs` だけを直した PR。毎日8:32の予約タスク「サクッと計算 公式ページの見張りの対応（Claude）」の PR（税金の数字や手続きが変わったときも同じ）
  - 見張りの対応で直すのは `src/data/point.mjs`・`spu.mjs`・`furusato.mjs`・ふるさと納税とマラソンと SPU のページの文・テスト。「出典の点検」の Issue では、消えたリンクを同じ発行元の新しいページに差しかえる。計算のしくみ（`src/lib/`）まで変えるときは Merge せずに報告
  - ほかの予約タスクは PR まで（Merge はしょーくん）：毎週火曜9:32「サクッと計算 消費税の引き下げの見張り（Claude）」・12/27 に1回「サクッと計算 2027年の寄付の準備（Claude）」・毎年11月1日の印刷用の早見表の次の年。一覧は docs/shikumi.md

### 公開前の決まり（しょーくんの方針・10/16）：**高速化・デバッグ・SEO** を必ずやってから公開する
- **やるのは公開（main へ Merge）の直前に1回だけ**。途中の修正ごとにはやらない。途中は `npm run check` と、変えたところの確認だけでよい
- **高速化**：`npm run check` のあと、ページの重さ（gzip）を前と比べる。スロー4G・CPU 4倍遅いスマホの想定で FCP・LCP を測り（目安：1秒未満）、入力1回の処理が重くないか見る。増えた CSS・関数・使っていない部品を消す。CSS を変えたら、変える前と後の全ページのスクリーンショットを撮って、見た目が変わっていないか画素でくらべる
- **デバッグ**：計算はページに載せる例をすべてテストに入れる。`scripts/check-fold.py`（答えが1画面に見えるか）。`scripts/check-edges.py`（入力の段の左右のはしがそろっているか）。`scripts/check-flow.py`（入力の流れ：上の欄から名指しする案内・案内が1行・欄の説明・Enter が答えの欄に入らない）。Playwright で 360・390・768px：横スクロールなし・コンソールのエラーなし・入力欄は16px以上・高さがそろっている・数字だけ入る・全角→半角・Enterで次の欄・クリア・ボタンをもう一度押すと元にもどる・まちがった入力（0・空・文字）・大きすぎる数・入力した文字をそのまま表示しても HTML にならない（エスケープ）。ほかのツールのページもいっしょに動かして、こわれていないか確かめる
- **SEO**：title（検索される言葉が先）・description（30〜160文字）・h1・canonical・構造化データ（WebApplication・FAQPage・BreadcrumbList）・sitemap の lastmod・共有画像・トップと関連ツールからのリンク・本文（計算式・計算例・よくある質問）を確かめる
