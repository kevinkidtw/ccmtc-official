import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRIEND_SITES, FRIEND_CATEGORIES, categoryOf, hostOf } from '../src/config/friendSites.mjs';

test('好站分享：欄位完整、網址為 https 且不重複', () => {
  const urls = FRIEND_SITES.map(s => s.url);
  assert.equal(new Set(urls).size, urls.length);
  for (const s of FRIEND_SITES) {
    assert.ok(s.name && s.by && s.icon && s.desc, `${s.name} 欄位不完整`);
    assert.ok(Array.isArray(s.tags) && s.tags.length > 0, `${s.name} 缺 tags`);
    assert.equal(new URL(s.url).protocol, 'https:', s.url);
    assert.ok(categoryOf(s.category), `${s.name} 分類 ${s.category} 不存在`);
  }
});

test('好站分享：分類 key 唯一', () => {
  const keys = FRIEND_CATEGORIES.map(c => c.key);
  assert.equal(new Set(keys).size, keys.length);
});

test('hostOf 去掉 www 並保留子網域', () => {
  assert.equal(hostOf('https://www.example.com/a'), 'example.com');
  assert.equal(hostOf('https://tool.davidhuanglab.com/laserform/'), 'tool.davidhuanglab.com');
});

test('interleaveByCategory：不漏站、前四張涵蓋四個分類、分類內順序不變', async () => {
  const { interleaveByCategory } = await import('../src/config/friendSites.mjs');
  const out = interleaveByCategory(FRIEND_SITES);
  assert.equal(out.length, FRIEND_SITES.length);
  assert.deepEqual(new Set(out), new Set(FRIEND_SITES));
  assert.equal(new Set(out.slice(0, 4).map(s => s.category)).size, 4);
  for (const c of FRIEND_CATEGORIES) {
    assert.deepEqual(out.filter(s => s.category === c.key), FRIEND_SITES.filter(s => s.category === c.key));
  }
});
