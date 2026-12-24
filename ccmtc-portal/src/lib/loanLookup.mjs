/**
 * 「查詢我的借用」連結的簽章代碼（純函式）。
 * 老師輸入 Email，系統只把連結寄到那個信箱；能收信的人才看得到自己的借用。
 * 代碼是「內容.簽章」，不必存資料庫，7 天後失效，失效後再查一次就好。
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const LOOKUP_DAYS = 7;

const keyOf = adminToken => createHash('sha256').update(`ccmtc-loan-lookup-v1:${adminToken}`).digest();
const sign = (payload, adminToken) => createHmac('sha256', keyOf(adminToken)).update(payload).digest();

export function signLookup(email, adminToken, now = Date.now()) {
  if (!adminToken) throw new Error('ADMIN_TOKEN 未設定');
  const payload = Buffer.from(JSON.stringify({ e: email, x: now + LOOKUP_DAYS * 86400000 })).toString('base64url');
  return `${payload}.${sign(payload, adminToken).toString('base64url')}`;
}

/** 有效時回傳 Email，否則 null。 */
export function readLookup(token, adminToken, now = Date.now()) {
  if (!adminToken || typeof token !== 'string' || token.length > 600) return null;
  const [payload, mac, extra] = token.split('.');
  if (!payload || !mac || extra !== undefined) return null;
  const got = Buffer.from(mac, 'base64url');
  const want = sign(payload, adminToken);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  const { e, x } = JSON.parse(Buffer.from(payload, 'base64url'));
  return x > now ? e : null;
}
