'use client';
import { useState, useEffect } from 'react';
import ResourcesAdmin from './ResourcesAdmin';
import TeachersAdmin from './TeachersAdmin';
import ResultsAdmin from './ResultsAdmin';
import PrintAdmin from './PrintAdmin';
import LoansAdmin from './LoansAdmin';
import { SITES } from '@/config/sites.mjs';
import { STATUS_LABEL } from '@/lib/newsFormat.mjs';

const CATEGORIES = ['一般公告', '課程消息', '競賽資訊', '活動公告'];

// 2026-12-02 主站與成果系統後台整合：分頁以網址 #hash（或 ?tab=）記住，重新整理不會跑掉。
const TABS = [
  { key: 'news', label: '📢 最新消息' },
  { key: 'teachers', label: '👩‍🏫 教師帳號' },
  { key: 'resources', label: '📚 課程資源' },
  { key: 'results', label: '📸 教學成果' },
  { key: 'print', label: '🖨️ 3D 列印申請' },
  { key: 'loans', label: '📦 教具借用' },
];
const isTab = (k) => TABS.some(t => t.key === k);

function formatDate(d) {
  return new Date(d).toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

// 後台本體（2026-12-02 改由 /admin-center/page.jsx 在確認已登入後顯示，網址不再帶 token）。
export default function AdminCenter({ onLogout }) {

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', category: '一般公告', isPinned: false, siteKey: '' });
  const [submitting, setSubmitting] = useState(false);
  const [printPending, setPrintPending] = useState(0); // 3D 列印申請待審核數
  const [selectedFile, setSelectedFile] = useState(null);
  // 本元件只在瀏覽器端、確認登入後才顯示，初始化時就能讀網址，避免先閃一下「最新消息」
  const [tab, setTab] = useState(() => {
    if (typeof window === 'undefined') return 'news';
    const fromHash = window.location.hash.slice(1);
    const fromQuery = new URLSearchParams(window.location.search).get('tab');
    return isTab(fromHash) ? fromHash : isTab(fromQuery) ? fromQuery : 'news';
  });

  const chooseTab = (key) => {
    setTab(key);
    window.history.replaceState(null, '', `${window.location.pathname}#${key}`);
  };

  const logout = async () => {
    try { await fetch('/api/admin/logout', { method: 'POST' }); } catch {}
    onLogout?.();
  };

  const apiBase = '/api/admin/announcements';

  const fetchList = async () => {
    const res = await fetch(apiBase);
    if (res.status === 401) { onLogout?.(); return; } // 登入逾時
    setList(await res.json());
    setLoading(false);
  };

  useEffect(() => { fetchList(); }, []);
  useEffect(() => {
    fetch('/api/admin/print-applications')
      .then(r => (r.ok ? r.json() : []))
      .then(rows => setPrintPending(rows.filter(a => a.status === 'pending').length))
      .catch(() => {});
  }, []);

  const showMsg = (text, ok = true) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) { showMsg('標題與內容為必填', false); return; }
    setSubmitting(true);

    let fileUrl = null;
    let fileName = null;

    if (selectedFile) {
      const uploadData = new FormData();
      uploadData.append('file', selectedFile);

      try {
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: uploadData,
        });
        if (!uploadRes.ok) {
          const errData = await uploadRes.json();
          throw new Error(errData.error || '檔案上傳失敗');
        }
        const uploadResult = await uploadRes.json();
        fileUrl = uploadResult.fileUrl;
        fileName = uploadResult.fileName;
      } catch (err) {
        showMsg(err.message, false);
        setSubmitting(false);
        return;
      }
    }

    const res = await fetch(apiBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, fileUrl, fileName }),
    });
    setSubmitting(false);
    if (res.ok) {
      setForm({ title: '', content: '', category: '一般公告', isPinned: false, siteKey: '' });
      setSelectedFile(null);
      // Reset input element value if exists
      const fileInput = document.getElementById('file-upload-input');
      if (fileInput) fileInput.value = '';
      
      showMsg('公告新增成功！');
      fetchList();
    } else {
      const d = await res.json();
      showMsg(d.error || '新增失敗', false);
    }
  };

  const togglePin = async (item) => {
    await fetch(`/api/admin/announcements/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPinned: !item.isPinned }),
    });
    fetchList();
  };

  const review = async (item, status) => {
    let reviewNote = '';
    if (status === 'rejected') {
      reviewNote = window.prompt(`退回「${item.title}」的原因（會顯示給發文教師）：`, '');
      if (reviewNote === null) return;
    }
    const res = await fetch(`/api/admin/announcements/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNote }),
    });
    showMsg(res.ok ? (status === 'published' ? '已通過並發布' : '已退回') : '操作失敗', res.ok);
    fetchList();
  };

  const pending = list.filter(i => i.status === 'pending');

  const deleteItem = async (item) => {
    if (!window.confirm(`確定要刪除「${item.title}」嗎？`)) return;
    await fetch(`/api/admin/announcements/${item.id}`, { method: 'DELETE' });
    showMsg('已刪除公告');
    fetchList();
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color)', fontFamily: 'var(--font-family)' }}>
      {/* Banner */}
      <div style={{
        background: 'var(--theme-color)', padding: '0 clamp(1rem, 4vw, 2rem)',
        height: '68px', display: 'flex', alignItems: 'center', gap: '12px',
        boxShadow: '0 2px 16px rgba(242,183,5,0.3)'
      }}>
        <img src="/logo.jpg" alt="CCMTC" style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '2px solid rgba(255,255,255,0.6)' }} />
        <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1a1a2e' }}>CCMTC 網站管理後台</span>
        <button type="button" onClick={logout} style={{ marginLeft: 'auto', fontSize: '0.875rem', fontWeight: 700, color: '#1a1a2e', background: 'transparent', border: '1.5px solid rgba(0,0,0,0.2)', padding: '5px 14px', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>登出</button>
        <a href="/" style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1a1a2e', textDecoration: 'none', background: 'rgba(0,0,0,0.1)', padding: '6px 14px', borderRadius: 999, whiteSpace: 'nowrap' }}>← 首頁</a>
      </div>

      <div style={{ maxWidth: 900, margin: '2rem auto', padding: '0 1.5rem' }}>

        {msg && (
          <div style={{
            padding: '12px 20px', borderRadius: 12, marginBottom: '1.5rem',
            background: msg.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${msg.ok ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
            color: msg.ok ? '#065f46' : '#991b1b', fontWeight: 600, fontSize: '0.9rem'
          }}>
            {msg.text}
          </div>
        )}

        <div className="admin-tabs" role="tablist">
          {TABS.map(t => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key}
              className={`admin-tab${tab === t.key ? ' active' : ''}`} onClick={() => chooseTab(t.key)}>
              {t.label}
              {t.key === 'news' && pending.length > 0 && <span className="admin-tab-badge">{pending.length}</span>}
              {t.key === 'print' && printPending > 0 && <span className="admin-tab-badge">{printPending}</span>}
            </button>
          ))}
        </div>

        {tab === 'news' && (<>
        {/* Pending review */}
        {pending.length > 0 && (
          <div className="glass-panel" style={{ padding: '1.5rem 1.75rem', marginBottom: '2rem', border: '2px solid #fcd34d' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1rem', borderLeft: '4px solid #f59e0b', paddingLeft: 12 }}>
              待審核的教師消息（{pending.length}）
            </h2>
            {pending.map(item => (
              <details key={item.id} style={{ borderBottom: '1px solid #f1f5f9', padding: '0.75rem 0' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginRight: 8 }}>{formatDate(item.updatedAt)}</span>
                  {item.title}
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 8 }}>— {item.authorName}</span>
                </summary>
                <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem', lineHeight: 1.7, margin: '0.75rem 0', padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: 8 }}>
                  {item.content}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                  分類：{item.category}
                  {item.siteKey && <>　相關網站：{SITES.find(s => s.key === item.siteKey)?.short || item.siteKey}</>}
                  {item.fileUrl && <>　附件：<a href={item.fileUrl} target="_blank" rel="noreferrer">{item.fileName || '開啟'}</a></>}
                </div>
                <button onClick={() => review(item, 'published')}
                  style={{ marginRight: 8, padding: '6px 16px', borderRadius: 8, border: 'none', background: '#10b981', color: '#fff', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                  ✓ 通過並發布
                </button>
                <button onClick={() => review(item, 'rejected')}
                  style={{ padding: '6px 16px', borderRadius: 8, border: '1.5px solid rgba(239,68,68,0.5)', background: 'transparent', color: '#dc2626', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  退回
                </button>
              </details>
            ))}
          </div>
        )}

        {/* New Announcement Form */}
        <div className="glass-panel" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.25rem', borderLeft: '4px solid var(--theme-color)', paddingLeft: 12 }}>新增公告</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>標題 *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="請輸入公告標題"
                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.95rem', outline: 'none', fontFamily: 'inherit' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>內容 *</label>
              <textarea
                value={form.content}
                onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                placeholder="請輸入公告內容"
                rows={5}
                style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.95rem', outline: 'none', resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>附件檔案 (選填，如 PDF、Word、圖片或壓縮檔)</label>
              <div 
                style={{
                  border: selectedFile ? '2px solid var(--theme-color)' : '1.5px dashed #cbd5e1',
                  borderRadius: '12px',
                  padding: '16px',
                  background: selectedFile ? 'rgba(242,183,5,0.04)' : '#fafafa',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative'
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.style.borderColor = 'var(--theme-color)';
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  if (!selectedFile) e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file) setSelectedFile(file);
                }}
                onClick={() => document.getElementById('file-upload-input').click()}
              >
                <input 
                  id="file-upload-input"
                  type="file" 
                  style={{ display: 'none' }} 
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) setSelectedFile(file);
                  }}
                />
                {selectedFile ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '1.8rem' }}>📄</span>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-main)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {selectedFile.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                    </div>
                    <button 
                      type="button" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        document.getElementById('file-upload-input').value = '';
                      }}
                      style={{
                        marginLeft: '12px',
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      清除
                    </button>
                  </div>
                ) : (
                  <div>
                    <span style={{ fontSize: '1.8rem', display: 'block', marginBottom: '6px' }}>📁</span>
                    <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '500' }}>
                      拖曳檔案至此，或 <span style={{ color: 'var(--theme-dark, #1a1a2e)', textDecoration: 'underline', fontWeight: '600' }}>點此瀏覽檔案</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 160 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>分類</label>
                <select
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.9rem', background: '#fff', fontFamily: 'inherit' }}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>相關網站（選填）</label>
                <select
                  value={form.siteKey}
                  onChange={e => setForm(f => ({ ...f, siteKey: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.9rem', background: '#fff', fontFamily: 'inherit' }}
                >
                  <option value="">（無）</option>
                  {SITES.map(s => <option key={s.key} value={s.key}>{s.icon} {s.short}</option>)}
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', paddingTop: 22 }}>
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={e => setForm(f => ({ ...f, isPinned: e.target.checked }))}
                  style={{ width: 18, height: 18, accentColor: 'var(--theme-color)' }}
                />
                置頂公告
              </label>
              <div style={{ display: 'flex', gap: '0.75rem', paddingTop: 22, marginLeft: 'auto' }}>
                <button type="button" onClick={() => setForm({ title: '', content: '', category: '一般公告', isPinned: false, siteKey: '' })}
                  style={{ padding: '10px 20px', borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                  清除
                </button>
                <button type="submit" disabled={submitting}
                  style={{ padding: '10px 24px', borderRadius: 10, border: 'none', background: submitting ? '#e2e8f0' : 'var(--theme-color)', color: '#1a1a2e', fontSize: '0.875rem', fontWeight: 800, cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                  {submitting ? '新增中…' : '✓ 新增公告'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* List */}
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.25rem', borderLeft: '4px solid var(--theme-color)', paddingLeft: 12 }}>
            公告列表 <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>（共 {list.length} 筆）</span>
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>載入中…</div>
          ) : list.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>目前尚無公告</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--theme-color)' }}>
                    {['日期', '狀態', '分類', '標題', '操作'].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.map((item, idx) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9', background: item.isPinned ? 'var(--theme-lighter)' : idx % 2 === 0 ? 'transparent' : 'rgba(248,250,252,0.5)' }}>
                      <td style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDate(item.createdAt)}</td>
                      <td style={{ padding: '10px 12px' }}>
                        {item.isPinned && <span style={{ background: 'var(--theme-color)', color: '#1a1a2e', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, marginRight: 4 }}>置頂</span>}
                        {item.status && item.status !== 'published' && (
                          <span style={{ background: item.status === 'pending' ? '#fef3c7' : '#fee2e2', color: item.status === 'pending' ? '#92400e' : '#991b1b', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999 }}>
                            {STATUS_LABEL[item.status] || item.status}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: '0.8rem' }}>
                        <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 999, fontWeight: 600, background: '#f1f5f9', color: 'var(--text-muted)' }}>{item.category}</span>
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: '0.875rem', fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.fileUrl && <span style={{ marginRight: 6, fontSize: '0.95rem', cursor: 'help' }} title={`附件: ${item.fileName}`}>📎</span>}
                        {item.title}
                        {item.authorName && item.authorId && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.authorName}</div>}
                      </td>
                      <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => togglePin(item)}
                          style={{ marginRight: 6, padding: '5px 12px', borderRadius: 8, border: '1.5px solid', borderColor: item.isPinned ? '#94a3b8' : 'var(--theme-color)', background: 'transparent', color: item.isPinned ? 'var(--text-muted)' : 'var(--theme-dark)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                          {item.isPinned ? '取消置頂' : '置頂'}
                        </button>
                        <button
                          onClick={() => deleteItem(item)}
                          style={{ padding: '5px 12px', borderRadius: 8, border: '1.5px solid rgba(239,68,68,0.4)', background: 'transparent', color: '#dc2626', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                          刪除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        </>)}

        {tab === 'teachers' && <TeachersAdmin />}
        {tab === 'resources' && <ResourcesAdmin />}
        {tab === 'results' && <ResultsAdmin />}
        {tab === 'print' && <PrintAdmin onPending={setPrintPending} />}
        {tab === 'loans' && <LoansAdmin />}
      </div>
    </div>
  );
}
