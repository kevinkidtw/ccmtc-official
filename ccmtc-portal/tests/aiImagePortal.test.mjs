import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AI_IMAGE_PORTAL, buildAiImagePortal } from '../src/config/aiImagePortal.mjs';

test('AI 生圖入口：只連到學生端首頁，不含後台路徑或參數', () => {
  assert.equal(AI_IMAGE_PORTAL.href, 'https://kevinkidtw.github.io/ai-image-portal/');
});

test('AI 生圖入口：未開放時有標示，開放後標示消失', () => {
  assert.equal(buildAiImagePortal(false).status, '目前尚未開放');
  assert.equal(buildAiImagePortal(true).status, null);
  assert.notEqual(buildAiImagePortal(true).linkLabel, buildAiImagePortal(false).linkLabel);
});
