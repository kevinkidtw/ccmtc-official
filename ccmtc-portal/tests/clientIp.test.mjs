import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickClientIp, proxyHops, DEFAULT_PROXY_HOPS } from '../src/lib/clientIp.mjs';

// 正式站：用戶端 → Synology 反向代理 → ccmtc-router → portal，兩層都「附加」X-Forwarded-For。
test('取倒數第二個（Synology 看到的真實用戶端），不信任用戶端自填的前段', () => {
  assert.equal(pickClientIp('203.0.113.9, 172.17.0.1'), '203.0.113.9');
  assert.equal(pickClientIp('1.1.1.1, 2.2.2.2, 203.0.113.9, 172.17.0.1'), '203.0.113.9');
});

test('沒有或太短的 X-Forwarded-For', () => {
  assert.equal(pickClientIp(''), 'local');
  assert.equal(pickClientIp(null), 'local');
  assert.equal(pickClientIp('203.0.113.9'), '203.0.113.9');
  assert.equal(pickClientIp(' , '), 'local');
});

test('代理層數可由 TRUSTED_PROXY_HOPS 調整，非法值用預設', () => {
  assert.equal(DEFAULT_PROXY_HOPS, 2);
  assert.equal(proxyHops({}), 2);
  assert.equal(proxyHops({ TRUSTED_PROXY_HOPS: '1' }), 1);
  assert.equal(proxyHops({ TRUSTED_PROXY_HOPS: '0' }), 2);
  assert.equal(proxyHops({ TRUSTED_PROXY_HOPS: 'abc' }), 2);
  assert.equal(pickClientIp('1.1.1.1, 203.0.113.9', 1), '203.0.113.9');
});
