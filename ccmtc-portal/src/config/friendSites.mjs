// 首頁「好站分享」清單。新增網站只要在 FRIEND_SITES 加一筆，分類須是 FRIEND_CATEGORIES 之一。
// 2026-12-02 建立；簡介依各站首頁內容撰寫。同分類放一起，老師推薦的站在前、領域常用站在後。

export const FRIEND_CATEGORIES = [
  { key: 'code', label: '程式設計', icon: '💻' },
  { key: 'maker', label: '數位自造', icon: '🛠️' },
  { key: 'tech', label: '新興科技', icon: '🚁' },
  { key: 'teach', label: '教學資源', icon: '📖' },
];

export const FRIEND_SITES = [
  {
    name: '今晚誰來Code',
    by: 'Scratch 3.0 教學平台',
    icon: '🐱',
    category: 'code',
    desc: '依初級、入門、進階分級的 Scratch 3.0 課程，每課附應用技巧、原始碼與教學影片，備課、自學都好用。',
    tags: ['Scratch', '教學影片'],
    url: 'https://sites.google.com/view/tonight-code/scratch3',
  },
  {
    name: 'Scratch',
    by: 'MIT 媒體實驗室',
    icon: '🧩',
    category: 'code',
    desc: '積木式程式創作平台，有中文介面，做動畫、遊戲與互動故事，還能分享作品、改編別人的專案。',
    tags: ['Scratch', '積木程式'],
    url: 'https://scratch.mit.edu/',
  },
  {
    name: '均一｜AI＆電腦科學',
    by: '均一教育平台',
    icon: '🎓',
    category: 'code',
    desc: '免費中文影片課程，從 Scratch 程式設計到 AI 入門，教師可派課、追蹤學生進度。',
    tags: ['影片課程', 'AI 入門'],
    url: 'https://www.junyiacademy.org/topics/computing',
  },
  {
    name: 'Code.org',
    by: 'Hour of Code／Hour of AI',
    icon: '🧑‍💻',
    category: 'code',
    desc: '全球推廣的免費程式課程，闖關式活動與完整課程架構，有中文介面，國小到高中都適用。',
    tags: ['闖關課程', 'Hour of Code'],
    url: 'https://code.org/',
  },
  {
    name: 'Blockly Games',
    by: 'Google Blockly',
    icon: '🎮',
    category: 'code',
    desc: '繁中積木程式小遊戲，從迷宮、鳥、烏龜繪圖一路練到 JavaScript，適合程式入門。',
    tags: ['積木遊戲', '入門'],
    url: 'https://blockly.games/?lang=zh-hant',
  },
  {
    name: 'MakeCode for micro:bit',
    by: 'Microsoft',
    icon: '🔌',
    category: 'code',
    desc: 'micro:bit 官方編輯器，積木、JavaScript、Python 都能寫，網頁上就有模擬器可先測試。',
    tags: ['micro:bit', '模擬器'],
    url: 'https://makecode.microbit.org/',
  },
  {
    name: 'ZeroJudge',
    by: '高中生程式解題系統',
    icon: '🏆',
    category: 'code',
    desc: '國內最常用的程式解題題庫，線上提交、即時評分，練習競賽與 APCS 的好地方。',
    tags: ['程式解題', '競賽'],
    url: 'https://zerojudge.tw/',
  },
  {
    name: 'APCS 大學程式設計先修檢測',
    by: 'APCS 官方網站',
    icon: '📝',
    category: 'code',
    desc: 'APCS 檢測的官方網站，提供報名、檢測說明與試題範例，準備程式檢測必看。',
    tags: ['APCS', '檢測'],
    url: 'https://apcs.csie.ntnu.edu.tw/',
  },
  {
    name: 'Laserform 雷射切割盒子',
    by: '黃信惠的瘋狂教室',
    icon: '📦',
    category: 'maker',
    desc: '線上設計雷射切割盒子，可調尺寸、卡榫、板材厚度與切縫補償，一鍵匯出 SVG 刀路，直接送雷切機。',
    tags: ['雷射切割', 'SVG', '線上工具'],
    url: 'https://tool.davidhuanglab.com/laserform/',
  },
  {
    name: '鱷魚老師積木圖卡',
    by: '鱷魚老師',
    icon: '🐊',
    category: 'maker',
    desc: '免費下載 Gigo、LEGO、LaQ、KAPLA 等積木圖卡，A4 1:1 印出來就能照著拼，附幼教建構區指南。',
    tags: ['積木', '免費下載', '幼教'],
    url: 'https://crocoedu.com/',
  },
  {
    name: 'Tinkercad',
    by: 'Autodesk',
    icon: '🧊',
    category: 'maker',
    desc: '免費線上 3D 建模與電路模擬，積木堆疊就能設計 3D 列印作品，也能模擬 Arduino 電路。',
    tags: ['3D 建模', '電路模擬'],
    url: 'https://www.tinkercad.com/',
  },
  {
    name: 'Wokwi',
    by: '線上電子模擬器',
    icon: '📟',
    category: 'maker',
    desc: 'Arduino、ESP32、Raspberry Pi Pico 線上模擬，沒有硬體也能接線、寫程式、看結果。',
    tags: ['Arduino', 'ESP32', '模擬器'],
    url: 'https://wokwi.com/',
  },
  {
    name: '無人機足球模擬器',
    by: 'Sean Wei',
    icon: '⚽',
    category: 'tech',
    desc: '在瀏覽器就能練無人機足球，手機當遙控器、可多人連線；教師方案可建班、分房與查看學生紀錄。',
    tags: ['無人機足球', '模擬器', '多人連線'],
    url: 'https://drone.sean.cat/drone-soccer?utm_source=fb-edu',
  },
  {
    name: '東業創新 × 鴻兔科技',
    by: '教育機器人與創客器材',
    icon: '🤖',
    category: 'tech',
    desc: 'TU:bit 控制板與 MTC／OTC／DTC 機器人的教材導覽與入門課程，並提供 TU:bitBlock 積木編程與線上 Arduino IDE。',
    tags: ['TU:bit', '機器人', 'Arduino'],
    url: 'https://trgreat.com/',
  },
  {
    name: 'Teachable Machine',
    by: 'Google',
    icon: '🧠',
    category: 'tech',
    desc: '不用寫程式就能訓練圖像、聲音與姿勢辨識模型，幾分鐘讓學生體驗機器學習。',
    tags: ['AI', '機器學習'],
    url: 'https://teachablemachine.withgoogle.com/',
  },
  {
    name: 'Quick, Draw!',
    by: 'Google',
    icon: '✏️',
    category: 'tech',
    desc: '你畫圖、AI 來猜，20 秒一題，輕鬆認識神經網路如何辨識圖像，適合 AI 課暖身。',
    tags: ['AI', '互動體驗'],
    url: 'https://quickdraw.withgoogle.com/',
  },
  {
    name: '落山風的資訊網站',
    by: '車城國小',
    icon: '🌬️',
    category: 'teach',
    desc: '依三至六年級整理的資訊課程，涵蓋 Scratch、3D 列印、雷切、micro:bit、Canva 與 AI 專題，另有教師帳號與數位學習資源。',
    tags: ['國小資訊課', 'micro:bit', 'AI'],
    url: 'https://sites.google.com/cces.ptc.edu.tw/cces10801/%E9%A6%96%E9%A0%81',
  },
  {
    name: '阿玉教學網',
    by: '資訊科技教學資源',
    icon: '📘',
    category: 'teach',
    desc: '豐富的資訊科技教學資源：雷雕課程、Web:Bit、ESP32、樹莓派、Scratch 與 AI、數位教學工具及研習紀錄。',
    tags: ['ESP32', '樹莓派', '雷雕'],
    url: 'https://sites.google.com/site/wenyunotify/%E9%A6%96%E9%A0%81',
  },
  {
    name: '教育部因材網',
    by: '教育部',
    icon: '🌱',
    category: 'teach',
    desc: '適性化學習平台，含各科知識結構、診斷測驗與 AI 學伴，學生帳號全國通用。',
    tags: ['適性學習', '教育部'],
    url: 'https://adl.edu.tw/',
  },
  {
    name: '教育大市集',
    by: '教育部',
    icon: '🛍️',
    category: 'teach',
    desc: '教育部開放教育資源庫，彙整各單位的教學影片、教材與數位資源，可依領域搜尋。',
    tags: ['開放教材', '教育部'],
    url: 'https://market.cloud.edu.tw/',
  },
  {
    name: '中小學數位素養教育資源網',
    by: '教育部',
    icon: '🛡️',
    category: 'teach',
    desc: '教育部資訊素養與倫理教學資源，涵蓋網路安全、個資保護、著作權與 AI 素養。',
    tags: ['資訊素養', '資訊倫理'],
    url: 'https://eliteracy.edu.tw/',
  },
];

export function categoryOf(key) {
  return FRIEND_CATEGORIES.find(c => c.key === key);
}

// 「全部」檢視：各分類輪流取一站，收合時前幾張就涵蓋所有分類；分類內維持原順序。
export function interleaveByCategory(sites) {
  const queues = FRIEND_CATEGORIES.map(c => sites.filter(s => s.category === c.key));
  const out = [];
  for (let i = 0; out.length < sites.length; i++) {
    for (const q of queues) if (q[i]) out.push(q[i]);
  }
  return out;
}

export function hostOf(url) {
  return new URL(url).hostname.replace(/^www\./, '');
}
