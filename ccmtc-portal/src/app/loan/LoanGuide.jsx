/** 借用頁下方的圖解說明，可用 /loan#guide 直接分享。截圖放 public/loan-guide/，不能出現真實姓名或 Email。 */
const STEPS = [
  { title: '拍教具', text: '有財產標籤的，每件拍一張，標籤的字要看得清楚。工具這類沒有標籤的，按「沒有財產標籤」，拍照後自己輸入內容物。',
    src: 'photo.jpg', height: 426, alt: '兩個按鈕：有財產標籤，拍照後自動填入；沒有財產標籤，拍照後自己輸入內容物' },
  { title: '核對名稱和編號', text: '系統會自動填入，請對照標籤檢查，有錯直接改。看不清楚的編號可以留空。',
    src: 'autofill.jpg', height: 944, alt: '標籤照片下方已自動填入教具名稱 MTC V2 乒乓戰士套件和財產編號' },
  { title: '填資料並送出', text: '填學校、姓名、Email 和預計歸還日期，核對後送出。確認信會寄到你的信箱。',
    src: 'form.jpg', height: 899, alt: '填好的範例表單：學校、教師姓名、Email 和預計歸還日期' },
  { title: '查詢、延長和歸還', text: '忘了借什麼，就用 Email 查詢。歸還前會寄提醒信，還要用的話，從信中的連結延長。東西請送回中心，由中心登記歸還。',
    src: 'mine.jpg', height: 512, alt: '查詢我的借用：輸入登記時填的 Email，按下寄查詢連結給我' },
];

export default function LoanGuide() {
  return (
    <section id="guide">
      <h2>怎麼借用</h2>
      <ol className="ln-guide">
        {STEPS.map((s, n) => (
          <li className="pg-card" key={s.src}>
            <div>
              <h3><span className="ln-n">{n + 1}</span>{s.title}</h3>
              <p>{s.text}</p>
            </div>
            <img src={`/loan-guide/${s.src}`} alt={s.alt} width={780} height={s.height} loading="lazy" decoding="async" />
          </li>
        ))}
      </ol>
    </section>
  );
}
