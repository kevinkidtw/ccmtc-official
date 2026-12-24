import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { json, clientIp } from '@/lib/teacherSession';
import { guard, hit, sendLookupMail, withItems } from '@/lib/loanServer';
import { readLookup } from '@/lib/loanLookup.mjs';
import { normalizeEmail, isEmail } from '@/lib/printApplication.mjs';

/**
 * 老師查詢自己的借用。
 * request：不論有沒有紀錄都回一樣的內容，而且不等寄信，免得被用來試探誰借過東西。
 * view：憑信中連結的代碼，只看得到同一個 Email 的借用。
 */
export async function POST(req) {
  const denied = guard(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);

  if (body?.action === 'request') {
    const email = normalizeEmail(body.email);
    if (!isEmail(email)) return json({ error: 'Email 格式不正確，請再檢查一次' }, 400);
    const limited = hit(['lookup', clientIp(req)], ['lookupEmail', email]);
    if (limited) return limited;
    if (await prisma.loan.count({ where: { email } })) sendLookupMail(email, getBaseOrigin(req));
    return json({ ok: true });
  }

  if (body?.action === 'view') {
    const limited = hit(['manage', clientIp(req)]);
    if (limited) return limited;
    const email = readLookup(body.token, process.env.ADMIN_TOKEN);
    if (!email) return json({ error: '這個連結已經失效，請重新輸入 Email 查詢' }, 401);
    const loans = await prisma.loan.findMany({ where: { email }, include: withItems, orderBy: { createdAt: 'desc' } });
    return json({
      email,
      loans: loans.map(l => ({
        token: l.token, school: l.school, name: l.name, status: l.status, dueDate: l.dueDate, borrowedOn: l.borrowedOn,
        items: l.items.map(i => ({ name: i.name, assetNo: i.assetNo, noTag: i.noTag })),
      })),
    });
  }
  return json({ error: '格式錯誤' }, 400);
}
