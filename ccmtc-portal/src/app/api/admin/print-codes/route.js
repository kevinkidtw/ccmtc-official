import { prisma } from '@/lib/prisma';
import { isAdminToken, json } from '@/lib/teacherSession';
import { freeCodes, suggestCodes } from '@/lib/printNotice.mjs';
import { retiredCodes } from '@/lib/printCodes';
import { filesReady, INSTALL_PUBLIC, LOW_CODES } from '@/config/printLab.mjs';

/** 管理者：依核准順序建議的代號，以及還剩幾組。 */
export async function GET(req) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const [rows, retired] = await Promise.all([
    prisma.printApplication.findMany({ select: { id: true, status: true, wantsAi: true, teacherCode: true, reviewedAt: true } }),
    retiredCodes(),
  ]);
  const left = freeCodes(rows, retired).length;
  return json({ suggested: suggestCodes(rows, retired), left, low: left <= LOW_CODES, installReady: filesReady(), installPublic: INSTALL_PUBLIC });
}
