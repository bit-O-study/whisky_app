import test from 'node:test';
import assert from 'node:assert/strict';
import { registrationPlan } from './register-products.mjs';
const p = { key: 'a', name: '테스트 12년 700ml', volume_ml: 700, source: 'EMART',
  channel: 'WINEGRAB_APP', raw_text: '테스트 12년 700ml 판매가 30,000 원', conditions: ['카드할인'], product_url: 'https://emart.kr/test' };
test('conditional prices do not block metadata registration or become published prices', () => {
  const [r] = registrationPlan([p], []);
  assert.equal(r.action, 'insert');
  assert.deepEqual(Object.keys(r.payload).sort(), ['normalized_name', 'product_name', 'product_url', 'volume_ml']);
});
test('same product across retailers registers once; editions remain separate', () => {
  assert.deepEqual(registrationPlan([p, { ...p, source: 'TRADERS' }], []).map(r => r.action), ['insert', 'batch_duplicate']);
  assert.equal(registrationPlan([p], [{ id: 1, product_name: '테스트 12년 (700ML)', volume_ml: 700 }])[0].action, 'existing');
  assert.equal(registrationPlan([p], [{ id: 1, product_name: '테스트 12년 전용잔 700ml', volume_ml: 700 }])[0].action, 'insert');
});
test('invalid volume and ambiguous identity require review', () => {
  assert.equal(registrationPlan([{ ...p, product_url: null }], [])[0].action, 'review');
  assert.equal(registrationPlan([{ ...p, volume_ml: 750 }], [])[0].action, 'review');
  const row = { product_name: p.name, volume_ml: 700 };
  assert.equal(registrationPlan([p], [row, row])[0].action, 'review');
});
test('catalog rows spelled without generic words count as existing', () => {
  const app = { ...p, name: '글렌피딕 12년 싱글몰트 위스키 700ml', raw_text: '글렌피딕 12년 싱글몰트 위스키 700ml 판매가 70,000 원' };
  assert.equal(registrationPlan([app], [{ id: 9, product_name: '글렌피딕12년', volume_ml: 700 }])[0].action, 'existing');
  assert.equal(registrationPlan([app], [{ id: 9, product_name: '글렌피딕12년', volume_ml: 750 }])[0].action, 'insert');
  const the = { ...p, name: '더 글렌리벳 15년 700ml', raw_text: '더 글렌리벳 15년 700ml 판매가 1 원' };
  assert.equal(registrationPlan([the], [{ id: 3, normalized_name: '글렌리벳 15년', volume_ml: 700 }])[0].action, 'existing');
});
test('brandy listed in the whisky category is held for review', () => {
  const b = { ...p, name: '세인트레미 VSOP 700ml', raw_text: '세인트레미 VSOP 700ml 판매가 39,800 원' };
  assert.equal(registrationPlan([b], [])[0].action, 'review_not_whisky');
  const d = { ...p, name: '델라망 XXO 오르다주 700ml', raw_text: '델라망 XXO 오르다주 700ml 판매가 1 원' };
  assert.equal(registrationPlan([d], [])[0].action, 'review_not_whisky');
  for (const name of ['하디 노스 도르 700ml', '서던 컴포트 오리지널 750ml'])
    assert.equal(registrationPlan([{ ...p, name, raw_text: name + ' 판매가 1 원', volume_ml: Number(name.match(/(\d+)ml/)[1]) }], [])[0].action, 'review_not_whisky');
  const w = { ...p, name: '더 글렌리벳 12년 럼&버번 CS 700ml', raw_text: '더 글렌리벳 12년 럼&버번 CS 700ml 판매가 1 원' };
  assert.equal(registrationPlan([w], [])[0].action, 'insert');
});
