// レシピの人数換算の印刷（#230）：作る分量のメモを A4 1枚に。ボタンと印刷の CSS はこのページだけ
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { setInlineScripts } from '../src/layout.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
setInlineScripts(Object.fromEntries(readdirSync(join(HERE, '../src/client')).filter((f) => f.endsWith('.js')).map((f) => [f, '/* */'])));
const html = async (name) => (await import(`../src/pages/${name}.mjs`)).default().html;

test('レシピの人数換算：「印刷する」はメモの段のいちばん前で、はじめは隠す。印刷の CSS は A4 で、メモのほかは出さない', async () => {
  const h = await html('recipe');
  const bar = h.match(/<div class="cm-add" id="cm-bar"[^>]*>(.*?)<\/div>/s)[1];
  assert.match(bar, /^<button type="button" class="tool-btn" id="rc-print" hidden>印刷する<\/button>/);
  assert.match(h, /@media print\{@page\{size:A4;margin:14mm\}/);
  assert.match(h, /\.calc>:not\(\.dish-stage\)/); // 人数・入力欄・写真の読み取り・メモの段は出さない
  assert.match(h, /\.dish-stage>:not\(\.memo\):not\(\.rc-made\)/); // お皿の絵と倍率は出さない
  assert.match(h, /\.site-header,\.site-footer/);
  assert.match(h, /<p class="rc-made">サクッと計算 レシピの人数換算　https:\/\/sakutto-keisan\.com\/recipe\/<\/p>/);
  // 印刷の字は12px より小さくしない
  const css = h.match(/@media print\{@page\{size:A4;margin:14mm\}.*?\}\}/s)[0];
  for (const m of css.matchAll(/\.memo[^{]*\{[^}]*font-size:(\d+)px/g)) assert.ok(Number(m[1]) >= 12, m[0]);
});

test('ほかの料理のページには、レシピの印刷が入らない', async () => {
  for (const name of ['enbun-noudo', 'kondate']) {
    const h = await html(name);
    assert.ok(!h.includes('rc-print'), name);
    assert.ok(!h.includes('rc-made'), name);
  }
});
