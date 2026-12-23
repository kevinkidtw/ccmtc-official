'use client';
import { useEffect, useState } from 'react';
import AccessCard from './AccessCard';
import { AI_IMAGE_PORTAL, aiImageLabels } from '@/config/aiImagePortal.mjs';

const POLL_MS = 60_000;

/** AI 生圖入口卡片：先顯示中性文字，再依老師後台的開關更新；頁面開著時每分鐘重查。 */
export default function AiImageCard() {
  const [state, setState] = useState('unknown');

  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (document.hidden) return;
      let next = 'unknown';
      try {
        const res = await fetch('/api/ai-image-status', { cache: 'no-store' });
        if (res.ok) next = (await res.json()).state;
      } catch { /* 讀不到就維持中性文字 */ }
      if (alive) setState(next);
    };
    check();
    const timer = setInterval(check, POLL_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  return <AccessCard card={{ ...AI_IMAGE_PORTAL, ...aiImageLabels(state), statusTone: state }} />;
}
