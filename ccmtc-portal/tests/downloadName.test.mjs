import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeDownloadName, contentDisposition, downloadHref } from '../src/lib/downloadName.mjs';

test('sanitizeDownloadName：保留中文檔名', () => {
  assert.equal(sanitizeDownloadName('AI燈光畫教學簡報.pptx', '.pptx'), 'AI燈光畫教學簡報.pptx');
  assert.equal(sanitizeDownloadName('學習單.DOCX', '.docx'), '學習單.docx');
});

test('sanitizeDownloadName：副檔名強制為實際檔案類型', () => {
  assert.equal(sanitizeDownloadName('evil.html', '.pdf'), 'evil.html.pdf');
  assert.equal(sanitizeDownloadName('沒有副檔名', '.tb'), '沒有副檔名.tb');
  assert.equal(sanitizeDownloadName('README', ''), 'README');
});

test('sanitizeDownloadName：去掉路徑與危險字元', () => {
  assert.equal(sanitizeDownloadName('../../etc/passwd', '.pdf'), 'passwd.pdf');
  assert.equal(sanitizeDownloadName('C:\\a\\b.pdf', '.pdf'), 'b.pdf');
  assert.equal(sanitizeDownloadName('a"b<c>\r\nd.pdf', '.pdf'), 'abcd.pdf');
  assert.equal(sanitizeDownloadName('...hidden.pdf', '.pdf'), 'hidden.pdf');
});

test('sanitizeDownloadName：空值或清理後為空回 null', () => {
  assert.equal(sanitizeDownloadName(null, '.pdf'), null);
  assert.equal(sanitizeDownloadName('', '.pdf'), null);
  assert.equal(sanitizeDownloadName('...', '.pdf'), null);
  assert.equal(sanitizeDownloadName('///', '.pdf'), null);
});

test('sanitizeDownloadName：長度上限 150', () => {
  const out = sanitizeDownloadName('字'.repeat(400) + '.pptx', '.pptx');
  assert.equal(out.length, 150);
  assert.ok(out.endsWith('.pptx'));
});

test('contentDisposition：ASCII 後備 + UTF-8 檔名，標頭不含非 ASCII', () => {
  const h = contentDisposition('attachment', "水火箭 (二節)'s.pptx");
  assert.match(h, /^attachment; filename="[\x20-\x7e]+"; filename\*=UTF-8''/);
  assert.ok(/^[\x20-\x7e]+$/.test(h));
  const enc = h.split("UTF-8''")[1];
  assert.equal(decodeURIComponent(enc), "水火箭 (二節)'s.pptx");
  assert.ok(!/[()'*]/.test(enc));
  assert.equal(contentDisposition('inline', 'a.pdf'), `inline; filename="a.pdf"; filename*=UTF-8''a.pdf`);
});

test('downloadHref：只替上傳檔加 ?name=', () => {
  assert.equal(downloadHref('/api/uploads/1-ab.pptx', '簡報.pptx'), '/api/uploads/1-ab.pptx?name=' + encodeURIComponent('簡報.pptx'));
  assert.equal(downloadHref('/course-files/rockbot-slides.pptx', 'x.pptx'), '/course-files/rockbot-slides.pptx');
  assert.equal(downloadHref('/api/uploads/1-ab.pptx', null), '/api/uploads/1-ab.pptx');
  assert.equal(downloadHref(null, 'x'), null);
});
