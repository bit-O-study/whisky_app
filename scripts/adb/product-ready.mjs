// 상품 화면이 "다 떴는지" 판단한다. 느린 기기(에뮬레이터)에서는 고정 대기로는
// 뼈대 화면이나 직전 상품 화면을 읽게 된다.
import { volumeFromName } from './validate.mjs';

const badgeOf = source => source === 'EMART' ? '이마트' : '트레이더스';

/** 상품명·판매가·픽업 매장 — 같은 상품 화면이면 같은 값. 아직 안 떴으면 null. */
export function productSignature(texts, source) {
  const badge = texts.indexOf(badgeOf(source));
  if (!texts.includes('상품 정보') || badge < 0) return null;
  const name = texts.slice(badge + 1).find(text => volumeFromName(text));
  const price = texts.indexOf('판매가');
  const soldOut = texts.includes('온라인 품절');
  if (!name || (price < 0 && !soldOut)) return null;
  return JSON.stringify([name, price < 0 ? 'sold_out' : texts[price + 1], texts.filter(text => text.includes('픽업'))]);
}

/** 한 번 더 읽어 볼 실패인가 — 판매 중지·로그인 필요는 다시 해도 같다. */
export const retryable = result => result.status === 'review' && !['not_on_sale', 'emart_login_required'].includes(result.reason);

/** 직전에 읽은 다른 상품의 화면이 그대로 남아 있는가. */
export const isStale = (signature, previous, key) => !!previous && previous.key !== key && previous.signature === signature;
