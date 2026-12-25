import { prisma } from '@/lib/prisma';
import { json, clientIp } from '@/lib/teacherSession';
import { guard, hit, withItems } from '@/lib/loanServer';
import { isReviewToken } from '@/lib/loanLookup.mjs';
import { checkQuestion, maskName, needsCheck, taipeiDate, validateReview } from '@/lib/loan.mjs';

/**
 * 給老師核對舊紀錄的頁面（/loan/review#代碼）。拿到連結的人都能看，所以只給核對需要的欄位：
 * 姓名遮字，不給 Email、備註和別人回覆的內容。回覆只是留言，要管理者在後台套用才會改借用紀錄。
 */
export async function POST(req) {
  const denied = guard(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const limited = hit(['manage', clientIp(req)]);
  if (limited) return limited;
  if (!isReviewToken(body?.token, process.env.ADMIN_TOKEN)) return json({ error: '這個連結不完整或已失效，請向中心索取新的連結' }, 401);

  if (body.action === 'view') {
    const loans = (await prisma.loan.findMany({ where: { imported: true }, include: { ...withItems, review: true }, orderBy: [{ school: 'asc' }, { borrowedOn: 'asc' }] })).filter(needsCheck);
    return json({
      loans: loans.map(l => ({
        id: l.id, school: l.school, name: maskName(l.name), status: l.status, borrowedOn: l.borrowedOn,
        items: l.items.map(i => i.name), question: checkQuestion(l.note), replied: l.review?.answer || null,
      })),
    });
  }

  if (body.action === 'reply') {
    const { data, error } = validateReview(body, taipeiDate());
    if (error) return json({ error }, 400);
    const loan = typeof body.id === 'string' ? await prisma.loan.findUnique({ where: { id: body.id } }) : null;
    if (!loan || !needsCheck(loan)) return json({ error: '這筆已經核對完成，請重新整理頁面' }, 409);
    const review = { ...data, createdAt: new Date() };
    await prisma.loanReview.upsert({ where: { loanId: loan.id }, create: { loanId: loan.id, ...review }, update: review });
    return json({ ok: true });
  }
  return json({ error: '格式錯誤' }, 400);
}
