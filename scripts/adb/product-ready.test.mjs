import test from 'node:test';
import assert from 'node:assert/strict';
import { productSignature, isStale, retryable } from './product-ready.mjs';
import { adbTimeout } from './device.mjs';

const page = ['상품 정보', '이마트', '탈리스만 700ml', '판매가', '14,800', '원', '은평점 픽업'];

test('skeleton or half-loaded pages have no signature', () => {
  assert.equal(productSignature(['상품 정보'], 'EMART'), null);
  assert.equal(productSignature(['상품 정보', '이마트', '탈리스만 700ml'], 'EMART'), null);
  assert.equal(productSignature(page, 'EMART_TRADERS'), null);
  assert.ok(productSignature(page, 'EMART'));
});
test('the previous product still on screen is stale, the same product is not', () => {
  const signature = productSignature(page, 'EMART');
  assert.equal(isStale(signature, { key: 'a:E', signature }, 'b:E'), true);
  assert.equal(isStale(signature, { key: 'a:E', signature }, 'a:E'), false);
  assert.equal(isStale(signature, null, 'a:E'), false);
});
test('a different store of the same bottle is a different signature', () => {
  assert.notEqual(productSignature(page, 'EMART'), productSignature(page.map(t => t.replace('은평점', '하남점')), 'EMART'));
});
test('only temporary failures are retried', () => {
  assert.equal(retryable({ status: 'review', reason: 'emart_not_foreground' }), true);
  assert.equal(retryable({ status: 'review', reason: 'not_on_sale' }), false);
  assert.equal(retryable({ status: 'review', reason: 'emart_login_required' }), false);
  assert.equal(retryable({ status: 'observed' }), false);
});
test('adb timeout stays 25s unless configured', () => {
  assert.equal(adbTimeout(undefined), 25000);
  assert.equal(adbTimeout('60000'), 60000);
  assert.equal(adbTimeout('abc'), 25000);
});
