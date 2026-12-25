'use client';
import { useState } from 'react';

/** 可複製的提示詞。瀏覽器不允許自動複製時，改請使用者自行選取。 */
export default function CopyPrompt({ text, label = '給 AI 的提示詞', button = '複製這段文字' }) {
  const [state, setState] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('ok'); }
    catch { setState('fail'); }
  };
  return (
    <>
      <pre className="pg-prompt" tabIndex={0} aria-label={label}>{text}</pre>
      <button type="button" className="btn-primary" onClick={copy}>{state === 'ok' ? '已複製' : button}</button>
      <span role="status">{state === 'fail' && '　無法自動複製，請直接選取上面的文字。'}</span>
    </>
  );
}
