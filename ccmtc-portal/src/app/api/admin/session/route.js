import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';

// 後台頁面載入時問：這台瀏覽器目前是否已登入管理者。
export async function GET(req) {
  return NextResponse.json({ admin: isAdmin(req) }, { headers: { 'Cache-Control': 'no-store' } });
}
