import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, ADMIN_MAX_AGE, adminKey, signAdminSession, isAdminRequest } from '@/lib/adminSession.mjs';

/** 管理者驗證（主站的 /api/admin/*、/api/upload 共用）。機制說明見 adminSession.mjs。 */
export function isAdmin(req) {
  return isAdminRequest(
    {
      cookie: req.cookies.get(ADMIN_COOKIE)?.value,
      token: req.headers.get('x-admin-token') || req.nextUrl.searchParams.get('token'),
    },
    process.env.ADMIN_TOKEN,
  );
}

export const unauthorized = () =>
  NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

const cookieBase = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: (process.env.SITE_URL || '').startsWith('https://'),
  path: '/',
});

export function setAdminCookie(res) {
  res.cookies.set(ADMIN_COOKIE, signAdminSession(adminKey(process.env.ADMIN_TOKEN)), { ...cookieBase(), maxAge: ADMIN_MAX_AGE });
}

export function clearAdminCookie(res) {
  res.cookies.set(ADMIN_COOKIE, '', { ...cookieBase(), maxAge: 0 });
}
