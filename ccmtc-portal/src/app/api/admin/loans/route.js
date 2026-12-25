import { prisma } from '@/lib/prisma';
import { isAdminToken, json } from '@/lib/teacherSession';
import { loanEnabled, withItems } from '@/lib/loanServer';
import { reviewToken } from '@/lib/loanLookup.mjs';

/** 管理者：全部借用紀錄（含個資，只限管理者）。不回傳信中連結的代碼。 */
export async function GET(req) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  if (!loanEnabled()) return json({ enabled: false, loans: [] });
  return json({ enabled: true, reviewToken: reviewToken(process.env.ADMIN_TOKEN), loans: await prisma.loan.findMany({ orderBy: { dueDate: 'asc' }, omit: { token: true }, include: { ...withItems, review: true } }) });
}
