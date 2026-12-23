/**
 * 首頁「AI 生圖小幫手」學員入口。
 *
 * 生圖服務獨立部署在 GitHub Pages（repo：kevinkidtw/ai-image-portal），官網只放學生端連結，
 * 不放後台網址。服務本身的開關在該專案的後台，這裡的 OPEN 只控制卡片上的標示文字：
 * 服務正式開放後改成 true 並重新部署，「目前尚未開放」標籤就會消失。
 */
const OPEN = false;

export function buildAiImagePortal(open) {
  return {
    icon: '🎨',
    title: 'AI 生圖小幫手',
    desc: '用文字說出你的想像，讓 AI 幫你畫成圖。課堂活動專用，上課時由老師開放使用。',
    linkLabel: open ? '開始畫圖' : '先看看入口',
    href: 'https://kevinkidtw.github.io/ai-image-portal/',
    status: open ? null : '目前尚未開放',
  };
}

export const AI_IMAGE_PORTAL = buildAiImagePortal(OPEN);
