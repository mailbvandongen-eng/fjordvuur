// Tests voor de spelregels (zonder browser): node tools/test.mjs
import { GEBOUWEN, AANTAL, KRIJGERS, eilandLijst, zichtbaar, kosten, hexNaarXZ, xzNaarHex, RICHTINGEN, sleutel, schepenVoor } from '../src/data.js';
import {
  maakEilandVorm, maakVijandEiland, nieuwSpel, magBouwen, bouw, opwaarderen, magOpwaarderen, klaarLigt, verzamel, halNiveau, smidseOp,
  strijdTegen, strijdThuis, speelStrijdDoor, naTocht, naWinter, winterAanvaller, opLand, THUIS_ZAAD, THUIS_STRAAL, Strijd, krijgersInSchip, voegToe, opslagMax,
} from '../src/regels.js';

let fout = 0, n = 0;
const ok = (v, wat) => { n++; if (!v) { fout++; console.log('FOUT:', wat); } };

// hex-rekenwerk
for (let q = -6; q <= 6; q++) for (let r = -6; r <= 6; r++) { const { x, z } = hexNaarXZ(q, r); const h = xzNaarHex(x + 0.3, z - 0.3); ok(h.q === q && h.r === r, `hex terug ${q},${r}`); }
for (const [dq, dr] of RICHTINGEN) { const { x, z } = hexNaarXZ(dq, dr); ok(Math.abs(Math.hypot(x, z) - 2) < 1e-9, 'buur op afstand 2'); }

// eilanden: vast, zonder losse stukjes, met stranden
const thuis = maakEilandVorm(THUIS_ZAAD, THUIS_STRAAL);
ok(thuis.land.size > 50 && thuis.binnen.length > 25, 'thuiseiland groot genoeg: ' + thuis.land.size);
ok(JSON.stringify([...maakEilandVorm(THUIS_ZAAD, THUIS_STRAAL).land.keys()]) === JSON.stringify([...thuis.land.keys()]), 'zelfde zaad, zelfde eiland');
for (const h of thuis.land.values()) ok(RICHTINGEN.filter(([dq, dr]) => thuis.land.has(sleutel(h.q + dq, h.r + dr))).length >= 3 || h.q === 0 && h.r === 0, 'geen spitse punten ' + h.q + ',' + h.r);
ok(opLand(thuis, 0, 0) && !opLand(thuis, 40, 40), 'opLand');

// begin: alle startgebouwen op binnenland, en er valt iets te bouwen
const spel = nieuwSpel(0);
for (const g of spel.gebouwen) ok(thuis.land.get(sleutel(g.q, g.r)) && !thuis.land.get(sleutel(g.q, g.r)).kust, 'startgebouw op binnenland: ' + g.type);
ok(Object.keys(AANTAL).some(t => t !== 'hal' && AANTAL[t][1] > spel.gebouwen.filter(g => g.type === t).length), 'bij het begin valt er iets te bouwen');
ok(spel.schepen.length === schepenVoor(1), 'schepen bij begin');

// bouwen
const vrij = thuis.binnen.find(h => !spel.gebouwen.some(g => g.q === h.q && g.r === h.r));
ok(magBouwen(spel, thuis, 'huis', vrij.q, vrij.r) === null, 'mag een huis bouwen');
ok(magBouwen(spel, thuis, 'huis', 0, 0) === 'plek', 'niet op de hal bouwen');
const kust = [...thuis.land.values()].find(h => h.kust); ok(magBouwen(spel, thuis, 'huis', kust.q, kust.r) === 'plek', 'niet op het strand bouwen');
ok(magBouwen(spel, thuis, 'smidse', vrij.q, vrij.r) === 'aantal', 'smidse pas bij hal 2');
const hout0 = spel.grond.hout; const r1 = bouw(spel, thuis, 'huis', vrij.q, vrij.r, 1000);
ok(r1.gebouw && spel.grond.hout === hout0 - kosten('huis', 1).hout, 'bouwen kost hout');
// opwaarderen: niet boven de hal
const zag = spel.gebouwen.find(g => g.type === 'zagerij');
spel.grond = { hout: 99999, steen: 99999, zilver: 99999 };
ok(magOpwaarderen(spel, zag) === 'hal', 'niet hoger dan de hal');
const hal = spel.gebouwen.find(g => g.type === 'hal');
ok(opwaarderen(spel, hal, 2000).ok && halNiveau(spel) === 2, 'hal naar 2');
ok(spel.schepen.length === schepenVoor(2), 'schepen bij hal 2');
ok(opwaarderen(spel, zag, 3000).ok && zag.niveau === 2, 'zagerij naar 2');
spel.grond = { hout: 10, steen: 10, zilver: 10 }; ok(magOpwaarderen(spel, hal) === 'geld', 'te weinig geld');

// grondstoffen: groeien met de tijd, met een maximum, en ophalen
const z = { type: 'zagerij', niveau: 1, sinds: 0, bouwTot: 0 };
ok(klaarLigt(z, 0) === 0 && klaarLigt(z, 60000) > 0, 'zagerij maakt hout');
ok(klaarLigt(z, 1e9) === klaarLigt(z, 2e9), 'opslag van een gebouw is begrensd');
const sp2 = nieuwSpel(0); const z2 = sp2.gebouwen.find(g => g.type === 'zagerij'); const voor = sp2.grond.hout;
const v = verzamel(sp2, z2, 10 * 60000); ok(v && sp2.grond.hout === voor + v.n && z2.sinds === 10 * 60000, 'ophalen');
voegToe(sp2, { hout: 1e9 }); ok(sp2.grond.hout === opslagMax(sp2).hout, 'opslag van de hal is begrensd');
// tijdens het bouwen maakt een gebouw niets
ok(klaarLigt({ type: 'zagerij', niveau: 1, sinds: 0, bouwTot: 60000 }, 60000) === 0, 'niets tijdens bouwen');

// smidse
const sp3 = nieuwSpel(0); sp3.grond = { hout: 1e5, steen: 1e5, zilver: 1e5 };
ok(smidseOp(sp3, 'berserker').fout === 'smidse', 'zonder smidse niet sterker');
sp3.gebouwen.push({ id: 's', type: 'smidse', niveau: 1, q: 9, r: 9, sinds: 0, bouwTot: 0 });
ok(smidseOp(sp3, 'berserker').ok && sp3.smidse.berserker === 1, 'smidse maakt sterker');
ok(smidseOp(sp3, 'berserker').fout === 'niveau', 'smidse-niveau begrenst');

// zeekaart
const eil = eilandLijst();
ok(eil.length === 16 && new Set(eil.map(e => e.id)).size === 16, '16 eilanden (10 jarls, 3 kloosters, 3 eilandjes)');
const zicht0 = zichtbaar(eil, {}); ok(zicht0.has('j0') && zicht0.has('j1') && !zicht0.has('j2') && zicht0.has('k0'), 'eerst twee jarls en een klooster');
ok(zichtbaar(eil, { j0: 1 }).has('j2'), 'na winst verschijnt de volgende');
for (const a of eil) for (const b of eil) if (a !== b) ok(Math.hypot(a.x - b.x, a.z - b.z) > 6.5, `eilanden niet over elkaar: ${a.id} ${b.id}`);
for (const e of eil) ok(Math.hypot(e.x, e.z) > (e.soort === 'leeg' ? 6 : 8), 'niet over het eigen eiland: ' + e.id);

// vijandelijke eilanden: hoofdgebouw in het midden, alles op binnenland, niets dubbel
for (const e of eil.filter(e => e.soort !== 'leeg')) {
  const d = maakVijandEiland(e);
  ok(d.gebouwen.filter(g => g.hoofd).length === 1, 'één hoofdgebouw ' + e.id);
  ok(new Set(d.gebouwen.map(g => g.q + ',' + g.r)).size === d.gebouwen.length, 'geen dubbele plekken ' + e.id);
  for (const g of d.gebouwen) ok(d.vorm.land.get(sleutel(g.q, g.r)) && !d.vorm.land.get(sleutel(g.q, g.r)).kust, `gebouw op binnenland ${e.id} ${g.type}`);
  for (const nat of d.natuur) ok(!d.gebouwen.some(g => g.q === nat.q && g.r === nat.r), 'geen boom in een gebouw');
  ok(d.vorm.land.size < 130, 'eiland niet te groot ' + e.id);
}
const sterker = eil.filter(e => e.soort === 'jarl').map(e => maakVijandEiland(e).gebouwen.filter(g => GEBOUWEN[g.type].verdediging && !g.hoofd).length);
ok(sterker.every((v, i) => i === 0 || v >= sterker[i - 1]), 'jarls worden steeds sterker: ' + sterker.join(','));

// de strijd
{
  const e = eil[0], d = maakVijandEiland(e), sp = nieuwSpel(0);
  const st = strijdTegen(sp, e, d);
  ok(st.schepen.length === 2 && st.schepen[0].aantal === krijgersInSchip(sp, 'berserker'), 'vloot klaar');
  ok(st.land(0, 0, 40) && !st.land(0, 0, 40), 'een schip landt maar één keer');
  for (let i = 0; i < 30; i++) st.stap(0.1);
  ok(st.krijgers.filter(k => k.kant === 'aanval').length === st.schepen[0].aantal, 'krijgers aan land');
  for (const k of st.krijgers) ok(opLand(d.vorm, k.x, k.z), 'krijgers staan op land');
  // raaf: krijgers gaan naar het gebouw
  const doel = st.gebouwen.find(g => !g.hoofd); st.stuurRaaf(doel.x, doel.z);
  ok(st.krijgers.filter(k => k.kant === 'aanval').every(k => k.doel === doel), 'raaf stuurt naar gebouw');
  // bliksem kost gunst en doet schade
  const g0 = st.gunst, hp0 = doel.hp; ok(st.kracht('bliksem', doel.x, doel.z) && st.gunst === g0 - 3 && doel.hp < hp0, 'bliksem');
  ok(st.krachtPrijs.bliksem === 4, 'bliksem wordt duurder');
  st.gunst = 0; ok(!st.kracht('mist', 0, 0), 'zonder gunst geen kracht');
  // hele strijd: krijgers blijven op land, de strijd eindigt
  const st2 = strijdTegen(sp, e, d); const u = speelStrijdDoor(st2);
  ok(u && u.gewonnen, 'eerste jarl is te verslaan met het begin-leger');
  for (const k of st2.krijgers) ok(opLand(d.vorm, k.x, k.z), 'nooit in het water');
  ok(st2.buit.hout > 0, 'buit van gevallen gebouwen');
  // hoofdgebouw valt: alles valt
  ok(st2.gebouwen.every(g => g.weg), 'na de hal valt alles');
}
// vastlopen: krijgers mogen nooit tot het einde vastzitten (alle eilanden, sterk leger)
for (const e of eil.filter(e => e.soort !== 'leeg')) {
  const d = maakVijandEiland(e), sp = nieuwSpel(0);
  sp.gebouwen.find(g => g.type === 'hal').niveau = 5; sp.schepen = ['berserker', 'schildmaagd', 'volva', 'bijlwerper'];
  for (const k in sp.smidse) sp.smidse[k] = 4; for (let i = 0; i < 6; i++) sp.gebouwen.push({ type: 'huis', q: 20, r: i, niveau: 1 });
  sp.gebouwen.push({ type: 'bron', niveau: 5, q: 20, r: 9 });
  const st = strijdTegen(sp, e, d); const u = speelStrijdDoor(st);
  ok(u.tijd < st.maxTijd - 1, `${e.id}: niet vastgelopen (${u.tijd.toFixed(0)} s)`);
  ok(u.gewonnen, `${e.id}: te verslaan met een volledig leger`);
}
// winter
{
  const sp = nieuwSpel(0);
  for (let i = 0; i < 3; i++) naTocht(sp, eil[0], true);
  ok(sp.seizoen === 'winter' && sp.tochten === 0, 'na drie tochten winter');
  const a = winterAanvaller(sp); ok(a.groepen.length >= 2, 'winteraanvaller heeft schepen');
  const st = strijdThuis(sp, thuis, a); ok(!st.aanval && st.gebouwen.length === sp.gebouwen.filter(g => !GEBOUWEN[g.type].natuur).length, 'verdediging op eigen eiland (bos en steengroeve zijn natuur, geen doelwit)');
  const u = speelStrijdDoor(st); ok(u, 'verdediging eindigt');
  ok(st.krachtPrijs.bliksem >= 3, 'bliksem in de winter');
  naWinter(sp, true); ok(sp.seizoen === 'zomer' && sp.winters === 1, 'na de winter weer zomer');
}

// levels
{
  const { LEVELS } = await import('../src/data.js');
  const { levelStand, levelGehaald, bijwerkenOud } = await import('../src/regels.js');
  const sp = nieuwSpel(0); ok(sp.level === 0 && !levelStand(sp).klaar, 'hoofdstuk 1 niet meteen klaar in een gevestigd dorp');
  const oud = { ...nieuwSpel(0) }; delete oud.level; delete oud.stats; delete oud.levelVersie; bijwerkenOud(oud); ok(oud.level === 0 && oud.stats.hout === 0 && oud.levelVersie === 3, 'oude opslag krijgt hoofdstukken');
  const oud2 = { ...nieuwSpel(0), level: 9, levelVersie: 2 }; bijwerkenOud(oud2); ok(oud2.level === 1, 'oud level 10 wordt hoofdstuk 2');
  for (const l of LEVELS) { ok(l.taken.length >= 3 && l.verhaal, 'hoofdstuk met taken: ' + l.naam); for (const t of l.taken) { const [a, b] = t.tel(sp); ok(Number.isFinite(a) && b > 0 && a <= b && t.doel.length < 45 && t.hint, 'taak telt: ' + t.doel); } }
  const st = levelStand(sp); ok(st.taken.length === LEVELS[0].taken.length && st.volgende, 'taken en volgende taak');
  ok(!levelGehaald(sp), 'hoofdstuk niet gehaald zolang er taken open staan');
  verzamel(sp, sp.gebouwen.find(g => g.type === 'zagerij'), 400 * 60000); ok(sp.stats.hout > 0, 'opgehaald hout telt');
}
// Bos en steengroeve zijn natuur (Bob 19-12-2026): niet te bouwen, komen vanzelf, geen doelwit, geen buit
{
  const { BOUWBAAR } = await import('../src/data.js');
  const { natuurAanvullen, magBouwen, buitSoorten, maakEilandVorm, halNiveau } = await import('../src/regels.js');
  ok(!BOUWBAAR.includes('zagerij') && !BOUWBAAR.includes('groeve'), 'bos en steengroeve staan niet in het bouwmenu');
  const sp = nieuwSpel(0), vorm = maakEilandVorm(THUIS_ZAAD, THUIS_STRAAL);
  ok(magBouwen(sp, vorm, 'zagerij', 3, 0) === 'natuur' && magBouwen(sp, vorm, 'groeve', 3, 0) === 'natuur', 'bos en steengroeve kun je niet bouwen');
  const erbij = natuurAanvullen(sp, vorm, 0);
  ok(sp.gebouwen.filter(g => g.type === 'zagerij').length === AANTAL.zagerij[1] && sp.gebouwen.filter(g => g.type === 'groeve').length === AANTAL.groeve[1], `natuur vanzelf aangevuld bij hal 1 (${erbij.length} erbij)`);
  const plekken = new Set(sp.gebouwen.map(g => g.q + ',' + g.r)); ok(plekken.size === sp.gebouwen.length && erbij.every(g => vorm.land.get(g.q + ',' + g.r) && !vorm.land.get(g.q + ',' + g.r).kust), 'nieuwe natuur op vrije binnentegels');
  ok(natuurAanvullen(sp, vorm, 0).length === 0, 'aanvullen nog eens: niets dubbel');
  sp.gebouwen.find(g => g.type === 'hal').niveau = 3; natuurAanvullen(sp, vorm, 0);
  ok(sp.gebouwen.filter(g => g.type === 'zagerij').length === AANTAL.zagerij[3], 'grotere hal: meer bos');
  ok(buitSoorten('zagerij').length === 0 && buitSoorten('groeve').length === 0 && buitSoorten('huis').includes('hout'), 'buit ligt in huizen en hal, niet in de natuur');
  const z = sp.gebouwen.find(g => g.type === 'zagerij'); sp.grond = { hout: 1e5, steen: 1e5, zilver: 1e5 }; for (let i = 0; i < 4; i++) sp.gebouwen.push({ id: 'hx' + i, type: 'huis', niveau: 1, q: 30, r: i, sinds: 0, bouwTot: 0 });
  ok(opwaarderen(sp, z, 5000).ok && z.bouwTot === 5000, 'bos verbeteren: meer werklui, geen bouwtijd');
  const e = eil.find(x => x.soort === 'jarl'), d = maakVijandEiland(e), st = strijdTegen(sp, e, d);
  ok(st.gebouwen.every(g => !GEBOUWEN[g.type].natuur) && d.gebouwen.some(g => GEBOUWEN[g.type].natuur), 'vijandelijk bos staat er wel, maar is geen doelwit');
}
// schatting en groepen
{
  const { schattingKlaar, haalSchatting } = await import('../src/regels.js');
  const sp = nieuwSpel(0); const j0 = eil[0];
  ok(!schattingKlaar(sp, j0), 'geen schatting zonder overwinning');
  naTocht(sp, j0, true); sp.schatting.j0 -= 2 * 3600000;
  const k = schattingKlaar(sp, j0); ok(k && k.hout > 0 && k.zilver > 0, 'verslagen jarl betaalt schatting');
  sp.schatting.j0 -= 100 * 3600000; ok(schattingKlaar(sp, j0).hout === schattingKlaar(sp, j0, Date.now() + 1e9).hout, 'schatting is begrensd');
  const h0 = sp.grond.hout; ok(haalSchatting(sp, j0) && sp.grond.hout > h0 && !haalSchatting(sp, j0), 'schatting ophalen');
  naTocht(sp, eil.find(e => e.soort === 'klooster'), true); ok(!sp.schatting.k0, 'kloosters betalen geen schatting');
  const d = maakVijandEiland(j0), st = strijdTegen(nieuwSpel(0), j0, d); st.land(0, 0, 40); st.land(1, 0, -40); for (let i = 0; i < 40; i++) st.stap(0.1);
  const doel = st.gebouwen.find(g => !g.hoofd); st.stuurRaaf(doel.x, doel.z, 1);
  ok(st.krijgers.filter(k => k.schip === 1).every(k => k.doel === doel) && st.krijgers.filter(k => k.schip === 0).every(k => k.doel !== doel || !k.punt), 'raaf stuurt alleen de gekozen groep');
}
// het nieuwe begin (Bob 20-12): leeg eiland, eerst hal, dan huis, dan werklui
{
  const { natuurAanvullen, werkluiVrij, levelStand, levelGehaald } = await import('../src/regels.js');
  const sp = nieuwSpel(0, { leeg: true }); natuurAanvullen(sp, thuis, 0);
  ok(!sp.gebouwen.some(g => !GEBOUWEN[g.type].natuur), 'leeg eiland: alleen bos en steen');
  ok(sp.gebouwen.some(g => g.type === 'zagerij') && sp.gebouwen.every(g => g.niveau === 0), 'bos en steen liggen er, zonder werklui');
  ok(klaarLigt(sp.gebouwen[0], 3600000) === 0, 'zonder werkman geen hout');
  const vrij = thuis.binnen.filter(h => !sp.gebouwen.some(g => g.q === h.q && g.r === h.r));
  ok(magBouwen(sp, thuis, 'huis', vrij[0].q, vrij[0].r) === 'hal', 'zonder hal niets anders bouwen');
  ok(levelStand(sp).volgende.doel === 'Bouw je mede-hal', 'eerste taak: de hal');
  ok(bouw(sp, thuis, 'hal', vrij[0].q, vrij[0].r, 0).gebouw, 'de hal kan van de bootvoorraad');
  ok(magBouwen(sp, thuis, 'hal', vrij[1].q, vrij[1].r) === 'aantal', 'maar één hal');
  sp.gebouwen.find(g => g.type === 'hal').bouwTot = 0; ok(levelStand(sp).taken[0].klaar && !levelStand(sp).klaar, 'eerste taak af, hoofdstuk nog niet');
  const bos = sp.gebouwen.find(g => g.type === 'zagerij');
  ok(magOpwaarderen(sp, bos) === 'werklui', 'zonder huis geen werkman voor het bos');
  ok(bouw(sp, thuis, 'huis', vrij[1].q, vrij[1].r, 0).gebouw && werkluiVrij(sp) === 2, 'een huis geeft twee werklui');
  ok(opwaarderen(sp, bos, 1000).ok && bos.niveau === 1 && werkluiVrij(sp) === 1, 'werkman naar het bos, gratis');
  ok(klaarLigt(bos, 1000 + 600000) > 0, 'nu komt er hout');
  const gr = sp.gebouwen.find(g => g.type === 'groeve'); ok(opwaarderen(sp, gr, 1000).ok && werkluiVrij(sp) === 0, 'werkman naar de groeve');
  const bos2 = sp.gebouwen.filter(g => g.type === 'zagerij')[1]; ok(magOpwaarderen(sp, bos2) === 'werklui', 'alle werklui aan het werk: eerst een huis erbij');
  // bouwen duurt echt (fases), en de eilandjes neem je in bezit
  const { bouwtijd } = await import('../src/data.js'); const { neemInBezit, magInBezit, schattingKlaar } = await import('../src/regels.js');
  ok(bouwtijd('huis') >= 40 && bouwtijd('hal') >= 120 && bouwtijd('hal', 3) > bouwtijd('hal'), 'bouwen kost echte tijd');
  const eiland = eil.find(e => e.id === 'e0'); ok(eilandLijst().filter(e => e.soort === 'leeg').length === 3 && zichtbaar(eil, {}).has('e2'), 'drie eilandjes, meteen te zien');
  sp.grond = { hout: 1e5, steen: 1e5, zilver: 1e5 };
  ok(neemInBezit(sp, eiland, 1).ok && sp.bezit.e0 === 1 && magInBezit(sp, eiland) === 'al', 'eilandje in bezit nemen');
  ok(schattingKlaar(sp, eiland, 3 * 3600000).hout > 0, 'eilandje levert hout');
  ok(!neemInBezit(sp, eil.find(e => e.id === 'j0')).ok, 'een jarl neem je niet zomaar in bezit');
}
console.log(`${n - fout}/${n} goed`); if (fout) process.exit(1);
