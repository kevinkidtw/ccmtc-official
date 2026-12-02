// 五大課程類別：首頁「五大課程類別」與 /resources「課程與資源」共用。
// 2026-12-02 課程服務與課程資源合併：CourseResource.category 存這裡的 key。

export const COURSE_CATEGORIES = [
  {
    key: 'craft',
    icon: '🪵',
    name: '傳統工藝',
    desc: '在地文化工藝技術傳承，結合素材認識與手作體驗，讓學生在創作中認識故鄉。',
  },
  {
    key: 'maker',
    icon: '🖨️',
    name: '數位自造',
    desc: '3D 列印、雷射切割與 CNC 加工，從設計到實作的完整製造流程體驗。',
  },
  {
    key: 'circuit',
    icon: '⚡',
    name: '電子電路',
    desc: '基礎電路原理、Arduino 開發板與各式感測器，動手完成電子互動專題。',
  },
  {
    key: 'tech',
    icon: '🤖',
    name: '新興科技',
    desc: '人工智慧、物聯網與無人機操控，引導學生接軌全球科技發展最新趨勢。',
  },
  {
    key: 'code',
    icon: '💻',
    name: '程式設計',
    desc: '從 Scratch 視覺化積木到 Python 文字程式，系統化的階梯式學習路徑。',
  },
];

// 沒填類別（或類別已不存在）的資源歸到這裡，避免前台漏列。
export const OTHER_CATEGORY = { key: 'other', icon: '📁', name: '其他', desc: '' };

export function isCourseCategory(key) {
  return COURSE_CATEGORIES.some(c => c.key === key);
}

export function courseCategory(key) {
  return COURSE_CATEGORIES.find(c => c.key === key) || OTHER_CATEGORY;
}

// 後台送來的類別：空值存 null，其餘必須是五大類別之一。
export function normalizeCategory(value) {
  if (value === undefined || value === null || value === '') return { ok: true, value: null };
  return isCourseCategory(value) ? { ok: true, value } : { ok: false };
}

// 各類別資源數：{ craft: 0, ..., other: n }
export function countByCategory(resources) {
  const counts = Object.fromEntries([...COURSE_CATEGORIES, OTHER_CATEGORY].map(c => [c.key, 0]));
  for (const r of resources) counts[isCourseCategory(r.category) ? r.category : 'other'] += 1;
  return counts;
}

// 依「類別 → 課程」分組，維持輸入順序；只回傳有資源的類別，「其他」排最後。
// only 給類別 key 時只回傳該類。
export function groupResources(resources, only = null) {
  const cats = [...COURSE_CATEGORIES, OTHER_CATEGORY];
  const out = [];
  for (const cat of cats) {
    if (only && only !== cat.key) continue;
    const items = resources.filter(r => (isCourseCategory(r.category) ? r.category : 'other') === cat.key);
    if (items.length === 0) continue;
    const courses = new Map();
    for (const r of items) {
      if (!courses.has(r.courseName)) courses.set(r.courseName, []);
      courses.get(r.courseName).push(r);
    }
    out.push({ category: cat, courses: [...courses.entries()] });
  }
  return out;
}
