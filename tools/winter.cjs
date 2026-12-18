// Winter in de browser: opgeslagen spel in de winter, verdedigen met de bliksem, daarna weer zomer. Ook oude opslag en liggend scherm.
// node tools/winter.cjs [uitmap]
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
const url = process.env.URL || 'http://127.0.0.1:8792/'; const uit = process.argv[2] || '/tmp/fjord-test';
require('fs').mkdirSync(uit, { recursive: true });
const ok = (v, wat) => { if (!v) { console.log('FOUT:', wat); process.exitCode = 1; } else console.log('ok:', wat); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: 'dark' });
  const p = await ctx.newPage(); const fouten = [];
  p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error') fouten.push(m.text().slice(0, 300)); });
  const foto = (n) => p.screenshot({ path: `${uit}/${n}.png` });
  const staat = () => p.evaluate(() => JSON.parse(JSON.stringify(window.fjord.staat)));
  // een spel in de winter, met een paar extra gebouwen
  await p.goto(url + '?leeg'); await p.evaluate(() => {
    const t = Date.now(), g = (type, q, r, niveau = 1) => ({ id: type + q + '_' + r, type, niveau, q, r, sinds: t - 600000, bouwTot: 0 });
    localStorage.setItem('fjordvuur-spel', JSON.stringify({ versie: 1, grond: { hout: 900, steen: 700, zilver: 400 }, gebouwen: [g('hal', 0, 0, 2), g('zagerij', 2, -1), g('groeve', -2, 1), g('toren', 1, 1, 2), g('toren', -1, 2, 2), g('huis', -1, -1), g('werp', 1, -2), g('markt', 2, 1)],
      schepen: ['berserker', 'schildmaagd'], smidse: { berserker: 1, schildmaagd: 0, bijlwerper: 0, volva: 0 }, verslagen: { j0: 1, j1: 1, k0: 1 }, tochten: 0, seizoen: 'winter', winters: 0, gemaakt: t }));
    localStorage.setItem('fjordvuur-versie-gezien', '0.9.0'); // oude versie: wijzigingen moeten één keer verschijnen
  });
  await p.goto(url); await p.waitForFunction(() => window.fjord?.klaar, null, { timeout: 120000 }); await p.evaluate(() => { window.fjord.snel = 4; }); await p.waitForTimeout(500);
  ok(await p.isVisible('#tekstVenster'), 'wijzigingen na update'); await foto('w01-wijzigingen'); await p.click('#tekstDicht');
  await p.click('#spelen'); await p.waitForTimeout(2500); await foto('w02-winter-thuis');
  ok(await p.isVisible('#verdedig') && !(await p.isVisible('#naarZee')), 'in de winter: verdedigen in plaats van uitvaren');
  // bubbels: er ligt hout klaar
  ok(await p.locator('.bubbel').count() > 0, 'bubbel boven een gebouw');
  // zeekaart in de winter? niet bereikbaar, dus verdedigen
  await p.click('#verdedig'); await p.waitForTimeout(6000); await foto('w03-aanval');
  let s = await staat(); ok(s.modus === 'strijd' && s.strijd.levend > 0, 'vijand landt: ' + s.strijd?.levend);
  // bliksem op de vijand
  const k = await p.evaluate(() => { const st = window.fjord.staat; return null; });
  await p.click('.kracht[data-k="bliksem"]');
  const doel = await p.evaluate(() => { const s = window.fjord.staat.strijd; return s; });
  const pos = await p.evaluate(() => { /* eerste levende vijand */ return null; });
  for (let i = 0; i < 40; i++) { const t = await p.evaluate(() => { const s = window.fjord.staat.strijd; return s && { u: s.uitslag, l: s.levend, g: s.gevallen }; }); console.log('  ', i, JSON.stringify(t)); if (!t || t.u) break; await p.waitForTimeout(5000); }
  await p.waitForTimeout(3200); await foto('w04-uitslag');
  s = await staat(); ok(s.strijd?.uitslag, 'verdediging klaar: ' + JSON.stringify(s.strijd?.uitslag));
  await p.click('#naarHuisNa'); await p.waitForTimeout(2500); await foto('w05-lente');
  s = await staat(); ok(s.spel.seizoen === 'zomer' && s.spel.winters === 1, 'weer zomer');
  ok(await p.isVisible('#naarZee'), 'weer uitvaren');
  // liggend
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(800); await foto('w06-liggend');
  await p.click('#naarZee'); await p.waitForTimeout(1500); await foto('w07-kaart-liggend-donker');
  console.log('fouten:', fouten.length ? fouten : 'geen'); if (fouten.length) process.exitCode = 1;
  await b.close();
})();
