import { NextResponse } from 'next/server';
import { getBaseOrigin, safeEqual } from '@/lib/siteAuth';
import { createLoginLimiter, isSameOrigin } from '@/lib/teacherAuth.mjs';
import { clientIp } from '@/lib/teacherSession';

// 統一後台登入（2026-12-02 起取代成果系統的 /results/admin 登入）。
// 密碼就是 NAS .env 的 ADMIN_TOKEN（主站與成果系統兩個容器共用同一組），
// 驗證通過才回傳 token，前端再導向 /admin-center/<token>。
const limiter = globalThis.__adminLoginLimiter || (globalThis.__adminLoginLimiter = createLoginLimiter());

const json = (data, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req) {
  if (!isSameOrigin(req.headers.get('origin'), getBaseOrigin(req))) return json({ error: '來源不正確' }, 403);
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken) return json({ error: '伺服器未完成設定' }, 503);

  const ip = clientIp(req);
  if (limiter.blocked(ip)) return json({ error: '嘗試次數過多，請 15 分鐘後再試' }, 429);

  let body;
  try { body = await req.json(); } catch { return json({ error: '格式錯誤' }, 400); }
  const password = String(body?.password || '');

  if (!safeEqual(password, adminToken)) {
    limiter.fail(ip);
    return json({ error: '密碼錯誤，請重新輸入' }, 401);
  }
  limiter.reset(ip);
  return json({ success: true, token: adminToken });
}
