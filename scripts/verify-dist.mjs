// ビルドした dist/ の全ページを点検する（CI で毎回動く）
import { readFileSync, readdirSync, statSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const { SITE } = await import(pathToFileURL(join(ROOT, 'src/site.mjs')));
const { TOOLS, toolUrl } = await import(pathToFileURL(join(ROOT, 'src/tools.mjs')));
const { OCR_VERSION } = await import(pathToFileURL(join(ROOT, 'src/client/ocr.mjs')));

const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const count = (s, re) => (s.match(re) || []).length;
// 1行にしたい説明（しょーくんの方針・10/17「見ればわかる所に説明を入れない。入れても1行」）と、その文字数の上限
const ONE_LINE = [['lead', 21], ['paste-help', 21], ['crop-help', 20], ['note', 22]];
const textWidth = (t) => [...t].reduce((w, c) => w + (/[\x20-\x7e]/.test(c) ? 0.55 : 1), 0);

// 内部リンク先が dist にあるか
const resolves = (href) => {
  const p = href.split(/[?#]/)[0];
  if (p === '' ) return true;
  const target = join(DIST, p);
  return existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
};

const descSeen = new Map(); // 説明文 → はじめに使ったページ（同じ説明文のページを作らない）
for (const file of htmlFiles) {
  const rel = '/' + relative(DIST, file).replace(/index\.html$/, '');
  const html = readFileSync(file, 'utf8');
  const noindex = html.includes('<meta name="robots" content="noindex">');

  // 説明は1行（スマホの幅 360px で1行におさまる長さ。全角1・半角0.55で数える）
  for (const [cls, max] of ONE_LINE) {
    for (const m of html.matchAll(new RegExp(`<p class="${cls}"[^>]*>([\\s\\S]*?)</p>`, 'g'))) {
      const text = m[1].replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '&');
      if (textWidth(text) > max) fail(rel, `.${cls} が1行に入らない（${textWidth(text).toFixed(1)}／${max}）: ${text}`);
    }
  }
  // さわっている間だけ出す欄の説明（data-hint）も1行に
  for (const m of html.matchAll(/data-hint="([^"]*)"/g)) {
    if (textWidth(m[1]) > 21) fail(rel, `data-hint が1行に入らない（${textWidth(m[1]).toFixed(1)}／21）: ${m[1]}`);
  }
  // 絵文字は使わない（しょーくんの方針・10/17）。© ® ™ はよい
  // 見える文字と、検索・SNS に出る文字（title・description・構造化データ）を見る。スクリプトの中の記号（貼り付けた文字の「★」を消す処理など）は見ない
  const shown = html.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, '');
  const emoji = [...shown.matchAll(/\p{Extended_Pictographic}/gu)].map((m) => m[0]).filter((c) => !'©®™'.includes(c));
  if (emoji.length) fail(rel, `絵文字がある: ${[...new Set(emoji)].join(' ')}`);

  if (!html.startsWith('<!doctype html>')) fail(rel, 'doctype がない');
  if (!/<html lang="ja"[ >]/.test(html)) fail(rel, 'lang="ja" がない');
  if (!html.includes('name="viewport"')) fail(rel, 'viewport がない');
  if (count(html, /<title>/g) !== 1) fail(rel, '<title> が1つではない');
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  if (!title.includes(SITE.name)) fail(rel, `title にサイト名がない: ${title}`);
  const desc = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
  if (desc.length < 30 || desc.length > 160) fail(rel, `description の長さが ${desc.length} 文字（30〜160）`);
  // 検索結果での見え方（10/26 全サイト共通の決まり）：説明文はそのページのデータから作り、具体的な数字を入れて全角80〜120文字。同じ説明文のページを作らない
  if (!noindex) {
    const w = textWidth(desc.replace(/&[a-z]+;/g, '&'));
    if (w < 80 || w > 120) fail(rel, `description が全角80〜120文字ではない（${w.toFixed(1)}）: ${desc}`);
    if (!/\d/.test(desc)) fail(rel, `description に数字がない: ${desc}`);
    if (descSeen.has(desc)) fail(rel, `description が ${descSeen.get(desc)} と同じ`);
    else descSeen.set(desc, rel);
  }
  // サイト名がドメインのまま出ないように：全ページに og:site_name、トップに WebSite の構造化データ
  if (!html.includes(`<meta property="og:site_name" content="${SITE.name}">`)) fail(rel, 'og:site_name がない');
  if (rel === '/') {
    const site = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).flat().find((x) => x['@type'] === 'WebSite');
    if (!site || site.name !== SITE.name || site.url !== `${SITE.url}/`) fail(rel, `WebSite の構造化データがない・名前かURLがちがう: ${JSON.stringify(site)}`);
    if (!title.startsWith(SITE.name)) fail(rel, `トップの title がサイト名で始まっていない: ${title}`);
  }
  if (count(html, /<h1[ >]/g) !== 1) fail(rel, '<h1> が1つではない');
  if (!noindex) {
    const canon = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
    if (canon !== SITE.url + rel) fail(rel, `canonical がちがう: ${canon}`);
  }
  // タグの閉じ忘れ・入れ子のまちがい（テンプレートの書きまちがいを見つける）
  {
    const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
    const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    const stack = [];
    for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g)) {
      const [, close, rawName, selfClose] = m;
      const name = rawName.toLowerCase();
      if (VOID.has(name) || selfClose || name === '!doctype') continue;
      if (!close) { stack.push(name); continue; }
      const top = stack.pop();
      if (top !== name) { fail(rel, `タグの入れ子がおかしい: <${top || 'なし'}> の中で </${name}>`); break; }
    }
    if (stack.length) fail(rel, `閉じていないタグ: ${stack.join(', ')}`);
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) fail(rel, `同じ id が2回以上ある（同じ見出しや部品の重複）: ${[...new Set(dup)].join(', ')}`);
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '');
  for (const bad of ['undefined', 'NaN', '[object Object]']) if (text.includes(bad)) fail(rel, `「${bad}」が出ている`);

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { fail(rel, '構造化データの JSON が壊れている'); }
  }
  // SNSの共有画像が dist にあるか
  const ogImg = (html.match(/<meta property="og:image" content="([^"]+)">/) || [])[1] || '';
  if (!ogImg.startsWith(SITE.url + '/') || !existsSync(join(DIST, ogImg.slice(SITE.url.length)))) fail(rel, `og:image の画像がない: ${ogImg}`);
  // 外部のファイルを読み込まない（入力した数字を送らない約束・表示の速さのため）
  // 例外はページの印（<html data-ext>）で決めたものだけ（10/22 統合の設計）
  //   adsense：計算・解説のページの AdSense のスクリプト／rakuten-img：返礼品のページの楽天の商品画像。2つを同じページに入れない
  const ext = (html.match(/<html lang="ja" data-ext="([^"]+)">/) || [])[1] || '';
  const EXT_OK = { adsense: /^<script async src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d+"/, 'rakuten-img': /^<img\b[^>]*\bsrc="https:\/\/thumbnail\.image\.rakuten\.co\.jp\// };
  if (ext && !EXT_OK[ext]) fail(rel, `知らない読み込みの印: ${ext}`);
  for (const m of html.matchAll(/<(?:script|img|link|iframe)\b[^>]*\b(?:src|href)="(https?:)?\/\/[^"]*"/g)) {
    if (m[0].includes('rel="canonical"') || (EXT_OK[ext] && EXT_OK[ext].test(m[0]))) continue;
    fail(rel, `外部のファイルを読み込んでいる: ${m[0].slice(0, 80)}`);
  }
  if (ext === 'adsense' && !SITE.adsense) fail(rel, 'AdSense の印があるのに、運営者IDがない');
  if (ext === 'rakuten-img' && html.includes('googlesyndication')) fail(rel, '楽天の商品のページに AdSense がある（楽天ウェブサービスの規約 第10条）');
  // AI がよく使う言い回しを使わない（文章の決まり）。ふるさと納税のページは、総務省のQ&Aが挙げる言葉も使わない
  {
    // 返礼品の商品名（楽天から取ったそのままの名前。自治体が書いたもの）は見ない
    // 検索結果に出る title と説明文（属性の中なので、タグを消すと消える）も見る
    // 同じ運営者のサイト名「安全衛生の便利帳」は名前なので見ない（プロジェクトの site-principles.md）
    const visible = `${shown.replace(/<p class="hr-name">[\s\S]*?<\/p>/g, ' ').replace(/<[^>]+>/g, ' ')} ${title} ${desc}`.replaceAll('安全衛生の便利帳', ' ');
    const NG = ['しましょう', 'ぜひ', '便利', '簡単', '安心', 'おすすめ', 'コツ', '——'];
    // 読みもの（#131）はパスではなくカテゴリ（<body data-cat>）で、ふるさと納税・楽天のポイントと同じ言葉を見張る
    const cat = (html.match(/<body\b[^>]*\sdata-cat="([^"]+)"/) || [])[1];
    if (rel.startsWith('/furusato/') || cat === 'furusato') NG.push('お得', 'コスパ', '還元', '購入', '買う', 'セール', 'ドカ盛り', '節税', '残りわずか', '今だけ', 'ポイント');
    // 楽天のポイントのページは、楽天アフィリエイトの決まり（予想・あおり・くじの紹介をしない）
    if (rel.startsWith('/point/') || cat === 'point') NG.push('お得', '最安', '必ず得', '倍確定', '予想', '次回は', 'ラッキーくじ', 'スロット', '楽天公認');
    const hit = NG.filter((w) => visible.includes(w));
    if (hit.length) fail(rel, `使わない言葉がある: ${hit.join('・')}`);
  }
  // 返礼品のページ（楽天の商品を出すページ）の決まり（楽天ウェブサービスの規約・楽天アフィリエイトのガイドライン。10/22 統合の設計）
  if (html.includes('class="hr-list"')) {
    const mihon = html.includes('class="hr-mihon"');
    const ad = html.indexOf('<p class="hr-ad">広告　楽天アフィリエイトを利用しています</p>');
    if (ad < 0 || ad > html.indexOf('class="hr-list"')) fail(rel, '一覧より上に「広告　楽天アフィリエイトを利用しています」がない');
    if (!html.includes('<!-- Rakuten Web Services Attribution Snippet FROM HERE -->\n<a href="https://developers.rakuten.com/" target="_blank">Supported by Rakuten Developers</a>\n<!-- Rakuten Web Services Attribution Snippet TO HERE -->')) fail(rel, '楽天のクレジットがない（指定のHTMLのまま）');
    if (html.includes('googlesyndication') || ext === 'adsense') fail(rel, '楽天の商品のページに AdSense がある');
    if (!mihon && ext !== 'rakuten-img') fail(rel, '楽天の商品画像の印（data-ext="rakuten-img"）がない');
    for (const m of html.matchAll(/<a\b[^>]*\bhref="(https?:\/\/[^"]+)"/g)) {
      const host = new URL(m[1]).host;
      if (!['hb.afl.rakuten.co.jp', 'item.rakuten.co.jp', 'www.rakuten.co.jp', 'developers.rakuten.com'].includes(host)) fail(rel, `楽天の商品のページに楽天以外へのリンク: ${host}`);
    }
    for (const m of html.matchAll(/<a class="hr-go" href="([^"]*)"([^>]*)>/g)) {
      if (!/rel="[^"]*sponsored/.test(m[2])) fail(rel, '返礼品へのリンクに rel="sponsored" がない');
      if (!(mihon ? m[1] === '#mihon' : /^https:\/\/(hb\.afl|item)\.rakuten\.co\.jp\//.test(m[1]))) fail(rel, `返礼品へのリンクが楽天でない: ${m[1].slice(0, 60)}`);
    }
    [...html.matchAll(/<img class="hr-img"[^>]*>/g)].forEach((m, i) => {
      if (!/width="128" height="128"/.test(m[0])) fail(rel, '商品画像に幅と高さ（128）がない');
      if (i >= 4 && !m[0].includes('loading="lazy"')) fail(rel, '5枚目からの商品画像が loading="lazy" でない');
    });
  }
  // 家電別の電気代のページの型番の値段（#172）：リンクの上に「広告」・楽天のクレジット・リンクは楽天の affiliateUrl で sponsored・商品画像なし
  if (html.includes('class="kd-list"')) {
    const ad = html.indexOf('<p class="kd-ad">広告　楽天アフィリエイトを利用しています</p>');
    if (ad < 0 || ad > html.indexOf('class="kd-list"')) fail(rel, '型番の値段のリンクより上に「広告　楽天アフィリエイトを利用しています」がない');
    if (!html.includes('<!-- Rakuten Web Services Attribution Snippet FROM HERE -->\n<a href="https://developers.rakuten.com/" target="_blank">Supported by Rakuten Developers</a>\n<!-- Rakuten Web Services Attribution Snippet TO HERE -->')) fail(rel, '楽天のクレジットがない（指定のHTMLのまま）');
    for (const m of html.matchAll(/<a class="kd-go" href="([^"]*)"([^>]*)>/g)) {
      if (!/rel="[^"]*sponsored/.test(m[2])) fail(rel, '型番の値段のリンクに rel="sponsored" がない');
      if (!/^https:\/\/(hb\.afl|item)\.rakuten\.co\.jp\//.test(m[1])) fail(rel, `型番の値段のリンクが楽天でない: ${m[1].slice(0, 60)}`);
    }
    if (/thumbnail\.image\.rakuten/.test(html)) fail(rel, '型番の値段の節に商品画像がある（外部の読み込みを増やさない）');
  }
  for (const m of html.matchAll(/\b(?:href|src)="(\/[^"]*)"/g)) {
    if (!resolves(m[1])) fail(rel, `リンク先がない: ${m[1]}`);
  }
  // 入力欄はスマホで数字キーボード・ラベルつき
  for (const m of html.matchAll(/<input\b[^>]*>/g)) {
    const tag = m[0];
    if (tag.includes('type="radio"')) continue;
    if (!tag.includes('inputmode=') && !tag.includes('type="file"') && !tag.includes('type="date"')) fail(rel, `inputmode がない入力欄: ${tag}`); // 日付の欄は、日付をえらぶ画面が出るので要らない
    const id = (tag.match(/id="([^"]+)"/) || [])[1];
    if (!id || !html.includes(`for="${id}"`)) fail(rel, `ラベルのない入力欄: ${tag}`);
  }
}

// 公開中のツールのページがあり、sitemap に載っているか
const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
for (const t of TOOLS.filter((x) => x.published)) {
  const url = toolUrl(t);
  const f = join(DIST, url, 'index.html');
  if (!existsSync(f)) { fail(url, '公開中なのにページがない'); continue; }
  const title = (readFileSync(f, 'utf8').match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  // 現場手帳は検索される言葉を先に「清掃の作業計画表と時間割｜現場手帳｜…」（#106 しょーくんと決めた）。晩ごはんシミュレーターも「1週間の献立を自動で組む｜…」（#166）。この2ページだけ、名前が｜で区切って入っていればよい
  if (!title.startsWith(t.name.replace(/（.*$/, '')) && !(['genba', 'kondate'].includes(t.slug) && title.includes(`｜${t.name}｜`))) fail(url, `title の先頭がツール名でない: ${title}`);
  // 育つまで noindex のページ（開催の記録 /point/kiroku/・#193）は、サイトマップに入れない
  const noidx = readFileSync(f, 'utf8').includes('<meta name="robots" content="noindex">');
  if (noidx && sitemap.includes(`<loc>${SITE.url}${url}</loc>`)) fail('/sitemap.xml', `${t.slug} は noindex なのに載っている`);
  if (!noidx && !sitemap.includes(`<loc>${SITE.url}${url}</loc>`)) fail('/sitemap.xml', `${t.slug} が載っていない`);
  if (!t.updated) fail(url, 'tools.mjs に updated がない');
  if (!readFileSync(f, 'utf8').includes(`/og/${t.slug}.png`)) fail(url, 'ツール専用の共有画像を使っていない（scripts/make-images.py で作る）');
}
for (const t of TOOLS.filter((x) => !x.published)) {
  const f = join(DIST, toolUrl(t), 'index.html');
  // 返礼品の見本のページ（PRのプレビュー。noindex・作り話の商品）はよい
  if (existsSync(f) && !readFileSync(f, 'utf8').includes('class="hr-mihon"')) fail(toolUrl(t), '準備中なのにページがある');
}
// 写真の読み取りソフト（scripts/fetch-ocr.mjs が公開のときに置く）。GitHub Actions では必ずあること
const ocrDir = join(DIST, 'ocr', OCR_VERSION);
const ocrNeed = ['tesseract.min.js', 'worker.min.js', 'lang/jpn.traineddata.gz', ...['-lstm', '-simd-lstm'].map((v) => `core/tesseract-core${v}.wasm.js`)];
if (process.env.CI || existsSync(ocrDir)) {
  for (const f of ocrNeed) if (!existsSync(join(ocrDir, f))) fail(`ocr/${OCR_VERSION}/${f}`, 'ない（scripts/fetch-ocr.mjs）');
} else {
  console.log(`（写真の読み取りソフト ocr/${OCR_VERSION}/ はこの環境にないので点検しません。GitHub Actions で点検します）`);
}
for (const need of ['robots.txt', 'sitemap.xml', '404.html', '_headers', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', ...(SITE.adsense ? ['ads.txt'] : [])]) {
  if (!existsSync(join(DIST, need))) fail(need, 'ない');
}

// iPhoneの自動ズームを防ぐ：入力欄・選択欄の文字は16px以上、ページ全体はダブルタップでズームしない
const cssSources = [
  ...files.filter((x) => x.endsWith('.css')).map((f) => [f, readFileSync(f, 'utf8')]),
  ...htmlFiles.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => [f, m[1]])),
];
if (!cssSources.length) fail('dist', 'CSS が見つからない');
for (const [f, css] of cssSources) {
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1];
    const size = (m[2].match(/font-size:\s*(\d+(?:\.\d+)?)px/) || [])[1];
    if (size && Number(size) < 16 && /(^|[\s,>+~])(input|select|textarea)\b/.test(sel)) {
      fail(relative(DIST, f), `入力欄の文字が16px未満（自動ズームの原因）: ${sel.trim()} → ${size}px`);
    }
  }
  if (!/(^|[},])html\s*\{[^}]*touch-action:\s*manipulation/.test(css)) fail(relative(DIST, f), 'html に touch-action: manipulation がない');
}
for (const file of htmlFiles) {
  const vp = (readFileSync(file, 'utf8').match(/<meta name="viewport" content="([^"]+)">/) || [])[1] || '';
  if (/user-scalable=no|maximum-scale/.test(vp)) fail(relative(DIST, file), '指2本のズームまで止めない（viewport に user-scalable / maximum-scale を書かない）');
}

// ブラウザ用スクリプト（各ページに埋め込み）が文法的に正しいか（まとめたときの名前の重なりもここで見つかる）
const tmpDir = mkdtempSync(join(tmpdir(), 'sakutto-verify-'));
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  // AdSense のスクリプトだけは src で読む（印 data-ext="adsense" のページ。上の外部読み込みの点検で見ている）
  const own = html.replace(/<script async src="https:\/\/pagead2\.googlesyndication\.com\/[^"]*" crossorigin="anonymous"><\/script>/, '');
  if (/<script\b[^>]*\bsrc=/.test(own)) fail(relative(DIST, file), 'スクリプトは埋め込む（src で読み込まない）');
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => {
    const tmp = join(tmpDir, `s${i}.js`);
    writeFileSync(tmp, m[1]);
    try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); }
    catch (e) { fail(relative(DIST, file), `スクリプトの文法エラー: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); }
  });
}
rmSync(tmpDir, { recursive: true, force: true });

// 自分の文の字数（10/31 AdSense の再審査「有用性の低いコンテンツ」から。site-principles の「広告の審査」）
// 数えるのは main の .prose の節のうち、関連ツール（related）と計算のあとの「つぎに」（#nx・#159）をのぞいた見える文字（表・見出し・図・空白はのぞく）。
// 対象は公開中の計算ページと返礼品（noindex のページはのぞく）。OWN_STRICT が false のあいだは一覧を出すだけで止めない
const OWN_MIN = 900;
const OWN_STRICT = true; // 10/31 #98：全部の計算ページが OWN_MIN をこえたので、900字未満で止める
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const ownText = (html) => {
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  return [...main.matchAll(/<section class="prose" aria-labelledby="([^"]+)">([\s\S]*?)<\/section>/g)]
    .filter((m) => m[1] !== 'related' && m[1] !== 'nx-h' && !m[1].startsWith('ym-')) // 関連ツールと、読みものの棚が出す節（ym-。この計算の読みもの・自分の数字で確かめる・出典・よくある質問・ほかの読みもの・一覧）
    .map((m) =>
      m[2]
        .replace(/<(table|script|style|svg|h2)\b[\s\S]*?<\/\1>/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENT[e]),
    )
    .join('')
    .replace(/\s+/g, '');
};
const shortPages = [];
for (const t of TOOLS.filter((x) => x.published)) {
  const f = join(DIST, toolUrl(t), 'index.html');
  if (!existsSync(f)) continue;
  const html = readFileSync(f, 'utf8');
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) continue;
  const n = [...ownText(html)].length;
  if (n < OWN_MIN) shortPages.push([toolUrl(t), n]);
}
if (shortPages.length) {
  const list = shortPages.sort((a, b) => a[1] - b[1]).map(([u, n]) => `${u} ${n}字`).join('、');
  if (OWN_STRICT) for (const [u, n] of shortPages) fail(u, `自分の文が${OWN_MIN}字未満（${n}字）。しくみ・使う場面の例・まちがえやすいところを足す`);
  else console.log(`（自分の文が${OWN_MIN}字未満のページ ${shortPages.length}：${list}）`);
}

// 読みもの（#131）：/yomimono/<slug>/ の自分の文（body の .prose の節。棚が出す ym- の節はのぞく）は 1,200字以上。一覧のページは数えない
const YOMI_MIN = 1200;
for (const file of htmlFiles) {
  const rel = '/' + relative(DIST, file).replace(/index\.html$/, '');
  if (!/^\/yomimono\/[^/]+\/$/.test(rel)) continue;
  const n = [...ownText(readFileSync(file, 'utf8'))].length;
  if (n < YOMI_MIN) fail(rel, `読みものの自分の文が${YOMI_MIN}字未満（${n}字）。書き足す（同じことの言いかえで増やさない）`);
}
const feed = join(DIST, 'yomimono', 'feed.xml');
if (existsSync(join(DIST, 'yomimono', 'index.html')) !== existsSync(feed)) fail('/yomimono/feed.xml', '一覧と RSS のどちらかだけがある');

// 同じ形のページの重なり（10/31 #98）：組の中の2ページで、自分の文の中の同じ文（。？で区切った8字以上）が、
// 文の少ないほうの3割をこえたら止める。同じ形のページを、ページごとにちがう中身にするため
const SAME_MAX = 0.3;
const SAME_GROUPS = [
  ['10', '15', '20', '30', '40', '50'].map((r) => `/waribiki/${r}/`),
  ['denki-moufu', 'hot-carpet', 'ceramic-heater', 'oil-heater', 'kotatsu'].map((s) => `/${s}/`),
];
const sentencesOf = (url) => {
  const f = join(DIST, url, 'index.html');
  return existsSync(f) ? new Set(ownText(readFileSync(f, 'utf8')).split(/[。？]/).filter((x) => [...x].length >= 8)) : null;
};
for (const group of SAME_GROUPS) {
  const sets = group.map((u) => [u, sentencesOf(u)]).filter(([, s]) => s && s.size);
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const [ua, a] = sets[i];
      const [ub, b] = sets[j];
      const same = [...a].filter((x) => b.has(x)).length;
      if (same / Math.min(a.size, b.size) > SAME_MAX) fail(`${ua}・${ub}`, `同じ文が多い（${same}文）。ページごとにちがう中身にする`);
    }
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} 件の問題:\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${htmlFiles.length} ページ・${files.length} ファイルを点検しました`);
