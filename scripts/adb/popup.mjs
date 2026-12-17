// 판매 중이 아닌 상품을 열면 앱이 네이티브 팝업을 띄운다. '확인'을 누르기 전까지는
// 이후에 여는 상품이 모두 이 팝업에 가려지므로, 수집기가 직접 닫아야 한다.
const NOT_ON_SALE = /현재\s*판매\s*중이\s*아닌\s*상품/;

/** 팝업이 떠 있으면 눌러야 할 '확인' 버튼, 없으면 null. */
export function notOnSaleButton(nodes) {
  if (!nodes.some(node => NOT_ON_SALE.test(node.text || ''))) return null;
  return nodes.find(node => node.text === '확인' && node.clickable === 'true') ?? null;
}

// 앱 첫 화면의 광고 팝업('오늘은 그만 보기' / '닫기')과 알림 동의 팝업은 와인그랩 메뉴를 가린다.
/** 광고 팝업이 떠 있으면 '닫기' 버튼, 없으면 null. 다른 화면의 '닫기'는 누르지 않는다. */
export function homePromoCloseButton(nodes) {
  // 알림 수신 동의 팝업은 동의하지 않는 쪽으로 닫는다.
  const later = nodes.find(node => node.text === '나중에 받을게요' && node.clickable === 'true');
  if (later) return later;
  if (!nodes.some(node => node.text === '오늘은 그만 보기' && node.clickable === 'true')) return null;
  return nodes.find(node => node.text === '닫기' && node.clickable === 'true') ?? null;
}
