import { notFound } from 'next/navigation';
import NavBar from '../components/NavBar';
import Footer from '../components/Footer';
import LoanForm from './LoanForm';
import LoanGuide from './LoanGuide';
import { loanCss } from './loanStyles';
import { loanEnabled } from '@/lib/loanServer';
import { addDays, taipeiDate, MAX_DAYS } from '@/lib/loan.mjs';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: '教具與設備借用 | 車城自造教育科技中心',
  description: '教師借用中心教具與設備的登記頁面。',
  robots: { index: false }, // 不需要通行碼，至少不讓搜尋引擎帶人進來
};

export default function LoanPage() {
  if (!loanEnabled()) notFound();
  const today = taipeiDate();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: loanCss }} />
      <NavBar />
      <main className="pg ln">
        <header className="pg-hero">
          <h1>教具與設備借用</h1>
          <p className="pg-lead">拍下要借的教具或工具，填好學校、姓名和歸還日期就完成登記。確認信會寄到你的信箱。</p>
          <p className="ln-row ln-links"><a className="ln-link" href="#guide">第一次使用？看圖解說明</a><a className="ln-link" href="/loan/mine">已經借了？查詢我的借用</a></p>
        </header>
        <LoanForm minDate={addDays(today, 1)} maxDate={addDays(today, MAX_DAYS)} />
        <LoanGuide />
      </main>
      <Footer resultsUrl={process.env.RESULTS_URL || 'http://localhost:3010'} />
    </>
  );
}
