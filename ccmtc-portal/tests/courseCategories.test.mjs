import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COURSE_CATEGORIES, normalizeCategory, countByCategory, groupResources, courseCategory,
} from '../src/config/courseCategories.mjs';

test('五大類別：key 唯一、欄位完整', () => {
  const keys = COURSE_CATEGORIES.map(c => c.key);
  assert.equal(keys.length, 5);
  assert.equal(new Set(keys).size, 5);
  for (const c of COURSE_CATEGORIES) assert.ok(c.icon && c.name && c.desc, c.key);
});

test('normalizeCategory：空值存 null、未知類別拒絕', () => {
  assert.deepEqual(normalizeCategory(''), { ok: true, value: null });
  assert.deepEqual(normalizeCategory(undefined), { ok: true, value: null });
  assert.deepEqual(normalizeCategory('tech'), { ok: true, value: 'tech' });
  assert.equal(normalizeCategory('hack').ok, false);
});

const sample = [
  { id: 1, courseName: '洛克霸', category: 'tech' },
  { id: 2, courseName: '洛克霸', category: 'tech' },
  { id: 3, courseName: 'Scratch 入門', category: 'code' },
  { id: 4, courseName: '舊資料', category: null },
  { id: 5, courseName: '奇怪類別', category: 'gone' },
];

test('countByCategory：未分類與未知類別算進「其他」', () => {
  const c = countByCategory(sample);
  assert.equal(c.tech, 2);
  assert.equal(c.code, 1);
  assert.equal(c.craft, 0);
  assert.equal(c.other, 2);
});

test('groupResources：依類別順序分組、同課程歸在一起、「其他」排最後', () => {
  const g = groupResources(sample);
  assert.deepEqual(g.map(x => x.category.key), ['tech', 'code', 'other']);
  assert.deepEqual(g[0].courses.map(([name, items]) => [name, items.length]), [['洛克霸', 2]]);
  assert.deepEqual(groupResources(sample, 'code').map(x => x.category.key), ['code']);
  assert.deepEqual(groupResources(sample, 'craft'), []);
  assert.equal(courseCategory('nope').key, 'other');
});
