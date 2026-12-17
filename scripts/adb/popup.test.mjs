import test from 'node:test';
import assert from 'node:assert/strict';
import { notOnSaleButton } from './popup.mjs';

const ok = { text: '확인', clickable: 'true' };
test('not-on-sale popup returns its confirm button', () => {
  assert.equal(notOnSaleButton([{ text: '현재 판매중이 아닌 상품입니다.' }, ok]), ok);
});
test('an ordinary confirm button is left alone', () => {
  assert.equal(notOnSaleButton([{ text: '상품 정보' }, ok]), null);
});
test('popup text without a clickable confirm is not tapped', () => {
  assert.equal(notOnSaleButton([{ text: '현재 판매중이 아닌 상품입니다.' }, { text: '확인', clickable: 'false' }]), null);
});

test('home promotion popup is closed only when its own buttons are present', async () => {
  const { homePromoCloseButton } = await import('./popup.mjs');
  const close = { text: '닫기', clickable: 'true' };
  assert.equal(homePromoCloseButton([{ text: '오늘은 그만 보기', clickable: 'true' }, close]), close);
  assert.equal(homePromoCloseButton([close]), null);
  const later = { text: '나중에 받을게요', clickable: 'true' };
  assert.equal(homePromoCloseButton([later, { text: '지금 받을게요', clickable: 'true' }]), later);
});
