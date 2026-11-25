function assert(condition: unknown, message?: string): asserts condition {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}
assert.strictEqual = function (actual: unknown, expected: unknown, message?: string) {
  if (actual !== expected) {
    throw new Error(message || `Assertion failed: expected "${expected}", received "${actual}"`);
  }
};

import { dictionaries } from '../i18n/dictionaries';
import { getAuthErrorMessageKey } from '../services/errorPresentation';
import { ApiError } from '../services/api/types';

const { en, rw, fr } = dictionaries;

// 1. Verify i18n dictionaries contain friendly error translations
const expectedKeys: Array<keyof typeof en> = [
  'auth.errorInvalidCredentials',
  'auth.errorUserNotFound',
  'auth.errorNetwork',
  'auth.errorTimeout',
  'auth.errorTooManyAttempts',
  'auth.errorGeneric',
];

console.log('--- TEST 1: i18n Dictionary Validation ---');
for (const key of expectedKeys) {
  assert(en[key], `Missing English key: ${key}`);
  assert(rw[key], `Missing Kinyarwanda key: ${key}`);
  assert(fr[key], `Missing French key: ${key}`);
  console.log(`[PASS] Key ${key}:`);
  console.log(`       EN: ${en[key]}`);
  console.log(`       RW: ${rw[key]}`);
  console.log(`       FR: ${fr[key]}`);
}

// 2. Test error classification logic
console.log('\n--- TEST 2: Error Classification Logic from errorPresentation.ts ---');

const errNotFound = new ApiError('Nta makuru tubona.', 404, 'USER_NOT_FOUND');
assert.strictEqual(getAuthErrorMessageKey(errNotFound), 'auth.errorUserNotFound');
console.log('[PASS] 404 / USER_NOT_FOUND classified as auth.errorUserNotFound');

const errWrongPwd = new ApiError("Ijambo ry'ibanga cyangwa numero ya telefone si byo", 401, 'UNAUTHORIZED');
assert.strictEqual(getAuthErrorMessageKey(errWrongPwd), 'auth.errorInvalidCredentials');
console.log('[PASS] 401 / UNAUTHORIZED classified as auth.errorInvalidCredentials');

const errTimeout = new ApiError('Request timed out.', 408);
assert.strictEqual(getAuthErrorMessageKey(errTimeout), 'auth.errorTimeout');
console.log('[PASS] 408 classified as auth.errorTimeout');

const errNetwork = new ApiError('Network error', 0);
assert.strictEqual(getAuthErrorMessageKey(errNetwork), 'auth.errorNetwork');
console.log('[PASS] Status 0 classified as auth.errorNetwork');

const errRateLimit = new ApiError('Too many requests', 429);
assert.strictEqual(getAuthErrorMessageKey(errRateLimit), 'auth.errorTooManyAttempts');
console.log('[PASS] Status 429 classified as auth.errorTooManyAttempts');

// 3. Test OAuth 2.0 Token Refresh Mutex & Single-Flight Queueing
console.log('\n--- TEST 3: OAuth 2.0 Dual-Token Queueing & Mutex Simulation ---');
let refreshCallCount = 0;
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(err: unknown, token: string | null = null) {
  failedQueue.forEach((prom) => {
    if (err) prom.reject(err);
    else if (token) prom.resolve(token);
    else prom.reject(new Error('Refresh failed'));
  });
  failedQueue = [];
}

async function mockRefreshToken(): Promise<string> {
  refreshCallCount++;
  // Simulate network delay for refresh call
  await new Promise((r) => setTimeout(r, 60));
  return 'NEW_OAUTH2_ACCESS_TOKEN_XYZ';
}

async function simulatedApiCall(id: number, token: string): Promise<string> {
  if (token === 'EXPIRED_TOKEN') {
    // 401 encountered, trigger refresh queueing
    if (isRefreshing) {
      const newToken = await new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      });
      return `Success call ${id} with replayed token: ${newToken}`;
    } else {
      isRefreshing = true;
      try {
        const newToken = await mockRefreshToken();
        processQueue(null, newToken);
        isRefreshing = false;
        return `Success call ${id} with fresh token: ${newToken}`;
      } catch (err) {
        processQueue(err);
        isRefreshing = false;
        throw err;
      }
    }
  }
  return `Success call ${id} with token: ${token}`;
}

async function runQueueTest() {
  // Fire 5 concurrent requests all with EXPIRED_TOKEN
  const results = await Promise.all([
    simulatedApiCall(1, 'EXPIRED_TOKEN'),
    simulatedApiCall(2, 'EXPIRED_TOKEN'),
    simulatedApiCall(3, 'EXPIRED_TOKEN'),
    simulatedApiCall(4, 'EXPIRED_TOKEN'),
    simulatedApiCall(5, 'EXPIRED_TOKEN'),
  ]);

  console.log('[PASS] All 5 concurrent requests succeeded via queue:');
  results.forEach((r) => console.log('       ', r));
  assert.strictEqual(refreshCallCount, 1, 'Only one refresh request should be made across all concurrent calls');
  console.log(`[PASS] Mutex verified: mockRefreshToken called exactly ${refreshCallCount} time for 5 requests.`);
}

// 4. Live API Login Probes
console.log('\n--- TEST 4: Live API Authentication Error Mapping ---');
async function runLiveTest() {
  // Test wrong credentials on live server
  const resWrong = await fetch('https://www.ibyapa.com/api/user/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: '0780211466', password: 'wrongpassword' }),
  });
  const dataWrong = (await resWrong.json()) as { message?: string; error?: string };
  const classifiedWrong = getAuthErrorMessageKey(new ApiError(dataWrong.message || '', resWrong.status, dataWrong.error));
  assert.strictEqual(classifiedWrong, 'auth.errorInvalidCredentials');
  console.log(`[PASS] Live wrong password returned status ${resWrong.status} (${dataWrong.error}) -> mapped to friendly text: "${en[classifiedWrong]}"`);

  // Test non-existent user on live server
  const resNotFound = await fetch('https://www.ibyapa.com/api/user/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: '250780000000', password: 'anypassword' }),
  });
  const dataNotFound = (await resNotFound.json()) as { message?: string; error?: string };
  const classifiedNotFound = getAuthErrorMessageKey(new ApiError(dataNotFound.message || '', resNotFound.status, dataNotFound.error));
  assert.strictEqual(classifiedNotFound, 'auth.errorUserNotFound');
  console.log(`[PASS] Live user not found returned status ${resNotFound.status} (${dataNotFound.error}) -> mapped to friendly text: "${en[classifiedNotFound]}"`);
}

async function main() {
  await runQueueTest();
  await runLiveTest();
  console.log('\n==========================================');
  console.log('ALL TESTS PASSED PERFECTLY!');
  console.log('==========================================\n');
}

main().catch((err) => {
  console.error('[TEST FAILURE]:', err);
  process.exit(1);
});
