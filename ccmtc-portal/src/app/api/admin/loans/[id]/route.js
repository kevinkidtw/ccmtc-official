import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { isAdminToken, json } from '@/lib/teacherSession';
import { sendLoanMail, withItems } from '@/lib/loanServer';
import { dueDateError, taipeiDate } from '@/lib/loan.mjs';

/** 管理者：標記歸還、改回借用中、修改期限（會寄信通知老師）、重寄確認信。 */
export async function PUT(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const loan = await prisma.loan.findUnique({ where: { id }, include: withItems });
  if (!loan) return json({ error: '找不到這筆借用' }, 404);
  const save = data => prisma.loan.update({ where: { id }, data, include: withItems });

  if (body?.action === 'return') { await save({ status: 'returned', returnedAt: new Date() }); return json({ ok: true }); }
  if (body?.action === 'reopen') { await save({ status: 'active', returnedAt: null }); return json({ ok: true }); }
  if (loan.status !== 'active') return json({ error: '這筆借用已經歸還' }, 409);
  if (body?.action === 'due') {
    const today = taipeiDate();
    const error = dueDateError(body.dueDate, today);
    if (error) return json({ error }, 400);
    const updated = await save({ dueDate: body.dueDate, dueSetOn: today, returnConfirmedFor: null, mailPending: 'extended', mailFails: 0 });
    return json({ ok: true, mailed: await sendLoanMail('extended', updated, getBaseOrigin(req)) });
  }
  if (body?.action === 'resend') {
    const mailed = await sendLoanMail(loan.mailPending || 'created', loan, getBaseOrigin(req));
    return mailed ? json({ ok: true, mailed }) : json({ error: '寄信失敗，請檢查信箱設定' }, 502);
  }
  return json({ error: '格式錯誤' }, 400);
}

/** 管理者：刪除借用紀錄，教具明細與照片會一起刪除。 */
export async function DELETE(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  const [, , { count }] = await prisma.$transaction([
    prisma.loanItem.deleteMany({ where: { loanId: id } }),
    prisma.loanPhoto.deleteMany({ where: { loanId: id } }),
    prisma.loan.deleteMany({ where: { id } }),
  ]);
  return count ? json({ ok: true }) : json({ error: '找不到這筆借用' }, 404);
}
