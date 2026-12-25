import NavBar from '../components/NavBar';
import Footer from '../components/Footer';
import ApplyForm from './ApplyForm';
import { INSTALL_BASE, INSTALL_NEEDS, INSTALL_PUBLIC, INSTALL_TOTAL, filesReady, installCommands } from '@/config/printLab.mjs';
import CopyPrompt from './CopyPrompt';
import { printCss } from './printStyles';
import { AI_PROMPT, COMMON_SIZE, MACHINES, PRINT_SITE, SHOTS, TROUBLES, WORK_HOURS } from '@/config/printGuide.mjs';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: '種子教師 3D 列印 | 車城自造教育科技中心',
  description: '種子教師申請開通中心 3D 列印系統，以及在家投件、用 AI 做模型的步驟。',
};

/** 截圖設定在 printGuide.mjs 的 SHOTS；還沒有圖時顯示「截圖待補」。 */
const Shot = ({ name }) => {
  const { caption, images, pair } = SHOTS[name];
  if (!images.length) return <div className="pg-shot">截圖待補：{caption}</div>;
  return (
    <figure className="pg-fig">
      <div className={pair ? 'pg-pair' : undefined}>
        {images.map(i => (
          <a key={i.src} href={i.src} target="_blank" rel="noreferrer">
            <img src={i.src} alt={i.alt} width={i.width} height={i.height} style={{ maxWidth: i.width }} loading="lazy" decoding="async" />
          </a>
        ))}
      </div>
      <figcaption>{caption}（點圖可放大）</figcaption>
    </figure>
  );
};
const Site = () => <a href={PRINT_SITE} target="_blank" rel="noreferrer">print.ccmtc.tw</a>;

export default function PrintPage() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: printCss }} />
      <NavBar />
      <main className="pg">
        <header className="pg-hero">
          <h1>種子教師 3D 列印</h1>
          <p className="pg-lead">在家也能把模型送到中心的印表機。第一次使用請先申請開通，之後照步驟操作就可以。</p>
          <nav className="pg-jumps" aria-label="本頁內容">
            <a className="pg-jump" href="#apply">申請開通</a>
            <a className="pg-jump" href="#print">在家投件</a>
            <a className="pg-jump" href="#ai">用 AI 做模型</a>
            <a className="pg-jump" href="#trouble">遇到狀況</a>
            <a className="pg-jump pg-wide" href="#contact">取件與回報</a>
          </nav>
        </header>

        <section id="apply">
          <h2>申請開通</h2>
          <p className="pg-lead">每位老師用自己的 Email 登入，不用另外記密碼。</p>
          <ApplyForm />
        </section>

        <section id="login">
          <h2>第一次登入</h2>
          <p className="pg-lead">收到中心的開通通知後再開始。</p>
          <ol className="pg-steps">
            <li><h3>開啟 <Site /></h3><p>在 Email 欄輸入申請時填的 Email，按藍色的「Send login code」。上面的「Cloudflare」按鈕不用按。</p><Shot name="email" /></li>
            <li><h3>到信箱收驗證碼</h3><p>把信中的驗證碼填回網頁。沒收到信，先看垃圾郵件，再確認 Email 有沒有打錯。</p></li>
            <li><h3>進入列印系統</h3><p>接著會短暫出現 Bambuddy 登入畫面，<b>請先不要按，等約 3–5 秒會自動跳轉進去</b>。超過 10 秒沒有動，再按「Cloudflare Access」，不用輸入密碼。</p><p>左邊選單看得到「印表機」和「列印佇列」就完成了。</p><Shot name="home" /></li>
          </ol>
          <div className="pg-card" style={{ marginTop: '1rem' }}>
            <h3>用公用電腦時，記得完整登出</h3>
            <p>只按 Bambuddy 的登出，幾秒後又會自動登入。用完請按「<a href="https://print.ccmtc.tw/cdn-cgi/access/logout" target="_blank" rel="noopener noreferrer"><b>完整登出</b></a>」，再關閉所有列印系統的分頁。下一個人就需要重新用 Email 驗證。</p>
          </div>
        </section>

        <section id="print">
          <h2>在家投件</h2>
          <p className="pg-lead">24 小時都可以投件。你不在機台旁邊，所以開始列印前，一定要先確認板子是空的；下班後的確認方式不同，請看第 4 步。</p>
          <div className="pg-order">
            <h3>順序不能顛倒</h3>
            <ol><li>確認空板</li><li>標記已清理</li><li>開始列印</li><li>看第一層</li></ol>
            <p>如果先按開始，之後只要有人標記已清理，機台就會自己動起來。板子上若還有東西，可能會撞壞機台。</p>
          </div>
          <ol className="pg-steps">
            <li>
              <h3>上傳切片檔</h3>
              <p>在 Bambu Studio 選對機型，匯出切片檔（檔名結尾是 .gcode.3mf）。到「檔案管理器」，按右上角的「上傳」。</p>
              <p>用 AI 投件的話，AI 會直接排進佇列等你開始，請從第 3 步做起。</p>
            </li>
            <li>
              <h3>設定並送進佇列</h3>
              <p>滑到檔案上，按右下角的三個點，選「列印」。這時只會開啟設定視窗，還不會列印。</p>
              <p className="pg-alert"><b>一定要把「何時列印」改成「佇列」。</b>預設的「盡快」會在機台閒置時立刻開始列印。</p>
              <ul>
                <li><b>選機台</b>：在「Specific Printer」勾選一台。不要用「Any A2L」，那會由系統挑機台，你就沒辦法先確認是哪一塊板子。</li>
                <li><b>選料槽</b>：展開「耗材對應」，選你要用的線材。系統預設的不一定對，看到「顏色不符」更要核對。</li>
                <li><b>何時列印</b>：改選「佇列」，再勾選下面出現的「要求手動開始」。</li>
                <li><b>送出</b>：確認都對了，按最下面綠色的「列印」，檔案就會排進佇列等候。</li>
              </ul>
              <Shot name="add" />
            </li>
            <li>
              <h3>核對機台和料槽</h3>
              <p>到「列印佇列」找到自己的檔案，狀態應該是「等待中」和「已暫存」。確認印表機、線材種類、顏色和料槽都正確。</p>
              <p>料槽會寫成代號，數字就是第幾號槽。例如 A2L 的 G2 是 2 號槽，A1 的 A2 也是 2 號槽。</p>
              <p>要修改就按鉛筆，要取消就按紅色的 X。A2L 和 A1 的切片檔不能互換。</p>
              <Shot name="check" />
            </li>
            <li>
              <h3>確認板子是空的</h3>
              <p><b>上班時間</b>（{WORK_HOURS}）：等機台完全停下，到「印表機」開啟那一台的攝影機，確認板子上沒有成品、工具或殘料。</p>
              <p><b>下班後和假日</b>：改看那一台顯示的狀態。</p>
              <ul>
                <li><b>「列印板已清理」</b>：可以開始。</li>
                <li><b>「列印板未清理」</b>：不可以開始。檔案留在佇列，等中心人員上班取下成品。</li>
              </ul>
              <p>下班後中心會關燈，機台的燈照不到整塊板子，黑色或深色的成品會看不出來，所以不能只靠攝影機判斷。</p>
              <p className="pg-alert">就算顯示「列印板已清理」，只要攝影機看到板子上有東西，就不要開始，請在種子教師 LINE 群組說一聲。</p>
              <Shot name="plate" />
            </li>
            <li>
              <h3>標記已清理（只限上班時間）</h3>
              <p>從攝影機確定板子是空的，才按「將列印板標記為已清理」。沒有出現這個按鈕，表示這一台不用再標記。</p>
              <p><b>下班後和假日不要自己標記。</b>板子上有東西，或薄的、顏色接近板子的成品看不清楚時，也不要標記，不要按開始。</p>
            </li>
            <li>
              <h3>開始列印</h3>
              <p>回到「列印佇列」，按自己檔案右側的綠色三角形，滑過去會顯示「開始列印」。只按一次，沒反應先重新整理，不要連按。</p>
            </li>
            <li>
              <h3>看完第一層再離開</h3>
              <p>機台會先加熱和校正幾分鐘。從攝影機看到第一層平整地黏在板子上，才算開始順利；有問題就按「停止列印」。</p>
              <p>晚上畫面太暗、看不清楚第一層時，至少等到開始印第一層，確認機台沒有顯示錯誤。</p>
            </li>
          </ol>
        </section>

        <section id="ai">
          <h2>用 AI 做模型</h2>
          <p className="pg-lead">大多數老師用方法 A 就夠了，電腦只需要安裝免費的切片軟體 Bambu Studio。</p>
          <div className="pg-card">
            <h3>方法 A：請 AI 做模型，自己投件</h3>
            <p>把下面這段貼給你常用的 AI，再改成你要的內容。AI 要能產生檔案才行；如果它只給程式碼，請它改成可以下載的 STL 檔。</p>
            <CopyPrompt text={AI_PROMPT} />
            <p style={{ marginTop: '1rem' }}>拿到模型後，用 Bambu Studio 打開檢查尺寸並切片，再照<a href="#print">在家投件</a>的步驟送出。</p>
            <table className="pg-table">
              <thead><tr><th>機台</th><th>最大列印範圍（長 × 寬 × 高）</th></tr></thead>
              <tbody>
                {MACHINES.map(m => (
                  <tr key={m.model}><td><b>{m.model}</b><br />{m.names.join('、')}</td><td>{m.size.join(' × ')} mm</td></tr>
                ))}
              </tbody>
            </table>
            <p>想要每一台都能印，成品請小於 {COMMON_SIZE.join(' × ')} mm。</p>
          </div>
          <div className="pg-card" style={{ marginTop: '1rem' }}>
            <h3>方法 B：安裝 PrintLab，用 AI 直接投件</h3>
            <p>適合常常列印的老師。AI 會幫你切片、檢查，你同意後再排進佇列。<b>AI 不會開始列印</b>，最後仍然要你確認板子是空的，再自己按開始。</p>
            <p className="pg-alert"><b>第一版只支援：</b>三台 A2L、0.4 mm 噴嘴、單一顏色的 PLA。不會自動加支撐，懸空多的模型要先改設計或改方向。</p>
            <h4 className="pg-sub">開始之前</h4>
            <ul className="pg-list">
              <li>申請時要勾選「讓 AI 直接投件」。通過後，中心會個別把投件碼私訊給你。</li>
              <li>電腦：{INSTALL_NEEDS}</li>
              <li>時間：{INSTALL_TOTAL}</li>
              <li>要有能操作電腦檔案的 AI，例如 Claude Code 或 Codex。只能聊天的 AI 不行。</li>
            </ul>
            <h4 className="pg-sub">安裝</h4>
            <ol className="pg-list">
              <li><b>貼上一行指令</b>
                {INSTALL_PUBLIC && filesReady() ? installCommands(INSTALL_BASE).map(c => (
                  <div key={c.label} style={{ margin: '.6rem 0 1rem' }}>
                    <p><b>{c.label}</b>：{c.open}貼上這行，再按 Enter。</p>
                    <CopyPrompt text={c.command} label={`${c.label} 安裝指令`} button="複製指令" />
                  </div>
                )) : <>：準備中，完成後會放在這裡。</>}
              </li>
              <li><b>補裝缺少的軟體</b>：它會先檢查電腦，有缺少的才問你，按 Enter 繼續。Windows 跳出授權視窗時，確認是 Bambu Studio 再按「是」；之後 1–3 分鐘沒有動靜是正常的。不需要關閉防毒軟體。</li>
              <li><b>等測試切片</b>：看到「測試切片成功」就是裝好了。中間閃過 [error] 沒關係。</li>
              <li><b>貼上投件碼</b>：出現提示時自己貼上，再按 Enter。畫面不會顯示任何字，這是正常的。</li>
              <li><b>完成</b>：看到「連線正常」和「全部完成」就可以投件。出現「停下來了」時，再執行一次同一行指令會接著做；仍然不行，請把畫面告訴中心，但不要拍到投件碼。</li>
            </ol>
            <h4 className="pg-sub">投件</h4>
            <ol className="pg-list">
              <li>在安裝好的資料夾開啟 AI，說出要印的檔案、件數、機台和料槽。</li>
              <li>AI 會列出機台、料槽、時間和用量。確認後，告訴它可以排進佇列。</li>
              <li>到 <Site /> 照<a href="#print">在家投件</a>的第 3 步做起，自己按開始。顏色、品牌和剩餘量不會自動檢查，請自己核對。</li>
            </ol>
            <p className="pg-alert"><b>投件碼等同密碼。</b>每位老師各一組，不要轉傳，也不要貼給 AI。電腦遺失或投件碼外流，請立刻在種子教師 LINE 群組通知中心停用，但不要貼出投件碼。</p>
          </div>
        </section>

        <section id="trouble">
          <h2>遇到狀況</h2>
          <p className="pg-lead">不確定的時候，先停下來問，不要重複按。</p>
          <div className="pg-faq">
            {TROUBLES.map(t => (
              <details key={t.key}>
                <summary><span aria-hidden="true">{t.icon}</span>{t.title}</summary>
                <ul>{t.steps.map(s => <li key={s}>{s}</li>)}</ul>
              </details>
            ))}
          </div>
        </section>

        <section id="contact">
          <h2>時段、取件與回報</h2>
          <div className="pg-card">
            <table className="pg-table">
              <tbody>
                <tr><th>投件時間</th><td><b>24 小時都可以</b>把檔案排進佇列。</td></tr>
                <tr><th>開始列印</th><td>上班時間：從攝影機確認板子是空的。下班後和假日：只有顯示「列印板已清理」的機台可以開始。</td></tr>
                <tr><th>列印完成</th><td>中心人員會在上班時間取下成品，放到取件收納區，再到種子教師 LINE 群組通知你。</td></tr>
                <tr><th>下班後印完</th><td>成品會留在板子上，要等上班時間取下後，那一台才能印下一件。</td></tr>
                <tr><th>取件時間</th><td>上班時間自行到中心取件：{WORK_HOURS}。請等收到通知再來。</td></tr>
                <tr><th>印到一半失敗</th><td>中心人員會在上班時間處理。能排除就讓它繼續印完，不能排除會在群組告訴你。</td></tr>
                <tr><th>問題回報</th><td>請在種子教師 LINE 群組提出，附上機台名稱和檔名。</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <Footer resultsUrl={process.env.RESULTS_URL || 'http://localhost:3010'} />
    </>
  );
}
