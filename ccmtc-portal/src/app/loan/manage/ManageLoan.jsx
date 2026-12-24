'use client';
import { useEffect, useState } from 'react';
import { addDays, daysBetween, MAX_DAYS, showDate, taipeiDate } from '@/lib/loan.mjs';

/** 從確認信或提醒信的連結進來。代碼在網址 # 後面，只在按鈕或讀取時用 POST 送出。 */
export default function ManageLoan() {
  const [loan, setLoan] = useState(null);
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const call = async (action, extra = {}) => {
    setBusy(true); setError(''); setDone('');
    try {
      const res = await fetch('/api/loans/manage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: window.location.hash.slice(1), action, ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setLoan(data);
        if (action === 'extend') { setDue(''); setDone(`已延長到 ${showDate(data.dueDate)}。${data.mailed ? '確認信已寄出。' : '確認信稍後會自動寄出。'}`); }
        if (action === 'confirm') setDone('謝謝，已記下你會如期歸還。');
      } else setError(data.error || '連線有問題，請稍後再試');
    } catch { setError('連線失敗，請檢查網路後再試一次'); }
    setBusy(false);
  };
  useEffect(() => {
    const load = () => call('view');
    load();
    window.addEventListener('hashchange', load);
    return () => window.removeEventListener('hashchange', load);
  }, []);

  const alert = error && <div className="pg-err" role="alert" style={{ marginTop: '1rem' }}>{error}</div>;
  if (!loan) return <section>{alert || <p>載入中…</p>}</section>;

  const today = taipeiDate();
  const left = loan.dueDate ? daysBetween(today, loan.dueDate) : null;
  const min = addDays(loan.dueDate > today ? loan.dueDate : today, 1);
  const max = addDays(today, MAX_DAYS);
  const active = loan.status === 'active';
  return (
    <section>
      <div className="pg-card">
        <table className="ln-sum">
          <tbody>
            <tr><th>歸還日期</th><td><b>{loan.dueDate ? showDate(loan.dueDate) : '還沒有設定'}</b><br />
              {!active ? '已歸還' : left === null ? '請在下面選擇預計歸還日期' : left < 0 ? <span className="ln-warn">已超過 {-left} 天</span> : left === 0 ? '今天到期' : `還有 ${left} 天`}</td></tr>
            <tr><th>借用項目</th><td><ul>{loan.items.map((i, n) => <li key={n}><b>{i.name}</b>{i.assetNo && <><br />財產編號 {i.assetNo}</>}{i.noTag && <><br />無財產標籤</>}</li>)}</ul></td></tr>
            <tr><th>借用人</th><td>{loan.school}　{loan.name}</td></tr>
          </tbody>
        </table>
      </div>
      {done && <div className="pg-card" role="status" style={{ marginTop: '1rem', background: '#ecfdf5', borderColor: '#a7f3d0', fontWeight: 700 }}>{done}</div>}
      {alert}
      {active && (
        <>
          <h2 style={{ marginTop: '2rem' }}>{left === null ? '設定歸還日期' : '要繼續借用'}</h2>
          <form className="pg-card pg-form" onSubmit={e => { e.preventDefault(); call('extend', { dueDate: due }); }}>
            <div className="wide">
              <label className="f" htmlFor="ln-new">新的歸還日期</label>
              <input id="ln-new" type="date" required min={min} max={max} value={due} onChange={e => setDue(e.target.value)} />
            </div>
            <button className="btn-primary wide" type="submit" disabled={busy}>{left === null ? '儲存' : '延長借用'}</button>
          </form>
          {left !== null && left >= 0 && (
            <>
              <h2 style={{ marginTop: '2rem' }}>會如期歸還</h2>
              <div className="pg-card">
                {loan.confirmed ? <p>你已確認會在 {showDate(loan.dueDate)} 前歸還。</p>
                  : <button type="button" className="ln-btn" disabled={busy} onClick={() => call('confirm')}>確認會在 {showDate(loan.dueDate)} 前歸還</button>}
              </div>
            </>
          )}
        </>
      )}
      <p style={{ marginTop: '1.5rem' }}><a className="ln-link" href="/loan/mine">查詢我的所有借用</a></p>
    </section>
  );
}
