import { json, clientIp } from '@/lib/teacherSession';
import { guard, checkPass, hit } from '@/lib/loanServer';
import { recognizePhoto, takeQuota, visionReady } from '@/lib/loanVision';
import { isJpeg, MAX_PHOTO_BYTES } from '@/lib/loan.mjs';

/** 辨識一張照片。照片在這一步不會存檔；辨識不了就請老師自己填。 */
export async function POST(req) {
  const denied = guard(req);
  if (denied) return denied;
  if (!(Number(req.headers.get('content-length')) <= MAX_PHOTO_BYTES + 10000)) return json({ error: '照片太大' }, 413);
  const form = await req.formData().catch(() => null);
  const refused = checkPass(req, form?.get('pass'));
  if (refused) return refused;
  const file = form.get('photo');
  const buf = typeof file?.arrayBuffer === 'function' ? Buffer.from(await file.arrayBuffer()) : null;
  if (!isJpeg(buf)) return json({ error: '照片格式不正確' }, 400);
  if (!visionReady()) return json({ error: '目前沒有開啟自動辨識，請自行填寫' }, 503);
  const limited = hit(['recognize', clientIp(req)]);
  if (limited) return limited;
  try {
    if (!(await takeQuota())) return json({ error: '自動辨識的額度已用完，請自行填寫' }, 429);
    return json({ items: await recognizePhoto(buf) });
  } catch (e) {
    console.error('[loan] 辨識失敗', e?.status || '', e?.code || e?.name);
    return json({ error: '這張照片辨識失敗，請自行填寫' }, 502);
  }
}
