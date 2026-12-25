import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateApplication, isEmail, normalizeEmail, isBot, approvedEmails } from '../src/lib/printApplication.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { AI_PROMPT, COMMON_SIZE, MACHINES, SHOTS, TROUBLES } from '../src/config/printGuide.mjs';

const ok = { school: '範例國小', name: '王小明', email: 'Test.Teacher@Example.com ', consent: true };

test('申請：整理欄位，Email 轉小寫，狀態等多餘欄位不會帶入', () => {
  const { data } = validateApplication({ ...ok, name: ' 王\u202e小明\n', status: 'approved', id: 'x' });
  assert.deepEqual(data, { school: '範例國小', name: '王 小明', email: 'test.teacher@example.com', wantsAi: false });
  assert.equal(validateApplication({ ...ok, wantsAi: 'yes' }).data.wantsAi, false);
  assert.equal(validateApplication({ ...ok, wantsAi: true }).data.wantsAi, true);
});

test('申請：缺欄位、過長、未同意都退回', () => {
  for (const bad of [{ school: '' }, { name: '  ' }, { name: '王'.repeat(41) }, { school: ['a'] }, { email: 'abc' },
    { email: { a: 1 } }, { consent: false }, { consent: 'true' }]) {
    assert.ok(validateApplication({ ...ok, ...bad }).error, JSON.stringify(bad));
  }
  assert.ok(validateApplication(null).error);
});

test('Email：擋下會混進多筆或特殊字元的寫法', () => {
  for (const e of ['a@b.tw', 'a.b+c@mail.edu.tw']) assert.ok(isEmail(e), e);
  for (const e of ['a@b', 'a b@c.tw', 'a@b.tw,c@d.tw', 'a@b.tw\nc@d.tw', '=cmd@b.tw', '"a"@b.tw', 'a..b@c.tw', 'a.@c.tw', '@c.tw',
    `${'a'.repeat(65)}@b.tw`]) assert.ok(!isEmail(normalizeEmail(e)), e);
});

test('隱藏欄位有值視為自動程式', () => {
  assert.ok(isBot({ website: 'http://x' }));
  assert.ok(!isBot({ website: ' ' }) && !isBot({}) && !isBot(null));
});

test('只複製已通過的 Email，去重複並排序', () => {
  assert.equal(approvedEmails([
    { status: 'approved', email: 'b@x.tw' }, { status: 'pending', email: 'p@x.tw' },
    { status: 'approved', email: 'a@x.tw' }, { status: 'approved', email: 'a@x.tw' }, { status: 'rejected', email: 'r@x.tw' },
  ]), 'a@x.tw\nb@x.tw');
  assert.equal(approvedEmails([]), '');
});

test('教學內容：共同範圍取最小值，提示詞用同一組數字，公開內容不含 Email', () => {
  assert.deepEqual(COMMON_SIZE, [256, 256, 256]);
  assert.ok(AI_PROMPT.includes('256 × 256 × 256 mm'));
  assert.doesNotMatch(JSON.stringify({ AI_PROMPT, MACHINES, TROUBLES }), /[^\s"]+@[^\s"]+\.[a-z]/i);
});

test('操作截圖：檔案存在，且有替代文字與尺寸', () => {
  for (const image of Object.values(SHOTS).flatMap(s => s.images)) {
    assert.match(image.src, /^\/print-guide\/[a-z0-9-]+\.(png|jpg)$/);
    assert.ok(existsSync(new URL(`../public${image.src}`, import.meta.url)), image.src);
    assert.ok(image.alt && image.width > 0 && image.height > 0, image.src);
  }
});

test('教學頁：下班後只印已清理的機台，且標記限上班時間', () => {
  const page = readFileSync(new URL('../src/app/print/page.jsx', import.meta.url), 'utf8');
  for (const text of ['「列印板已清理」', '「列印板未清理」', '標記已清理（只限上班時間）', '不要用「Any A2L」']) assert.ok(page.includes(text), text);
  assert.ok(!page.includes('畫面變亮再判斷'));
});

test('教學頁：登入會自動跳轉，公用電腦有完整登出連結', () => {
  const page = readFileSync(new URL('../src/app/print/page.jsx', import.meta.url), 'utf8');
  for (const text of ['請先不要按，等約 3–5 秒會自動跳轉進去', '用公用電腦時，記得完整登出', '<a href="https://print.ccmtc.tw/cdn-cgi/access/logout" target="_blank"']) assert.ok(page.includes(text), text);
  assert.ok(!page.includes('如果又看到登入畫面'));
});

test('教學頁機台清單：三台 A2L 與一台 A1，共同列印範圍不變', () => {
  assert.deepEqual(MACHINES.map(m => [m.model, m.names]), [
    ['A2L', ['車中A2L_01', '車中A2L_02', '車中A2L_03']],
    ['A1', ['車中A1_02']],
  ]);
  assert.deepEqual(COMMON_SIZE, [256, 256, 256]);
});

test('教學頁方法 B：貼一行指令、貼投件碼；沒有寫死的安裝網址', () => {
  const page = readFileSync(new URL('../src/app/print/page.jsx', import.meta.url), 'utf8');
  for (const text of ['貼上一行指令', '補裝缺少的軟體', '等測試切片', '貼上投件碼', '準備中', 'INSTALL_PUBLIC && filesReady()', '也不要貼給 AI', '每位老師各一組', '不會自動加支撐']) assert.ok(page.includes(text), text);
  for (const text of ['金鑰是老師們共用的', '檔名請寫上學校和姓名', '.zip', 'teacher.sh', 'teacher.cmd']) assert.ok(!page.includes(text), text);
});
