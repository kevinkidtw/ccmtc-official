import { prisma } from '@/lib/prisma';
import { isAdminToken, json } from '@/lib/teacherSession';
import { APPLICATION_STATUS } from '@/lib/printApplication.mjs';

/** 管理者：通過、退回或改回待審核。只改這裡的紀錄，不會動 Cloudflare 或 Bambuddy。 */
export async function PUT(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  let body;
  try { body = await req.json(); } catch { return json({ error: '格式錯誤' }, 400); }
  if (!Object.hasOwn(APPLICATION_STATUS, body?.status)) return json({ error: '狀態不正確' }, 400);
  if (!(await prisma.printApplication.findUnique({ where: { id } }))) return json({ error: '找不到申請' }, 404);
  const pending = body.status === 'pending';
  return json(await prisma.printApplication.update({
    where: { id },
    data: {
      status: body.status,
      reviewNote: body.status === 'rejected' ? String(body.reviewNote || '').trim().slice(0, 200) || null : null,
      reviewedAt: pending ? null : new Date(),
    },
  }));
}

/** 管理者：刪除申請（當事人要求刪除個資，或清掉亂填的資料）。 */
export async function DELETE(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  const { count } = await prisma.printApplication.deleteMany({ where: { id } });
  return count ? json({ ok: true }) : json({ error: '找不到申請' }, 404);
}
