// Spelregels zonder beeld: eilanden maken, bouwen, grondstoffen, de strijd. Draait ook in node (tools/test.mjs).
import {
  LEVELS, bouwtijd as bouwtijdVan, VERDEDIGERS, GEBOUWEN, AANTAL, NATUUR, KRIJGERS, KRACHTEN, RICHTINGEN, MAX_NIVEAU, SMIDSE_GROEI, TOCHTEN_PER_ZOMER,
  hexNaarXZ, xzNaarHex, sleutel, hexAfstand, kosten, hpVan, schadeVan, opbrengst, OPSLAG_MIN, schepenVoor, ruimtePerSchip, startGunst, smidseKosten, buit, eilandLijst,
} from './data.js';

// ---------- toeval met zaad (zelfde zaad = zelfde eiland) ----------
export function toeval(zaad) {
  let a = zaad >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const ruis = (q, r, zaad) => { const s = Math.sin(q * 127.1 + r * 311.7 + zaad * 0.013) * 43758.5453; return s - Math.floor(s); };
function zachteRuis(q, r, zaad) { // een beetje gladder: gemiddelde met de buren
  let t = ruis(q, r, zaad) * 2, n = 2; for (const [dq, dr] of RICHTINGEN) { t += ruis(q + dq, r + dr, zaad); n++; } return t / n;
}

// ---------- eilandvorm ----------
// Geeft { land: Map(sleutel → {q,r,kust:bool,rand:[6 bools water]}), binnen: [...] }
export function maakEilandVorm(zaad, straal) {
  const land = new Map();
  for (let q = -straal - 2; q <= straal + 2; q++) for (let r = -straal - 2; r <= straal + 2; r++) {
    const d = hexAfstand({ q, r }, { q: 0, r: 0 });
    const golf = (zachteRuis(q, r, zaad) - 0.5) * 3.2;
    if (d <= 1 || d + golf < straal) land.set(sleutel(q, r), { q, r });
  }
  // gaten dichten en losse eilandjes weghalen (alleen wat aan het midden vastzit)
  for (let k = 0; k < 2; k++) for (let q = -straal - 2; q <= straal + 2; q++) for (let r = -straal - 2; r <= straal + 2; r++) {
    if (land.has(sleutel(q, r))) continue;
    const n = RICHTINGEN.filter(([dq, dr]) => land.has(sleutel(q + dq, r + dr))).length;
    if (n >= 5) land.set(sleutel(q, r), { q, r });
  }
  const vast = new Set(['0,0']), rij = [{ q: 0, r: 0 }];
  while (rij.length) { const h = rij.pop(); for (const [dq, dr] of RICHTINGEN) { const s = sleutel(h.q + dq, h.r + dr); if (land.has(s) && !vast.has(s)) { vast.add(s); rij.push(land.get(s)); } } }
  for (const s of [...land.keys()]) if (!vast.has(s)) land.delete(s);
  // spitse punten weg: een landtegel met maar één of twee landburen wordt water
  for (let k = 0; k < 2; k++) for (const [s, h] of [...land]) { const n = RICHTINGEN.filter(([dq, dr]) => land.has(sleutel(h.q + dq, h.r + dr))).length; if (n <= 2 && s !== '0,0') land.delete(s); }
  for (const h of land.values()) {
    h.rand = RICHTINGEN.map(([dq, dr]) => !land.has(sleutel(h.q + dq, h.r + dr)));
    h.kust = h.rand.some(Boolean);
    Object.assign(h, hexNaarXZ(h.q, h.r));
  }
  return { land, binnen: [...land.values()].filter(h => !h.kust) };
}
export const opLand = (vorm, x, z) => { const h = xzNaarHex(x, z); return vorm.land.has(sleutel(h.q, h.r)); };

// ---------- vijandelijk eiland ----------
export function maakVijandEiland(eiland) {
  const rnd = toeval(eiland.zaad), s = eiland.sterkte;
  if (eiland.soort === 'leeg') { // onbewoond eilandje: alleen bos en rotsen
    const vorm = maakEilandVorm(eiland.zaad, 2); const natuur = vorm.binnen.filter(h => h.q || h.r).map((h, i) => ({ q: h.q, r: h.r, soort: i % 3 === 2 ? 'rock_single_A' : i % 2 ? 'trees_A_medium' : 'trees_B_medium', draai: i % 6 }));
    return { vorm, gebouwen: [], natuur, halNiveau: 0 };
  }
  const straal = eiland.soort === 'klooster' ? 4 : Math.min(6, 4 + Math.floor(s / 3));
  const vorm = maakEilandVorm(eiland.zaad, straal);
  const vrij = vorm.binnen.filter(h => h.q !== 0 || h.r !== 0);
  const gebouwen = []; const bezet = new Set(['0,0']);
  const plaats = (type, niveau, voorkeur) => {
    // voorkeur: 'midden' dicht bij de hal, 'rand' verder weg
    const kandidaten = vrij.filter(h => !bezet.has(sleutel(h.q, h.r)));
    if (!kandidaten.length) return;
    kandidaten.sort((a, b) => (hexAfstand(a, { q: 0, r: 0 }) - hexAfstand(b, { q: 0, r: 0 })) * (voorkeur === 'rand' ? -1 : 1) + (rnd() - 0.5) * 3);
    const h = kandidaten[0]; bezet.add(sleutel(h.q, h.r));
    // buren een beetje vrijlaten zodat krijgers ertussen kunnen
    if (rnd() < 0.5) for (const [dq, dr] of RICHTINGEN) if (rnd() < 0.25) bezet.add(sleutel(h.q + dq, h.r + dr));
    gebouwen.push({ type, niveau: Math.max(1, Math.min(MAX_NIVEAU, niveau)), q: h.q, r: h.r });
  };
  const hn = eiland.soort === 'klooster' ? 1 : Math.min(MAX_NIVEAU, 1 + Math.floor((s - 1) / 2));
  if (eiland.soort === 'klooster') {
    gebouwen.push({ type: 'klooster', niveau: 1 + Math.floor(s / 4), q: 0, r: 0, hoofd: true });
    for (let i = 0; i < 2 + Math.floor(s / 3); i++) plaats('huis', 1, 'midden');
    plaats('molen', 1, 'rand'); plaats('markt', 1 + Math.floor(s / 5), 'midden');
    for (let i = 0; i < Math.floor(s / 3); i++) plaats('toren', 1 + Math.floor(s / 4), 'rand');
  } else {
    gebouwen.push({ type: 'hal', niveau: hn, q: 0, r: 0, hoofd: true });
    const tl = 1 + Math.floor((s - 1) / 3);
    const torens = 1 + Math.floor(s * 0.38), werpen = Math.floor((s - 1) / 3), wachten = Math.floor((s - 3) / 4);
    for (let i = 0; i < wachten; i++) plaats('wacht', tl, 'midden');
    for (let i = 0; i < werpen; i++) plaats('werp', tl, 'midden');
    for (let i = 0; i < torens; i++) plaats('toren', tl, 'rand');
    // bos en steengroeve zijn natuur (geen doelwit); de opbrengst ligt in een voorraadhuis ernaast, dat wel geplunderd wordt
    for (let i = 0; i < 1 + Math.floor(s / 3); i++) { plaats('zagerij', tl, 'rand'); plaats('huis', tl, 'rand'); }
    for (let i = 0; i < 1 + Math.floor(s / 4); i++) { plaats('groeve', tl, 'rand'); plaats('huis', tl, 'rand'); }
    if (s >= 2) plaats('markt', tl, 'midden');
    for (let i = 0; i < 2 + Math.floor(s / 2); i++) plaats('huis', tl, 'rand');
    if (s >= 4) plaats('smidse', tl, 'midden');
    if (s >= 3) plaats('molen', 1, 'rand');
  }
  const natuur = maakNatuur(vorm, bezet, rnd);
  return { vorm, gebouwen, natuur, halNiveau: hn };
}
// Bomen en rotsen op lege binnentegels (alleen voor het beeld)
export function maakNatuur(vorm, bezet, rnd) {
  const n = [];
  for (const h of vorm.binnen) {
    const s = sleutel(h.q, h.r); if (bezet.has(s)) continue;
    const v = rnd();
    if (v < 0.22) n.push({ q: h.q, r: h.r, soort: rnd() < 0.5 ? 'trees_A_medium' : 'trees_B_medium', draai: Math.floor(rnd() * 6) });
    else if (v < 0.3) n.push({ q: h.q, r: h.r, soort: 'tree_single_' + (rnd() < 0.5 ? 'A' : 'B'), draai: Math.floor(rnd() * 6) });
    else if (v < 0.35) n.push({ q: h.q, r: h.r, soort: 'rock_single_' + ['A', 'C', 'E'][Math.floor(rnd() * 3)], draai: Math.floor(rnd() * 6) });
  }
  return n;
}

// ---------- eigen eiland: begin, bouwen, grondstoffen ----------
export const THUIS_ZAAD = 4242, THUIS_STRAAL = 5;
// leeg = het echte begin (Bob 20-12): een leeg eiland, alleen je schepen, bos en steen. Zonder leeg: een gevestigd dorp (tests).
export function nieuwSpel(nu = Date.now(), { leeg = false } = {}) {
  const g = (type, q, r, niveau = 1) => ({ id: type + q + '_' + r, type, niveau, q, r, sinds: nu, bouwTot: 0 });
  if (leeg) return {
    versie: 1, levelVersie: 3, bezit: {}, grond: { hout: 350, steen: 200, zilver: 100 }, gebouwen: [],
    schepen: ['berserker', 'berserker'], smidse: { berserker: 0, schildmaagd: 0, bijlwerper: 0, volva: 0 },
    verslagen: {}, tochten: 0, seizoen: 'zomer', winters: 0, gemaakt: nu, schatting: {}, level: 0, stats: { hout: 0, steen: 0, zilver: 0, winterGehouden: 0 },
  };
  return { levelVersie: 3, bezit: {},
    versie: 1, grond: { hout: 400, steen: 300, zilver: 120 },
    gebouwen: [g('hal', 0, 0), g('zagerij', 2, -1), g('groeve', -2, 1), g('toren', 1, 1), g('huis', -1, -1)],
    schepen: ['berserker', 'berserker'], smidse: { berserker: 0, schildmaagd: 0, bijlwerper: 0, volva: 0 },
    verslagen: {}, tochten: 0, seizoen: 'zomer', winters: 0, gemaakt: nu, schatting: {}, level: 0, stats: { hout: 0, steen: 0, zilver: 0, winterGehouden: 0 },
  };
}
export const halNiveau = (spel) => spel.gebouwen.find(g => g.type === 'hal')?.niveau || 1;
export const aantalVan = (spel, type) => spel.gebouwen.filter(g => g.type === type).length;
export const kanBetalen = (spel, k) => Object.entries(k).every(([g, v]) => (spel.grond[g] || 0) >= v);
export const betaal = (spel, k) => { for (const [g, v] of Object.entries(k)) spel.grond[g] -= v; };
export const opslagMax = (spel) => { // hoeveel past er in je opslag (de hal bepaalt het)
  const h = halNiveau(spel); return { hout: 1500 * h * h, steen: 1500 * h * h, zilver: 900 * h * h };
};
export function voegToe(spel, erbij) {
  const max = opslagMax(spel); const echt = {};
  for (const [g, v] of Object.entries(erbij)) { const voor = spel.grond[g]; spel.grond[g] = Math.min(max[g], voor + Math.round(v)); echt[g] = spel.grond[g] - voor; }
  return echt;
}
// Mag hier gebouwd worden?
export function magBouwen(spel, vorm, type, q, r) {
  if (type === 'hal' ? heeftHal(spel) : !heeftHal(spel)) return type === 'hal' ? 'aantal' : 'hal'; // eerst de hal
  if (GEBOUWEN[type]?.natuur) return 'natuur';
  const h = vorm.land.get(sleutel(q, r)); if (!h || h.kust) return 'plek';
  if (spel.gebouwen.some(g => g.q === q && g.r === r)) return 'plek';
  if (aantalVan(spel, type) >= (AANTAL[type]?.[halNiveau(spel)] ?? 0)) return 'aantal';
  if (!kanBetalen(spel, kosten(type, 1))) return 'geld';
  return null;
}
// Bos en steengroeve komen vanzelf: per niveau van de mede-hal liggen er zoveel als AANTAL zegt.
// Nieuwe plekken op een vrije binnentegel, liefst aan de rand van het dorp. Vast zaad: steeds dezelfde plekken.
export function natuurAanvullen(spel, vorm, nu = Date.now()) {
  const erbij = [], h = halNiveau(spel), rnd = toeval(THUIS_ZAAD + 17);
  const bezet = new Set(spel.gebouwen.map(g => sleutel(g.q, g.r)));
  const vrij = vorm.binnen.filter(t => !bezet.has(sleutel(t.q, t.r)) && hexAfstand(t, { q: 0, r: 0 }) >= 2)
    .map(t => ({ t, v: hexAfstand(t, { q: 0, r: 0 }) + rnd() * 1.5 })).sort((a, b) => b.v - a.v).map(x => x.t);
  for (const type of NATUUR) while (aantalVan(spel, type) < (AANTAL[type]?.[h] ?? 0) && vrij.length) {
    const t = vrij.shift();
    const g = { id: type + t.q + '_' + t.r, type, niveau: 0, q: t.q, r: t.r, sinds: nu, bouwTot: 0 }; // nog geen werkman: levert niets
    spel.gebouwen.push(g); erbij.push(g);
  }
  return erbij;
}
export function bouw(spel, vorm, type, q, r, nu = Date.now(), bouwtijd = bouwtijdVan(type, 1)) {
  const fout = magBouwen(spel, vorm, type, q, r); if (fout) return { fout };
  betaal(spel, kosten(type, 1));
  const g = { id: type + q + '_' + r + '_' + nu, type, niveau: 1, q, r, sinds: nu, bouwVan: nu, bouwTot: nu + bouwtijd * 1000, nieuw: true };
  spel.gebouwen.push(g); return { gebouw: g };
}
export const heeftHal = (spel) => spel.gebouwen.some(g => g.type === 'hal');
// Werklui: elk woonhuis geeft er twee. Elk niveau van een bos of steengroeve kost één werkman.
export const werklui = (spel) => 2 * aantalVan(spel, 'huis');
export const werkluiBezet = (spel) => spel.gebouwen.filter(g => GEBOUWEN[g.type].natuur).reduce((s, g) => s + g.niveau, 0);
export const werkluiVrij = (spel) => werklui(spel) - werkluiBezet(spel);
export function magOpwaarderen(spel, g) {
  if (g.niveau >= MAX_NIVEAU) return 'max';
  if (GEBOUWEN[g.type].natuur && werkluiVrij(spel) <= 0) return 'werklui';
  if (g.type !== 'hal' && g.niveau >= halNiveau(spel) && !(GEBOUWEN[g.type].natuur && g.niveau === 0)) return 'hal';
  if (!kanBetalen(spel, kosten(g.type, g.niveau + 1))) return 'geld';
  return null;
}
export function opwaarderen(spel, g, nu = Date.now(), bouwtijd = bouwtijdVan(g.type, g.niveau + 1)) {
  const fout = magOpwaarderen(spel, g); if (fout) return { fout };
  verzamel(spel, g, nu); // eerst ophalen wat er klaar ligt
  betaal(spel, kosten(g.type, g.niveau + 1)); if (g.niveau === 0) g.sinds = nu; g.niveau++; g.bouwVan = nu; g.nieuw = false; g.bouwTot = nu + (GEBOUWEN[g.type].natuur ? 0 : bouwtijd * 1000); // natuur: meer werklui, geen steigers
  if (g.type === 'hal') { while (spel.schepen.length < schepenVoor(g.niveau)) spel.schepen.push('berserker'); }
  return { ok: true };
}
// Wat ligt er klaar bij een grondstofgebouw?
export function klaarLigt(g, nu = Date.now()) {
  const soort = GEBOUWEN[g.type].maakt; if (!soort || !g.niveau) return 0;
  const vanaf = Math.max(g.sinds, g.bouwTot || 0);
  const min = Math.max(0, (nu - vanaf) / 60000);
  return Math.floor(Math.min(min, OPSLAG_MIN) * opbrengst(g.niveau));
}
export function verzamel(spel, g, nu = Date.now()) {
  const soort = GEBOUWEN[g.type].maakt; if (!soort) return null;
  const n = klaarLigt(g, nu); g.sinds = nu; if (!n) return null;
  const echt = voegToe(spel, { [soort]: n }); (spel.stats ||= {})[soort] = (spel.stats[soort] || 0) + echt[soort]; return { soort, n: echt[soort] };
}
export const ruimte = (spel) => ruimtePerSchip(aantalVan(spel, 'huis'));
export const krijgersInSchip = (spel, soort) => Math.max(1, Math.floor(ruimte(spel) / KRIJGERS[soort].plek));
export function smidseOp(spel, soort) {
  const n = spel.smidse[soort] || 0, s = spel.gebouwen.find(g => g.type === 'smidse');
  if (!s) return { fout: 'smidse' }; if (n >= s.niveau) return { fout: 'niveau' };
  const k = smidseKosten(n); if (!kanBetalen(spel, k)) return { fout: 'geld' };
  betaal(spel, k); spel.smidse[soort] = n + 1; return { ok: true };
}
export const soortenOpen = (spel) => Object.keys(KRIJGERS).filter(k => KRIJGERS[k].vanaf <= halNiveau(spel));

// Na een tocht of verdediging: seizoen bijhouden
export function naTocht(spel, eiland, gewonnen) {
  if (gewonnen) { if (!spel.verslagen[eiland.id] && eiland.soort === 'jarl') (spel.schatting ||= {})[eiland.id] = Date.now(); spel.verslagen[eiland.id] = (spel.verslagen[eiland.id] || 0) + 1; }
  spel.tochten++;
  if (spel.tochten >= TOCHTEN_PER_ZOMER) { spel.seizoen = 'winter'; spel.tochten = 0; }
}
export function naWinter(spel, gehouden) {
  spel.seizoen = 'zomer'; spel.winters++; if (gehouden) { spel.stats ||= {}; spel.stats.winterGehouden = (spel.stats.winterGehouden || 0) + 1; }
  return gehouden;
}
// Wie valt je aan in de winter? Een jarl die iets sterker is dan wat je al verslagen hebt.
export function winterAanvaller(spel) {
  const jarls = eilandLijst().filter(e => e.soort === 'jarl');
  const n = jarls.filter(e => spel.verslagen[e.id]).length;
  const j = jarls[Math.min(jarls.length - 1, n)];
  const sterkte = 1 + spel.winters * 0.8 + n * 0.9;
  const soorten = ['berserker', 'berserker', 'schildmaagd', 'bijlwerper', 'berserker', 'volva'];
  const aantal = Math.round(5 + sterkte * 2.2);
  const groepen = [];
  for (let i = 0; i < Math.min(4, 2 + Math.floor(sterkte / 2)); i++) groepen.push({ soort: soorten[i % soorten.length], aantal: Math.ceil(aantal / 3), niveau: Math.floor(sterkte / 2.5) });
  return { naam: j.naam, groepen, buitVerlies: 0.25 };
}

// ---------- de strijd ----------
// Waar ligt buit? Bij gebouwen die iets maken of bewaren; natuur (bos, steengroeve) levert geen buit bij het plunderen.
export const buitSoorten = (type) => { const d = GEBOUWEN[type]; if (d.natuur) return []; return [...new Set([...(d.bewaart || []), ...(d.maakt ? [d.maakt] : [])])]; };
// Eén klasse voor aanvallen (jij landt op hun eiland) en verdedigen (zij landen op het jouwe).
let volgId = 1;
export class Strijd {
  // opties: { vorm, gebouwen:[{type,niveau,q,r,hoofd}], schepen:[{soort,aantal,niveau}], gunst, aanval:true|false, zaad }
  constructor({ vorm, gebouwen, schepen, gunst = 8, aanval = true, zaad = 1, maxTijd = 180 }) {
    this.vorm = vorm; this.aanval = aanval; this.rnd = toeval(zaad); this.maxTijd = maxTijd;
    this.gebouwen = gebouwen.filter(g => !GEBOUWEN[g.type].natuur).map(g => { // bos en steengroeve zijn natuur: geen doelwit
      const { x, z } = hexNaarXZ(g.q, g.r), d = GEBOUWEN[g.type];
      return { ...g, id: volgId++, beeldId: g.beeldId ?? g.id, x, z, hp: hpVan(g.type, g.niveau), max: hpVan(g.type, g.niveau), straal: d.straal, def: d.verdediging, wacht: 0.5 + this.rnd(), doel: null, weg: false };
    });
    this.schepen = schepen.map((s, i) => ({ i, ...s, geland: false, onderweg: false }));
    this.krijgers = []; this.projectielen = []; this.zones = [];
    this.gunst = gunst; this.krachtPrijs = Object.fromEntries(Object.entries(KRACHTEN).map(([k, v]) => [k, v.prijs]));
    this.tijd = 0; this.uitslag = null; this.raaf = null; this.ev = []; this.gevallen = 0; this.buit = { hout: 0, steen: 0, zilver: 0 };
    // stranden: kusttegels met water aan de zeekant
    this.stranden = [...vorm.land.values()].filter(h => h.kust);
    // verdedigers: komen naar buiten als er aanvallers dichtbij komen (Bob 19-12: er moet weerstand zijn)
    this.verdNiveau = Math.max(0, Math.round((this.hoofd?.niveau || 1) - 1));
    for (const g of this.gebouwen) g.verdedigers = VERDEDIGERS[g.type]?.(this.hoofd?.niveau || 1) || [];
  }
  roepVerdedigers(g) {
    if (!g.verdedigers.length || g.weg && !g.hoofd) return;
    const lijst = g.verdedigers; g.verdedigers = [];
    lijst.forEach((soort, n) => {
      const d = KRIJGERS[soort], f = Math.pow(SMIDSE_GROEI, this.verdNiveau) * 0.7, a = this.rnd() * Math.PI * 2;
      const k = { id: volgId++, soort, kant: 'verdediging', thuis: g, x: g.x + Math.cos(a) * (g.straal + 0.25), z: g.z + Math.sin(a) * (g.straal + 0.25),
        hp: d.hp * f, max: d.hp * f, schade: d.schade * f, wacht: 0.2 + n * 0.35, doel: null, punt: null, weg: false, kijk: a, actie: 'staat', vast: 0 };
      this.krijgers.push(k); this.ev.push({ t: 'krijger', k, uit: g.id });
    });
    this.ev.push({ t: 'alarm', id: g.id, x: g.x, z: g.z });
  }
  get hoofd() { return this.gebouwen.find(g => g.hoofd || g.type === 'hal'); }
  // Een schip landt op het dichtstbijzijnde strand bij (x, z)
  landPlek(x, z) {
    let best = null, bd = 1e9;
    for (const h of this.stranden) { const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; best = h; } }
    if (!best) return null;
    // de zeekant: gemiddelde van de waterrichtingen
    let wx = 0, wz = 0; best.rand.forEach((w, k) => { if (w) { wx += Math.cos(k * Math.PI / 3); wz += Math.sin(k * Math.PI / 3); } });
    const l = Math.hypot(wx, wz) || 1; wx /= l; wz /= l;
    return { x: best.x + wx * 0.35, z: best.z + wz * 0.35, zeeX: wx, zeeZ: wz, hex: best };
  }
  land(i, x, z) {
    const s = this.schepen[i]; if (!s || s.geland || s.onderweg || this.uitslag) return null;
    const p = this.landPlek(x, z); if (!p) return null;
    s.onderweg = true; s.plek = p; s.aankomst = this.tijd + 2.4;
    this.ev.push({ t: 'vaart', schip: i, ...p, aanval: this.aanval });
    return p;
  }
  volgendSchip() { return this.schepen.find(s => !s.geland && !s.onderweg); }
  stuurRaaf(x, z, groep = -1) {
    if (this.uitslag) return;
    const g = this.gebouwOp(x, z, 0.6);
    this.raaf = { x: g ? g.x : x, z: g ? g.z : z, doel: g || null, tot: this.tijd + 12 };
    for (const k of this.krijgers) if (!k.weg && k.kant === 'aanval' && (groep < 0 || k.schip === groep)) { k.doel = g || null; k.punt = g ? null : { x, z }; k.vast = 0; }
    this.ev.push({ t: 'raaf', x: this.raaf.x, z: this.raaf.z, gebouw: g?.id });
  }
  gebouwOp(x, z, marge = 0) {
    let best = null, bd = 1e9;
    for (const g of this.gebouwen) if (!g.weg) { const d = Math.hypot(g.x - x, g.z - z) - g.straal - marge; if (d < 0 && d < bd) { bd = d; best = g; } }
    return best;
  }
  kracht(naam, x, z) {
    const k = KRACHTEN[naam], prijs = this.krachtPrijs[naam];
    if (this.uitslag || this.gunst < prijs) return false;
    this.gunst -= prijs; this.krachtPrijs[naam] += k.erbij;
    if (naam === 'bliksem') {
      if (this.aanval) { for (const g of this.gebouwen) if (!g.weg && Math.hypot(g.x - x, g.z - z) < k.straal + g.straal) this.raak(g, k.schade); }
      const vijand = this.aanval ? 'verdediging' : 'aanval';
      for (const kr of this.krijgers) if (!kr.weg && kr.kant === vijand && Math.hypot(kr.x - x, kr.z - z) < k.straal + 0.3) this.raakKrijger(kr, k.schade);
    } else this.zones.push({ soort: naam, x, z, straal: k.straal, tot: this.tijd + k.duur });
    this.ev.push({ t: 'kracht', naam, x, z, straal: k.straal });
    return true;
  }
  raak(g, schade) {
    if (g.weg) return; g.hp -= schade; if (g.verdedigers.length) this.roepVerdedigers(g); this.ev.push({ t: 'raakG', id: g.id, hp: g.hp / g.max });
    if (g.hp <= 0) this.valt(g);
  }
  valt(g) {
    if (g.weg) return; g.weg = true; g.hp = 0; this.gevallen++;
    if (this.aanval) this.gunst += 1;
    if (this.aanval && this.buitPerGebouw) for (const soort of buitSoorten(g.type)) { const n = this.buitPerGebouw[soort]; if (!n) continue; this.buit[soort] += n; this.ev.push({ t: 'buit', soort, n, x: g.x, z: g.z }); }
    this.ev.push({ t: 'valt', id: g.id, x: g.x, z: g.z });
    if (g === this.hoofd || g.hoofd) {
      // het hoofdgebouw valt: alles valt
      for (const o of this.gebouwen) if (!o.weg) { o.weg = true; o.hp = 0; this.ev.push({ t: 'valt', id: o.id, x: o.x, z: o.z, later: 0.3 + this.rnd() * 1.2 }); }
      this.einde(this.aanval);
    }
  }
  raakKrijger(k, schade) {
    if (k.weg) return; k.hp -= schade; this.ev.push({ t: 'raakK', id: k.id, hp: k.hp / k.max });
    if (k.hp <= 0) { k.weg = true; this.ev.push({ t: 'sterft', id: k.id }); }
  }
  einde(aanvalWint) {
    if (this.uitslag) return;
    this.uitslag = { gewonnen: this.aanval ? aanvalWint : !aanvalWint, tijd: this.tijd };
    this.ev.push({ t: 'einde', ...this.uitslag });
  }
  zetKrijgers(s) {
    const d = KRIJGERS[s.soort], f = Math.pow(SMIDSE_GROEI, s.niveau || 0), p = s.plek;
    for (let n = 0; n < s.aantal; n++) {
      const a = (n / s.aantal) * Math.PI * 2, rr = 0.25 + 0.18 * (n % 3);
      const k = { id: volgId++, soort: s.soort, kant: 'aanval', x: p.x - p.zeeX * 0.6 + Math.cos(a) * rr, z: p.z - p.zeeZ * 0.6 + Math.sin(a) * rr,
        hp: d.hp * f, max: d.hp * f, schade: d.schade * f, wacht: 0.3 + n * 0.12, doel: null, punt: null, weg: false, kijk: Math.atan2(-p.zeeX, -p.zeeZ), actie: 'staat', vast: 0, schip: s.i };
      this.krijgers.push(k); this.ev.push({ t: 'krijger', k, schip: s.i });
    }
  }
  inMist(x, z) { return this.zones.some(zo => zo.soort === 'mist' && Math.hypot(zo.x - x, zo.z - z) < zo.straal); }
  kiesDoel(k) {
    const d = KRIJGERS[k.soort]; let best = null, bd = 1e9;
    const bron = k.punt || k;
    const alleenVerd = d.voorkeur === 'verdediging' && this.gebouwen.some(g => !g.weg && g.def);
    for (const g of this.gebouwen) {
      if (g.weg) continue; if (alleenVerd && !g.def) continue;
      const dd = Math.hypot(g.x - bron.x, g.z - bron.z) - g.straal; if (dd < bd) { bd = dd; best = g; }
    }
    return best;
  }
  // Eén stap van de wereld (dt seconden)
  stap(dt) {
    if (this.uitslag && this.tijd > this.uitslag.tijd + 4) return;
    this.tijd += dt;
    // schepen komen aan
    for (const s of this.schepen) if (s.onderweg && !s.geland && this.tijd >= s.aankomst) { s.geland = true; s.onderweg = false; this.zetKrijgers(s); this.ev.push({ t: 'geland', schip: s.i }); }
    if (this.raaf && this.tijd > this.raaf.tot) this.raaf = null;
    this.zones = this.zones.filter(z => z.tot > this.tijd);
    // heling
    for (const zo of this.zones) if (zo.soort === 'heling') for (const k of this.krijgers) if (!k.weg && k.kant === 'aanval' && Math.hypot(k.x - zo.x, k.z - zo.z) < zo.straal) k.hp = Math.min(k.max, k.hp + KRACHTEN.heling.perSec * dt);
    if (!this.uitslag) { this.stapKrijgers(dt); this.stapVerdediging(dt); }
    this.stapProjectielen(dt);
    // einde?
    if (!this.uitslag) {
      const levend = this.krijgers.some(k => !k.weg && k.kant === 'aanval'), nogSchepen = this.schepen.some(s => !s.geland);
      if (!levend && !nogSchepen) this.einde(false);
      else if (this.tijd >= this.maxTijd) this.einde(false);
    }
  }
  // dichtstbijzijnde vijandelijke krijger
  vijandBij(k, max) {
    let best = null, bd = max;
    for (const o of this.krijgers) { if (o.weg || o.kant === k.kant || o.wacht > 0) continue; const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  slaKrijger(k, o, d) {
    const dx = o.x - k.x, dz = o.z - k.z, afst = Math.hypot(dx, dz);
    k.kijk = Math.atan2(dx, dz); k.actie = 'slaat'; k.klok = (k.klok || 0);
    if (k.klok > 0) return;
    k.klok = d.tussen;
    if (d.bereik > 1) {
      const vlucht = Math.max(0.25, afst / (d.werp ? 9 : 7));
      this.projectielen.push({ soort: d.werp ? 'bijl' : 'vuurbal', doel: o, x: o.x, z: o.z, tot: this.tijd + vlucht, duur: vlucht, schade: k.schade, plons: d.plons, opKrijger: true, kant: k.kant });
      this.ev.push({ t: 'werpt', id: k.id, soort: d.werp ? 'bijl' : 'vuurbal', vlucht, naar: { x: o.x, z: o.z } });
    } else { this.raakKrijger(o, k.schade); this.ev.push({ t: 'slaat', id: k.id, krijger: o.id }); }
  }
  stapKrijgers(dt) {
    const levend = this.krijgers.filter(k => !k.weg);
    // aanvallers in de buurt van een huis, de hal of een wachthuis: de verdedigers komen naar buiten
    for (const g of this.gebouwen) if (!g.weg && g.verdedigers.length) for (const k of levend) if (k.kant === 'aanval' && k.wacht <= 0 && Math.hypot(k.x - g.x, k.z - g.z) < 5.5) { this.roepVerdedigers(g); break; }
    for (const k of levend) {
      const d = KRIJGERS[k.soort];
      if (k.wacht > 0) { k.wacht -= dt; continue; }
      if (k.klok > 0) k.klok -= dt;
      // verdedigers: op de dichtstbijzijnde aanvaller af, anders terug naar huis
      if (k.kant === 'verdediging') {
        const o = this.vijandBij(k, 40);
        if (!o) { const h = k.thuis, dx = h.x - k.x, dz = h.z - k.z, l = Math.hypot(dx, dz); if (l > h.straal + 0.6) this.loop(k, dx / l, dz / l, d.snel * 0.8, dt, levend); else k.actie = 'staat'; continue; }
        const dx = o.x - k.x, dz = o.z - k.z, l = Math.hypot(dx, dz);
        if (l > Math.max(0.42, d.bereik)) { this.loop(k, dx / l, dz / l, d.snel, dt, levend, o); continue; }
        this.slaKrijger(k, o, d); continue;
      }
      // aanvallers: een verdediger vlakbij gaat voor (behalve als de raaf ze ergens heen stuurt)
      if (!k.punt) {
        const o = this.vijandBij(k, d.bereik > 1 ? d.bereik : 1.3);
        if (o) { const l = Math.hypot(o.x - k.x, o.z - k.z); if (l > Math.max(0.42, d.bereik)) { this.loop(k, (o.x - k.x) / l, (o.z - k.z) / l, d.snel, dt, levend, o); continue; } this.slaKrijger(k, o, d); continue; }
      }
      if (k.doel?.weg) k.doel = null;
      // naar een raafpunt lopen
      if (k.punt) {
        const dx = k.punt.x - k.x, dz = k.punt.z - k.z, l = Math.hypot(dx, dz);
        if (l < 0.5) { k.punt = null; } else { this.loop(k, dx / l, dz / l, d.snel * 1.12, dt, levend); continue; }
      }
      if (!k.doel) k.doel = this.kiesDoel(k);
      const g = k.doel; if (!g) { k.actie = 'juicht'; continue; }
      const dx = g.x - k.x, dz = g.z - k.z, l = Math.hypot(dx, dz), afst = l - g.straal;
      if (afst > d.bereik + 0.05) {
        // komt hij niet dichterbij? dan staat er iets in de weg: sla dat eerst kapot
        if (k.doelWas !== g) { k.doelWas = g; k.beste = afst; k.sinds = this.tijd; }
        if (afst < k.beste - 0.25) { k.beste = afst; k.sinds = this.tijd; }
        if (this.tijd - k.sinds > 2.2) {
          let blok = null, bd = 1e9;
          for (const o of this.gebouwen) if (!o.weg && o !== g) { const od = Math.hypot(o.x - k.x, o.z - k.z) - o.straal; if (od < bd) { bd = od; blok = o; } }
          if (blok && bd < 1.6) { k.doel = blok; k.doelWas = blok; k.beste = bd; k.sinds = this.tijd; continue; }
          k.sinds = this.tijd;
        }
        this.loop(k, dx / l, dz / l, d.snel, dt, levend); continue;
      }
      // aanvallen
      k.kijk = Math.atan2(dx, dz); k.actie = 'slaat';
      if (!(k.klok > 0)) {
        k.klok = d.tussen;
        if (d.bereik > 1) {
          const vlucht = Math.max(0.25, afst / (d.werp ? 9 : 7));
          this.projectielen.push({ soort: d.werp ? 'bijl' : 'vuurbal', van: { x: k.x, z: k.z, y: 0.5 }, naar: g, x: g.x, z: g.z, tot: this.tijd + vlucht, duur: vlucht, schade: k.schade, plons: d.plons, opGebouw: true });
          this.ev.push({ t: 'werpt', id: k.id, soort: d.werp ? 'bijl' : 'vuurbal', vlucht, naar: { x: g.x, z: g.z } });
        } else { this.raak(g, k.schade); this.ev.push({ t: 'slaat', id: k.id, gebouw: g.id }); }
      }
    }
  }
  loop(k, rx, rz, snel, dt, levend, tegen = null) {
    // om gebouwen heen sturen en een beetje uit elkaar blijven
    let sx = rx, sz = rz;
    for (const g of this.gebouwen) {
      if (g.weg || (g === k.doel && !tegen)) continue;
      const dx = k.x - g.x, dz = k.z - g.z, l = Math.hypot(dx, dz), m = g.straal + 0.2;
      if (l < m + 0.5 && l > 0.001) { const kracht = (m + 0.5 - l) / 0.5; sx += dx / l * kracht * 1.6; sz += dz / l * kracht * 1.6; }
    }
    for (const o of levend) {
      if (o === k || o === tegen) continue; const dx = k.x - o.x, dz = k.z - o.z, l = Math.hypot(dx, dz);
      if (l < 0.32 && l > 0.0001) { sx += dx / l * (0.32 - l) * 4; sz += dz / l * (0.32 - l) * 4; }
    }
    const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l;
    let nx = k.x + sx * snel * dt, nz = k.z + sz * snel * dt;
    if (!opLand(this.vorm, nx, nz)) { // langs de kust schuiven
      if (opLand(this.vorm, nx, k.z)) nz = k.z; else if (opLand(this.vorm, k.x, nz)) nx = k.x; else { nx = k.x + rx * snel * dt; nz = k.z + rz * snel * dt; }
    }
    // vastgelopen? dan even een andere kant op
    const bewogen = Math.hypot(nx - k.x, nz - k.z); k.vast = bewogen < snel * dt * 0.2 ? (k.vast || 0) + dt : 0;
    if (k.vast > 1.2) { if (k.kant === 'aanval') { k.doel = null; k.punt = null; } k.vast = 0; }
    k.x = nx; k.z = nz; k.kijk = Math.atan2(sx, sz); k.actie = 'loopt';
  }
  stapVerdediging(dt) {
    for (const g of this.gebouwen) {
      if (g.weg || !g.def) continue;
      g.wacht -= dt; if (g.wacht > 0) continue;
      const v = g.def; let best = null, bd = 1e9;
      for (const k of this.krijgers) {
        if (k.weg || k.wacht > 0 || k.kant !== 'aanval') continue;
        const d = Math.hypot(k.x - g.x, k.z - g.z);
        if (d > v.bereik || d < (v.min || 0) || this.inMist(k.x, k.z)) continue;
        if (d < bd) { bd = d; best = k; }
      }
      if (!best) { g.wacht = 0.2; continue; }
      g.wacht = v.tussen; g.richt = Math.atan2(best.x - g.x, best.z - g.z);
      const schade = schadeVan(g.type, g.niveau);
      if (v.soort === 'pijl') {
        const vlucht = 0.15 + bd / 16;
        this.projectielen.push({ soort: 'pijl', van: { x: g.x, z: g.z, y: 1.6 }, doel: best, x: best.x, z: best.z, tot: this.tijd + vlucht, duur: vlucht, schade });
        this.ev.push({ t: 'schiet', id: g.id, soort: 'pijl', vlucht, naar: { x: best.x, z: best.z } });
      } else {
        const vlucht = 1.5 + bd / 12;
        // een beetje voor de krijger uit mikken
        const tx = best.x + (this.rnd() - 0.5) * 0.6, tz = best.z + (this.rnd() - 0.5) * 0.6;
        this.projectielen.push({ soort: 'steen', van: { x: g.x, z: g.z, y: 1.8 }, x: tx, z: tz, tot: this.tijd + vlucht, duur: vlucht, schade, plons: v.plons });
        this.ev.push({ t: 'schiet', id: g.id, soort: 'steen', vlucht, naar: { x: tx, z: tz } });
      }
    }
  }
  stapProjectielen() {
    for (let i = this.projectielen.length - 1; i >= 0; i--) {
      const p = this.projectielen[i]; if (this.tijd < p.tot) continue;
      this.projectielen.splice(i, 1);
      if (p.opGebouw) {
        if (p.plons) { for (const g of this.gebouwen) if (!g.weg && Math.hypot(g.x - p.x, g.z - p.z) < p.plons + g.straal) this.raak(g, p.schade); }
        else this.raak(p.naar, p.schade);
        this.ev.push({ t: 'inslag', soort: p.soort, x: p.x, z: p.z, opGebouw: true });
      } else if (p.opKrijger) {
        if (p.plons) { for (const k of this.krijgers) if (!k.weg && k.kant !== p.kant && Math.hypot(k.x - p.doel.x, k.z - p.doel.z) < p.plons) this.raakKrijger(k, p.schade); }
        else if (!p.doel.weg) this.raakKrijger(p.doel, p.schade);
        this.ev.push({ t: 'inslag', soort: p.soort, x: p.doel.x, z: p.doel.z });
      } else if (p.soort === 'pijl') {
        if (!p.doel.weg) this.raakKrijger(p.doel, p.schade);
        this.ev.push({ t: 'inslag', soort: 'pijl', x: p.doel.x, z: p.doel.z });
      } else {
        for (const k of this.krijgers) if (!k.weg && k.kant === 'aanval' && Math.hypot(k.x - p.x, k.z - p.z) < p.plons) this.raakKrijger(k, p.schade);
        this.ev.push({ t: 'inslag', soort: 'steen', x: p.x, z: p.z });
      }
    }
  }
  haalEv() { const e = this.ev; this.ev = []; return e; }
}

// Een aanval klaarzetten tegen een eiland van de kaart
export function strijdTegen(spel, eiland, eilandData) {
  const schepen = spel.schepen.map(soort => ({ soort, aantal: krijgersInSchip(spel, soort), niveau: spel.smidse[soort] || 0 }));
  const bron = spel.gebouwen.find(g => g.type === 'bron');
  const st = new Strijd({ vorm: eilandData.vorm, gebouwen: eilandData.gebouwen, schepen, gunst: startGunst(bron ? bron.niveau : 0), aanval: true, zaad: eiland.zaad + (spel.verslagen[eiland.id] || 0) });
  // buit: een deel bij elk gevallen grondstofgebouw, de rest bij winst
  const b = buit(eiland), herh = spel.verslagen[eiland.id] ? 0.35 : 1;
  st.totaleBuit = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v * herh)]));
  const per = { hout: 0, steen: 0, zilver: 0 }; const n = { hout: 0, steen: 0, zilver: 0 };
  for (const g of eilandData.gebouwen) for (const soort of buitSoorten(g.type)) n[soort]++;
  for (const k of Object.keys(per)) per[k] = n[k] ? Math.round(st.totaleBuit[k] * 0.4 / n[k]) : 0;
  st.buitPerGebouw = per;
  return st;
}
// Winterverdediging: hun schepen landen op jouw eiland, jouw torens verdedigen
export function strijdThuis(spel, vorm, aanvaller) {
  const gebouwen = spel.gebouwen.map(g => ({ id: g.id, type: g.type, niveau: g.niveau, q: g.q, r: g.r, hoofd: g.type === 'hal' }));
  const st = new Strijd({ vorm, gebouwen, schepen: aanvaller.groepen, gunst: startGunst((spel.gebouwen.find(g => g.type === 'bron') || { niveau: 0 }).niveau), aanval: false, zaad: 99 + spel.winters });
  return st;
}
// De computer laat zijn schepen landen (winter): verspreid over de stranden
export function computerLandt(st) {
  const stranden = st.stranden; if (!stranden.length) return;
  const basis = st.rnd() * Math.PI * 2;
  st.schepen.forEach((s, i) => {
    const a = basis + (i - (st.schepen.length - 1) / 2) * 0.7;
    st.land(i, Math.cos(a) * 30, Math.sin(a) * 30);
    s.aankomst += i * 1.6;
  });
}
// De computer kiest zelf (in de winter): krijgers lopen naar het dichtstbijzijnde gebouw. Raaf niet nodig.

// Voor tests: een hele strijd doorrekenen met een eenvoudige speler
export function speelStrijdDoor(st, { slim = true, dt = 0.1 } = {}) {
  const h = st.hoofd;
  if (st.aanval) {
    // land alle schepen op het strand het dichtst bij de hal... maar aan de kant met de minste torens
    let beste = null, bs = 1e9;
    for (const s of st.stranden) { let gevaar = 0; for (const g of st.gebouwen) if (g.def && Math.hypot(g.x - s.x, g.z - s.z) < g.def.bereik + 1) gevaar += g.def.schade / g.def.tussen; const sc = gevaar * 2 + Math.hypot(s.x - h.x, s.z - h.z); if (sc < bs) { bs = sc; beste = s; } }
    st.schepen.forEach((s, i) => st.land(i, beste.x * 3, beste.z * 3));
  } else computerLandt(st);
  let raafGestuurd = false;
  while (!st.uitslag && st.tijd < st.maxTijd + 1) {
    st.stap(dt); st.haalEv();
    if (slim && st.aanval && st.tijd > 8 && !raafGestuurd && st.gevallen >= 2) { st.stuurRaaf(h.x, h.z); raafGestuurd = true; }
    if (slim && st.aanval && st.gunst >= st.krachtPrijs.bliksem + 1) {
      const doel = st.gebouwen.filter(g => !g.weg && g.def).sort((a, b) => Math.hypot(a.x - st.krijgers[0]?.x, a.z - st.krijgers[0]?.z) - Math.hypot(b.x - st.krijgers[0]?.x, b.z - st.krijgers[0]?.z))[0];
      if (doel) st.kracht('bliksem', doel.x, doel.z);
    }
  }
  return st.uitslag;
}

// ---------- levels ----------
export function bijwerkenOud(spel) { // opslag van 1.0/1.1: levels en tellers erbij
  if (spel.level === undefined) spel.level = 0;
  // levels van vóór het nieuwe begin (1.6.0): er kwamen vijf levels vóór; oude nummers schuiven op
  if (!spel.levelVersie) { spel.level = spel.level === 0 ? 4 : spel.level === 1 ? 5 : spel.level + 5; spel.levelVersie = 2; }
  // 1.7.0: twintig losse levels werden vijf hoofdstukken met taken
  if (spel.levelVersie === 2) { const o = spel.level; spel.level = o <= 6 ? 0 : o <= 11 ? 1 : o <= 14 ? 2 : o <= 17 ? 3 : 4; spel.levelVersie = 3; }
  spel.bezit ||= {};
  spel.stats ||= { hout: 0, steen: 0, zilver: 0, winterGehouden: 0 };
  if (!spel.schatting) { spel.schatting = {}; for (const id of Object.keys(spel.verslagen)) if (id.startsWith('j')) spel.schatting[id] = Date.now(); }
  return spel;
}
export function levelStand(spel) {
  const l = LEVELS[spel.level]; if (!l) return { klaar: true, uit: true };
  const taken = l.taken.map(t => { const [nu, nodig] = t.tel(spel); return { ...t, nu, nodig, klaar: nu >= nodig }; });
  const gedaan = taken.filter(t => t.klaar).length;
  return { level: spel.level, l, taken, nu: gedaan, nodig: taken.length, klaar: gedaan === taken.length, volgende: taken.find(t => !t.klaar) };
}
// Level gehaald: beloning erbij en door naar het volgende
export function levelGehaald(spel) {
  const s = levelStand(spel); if (!s.klaar || s.uit) return null;
  const echt = voegToe(spel, s.l.beloning); spel.level++; return { gehaald: s.level, beloning: echt };
}

// ---------- schatting: een verslagen jarl betaalt je voortaan (zoals de grondstofeilanden in Boom Beach) ----------
export const SCHATTING_MAX_UUR = 8;
export function schattingPerUur(eiland) { if (eiland.soort === 'leeg') return { hout: 90, steen: 60, zilver: 15 }; const s = eiland.sterkte; return { hout: 40 + 25 * s, steen: 30 + 22 * s, zilver: 10 + 9 * s }; }
export function schattingKlaar(spel, eiland, nu = Date.now()) {
  const sinds = spel.schatting?.[eiland.id]; if (!sinds) return null;
  const uur = Math.min(SCHATTING_MAX_UUR, Math.max(0, (nu - sinds) / 3600000));
  return Object.fromEntries(Object.entries(schattingPerUur(eiland)).map(([g, v]) => [g, Math.floor(v * uur)]));
}
export function haalSchatting(spel, eiland, nu = Date.now()) {
  const k = schattingKlaar(spel, eiland, nu); if (!k || !Object.values(k).some(v => v > 0)) return null;
  spel.schatting[eiland.id] = nu; return voegToe(spel, k);
}

// ---------- eilandjes rond je fjord in bezit nemen (hoofdstuk 1) ----------
export function magInBezit(spel, eiland) {
  if (eiland.soort !== 'leeg') return 'soort'; if (spel.bezit?.[eiland.id]) return 'al';
  if (!heeftHal(spel)) return 'hal'; if (!kanBetalen(spel, eiland.prijs)) return 'geld'; return null;
}
export function neemInBezit(spel, eiland, nu = Date.now()) {
  const f = magInBezit(spel, eiland); if (f) return { fout: f };
  betaal(spel, eiland.prijs); (spel.bezit ||= {})[eiland.id] = nu; (spel.schatting ||= {})[eiland.id] = nu; return { ok: true };
}
