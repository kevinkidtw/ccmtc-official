import { notFound } from 'next/navigation';
import NavBar from '../../components/NavBar';
import Footer from '../../components/Footer';
import ManageLoan from './ManageLoan';
import { loanCss } from '../loanStyles';
import { loanEnabled } from '@/lib/loanServer';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: '我的借用 | 車城自造教育科技中心',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function ManagePage() {
  if (!loanEnabled()) notFound();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: loanCss }} />
      <NavBar />
      <main className="pg ln">
        <header className="pg-hero"><h1>我的借用</h1></header>
        <ManageLoan />
      </main>
      <Footer resultsUrl={process.env.RESULTS_URL || 'http://localhost:3010'} />
    </>
  );
}
