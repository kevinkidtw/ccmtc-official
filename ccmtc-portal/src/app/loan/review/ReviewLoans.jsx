'use client';
import { useEffect, useState } from 'react';
import { addDays, MAX_DAYS, showDate, taipeiDate } from '@/lib/loan.mjs';

const ANSWERS = [['returned', '已經歸還'], ['using', '還在使用'], ['other', '其他情況']];
const LABEL = Object.fromEntries(ANSWERS);
const post = body => fetch('/api/loans/review', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: window.location.hash.slice(1), ...body }),
}).then(async res => ({ ok: res.ok, data: await res.json().catch(() => ({})) }), () => ({ ok: false, data: { error: '連線失敗，請檢查網路後再試一次' } }));

function Card({ loan }) {
  const [replied, setReplied] = useState(loan.replied);
  const [f, setF] = useState({ answer: '', dueDate: '', email: '', note: '', consent: false });
  const [open, setOpen] = useState(!loan.replied);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = k => e => { const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; setF(x => ({ ...x, [k]: v })); };
  const id = k => `rv-${loan.id}-${k}`;
  const today = taipeiDate();

  const submit = async e => {
    e.preventDefault();
    setBusy(true); setError('');
    const { ok, data } = await post({ action: 'reply', id: loan.id, ...f });
    setBusy(false);
    if (ok) { setReplied(f.answer); setOpen(false); } else setError(data.error || '連線有問題，請稍後再試');
  };

  return (
    <li className="pg-card">
      <p><b>{loan.name || '沒有登記姓名'}</b>　<span className="ln-note">{loan.borrowedOn ? `${showDate(loan.borrowedOn)} 借出` : '借出日期不明'}</span></p>
      <ul className="pg-list">{loan.items.map((i, n) => <li key={n}>{i}</li>)}</ul>
      {loan.question && <p className="ln-warn">想請你確認：{loan.question}</p>}
      {!open ? (
        <div className="ln-row" role="status" style={{ marginTop: '.8rem' }}>
          <b style={{ color: '#065f46' }}>✓ 已回覆：{LABEL[replied]}，謝謝</b>
          <button type="button" className="ln-btn" onClick={() => setOpen(true)}>重新回覆</button>
        </div>
      ) : (
        <form className="pg-form" onSubmit={submit} style={{ marginTop: '.8rem' }}>
          <div className="ln-row wide" role="group" aria-label="實際情況">
            {ANSWERS.map(([k, label]) => (
              <button key={k} type="button" className="ln-btn" aria-pressed={f.answer === k} onClick={() => { setF(x => ({ ...x, answer: k })); setError(''); }}
                style={f.answer === k ? { background: 'var(--theme-color)', borderColor: '#1a1a2e' } : undefined}>{label}</button>
            ))}
          </div>
          {f.answer === 'using' && (
            <>
              <div>
                <label className="f" htmlFor={id('due')}>預計歸還日期</label>
                <input id={id('due')} type="date" required min={addDays(today, 1)} max={addDays(today, MAX_DAYS)} value={f.dueDate} onChange={set('dueDate')} />
              </div>
              <div>
                <label className="f" htmlFor={id('email')}>你的 Email</label>
                <input id={id('email')} type="email" required maxLength={120} autoComplete="email" value={f.email} onChange={set('email')} />
              </div>
              <label className="pg-check wide">
                <input type="checkbox" required checked={f.consent} onChange={set('consent')} />
                <span>我同意中心用這個 Email 寄借用確認信和歸還提醒，不作其他用途。Email 只有中心看得到。</span>
              </label>
            </>
          )}
          {f.answer && (
            <>
              <div className="wide">
                <label className="f" htmlFor={id('note')}>{f.answer === 'other' ? '請說明' : '補充說明（可不填）'}</label>
                <input id={id('note')} type="text" required={f.answer === 'other'} maxLength={200} value={f.note} onChange={set('note')}
                  placeholder={f.answer === 'returned' ? '例如：去年 6 月已還' : f.answer === 'using' ? '例如：其中 2 組已還' : '例如：這不是我借的、只還了一部分'} />
              </div>
              {error && <div className="pg-err wide" role="alert">{error}</div>}
              <button className="btn-primary wide" type="submit" disabled={busy}>{busy ? '送出中…' : '送出回覆'}</button>
            </>
          )}
        </form>
      )}
    </li>
  );
}

/** 代碼在網址 # 後面，用 POST 送出，所以不會留在伺服器記錄。 */
export default function ReviewLoans() {
  const [loans, setLoans] = useState(null);
  const [error, setError] = useState('');
  const [school, setSchool] = useState('');
  useEffect(() => {
    const load = async () => {
      setError('');
      const { ok, data } = await post({ action: 'view' });
      if (ok) setLoans(data.loans); else setError(data.error || '連線有問題，請稍後再試');
    };
    load();
    window.addEventListener('hashchange', load);
    return () => window.removeEventListener('hashchange', load);
  }, []);

  if (error) return <section><div className="pg-err" role="alert">{error}</div></section>;
  if (!loans) return <section><p>載入中…</p></section>;
  if (!loans.length) return <section><div className="pg-card pg-ok"><h2>都核對完了，謝謝各位老師</h2></div></section>;
  const schools = [...new Set(loans.map(l => l.school))];
  return (
    <>
      <section className="pg-form" style={{ display: 'block' }}>
        <label className="f" htmlFor="rv-school">你的學校</label>
        <select id="rv-school" className="ln-select" value={school} onChange={e => setSchool(e.target.value)}>
          <option value="">全部學校（{loans.length} 筆）</option>
          {schools.map(s => <option key={s} value={s}>{s}（{loans.filter(l => l.school === s).length} 筆）</option>)}
        </select>
        <p className="ln-note" style={{ marginTop: '.8rem' }}>編號對照：1205 是智高邏輯程式教育機器人，1206 是 AI 人工智慧積木組，1261 是科學探索組。</p>
      </section>
      {schools.filter(s => !school || s === school).map(s => (
        <section key={s}>
          <h2>{s}</h2>
          <ul className="ln-mine">{loans.filter(l => l.school === s).map(l => <Card key={l.id} loan={l} />)}</ul>
        </section>
      ))}
      <p className="ln-note" style={{ marginTop: '1.5rem' }}>回覆會由中心確認後才更新紀錄。姓名只顯示一部分。請不要把這個連結貼到公開的地方。</p>
    </>
  );
}
