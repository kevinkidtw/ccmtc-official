/** 教具與設備借用：欄位檢查、日期與提醒規則（純函式，不碰資料庫）。 */
import { normalizeEmail, isEmail } from './printApplication.mjs';

export const LOAN_STATUS = { active: '借用中', returned: '已歸還' };
export const MAX_ITEMS = 20;
export const MAX_PHOTOS = 8;
export const MAX_NAME = 80;
export const MAX_CONTENTS = 200; // 沒有標籤時由老師輸入的內容物
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const MAX_DAYS = 366; // 一次最多借到一年後，到期前可再延長

const DAY = 86400000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 台灣日期 YYYY-MM-DD（全年 UTC+8，沒有日光節約）。 */
export const taipeiDate = (now = Date.now()) => new Date(Number(now) + 8 * 3600000).toISOString().slice(0, 10);
export const taipeiHour = (now = Date.now()) => new Date(Number(now) + 8 * 3600000).getUTCHours();

export function isDate(v) {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
export const showDate = date => {
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日（${'日一二三四五六'[d.getUTCDay()]}）`;
};

export const cleanText = v => (typeof v === 'string'
  ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim() : '');

/** 確認信會帶入這些欄位；有網址就退回，免得被拿來寄廣告連結。 */
const hasUrl = v => /:\/\/|www\.|\.[a-z]{2,}\//i.test(v);

/** 新的歸還日期是否可用；after 有值時（延長）必須比原本的晚。 */
export function dueDateError(dueDate, today, after = null) {
  if (!isDate(dueDate)) return '請選擇歸還日期';
  if (dueDate <= today) return '歸還日期要在今天之後';
  if (after && dueDate <= after) return '新的歸還日期要比原本的晚';
  if (daysBetween(today, dueDate) > MAX_DAYS) return '一次最多借到一年後，到期前可以再延長';
  return null;
}

/** 回傳 { data } 或 { error }。每一項都要對應到一張照片。 */
export function validateLoan(body, photoCount, today) {
  const school = cleanText(body?.school);
  const name = cleanText(body?.name);
  const email = normalizeEmail(body?.email);
  if (!school || school.length > 40) return { error: '請填寫學校或單位（40 字內）' };
  if (!name || name.length > 40) return { error: '請填寫教師姓名（40 字內）' };
  if (!isEmail(email)) return { error: 'Email 格式不正確，請再檢查一次' };
  const dateError = dueDateError(body?.dueDate, today);
  if (dateError) return { error: dateError };
  if (!photoCount) return { error: '請至少拍一張教具照片' };
  if (photoCount > MAX_PHOTOS) return { error: `一次最多 ${MAX_PHOTOS} 張照片` };
  if (!Array.isArray(body?.items) || !body.items.length) return { error: '請至少填寫一項教具' };
  if (body.items.length > MAX_ITEMS) return { error: `一次最多登記 ${MAX_ITEMS} 項` };
  const items = [];
  for (const i of body.items) {
    const noTag = i?.noTag === true;
    const item = { name: cleanText(i?.name), assetNo: noTag ? '' : cleanText(i?.assetNo), noTag, photo: i?.photo };
    if (noTag && (!item.name || item.name.length > MAX_CONTENTS)) return { error: `沒有標籤的照片要填寫內容物（${MAX_CONTENTS} 字內）` };
    if (!noTag && (!item.name || item.name.length > MAX_NAME)) return { error: `每一項都要填寫教具名稱（${MAX_NAME} 字內）` };
    if (item.assetNo.length > 60) return { error: '財產編號過長，請再檢查一次' };
    if (!Number.isInteger(item.photo) || item.photo < 0 || item.photo >= photoCount) return { error: '教具與照片對不上，請重新整理後再試' };
    items.push(item);
  }
  if ([school, name, ...items.flatMap(i => [i.name, i.assetNo])].some(hasUrl)) return { error: '請不要在欄位裡填網址' };
  if (new Set(items.map(i => i.photo)).size !== photoCount) return { error: '每張照片至少要有一項教具' };
  if (body?.consent !== true) return { error: '請先閱讀並勾選個人資料使用說明' };
  return { data: { school, name, email, dueDate: body.dueDate, items } };
}

/** 只收 JPEG（瀏覽器端已轉檔縮圖），用檔頭判斷，不相信副檔名。 */
export const isJpeg = buf => buf?.length > 100 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

/**
 * 提醒信寄送日：歸還前一個月（30 天）。借期不到一個月改為前 7 天，不到 7 天改為前 1 天；
 * 明天就到期的不另外提醒（剛寄過確認信），回傳 null。
 */
export function reminderDate(setOn, dueDate) {
  const days = daysBetween(setOn, dueDate);
  const lead = [30, 7, 1].find(n => days > n);
  return lead ? addDays(dueDate, -lead) : null;
}

/** 今天是否該寄提醒信。同一個歸還日期只寄一次；當天沒寄成的，之後補寄到歸還日為止。 */
export function needsReminder(loan, today) {
  if (loan.status !== 'active' || !loan.dueDate || loan.reminderSentFor === loan.dueDate) return false;
  const on = reminderDate(loan.dueSetOn, loan.dueDate);
  return Boolean(on) && today >= on && today <= loan.dueDate;
}

/** 財產編號比對用：忽略空白、破折號與大小寫。 */
export const assetKey = v => cleanText(v).normalize('NFKC').replace(/[\s\-–—_]/g, '').toUpperCase();

/** 同一個財產編號同時出現在兩筆以上「借用中」時，回傳這些編號（給後台提醒）。 */
export function duplicateAssets(loans) {
  const seen = new Map();
  for (const l of loans) {
    if (l.status !== 'active') continue;
    for (const key of new Set(l.items.map(i => assetKey(i.assetNo)).filter(Boolean))) seen.set(key, (seen.get(key) || 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}

/** 需要老師核對的舊紀錄：借用中但沒有歸還日期，或備註標了「待核對」。 */
const CHECK = '待核對：';
const checkLines = note => (note || '').split('\n').filter(l => l.startsWith(CHECK));
export const needsCheck = l => Boolean(l.imported) && ((l.status === 'active' && !l.dueDate) || checkLines(l.note).length > 0);
export const checkQuestion = note => checkLines(note).map(l => l.slice(CHECK.length)).join(' ') || null;

/** 核對完成：拿掉「待核對」，留下結果。 */
export const resolveNote = (note, result) => [...(note || '').split('\n').filter(l => l && !l.startsWith(CHECK)), result].join('\n');

/** 核對頁上的姓名遮掉第二個字，保留職稱；沒有登記姓名時回傳空字串。 */
export function maskName(name) {
  if (!name || name.startsWith('（')) return '';
  const [, base, title] = name.match(/^(.+?)(老師|主任|組長|校長)?$/);
  const c = [...base];
  if (c.length > 1) c[1] = '○';
  return c.join('') + (title || '');
}

export const REVIEW_LABEL = { returned: '已經歸還', using: '還在使用', other: '其他情況' };

/** 核對頁的回覆。還在使用的要留日期和 Email，之後才寄得到提醒。 */
export function validateReview(body, today) {
  const answer = body?.answer;
  if (typeof answer !== 'string' || !Object.hasOwn(REVIEW_LABEL, answer)) return { error: '請選擇實際情況' };
  const note = cleanText(body?.note);
  if (note.length > 200) return { error: '說明請在 200 字內' };
  if (hasUrl(note)) return { error: '請不要在欄位裡填網址' };
  if (answer === 'other' && !note) return { error: '請說明實際情況' };
  if (answer !== 'using') return { data: { answer, note: note || null, dueDate: null, email: null } };
  const dateError = dueDateError(body?.dueDate, today);
  if (dateError) return { error: dateError };
  const email = normalizeEmail(body?.email);
  if (!isEmail(email)) return { error: 'Email 格式不正確，請再檢查一次' };
  if (body?.consent !== true) return { error: '請先勾選同意使用 Email' };
  return { data: { answer, note: note || null, dueDate: body.dueDate, email } };
}
