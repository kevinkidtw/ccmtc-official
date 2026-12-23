// 讀 AI 生圖服務的公開狀態（學生端網頁用的同一支 GET ?action=status，唯讀、不耗生圖額度）。
// 由官網伺服器代讀並快取，訪客再多，一分鐘也只問一次；瀏覽器不直接連 Google。
// 生圖後端若重新部署成新網址，這裡要跟著 ai-image-portal 的 site/assets/config.js 一起改。
// 本機預覽可用環境變數 AI_IMAGE_STATUS_URL 換成假的狀態來源。

const DEFAULT_STATUS_URL =
  'https://script.google.com/macros/s/AKfycbwci0klWp9UcKNZkN40Dyx7_IOZjgzRiPOZdJXOzaexXv128JBeHcCFMEf2kboJntM/exec?action=status';
const TIMEOUT_MS = 8000;
const TTL_MS = 60_000;
const UNKNOWN_TTL_MS = 15_000; // 讀取失敗時早一點重試

/** 回應 → 'open' | 'closed' | 'unknown'。格式不符一律 unknown，絕不誤標成開放。 */
export function parseAiImageStatus(body) {
  const data = body?.ok === true ? body.data : null;
  if (typeof data?.open !== 'boolean') return 'unknown';
  if (!data.open) return 'closed';
  // 總開關開著，但兩個工具都被老師關掉時，學生一樣不能用
  const { helper, quick } = data.entries ?? {};
  return helper === false && quick === false ? 'closed' : 'open';
}

export function createStatusReader({ url, fetchImpl = (...a) => fetch(...a), now = Date.now }) {
  let state = 'unknown';
  let expires = 0;
  let pending = null;

  async function load() {
    try {
      const res = await fetchImpl(url, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
      state = res.ok ? parseAiImageStatus(await res.json()) : 'unknown';
    } catch {
      state = 'unknown';
    }
    expires = now() + (state === 'unknown' ? UNKNOWN_TTL_MS : TTL_MS);
    return state;
  }

  return function read() {
    if (now() < expires) return Promise.resolve(state);
    pending ??= load().finally(() => { pending = null; });
    return pending;
  };
}

export const readAiImageStatus = createStatusReader({
  url: process.env.AI_IMAGE_STATUS_URL || DEFAULT_STATUS_URL,
});
