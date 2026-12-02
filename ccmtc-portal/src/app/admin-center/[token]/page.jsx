import { redirect } from 'next/navigation';

// 舊的 /admin-center/<token> 網址（2026-12-02 前）：後台改用登入 cookie，網址不再帶 token。
// 一律導回 /admin-center，未登入的話那裡會先顯示登入框。
export default function LegacyAdminCenter() {
  redirect('/admin-center');
}
