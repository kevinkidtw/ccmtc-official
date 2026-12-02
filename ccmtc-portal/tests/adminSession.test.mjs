import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ADMIN_MAX_AGE, adminKey, safeEqual, signAdminSession, verifyAdminSession, isAdminRequest,
} from '../src/lib/adminSession.mjs';

const KEY = adminKey('test-admin-token');
const NOW = Date.UTC(2026, 11, 2, 8, 0, 0);

test('沒有 ADMIN_TOKEN 就沒有金鑰，一律拒絕', () => {
  assert.equal(adminKey(''), null);
  assert.equal(adminKey(undefined), null);
  assert.equal(verifyAdminSession(signAdminSession(KEY, NOW), null, NOW), false);
  assert.equal(isAdminRequest({ cookie: 'x', token: 'x' }, ''), false);
});

test('簽出的 cookie 不含 ADMIN_TOKEN，12 小時內有效、到期後失效', () => {
  const cookie = signAdminSession(KEY, NOW);
  assert.ok(!cookie.includes('test-admin-token'));
  assert.match(cookie, /^v1\.\d+\.[\w-]+$/);
  assert.equal(verifyAdminSession(cookie, KEY, NOW), true);
  assert.equal(verifyAdminSession(cookie, KEY, NOW + (ADMIN_MAX_AGE - 60) * 1000), true);
  assert.equal(verifyAdminSession(cookie, KEY, NOW + ADMIN_MAX_AGE * 1000), false);
});

test('竄改到期時間、簽章，或換了 ADMIN_TOKEN 都會失效', () => {
  const cookie = signAdminSession(KEY, NOW);
  const [v, exp, sig] = cookie.split('.');
  assert.equal(verifyAdminSession(`${v}.${Number(exp) + 86400}.${sig}`, KEY, NOW), false);
  assert.equal(verifyAdminSession(`${v}.${exp}.${sig.slice(0, -2)}AA`, KEY, NOW), false);
  assert.equal(verifyAdminSession(`v2.${exp}.${sig}`, KEY, NOW), false);
  assert.equal(verifyAdminSession(cookie, adminKey('another-token'), NOW), false);
  for (const junk of ['', 'abc', 'v1.abc.def', 'v1..', null, undefined, 42]) {
    assert.equal(verifyAdminSession(junk, KEY, NOW), false, String(junk));
  }
});

test('isAdminRequest：有效 cookie 或正確 token 才通過', () => {
  const cookie = signAdminSession(KEY, NOW);
  assert.equal(isAdminRequest({ cookie }, 'test-admin-token', NOW), true);
  assert.equal(isAdminRequest({ token: 'test-admin-token' }, 'test-admin-token', NOW), true);
  assert.equal(isAdminRequest({ token: 'test-admin-toke' }, 'test-admin-token', NOW), false);
  assert.equal(isAdminRequest({ cookie: 'forged', token: '' }, 'test-admin-token', NOW), false);
  assert.equal(isAdminRequest({}, 'test-admin-token', NOW), false);
});

test('safeEqual：長度不同、型別不對都回 false', () => {
  assert.equal(safeEqual('abc', 'abc'), true);
  assert.equal(safeEqual('abc', 'abcd'), false);
  assert.equal(safeEqual('abc', null), false);
  assert.equal(safeEqual(undefined, undefined), false);
});

test('ccmtc-results 的 adminSession.mjs 與這份完全相同', () => {
  const other = new URL('../../ccmtc-results/src/lib/adminSession.mjs', import.meta.url);
  if (!existsSync(other)) return; // 單獨 clone 主站 repo 時沒有成果系統，略過
  const mine = readFileSync(new URL('../src/lib/adminSession.mjs', import.meta.url), 'utf8');
  assert.equal(readFileSync(other, 'utf8'), mine, '兩份 adminSession.mjs 不同步，請把主站這份複製過去');
});
