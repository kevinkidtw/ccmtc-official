import { printCss } from '../print/printStyles';

/** 沿用 /print 的樣式，只補借用表單需要的部分。 */
export const loanCss = `${printCss}
.ln{max-width:720px}
.ln section{margin-top:2rem}
.ln [tabindex="-1"]:focus{outline:none}
.ln-n{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--theme-color);color:#1a1a2e;font-size:1rem;margin-right:.6rem}
.pg-form input[type=date]{width:100%;min-height:48px;font:inherit;font-size:1rem;padding:.6rem .85rem;border:1.5px solid #94a3b8;border-radius:10px;background:#fff}
.ln-shots{display:grid;gap:1rem;margin-bottom:1rem}
.ln-shot{display:grid;grid-template-columns:150px 1fr;gap:1rem;background:#fff;border:1px solid #e8edf3;border-radius:16px;padding:1rem}
.ln-shot>img{width:150px;height:150px;object-fit:cover;border-radius:10px;background:#f1f5f9}
.ln-item{display:grid;grid-template-columns:1fr 1fr auto;gap:.6rem;align-items:end;margin-bottom:.8rem}
.ln-item label{font-size:.88rem;font-weight:800;display:block}
.ln-item input{width:100%;min-height:46px;font:inherit;font-size:1rem;padding:.5rem .75rem;border:1.5px solid #94a3b8;border-radius:10px;background:#fff;margin-top:.25rem}
.ln-note{font-size:.9rem;color:#526075;margin-bottom:.6rem}
.ln-warn{color:#8a4b00;font-weight:700}
.pg .ln-btn{min-height:46px;padding:.5rem 1rem;border:1.5px solid #94a3b8;border-radius:10px;background:#fff;color:var(--text-main);font:inherit;font-weight:700;cursor:pointer}
.ln-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}
.ln-link{display:inline-block;padding:.5rem 0;font-weight:800;color:#1e40af;text-decoration:underline}
.ln-links{column-gap:1.5rem;row-gap:0}
.ln #guide{margin-top:3.5rem;scroll-margin-top:calc(var(--nav-height) + 16px)}
.ln-guide{list-style:none;padding:0;display:grid;gap:1rem}
.ln-guide li{display:grid;grid-template-columns:1fr 300px;gap:1.2rem;align-items:start}
.ln-guide h3{display:flex;align-items:center;margin:0 0 .5rem}
.ln-guide img{display:block;width:100%;height:auto;border:1px solid #cbd5e1;border-radius:10px}
.ln-select{width:100%;min-height:48px;font:inherit;font-size:1rem;padding:.6rem .85rem;border:1.5px solid #94a3b8;border-radius:10px;background:#fff}
.ln-mine{list-style:none;padding:0;display:grid;gap:1rem}
.ln-adds{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.8rem}
.ln-add small{display:block;font-weight:400;color:#526075;font-size:.88rem}
.ln-contents{display:block;font-size:.88rem;font-weight:800;margin-bottom:.8rem}
.ln-contents textarea{display:block;width:100%;font:inherit;font-size:1rem;font-weight:400;padding:.6rem .75rem;border:1.5px solid #94a3b8;border-radius:10px;background:#fff;margin-top:.25rem;resize:vertical}
.ln-add{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:88px;border:2px dashed #94a3b8;border-radius:16px;background:#fff;font-weight:800;cursor:pointer;text-align:center;padding:1rem}
.ln-add:focus-within{outline:3px solid #1e40af;outline-offset:2px}
.ln-add input{position:absolute;opacity:0;width:1px;height:1px}
.ln-sum{width:100%;border-collapse:collapse}
.ln-sum th,.ln-sum td{text-align:left;vertical-align:top;padding:.6rem .4rem;border-bottom:1px solid #e8edf3;line-height:1.7;overflow-wrap:anywhere}
.ln-sum th{width:6.5rem;color:var(--text-muted);font-size:.92rem}
.ln-sum ul{list-style:none}
@media (max-width:640px){
  .ln-shot{grid-template-columns:1fr}
  .ln-shot>img{width:100%;height:200px}
  .ln-item{grid-template-columns:1fr}
  .ln-guide li{grid-template-columns:1fr}
}
`;
