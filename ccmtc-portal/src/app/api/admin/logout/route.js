import { NextResponse } from 'next/server';
import { clearAdminCookie } from '@/lib/adminAuth';

// 登出：清掉這台瀏覽器的登入 cookie。要讓「所有裝置」的登入失效，請更換 NAS .env 的 ADMIN_TOKEN。
export async function POST() {
  const res = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  clearAdminCookie(res);
  return res;
}
