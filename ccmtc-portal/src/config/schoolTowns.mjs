// 屏南六鄉鎮與學校對照（2026-12-02 服務範圍與教學成果合併）。
// ⚠️ 本檔有兩份：ccmtc-portal/src/config/ 與 ccmtc-results/src/config/，內容必須一模一樣
//    （兩個容器各自建置、無法互相 import）。改一份就複製到另一份，portal 的單元測試會檢查。
//
// 學校清單只列已確認歸屬的；清單外的學校由 townOf() 依「分校前的本校名」或「校名含鄉鎮名」判斷。
// 南灣分校屬恆春、龍泉分校屬水泉國小（恆春鎮），由中心確認。

export const TOWNS = [
  {
    name: '車城鄉', short: '車城', note: '中心所在地・恆春半島北大門', isCenter: true,
    schools: ['車城國中', '車城國小', '車城國小溫泉分校'],
  },
  {
    name: '恆春鎮', short: '恆春', note: '半島核心・觀光文化重鎮',
    schools: ['恆春國中', '恆春國小', '墾丁國小', '墾丁國小鵝鑾分校', '水泉國小', '龍泉分校', '南灣分校'],
  },
  {
    name: '枋山鄉', short: '枋山', note: '屏南門戶・海岸自然生態',
    schools: ['加祿國小', '加祿國小枋山分校', '楓港國小'],
  },
  {
    name: '滿州鄉', short: '滿州', note: '東海岸・牧野風情',
    schools: ['滿州國中', '滿州國小'],
  },
  {
    name: '獅子鄉', short: '獅子', note: '山地原鄉・排灣族文化',
    schools: ['丹路國小', '楓林國小'],
  },
  {
    name: '牡丹鄉', short: '牡丹', note: '排灣族聚落・牡丹水庫',
    schools: ['牡丹國中', '牡丹國小'],
  },
];

export const TOWN_NAMES = TOWNS.map(t => t.name);

// 學校 → 鄉鎮名稱；判斷不出來回傳 null。
// 1. 清單內完全相符　2. 以清單內某校開頭（如「水泉國小龍泉分校」）　3. 校名含鄉鎮名（如「牡丹國小石門分校」）
export function townOf(school) {
  const name = String(school || '').trim();
  if (!name) return null;
  for (const t of TOWNS) if (t.schools.includes(name)) return t.name;
  let best = null;
  for (const t of TOWNS) {
    for (const s of t.schools) {
      if (name.startsWith(s) && (!best || s.length > best.len)) best = { town: t.name, len: s.length };
    }
  }
  if (best) return best.town;
  for (const t of TOWNS) if (name.includes(t.short)) return t.name;
  return null;
}

// 依鄉鎮彙整成果：[{ ...town, schools: [已到校學校], posts, photos }]，順序同 TOWNS。
// posts 每筆需有 school，photoCount 可省略。
export function summarizeByTown(posts) {
  const map = new Map(TOWNS.map(t => [t.name, { visited: new Set(), posts: 0, photos: 0 }]));
  let unmapped = 0;
  for (const p of posts) {
    const town = townOf(p.school);
    if (!town) { unmapped += 1; continue; }
    const m = map.get(town);
    m.visited.add(String(p.school).trim());
    m.posts += 1;
    m.photos += p.photoCount || 0;
  }
  return {
    towns: TOWNS.map(t => {
      const m = map.get(t.name);
      return { ...t, visitedSchools: [...m.visited], posts: m.posts, photos: m.photos };
    }),
    unmapped,
  };
}
