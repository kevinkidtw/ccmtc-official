'use client';
import { useEffect, useState } from 'react';
import { daysBetween, showDate, taipeiDate } from '@/lib/loan.mjs';

const post = body => fetch('/api/loans/mine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function Loan({ loan, today }) {
  const left = loan.dueDate ? daysBetween(today, loan.dueDate) : null;
  const active = loan.status === 'active';
  return (
    <li className="pg-card">
      <p><b>{loan.dueDate ? `歸還日期 ${showDate(loan.dueDate)}` : active ? '還沒有設定歸還日期' : '已歸還'}</b>
        {active && left !== null && <>　{left < 0 ? <span className="ln-warn">已超過 {-left} 天</span> : left === 0 ? '今天到期' : `還有 ${left} 天`}</>}
        {!active && loan.dueDate && '　已歸還'}</p>
      <ul className="pg-list">{loan.items.map((i, n) => <li key={n}>{i.name}{i.assetNo && `（財產編號 ${i.assetNo}）`}{i.noTag && '（無財產標籤）'}</li>)}</ul>
      <p className="ln-note">{loan.school}　{loan.name}{loan.borrowedOn && `・${loan.borrowedOn} 借出`}</p>
      {active && <a className="ln-link" href={`/loan/manage#${loan.token}`}>延長或確認歸還</a>}
    </li>
  );
}

/** 沒有代碼時輸入 Email 索取連結；從信中連結進來（代碼在 # 後面）就列出這個 Email 的借用。 */
export default function MyLoans() {
  const [data, setData] = useState(null);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const run = async (body, done) => {
    setBusy(true); setError('');
    try {
      const res = await post(body);
      const out = await res.json().catch(() => ({}));
      if (res.ok) done(out); else setError(out.error || '連線有問題，請稍後再試');
    } catch { setError('連線失敗，請檢查網路後再試一次'); }
    setBusy(false);
  };
  useEffect(() => {
    const load = () => {
      const token = window.location.hash.slice(1);
      setData(null); setSent(false);
      if (token) run({ action: 'view', token }, setData); else setBusy(false);
    };
    load();
    window.addEventListener('hashchange', load);
    return () => window.removeEventListener('hashchange', load);
  }, []);

  if (data) {
    const today = taipeiDate();
    const group = status => data.loans.filter(l => l.status === status);
    return (
      <>
        {[['active', '借用中'], ['returned', '已歸還']].map(([status, label]) => (
          <section key={status}>
            <h2>{label}（{group(status).length}）</h2>
            <ul className="ln-mine">{group(status).map(l => <Loan key={l.token} loan={l} today={today} />)}</ul>
          </section>
        ))}
        <p className="ln-note" style={{ marginTop: '1.5rem' }}>這裡只列出用 {data.email} 登記的借用。內容有錯請聯絡中心。</p>
      </>
    );
  }
  if (sent) {
    return (
      <section>
        <div className="pg-card pg-ok" role="status">
          <h2>請到信箱收信</h2>
          <p>如果 {email} 有借用紀錄，幾分鐘內會收到查詢連結。</p>
          <p>沒收到的話，請先找一下垃圾郵件，或改用登記時填的 Email。較早的借用沒有留 Email，請直接洽中心。</p>
        </div>
      </section>
    );
  }
  if (busy && !email) return <section><p>載入中…</p></section>;
  return (
    <section>
      <form className="pg-card pg-form" onSubmit={e => { e.preventDefault(); run({ action: 'request', email }, () => setSent(true)); }}>
        <div className="wide">
          <label className="f" htmlFor="ln-mine">登記時填的 Email</label>
          <input id="ln-mine" type="email" required maxLength={120} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <small>系統會把查詢連結寄到這個信箱，打開就能看到你借用的所有東西。</small>
        </div>
        {error && <div className="pg-err wide" role="alert">{error}</div>}
        <button className="btn-primary wide" type="submit" disabled={busy}>{busy ? '寄送中…' : '寄查詢連結給我'}</button>
      </form>
    </section>
  );
}
