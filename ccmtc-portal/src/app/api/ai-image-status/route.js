import { NextResponse } from 'next/server';
import { readAiImageStatus } from '@/lib/aiImageStatus.mjs';

export const dynamic = 'force-dynamic';

/** 首頁 AI 生圖卡片用：只回開放狀態，不轉出後端的其他設定。 */
export async function GET() {
  return NextResponse.json(
    { state: await readAiImageStatus() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
