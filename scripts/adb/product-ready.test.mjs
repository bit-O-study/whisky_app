import test from 'node:test';
import assert from 'node:assert/strict';
import { productSignature, isStale } from './product-ready.mjs';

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
