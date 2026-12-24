import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { json, clientIp } from '@/lib/teacherSession';
import { guard, hit, sendLoanMail, withItems } from '@/lib/loanServer';
import { dueDateError, taipeiDate } from '@/lib/loan.mjs';

const view = l => ({
  school: l.school, name: l.name, dueDate: l.dueDate, status: l.status,
  confirmed: Boolean(l.dueDate) && l.returnConfirmedFor === l.dueDate,
  items: l.items.map(i => ({ name: i.name, assetNo: i.assetNo, noTag: i.noTag })),
});

/**
 * 信中連結使用：憑 256 位元的隨機代碼，只能看到並修改「這一筆」借用。
 * 開啟連結只會讀取，按下按鈕才會變更，信箱的自動掃描不會誤觸。
 */
export async function POST(req) {
  const denied = guard(req);
  if (denied) return denied;
  const limited = hit(['manage', clientIp(req)]);
  if (limited) return limited;
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === 'string' && /^[\w-]{43}$/.test(body.token) ? body.token : null;
  const loan = token && await prisma.loan.findUnique({ where: { token }, include: withItems });
  if (!loan) return json({ error: '找不到這筆借用。請確認連結完整，或直接聯絡中心。' }, 404);
  if (body.action === 'view') return json(view(loan));
  if (loan.status !== 'active') return json({ error: '這筆借用已經歸還，不能再修改' }, 409);

  if (body.action === 'confirm' && loan.dueDate) {
    return json(view(await prisma.loan.update({ where: { id: loan.id }, data: { returnConfirmedFor: loan.dueDate }, include: withItems })));
  }
  if (body.action === 'extend') {
    const today = taipeiDate();
    const error = dueDateError(body.dueDate, today, loan.dueDate);
    if (error) return json({ error }, 400);
    const tooMany = hit(['extend', loan.id]);
    if (tooMany) return tooMany;
    const updated = await prisma.loan.update({
      where: { id: loan.id }, include: withItems,
      data: { dueDate: body.dueDate, dueSetOn: today, extendCount: { increment: 1 }, returnConfirmedFor: null, mailPending: 'extended', mailFails: 0 },
    });
    const mailed = await sendLoanMail('extended', updated, getBaseOrigin(req));
    return json({ ...view(updated), mailed });
  }
  return json({ error: '格式錯誤' }, 400);
}
