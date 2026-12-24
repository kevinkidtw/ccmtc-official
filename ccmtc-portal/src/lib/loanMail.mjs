/** 借用系統的信件內容（純函式）。使用者填的文字一律跳脫後才放進 HTML。 */
import { showDate } from './loan.mjs';

export const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** 代碼放在 # 後面：瀏覽器不會把它送給伺服器，所以不會留在連線記錄裡。 */
export const manageUrl = (origin, token) => `${origin}/loan/manage#${token}`;

const COPY = {
  created: l => ({ subject: `借用確認：請於 ${l.dueDate} 前歸還`, lead: '中心已收到你的借用登記，內容如下。', action: '查看或延長借用' }),
  extended: l => ({ subject: `歸還日期已更新為 ${l.dueDate}`, lead: '你的歸還日期已經更新，內容如下。', action: '查看或延長借用' }),
  reminder: l => ({ subject: `歸還提醒：${l.dueDate} 到期`, lead: '你借用的教具快到期了。請確認能不能如期歸還，或是要繼續借用。', action: '確認歸還日期或延長' }),
};

/** 老師查詢自己的借用：只寄到登記時的 Email。 */
export function buildLookupMail(origin, token, days) {
  const url = `${origin}/loan/mine#${token}`;
  const lead = '你剛才在借用系統查詢自己的借用。請用下面的連結查看，也可以在裡面延長歸還日期。';
  const foot = `連結 ${days} 天內有效，過期再查一次就好。請不要轉寄給別人。如果不是你查詢的，可以忽略這封信。`;
  return {
    subject: '【車城科技中心】查詢我的借用',
    text: ['老師，你好：', '', lead, '', url, '', foot, '', '車城自造教育及科技中心'].join('\n'),
    html: `<div style="font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;max-width:560px;margin:0 auto;color:#1a1a2e;line-height:1.8;font-size:16px">
<p>老師，你好：</p><p>${esc(lead)}</p>
<p style="margin:24px 0"><a href="${esc(url)}" style="background:#f5b301;color:#1a1a2e;font-weight:bold;text-decoration:none;padding:12px 22px;border-radius:10px;display:inline-block">查看我的借用</a></p>
<p style="font-size:14px;color:#526075">${esc(foot)}</p><p>車城自造教育及科技中心</p></div>`,
  };
}

export function buildMail(kind, loan, origin) {
  const { subject, lead, action } = COPY[kind](loan);
  const url = manageUrl(origin, loan.token);
  const hello = `${loan.name.replace(/\s*老師$/, '')} 老師，你好：`; // 有人會把「老師」一起填進姓名
  const lines = loan.items.map(i => `${i.name}${i.assetNo ? `（財產編號 ${i.assetNo}）` : i.noTag ? '（無財產標籤）' : ''}`);
  const foot = '這個連結只屬於這一筆借用，請不要轉寄給別人。如果你沒有登記借用，請直接回覆這封信告訴我們。';
  const text = [
    hello, '', lead, '', `學校：${loan.school}`, `歸還日期：${showDate(loan.dueDate)}`,
    '借用項目：', ...lines.map(l => `・${l}`), '', `${action}：`, url, '', foot, '', '車城自造教育及科技中心',
  ].join('\n');
  const html = `<div style="font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;max-width:560px;margin:0 auto;color:#1a1a2e;line-height:1.8;font-size:16px">
<p>${esc(hello)}</p><p>${esc(lead)}</p>
<div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px">
<div>學校：${esc(loan.school)}</div><div>歸還日期：<b>${esc(showDate(loan.dueDate))}</b></div>
<div>借用項目：</div><ul style="margin:4px 0;padding-left:22px">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>
<p style="margin:24px 0"><a href="${esc(url)}" style="background:#f5b301;color:#1a1a2e;font-weight:bold;text-decoration:none;padding:12px 22px;border-radius:10px;display:inline-block">${esc(action)}</a></p>
<p style="font-size:14px;color:#526075">${esc(foot)}</p><p>車城自造教育及科技中心</p></div>`;
  return { subject: `【車城科技中心】${subject}`, text, html };
}
