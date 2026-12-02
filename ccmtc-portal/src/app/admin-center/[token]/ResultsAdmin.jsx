'use client';
import { useEffect, useMemo, useState } from 'react';

// 教學成果管理（2026-12-02 由成果系統 /results/admin 併入主站後台）。
// 資料仍在 ccmtc-results 容器，這裡經主站的 /results/* rewrite 同網域呼叫它的 API，
// 兩個容器共用同一組 ADMIN_TOKEN。教師上傳頁 /results/portal-upload-center 維持公開不需登入。
const RESULTS = '/results';
const UPLOAD_PATH = `${RESULTS}/portal-upload-center`;
const TEMPLATE_CATEGORIES = ['3D列印', '智創機器人', '物聯網/Arduino', 'Scratch程式設計', 'AI人工智慧', '數位影音創作', '其他', '自訂'];

const h2Style = { fontSize: '1.1rem', fontWeight: 800, margin: 0, borderLeft: '4px solid var(--theme-color)', paddingLeft: 12 };
const btn = (bg, color, border = 'transparent') => ({
  display: 'inline-block', padding: '5px 12px', borderRadius: 8, border: `1.5px solid ${border}`,
  background: bg, color, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
  fontFamily: 'inherit', textDecoration: 'none', marginRight: 6, whiteSpace: 'nowrap',
});
const inputStyle = { width: '100%', padding: '10px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.92rem', fontFamily: 'inherit', boxSizing: 'border-box' };

export default function ResultsAdmin({ token }) {
  const q = `token=${encodeURIComponent(token)}`;
  const [posts, setPosts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [state, setState] = useState('loading'); // loading | ok | error
  const [keyword, setKeyword] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [copied, setCopied] = useState(false);
  const [uploadUrl, setUploadUrl] = useState(UPLOAD_PATH);
  const [showTplForm, setShowTplForm] = useState(false);
  const [tpl, setTpl] = useState({ name: '', category: TEMPLATE_CATEGORIES[0], custom: '', content: '' });
  const [savingTpl, setSavingTpl] = useState(false);

  useEffect(() => {
    setUploadUrl(`${window.location.origin}${UPLOAD_PATH}`);
    Promise.all([
      fetch(`${RESULTS}/api/admin/posts?${q}`).then(r => (r.ok ? r.json() : Promise.reject(r.status))),
      fetch(`${RESULTS}/api/templates`).then(r => r.json()).catch(() => ({ templates: [] })),
    ])
      .then(([p, t]) => {
        setPosts(p.posts || []);
        setTemplates(t.templates || []);
        setState('ok');
      })
      .catch(() => setState('error'));
  }, [q]);

  const shown = useMemo(() => {
    const k = keyword.trim();
    if (!k) return posts;
    return posts.filter(p => [p.school, p.teacher, p.subject, p.category, p.gradeLevel].some(v => String(v || '').includes(k)));
  }, [posts, keyword]);

  const copyUploadUrl = async () => {
    try {
      await navigator.clipboard.writeText(uploadUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('複製下方網址給教師：', uploadUrl);
    }
  };

  const deletePost = async (post) => {
    if (!window.confirm(`確定要刪除「${post.school}・${post.subject}」嗎？\n此操作無法復原，照片也會一併刪除。`)) return;
    setBusyId(post.id);
    try {
      const res = await fetch(`${RESULTS}/api/admin/posts/${post.id}?${q}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (data.success) setPosts(prev => prev.filter(p => p.id !== post.id));
      else alert('刪除失敗：' + (data.error || '未知錯誤'));
    } catch {
      alert('刪除時發生錯誤');
    } finally {
      setBusyId(null);
    }
  };

  const addTemplate = async (e) => {
    e.preventDefault();
    const category = tpl.category === '自訂' ? tpl.custom.trim() : tpl.category;
    if (!tpl.name.trim() || !tpl.content.trim()) { alert('請填寫範本名稱與內容'); return; }
    if (!category) { alert('請選擇或填寫課程主題分類'); return; }
    setSavingTpl(true);
    try {
      const res = await fetch(`${RESULTS}/api/templates?${q}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: tpl.name.trim(), content: tpl.content, category }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setTemplates(prev => [data.template, ...prev]);
        setTpl({ name: '', category: TEMPLATE_CATEGORIES[0], custom: '', content: '' });
        setShowTplForm(false);
      } else {
        alert('新增失敗：' + (data.error || '未知錯誤'));
      }
    } catch {
      alert('新增範本時發生錯誤');
    } finally {
      setSavingTpl(false);
    }
  };

  const deleteTemplate = async (t) => {
    if (!window.confirm(`確定要刪除範本「${t.name}」嗎？`)) return;
    setBusyId(t.id);
    try {
      const res = await fetch(`${RESULTS}/api/templates/${t.id}?${q}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (data.success) setTemplates(prev => prev.filter(x => x.id !== t.id));
      else alert('刪除失敗：' + (data.error || '未知錯誤'));
    } catch {
      alert('刪除時發生錯誤');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      {/* 教師上傳入口：公開、不需登入 */}
      <div className="glass-panel results-upload-card">
        <div className="results-upload-icon">📤</div>
        <div className="results-upload-body">
          <div className="results-upload-title">教師上傳成果入口（公開，不需登入）</div>
          <div className="results-upload-desc">把這個網址給到校授課的教師，填表、上傳照片即可，送出後會出現在下方列表。</div>
          <code className="results-upload-url">{uploadUrl}</code>
        </div>
        <div className="results-upload-actions">
          <button type="button" onClick={copyUploadUrl} style={btn('var(--theme-color)', '#1a1a2e')}>
            {copied ? '✓ 已複製' : '複製網址'}
          </button>
          <a href={UPLOAD_PATH} target="_blank" rel="noreferrer" style={btn('#fff', 'var(--text-main)', '#e2e8f0')}>開啟上傳頁</a>
        </div>
      </div>

      {/* 成果列表 */}
      <div className="glass-panel" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2 style={h2Style}>
            成果列表 {state === 'ok' && <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>（共 {posts.length} 筆）</span>}
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href={RESULTS} target="_blank" rel="noreferrer" style={btn('#fff', 'var(--text-main)', '#e2e8f0')}>看前台成果頁</a>
            {state === 'ok' && posts.length > 0 && (
              <a href={`${RESULTS}/api/admin/backup?${q}`} style={btn('rgba(242,183,5,0.12)', 'var(--theme-dark)', 'rgba(242,183,5,0.4)')}>💾 備份全部成果</a>
            )}
          </div>
        </div>

        {state === 'loading' && <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>載入中…</div>}
        {state === 'error' && (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#991b1b' }}>
            讀不到成果系統資料，請確認 ccmtc-results 容器是否正常運作。
          </div>
        )}
        {state === 'ok' && (
          <>
            <input
              type="search"
              placeholder="搜尋學校、教師、課程主題…"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              style={{ ...inputStyle, marginBottom: '1rem' }}
            />
            {shown.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>{posts.length ? '沒有符合的成果' : '目前尚無成果資料'}</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--theme-color)' }}>
                      {['日期', '學校', '年段', '教師', '課程主題', '照片', '操作'].map(h => (
                        <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((p, i) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 ? 'rgba(248,250,252,0.5)' : 'transparent' }}>
                        <td style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{new Date(p.date).toLocaleDateString('zh-TW')}</td>
                        <td style={{ padding: '10px 12px', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>{p.school}</td>
                        <td style={{ padding: '10px 12px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{p.gradeLevel}</td>
                        <td style={{ padding: '10px 12px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{p.teacher}</td>
                        <td style={{ padding: '10px 12px', fontSize: '0.875rem', fontWeight: 500, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <a href={`${RESULTS}/post/${p.id}`} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>{p.subject}</a>
                        </td>
                        <td style={{ padding: '10px 12px', fontSize: '0.8rem', textAlign: 'center', color: 'var(--text-muted)' }}>{p._count?.photos ?? 0}</td>
                        <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                          <a href={`${RESULTS}/admin/${encodeURIComponent(token)}/edit/${p.id}`} style={btn('var(--theme-color)', '#1a1a2e')}>編輯</a>
                          <a href={`${RESULTS}/api/admin/posts/${p.id}/download?${q}`} style={btn('#e0f2fe', '#0369a1', '#bae6fd')}>下載</a>
                          <button type="button" onClick={() => deletePost(p)} disabled={busyId === p.id} style={btn('transparent', '#dc2626', 'rgba(239,68,68,0.4)')}>
                            {busyId === p.id ? '刪除中…' : '刪除'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* 簡介範本：教師上傳時可套用 */}
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2 style={h2Style}>
            簡介範本 <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>（共 {templates.length} 個，教師上傳時可套用）</span>
          </h2>
          <button type="button" onClick={() => setShowTplForm(v => !v)} style={btn(showTplForm ? '#e2e8f0' : 'var(--theme-color)', '#1a1a2e')}>
            {showTplForm ? '✕ 取消' : '➕ 新增範本'}
          </button>
        </div>

        {showTplForm && (
          <form onSubmit={addTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', padding: '1rem', marginBottom: '1.25rem', background: '#fafafa', borderRadius: 12 }}>
            <input placeholder="範本名稱，例如：李老師-3D列印入門" value={tpl.name} onChange={e => setTpl(v => ({ ...v, name: e.target.value }))} style={inputStyle} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {TEMPLATE_CATEGORIES.map(c => (
                <button key={c} type="button" onClick={() => setTpl(v => ({ ...v, category: c }))}
                  style={btn(tpl.category === c ? 'var(--theme-color)' : '#fff', '#1a1a2e', tpl.category === c ? 'var(--theme-color)' : '#cbd5e1')}>
                  {c}
                </button>
              ))}
            </div>
            {tpl.category === '自訂' && (
              <input placeholder="自訂分類名稱" value={tpl.custom} onChange={e => setTpl(v => ({ ...v, custom: e.target.value }))} style={inputStyle} />
            )}
            <textarea rows={5} placeholder="教學簡介範本內容，教師套用後可再修改" value={tpl.content} onChange={e => setTpl(v => ({ ...v, content: e.target.value }))} style={{ ...inputStyle, resize: 'vertical' }} />
            <div>
              <button type="submit" disabled={savingTpl} style={{ ...btn('var(--theme-color)', '#1a1a2e'), padding: '9px 22px', fontSize: '0.875rem' }}>
                {savingTpl ? '儲存中…' : '💾 儲存範本'}
              </button>
            </div>
          </form>
        )}

        {templates.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>目前尚無範本</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--theme-color)' }}>
                  {['範本名稱', '分類', '內容預覽', '操作'].map(h => (
                    <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {templates.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 12px', fontSize: '0.875rem', fontWeight: 600, maxWidth: 220 }}>{t.name}</td>
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 999, fontWeight: 600, background: '#f1f5f9', color: 'var(--text-muted)' }}>{t.category || '其他'}</span>
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.content}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <button type="button" onClick={() => deleteTemplate(t)} disabled={busyId === t.id} style={btn('transparent', '#dc2626', 'rgba(239,68,68,0.4)')}>
                        {busyId === t.id ? '刪除中…' : '刪除'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
