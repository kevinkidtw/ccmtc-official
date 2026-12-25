import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { isAdminToken, json } from '@/lib/teacherSession';
import { sendLoanMail, withItems } from '@/lib/loanServer';
import { dueDateError, resolveNote, REVIEW_LABEL, taipeiDate } from '@/lib/loan.mjs';
import { normalizeEmail, isEmail } from '@/lib/printApplication.mjs';

/** 管理者：標記歸還、改回借用中、修改期限（有 Email 時會寄信通知老師）、補上或更正 Email、重寄確認信。 */
export async function PUT(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const loan = await prisma.loan.findUnique({ where: { id }, include: { ...withItems, review: true } });
  if (!loan) return json({ error: '找不到這筆借用' }, 404);
  const save = data => prisma.loan.update({ where: { id }, data, include: withItems });

  // 核對完成。apply：照老師的回覆更新紀錄；否則只拿掉「待核對」和回覆，借用狀態不變。
  if (body?.action === 'checked') {
    const r = loan.review;
    const today = taipeiDate();
    const using = body.apply === true && r?.answer === 'using';
    if (body.apply === true && (!r || r.answer === 'other')) return json({ error: '這則回覆要由你判斷後自行更新' }, 409);
    if (using) {
      const error = dueDateError(r.dueDate, today);
      if (error) return json({ error: `老師填的歸還日期已經不能用：${error}` }, 409);
    }
    const note = resolveNote(loan.note, r ? `核對結果 ${today}：${REVIEW_LABEL[r.answer]}${r.note ? `，${r.note}` : ''}` : `核對完成 ${today}`);
    const change = using ? { status: 'active', returnedAt: null, dueDate: r.dueDate, dueSetOn: today, email: r.email, consentAt: r.createdAt, returnConfirmedFor: null, mailPending: 'created', mailFails: 0 }
      : body.apply === true && loan.status === 'active' ? { status: 'returned', returnedAt: new Date() } : {};
    const [updated] = await prisma.$transaction([
      prisma.loan.update({ where: { id }, data: { ...change, note }, include: withItems }),
      prisma.loanReview.deleteMany({ where: { loanId: id } }),
    ]);
    return json({ ok: true, ...(using && { mailed: await sendLoanMail('created', updated, getBaseOrigin(req)) }) });
  }
  if (body?.action === 'return') { await save({ status: 'returned', returnedAt: new Date() }); return json({ ok: true }); }
  if (body?.action === 'reopen') { await save({ status: 'active', returnedAt: null }); return json({ ok: true }); }
  if (loan.status !== 'active') return json({ error: '這筆借用已經歸還' }, 409);
  if (body?.action === 'due') {
    const today = taipeiDate();
    const error = dueDateError(body.dueDate, today);
    if (error) return json({ error }, 400);
    const updated = await save({ dueDate: body.dueDate, dueSetOn: today, returnConfirmedFor: null, mailPending: loan.email ? 'extended' : null, mailFails: 0 });
    if (!loan.email) return json({ ok: true, noEmail: true });
    return json({ ok: true, mailed: await sendLoanMail('extended', updated, getBaseOrigin(req)) });
  }
  if (body?.action === 'email') { // 只存 Email，不寄信
    const email = normalizeEmail(body.email);
    if (!isEmail(email)) return json({ error: 'Email 格式不正確' }, 400);
    await save({ email, mailFails: 0 });
    return json({ ok: true });
  }
  if (body?.action === 'resend') {
    if (!loan.email || !loan.dueDate) return json({ error: '請先填好 Email 和歸還日期' }, 409);
    const mailed = await sendLoanMail(loan.mailPending || 'created', loan, getBaseOrigin(req));
    return mailed ? json({ ok: true, mailed }) : json({ error: '寄信失敗，請檢查信箱設定' }, 502);
  }
  return json({ error: '格式錯誤' }, 400);
}

/** 管理者：刪除借用紀錄，教具明細與照片會一起刪除。 */
export async function DELETE(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  const [, , , { count }] = await prisma.$transaction([
    prisma.loanReview.deleteMany({ where: { loanId: id } }),
    prisma.loanItem.deleteMany({ where: { loanId: id } }),
    prisma.loanPhoto.deleteMany({ where: { loanId: id } }),
    prisma.loan.deleteMany({ where: { id } }),
  ]);
  return count ? json({ ok: true }) : json({ error: '找不到這筆借用' }, 404);
}
