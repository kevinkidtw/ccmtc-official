'use client';
import { useState, useEffect } from 'react';
import { APPLICATION_STATUS, approvedEmails } from '@/lib/printApplication.mjs';

const btn = (color = 'var(--theme-color)') => ({
  padding: '7px 12px', borderRadius: 8, border: `1.5px solid ${color}`, background: 'transparent',
  fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
});
const BADGE = { pending: ['#fef3c7', '#7c3f00'], approved: ['#d1fae5', '#065f46'], rejected: ['#f1f5f9', '#475569'] };
const day = d => new Date(d).toLocaleDateString('zh-TW', { month: '2-digit', day: '2-digit', timeZone: 'Asia/Taipei' });

/** 種子教師 3D 列印申請審核。按「通過」只記錄結果，Email 仍要由管理者自己加進 Cloudflare 名單。 */
export default function PrintAdmin({ onPending }) {
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState(null);
  const show = (text, ok = true) => { setMsg({ text, ok }); setTimeout(() => setMsg(null), 5000); };

  const load = async () => {
    const res = await fetch('/api/admin/print-applications').catch(() => null);
    if (!res?.ok) { show('讀取申請失敗，請重新整理', false); setList(l => l || []); return; }
    const rows = await res.json();
    setList(rows);
    onPending?.(rows.filter(a => a.status === 'pending').length);
  };
  useEffect(() => { load(); }, []);

  const copy = async (text, done) => {
    try { await navigator.clipboard.writeText(text); show(done); }
    catch { window.prompt('無法自動複製，請手動複製：', text); }
  };

  const call = async (a, options, done) => {
    const res = await fetch(`/api/admin/print-applications/${a.id}`, { headers: { 'Content-Type': 'application/json' }, ...options }).catch(() => null);
    show(res?.ok ? done : '操作失敗，請重新整理後再試', !!res?.ok);
    load();
  };
  const review = (a, status) => {
    let reviewNote = '';
    if (status === 'rejected') {
      reviewNote = window.prompt(`退回「${a.school} ${a.name}」的原因（只有後台看得到）：`, '');
      if (reviewNote === null) return;
    }
    const done = { approved: '已通過，記得把 Email 加進 Cloudflare 名單', rejected: '已退回', pending: '已改回待審核' }[status];
    call(a, { method: 'PUT', body: JSON.stringify({ status, reviewNote }) }, done);
  };
  const remove = a => {
    if (window.confirm(`永久刪除「${a.school} ${a.name}」的申請？刪除後無法復原，也不會移除 Cloudflare 名單上的 Email。`)) {
      call(a, { method: 'DELETE' }, '已刪除申請');
    }
  };

  const rows = list || [];
  const emails = approvedEmails(rows);
  const count = emails ? emails.split('\n').length : 0;
  const order = { pending: 0, approved: 1, rejected: 2 };
  const sorted = [...rows].sort((a, b) => order[a.status] - order[b.status]);

  return (
    <div className="glass-panel" style={{ padding: '1.75rem' }}>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem', borderLeft: '4px solid var(--theme-color)', paddingLeft: 12 }}>3D 列印申請</h2>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.7 }}>
        老師從 <a href="/print" target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>/print</a> 送出申請。
        請先確認是本人，再按通過。通過後把 Email 加進 Cloudflare 名單，老師登入就能使用並操作印表機。
      </p>
      <button type="button" disabled={!count} onClick={() => copy(emails, `已複製 ${count} 個 Email`)}
        style={{ ...btn(), background: count ? 'var(--theme-color)' : '#f1f5f9', padding: '10px 18px', marginBottom: '1.25rem' }}>
        複製已通過的 Email（{count}）
      </button>

      {msg && (
        <div role="status" style={{ padding: '10px 16px', borderRadius: 10, marginBottom: '1rem', fontWeight: 600, fontSize: '0.88rem',
          background: msg.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: msg.ok ? '#065f46' : '#991b1b' }}>{msg.text}</div>
      )}

      {list === null ? <p>載入中…</p> : rows.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>目前沒有申請</p> : (
        <ul style={{ listStyle: 'none', display: 'grid', gap: '0.8rem' }}>
          {sorted.map(a => (
            <li key={a.id} style={{ background: '#fff', border: '1px solid #e8edf3', borderRadius: 12, padding: '1rem 1.1rem', display: 'flex', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
              <div style={{ flex: '1 1 260px', minWidth: 0, lineHeight: 1.7 }}>
                <span style={{ background: BADGE[a.status][0], color: BADGE[a.status][1], borderRadius: 6, padding: '2px 8px', fontSize: '0.78rem', fontWeight: 800, marginRight: 8 }}>{APPLICATION_STATUS[a.status]}</span>
                <b>{a.school}　{a.name}</b>
                <div style={{ overflowWrap: 'anywhere' }}>{a.email}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {day(a.createdAt)} 申請{a.wantsAi && '・想用 AI 直接投件'}{a.reviewNote && `・${a.reviewNote}`}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {a.status === 'pending' && <button type="button" style={btn('#10b981')} onClick={() => review(a, 'approved')}>通過</button>}
                {a.status === 'pending' && <button type="button" style={btn('#94a3b8')} onClick={() => review(a, 'rejected')}>退回</button>}
                {a.status !== 'pending' && <button type="button" style={btn('#94a3b8')} onClick={() => review(a, 'pending')}>改回待審核</button>}
                {a.status === 'approved' && <button type="button" style={btn()} onClick={() => copy(a.email, '已複製 Email')}>複製 Email</button>}
                <button type="button" style={btn('rgba(239,68,68,0.5)')} onClick={() => remove(a)}>刪除</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
