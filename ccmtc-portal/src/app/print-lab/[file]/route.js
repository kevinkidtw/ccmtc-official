import { INSTALL_FILES } from '@/config/printLab.mjs';
import { readInstallFile } from '@/lib/printLabFiles';

/** PrintLab 老師版的安裝檔。沒有目錄頁；清單以外的名稱一律 404。 */
export async function GET(_req, { params }) {
  const { file } = await params;
  const body = await readInstallFile(file, INSTALL_FILES);
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' };
  if (!body) return new Response('找不到檔案', { status: 404, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
  const zip = file.endsWith('.zip');
  return new Response(body, {
    headers: {
      ...headers,
      'Content-Type': zip ? 'application/zip' : 'text/plain; charset=utf-8', // 指令稿用純文字，PowerShell 的 irm 才會當文字讀
      ...(zip && { 'Content-Disposition': `attachment; filename="${file}"` }),
    },
  });
}
