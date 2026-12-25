import { prisma } from '@/lib/prisma';
import { isAdminToken, json } from '@/lib/teacherSession';
import { normalizeCode } from '@/lib/printNotice.mjs';
import { retireCode, retiredCodes } from '@/lib/printCodes';

/** 管理者：設定或清除老師的代號。只存代號，不收投件碼。 */
export async function PUT(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  let body;
  try { body = await req.json(); } catch { return json({ error: '格式錯誤' }, 400); }
  const teacherCode = body?.code === '' ? null : normalizeCode(body?.code);
  if (teacherCode === null && body?.code !== '') return json({ error: '代號格式不對，請用 T02 這種寫法' }, 400);
  const row = await prisma.printApplication.findUnique({ where: { id } });
  if (!row) return json({ error: '找不到申請' }, 404);
  if (teacherCode === row.teacherCode) return json(row);
  if (teacherCode && row.status !== 'approved') return json({ error: '申請通過後才能配發代號' }, 409);
  if (teacherCode && (await retiredCodes()).includes(teacherCode)) return json({ error: `${teacherCode} 以前給過老師，請換一個` }, 409);
  try {
    // 換掉的代號如果已經交給老師，就記下來，不再配給別人。
    const [updated] = await prisma.$transaction([
      prisma.printApplication.update({ where: { id }, data: { teacherCode } }),
      ...(row.teacherCode && body.retireOld === true ? [retireCode(row.teacherCode)] : []),
    ]);
    return json(updated);
  } catch (e) {
    if (e?.code === 'P2002') return json({ error: `${teacherCode} 已經配給別人，請換一個` }, 409);
    throw e;
  }
}
