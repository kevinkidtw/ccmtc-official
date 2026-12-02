import { NextResponse } from 'next/server';
import { getBaseOrigin } from '@/lib/siteAuth';
import { createLoginLimiter, isSameOrigin } from '@/lib/teacherAuth.mjs';
import { clientIp } from '@/lib/teacherSession';
import { safeEqual } from '@/lib/adminSession.mjs';
import { setAdminCookie } from '@/lib/adminAuth';

// 統一後台登入（2026-12-02）。
// - 比對 ADMIN_PASSWORD（好記的登入密碼）；沒設定時暫時沿用 ADMIN_TOKEN，部署前後不會斷線。
// - 成功後發簽章的 HttpOnly cookie（12 小時），網址與回應都不會出現 ADMIN_TOKEN。
// - 次數限制兩層：同一 IP 15 分鐘失敗 5 次，或全站 15 分鐘失敗 30 次（防假造 IP 分散猜測）。
const perIp = globalThis.__adminLoginPerIp || (globalThis.__adminLoginPerIp = createLoginLimiter({ max: 5 }));
const global = globalThis.__adminLoginGlobal || (globalThis.__adminLoginGlobal = createLoginLimiter({ max: 30 }));
const GLOBAL_KEY = 'all';

const json = (data, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req) {
  if (!isSameOrigin(req.headers.get('origin'), getBaseOrigin(req))) return json({ error: '來源不正確' }, 403);
  const expected = process.env.ADMIN_PASSWORD || process.env.ADMIN_TOKEN;
  if (!process.env.ADMIN_TOKEN || !expected) return json({ error: '伺服器未完成設定' }, 503);

  const ip = clientIp(req);
  if (perIp.blocked(ip) || global.blocked(GLOBAL_KEY)) {
    return json({ error: '嘗試次數過多，請 15 分鐘後再試' }, 429);
  }

  let body;
  try { body = await req.json(); } catch { return json({ error: '格式錯誤' }, 400); }
  const password = String(body?.password || '');

  if (!safeEqual(password, expected)) {
    perIp.fail(ip);
    global.fail(GLOBAL_KEY);
    return json({ error: '密碼錯誤，請重新輸入' }, 401);
  }
  perIp.reset(ip);
  const res = json({ success: true });
  setAdminCookie(res);
  return res;
}
