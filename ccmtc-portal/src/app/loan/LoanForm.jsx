'use client';
import { useEffect, useRef, useState } from 'react';
import { MAX_CONTENTS, MAX_ITEMS, MAX_NAME, MAX_PHOTOS, showDate, validateLoan, taipeiDate } from '@/lib/loan.mjs';

const EMPTY = { school: '', name: '', email: '', dueDate: '', consent: false };
const NOTE = {
  busy: '辨識中，約需幾秒…',
  ok: '已自動填入，請對照標籤檢查，有錯請直接修改。',
  none: '看不出教具或標籤，請自行填寫，或重拍一張清楚一點的。',
  fail: '這張沒有辨識成功，請自行填寫。',
};

/** 縮到長邊 1800px 的 JPEG：上傳較快，也會去掉照片裡的拍攝地點。 */
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.82));
  if (!blob) throw new Error('轉檔失敗');
  return blob;
}

const errorOf = async res => (await res.json().catch(() => ({}))).error || '連線有問題，請稍後再試';

export default function LoanForm({ minDate, maxDate }) {
  const [form, setForm] = useState(EMPTY);
  const [shots, setShots] = useState([]); // [{ id, blob, url, state, noTag, items: [{ id, name, assetNo }] }]；noTag 時只有一項，由老師輸入內容物
  const [step, setStep] = useState('edit'); // edit → review → done
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const nextId = useRef(1);
  const topRef = useRef(null);
  const opened = useRef(false);
  useEffect(() => { // 換步驟時才移動焦點，剛打開頁面時不動
    if (opened.current) topRef.current?.focus();
    opened.current = true;
  }, [step]);

  const newItem = (i = {}) => ({ id: nextId.current++, name: '', assetNo: '', ...i });
  const patch = (id, fn) => setShots(list => list.map(s => (s.id === id ? { ...s, ...fn(s) } : s)));
  const set = key => e => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(f => ({ ...f, [key]: value }));
  };

  const recognize = async shot => {
    const body = new FormData();
    body.append('photo', shot.blob, 'photo.jpg');
    try {
      const res = await fetch('/api/loans/recognize', { method: 'POST', body });
      if (!res.ok) { const note = await errorOf(res); patch(shot.id, s => (s.noTag ? {} : { state: 'fail', note })); return; }
      const { items } = await res.json();
      // 辨識期間老師已經自己填了，就不要蓋掉
      patch(shot.id, s => (s.noTag || s.items.some(i => i.name || i.assetNo) ? { state: '' }
        : { state: items.length ? 'ok' : 'none', items: items.length ? items.map(newItem) : s.items }));
    } catch { patch(shot.id, s => (s.noTag ? {} : { state: 'fail' })); }
  };

  // 改成沒有標籤：已填的名稱留下來當內容物，不再等辨識
  const markNoTag = shot => patch(shot.id, s => ({
    noTag: true, state: '', note: '', items: [newItem({ name: s.items.map(i => i.name).filter(Boolean).join('、') })],
  }));
  const markTagged = shot => {
    patch(shot.id, () => ({ noTag: false, state: 'busy', note: '', items: [newItem()] }));
    recognize(shot);
  };

  const addPhotos = noTag => async e => {
    const files = [...e.target.files];
    e.target.value = '';
    setError('');
    const room = MAX_PHOTOS - shots.length;
    if (files.length > room) setError(`一次最多 ${MAX_PHOTOS} 張照片，超過的沒有加入`);
    for (const file of files.slice(0, room)) {
      try {
        const blob = await shrink(file);
        const shot = { id: nextId.current++, blob, url: URL.createObjectURL(blob), state: noTag ? '' : 'busy', noTag, items: [newItem()] };
        setShots(list => [...list, shot]);
        if (!noTag) recognize(shot);
      } catch { setError(`「${file.name}」無法讀取，請改用相機直接拍攝`); }
    }
  };
  const removeShot = shot => { URL.revokeObjectURL(shot.url); setShots(list => list.filter(s => s.id !== shot.id)); };

  const payload = () => ({
    ...form,
    items: shots.flatMap((s, photo) => s.items.map(i => ({ name: s.noTag ? i.name.trim().replace(/\s*\n\s*/g, '、') : i.name, assetNo: i.assetNo, noTag: s.noTag, photo }))),
  });

  const review = e => {
    e.preventDefault();
    if (shots.some(s => s.state === 'busy')) { setError('照片還在辨識，請稍等一下'); return; }
    const { error: bad } = validateLoan(payload(), shots.length, taipeiDate());
    setError(bad || '');
    if (!bad) setStep('review');
  };

  const submit = async () => {
    if (busy) return;
    setBusy(true); setError('');
    const body = new FormData();
    body.append('data', JSON.stringify(payload()));
    shots.forEach(s => body.append('photo', s.blob, 'photo.jpg'));
    try {
      const res = await fetch('/api/loans', { method: 'POST', body });
      if (res.ok) { setResult(await res.json()); setStep('done'); } else setError(await errorOf(res));
    } catch { setError('連線失敗，請檢查網路後再送一次'); }
    setBusy(false);
  };

  const alert = error && <div className="pg-err wide" role="alert">{error}</div>;

  if (step === 'done') {
    return (
      <section>
        <div className="pg-card pg-ok" ref={topRef} tabIndex={-1} role="status">
          <h2>借用登記完成</h2>
          <p>請在 <b>{showDate(result.dueDate)}</b> 前歸還。</p>
          {result.mailed
            ? <p>確認信已寄到 {result.email}。沒看到的話，請找一下垃圾郵件。</p>
            : <p>確認信暫時寄不出去，系統會自動再寄。登記已經完成，不用重填。</p>}
          <p>要延長借用，請用信裡的連結。</p>
        </div>
      </section>
    );
  }

  if (step === 'review') {
    return (
      <section>
        <div className="pg-card">
          <h2 ref={topRef} tabIndex={-1}>請確認借用內容</h2>
          <table className="ln-sum">
            <tbody>
              <tr><th>借用項目</th><td><ul>{payload().items.map((i, n) => (
                <li key={n}><b>{i.name}</b><br />{i.noTag ? '無財產標籤' : i.assetNo ? `財產編號 ${i.assetNo}` : <span className="ln-warn">沒有填財產編號</span>}</li>
              ))}</ul></td></tr>
              <tr><th>學校</th><td>{form.school}</td></tr>
              <tr><th>教師姓名</th><td>{form.name}</td></tr>
              <tr><th>Email</th><td>{form.email}</td></tr>
              <tr><th>歸還日期</th><td><b>{showDate(form.dueDate)}</b></td></tr>
            </tbody>
          </table>
          <p className="ln-note" style={{ marginTop: '1rem' }}>送出後會寄確認信到上面的 Email，請再看一次有沒有打錯。</p>
          {alert}
          <div className="ln-row" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn-primary" disabled={busy} onClick={submit}>{busy ? '送出中…' : '確認送出'}</button>
            <button type="button" className="ln-btn" disabled={busy} onClick={() => { setError(''); setStep('edit'); }}>回去修改</button>
          </div>
        </div>
      </section>
    );
  }

  const total = shots.reduce((n, s) => n + s.items.length, 0);
  return (
    <form onSubmit={review}>
      <section>
        <h2 ref={topRef} tabIndex={-1}><span className="ln-n">1</span>拍教具</h2>
        <p className="pg-lead">有財產標籤的，每件拍一張，<b>標籤的字要看得清楚</b>，系統會自動填入。工具這類沒有標籤的，拍照後自己輸入內容物。</p>
        <div className="ln-shots">
          {shots.map((s, n) => (
            <div className="ln-shot" key={s.id}>
              <img src={s.url} alt={`第 ${n + 1} 張教具照片`} />
              <div>
                <p className={`ln-note${s.state === 'none' || s.state === 'fail' ? ' ln-warn' : ''}`} role="status">{s.note || NOTE[s.state]}</p>
                {s.noTag ? (
                  <label className="ln-contents">內容物（請寫名稱和數量）
                    <textarea required rows={3} maxLength={MAX_CONTENTS} value={s.items[0].name} placeholder="例如：十字起子 5 支、電鑽 1 台"
                      onChange={e => patch(s.id, x => ({ items: [{ ...x.items[0], name: e.target.value }] }))} />
                  </label>
                ) : s.items.map(i => {
                  const edit = key => e => patch(s.id, x => ({ items: x.items.map(y => (y.id === i.id ? { ...y, [key]: e.target.value } : y)) }));
                  return (
                    <div className="ln-item" key={i.id}>
                      <label>教具名稱<input type="text" required maxLength={MAX_NAME} value={i.name} onChange={edit('name')} /></label>
                      <label>財產編號<input type="text" maxLength={60} value={i.assetNo} onChange={edit('assetNo')} placeholder="看不清楚可留空" /></label>
                      {s.items.length > 1 && <button type="button" className="ln-btn" aria-label={`移除 ${i.name || '這一項'}`} onClick={() => patch(s.id, x => ({ items: x.items.filter(y => y.id !== i.id) }))}>移除</button>}
                    </div>
                  );
                })}
                <div className="ln-row">
                  {!s.noTag && total < MAX_ITEMS && <button type="button" className="ln-btn" onClick={() => patch(s.id, x => ({ items: [...x.items, newItem()] }))}>這張還有別的教具</button>}
                  {s.noTag
                    ? <button type="button" className="ln-btn" onClick={() => markTagged(s)}>這張有標籤，改用自動辨識</button>
                    : <button type="button" className="ln-btn" onClick={() => markNoTag(s)}>這張沒有標籤</button>}
                  <button type="button" className="ln-btn" onClick={() => removeShot(s)}>刪除照片</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {shots.length < MAX_PHOTOS && (
          <div className="ln-adds">
            <label className="ln-add">
              📷 有財產標籤<small>拍照後自動填入</small>
              <input type="file" accept="image/*" multiple onChange={addPhotos(false)} />
            </label>
            <label className="ln-add">
              🧰 沒有財產標籤<small>拍照後自己輸入內容物</small>
              <input type="file" accept="image/*" multiple onChange={addPhotos(true)} />
            </label>
          </div>
        )}
      </section>

      <section>
        <h2><span className="ln-n">2</span>填寫資料</h2>
        <div className="pg-card pg-form">
          <div>
            <label className="f" htmlFor="ln-school">學校</label>
            <input id="ln-school" type="text" required maxLength={40} autoComplete="organization" value={form.school} onChange={set('school')} />
          </div>
          <div>
            <label className="f" htmlFor="ln-name">教師姓名</label>
            <input id="ln-name" type="text" required maxLength={40} autoComplete="name" value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label className="f" htmlFor="ln-email">Email</label>
            <input id="ln-email" type="email" required maxLength={120} autoComplete="email" value={form.email} onChange={set('email')} />
            <small>確認信和歸還提醒都會寄到這裡。</small>
          </div>
          <div>
            <label className="f" htmlFor="ln-due">預計歸還日期</label>
            <input id="ln-due" type="date" required min={minDate} max={maxDate} value={form.dueDate} onChange={set('dueDate')} />
            <small>到期前可以從信裡的連結延長。</small>
          </div>
          <div className="pg-privacy wide">
            <b>個人資料使用說明</b>
            <ul className="pg-list">
              <li>蒐集單位：車城自造教育及科技中心。</li>
              <li>用途：登記借用、寄送確認與提醒信、聯絡歸還事宜，不作其他用途。</li>
              <li>資料：學校、姓名、Email 和教具照片。只有中心管理者看得到，不會公開。</li>
              <li>教具照片會傳到 Google 的 Gemini AI 服務（伺服器可能在國外）辨識名稱和編號，不會附上你的姓名和 Email。請不要拍到人。</li>
              <li>你可以隨時向中心要求查詢、更正或刪除。不提供這些資料，就無法借用。</li>
            </ul>
          </div>
          <label className="pg-check wide">
            <input type="checkbox" required checked={form.consent} onChange={set('consent')} />
            <span>我已閱讀並同意以上個人資料使用說明</span>
          </label>
          {alert}
          <button className="btn-primary wide" type="submit">下一步：確認內容</button>
        </div>
      </section>
    </form>
  );
}
