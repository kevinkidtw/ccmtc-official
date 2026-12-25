'use client';
import { useEffect, useState } from 'react';
import { assetKey, checkQuestion, daysBetween, duplicateAssets, needsCheck, REVIEW_LABEL, taipeiDate } from '@/lib/loan.mjs';

const btn = (color = '#94a3b8') => ({
  padding: '7px 12px', borderRadius: 8, border: `1.5px solid ${color}`, background: 'transparent',
  fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
});
const tag = (bg, fg) => ({ background: bg, color: fg, borderRadius: 6, padding: '2px 8px', fontSize: '0.78rem', fontWeight: 800, marginRight: 6, display: 'inline-block' });
const day = d => taipeiDate(new Date(d).getTime());

const FILTERS = [['active', '借用中'], ['overdue', '已逾期'], ['soon', '30 天內到期'], ['nodue', '沒有歸還日期'], ['returned', '已歸還'], ['check', '待老師核對'], ['replied', '老師已回覆']];

/** 教具借用總覽：所有借用資訊與期限。 */
export default function LoansAdmin() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('active');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState(null);
  const [due, setDue] = useState({ id: null, value: '' });
  const [mail, setMail] = useState({ id: null, value: '' });
  const show = (text, ok = true) => { setMsg({ text, ok }); setTimeout(() => setMsg(null), 5000); };

  const load = async () => {
    const res = await fetch('/api/admin/loans').catch(() => null);
    if (!res?.ok) { show('讀取借用資料失敗，請重新整理', false); setData(d => d || { enabled: true, loans: [] }); return; }
    setData(await res.json());
  };
  useEffect(() => { load(); }, []);

  const call = async (loan, method, body, done) => {
    const res = await fetch(`/api/admin/loans/${loan.id}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => null);
    const out = await res?.json().catch(() => ({}));
    if (res?.ok) { show(out.noEmail ? '已改期限。這筆沒有 Email，所以沒有通知老師' : out.mailed === false ? `${done}，但通知信沒有寄出，系統會再試` : done); setDue({ id: null, value: '' }); setMail({ id: null, value: '' }); }
    else show(out?.error || '操作失敗，請重新整理後再試', false);
    load();
  };

  const copyLink = async () => {
    const url = `${window.location.origin}/loan/review#${data.reviewToken}`;
    try { await navigator.clipboard.writeText(url); show('已複製核對頁連結，可以貼到老師群組'); }
    catch { window.prompt('請複製這個連結', url); }
  };

  if (!data) return <p>載入中…</p>;
  if (!data.enabled) return <div className="glass-panel" style={{ padding: '1.75rem' }}>借用系統尚未開放。</div>;

  const today = taipeiDate();
  const left = l => (l.dueDate ? daysBetween(today, l.dueDate) : null);
  const match = {
    active: l => l.status === 'active',
    overdue: l => l.status === 'active' && l.dueDate && left(l) < 0,
    nodue: l => l.status === 'active' && !l.dueDate,
    soon: l => l.status === 'active' && l.dueDate && left(l) >= 0 && left(l) <= 30,
    returned: l => l.status === 'returned',
    check: l => needsCheck(l) && !l.review,
    replied: l => Boolean(l.review),
  };
  const dup = duplicateAssets(data.loans);
  const key = q.trim().toLowerCase();
  // 有期限的依歸還日期排前面，其餘（舊紀錄）依借用日期由新到舊
  const order = (a, b) => (a.dueDate && b.dueDate ? a.dueDate.localeCompare(b.dueDate)
    : a.dueDate ? -1 : b.dueDate ? 1 : (b.borrowedOn || '').localeCompare(a.borrowedOn || ''));
  const rows = data.loans.filter(match[filter]).sort(order).filter(l => !key
    || [l.school, l.name, l.email || '', l.note || '', ...l.items.flatMap(i => [i.name, i.assetNo || ''])].some(v => v.toLowerCase().includes(key)));

  return (
    <div className="glass-panel" style={{ padding: '1.75rem' }}>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.5rem', borderLeft: '4px solid var(--theme-color)', paddingLeft: 12 }}>教具與設備借用</h2>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.7 }}>
        老師從 <a href="/loan" target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>/loan</a> 登記。依歸還日期排序，收到教具後請按「已歸還」。
      </p>
      {data.loans.some(l => needsCheck(l)) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: '1rem', fontSize: '0.88rem' }}>
          <span>給老師核對舊紀錄：</span>
          <button type="button" style={btn('var(--theme-color)')} onClick={copyLink}>複製核對頁連結</button>
          <a href={`/loan/review#${data.reviewToken}`} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>打開看看</a>
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: '1rem' }}>
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
            style={{ ...btn(), padding: '9px 14px', background: filter === k ? 'var(--theme-color)' : '#fff' }}>
            {label}（{data.loans.filter(match[k]).length}）
          </button>
        ))}
        <input type="search" aria-label="搜尋借用" placeholder="搜尋學校、老師、教具或編號" value={q} onChange={e => setQ(e.target.value)}
          style={{ flex: '1 1 200px', minHeight: 40, padding: '6px 12px', borderRadius: 8, border: '1.5px solid #94a3b8', font: 'inherit', fontSize: '0.9rem' }} />
      </div>
      {msg && (
        <div role="status" style={{ padding: '10px 16px', borderRadius: 10, marginBottom: '1rem', fontWeight: 600, fontSize: '0.88rem',
          background: msg.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: msg.ok ? '#065f46' : '#991b1b' }}>{msg.text}</div>
      )}
      {!rows.length ? <p style={{ color: 'var(--text-muted)' }}>沒有符合的借用</p> : (
        <ul style={{ listStyle: 'none', display: 'grid', gap: '0.8rem' }}>
          {rows.map(l => {
            const n = left(l);
            const active = l.status === 'active';
            return (
              <li key={l.id} style={{ background: '#fff', border: `1px solid ${active && n < 0 ? '#fca5a5' : '#e8edf3'}`, borderRadius: 12, padding: '1rem 1.1rem', lineHeight: 1.7 }}>
                <div style={{ marginBottom: 4 }}>
                  {!active ? <span style={tag('#f1f5f9', '#475569')}>已歸還</span>
                    : n === null ? <span style={tag('#f1f5f9', '#475569')}>沒有歸還日期</span>
                    : n < 0 ? <span style={tag('#fee2e2', '#991b1b')}>逾期 {-n} 天</span>
                      : <span style={n <= 30 ? tag('#fef3c7', '#7c3f00') : tag('#d1fae5', '#065f46')}>{n === 0 ? '今天到期' : `還有 ${n} 天`}</span>}
                  {active && l.dueDate && l.returnConfirmedFor === l.dueDate && <span style={tag('#dbeafe', '#1e3a8a')}>老師確認如期歸還</span>}
                  {active && l.extendCount > 0 && <span style={tag('#f1f5f9', '#475569')}>延長 {l.extendCount} 次</span>}
                  {active && l.mailFails > 0 && <span style={tag('#fee2e2', '#991b1b')}>信件寄送失敗</span>}
                  {l.imported && <span style={tag('#ede9fe', '#4c1d95')}>舊紀錄</span>}
                  {l.dueDate && <b>歸還日期 {l.dueDate}</b>}
                </div>
                <div><b>{l.school}　{l.name}</b>　<span style={{ overflowWrap: 'anywhere' }}>{l.email || '沒有 Email'}</span></div>
                <ul style={{ paddingLeft: '1.2rem', margin: '4px 0' }}>
                  {l.items.map(i => (
                    <li key={i.id}>
                      {i.name}　{i.assetNo || (i.noTag ? <span style={tag('#f1f5f9', '#475569')}>無財產標籤</span> : !l.imported && <span style={{ color: '#8a4b00' }}>沒有填編號</span>)}　
                      {i.photoId && <a href={`/api/admin/loan-photos/${i.photoId}`} target="_blank" rel="noreferrer">看照片</a>}
                      {active && dup.has(assetKey(i.assetNo)) && <b style={{ color: '#991b1b' }}>　這個編號有另一筆借用中</b>}
                    </li>
                  ))}
                </ul>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                  {l.imported ? `${l.borrowedOn || '借用日期不明'} 借出` : `${day(l.createdAt)} 登記`}{l.dueDate && l.reminderSentFor === l.dueDate && '・已寄歸還提醒'}{l.returnedAt && `・${day(l.returnedAt)} 歸還`}
                  {l.note && <div style={{ whiteSpace: 'pre-line' }}>備註：{l.note}</div>}
                </div>
                {l.review && (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 10, padding: '0.7rem 0.9rem', marginBottom: 8, fontSize: '0.88rem', overflowWrap: 'anywhere' }}>
                    <b>老師回覆：{REVIEW_LABEL[l.review.answer]}</b>（{day(l.review.createdAt)}）
                    {l.review.dueDate && <div>預計歸還 {l.review.dueDate}・{l.review.email}</div>}
                    {l.review.note && <div>說明：{l.review.note}</div>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {l.review.answer !== 'other' && <button type="button" style={btn('#10b981')} onClick={() => call(l, 'PUT', { action: 'checked', apply: true }, l.review.answer === 'using' ? '已更新，確認信已寄給老師' : '已標記歸還')}>{l.review.answer === 'using' ? '照回覆更新並寄確認信' : '照回覆標記歸還'}</button>}
                      <button type="button" style={btn()} onClick={() => call(l, 'PUT', { action: 'checked' }, '已標示核對完成，借用狀態沒有改變')}>只標示已核對</button>
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  {!l.review && checkQuestion(l.note) && <button type="button" style={btn()} onClick={() => call(l, 'PUT', { action: 'checked' }, '已標示核對完成，借用狀態沒有改變')}>標示已核對</button>}
                  {active && <button type="button" style={btn('#10b981')} onClick={() => call(l, 'PUT', { action: 'return' }, '已標記歸還')}>已歸還</button>}
                  {active && due.id !== l.id && <button type="button" style={btn()} onClick={() => setDue({ id: l.id, value: l.dueDate || '' })}>{l.dueDate ? '改期限' : '設定歸還日期'}</button>}
                  {active && due.id === l.id && (
                    <>
                      <input type="date" aria-label="新的歸還日期" value={due.value} onChange={e => setDue({ id: l.id, value: e.target.value })} style={{ minHeight: 36, padding: '4px 8px', borderRadius: 8, border: '1.5px solid #94a3b8', font: 'inherit' }} />
                      <button type="button" style={btn('var(--theme-color)')} onClick={() => call(l, 'PUT', { action: 'due', dueDate: due.value }, '已改期限並通知老師')}>{l.email ? '儲存並通知老師' : '儲存'}</button>
                      <button type="button" style={btn()} onClick={() => setDue({ id: null, value: '' })}>取消</button>
                    </>
                  )}
                  {active && mail.id !== l.id && <button type="button" style={btn()} onClick={() => setMail({ id: l.id, value: l.email || '' })}>{l.email ? '改 Email' : '補上 Email'}</button>}
                  {active && mail.id === l.id && (
                    <>
                      <input type="email" aria-label="老師的 Email" value={mail.value} onChange={e => setMail({ id: l.id, value: e.target.value })} style={{ minHeight: 36, padding: '4px 8px', borderRadius: 8, border: '1.5px solid #94a3b8', font: 'inherit' }} />
                      <button type="button" style={btn('var(--theme-color)')} onClick={() => call(l, 'PUT', { action: 'email', email: mail.value }, '已儲存 Email，沒有寄信')}>儲存</button>
                      <button type="button" style={btn()} onClick={() => setMail({ id: null, value: '' })}>取消</button>
                    </>
                  )}
                  {active && l.email && l.dueDate && <button type="button" style={btn()} onClick={() => call(l, 'PUT', { action: 'resend' }, '確認信已寄出')}>重寄確認信</button>}
                  {!active && <button type="button" style={btn()} onClick={() => call(l, 'PUT', { action: 'reopen' }, '已改回借用中')}>改回借用中</button>}
                  <button type="button" style={btn('rgba(239,68,68,0.5)')} onClick={() => {
                    if (window.confirm(`永久刪除「${l.school} ${l.name}」這筆借用和照片？刪除後無法復原。`)) call(l, 'DELETE', null, '已刪除');
                  }}>刪除</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
