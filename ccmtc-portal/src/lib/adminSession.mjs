// 管理者登入 session（2026-12-02）。
// ⚠️ ccmtc-portal 與 ccmtc-results 各有一份 src/lib/adminSession.mjs，內容必須完全相同
//    （兩個容器各自建置，無法互相 import）；portal 的 tests/adminSession.test.mjs 會比對兩份。
//
// 機制：主站 /api/admin/login 驗證 ADMIN_PASSWORD 後，發一個簽章的 HttpOnly cookie。
// 簽章金鑰由 ADMIN_TOKEN 衍生，兩個容器讀同一份 .env，所以成果系統也能驗同一個 cookie。
// cookie 內只有「版本.到期時間.簽章」，沒有任何機密；改 ADMIN_TOKEN 會讓所有登入立即失效。
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_COOKIE = 'ccmtc_admin';
export const ADMIN_MAX_AGE = 12 * 60 * 60; // 秒；12 小時後要重新登入

/** 由 ADMIN_TOKEN 衍生簽章金鑰；沒有 ADMIN_TOKEN 回 null（管理功能整個停用）。 */
export function adminKey(adminToken) {
  if (!adminToken) return null;
  return createHash('sha256').update(`ccmtc-admin-session:v1:${adminToken}`).digest();
}

/** 固定時間比對兩個字串，避免從回應時間推測內容。 */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

const sign = (payload, key) => createHmac('sha256', key).update(payload).digest('base64url');

export function signAdminSession(key, now = Date.now()) {
  const exp = Math.floor(now / 1000) + ADMIN_MAX_AGE;
  const payload = `v1.${exp}`;
  return `${payload}.${sign(payload, key)}`;
}

export function verifyAdminSession(value, key, now = Date.now()) {
  if (!key || typeof value !== 'string') return false;
  const parts = value.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const exp = Number(parts[1]);
  if (!Number.isInteger(exp) || exp * 1000 <= now) return false;
  return safeEqual(parts[2], sign(`${parts[0]}.${parts[1]}`, key));
}

/**
 * 管理者請求判斷：有效的登入 cookie，或帶 ADMIN_TOKEN（給腳本用的 x-admin-token 標頭；
 * 網址 ?token= 為舊後台的過渡相容，後台頁面已不再使用）。
 */
export function isAdminRequest({ cookie, token }, adminToken, now = Date.now()) {
  if (!adminToken) return false;
  if (cookie && verifyAdminSession(cookie, adminKey(adminToken), now)) return true;
  return Boolean(token) && safeEqual(token, adminToken);
}
