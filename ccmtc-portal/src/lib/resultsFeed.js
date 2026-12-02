// 從教學成果系統（ccmtc-results 容器）讀成果列表，給首頁「服務範圍與教學成果」用。
// 走 Docker 內網，網址規則與 next.config.mjs 的 /results rewrite 相同；
// 本機預覽可設 RESULTS_PROXY_URL=https://ccmtc.mooo.com 讀正式站公開資料。
// 成果系統沒回應時回傳 null，首頁照常顯示（只是不列數字與照片）。

const TIMEOUT_MS = 3000;

export function resultsBaseUrl(env = process.env) {
  if (env.RESULTS_PROXY_URL) return env.RESULTS_PROXY_URL.replace(/\/$/, '');
  return env.NODE_ENV === 'development' ? 'http://127.0.0.1:3010' : 'http://results:3010';
}

export async function getResultsFeed() {
  try {
    const res = await fetch(`${resultsBaseUrl()}/results/api/gallery`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}
