/** 種子教師 3D 列印申請：欄位檢查與狀態（純函式，不碰資料庫）。 */

export const APPLICATION_STATUS = { pending: '待審核', approved: '已通過', rejected: '已退回' };

// 只收一般常見的 Email 寫法。這些值之後會複製到 Cloudflare 名單，所以不放行空白、逗號、引號與控制字元。
const EMAIL_RE = /^[a-z0-9][a-z0-9._%+-]{0,63}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export function normalizeEmail(v) {
  return typeof v === 'string' ? v.normalize('NFKC').trim().toLowerCase() : '';
}

export function isEmail(v) {
  return v.length <= 120 && !v.includes('..') && !v.includes('.@') && EMAIL_RE.test(v);
}

const clean = v => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim() : '');

/** 回傳 { data } 或 { error }。長度超過就退回，不默默截斷姓名。 */
export function validateApplication(body) {
  const school = clean(body?.school);
  const name = clean(body?.name);
  const email = normalizeEmail(body?.email);
  if (!school || school.length > 40) return { error: '請填寫學校或單位（40 字內）' };
  if (!name || name.length > 40) return { error: '請填寫姓名（40 字內）' };
  if (!isEmail(email)) return { error: 'Email 格式不正確，請再檢查一次' };
  if (body?.consent !== true) return { error: '請先閱讀並勾選個人資料使用說明' };
  return { data: { school, name, email, wantsAi: body?.wantsAi === true } };
}

/** 隱藏欄位有值，多半是自動填表程式。 */
export const isBot = body => typeof body?.website === 'string' && body.website.trim() !== '';

/** 已通過的 Email，一行一個，給管理者貼到 Cloudflare 名單。 */
export function approvedEmails(list) {
  return [...new Set(list.filter(a => a.status === 'approved').map(a => a.email))].sort().join('\n');
}
