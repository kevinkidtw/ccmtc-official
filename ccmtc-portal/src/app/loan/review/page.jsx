import { notFound } from 'next/navigation';
import NavBar from '../../components/NavBar';
import Footer from '../../components/Footer';
import ReviewLoans from './ReviewLoans';
import { loanCss } from '../loanStyles';
import { loanEnabled } from '@/lib/loanServer';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: '教具借用核對 | 車城自造教育科技中心',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function ReviewPage() {
  if (!loanEnabled()) notFound();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: loanCss }} />
      <NavBar />
      <main className="pg ln">
        <header className="pg-hero"><h1>教具借用核對</h1>
          <p className="pg-lead">下面是中心登記為「還沒歸還」或需要確認的教具。請找到你的學校，按一下實際情況。</p></header>
        <ReviewLoans />
      </main>
      <Footer resultsUrl={process.env.RESULTS_URL || 'http://localhost:3010'} />
    </>
  );
}
