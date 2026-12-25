import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyCodeCommand, lineMessage, normalizeCode, freeCodes, suggestCodes, noticeProblem, noticeBlocked, buildNotice } from '../src/lib/printNotice.mjs';
import { mkdtempSync, writeFileSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { INSTALL_BASE, INSTALL_FILES, INSTALL_PUBLIC, INSTALL_STEPS, filesReady, installCommands } from '../src/config/printLab.mjs';
import { readInstallFile } from '../src/lib/printLabFiles.js';

const base = 'https://example.com/lab';
const ready = { base, open: true };
const app = { id: 'a', school: '範例國小', name: '王小明老師', email: 'test@example.com', status: 'approved', wantsAi: true, teacherCode: 'T02' };
const at = n => new Date(2026, 0, n).toISOString();

test('代號：統一成 T02 的寫法，其他格式退回', () => {
  for (const [v, want] of [['T02', 'T02'], [' t2 ', 'T02'], ['Ｔ０３', 'T03'], ['T010', 'T10'], ['T123', 'T123']]) assert.equal(normalizeCode(v), want, v);
  for (const v of ['', 'T0', 'T00', 'T1234', '02', 'T-2', 'T2a', 'PL1.abc', null, 2, ['T02']]) assert.equal(normalizeCode(v), null, String(v));
});

test('建議代號：依核准順序，跳過用過和停用的，只給要用 AI 且還沒有代號的老師', () => {
  const rows = [
    { id: 'late', status: 'approved', wantsAi: true, reviewedAt: at(9) },
    { id: 'early', status: 'approved', wantsAi: true, reviewedAt: at(3) },
    { id: 'has', status: 'approved', wantsAi: true, teacherCode: 'T02', reviewedAt: at(1) },
    { id: 'noAi', status: 'approved', wantsAi: false, reviewedAt: at(1) },
    { id: 'wait', status: 'pending', wantsAi: true, reviewedAt: null },
  ];
  assert.deepEqual(freeCodes(rows, ['T01'], 5), ['T03', 'T04', 'T05']);
  assert.deepEqual(suggestCodes(rows, ['T01'], 5), { early: 'T03', late: 'T04' });
  assert.deepEqual(suggestCodes(rows, ['T01'], 3), { early: 'T03' });
  assert.deepEqual(suggestCodes(rows, ['T01'], 2), {});
});

test('安裝指令：寫法和老師版 README 相同', () => {
  assert.match(INSTALL_BASE, /^https:\/\/[^/]+\/[^/]+$/);
  assert.deepEqual(installCommands(base).map(c => c.command), [
    'powershell -ExecutionPolicy Bypass -c "irm https://example.com/lab/setup.ps1 | iex"',
    'bash -c "$(curl -fsSL https://example.com/lab/setup.sh)"',
  ]);
  assert.ok(INSTALL_STEPS.every(s => s.todo && s.ok && s.time));
  assert.ok(!/PL1\.|bb_/.test(JSON.stringify([INSTALL_BASE, INSTALL_STEPS])));
});

test('通知信：每一步都有成功的樣子和時間，編號連續，投件碼另外私訊，不提 ARM', () => {
  const m = buildNotice(app, 'https://ccmtc.tw', ready);
  for (const body of [m.text, m.html]) {
    for (const s of ['https://print.ccmtc.tw', 'test@example.com', 'https://ccmtc.tw/print', 'example.com/lab/setup.ps1 | iex', 'curl -fsSL https://example.com/lab/setup.sh', '測試切片成功', '全部完成', '至少 6 GB', '10–20 分鐘', '輸入 p', '「投件代號」，請輸入 T02', '停下來了', 'Runtime\\logs\\setup.log', '請先做到第 7 步', '你的代號是 T02', '投件碼會由中心另外私訊給你',
      '不要轉傳', '不要貼給 AI', '確認板子是空的', '王小明 老師', '直接回覆這封信', '做到第幾步', 'winver', '不可以拍到投件碼', '不要把投件碼寄回來', '不要為了安裝而關閉防毒軟體或 Windows 安全防護']) assert.ok(body.includes(s), s);
    assert.ok(!/ARM|undefined|null|href=""|\{code\}|待補|首位/.test(body));
  }
  const steps = m.text.match(/^\d+(?=\. )/gm).map(Number);
  assert.deepEqual(steps, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(m.text.match(/　成功：/g).length, 9);
  assert.equal(m.text.match(/　時間：約/g).length, 9);
});

test('通知信：首位測試版本加上感謝、回報結果，並由中心人員按開始', () => {
  const m = buildNotice(app, 'https://ccmtc.tw', { ...ready, first: true });
  for (const s of ['第一位測試', '沒預料到的問題', '回信告訴我們結果', '這次先不要按開始，由中心人員']) assert.ok(m.text.includes(s) && m.html.includes(s), s);
  assert.ok(m.subject.includes('首位測試') && !m.text.includes('自己按開始'));
});

test('通知信：沒勾 AI 就沒有安裝內容；安裝網址沒設定時標示待補，而且不能寄', () => {
  const plain = buildNotice({ ...app, wantsAi: false, teacherCode: null }, 'https://ccmtc.tw', ready);
  for (const body of [plain.text, plain.html]) assert.ok(!/安裝|T02|投件碼|winver|待補|href=""|undefined|null/.test(body));
  const early = buildNotice(app, 'https://ccmtc.tw', { base: '' });
  assert.ok(early.html.includes('【待補】') && early.text.includes('【待補】') && !/setup\.(ps1|sh)|undefined/.test(early.html));
  assert.ok(noticeBlocked(app, { base: '', open: true, first: true }));
  assert.equal(noticeBlocked(app, ready), null);
  assert.equal(noticeBlocked({ ...app, wantsAi: false }, { base: '', open: false }), null);
});

test('通知信：使用者填的文字會跳脫', () => {
  const m = buildNotice({ ...app, name: '<img src=x onerror=1>' }, 'https://ccmtc.tw', ready);
  assert.ok(!m.html.includes('<img') && m.html.includes('&lt;img'));
});

test('不能預覽的情況：沒通過、要用 AI 但沒有代號', () => {
  assert.ok(noticeProblem({ ...app, status: 'pending' }) && noticeProblem({ ...app, status: 'rejected' }));
  assert.ok(noticeProblem({ ...app, teacherCode: null }));
  assert.equal(noticeProblem(app), null);
  assert.equal(noticeProblem({ ...app, wantsAi: false, teacherCode: null }), null);
});

test('首位測試期間：教學頁不公開，只有首位測試的信可以寄，並說明教學頁還沒開放', () => {
  assert.equal(INSTALL_PUBLIC, false);
  assert.ok(noticeBlocked(app, { base, open: false }).includes('首位測試'));
  assert.equal(noticeBlocked(app, { base, open: false, first: true }), null);
  const m = buildNotice(app, 'https://ccmtc.tw', { base, open: false, first: true });
  assert.ok(m.text.includes('安裝請照這封信做') && m.html.includes('example.com/lab/setup.ps1'));
  assert.ok(!buildNotice(app, 'https://ccmtc.tw', { base, open: true, first: true }).text.includes('還沒開放'));
});

const sha = b => createHash('sha256').update(b).digest('hex');

test('安裝檔清單：剛好三個、名稱和 SHA-256 正確才算備齊', () => {
  const h = sha('x'), ok = { 'setup.ps1': h, 'setup.sh': h, 'PrintLab-Teacher-v7.zip': h };
  assert.ok(filesReady(ok));
  for (const bad of [{}, { 'setup.ps1': h, 'setup.sh': h }, { ...ok, 'T01.txt': h }, { ...ok, 'setup.sh': '' }, { 'setup.ps1': h, 'setup.sh': h, 'admin.zip': h }]) assert.ok(!filesReady(bad));
});

test('安裝檔下載：只給清單裡且內容相符的檔案，路徑跳脫、admin、codes 都拿不到', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'print-lab-'));
  try {
    for (const n of ['setup.sh', 'setup.ps1', 'T01.txt', 'README.md']) writeFileSync(path.join(dir, n), n);
    const files = { 'setup.sh': sha('setup.sh'), 'setup.ps1': sha('別的內容'), 'T01.txt': sha('T01.txt') };
    assert.equal(String(await readInstallFile('setup.sh', files, dir)), 'setup.sh');
    for (const n of ['setup.ps1', 'T01.txt', 'README.md', '', '../package.json', 'admin/codes/T01.txt', 'constructor', '__proto__']) assert.equal(await readInstallFile(n, files, dir), null, n);
  } finally { rmSync(dir, { recursive: true }); }
});

test('print-lab-files：只有說明和清單裡的檔案，內容相符，指令稿指向正式網址和同一個安裝包', () => {
  const dir = new URL('../print-lab-files/', import.meta.url), names = Object.keys(INSTALL_FILES);
  assert.deepEqual(readdirSync(dir).filter(n => n !== '.DS_Store').sort(), ['README.md', ...names].sort());
  if (!names.length) return; // 還沒放入正式安裝檔
  assert.ok(filesReady());
  const zip = names.find(n => n.endsWith('.zip'));
  for (const n of names) assert.equal(sha(readFileSync(new URL(n, dir))), INSTALL_FILES[n], n);
  for (const n of ['setup.ps1', 'setup.sh']) {
    const text = readFileSync(new URL(n, dir), 'utf8');
    for (const part of [INSTALL_BASE, zip, INSTALL_FILES[zip]]) assert.ok(text.includes(part), `${n} ${part}`);
    assert.ok(!text.includes('__DOWNLOAD_BASE__'));
  }
});

test('LINE 訊息：帶入姓名和代號，首位測試和一般版開頭不同；沒有代號或沒勾 AI 就沒有訊息', () => {
  const m = lineMessage({ ...app, name: '王小明 老師', teacherCode: 'T07' });
  assert.ok(m.startsWith('王小明老師好，這裡是車城科技中心。\n您的 3D 列印 AI 投件已經開通！'));
  assert.equal(m.match(/T07/g).length, 2);
  for (const part of ['ccmtc.tw@gmail.com', '垃圾郵件', '等同密碼', '不要貼給 AI', '把那則訊息刪除', '不要拍到投件碼']) assert.ok(m.includes(part), part);
  const first = lineMessage({ ...app, teacherCode: 'T01' });
  assert.ok(first.includes('第一位測試的老師') && !first.includes('已經開通'));
  assert.equal(lineMessage({ ...app, teacherCode: null }), '');
  assert.equal(lineMessage({ ...app, wantsAi: false }), '');
});

test('複製投件碼的指令：T01 直接讀檔，其他用批次工具；格式不對就沒有指令', () => {
  assert.equal(copyCodeCommand('T01'), 'pbcopy < ~/Projects/PrintLab老師版/admin/codes/T01.txt');
  assert.ok(copyCodeCommand('T02').endsWith('/admin/batch_codes.py copy T02'));
  for (const bad of ['', null, 'T02; rm x', '../T02']) assert.equal(copyCodeCommand(bad), '');
});
