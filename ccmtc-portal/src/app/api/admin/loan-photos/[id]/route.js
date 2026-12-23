import { prisma } from '@/lib/prisma';
import { isAdminToken, json } from '@/lib/teacherSession';

/** 管理者：借用照片。照片存在資料庫，不放公開的 uploads 資料夾。 */
export async function GET(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { id } = await params;
  const photo = await prisma.loanPhoto.findUnique({ where: { id } });
  if (!photo) return json({ error: '找不到照片' }, 404);
  return new Response(photo.data, {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
