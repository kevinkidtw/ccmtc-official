'use client';
import { useEffect, useState } from 'react';
import AdminCenter from './AdminCenter';

// 統一後台 /admin-center（2026-12-02）：最新消息／教師帳號／課程資源／教學成果。
// 載入時先問 /api/admin/session，已登入（有效的 HttpOnly cookie）就直接顯示後台，否則顯示登入框。
// 教師上傳成果不需登入：/results/portal-upload-center

export default function AdminCenterPage() {
  const [status, setStatus] = useState('checking'); // checking | login | admin
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 舊版把 token 存在 sessionStorage，順手清掉
    try { sessionStorage.removeItem('adminToken'); } catch {}
    fetch('/api/admin/session', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => setStatus(d.admin ? 'admin' : 'login'))
      .catch(() => setStatus('login'));
  }, []);

  const toLogin = (msg = '') => {
    setPassword('');
    setError(msg);
    setStatus('login');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!password) { setError('請輸入密碼'); return; }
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
        setPassword('');
        setStatus('admin');
      } else {
        setError(data.error || '登入失敗，請稍後再試');
      }
    } catch {
      setError('登入時發生錯誤，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  if (status === 'checking') return <div style={{ minHeight: '100vh', background: 'var(--bg-color)' }} />;
  if (status === 'admin') return <AdminCenter onLogout={() => toLogin()} />;

  return (
    <div className="admin-login">
      <form className="admin-login-card glass-panel" onSubmit={submit}>
        <img src="/logo.jpg" alt="CCMTC" className="admin-login-logo" />
        <h1>CCMTC 網站管理後台</h1>
        <p className="admin-login-desc">最新消息、教師帳號、課程資源、教學成果統一在這裡管理</p>
        <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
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
