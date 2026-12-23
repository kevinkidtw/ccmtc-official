import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AI_IMAGE_PORTAL, aiImageLabels } from '../src/config/aiImagePortal.mjs';
import { createStatusReader, parseAiImageStatus } from '../src/lib/aiImageStatus.mjs';

const body = (open, entries) => ({ ok: true, data: { open, entries } });
const json = (b, ok = true) => ({ ok, json: async () => b });

test('AI 生圖入口：只連到學生端首頁，不含後台路徑或參數', () => {
  assert.equal(AI_IMAGE_PORTAL.href, 'https://kevinkidtw.github.io/ai-image-portal/');
});

test('狀態判讀：總開關、工具開關與異常回應', () => {
  assert.equal(parseAiImageStatus(body(true, { helper: true, quick: false })), 'open');
  assert.equal(parseAiImageStatus(body(true)), 'open');
  assert.equal(parseAiImageStatus(body(false, { helper: true, quick: true })), 'closed');
  assert.equal(parseAiImageStatus(body(true, { helper: false, quick: false })), 'closed');
  for (const bad of [null, undefined, 'x', {}, { ok: true }, { ok: false, data: { open: true } }, body('true'), body(1)]) {
    assert.equal(parseAiImageStatus(bad), 'unknown');
  }
});

test('卡片文字：讀不到或未知狀態用中性文字，不會顯示開放中', () => {
  assert.equal(aiImageLabels('open').status, '開放中');
  assert.equal(aiImageLabels('closed').status, '目前尚未開放');
  for (const s of ['unknown', undefined, 'constructor']) {
    assert.equal(aiImageLabels(s).status, '上課時開放');
  }
});

test('讀取：一分鐘內共用快取，過期後反映新狀態', async () => {
  let t = 1000, calls = 0, open = false;
  const read = createStatusReader({ url: 'u', now: () => t, fetchImpl: async () => { calls++; return json(body(open)); } });
  assert.deepEqual(await Promise.all([read(), read(), read()]), ['closed', 'closed', 'closed']);
  open = true;
  t += 59_000;
  assert.equal(await read(), 'closed');
  assert.equal(calls, 1);
  t += 2_000;
  assert.equal(await read(), 'open');
  assert.equal(calls, 2);
});

test('讀取失敗：不沿用先前的「開放」，15 秒後重試', async () => {
  let t = 1000, mode = 'ok';
  const read = createStatusReader({
    url: 'u', now: () => t,
    fetchImpl: async () => {
      if (mode === 'throw') throw new Error('timeout');
      if (mode === '500') return json(body(true), false);
      if (mode === 'html') return { ok: true, json: async () => JSON.parse('<html>') };
      return json(body(true));
    },
  });
  assert.equal(await read(), 'open');
  for (mode of ['throw', '500', 'html']) { t += 61_000; assert.equal(await read(), 'unknown', mode); }
  mode = 'ok'; t += 16_000;
  assert.equal(await read(), 'open');
});
