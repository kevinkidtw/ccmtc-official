// 下載檔名（2026-12-03）。
// 上傳檔在伺服器上存成隨機名（例：1764730000000-ab12cd3.pptx），
// 下載連結帶 ?name=<原始檔名>，/api/uploads/[filename] 用這裡產生 Content-Disposition，
// 讓老師下載到的是「AI燈光畫教學簡報.pptx」而不是隨機名。
// 前後端共用（ResourceCourseList 是 client component），不可引入 node 模組。

const MAX_LEN = 150;

const extname = (s) => { const m = /\.[^.]+$/.exec(s); return m ? m[0] : ''; };

/**
 * 清理使用者給的檔名：去掉路徑、控制字元與檔名不允許的符號；
 * 副檔名一律改成實際檔案的副檔名，避免用名稱偽裝檔案類型。
 * 清理後是空的就回 null（改用伺服器上的檔名）。
 */
export function sanitizeDownloadName(name, actualExt) {
  if (typeof name !== 'string') return null;
  const ext = String(actualExt || '').toLowerCase();
  let base = name.split(/[\\/]/).pop() || '';
  base = base
    .replace(/[\u0000-\u001f\u007f"<>:|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '');
  const curExt = extname(base);
  if (curExt && curExt.toLowerCase() === ext) base = base.slice(0, -curExt.length);
  base = base.trim().slice(0, MAX_LEN - ext.length).trim();
  if (!base) return null;
  return base + ext;
}

/** RFC 6266 / 5987：ASCII 後備檔名 + UTF-8 檔名，中文檔名在各瀏覽器都正確。 */
export function contentDisposition(type, name) {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\;]/g, '_');
  const utf8 = encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  return `${type}; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

/** 前端：上傳檔的下載網址（帶原始檔名）。外部網址或沒有檔名就原樣回傳。 */
export function downloadHref(fileUrl, fileName) {
  if (!fileUrl || !fileName || !fileUrl.startsWith('/api/uploads/') || fileUrl.includes('?')) return fileUrl;
  return `${fileUrl}?name=${encodeURIComponent(fileName)}`;
}
