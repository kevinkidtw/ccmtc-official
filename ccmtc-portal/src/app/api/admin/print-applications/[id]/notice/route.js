import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { isSameOrigin } from '@/lib/teacherAuth.mjs';
import { isAdminToken, json } from '@/lib/teacherSession';
import { transport, from } from '@/lib/loanServer';
import { buildNotice, noticeBlocked, noticeProblem } from '@/lib/printNotice.mjs';
import { retireCode } from '@/lib/printCodes';

/** 收件人和信件內容的指紋：寄出的一定是管理者剛才預覽的那一封。 */
const fingerprint = (to, mail) => createHash('sha256').update(JSON.stringify([to, mail])).digest('hex');

async function prepare(req, params, first) {
  const { id } = await params;
  const row = await prisma.printApplication.findUnique({ where: { id } });
  if (!row) return { error: json({ error: '找不到申請' }, 404) };
  const problem = noticeProblem(row);
  if (problem) return { error: json({ error: problem }, 409) };
  // 寄件人和回覆地址都是中心信箱（SMTP_FROM），老師直接回信就會寄到中心。
  const mail = { from: from(), replyTo: from(), ...buildNotice(row, getBaseOrigin(req), { first }) };
  const blocked = noticeBlocked(row, { first });
  return { row, mail, blocked, confirm: fingerprint(row.email, mail) };
}

/** 管理者：預覽開通通知，不會寄出。 */
export async function GET(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const { error, row, mail, blocked, confirm } = await prepare(req, params, req.nextUrl.searchParams.get('first') === '1');
  return error || json({ blocked, from: mail.from, to: row.email, subject: mail.subject, html: mail.html, confirm, noticeAt: row.noticeAt, noticeResult: row.noticeResult });
}

/** 管理者：寄出剛才預覽的那一封。寄過的要帶 resend 才會再寄。 */
export async function POST(req, { params }) {
  if (!isAdminToken(req)) return json({ error: 'Unauthorized' }, 401);
  const origin = req.headers.get('origin');
  if (!origin || !isSameOrigin(origin, getBaseOrigin(req))) return json({ error: '來源不正確，請從後台操作' }, 403);
  let body;
  try { body = await req.json(); } catch { return json({ error: '格式錯誤' }, 400); }
  const { error, row, mail, blocked, confirm } = await prepare(req, params, body?.first === true);
  if (error) return error;
  if (blocked) return json({ error: blocked }, 409);
  if (body?.confirm !== confirm) return json({ error: '信件內容已經改變，請重新預覽' }, 409);
  if (row.noticeAt && body?.resend !== true) return json({ error: '這封通知寄過了，請重新預覽並確認重寄' }, 409);
  const mailer = transport();
  if (!mailer) return json({ error: '寄信功能沒有設定，信沒有寄出' }, 503);

  // 先佔住這一筆再寄，連按兩次或兩個分頁同時按也只會寄一封。
  const noticeAt = new Date();
  const [claimed] = await prisma.$transaction([
    prisma.printApplication.updateMany({ where: { id: row.id, updatedAt: row.updatedAt, noticeAt: row.noticeAt }, data: { noticeAt, noticeResult: 'sending' } }),
    ...(row.teacherCode ? [retireCode(row.teacherCode)] : []),
  ]);
  if (!claimed.count) return json({ error: '這筆申請剛才有變動，請重新預覽' }, 409);
  let ok = true;
  try {
    await mailer.sendMail({ ...mail, to: row.email });
  } catch (e) {
    ok = false;
    console.error('[print] 開通通知寄送失敗', row.id, e?.code || e?.name); // 不記收件人
  }
  await prisma.printApplication.updateMany({ where: { id: row.id, noticeAt }, data: { noticeResult: ok ? 'sent' : 'failed' } });
  return ok ? json({ ok: true }) : json({ error: '寄送失敗，請稍後再試' }, 502);
}
