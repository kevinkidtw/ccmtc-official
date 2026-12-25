import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';
import { getBaseOrigin } from '@/lib/siteAuth';
import { createLoginLimiter, isSameOrigin } from '@/lib/teacherAuth.mjs';
import { json, clientIp } from '@/lib/teacherSession';
import { buildMail, buildLookupMail } from '@/lib/loanMail.mjs';
import { signLookup, LOOKUP_DAYS } from '@/lib/loanLookup.mjs';
import { needsReminder, taipeiDate, taipeiHour } from '@/lib/loan.mjs';

/** 借用系統伺服器端共用。LOAN_ENABLED 不是 1 時，頁面與 API 都回 404。 */
export const loanEnabled = () => process.env.LOAN_ENABLED === '1';
export const MAX_MAIL_FAILS = 5;
const MAX_DAILY_LOANS = 50;
const MAX_DAILY_PER_EMAIL = 5;
const BUSY = '目前使用次數過多，請晚一點再試，或直接聯絡中心';

const HOUR = 3600000;
const limits = globalThis.__loanLimits || (globalThis.__loanLimits = {
  recognize: createLoginLimiter({ max: 40, windowMs: HOUR }),           // 每 IP；同校共用 IP，放寬；全站用量上限見 loanVision.js
  create: createLoginLimiter({ max: 10, windowMs: HOUR }),              // 每 IP；另見 createLimited
  manage: createLoginLimiter({ max: 120, windowMs: HOUR }),
  lookup: createLoginLimiter({ max: 20, windowMs: HOUR }),              // 每 IP 索取查詢連結
  lookupEmail: createLoginLimiter({ max: 3, windowMs: HOUR }),          // 每個 Email，避免信箱被灌爆
  extend: createLoginLimiter({ max: 5, windowMs: 24 * HOUR }),          // 每筆借用
});

/** 記一次使用；超過上限回傳 429，否則 null。 */
export function hit(...pairs) {
  if (pairs.some(([k, key]) => limits[k].blocked(key))) return json({ error: BUSY }, 429);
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

/**
 * 登記不需要通行碼，所以用資料庫計數限制寄信量，容器重啟也不會歸零：
 * 全站與同一個 Email 在 24 小時內各有上限，避免有人拿來對別人大量寄信。
 */
export async function createLimited(email) {
  const recent = { imported: false, createdAt: { gte: new Date(Date.now() - 24 * HOUR) } };
  const [all, mine] = await Promise.all([prisma.loan.count({ where: recent }), prisma.loan.count({ where: { ...recent, email } })]);
  return all >= MAX_DAILY_LOANS || mine >= MAX_DAILY_PER_EMAIL ? json({ error: BUSY }, 429) : null;
}

export const withItems = { items: { orderBy: { sortOrder: 'asc' } } };

/** 寄信設定（SMTP_*）；3D 列印的開通通知也用這一組。沒設定時回傳 null。 */
export function transport() {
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

export const from = () => process.env.SMTP_FROM || process.env.SMTP_USER;

/** 寄查詢連結。失敗只記代碼，老師再查一次即可，不另外補寄。 */
export async function sendLookupMail(email, origin) {
  try {
    const t = transport();
    if (!t) throw Object.assign(new Error('SMTP 未設定'), { code: 'NO_SMTP' });
    await t.sendMail({ from: from(), to: email, ...buildLookupMail(origin, signLookup(email, process.env.ADMIN_TOKEN), LOOKUP_DAYS) });
  } catch (e) {
    console.error('[loan] 查詢連結寄送失敗', e?.code || e?.name);
  }
}

/** 寄信並記錄結果；失敗只記錯誤代碼（不記收件人），由每小時的排程補寄。 */
export async function sendLoanMail(kind, loan, origin) {
  let ok = false;
  try {
    const t = transport();
    if (!t) throw Object.assign(new Error('SMTP 未設定'), { code: 'NO_SMTP' });
    await t.sendMail({ from: from(), to: loan.email, ...buildMail(kind, loan, origin) });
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
  const loans = await prisma.loan.findMany({ where: { status: 'active', email: { not: null }, dueDate: { not: null }, mailFails: { lt: MAX_MAIL_FAILS } }, include: withItems });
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
