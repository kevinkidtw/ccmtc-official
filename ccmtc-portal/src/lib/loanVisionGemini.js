/**
 * Gemini Interactions API（v1beta，2026-05-20 版格式）。用 fetch 直接呼叫：
 * 官方套件需要 Node 22，網站容器目前是 Node 20。要換辨識服務時，另寫一個同樣介面的檔案，
 * 再改 loanVision.js 的 import 即可。
 */
const URL_ = () => `${process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com'}/v1beta/interactions`;

export const visionReady = () => Boolean(process.env.GEMINI_API_KEY);

/** 送一張 JPEG 與提示詞，回傳符合 schema 的物件；失敗丟出帶 code 的例外（不含金鑰與照片）。 */
export async function askVision({ jpeg, prompt, schema }) {
  const res = await fetch(URL_(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Api-Revision': '2026-05-20' },
    body: JSON.stringify({
      model: process.env.LOAN_AI_MODEL || 'gemini-3.5-flash-lite',
      store: false, // 預設會把照片留在 Google 最多 55 天，這裡關掉
      input: [
        { type: 'image', data: jpeg.toString('base64'), mime_type: 'image/jpeg', resolution: 'high' },
        { type: 'text', text: prompt },
      ],
      response_format: { type: 'text', mime_type: 'application/json', schema },
      generation_config: { thinking_level: 'low', max_output_tokens: 4000 },
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Object.assign(new Error('Gemini 回應錯誤'), { code: `HTTP_${res.status}` });
  const data = await res.json();
  if (data.status !== 'completed') throw Object.assign(new Error('Gemini 沒有完成'), { code: `STATUS_${data.status}` });
  const text = (data.steps || []).filter(s => s.type === 'model_output')
    .flatMap(s => s.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  return JSON.parse(text);
}
