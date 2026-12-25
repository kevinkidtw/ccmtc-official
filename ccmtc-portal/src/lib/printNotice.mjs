/** 3D 列印的代號與開通通知信（純函式，不碰資料庫、不寄信）。這裡只處理代號，投件碼一律不經過網站。 */
import { esc } from './loanMail.mjs';
import { PRINT_SITE } from '../config/printGuide.mjs';
import { INSTALL_NEEDS, INSTALL_PUBLIC, INSTALL_STEPS, INSTALL_TOTAL, LAST_READY_CODE, installBase, installCommands } from '../config/printLab.mjs';

const label = n => `T${String(n).padStart(2, '0')}`;

/** 整理成 T02 這種寫法；格式不對回傳 null。 */
export function normalizeCode(v) {
  const m = typeof v === 'string' && /^T0*([1-9]\d{0,2})$/.exec(v.normalize('NFKC').trim().toUpperCase());
  return m ? label(Number(m[1])) : null;
}

const wantsCode = a => a.status === 'approved' && a.wantsAi && !a.teacherCode;

/** 已做好、還沒用過的代號。retired 是以前給過、不能再配的代號。 */
export function freeCodes(rows, retired = [], last = LAST_READY_CODE) {
  const used = new Set([...retired, ...rows.map(a => a.teacherCode).filter(Boolean)]);
  return Array.from({ length: last }, (_, i) => label(i + 1)).filter(c => !used.has(c));
}

/** 依核准順序建議代號，回傳 { 申請編號: 代號 }。只是建議，管理者確認後才會存。 */
export function suggestCodes(rows, retired = [], last = LAST_READY_CODE) {
  const free = freeCodes(rows, retired, last);
  const waiting = rows.filter(wantsCode).sort((a, b) => new Date(a.reviewedAt) - new Date(b.reviewedAt));
  return Object.fromEntries(waiting.slice(0, free.length).map((a, i) => [a.id, free[i]]));
}


/** 連預覽都不行的原因；沒問題就回傳 null。 */
export function noticeProblem(a) {
  if (a.status !== 'approved') return '申請還沒通過，不能寄開通通知';
  if (a.wantsAi && !a.teacherCode) return '這位老師要用 AI 投件，請先配發代號';
  return null;
}

/** 可以預覽、但還不能寄的原因；可以寄就回傳 null。 */
export function noticeBlocked(a, { first = false, base = installBase(), open = INSTALL_PUBLIC } = {}) {
  if (!a.wantsAi) return null;
  if (!base) return '安裝指令還沒準備好（標示「待補」的地方），現在只能預覽，不能寄出';
  if (!open && !first) return '安裝指令還在首位測試，目前只能寄「首位測試」版本';
  return null;
}

/** 第一位測試的老師用的代號。 */
const FIRST_CODE = 'T01';

/** 私訊給老師的 LINE 訊息，投件碼由管理者另外一則貼上。沒有代號就沒有訊息。 */
export function lineMessage(a) {
  if (!a.wantsAi || !a.teacherCode) return '';
  return `${a.name.replace(/\s*老師$/, '')}老師好，這裡是車城科技中心。
${a.teacherCode === FIRST_CODE ? '謝謝您願意當第一位測試的老師！' : '您的 3D 列印 AI 投件已經開通！'}

安裝步驟已經寄到您申請時填的信箱（寄件人 ccmtc.tw@gmail.com），沒看到的話請找一下垃圾郵件。

下一則訊息是您專屬的投件碼，代號是 ${a.teacherCode}。安裝到最後會請您貼上，畫面不會顯示任何字，這是正常的。如果接著問「投件代號」，請輸入 ${a.teacherCode}。

投件碼等同密碼，請不要轉傳，也不要貼給 AI。設定完成後，請把那則訊息刪除。

遇到問題請直接回覆那封信，附上截圖就可以，截圖請不要拍到投件碼。謝謝您！`;
}

/** 管理者在自己的 Mac 把投件碼放進剪貼簿的指令。只組出指令，網站讀不到投件碼。T01 是單獨建立的，其他代號由批次工具管理。 */
export function copyCodeCommand(code) {
  const c = normalizeCode(code), admin = '~/Projects/PrintLab老師版/admin';
  if (!c) return '';
  return c === FIRST_CODE ? `pbcopy < ${admin}/codes/T01.txt` : `~/Projects/PrintLab/Runtime/venv/bin/python ${admin}/batch_codes.py copy ${c}`;
}

const TODO = '【待補】';

/**
 * 開通通知。first 為 true 是「首位測試」版本。
 * 每一步都寫要做什麼、看到什麼算成功、大約多久。安裝網址還沒設定時，指令顯示「待補」。
 */
export function buildNotice(a, origin, { first = false, base = installBase(), open = INSTALL_PUBLIC } = {}) {
  const ai = a.wantsAi;
  const guide = `${origin}/print`;
  const sections = [{
    title: '登入列印系統',
    steps: [
      { todo: `打開 ${PRINT_SITE}，輸入這個 Email：${a.email}，再按「Send login code」。`, ok: '畫面出現填驗證碼的欄位', time: '1 分鐘' },
      { todo: '到信箱收驗證碼，填回剛才的畫面。沒看到信，請找一下垃圾郵件。', ok: '短暫出現 Bambuddy 登入畫面後，自動進入並看到印表機。中間請先不要按，等 3–5 秒', time: '2 分鐘' },
    ],
  }];
  if (ai) {
    sections.push({ title: '安裝 AI 投件工具', intro: [`電腦需求：${INSTALL_NEEDS}請直接在電腦前操作，不要用遠端桌面。`, `整體時間：${INSTALL_TOTAL}`],
      commands: installCommands(base), steps: INSTALL_STEPS.map(s => ({ ...s, todo: s.todo.replace('{code}', a.teacherCode) })) });
    sections.push({
      title: '第一次投件',
      steps: [
        { todo: '用能操作電腦檔案的 AI（例如 Claude Code 或 Codex）開啟安裝好的資料夾（Windows 在 C:\\PrintLab-Teacher，Mac 在個人資料夾裡的 PrintLab-Teacher），請它印一件小東西，並告訴它用哪一台機台和哪一個料槽。電腦還沒有這種 AI，請先做到第 7 步，再回信告訴我們。', ok: 'AI 列出機台、料槽、時間和用量，並問你可不可以排進佇列', time: '5 分鐘' },
        first
          ? { todo: '內容正確就同意排進佇列。這次先不要按開始，由中心人員確認板子後再按。', ok: 'AI 回覆已排進佇列，機台沒有動作', time: '1 分鐘' }
          : { todo: '內容正確就同意排進佇列，再到列印系統確認板子是空的，自己按開始。', ok: '機台開始加熱，並從攝影機看到第一層平整地黏在板子上', time: '10 分鐘' },
      ],
    });
  }
  const code = ai ? [`你的代號是 ${a.teacherCode}。投件碼會由中心另外私訊給你，不在這封信裡。`, '投件碼等同密碼：不要轉傳，也不要貼給 AI。電腦遺失或投件碼外流，請立刻通知中心停用。'] : [];
  const report = [
    '直接回覆這封信，附上：錯誤畫面的截圖、做到第幾步' + (ai ? '、Windows 版本（按 Windows 鍵＋R，輸入 winver；Mac 請寫 macOS 版本）。' : '。'),
    ...(ai ? ['安裝時出現「停下來了：」，後面會寫原因。多數情況再執行一次同一行指令，就會接著做。',
      '安裝失敗請再附上紀錄檔（裡面沒有投件碼）：Windows 在 C:\\PrintLab-Teacher\\Runtime\\logs\\setup.log，Mac 在個人資料夾的 PrintLab-Teacher/Runtime/logs/setup.log。找不到就不用附。',
      '截圖不可以拍到投件碼，也不要把投件碼寄回來。', '不要為了安裝而關閉防毒軟體或 Windows 安全防護。被擋下時請先停住，截圖告訴我們。'] : []),
  ];
  const hello = `${a.name.replace(/\s*老師$/, '')} 老師，你好：`;
  const lead = [
    '你的 3D 列印申請已經開通。請依照下面的順序做，每一步成功了再做下一步。',
    ...(first ? ['謝謝你願意當第一位測試的老師。你可能會遇到我們沒預料到的問題，卡住不是你的錯，告訴我們就好。全部做完後，也請回信告訴我們結果。'] : []),
    ...(ai && first && !open ? ['使用教學頁的安裝段落還沒開放，安裝請照這封信做。'] : []),
  ];
  const before = '開始列印前，一定要先確認板子是空的。第一次使用請先看完使用教學。';
  const foot = '如果你沒有申請，請直接回覆這封信告訴我們。';
  const sign = '車城自造教育及科技中心';

  let n = 0; // 步驟從頭編到尾，回報「做到第幾步」時才不會混淆
  const numbered = sections.map(s => ({ ...s, start: n + 1, steps: s.steps.map(x => ({ ...x, n: ++n })) }));
  const text = [
    hello, '', ...lead, '',
    ...numbered.flatMap(s => [`【${s.title}】`, ...(s.intro || []),
      ...s.steps.flatMap(x => [`${x.n}. ${x.todo}`, `　成功：${x.ok}`, `　時間：約 ${x.time}`]),
      ...(s.commands || []).flatMap(c => ['', `${c.label}：${c.open}`, c.command || TODO]),
      ...(s.commands ? ['', ...code] : []), '']),
    before, `使用教學：${guide}`, '', '【遇到錯誤】', ...report.map(r => `・${r}`), '', foot, '', sign,
  ].join('\n');
  const h = t => `<p style="margin:24px 0 4px;font-weight:bold;font-size:17px">${esc(t)}</p>`;
  const small = 'font-size:14px;color:#526075';
  const html = `<div style="font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;max-width:560px;margin:0 auto;padding:4px 20px 20px;background:#ffffff;color:#1a1a2e;line-height:1.8;font-size:16px">
<p>${esc(hello)}</p>${lead.map(p => `<p>${esc(p)}</p>`).join('')}
${numbered.map(s => `${h(s.title)}${(s.intro || []).map(p => `<p style="margin:4px 0">${esc(p)}</p>`).join('')}<ol start="${s.start}" style="margin:4px 0;padding-left:28px">${s.steps.map(x => `<li style="margin-bottom:10px">${esc(x.todo)}<div style="${small}">成功：${esc(x.ok)}<br>時間：約 ${esc(x.time)}</div></li>`).join('')}</ol>${s.commands ? s.commands.map(c => `
<p style="margin:14px 0 4px"><b>${esc(c.label)}</b>：${esc(c.open)}</p>
<pre style="margin:0;padding:10px 14px;background:#f1f5f9;border-radius:8px;font-size:14px;white-space:pre-wrap;word-break:break-all">${esc(c.command || TODO)}</pre>`).join('') + `
<p>${esc(code[0])}</p><p style="background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;padding:10px 14px">${esc(code[1])}</p>` : ''}`).join('')}
<p>${esc(before)}</p>
<p style="margin:20px 0"><a href="${esc(guide)}" style="background:#f5b301;color:#1a1a2e;font-weight:bold;text-decoration:none;padding:12px 22px;border-radius:10px;display:inline-block">查看使用教學</a></p>
${h('遇到錯誤')}<ul style="margin:4px 0;padding-left:24px">${report.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
<p style="${small}">${esc(foot)}</p><p>${sign}</p></div>`;
  return { subject: `【車城科技中心】3D 列印已開通${first ? '（首位測試）' : ''}`, text, html };
}
