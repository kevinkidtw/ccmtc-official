import { randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { json, clientIp } from '@/lib/teacherSession';
import { guard, checkPass, hit, sendLoanMail, withItems } from '@/lib/loanServer';
import { validateLoan, isJpeg, taipeiDate, MAX_PHOTOS, MAX_PHOTO_BYTES } from '@/lib/loan.mjs';

/** 送出借用登記：存資料與照片，再寄確認信。只能寫入，沒有查詢功能。 */
export async function POST(req) {
  const denied = guard(req);
  if (denied) return denied;
  if (!(Number(req.headers.get('content-length')) <= MAX_PHOTOS * MAX_PHOTO_BYTES + 100000)) return json({ error: '照片總大小過大' }, 413);
  const form = await req.formData().catch(() => null);
  const refused = checkPass(req, form?.get('pass'));
  if (refused) return refused;

  let body;
  try { body = JSON.parse(form.get('data')); } catch { return json({ error: '格式錯誤' }, 400); }
  const files = form.getAll('photo');
  const today = taipeiDate();
  const { data, error } = validateLoan(body, files.length, today);
  if (error) return json({ error }, 400);
  const photos = [];
  for (const f of files) {
    const buf = typeof f?.arrayBuffer === 'function' && f.size <= MAX_PHOTO_BYTES ? Buffer.from(await f.arrayBuffer()) : null;
    if (!isJpeg(buf)) return json({ error: '照片格式不正確或太大，請重新拍攝' }, 400);
    photos.push(buf);
  }
  const limited = hit(['create', clientIp(req)], ['createAll', 'all']);
  if (limited) return limited;

  let loan;
  try {
    loan = await prisma.$transaction(async tx => {
      const { items, ...rest } = data;
      const { id } = await tx.loan.create({
        data: { ...rest, token: randomBytes(32).toString('base64url'), dueSetOn: today, mailPending: 'created', consentAt: new Date() },
      });
      const ids = [];
      for (const buf of photos) ids.push((await tx.loanPhoto.create({ data: { loanId: id, data: buf }, select: { id: true } })).id);
      await tx.loanItem.createMany({
        data: items.map((i, n) => ({ loanId: id, name: i.name, assetNo: i.assetNo || null, photoId: ids[i.photo], sortOrder: n })),
      });
      return tx.loan.findUnique({ where: { id }, include: withItems });
    }, { timeout: 20000 });
  } catch (e) {
    console.error('[loan] 寫入失敗', e?.code || e?.name);
    return json({ error: '暫時無法送出，請稍後再試' }, 500);
  }
  const mailed = await sendLoanMail('created', loan, getBaseOrigin(req));
  return json({ ok: true, mailed, dueDate: loan.dueDate, email: loan.email }, 201);
}
