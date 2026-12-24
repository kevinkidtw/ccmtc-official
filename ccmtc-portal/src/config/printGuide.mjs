/**
 * 「種子教師 3D 列印」（/print）的內容：機台資料、給 AI 的提示詞、狀況處理。
 * 公開頁：不要在這裡放教師姓名、Email、金鑰或帳號。
 *
 * 列印範圍取自官方 Bambu Studio 機型設定檔（0.4 mm 噴嘴的 printable_area／printable_height），
 * 與 PrintLab docs/MACHINE_SUPPORT.md 相同；換機型時請重新查證，不要憑印象改。
 */
export const PRINT_SITE = 'https://print.ccmtc.tw';

/** 國定假日是否除外、星期幾上班為推定，待 Chang 確認。 */
export const WORK_HOURS = '週一至週五 08:00–17:00，國定假日除外';

export const MACHINES = [
  { model: 'A2L', names: ['車中A2L_01', '車中A2L_02', '車中A2L_03'], size: [330, 320, 325] },
  { model: 'A1', names: ['車中A1_02'], size: [256, 256, 256] },
];

/** 每一台都放得下的範圍：每個方向取最小值。 */
export const COMMON_SIZE = [0, 1, 2].map(i => Math.min(...MACHINES.map(m => m.size[i])));

const mm = s => s.join(' × ');

export const AI_PROMPT = `請幫我設計一個可以 3D 列印的模型。

【我想做的東西】
用途：（例：掛在教室牆上的筆架）
大約尺寸：（例：寬 120、深 60、高 80 mm）
一定要準的尺寸：（例：要放進直徑 12 mm 的筆，沒有就寫「無」）
數量：

【印表機條件】
- 機型：Bambu Lab A2L 或 A1，噴嘴 0.4 mm，材料 PLA，單一顏色
- 單件最大範圍（長 × 寬 × 高）：${mm(COMMON_SIZE)} mm，請留一點邊，不要剛好做滿

【設計要求】
- 單位用 mm，底部要有平面，能平穩放在列印板上
- 壁厚至少 1.2 mm，盡量不需要支撐
- 要插入或組合的地方請留間隙，並告訴我留了多少
- 模型要封閉完整，沒有破面

【請這樣進行】
1. 有不清楚的地方先問我，不要自己猜尺寸
2. 先用文字或圖片說明設計和主要尺寸，等我說「可以」再產生檔案
3. 產生 STL 檔讓我下載，能的話也給 STEP 檔
4. 檔名用「學校_姓名_用途」，例如「範例國小_王小明_筆架.stl」
5. 最後列出長、寬、高，以及建議的擺放方向`;

/**
 * 操作截圖，放在 public/print-guide/。公開頁：圖上不能有教師姓名、Email、金鑰或其他人的檔名。
 * images: [{ src, alt, width, height }]；空陣列時頁面顯示「截圖待補」。
 */
export const SHOTS = {
  email: { caption: '在 Email 欄輸入，再按藍色按鈕', images: [{ src: '/print-guide/email.jpg', alt: '登入畫面，下方有 Email 欄位和藍色的 Send login code 按鈕', width: 460, height: 319 }] },
  home: { caption: '登入後的首頁', images: [{ src: '/print-guide/home.jpg', alt: '左邊選單有印表機、列印佇列和檔案管理器，右邊是車中A1_02 的機台卡', width: 640, height: 611 }] },
  add: { caption: '選好機台和料槽，何時列印選「佇列」，並勾選「要求手動開始」', images: [{ src: '/print-guide/add.jpg', alt: '列印設定視窗：已選車中A2L_02，耗材對應是 G2，何時列印選佇列，已勾選要求手動開始', width: 640, height: 730 }] },
  check: { caption: '上：機台、料槽與「已暫存」；下：綠色三角形是開始，鉛筆是編輯，紅色 X 是取消', images: [
    { src: '/print-guide/check-job.jpg', alt: '佇列中的工作，機台是車中A2L_02，料槽是 G2 的 PLA，標示已暫存', width: 406, height: 72 },
    { src: '/print-guide/check-buttons.jpg', alt: '工作右側的等待中標籤，以及開始、編輯和取消按鈕', width: 156, height: 48 },
  ] },
  plate: { caption: '上班時間的畫面：第一張是空板，可以標記已清理；第二張還有成品，不可以標記。板子上印的白線是正常的', pair: true, images: [
    { src: '/print-guide/plate-empty.jpg', alt: '攝影機畫面：列印板是空的，只有板子本身的白線', width: 690, height: 357 },
    { src: '/print-guide/plate-full.jpg', alt: '攝影機畫面：列印板中央還有一個黑色方塊', width: 690, height: 357 },
  ] },
};

export const TROUBLES = [
  {
    key: 'occupied', icon: '📦', title: '板子上還有別人的成品',
    steps: ['不要按「將列印板標記為已清理」，也不要按「開始列印」。', '檔案留在佇列裡等，或改投另一台可以開始的機台。中心人員會在上班時間取下成品，之後再重新確認一次板子。'],
  },
  {
    key: 'blurry', icon: '🌫️', title: '攝影機看不清楚',
    steps: ['先確認機台已經停下；列印中板子會前後移動，畫面本來就看不清楚。', '下班後畫面太暗是正常的，請改看機台狀態：顯示「列印板已清理」才可以開始，顯示「列印板未清理」就留在佇列等上班。', '上班時間看了還是不確定，就先不要印，在種子教師 LINE 群組請中心確認，不要用猜的。薄的成品，或顏色和板子接近的成品，很容易漏看。'],
  },
  {
    key: 'feed', icon: '🧵', title: '進料失敗、機台暫停',
    steps: ['通常是線材打結或卡住，遠端沒辦法排除。', '不要一直按「繼續」。機台會停著等，在種子教師 LINE 群組說一聲就好。中心人員會在上班時間處理：能排除就繼續印完，不能排除會在群組告訴你。'],
  },
  {
    key: 'first-layer', icon: '🥞', title: '第一層沒黏好、翹起或變成一團線',
    steps: ['立刻按「停止列印」，不要等它自己好。', '在種子教師 LINE 群組說一聲，不要在同一台重新開始。機台會變成「列印板未清理」，中心人員會在上班時間清理，之後再重新投件。'],
  },
  {
    key: 'offline', icon: '🔌', title: '機台顯示離線',
    steps: ['換一台閒置的機台，或晚一點再試。一直離線就在種子教師 LINE 群組回報。', '不要重複送出同一個檔案，避免恢復連線後連印好幾次。'],
  },
];
