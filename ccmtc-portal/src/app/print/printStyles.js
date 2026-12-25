/** /print 專用樣式，沿用官網色票。 */
export const printCss = `
.pg{max-width:880px;margin:0 auto;padding:0 1.25rem 4rem}
.pg section{scroll-margin-top:calc(var(--nav-height) + 16px);margin-top:3rem}
.pg h2{font-size:1.4rem;font-weight:900;line-height:1.4;margin-bottom:.4rem}
.pg h3{font-size:1.08rem;font-weight:800;line-height:1.5}
.pg p,.pg li{line-height:1.8;overflow-wrap:anywhere}
.pg a:not(.btn-primary):not(.pg-jump){color:#1e40af}
.pg-lead{color:var(--text-muted);margin-bottom:1.1rem}
.pg-hero{padding-top:3rem}
.pg-hero h1{font-size:clamp(1.7rem,5vw,2.3rem);font-weight:900;line-height:1.35}
.pg-jumps{display:grid;grid-template-columns:repeat(5,1fr);gap:.7rem;margin-top:1.4rem}
.pg-jump{display:flex;align-items:center;justify-content:center;min-height:48px;padding:.5rem .8rem;border-radius:12px;background:#fff;
  border:1.5px solid var(--theme-color);color:var(--text-main);font-weight:800;text-decoration:none;text-align:center}
.pg-jump:hover{background:var(--theme-light)}
.pg-card{background:#fff;border:1px solid #e8edf3;border-radius:16px;padding:1.5rem}
.pg-steps{list-style:none;counter-reset:s;display:grid;gap:.9rem}
.pg-steps>li{counter-increment:s;position:relative;background:#fff;border:1px solid #e8edf3;border-radius:16px;padding:1.15rem 1.25rem 1.15rem 4rem}
.pg-steps>li::before{content:counter(s);position:absolute;left:1.15rem;top:1.1rem;width:32px;height:32px;border-radius:50%;
  background:var(--theme-color);color:#1a1a2e;font-weight:900;display:grid;place-items:center}
.pg-sub{font-size:1rem;font-weight:800;margin-top:1.1rem}
.pg-steps ul,.pg-list{padding-left:1.2rem;margin-top:.3rem}
.pg-order{border:2px solid var(--theme-color);background:var(--theme-lighter);border-radius:16px;padding:1.1rem 1.25rem;margin-bottom:1.1rem}
.pg-order ol{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:.6rem;margin:.7rem 0}
.pg-order li{background:#fff;border-radius:10px;padding:.55rem .7rem;font-weight:800;text-align:center;line-height:1.5}
.pg-shot{margin-top:.9rem;border:1.5px dashed #b6c2d1;border-radius:12px;background:#f8fafc;color:#526075;
  padding:1.3rem 1rem;text-align:center;font-size:.9rem;line-height:1.6}
.pg-fig{margin-top:.9rem}
.pg-alert{background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;border-radius:8px;padding:.7rem .9rem;margin:.6rem 0}
.pg-fig img{display:block;width:100%;height:auto;margin-bottom:.5rem;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc}
.pg-fig figcaption{font-size:.88rem;color:var(--text-muted);margin-top:.35rem;line-height:1.6}
.pg-pair{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.pg-table{width:100%;border-collapse:collapse;margin-top:.6rem}
.pg-table th,.pg-table td{text-align:left;padding:.6rem .5rem;border-bottom:1px solid #e8edf3;line-height:1.6;vertical-align:top}
.pg-table th{font-size:.88rem;color:var(--text-muted)}
.pg-prompt{white-space:pre-wrap;overflow-wrap:anywhere;background:#1f2937;color:#f8fafc;border-radius:12px;padding:1.1rem 1.2rem;
  font:inherit;font-size:.93rem;line-height:1.75;margin:.8rem 0;max-height:420px;overflow:auto}
.pg-faq{display:grid;gap:.7rem}
.pg-faq details{background:#fff;border:1px solid #e8edf3;border-radius:12px;padding:0 1.1rem}
.pg-faq summary{cursor:pointer;font-weight:800;min-height:52px;display:flex;align-items:center;gap:.6rem}
.pg-faq summary::after{content:'＋';margin-left:auto;color:var(--theme-dark)}
.pg-faq details[open] summary::after{content:'－'}
.pg-faq details ul{padding:0 0 1rem 1.3rem}
.pg-form{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
.pg-form .wide{grid-column:1/-1}
.pg-form label.f{display:block;font-weight:800;margin-bottom:.35rem}
.pg-form input[type=text],.pg-form input[type=email]{width:100%;min-height:48px;font:inherit;font-size:1rem;padding:.6rem .85rem;
  border:1.5px solid #94a3b8;border-radius:10px;background:#fff}
.pg-form small{display:block;color:var(--text-muted);line-height:1.6;margin-top:.3rem;font-size:.88rem}
.pg-check{display:flex;gap:.7rem;align-items:flex-start;line-height:1.7;cursor:pointer}
.pg-check input{width:22px;height:22px;flex:none;margin-top:.2rem;accent-color:var(--theme-dark)}
.pg-privacy{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:1rem 1.1rem;font-size:.92rem}
.pg-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.pg-err{background:#fef2f2;color:#991b1b;border:1px solid #fecaca;border-radius:10px;padding:.7rem 1rem;font-weight:700}
.pg-ok{text-align:center;padding:2rem 1.25rem}
.pg button.btn-primary{min-height:48px;font:inherit;font-weight:800;cursor:pointer;justify-content:center}
.pg button.btn-primary:disabled{opacity:.6;cursor:default}
.pg :focus-visible{outline:3px solid #1e40af;outline-offset:2px}
@media (max-width:640px){
  .pg-jumps,.pg-order ol{grid-template-columns:1fr 1fr}
  .pg-form{grid-template-columns:1fr}
  .pg-wide{grid-column:1/-1}
  .pg-pair{grid-template-columns:1fr}
  .pg-card{padding:1.15rem}
  .pg-steps>li{padding:3.6rem 1.1rem 1.1rem}
}
`;
