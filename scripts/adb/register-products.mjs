import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { identityName, volumeFromName } from './validate.mjs';
import { database } from './database.mjs';

// Generic words the catalog and the app spell differently. Removing them only
// decides whether a product already exists; inserted names stay as observed.
const GENERIC = ['싱글몰트', '싱글그레인', '블렌디드', '스카치', '버번', '버본', '아메리칸', '아이리시', '재패니즈',
  '위스키', 'whisky', 'whiskey', '몰트'];
const NOT_WHISKY = ['vsop', 'xo', 'xxo', '꼬냑', '코냑', '브랜디', '레미마틴', '까뮤', '세인트레미', '헤네시', '하디', '진', '보드카', '럼', '데킬라', '리큐르'];
export function coreName(name) {
  let s = identityName(name).replace(/[-_.,'’&·]/g, '');
  for (const w of GENERIC) s = s.replaceAll(w, '');
  return s.replace(/^(더|the)/, '');
}
const nameTokens = name => name.normalize('NFKC').toLowerCase().split(/[\s()[\]{}]+/).filter(Boolean);
export const looksNotWhisky = name => nameTokens(name).some(t => NOT_WHISKY.includes(t))
  || ['꼬냑', '코냑', '브랜디', '레미마틴', '세인트레미', '헤네시', '까뮤', '델라망', '테세롱', '서던 컴포트', '서던컴포트'].some(w => name.includes(w));

// Product discovery is independent of price publication. Conditional prices
// must not prevent a real product from entering the catalog.
export function registrationPlan(products, liquors) {
  const seen = new Map();
  return products.map(product => {
    let validLink = false;
    try { const url = new URL(product.product_url); validLink = url.protocol === 'https:' && ['emart.kr', 'eapp.emart.com'].includes(url.hostname); } catch { /* needs actual link */ }
    const identity = identityName(product.name) + '|' + product.volume_ml;
    const core = coreName(product.name);
    const sameVolume = liquors.filter(row => row.volume_ml === product.volume_ml);
    let matches = sameVolume.filter(row => identityName(row.product_name || '') === identityName(product.name));
    // A catalog row spelled without generic words is the same product.
    if (!matches.length && core.length >= 2)
      matches = sameVolume.filter(row => [row.product_name, row.normalized_name].some(n => n && coreName(n) === core));
    const valid = validLink && ['EMART', 'TRADERS'].includes(product.source)
      && product.channel === 'WINEGRAB_APP' && product.volume_ml > 0
      && volumeFromName(product.name) === product.volume_ml
      && product.raw_text?.startsWith(product.name);
    const action = !valid || matches.length > 1 ? 'review' : matches.length ? 'existing'
      : looksNotWhisky(product.name) ? 'review_not_whisky'
        : seen.has(core + '|' + product.volume_ml) ? 'batch_duplicate' : 'insert';
    seen.set(core + '|' + product.volume_ml, true);
    return { key: product.key, name: product.name, source: product.source, identity, action, liquor_id: matches[0]?.id ?? null,
      payload: { normalized_name: identityName(product.name), product_name: product.name,
        volume_ml: product.volume_ml, product_url: product.product_url } };
  });
}

export const countActions = plan => plan.reduce((s, p) => ({ ...s, [p.action]: (s[p.action] || 0) + 1 }), {});

export async function registerProducts(products, { apply = false, receipt, db = database() } = {}) {
  const read = () => db.all('liquor', 'id,product_name,normalized_name,volume_ml');
  const before = await read();
  const plan = registrationPlan(products, before);
  const report = { started_at: new Date().toISOString(), apply, before_count: before.length, plan, inserted: [] };
  const save = () => receipt && fs.writeFileSync(receipt, JSON.stringify(report, null, 2));
  save();
  if (apply) {
    for (const item of plan.filter(p => p.action === 'insert')) {
      // Recheck immediately before insertion, including a previous interrupted run.
      const fresh = await read();
      if (registrationPlan([products.find(p => p.key === item.key)], fresh)[0].action !== 'insert') continue;
      const rows = await db.request('liquor', 'POST', item.payload);
      if (rows.length !== 1) throw Error('Unexpected insert result');
      report.inserted.push({ id: rows[0].id, name: rows[0].product_name, volume_ml: rows[0].volume_ml });
      save();
    }
    const after = await read();
    report.urls = [];
    for (const product of products) {
      const [item] = registrationPlan([product], after);
      if (item.action !== 'existing') continue;
      const source = product.source === 'TRADERS' ? 'EMART_TRADERS' : product.source;
      const existing = await db.request(`liquor_url?liquor_id=eq.${item.liquor_id}&source=eq.${source}&select=id,product_url`);
      if (!existing.length) {
        const rows = await db.request('liquor_url', 'POST', { liquor_id: item.liquor_id, source, product_url: product.product_url });
        report.urls.push({ id: rows[0].id, liquor_id: item.liquor_id, source, action: 'inserted' });
      } else report.urls.push({ liquor_id: item.liquor_id, source, action: existing.some(r => r.product_url === product.product_url) ? 'existing' : 'review_conflicting_url' });
      save();
    }
    report.after_count = after.length;
    report.unresolved = registrationPlan(products, after).filter(p => p.action === 'insert');
    report.verified = report.unresolved.length === 0;
    save();
  }
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const input = args.find(x => x !== '--apply');
  if (!input) throw Error('Usage: node scripts/adb/register-products.mjs PRODUCTS_JSON [--apply]');
  const products = JSON.parse(fs.readFileSync(input, 'utf8'));
  const receipt = path.join(path.dirname(path.resolve(input)), 'registration-' + Date.now() + '.json');
  const report = await registerProducts(products, { apply, receipt });
  console.log(JSON.stringify({ actions: countActions(report.plan), inserted: report.inserted.length,
    urls_inserted: report.urls?.filter(r => r.action === 'inserted').length, verified: report.verified, receipt }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
