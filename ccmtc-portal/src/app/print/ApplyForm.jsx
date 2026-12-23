'use client';
import { useState, useRef, useEffect } from 'react';

const EMPTY = { school: '', name: '', email: '', wantsAi: false, consent: false, website: '' };

/** 開通申請表。送出後只顯示「已收到」，不顯示是否重複申請。 */
export default function ApplyForm() {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const doneRef = useRef(null);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);

  const set = key => e => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(f => ({ ...f, [key]: value }));
  };

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/print-applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      });
      if (res.ok) { setForm(EMPTY); setDone(true); }
      else setError((await res.json().catch(() => ({}))).error || '送出失敗，請稍後再試');
    } catch {
      setError('連線失敗，請檢查網路後再送一次');
    }
    setBusy(false);
  };

  if (done) {
    return (
      <div className="pg-card pg-ok" ref={doneRef} tabIndex={-1} role="status">
        <h3>已收到你的申請</h3>
        <p>通過後，中心會通知你。在那之前登入會被擋下，這是正常的。</p>
      </div>
    );
  }

  return (
    <form className="pg-card pg-form" onSubmit={submit}>
      <div>
        <label className="f" htmlFor="ap-school">學校或單位</label>
        <input id="ap-school" type="text" required maxLength={40} autoComplete="organization" value={form.school} onChange={set('school')} />
      </div>
      <div>
        <label className="f" htmlFor="ap-name">姓名（全名）</label>
        <input id="ap-name" type="text" required maxLength={40} autoComplete="name" value={form.name} onChange={set('name')} />
      </div>
      <div className="wide">
        <label className="f" htmlFor="ap-email">Email</label>
        <input id="ap-email" type="email" required maxLength={120} autoComplete="email" inputMode="email"
          aria-describedby="ap-email-hint" value={form.email} onChange={set('email')} />
        <small id="ap-email-hint">請填<b>之後登入要用的 Email</b>，每次登入的驗證碼都會寄到這裡。請確認你平常收得到信。</small>
      </div>
      <label className="pg-check wide">
        <input type="checkbox" checked={form.wantsAi} onChange={set('wantsAi')} />
        <span>我想在自己的電腦安裝 PrintLab，讓 AI 直接投件（選填，不確定就先不用勾）</span>
      </label>
      <div className="pg-privacy wide">
        <b>個人資料使用說明</b>
        <ul className="pg-list">
          <li>蒐集單位：車城自造教育及科技中心。</li>
          <li>用途：審核申請、開通 3D 列印系統帳號，以及通知審核結果和列印相關事項，不作其他用途。</li>
          <li>資料：學校或單位、姓名、Email。只有中心管理者看得到，不會公開。</li>
          <li>通過後，Email 會加入登入驗證服務（Cloudflare，伺服器可能在國外）與中心的列印系統。</li>
          <li>保存到你停用帳號或要求刪除為止。你可以隨時向中心要求查詢、更正、停止使用或刪除。</li>
          <li>不提供這些資料，就無法開通帳號。</li>
        </ul>
      </div>
      <label className="pg-check wide">
        <input type="checkbox" required checked={form.consent} onChange={set('consent')} />
        <span>我已閱讀並同意以上個人資料使用說明</span>
      </label>
      <div className="pg-hp" aria-hidden="true">
        <label>請留空<input type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label>
      </div>
      {error && <div className="pg-err wide" role="alert">{error}</div>}
      <button className="btn-primary wide" type="submit" disabled={busy}>{busy ? '送出中…' : '送出申請'}</button>
    </form>
  );
}
