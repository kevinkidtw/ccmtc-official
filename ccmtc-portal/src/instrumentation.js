/** 伺服器啟動時執行一次（Next.js 慣例檔名）。目前只有借用系統的寄信排程。 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.LOAN_ENABLED === '1') {
    const { startLoanScheduler } = await import('./lib/loanServer');
    startLoanScheduler();
  }
}
