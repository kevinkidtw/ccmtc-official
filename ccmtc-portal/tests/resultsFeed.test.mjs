import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resultsBaseUrl } from '../src/lib/resultsFeed.js';

test('resultsBaseUrl：正式走 Docker 內網、開發走本機、可用環境變數覆寫', () => {
  assert.equal(resultsBaseUrl({ NODE_ENV: 'production' }), 'http://results:3010');
  assert.equal(resultsBaseUrl({ NODE_ENV: 'development' }), 'http://127.0.0.1:3010');
  assert.equal(resultsBaseUrl({ RESULTS_PROXY_URL: 'https://ccmtc.mooo.com/' }), 'https://ccmtc.mooo.com');
});
