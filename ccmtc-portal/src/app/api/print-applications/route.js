import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { createLoginLimiter, isSameOrigin } from '@/lib/teacherAuth.mjs';
import { json, clientIp } from '@/lib/teacherSession';
import { validateApplication, isBot } from '@/lib/printApplication.mjs';

// 同一所學校常共用一個對外 IP，所以每 IP 放寬到一小時 10 次；另設全站一天 100 次的上限。
const HOUR = 60 * 60 * 1000;
const limits = globalThis.__printApplyLimits || (globalThis.__printApplyLimits = {
  ip: createLoginLimiter({ max: 10, windowMs: HOUR }),
  site: createLoginLimiter({ max: 100, windowMs: 24 * HOUR }),
});
const MAX_BODY = 4096;

/**
 * 公開的申請表：只能寫入，沒有查詢功能。
 * 不論這個 Email 是否申請過，回應都相同，外人無法用它試探誰在名單上。
 */
export async function POST(req) {
  const origin = req.headers.get('origin');
  if (!origin || !isSameOrigin(origin, getBaseOrigin(req))) return json({ error: '來源不正確，請從本頁面送出' }, 403);
  const ip = clientIp(req);
  if (limits.ip.blocked(ip) || limits.site.blocked('all')) {
    return json({ error: '目前送出次數過多，請晚一點再試，或直接聯絡中心' }, 429);
  }
  limits.ip.fail(ip);

  let body;
  try {
    if (Number(req.headers.get('content-length')) > MAX_BODY) return json({ error: '內容過長' }, 413);
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: '內容過長' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: '格式錯誤' }, 400);
  }
  if (isBot(body)) return json({ ok: true }, 201);
  const { data, error } = validateApplication(body);
  if (error) return json({ error }, 400);
  limits.site.fail('all');

  try {
    const now = new Date();
    const old = await prisma.printApplication.findUnique({ where: { email: data.email } });
    if (!old) {
      await prisma.printApplication.create({ data: { ...data, consentAt: now } });
    } else if (old.status === 'rejected') {
      // 被退回的可以重新申請；待審核與已通過的不讓外人用同一個 Email 改掉內容。
      await prisma.printApplication.update({
        where: { id: old.id },
        data: { ...data, status: 'pending', reviewNote: null, reviewedAt: null, consentAt: now },
      });
    }
  } catch (e) {
    if (e?.code !== 'P2002') { // 同時送出兩次時，第二筆撞到唯一鍵，視為已收到
      console.error('[print-applications] 寫入失敗', e?.code || e?.name);
      return json({ error: '暫時無法送出，請稍後再試' }, 500);
    }
  }
  return json({ ok: true }, 201);
}
