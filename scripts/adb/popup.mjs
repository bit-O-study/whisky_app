// 판매 중이 아닌 상품을 열면 앱이 네이티브 팝업을 띄운다. '확인'을 누르기 전까지는
// 이후에 여는 상품이 모두 이 팝업에 가려지므로, 수집기가 직접 닫아야 한다.
const NOT_ON_SALE = /현재\s*판매\s*중이\s*아닌\s*상품/;

/** 팝업이 떠 있으면 눌러야 할 '확인' 버튼, 없으면 null. */
export function notOnSaleButton(nodes) {
  if (!nodes.some(node => NOT_ON_SALE.test(node.text || ''))) return null;
  return nodes.find(node => node.text === '확인' && node.clickable === 'true') ?? null;
}
