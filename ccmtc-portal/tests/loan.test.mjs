import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateLoan, dueDateError, reminderDate, needsReminder, taipeiDate, isDate, isJpeg, duplicateAssets, assetKey, MAX_ITEMS,
} from '../src/lib/loan.mjs';
import { buildMail, manageUrl } from '../src/lib/loanMail.mjs';
import { signLookup, readLookup, LOOKUP_DAYS, reviewToken, isReviewToken } from '../src/lib/loanLookup.mjs';

const today = '2026-12-23';
const ok = { school: '範例國小', name: '王小明', email: 'T@Example.com', dueDate: '2027-03-01', consent: true, items: [{ name: '雷射切割機', assetNo: '314-01', photo: 0 }] };

test('台灣日期：UTC 16:00 之後算隔天', () => {
  assert.equal(taipeiDate(Date.parse('2026-12-23T15:59:59Z')), '2026-12-23');
  assert.equal(taipeiDate(Date.parse('2026-12-23T16:00:00Z')), '2026-12-24');
  assert.ok(isDate('2028-02-29'));
  for (const bad of ['2027-02-29', '2027-2-1', '', null, '2027-13-01']) assert.equal(isDate(bad), false);
});

test('借用：正常資料只留下需要的欄位', () => {
  const { data } = validateLoan({ ...ok, status: 'returned', token: 'x' }, 1, today);
  assert.deepEqual(data, { school: '範例國小', name: '王小明', email: 't@example.com', dueDate: '2027-03-01', items: [{ name: '雷射切割機', assetNo: '314-01', noTag: false, photo: 0 }] });
});

test('借用：沒有財產標籤時必填內容物，不留編號，信中會標示', () => {
  const item = { name: '十字起子 5 支、電鑽 1 台', assetNo: '亂填', noTag: true, photo: 0 };
  const { data } = validateLoan({ ...ok, items: [item] }, 1, today);
  assert.deepEqual(data.items, [{ ...item, assetNo: '' }]);
  assert.ok(buildMail('created', { ...data, token: 'abc' }, 'https://ccmtc.tw').text.includes('電鑽 1 台（無財產標籤）'));
  assert.ok(validateLoan({ ...ok, items: [{ ...item, name: '工'.repeat(200) }] }, 1, today).data);
  assert.ok(validateLoan({ ...ok, items: [{ ...item, name: '工'.repeat(201) }] }, 1, today).error);
  assert.ok(validateLoan({ ...ok, items: [{ ...item, name: ' ' }] }, 1, today).error);
  assert.ok(validateLoan({ ...ok, items: [{ ...item, noTag: false, name: '工'.repeat(81) }] }, 1, today).error);
});

test('借用：缺欄位、照片對不上、未同意都退回', () => {
  const item = ok.items[0];
  for (const [bad, photos = 1] of [
    [{ school: '' }], [{ name: ' ' }], [{ email: 'a@b' }], [{ dueDate: today }], [{ dueDate: '2028-01-01' }], [{ consent: 'true' }],
    [{ items: [] }], [{ school: 'https://a.example' }], [{ name: 'www.a.example' }], [{ items: [{ ...item, name: '點 a.example/x' }] }], [{ items: [{ ...item, name: '' }] }], [{ items: [{ ...item, photo: 1 }] }], [{ items: [{ ...item, photo: '0' }] }],
    [{ items: Array(MAX_ITEMS + 1).fill(item) }], [{}, 0], [{}, 2], [{}, 9],
  ]) assert.ok(validateLoan({ ...ok, ...bad }, photos, today).error, JSON.stringify(bad));
  assert.ok(validateLoan(null, 1, today).error);
});

test('借用：一般品名裡的英文、斜線和小數點不受影響', () => {
  for (const name of ['micro:bit V2.2', 'Arduino Node.js 教材', 'LEGO SPIKE 3.0/擴充組']) assert.ok(validateLoan({ ...ok, items: [{ ...ok.items[0], name }] }, 1, today).data, name);
});

test('延長：一定要比原本晚，逾期後也能延長', () => {
  assert.ok(dueDateError('2027-03-01', today, '2027-03-01'));
  assert.ok(dueDateError('2027-02-01', today, '2027-03-01'));
  assert.equal(dueDateError('2027-04-01', today, '2027-03-01'), null);
  assert.equal(dueDateError('2026-12-30', today, '2026-12-01'), null);
  assert.ok(dueDateError('2026-12-20', today, '2026-12-01'));
});

test('提醒日：一個月前；短期改為 7 天前或 1 天前', () => {
  assert.equal(reminderDate(today, '2027-03-31'), '2027-03-01');
  assert.equal(reminderDate(today, '2027-01-23'), '2026-12-24'); // 31 天
  assert.equal(reminderDate(today, '2027-01-22'), '2027-01-15'); // 剛好 30 天
  assert.equal(reminderDate(today, '2026-12-30'), '2026-12-29'); // 7 天
  assert.equal(reminderDate(today, '2026-12-24'), null);
});

test('提醒信：同一期限只寄一次、可補寄、延長後重新計算、歸還後不寄', () => {
  const loan = { status: 'active', dueSetOn: today, dueDate: '2027-03-31', reminderSentFor: null };
  assert.equal(needsReminder(loan, '2027-02-28'), false);
  assert.equal(needsReminder(loan, '2027-03-01'), true);
  assert.equal(needsReminder(loan, '2027-03-10'), true);
  assert.equal(needsReminder(loan, '2027-04-01'), false);
  assert.equal(needsReminder({ ...loan, reminderSentFor: '2027-03-31' }, '2027-03-02'), false);
  assert.equal(needsReminder({ ...loan, status: 'returned' }, '2027-03-02'), false);
  const extended = { ...loan, dueDate: '2027-06-30', dueSetOn: '2027-03-05', reminderSentFor: '2027-03-31' };
  assert.equal(needsReminder(extended, '2027-03-06'), false);
  assert.equal(needsReminder(extended, '2027-05-31'), true);
});

test('信件：跳脫 HTML、帶連結，代碼放在 # 後面', () => {
  const loan = { ...ok, name: '<img src=x>', token: 'abc', items: [{ name: '"><script>', assetNo: null }] };
  for (const kind of ['created', 'extended', 'reminder']) {
    const m = buildMail(kind, loan, 'https://ccmtc.tw');
    assert.ok(!m.html.includes('<img') && !m.html.includes('<script'));
    assert.ok(m.text.includes('https://ccmtc.tw/loan/manage#abc'));
    assert.ok(!/[\r\n]/.test(m.subject));
  }
  assert.equal(new URL(manageUrl('https://ccmtc.tw', 'abc')).pathname, '/loan/manage');
});

test('照片只收 JPEG；重複借出的編號會標示', () => {
  assert.equal(isJpeg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)])), true);
  assert.equal(isJpeg(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">'.padEnd(200))), false);
  assert.equal(isJpeg(null), false);
  const loan = (assetNo, status = 'active') => ({ status, items: [{ assetNo }] });
  assert.deepEqual([...duplicateAssets([loan('314-01'), loan('３１４ 01'), loan('9'), loan('9', 'returned'), loan(null), loan(null)])], [assetKey('314-01')]);
});

test('查詢連結：只認自己的簽章與期限，改內容或換金鑰都無效', () => {
  const t0 = Date.parse('2026-12-24T00:00:00Z');
  const token = signLookup('a@example.com', 'k1', t0);
  assert.equal(readLookup(token, 'k1', t0), 'a@example.com');
  assert.equal(readLookup(token, 'k1', t0 + LOOKUP_DAYS * 86400000), null);
  assert.equal(readLookup(token, 'k2', t0), null);
  assert.equal(readLookup(token, '', t0), null);
  const forged = Buffer.from(JSON.stringify({ e: 'b@example.com', x: t0 * 2 })).toString('base64url');
  for (const bad of [`${forged}.${token.split('.')[1]}`, `${token}.x`, forged, '', null, 'a.b']) assert.equal(readLookup(bad, 'k1', t0), null);
});

test('舊紀錄沒有歸還日期時不寄提醒', () => {
  assert.equal(needsReminder({ status: 'active', dueDate: null, dueSetOn: null, reminderSentFor: null }, today), false);
});

test('核對頁：代碼只認自己的，姓名遮字，只列需要核對的舊紀錄', async () => {
  const { maskName, needsCheck, checkQuestion, resolveNote } = await import('../src/lib/loan.mjs');
  const t = reviewToken('k1');
  assert.ok(isReviewToken(t, 'k1'));
  for (const bad of [reviewToken('k2'), '', null, `${t}x`]) assert.equal(isReviewToken(bad, 'k1'), false);
  assert.equal(isReviewToken(t, ''), false);
  assert.deepEqual(['王小明', '王明', '小明主任', '王老師', '王小明老師', '（未填）'].map(maskName), ['王○明', '王○', '小○主任', '王老師', '王○明老師', '']);
  const base = { imported: true, status: 'active', dueDate: null, note: null };
  assert.ok(needsCheck(base));
  assert.ok(needsCheck({ ...base, status: 'returned', note: '甲\n待核對：還了嗎？' }));
  for (const no of [{ imported: false }, { dueDate: '2027-01-01' }, { status: 'returned', note: '甲' }]) assert.equal(needsCheck({ ...base, ...no }), false);
  assert.equal(checkQuestion('聯絡手機 0900\n待核對：還了嗎？'), '還了嗎？');
  assert.equal(resolveNote('甲\n待核對：還了嗎？', '核對結果'), '甲\n核對結果');
});

test('核對回覆：還在使用要有日期、Email 和同意；其他情況要說明', async () => {
  const { validateReview } = await import('../src/lib/loan.mjs');
  const using = { answer: 'using', dueDate: '2027-01-20', email: 'A@Example.com', consent: true };
  assert.equal(validateReview(using, '2026-12-25').data.email, 'a@example.com');
  assert.deepEqual(validateReview({ answer: 'returned', email: 'a@b.tw' }, '2026-12-25').data, { answer: 'returned', note: null, dueDate: null, email: null });
  for (const bad of [{ ...using, dueDate: '2026-12-25' }, { ...using, email: 'x' }, { ...using, consent: false }, { answer: 'other' }, { answer: 'toString' }, { answer: 'returned', note: 'https://x.tw' }, null]) {
    assert.ok(validateReview(bad, '2026-12-25').error);
  }
});
