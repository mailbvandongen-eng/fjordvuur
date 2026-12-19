// Echte gebruikersroute in een browser (telefoonformaat): bouwen, ophalen, zeekaart, plunderen, raaf, bliksem, uitslag, herladen.
// node tools/speel.cjs [uitmap]   (lokale server op poort 8792; DONKER=1 voor donkere modus)
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
const url = process.env.URL || 'http://127.0.0.1:8792/'; const uit = process.argv[2] || '/tmp/fjord-test';
require('fs').mkdirSync(uit, { recursive: true });
const ok = (v, wat) => { if (!v) { console.log('FOUT:', wat); process.exitCode = 1; } else console.log('ok:', wat); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices[process.env.LIGGEND ? 'iPhone 13 landscape' : 'iPhone 13'], deviceScaleFactor: +(process.env.SCHAAL || 1), colorScheme: process.env.DONKER ? 'dark' : 'light' });
  const p = await ctx.newPage(); const fouten = [];
  p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error') fouten.push(m.text().slice(0, 300)); });
  p.on('response', r => { if (r.status() >= 400) fouten.push('MIST ' + r.url()); });
  const foto = (n) => p.screenshot({ path: `${uit}/${n}.png` });
  const tik = async (x, z) => { const s = await p.evaluate(([x, z]) => window.fjord.scherm(x, z), [x, z]); await p.mouse.click(s.x, s.y); };
  const staat = () => p.evaluate(() => JSON.parse(JSON.stringify(window.fjord.staat)));
  await p.goto(url); await p.waitForFunction(() => window.fjord?.klaar, null, { timeout: 120000 }); await p.evaluate(() => { window.fjord.snel = 4; });
  await p.waitForTimeout(600); await foto('01-begin');
  await p.click('#spelen'); await p.waitForTimeout(3000); await foto('02a-intro'); await p.waitForTimeout(6500); await foto('02b-intro');
  ok(await p.isVisible('#intro'), 'intro speelt bij een nieuw spel'); await p.click('#introOver'); await p.waitForTimeout(800);
  ok(await p.isVisible('#levelOk'), 'levelkaart na de intro'); await foto('02c-level1'); await p.click('#levelOk');
  await p.waitForTimeout(6000); await foto('02-thuis');
  ok(await p.isVisible('#levelPil'), 'doel zichtbaar');
  // regressie (Bob 19-12): een tik met de vinger opent het bouwmenu en bouwt NIET meteen iets
  await p.waitForTimeout(3200); ok(await p.evaluate(() => !document.getElementById('wijzer').classList.contains('verborgen')), 'wijzer laat zien waar je moet tikken'); await foto('02d-wijzer');
  { const n0 = (await staat()).spel.gebouwen.length; const s0 = await p.evaluate(() => window.fjord.scherm(-2, 0));
    await p.touchscreen.tap(s0.x, s0.y); await p.waitForTimeout(700);
    ok(await p.isVisible('#blad') && (await staat()).spel.gebouwen.length === n0, 'vingertik: bouwmenu open, niets vanzelf gebouwd');
    await p.waitForTimeout(2600); ok(await p.locator('.kaartje.wijs').count() === 1, 'in het bouwmenu licht het juiste gebouw op'); await foto('02e-menu-wijs');
    await p.click('#bladDicht'); await p.waitForTimeout(300); }
  // 1. het begin (Bob 20-12): een leeg eiland. Eerst de hal, dan een huis, dan werklui naar bos en groeve.
  let s = await staat(); ok(s.modus === 'thuis', 'thuis na spelen');
  ok(s.spel.gebouwen.every(g => ['zagerij', 'groeve'].includes(g.type) && g.niveau === 0), 'leeg eiland: alleen bos en steen, zonder werklui');
  ok(await p.evaluate(() => document.getElementById('naarZee').classList.contains('dicht')), 'zee nog op slot');
  const snelKlaar = () => p.evaluate(() => { for (const g of window.fjord.staat.spel.gebouwen) if (g.bouwTot > Date.now()) { g.bouwVan = Date.now() - 1000; g.bouwTot = Date.now() + 2500; } });
  await tik(0, 0); await p.waitForTimeout(500); await foto('03-bouwblad');
  ok(await p.isVisible('#blad'), 'bouwblad open');
  ok(await p.locator('.kaartje[data-type="zagerij"], .kaartje[data-type="groeve"]').count() === 0, 'bos en steengroeve staan niet in het bouwmenu');
  ok(await p.locator('.kaartje[data-type="hal"]:not(.dicht)').count() === 1 && await p.locator('.kaartje[data-type="huis"] .slot').count() === 1, 'eerst alleen de hal, de rest op slot');
  await p.click('.kaartje[data-type="hal"]'); await p.waitForTimeout(1500);
  s = await staat(); const hal = s.spel.gebouwen.find(g => g.type === 'hal'); ok(hal && hal.bouwTot - Date.now() > 100000, 'de hal bouwen duurt minuten');
  await p.evaluate(() => window.fjord.w.zetKijk(0, 1, 9, true)); await p.waitForTimeout(800); await foto('04-fase-grond');
  await p.evaluate(() => { const g = window.fjord.staat.spel.gebouwen.find(g => g.type === 'hal'); g.bouwVan = Date.now() - 60000; g.bouwTot = Date.now() + 60000; }); await p.waitForTimeout(800); await foto('04a-fase-geraamte');
  await p.evaluate(() => { const g = window.fjord.staat.spel.gebouwen.find(g => g.type === 'hal'); g.bouwVan = Date.now() - 110000; g.bouwTot = Date.now() + 10000; }); await p.waitForTimeout(800); await foto('04b-fase-steigers');
  await snelKlaar(); await p.waitForTimeout(3500); await foto('04c-hal-klaar');
  s = await staat(); ok(s.level.nu === 1 && s.level.level === 0, 'taak 1 af, nog in level 1 (' + s.level.nu + '/' + s.level.nodig + ')');
  await p.evaluate(() => window.fjord.w.zetKijk(0, 2, 30, true));
  await tik(2, 0); await p.waitForTimeout(500); await p.click('.kaartje[data-type="huis"]'); await snelKlaar(); await p.waitForTimeout(3500);
  s = await staat(); const bos = s.spel.gebouwen.find(g => g.type === 'zagerij'), gr = s.spel.gebouwen.find(g => g.type === 'groeve');
  const xz = (g) => [2 * g.q + g.r, Math.sqrt(3) * g.r];
  await tik(...xz(bos)); await p.waitForTimeout(500); await foto('04d-bos'); ok((await p.textContent('#opwaarderen')).includes('Werkman'), 'bos: werkman aanstellen');
  await p.click('#opwaarderen'); await p.waitForTimeout(400);
  await tik(...xz(gr)); await p.waitForTimeout(500); await p.click('#opwaarderen'); await p.waitForTimeout(400);
  s = await staat(); ok(s.spel.gebouwen.filter(g => g.niveau > 0 && ['zagerij', 'groeve'].includes(g.type)).length === 2, 'twee werklui aan het werk');
  await p.click('#levelPil'); await p.waitForTimeout(500); await foto('04e-takenlijst'); ok(await p.locator('.taak.af').count() >= 2, 'takenlijst met vinkjes'); await p.click('#levelOk');
  await p.waitForTimeout(3000); await foto('05-klaar');
  // eilandje in bezit nemen
  await p.evaluate(() => { window.fjord.staat.spel.grond = { hout: 900, steen: 600, zilver: 300 }; });
  await p.click('#naarZee'); await p.waitForTimeout(1500); await tik(-7.5, -1.5); await p.waitForTimeout(600); await foto('05b-eilandje');
  ok(await p.isVisible('#bezit'), 'eilandje: in bezit nemen'); await p.click('#bezit'); await p.waitForTimeout(1200); await foto('05c-in-bezit');
  s = await staat(); ok(s.spel.bezit?.e0, 'eilandje is van jou'); await p.click('#naarHuis'); await p.waitForTimeout(800);
  // door naar de eerste tocht
  await p.evaluate(() => { window.fjord.staat.spel.level = 1; window.fjord.staat.spel.grond = { hout: 2000, steen: 2000, zilver: 500 }; });
  // 2. gebouw openen (de hal)
  await p.click('#menuKnop'); await p.click('#menuVerder'); await tik(0, 0); await p.waitForTimeout(500); await foto('06-hal'); ok(await p.isVisible('#opwaarderen'), 'hal-blad met opwaardeerknop');
  await p.click('#bladDicht');
  // 3. schip kiezen
  // 4. zeekaart
  await p.click('#naarZee'); await p.waitForTimeout(1500); await foto('07-kaart');
  s = await staat(); ok(s.modus === 'kaart', 'op de zeekaart');
  const e = await p.evaluate(() => { const e = window.fjord.w; return null; });
  // tik op het eerste jarl-eiland
  await tik(9 * Math.cos(-0.6), 9 * Math.sin(-0.6) * 0.8); await p.waitForTimeout(700); await foto('08-eilandblad');
  ok(await p.isVisible('#plunder'), 'eilandblad met plunderknop');
  await p.click('#plunder'); await p.waitForTimeout(1500); await foto('09-strijd');
  s = await staat(); ok(s.modus === 'strijd', 'strijd begonnen');
  // landen: tik in zee voor het dichtstbijzijnde strand aan de camerakant
  const strand = s.strijd.stranden.sort((a, b) => b.z - a.z)[0];
  await tik(strand.x, strand.z + 2.5); await p.waitForTimeout(400); await tik(strand.x + 1, strand.z + 2.5);
  await p.waitForFunction(() => window.fjord.staat.strijd?.levend > 0, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(800); await foto('10-geland');
  s = await staat(); ok(s.strijd.levend > 0, 'krijgers aan land: ' + s.strijd.levend);
  // raaf naar de hal
  await tik(0, 0); await p.waitForTimeout(1500); await foto('11-raaf');
  // bliksem op de dichtstbijzijnde toren
  const toren = s.strijd.gebouwen.find(g => g.type === 'toren') || s.strijd.gebouwen[0];
  await p.click('.kracht[data-k="bliksem"]'); await tik(toren.x, toren.z); await p.waitForTimeout(250); await foto('12-bliksem');
  await p.waitForTimeout(2500); await foto('13a-strijd');
  await p.evaluate(() => window.fjord.w.zetKijk(0, 1.5, 11, true)); await p.waitForTimeout(1500); await foto('13b-dichtbij');
  await p.waitForTimeout(2500); await foto('13-strijd');
  s = await staat(); ok(s.strijd.verdedigers > 0, 'verdedigers kwamen naar buiten: ' + s.strijd.verdedigers);
  await p.waitForFunction(() => window.fjord.staat.strijd?.uitslag, null, { timeout: 400000 }).catch(() => {});
  await p.waitForTimeout(3200); await foto('14-uitslag');
  s = await staat(); ok(s.strijd?.uitslag, 'uitslag: ' + JSON.stringify(s.strijd?.uitslag));
  ok(await p.isVisible('#naarHuisNa'), 'knop naar huis');
  await p.click('#naarHuisNa'); await p.waitForTimeout(1200); await foto('15-thuis-na');
  s = await staat(); ok(s.modus === 'thuis', 'weer thuis'); const hout = s.spel.grond.hout;
  // 5. herladen: alles bewaard
  await p.reload(); await p.waitForFunction(() => window.fjord?.klaar, null, { timeout: 120000 });
  s = await staat(); ok(s.spel.grond.hout === hout && s.spel.tochten === 1, 'bewaard na herladen');
  // 6. menu en versie
  await p.click('#spelen'); await p.click('#menuKnop'); await p.waitForTimeout(300); await foto('16-menu');
  await p.click('#versieKnop2'); await p.waitForTimeout(300); await foto('17-wijzigingen'); await p.click('#tekstDicht'); await p.click('#menuVerder');
  console.log('fouten:', fouten.length ? fouten : 'geen'); if (fouten.length) process.exitCode = 1;
  await b.close();
})();
