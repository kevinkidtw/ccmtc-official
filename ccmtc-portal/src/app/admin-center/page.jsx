'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

// 統一後台登入頁：主站公告／教師帳號／課程資源／教學成果都在 /admin-center/<token>。
// 成果系統舊的 /results/admin 會導來這裡。教師上傳成果不需登入：/results/portal-upload-center
const STORAGE_KEY = 'adminToken'; // 與成果系統舊後台同名，舊的登入狀態可沿用

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cached = null;
    try { cached = sessionStorage.getItem(STORAGE_KEY); } catch {}
    if (cached) router.replace(`/admin-center/${encodeURIComponent(cached)}${window.location.search}`);
    else setChecking(false);
  }, [router]);

  const submit = async (e) => {
    e.preventDefault();
    if (!password.trim()) { setError('請輸入密碼'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        try { sessionStorage.setItem(STORAGE_KEY, data.token); } catch {}
        router.push(`/admin-center/${encodeURIComponent(data.token)}${window.location.search}`);
      } else {
        setError(data.error || '登入失敗，請稍後再試');
      }
    } catch {
      setError('登入時發生錯誤，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  if (checking) return <div style={{ minHeight: '100vh', background: 'var(--bg-color)' }} />;

  return (
    <div className="admin-login">
      <form className="admin-login-card glass-panel" onSubmit={submit}>
        <img src="/logo.jpg" alt="CCMTC" className="admin-login-logo" />
        <h1>CCMTC 網站管理後台</h1>
        <p className="admin-login-desc">最新消息、教師帳號、課程資源、教學成果統一在這裡管理</p>
        <label htmlFor="admin-password">管理密碼</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
        {error && <div className="admin-login-error" role="alert">{error}</div>}
        <button type="submit" disabled={loading}>{loading ? '登入中…' : '登入'}</button>
        <div className="admin-login-teacher">
          教師上傳教學成果不需登入 →{' '}
          <a href="/results/portal-upload-center">教學成果上傳中心</a>
        </div>
        <a href="/" className="admin-login-back">← 返回首頁</a>
      </form>
    </div>
  );
}
