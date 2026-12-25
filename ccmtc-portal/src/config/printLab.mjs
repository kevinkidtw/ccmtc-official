/**
 * PrintLab 老師版的一鍵安裝與代號。公開頁也會用到：不要放投件碼、金鑰、姓名或內部位址。
 */

/** 安裝檔的公開網址。要和老師版打包時填的一樣，結尾不加斜線。 */
export const INSTALL_BASE = 'https://ccmtc.tw/print-lab';

/**
 * 可以下載的檔案與 SHA-256。/print-lab 只提供這裡列出、而且內容相符的檔案；檔案放在 print-lab-files/。
 * 要有 setup.ps1、setup.sh 和一個 PrintLab-Teacher-v數字.zip 才算備好。沒備好時，要用 AI 的老師的通知信只能預覽。
 */
export const INSTALL_FILES = {
  'setup.ps1': '36fb29451585a543b71a008f99d069ca67d9bb3320b890838ada3aa278a2840d',
  'setup.sh': '41e9e9148b2527172feda1d0a8dc992edd29653114c107276d12b48a1f0d5032',
  'PrintLab-Teacher-v8.zip': '8dc89fbd2734d7627995edb8f7b5a5e235d438f57a280505ef7aba8bba76774e',
};

/**
 * 教學頁是否公開安裝指令。首位測試期間維持 false：教學頁顯示「準備中」，只有「首位測試」的信會帶指令，
 * 其他老師的一般通知信還不能寄。測試通過後改成 true。
 */
export const INSTALL_PUBLIC = false;

const PACKAGE = /^PrintLab-Teacher-v\d+\.zip$/;

/** 檔案是否備齊：剛好三個、名稱正確、都有 SHA-256。 */
export function filesReady(files = INSTALL_FILES) {
  const names = Object.keys(files);
  return names.length === 3 && names.includes('setup.ps1') && names.includes('setup.sh') && names.some(n => PACKAGE.test(n))
    && Object.values(files).every(v => /^[0-9a-f]{64}$/.test(v));
}

/** 老師要貼上的那一行指令。寫法以老師版的 README 為準。 */
export const installCommands = base => [
  { label: 'Windows 10／11', open: '按「開始」，輸入「PowerShell」，按 Enter。不需要用系統管理員身分。', folder: 'C:\\PrintLab-Teacher',
    command: base && `powershell -ExecutionPolicy Bypass -c "irm ${base}/setup.ps1 | iex"` },
  { label: 'Mac（M1 以後的機型）', open: '按 Command＋空白鍵，輸入「終端機」，按 Enter。', folder: '個人資料夾裡的 PrintLab-Teacher',
    command: base && `bash -c "$(curl -fsSL ${base}/setup.sh)"` },
];

/** 電腦需求與整體時間。 */
export const INSTALL_NEEDS = 'Windows 10／11（64 位元 Intel 或 AMD），或 Apple 晶片（M1 以後）的 Mac，至少 6 GB 空間。';
export const INSTALL_TOTAL = '軟體都要裝時約 10–20 分鐘，都已經裝好時約 3–7 分鐘。';

/**
 * 通知信的安裝步驟：要做什麼（todo）、看到什麼算成功（ok）、大約多久（time）。{code} 會換成老師的代號。
 * 引號裡的畫面文字以安裝程式（老師版 v8）實際顯示的為準；時間是在家使用的估計。
 */
export const INSTALL_STEPS = [
  { todo: '打開可以輸入指令的視窗，做法寫在下面的指令旁邊。', ok: '出現可以打字的視窗', time: '1 分鐘' },
  { todo: '複製下面適用你電腦的那一行指令，貼上後按 Enter。', ok: '出現「環境檢查」，列出 Bambu Studio 和 Blender 是否已安裝', time: '1 分鐘' },
  { todo: '有缺少的軟體才會問你要不要安裝，按 Enter 繼續。如果你裝過 Bambu Studio 卻顯示需要安裝，請輸入 p，再貼上它的位置。Windows 跳出授權視窗時，確認是 Bambu Studio 再按「是」；之後 1–3 分鐘沒有動靜是正常的。',
    ok: '自動往下，出現「安裝老師版套件」', time: '2–5 分鐘（Bambu Studio）加 1–3 分鐘（Blender）；都已安裝就會跳過' },
  { todo: '等它安裝套件並測試切片，不用操作。中間閃過 [error] 沒關係。', ok: '出現「測試切片成功，這台電腦可以準備列印檔。」', time: '3–6 分鐘' },
  { todo: '出現提示時，自己貼上投件碼，再按 Enter。畫面不會顯示任何字，這是正常的。如果接著問「投件代號」，請輸入 {code}。還沒收到投件碼可以直接按 Enter 跳過，收到後再執行一次同一行指令。',
    ok: '出現「連線正常」，最後是「全部完成」', time: '1 分鐘' },
];

/** 已經做好投件碼的最後一個代號。每次批次建立新的投件碼後，記得改這裡。 */
export const LAST_READY_CODE = 1;

/** 剩幾組以下就提醒。 */
export const LOW_CODES = 2;

/** 目前可用的安裝網址；檔案沒備齊時是空字串。 */
export const installBase = () => (filesReady() ? INSTALL_BASE : '');
