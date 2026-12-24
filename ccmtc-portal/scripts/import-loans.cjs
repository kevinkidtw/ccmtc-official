/**
 * 匯入系統上線前的借用紀錄：node scripts/import-loans.cjs 資料.json
 * 資料含個資，不要放進 repo。每筆的 id 固定，重複執行不會重複匯入，也不會寄信。
 * 格式：[{ id, school, name, status, borrowedOn, returnedOn, note, items: [{ name, assetNo }] }]
 */
const { randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const Database = require('better-sqlite3');

const rows = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const db = new Database((process.env.DATABASE_URL || 'file:/app/data/dev.db').replace(/^file:/, ''));
const loan = db.prepare(`INSERT OR IGNORE INTO "Loan" (id, token, school, name, status, imported, borrowedOn, note, returnedAt, createdAt, updatedAt)
  VALUES (@id, @token, @school, @name, @status, 1, @borrowedOn, @note, @returnedAt, @now, @now)`);
const item = db.prepare('INSERT INTO "LoanItem" (id, loanId, name, assetNo, sortOrder) VALUES (?, ?, ?, ?, ?)');
const added = db.transaction(() => rows.filter(r => {
  const { changes } = loan.run({
    id: r.id, token: randomBytes(32).toString('base64url'), school: r.school, name: r.name, status: r.status,
    borrowedOn: r.borrowedOn || null, note: r.note || null, now: new Date().toISOString().replace('Z', '+00:00'),
    returnedAt: r.returnedOn ? `${r.returnedOn}T04:00:00.000+00:00` : null,
  });
  if (changes) r.items.forEach((i, n) => item.run(`${r.id}-${n}`, r.id, i.name, i.assetNo || null, n));
  return changes;
}).length)();
console.log(`匯入 ${added} 筆，略過已存在的 ${rows.length - added} 筆`);
