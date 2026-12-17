import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { database } from './database.mjs';
import { captureEncryptedScreen } from './screen-evidence.mjs';
import { prepareLogin } from './login-prepare.mjs';
import { submitLogin } from './login-submit.mjs';
import { registerProducts, countActions } from './register-products.mjs';
const mode = process.env.PRICE_MODE;
if (!['inspect', 'collect', 'apply', 'screen', 'login_prepare', 'login_submit', 'discover', 'register_plan', 'register_apply'].includes(mode)) throw Error('invalid_price_mode');
const root = path.resolve('artifacts/adb/automation');
fs.mkdirSync(root, { recursive: true });
// Whole-category discovery keeps its checkpoint outside the checkout so a
// later run resumes it; register modes read the products it saved.
const discovery = path.resolve(process.env.RUNNER_WORKSPACE || '..', 'whisky-adb-discovery');
const writeSummary = summary => {
  fs.writeFileSync(path.join(root, 'ci-summary.json'), JSON.stringify(summary, null, 2));
  console.log('WHISKY_SUMMARY_START');
  console.log(JSON.stringify(summary, null, 2));
  console.log('WHISKY_SUMMARY_END');
};
if (mode === 'discover') {
  fs.mkdirSync(discovery, { recursive: true });
  const result = spawnSync(process.execPath, ['scripts/adb/collect.mjs', '--links', '--resume', '--sort', 'sales',
    '--sources', 'EMART,TRADERS', '--max-pages', '2000', '--out', discovery, '--serial', process.env.ADB_SERIAL],
  { stdio: 'inherit', windowsHide: true, timeout: 105 * 60000, killSignal: 'SIGINT' });
  const read = name => { try { return JSON.parse(fs.readFileSync(path.join(discovery, name), 'utf8')); } catch { return null; } };
  const products = read('products.json') || [];
  if (products.length) fs.copyFileSync(path.join(discovery, 'products.json'), path.join(root, 'discovered-products.json'));
  writeSummary({ mode, child_exit_code: result.status, products: products.length,
    with_link: products.filter(p => p.product_url).length, runs: read('checkpoint.json')?.runs ?? [] });
  process.exit(result.status ?? 1);
}
if (mode === 'register_plan' || mode === 'register_apply') {
  const products = JSON.parse(fs.readFileSync(path.join(discovery, 'products.json'), 'utf8'));
  const report = await registerProducts(products, { apply: mode === 'register_apply',
    receipt: path.join(discovery, 'registration-' + Date.now() + '.json') });
  const pick = action => report.plan.filter(p => p.action === action).map(p => ({ name: p.name, source: p.source, liquor_id: p.liquor_id }));
  fs.writeFileSync(path.join(root, 'registration-summary.json'), JSON.stringify({ ...report, plan: undefined,
    actions: countActions(report.plan), insert: pick('insert'), review: pick('review'), review_not_whisky: pick('review_not_whisky'),
    batch_duplicate: pick('batch_duplicate'), existing: pick('existing') }, null, 2));
  writeSummary({ mode, products: products.length, actions: countActions(report.plan), inserted: report.inserted.length,
    urls_inserted: report.urls?.filter(r => r.action === 'inserted').length ?? 0,
    url_conflicts: report.urls?.filter(r => r.action === 'review_conflicting_url').length ?? 0, verified: report.verified ?? null });
  process.exit(0);
}
if (mode === 'login_submit') { await submitLogin(); process.exit(process.exitCode || 0); }
if (mode === 'login_prepare') { await prepareLogin(root); process.exit(0); }
if (mode === 'screen') {
  captureEncryptedScreen(path.join(root, 'evidence.enc.json'));
  console.log('Encrypted screen evidence captured; no screen content is logged.');
  process.exit(0);
}
const result = spawnSync(process.execPath, ['scripts/adb/automate.mjs', ...(mode === 'inspect' ? ['--check'] : mode === 'apply' ? ['--apply'] : [])],
  { stdio: 'inherit', windowsHide: true, timeout: 110 * 60000 });
let summary;
try { summary = JSON.parse(fs.readFileSync(path.join(root, 'latest.json'), 'utf8')); }
catch { summary = { status: 'failed', error: 'missing_execution_summary' }; }
delete summary.device;
delete summary.run_directory;
summary.mode = mode;
summary.child_exit_code = result.status;
try {
  const prices = await database().request('liquor_price?select=id,liquor_id,source,current_price,crawled_at&source=in.(EMART,EMART_TRADERS)&order=crawled_at.desc&limit=500');
  summary.database_readback = prices.map(row => ({ id: row.id, liquor_id: row.liquor_id, source: row.source, price: row.current_price, observed_at: row.crawled_at }));
} catch (error) { summary.database_readback_error = error.message; }
fs.writeFileSync(path.join(root, 'ci-summary.json'), JSON.stringify(summary, null, 2));
console.log('WHISKY_SUMMARY_START');
console.log(JSON.stringify(summary, null, 2));
console.log('WHISKY_SUMMARY_END');
process.exitCode = result.status ?? 1;
