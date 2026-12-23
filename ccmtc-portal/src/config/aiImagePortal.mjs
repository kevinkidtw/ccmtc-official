/**
 * 首頁「AI 生圖小幫手」學員入口。
 *
 * 生圖服務獨立部署在 GitHub Pages（repo：kevinkidtw/ai-image-portal），官網只放學生端連結，
 * 不放後台網址。卡片標示跟著老師後台的開關自動更新，讀取方式見 src/lib/aiImageStatus.mjs。
 */
export const AI_IMAGE_PORTAL = {
  icon: '🎨',
  title: 'AI 生圖小幫手',
  desc: '用文字說出你的想像，讓 AI 幫你畫成圖。課堂活動專用，上課時由老師開放使用。',
  href: 'https://kevinkidtw.github.io/ai-image-portal/',
};

/** 各狀態的卡片文字。unknown（還沒讀到或讀取失敗）用中性文字，不猜開或關。 */
const LABELS = {
  open: { status: '開放中', linkLabel: '開始畫圖' },
  closed: { status: '目前尚未開放', linkLabel: '先看看入口' },
  unknown: { status: '上課時開放', linkLabel: '前往入口' },
};

export function aiImageLabels(state) {
  return Object.hasOwn(LABELS, state) ? LABELS[state] : LABELS.unknown;
}
