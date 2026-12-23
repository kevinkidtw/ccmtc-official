import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { safeEqual } from '@/lib/adminSession.mjs';
import { createLoginLimiter, isSameOrigin } from '@/lib/teacherAuth.mjs';
import { json, clientIp } from '@/lib/teacherSession';
import { buildMail } from '@/lib/loanMail.mjs';
import { needsReminder, taipeiDate, taipeiHour } from '@/lib/loan.mjs';

/** 借用系統伺服器端共用。LOAN_ENABLED 不是 1 時，頁面與 API 都回 404。 */
export const loanEnabled = () => process.env.LOAN_ENABLED === '1';
export const MAX_MAIL_FAILS = 5;

const HOUR = 3600000;
const limits = globalThis.__loanLimits || (globalThis.__loanLimits = {
  pass: createLoginLimiter({ max: 10, windowMs: HOUR }),                // 通行碼輸錯（每 IP）
  recognize: createLoginLimiter({ max: 60, windowMs: HOUR }),           // 同校共用 IP，放寬
  recognizeAll: createLoginLimiter({ max: 200, windowMs: 24 * HOUR }),  // 控制辨識費用
  create: createLoginLimiter({ max: 20, windowMs: HOUR }),
  createAll: createLoginLimiter({ max: 100, windowMs: 24 * HOUR }),     // 控制寄信量
  manage: createLoginLimiter({ max: 120, windowMs: HOUR }),
  extend: createLoginLimiter({ max: 5, windowMs: 24 * HOUR }),          // 每筆借用
});

/** 記一次使用；超過上限回傳 429，否則 null。 */
export function hit(...pairs) {
  if (pairs.some(([k, key]) => limits[k].blocked(key))) return json({ error: '目前使用次數過多，請晚一點再試，或直接聯絡中心' }, 429);
  pairs.forEach(([k, key]) => limits[k].fail(key));
  return null;
}

/** 功能開關與同源檢查，回傳錯誤回應或 null。 */
export function guard(req) {
  if (!loanEnabled()) return json({ error: 'Not found' }, 404);
  const origin = req.headers.get('origin');
  if (!origin || !isSameOrigin(origin, getBaseOrigin(req))) return json({ error: '來源不正確，請從本頁面操作' }, 403);
  return null;
}

/** 借用通行碼。沒設定時不放行：漏填設定不該變成對外公開。 */
export function checkPass(req, value) {
  const pass = process.env.LOAN_PASS;
  if (!pass) return json({ error: '借用系統尚未設定通行碼，請聯絡中心' }, 503);
  const ip = clientIp(req);
  if (limits.pass.blocked(ip)) return json({ error: '輸入錯誤太多次，請一小時後再試，或直接聯絡中心' }, 429);
  if (safeEqual(String(value || '').normalize('NFKC').trim(), pass)) return null;
  limits.pass.fail(ip);
  return json({ error: '借用通行碼不正確' }, 401);
}

export const withItems = { items: { orderBy: { sortOrder: 'asc' } } };

function transport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST) return null;
  const port = Number(SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465,
    requireTLS: Boolean(SMTP_USER) && port !== 465, // 有帳密時一定要加密連線
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  });
}

/** 寄信並記錄結果；失敗只記錯誤代碼（不記收件人），由每小時的排程補寄。 */
export async function sendLoanMail(kind, loan, origin) {
  let ok = false;
  try {
    const t = transport();
    if (!t) throw Object.assign(new Error('SMTP 未設定'), { code: 'NO_SMTP' });
    await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: loan.email, ...buildMail(kind, loan, origin) });
    ok = true;
  } catch (e) {
    console.error('[loan] 寄信失敗', kind, loan.id, e?.code || e?.name);
  }
  const sent = kind === 'reminder' ? { reminderSentFor: loan.dueDate } : { mailPending: null };
  await prisma.loan.updateMany({
    where: { id: loan.id, dueDate: loan.dueDate }, // 寄信途中又改了日期，就不要蓋掉新的狀態
    data: ok ? { ...sent, mailFails: 0, lastMailAt: new Date() } : { mailFails: { increment: 1 } },
  });
  return ok;
}

/** 補寄失敗的確認信，並寄出今天該寄的提醒信。 */
export async function runMailJobs(origin, now = Date.now()) {
  const today = taipeiDate(now);
  const loans = await prisma.loan.findMany({ where: { status: 'active', mailFails: { lt: MAX_MAIL_FAILS } }, include: withItems });
  for (const loan of loans) {
    if (needsReminder(loan, today)) await sendLoanMail('reminder', loan, origin);
    else if (loan.mailPending) await sendLoanMail(loan.mailPending, loan, origin);
  }
}

/** 每小時檢查一次，只在台灣時間 8 點到 21 點寄信。由 src/instrumentation.js 啟動。 */
export function startLoanScheduler() {
  if (globalThis.__loanTimer) return;
  let running = false;
  const tick = async () => {
    const hour = taipeiHour();
    if (running || hour < 8 || hour >= 21) return;
    running = true;
    try { await runMailJobs(new URL(process.env.SITE_URL || 'http://localhost:3040').origin); }
    catch (e) { console.error('[loan] 排程失敗', e?.code || e?.name); }
    running = false;
  };
  globalThis.__loanTimer = setInterval(tick, HOUR);
  setTimeout(tick, 30000);
}
