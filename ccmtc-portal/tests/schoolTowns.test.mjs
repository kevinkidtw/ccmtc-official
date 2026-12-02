import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TOWNS, townOf, summarizeByTown } from '../src/config/schoolTowns.mjs';

// 2026-12 正式站教學成果出現過的學校，全部要對得到鄉鎮。
const KNOWN = {
  加祿國小: '枋山鄉', 楓林國小: '獅子鄉', 車城國中: '車城鄉', 楓港國小: '枋山鄉', 丹路國小: '獅子鄉',
  恆春國小: '恆春鎮', 滿州國小: '滿州鄉', 滿州國中: '滿州鄉', 車城國小: '車城鄉',
  加祿國小枋山分校: '枋山鄉', 南灣分校: '恆春鎮', 墾丁國小鵝鑾分校: '恆春鎮',
  車城國小溫泉分校: '車城鄉', 龍泉分校: '恆春鎮',
};

test('屏南六鄉鎮、學校不重複列在兩個鄉鎮', () => {
  assert.equal(TOWNS.length, 6);
  const all = TOWNS.flatMap(t => t.schools);
  assert.equal(new Set(all).size, all.length);
  assert.equal(TOWNS.filter(t => t.isCenter).length, 1);
});

test('townOf：正式站出現過的學校都對得到', () => {
  for (const [school, town] of Object.entries(KNOWN)) assert.equal(townOf(school), town, school);
});

test('townOf：分校依本校、校名含鄉鎮名、查不到回 null', () => {
  assert.equal(townOf('水泉國小龍泉分校'), '恆春鎮');
  assert.equal(townOf(' 車城國小 '), '車城鄉');
  assert.equal(townOf('牡丹國小石門分校'), '牡丹鄉');
  assert.equal(townOf('台北市某國小'), null);
  assert.equal(townOf(''), null);
});

test('summarizeByTown：學校去重、篇數與照片加總、未對應另計', () => {
  const s = summarizeByTown([
    { school: '加祿國小', photoCount: 3 },
    { school: '加祿國小', photoCount: 2 },
    { school: '楓港國小' },
    { school: '外縣市國小', photoCount: 9 },
  ]);
  const f = s.towns.find(t => t.name === '枋山鄉');
  assert.deepEqual(f.visitedSchools.sort(), ['加祿國小', '楓港國小'].sort());
  assert.equal(f.posts, 3);
  assert.equal(f.photos, 5);
  assert.equal(s.unmapped, 1);
});

test('對照表兩份（portal 與 ccmtc-results）內容一致', (t) => {
  const other = new URL('../../ccmtc-results/src/config/schoolTowns.mjs', import.meta.url);
  if (!existsSync(other)) return t.skip('找不到 ccmtc-results（單獨 clone portal 時略過）');
  const mine = readFileSync(new URL('../src/config/schoolTowns.mjs', import.meta.url), 'utf8');
  assert.equal(readFileSync(other, 'utf8'), mine, '兩份 schoolTowns.mjs 不一致，請複製同步');
});
