// Speel de echte app in een browser (telefoonformaat): node tools/start.cjs <uitmap>
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
const url = process.env.URL || 'http://127.0.0.1:8792/'; const uit = process.argv[2] || '/tmp/fjord-test';
require('fs').mkdirSync(uit, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: process.env.DONKER ? 'dark' : 'light' });
  const p = await ctx.newPage(); const fouten = [];
  p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error') fouten.push(m.text().slice(0, 300)); });
  p.on('response', r => { if (r.status() >= 400) fouten.push('MIST ' + r.url()); });
  await p.goto(url); await p.waitForFunction(() => window.fjord?.klaar, null, { timeout: 120000 });
  await p.waitForTimeout(800); await p.screenshot({ path: uit + '/1-begin.png' });
  await p.click('#spelen'); await p.waitForTimeout(1200); await p.screenshot({ path: uit + '/2-thuis.png' });
  console.log('fouten:', fouten.length ? fouten : 'geen'); await b.close();
})();
