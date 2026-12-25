'use client';
import { useState, useEffect } from 'react';
import { APPLICATION_STATUS, approvedEmails } from '@/lib/printApplication.mjs';
import { copyCodeCommand, lineMessage } from '@/lib/printNotice.mjs';
import PrintNotice from './PrintNotice';

const btn = (color = 'var(--theme-color)') => ({
  padding: '7px 12px', borderRadius: 8, border: `1.5px solid ${color}`, background: 'transparent',
  fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
});
const BADGE = { pending: ['#fef3c7', '#7c3f00'], approved: ['#d1fae5', '#065f46'], rejected: ['#f1f5f9', '#475569'] };
const day = d => new Date(d).toLocaleDateString('zh-TW', { month: '2-digit', day: '2-digit', timeZone: 'Asia/Taipei' });

const time = d => new Date(d).toLocaleString('zh-TW', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Taipei' });
const NOTICE = {
  sent: a => ['#065f46', `開通通知：${time(a.noticeAt)} 已寄出`],
  failed: a => ['#991b1b', `開通通知：${time(a.noticeAt)} 寄送失敗，請重寄`],
  sending: a => ['#7c3f00', `開通通知：${time(a.noticeAt)} 寄送中斷，請先問老師有沒有收到，再決定要不要重寄`],
};

/** 種子教師 3D 列印申請審核。按「通過」只記錄結果，Email 仍要由管理者自己加進 Cloudflare 名單。 */
export default function PrintAdmin({ onPending }) {
  const [list, setList] = useState(null);
  const [codes, setCodes] = useState(null);
  const [draft, setDraft] = useState({}); // 還沒存的代號
  const [notice, setNotice] = useState(null);
  const [msg, setMsg] = useState(null);
  const show = (text, ok = true) => { setMsg({ text, ok }); setTimeout(() => setMsg(null), 5000); };

  const load = async () => {
    const res = await fetch('/api/admin/print-applications').catch(() => null);
    if (!res?.ok) { show('讀取申請失敗，請重新整理', false); setList(l => l || []); return; }
    const rows = await res.json();
    setList(rows);
    onPending?.(rows.filter(a => a.status === 'pending').length);
    const info = await fetch('/api/admin/print-codes').catch(() => null);
    setCodes(info?.ok ? await info.json() : null);
  };
  useEffect(() => { load(); }, []);

  const copy = async (text, done) => {
    try { await navigator.clipboard.writeText(text); show(done); }
    catch { window.prompt('無法自動複製，請手動複製：', text); }
  };

  const call = async (a, options, done, path = '') => {
    const res = await fetch(`/api/admin/print-applications/${a.id}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options }).catch(() => null);
    const error = res && !res.ok && (await res.json().catch(() => null))?.error;
    show(res?.ok ? done : error || '操作失敗，請重新整理後再試', !!res?.ok);
    load();
    return !!res?.ok;
  };
  const review = (a, status) => {
    let reviewNote = '';
    if (status === 'rejected') {
      reviewNote = window.prompt(`退回「${a.school} ${a.name}」的原因（只有後台看得到）：`, '');
      if (reviewNote === null) return;
    }
    const done = { approved: '已通過。請先把 Email 加進 Cloudflare 名單，再寄開通通知', rejected: '已退回', pending: '已改回待審核' }[status];
    call(a, { method: 'PUT', body: JSON.stringify({ status, reviewNote }) }, done);
  };
  const remove = a => {
    if (window.confirm(`永久刪除「${a.school} ${a.name}」的申請？刪除後無法復原，也不會移除 Cloudflare 名單上的 Email。`)) {
      call(a, { method: 'DELETE' }, '已刪除申請');
    }
  };

  const codeOf = a => draft[a.id] ?? a.teacherCode ?? codes?.suggested[a.id] ?? '';
  const saveCode = async a => {
    const code = codeOf(a).trim();
    if (!code && !a.teacherCode) return show('請先填代號，例如 T02', false);
    const retireOld = !!a.teacherCode && window.confirm(`${a.teacherCode} 的投件碼已經交給老師了嗎？\n\n按「確定」：${a.teacherCode} 之後不再配給別人。\n按「取消」：還沒交出去，${a.teacherCode} 可以再配給別人。`);
    if (!window.confirm(code ? `把「${a.school} ${a.name}」的代號設為 ${code.toUpperCase()}？` : `清除「${a.school} ${a.name}」的代號 ${a.teacherCode}？`)) return;
    if (await call(a, { method: 'PUT', body: JSON.stringify({ code, retireOld }) }, code ? '代號已儲存' : '代號已清除', '/code')) {
      setDraft(({ [a.id]: _, ...rest }) => rest);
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
        順序：確認是本人 → 按「通過」→ 把 Email 加進 Cloudflare 名單 → 配發代號（要用 AI 投件的老師）→ 寄開通通知 → 複製 LINE 訊息傳給老師 → 另外單獨傳一則投件碼。
        投件碼不要填在這裡。
      </p>
      {codes && (
        <p role="note" style={{ fontSize: '0.88rem', lineHeight: 1.7, marginBottom: '1rem', padding: '8px 14px', borderRadius: 10,
          background: codes.low ? '#fef3c7' : '#f1f5f9', color: codes.low ? '#7c3f00' : '#475569' }}>
          {codes.left ? <>還有 <b>{codes.left}</b> 組準備好的代號。</> : <b>準備好的代號用完了。</b>}
          {codes.low && ' 請先建立新一批投件碼。'}
          {!codes.installReady ? ' 安裝指令還沒準備好，要用 AI 投件的老師暫時只能預覽通知信，不能寄。'
            : !codes.installPublic && ' 安裝指令還在首位測試，要用 AI 投件的老師只能寄「首位測試」版本。'}
        </p>
      )}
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
                {a.noticeAt && NOTICE[a.noticeResult] && (([color, text]) => <div style={{ fontSize: '0.82rem', fontWeight: 700, color }}>{text}</div>)(NOTICE[a.noticeResult](a))}
                {a.status === 'approved' && (a.wantsAi || a.teacherCode) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 6 }}>
                    <label htmlFor={`code-${a.id}`} style={{ fontSize: '0.85rem', fontWeight: 700 }}>代號</label>
                    <input id={`code-${a.id}`} value={codeOf(a)} maxLength={5} autoComplete="off" placeholder="T02"
                      onChange={e => setDraft(d => ({ ...d, [a.id]: e.target.value }))}
                      style={{ width: 76, padding: '6px 8px', borderRadius: 8, border: '1.5px solid #cbd5e1', font: 'inherit', fontSize: '0.9rem' }} />
                    {codeOf(a) !== (a.teacherCode || '') && <button type="button" style={btn()} onClick={() => saveCode(a)}>{a.teacherCode ? '更改代號' : '確認代號'}</button>}
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {a.teacherCode ? (codeOf(a) === a.teacherCode ? '已配發' : '還沒儲存') : codeOf(a) ? '建議，確認後才會存' : '沒有準備好的代號'}
                    </span>
                  </div>
                )}
                {a.status === 'approved' && lineMessage(a) && (a.noticeResult === 'sent' ? (
                  <div style={{ marginTop: 8, fontSize: '0.85rem', lineHeight: 1.7 }}>
                    <button type="button" style={btn()} onClick={() => copy(lineMessage(a), '已複製 LINE 訊息。投件碼請另外單獨傳一則')}>複製 LINE 訊息</button>
                    <p style={{ marginTop: 6 }}>投件碼要另外單獨傳一則，而且只傳到和老師的一對一聊天，不要傳到群組。在你的 Mac 終端機執行下面這行，投件碼會放進剪貼簿：</p>
                    <code style={{ display: 'block', background: '#f1f5f9', borderRadius: 8, padding: '8px 12px', margin: '4px 0 6px', overflowWrap: 'anywhere' }}>{copyCodeCommand(a.teacherCode)}</code>
                    <button type="button" style={btn('#94a3b8')} onClick={() => copy(copyCodeCommand(a.teacherCode), '已複製指令，請貼到終端機執行')}>複製指令</button>
                  </div>
                ) : (
                  <div style={{ marginTop: 8, fontSize: '0.85rem' }}>
                    <button type="button" disabled aria-describedby={`line-${a.id}`} style={{ ...btn('#cbd5e1'), color: '#64748b', cursor: 'not-allowed' }}>複製 LINE 訊息</button>
                    <span id={`line-${a.id}`} style={{ marginLeft: 8, color: 'var(--text-muted)' }}>請先寄出開通通知，訊息裡會請老師看那封信</span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {a.status === 'pending' && <button type="button" style={btn('#10b981')} onClick={() => review(a, 'approved')}>通過</button>}
                {a.status === 'pending' && <button type="button" style={btn('#94a3b8')} onClick={() => review(a, 'rejected')}>退回</button>}
                {a.status !== 'pending' && <button type="button" style={btn('#94a3b8')} onClick={() => review(a, 'pending')}>改回待審核</button>}
                {a.status === 'approved' && <button type="button" style={btn()} onClick={() => copy(a.email, '已複製 Email')}>複製 Email</button>}
                {a.status === 'approved' && <button type="button" style={btn('#10b981')} onClick={() => setNotice(a)}>{a.noticeAt ? '重寄開通通知' : '寄開通通知'}</button>}
                <button type="button" style={btn('rgba(239,68,68,0.5)')} onClick={() => remove(a)}>刪除</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {notice && <PrintNotice application={notice} onClose={text => { setNotice(null); if (text) show(text); load(); }} />}
    </div>
  );
}
