import { prisma } from '@/lib/prisma';
import { isAdminToken, json } from '@/lib/teacherSession';

/** 管理者：3D 列印申請列表（含個資，只限管理者）。 */
export async function GET(req) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  return json(await prisma.printApplication.findMany({ orderBy: { createdAt: 'desc' } }));
}
