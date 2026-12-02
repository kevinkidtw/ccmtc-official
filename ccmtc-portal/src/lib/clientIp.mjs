// 取得用戶端真實 IP（給登入次數限制用）。
//
// 正式站的路徑是：用戶端 → Synology 反向代理 → ccmtc-router（nginx）→ portal。
// 兩層代理都用 $proxy_add_x_forwarded_for「附加」在 X-Forwarded-For 後面，
// 所以最前面的值可以被用戶端自己填（假造），可信的是「倒數第 TRUSTED_PROXY_HOPS 個」：
//   X-Forwarded-For: <用戶端自填…>, <真實用戶端 IP>, <Synology 代理 IP>
// 代理層數改變時設環境變數 TRUSTED_PROXY_HOPS。
export const DEFAULT_PROXY_HOPS = 2;

export function pickClientIp(xff, hops = DEFAULT_PROXY_HOPS) {
  const parts = String(xff || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!parts.length) return 'local';
  const n = Number.isInteger(hops) && hops > 0 ? hops : DEFAULT_PROXY_HOPS;
  return parts[Math.max(0, parts.length - n)];
}

export function proxyHops(env = process.env) {
  const n = Number(env.TRUSTED_PROXY_HOPS);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_PROXY_HOPS;
}
