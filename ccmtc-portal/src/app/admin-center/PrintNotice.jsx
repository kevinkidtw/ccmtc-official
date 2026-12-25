'use client';
import { useState, useEffect, useRef } from 'react';

const when = d => new Date(d).toLocaleString('zh-TW', { hour12: false, timeZone: 'Asia/Taipei' });

/** 寄開通通知：先看收件人和內容，確認已加進 Cloudflare 名單，才能寄出。 */
export default function PrintNotice({ application: a, onClose }) {
  const [mail, setMail] = useState(null);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const [again, setAgain] = useState(false);
  const [first, setFirst] = useState(false); // 首位測試版本
  const [busy, setBusy] = useState(false);
  const dialog = useRef(null);
  const url = `/api/admin/print-applications/${a.id}/notice`;

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let stale = false;
    setMail(null);
    (async () => {
      const res = await fetch(`${url}${first ? '?first=1' : ''}`).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (stale) return;
      if (res?.ok) setMail(data); else setError(data?.error || '讀取預覽失敗，請重新整理');
    })();
    return () => { stale = true; };
  }, [url, first]);

  const send = async () => {
    setBusy(true); setError('');
    const res = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: mail.confirm, first, resend: !!mail.noticeAt && again }),
    }).catch(() => null);
    if (res?.ok) return onClose(`已寄出開通通知給 ${mail.to}`);
    setError((await res?.json().catch(() => null))?.error || '連線中斷，不確定有沒有寄出。請關閉後看這筆申請的寄送紀錄');
    setMail(null); // 要再寄就重新預覽
    setBusy(false);
  };

  const check = { display: 'flex', gap: 10, alignItems: 'flex-start', lineHeight: 1.6, marginTop: 10, cursor: 'pointer' };
  const button = { minHeight: 44, padding: '8px 18px', borderRadius: 10, border: '1.5px solid #cbd5e1', background: '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer' };
  const ready = mail && !mail.blocked && added && (!mail.noticeAt || again) && !busy;
  return (
    <dialog ref={dialog} aria-labelledby="notice-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
      style={{ width: 'min(680px, calc(100vw - 24px))', maxHeight: 'calc(100dvh - 24px)', margin: 'auto', border: 0, borderRadius: 16, padding: '1.4rem', overflow: 'auto', color: '#1a1a2e' }}>
      <h3 id="notice-title" style={{ fontWeight: 800, fontSize: '1.1rem' }}>{a.noticeAt ? '重寄開通通知' : '寄開通通知'}</h3>
      {error && <p role="alert" style={{ background: '#fef2f2', color: '#991b1b', borderRadius: 10, padding: '10px 14px', marginTop: 10, fontWeight: 700 }}>{error}</p>}
      {a.wantsAi && (
        <label style={check}>
          <input type="checkbox" checked={first} disabled={busy} onChange={e => setFirst(e.target.checked)} style={{ width: 20, height: 20, flex: 'none', marginTop: 2 }} />
          <span>用「首位測試」版本：加上感謝和請老師回報結果，第一次投件只排隊，由中心人員按開始。</span>
        </label>
      )}
      {!mail && !error && <p style={{ marginTop: 10 }}>讀取預覽中…</p>}
      {mail && <>
        <p style={{ marginTop: 10, lineHeight: 1.8, overflowWrap: 'anywhere' }}>收件人：<b>{a.school} {a.name}</b>，<b>{mail.to}</b><br />寄件人與回覆地址：{mail.from}<br />主旨：{mail.subject}</p>
        {mail.blocked && <p role="note" style={{ background: '#fef3c7', color: '#7c3f00', borderRadius: 10, padding: '8px 14px', marginTop: 10, fontWeight: 700 }}>{mail.blocked}</p>}
        <iframe title="信件預覽" sandbox="" srcDoc={mail.html} style={{ width: '100%', height: 'min(46vh, 420px)', marginTop: 10, border: '1px solid #cbd5e1', borderRadius: 10, background: '#fff' }} />
        <label style={check}>
          <input type="checkbox" checked={added} onChange={e => setAdded(e.target.checked)} style={{ width: 20, height: 20, flex: 'none', marginTop: 2 }} />
          <span>我已經把 <b style={{ overflowWrap: 'anywhere' }}>{mail.to}</b> 加進 Cloudflare 名單。沒有先加，老師收到信也登入不了。</span>
        </label>
        {mail.noticeAt && (
          <label style={{ ...check, color: '#991b1b' }}>
            <input type="checkbox" checked={again} onChange={e => setAgain(e.target.checked)} style={{ width: 20, height: 20, flex: 'none', marginTop: 2 }} />
            <span>{when(mail.noticeAt)} 寄過一次{mail.noticeResult === 'failed' ? '，但寄送失敗' : ''}。我確定要再寄一次。</span>
          </label>
        )}
      </>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
        <button type="button" style={button} disabled={busy} onClick={() => onClose()}>關閉，不寄</button>
        {mail && <button type="button" disabled={!ready} onClick={send}
          style={{ ...button, border: 0, background: ready ? 'var(--theme-color)' : '#e2e8f0', cursor: ready ? 'pointer' : 'not-allowed' }}>{busy ? '寄送中…' : '確認寄出'}</button>}
      </div>
    </dialog>
  );
}
