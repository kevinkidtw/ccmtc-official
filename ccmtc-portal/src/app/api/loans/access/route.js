import { json } from '@/lib/teacherSession';
import { guard, checkPass } from '@/lib/loanServer';

/** 先確認借用通行碼，避免老師拍完照、填完表才發現不能送出。之後每次送出仍會再檢查。 */
export async function POST(req) {
  const denied = guard(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  return checkPass(req, body?.pass) || json({ ok: true });
}
