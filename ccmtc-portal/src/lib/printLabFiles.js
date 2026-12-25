import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** 只回傳清單裡有、內容也相符的檔案；其他一律 null。name 先比對清單，不會拿去組任意路徑。 */
export async function readInstallFile(name, files, folder = path.join(process.cwd(), 'print-lab-files')) {
  if (!Object.hasOwn(files, name) || !/^(setup\.(ps1|sh)|PrintLab-Teacher-v\d+\.zip)$/.test(name)) return null;
  const body = await readFile(path.join(folder, name)).catch(() => null);
  if (!body) return null;
  if (createHash('sha256').update(body).digest('hex') !== files[name]) {
    console.error('[print-lab] 檔案和清單的 SHA-256 不符，沒有提供', name);
    return null;
  }
  return body;
}
