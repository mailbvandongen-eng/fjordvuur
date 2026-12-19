// Fjordvuur: alles aan elkaar geknoopt. Thuis bouwen, de zeekaart, plunderen, de winter, opslaan en updates.
import { Wereld, THREE } from './wereld.js';
import { EilandBeeld } from './eilandbeeld.js';
import { StrijdBeeld, maakKrijger, maakSchip, speel } from './strijdbeeld.js';
import { Geluid } from './geluid.js';
import { VERSIE, VERSIES } from './versies.js';
import {
  GEBOUWEN, AANTAL, KRIJGERS, KRACHTEN, BOUWBAAR, BOUWTIJD, MAX_NIVEAU, OPSLAG_MIN,
  LEVELS, VERHAAL, kosten, opbrengst, smidseKosten, eilandLijst, zichtbaar, buit, hexNaarXZ, xzNaarHex, sleutel, schepenVoor,
} from './data.js';
import {
  maakEilandVorm, maakVijandEiland, maakNatuur, toeval, nieuwSpel, halNiveau, aantalVan, kanBetalen, magBouwen, bouw, magOpwaarderen, opwaarderen,
  klaarLigt, verzamel, voegToe, krijgersInSchip, smidseOp, soortenOpen, naTocht, naWinter, winterAanvaller, strijdTegen, strijdThuis, computerLandt,
  THUIS_ZAAD, THUIS_STRAAL, neemInBezit, magInBezit, heeftHal, werklui, werkluiVrij, schattingKlaar, haalSchatting, schattingPerUur, opLand, opslagMax, levelStand, levelGehaald, bijwerkenOud, natuurAanvullen,
} from './regels.js';

const $ = (id) => document.getElementById(id);
const OPSLAG = 'fjordvuur-spel';
const geluid = new Geluid();
const w = new Wereld($('spel'));
window.fjord = { w, scherm: (x, z, y = 0) => w.naarScherm(x, y, z), tekenwerk: () => ({ ...w.renderer.info.render }) }; // voor de tests
Object.defineProperty(window.fjord, 'staat', { get: () => ({ modus, spel, strijd: strijd && { uitslag: strijd.st.uitslag, levend: strijd.st.krijgers.filter(k => !k.weg && k.kant === 'aanval').length, verdedigers: strijd.st.krijgers.filter(k => k.kant === 'verdediging').length, burgers: strijd.sb.burgers.map(b => ({ v: b.vlucht, weg: !!b.weg, x: +b.f.groep.position.x.toFixed(1), z: +b.f.groep.position.z.toFixed(1), d: b.doel && [+b.doel.x.toFixed(1), +b.doel.z.toFixed(1)] })), gevallen: strijd.st.gevallen, gunst: strijd.st.gunst, stranden: strijd.st.stranden.map(h => ({ x: h.x, z: h.z })), gebouwen: strijd.st.gebouwen.map(g => ({ type: g.type, x: g.x, z: g.z, weg: g.weg })) }, level: spel && (({ level, nu, nodig }) => ({ level, nu, nodig }))(levelStand(spel)), dorp: thuis?.dorp?.map(d => ({ taak: d.taak?.soort, fase: d.taak?.fase, draagt: !!d.last, x: +d.f.groep.position.x.toFixed(1), z: +d.f.groep.position.z.toFixed(1), pad: d.pad.length })) }) });

// ---------- iconen (Lucide, ISC) ----------
const IC = {
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  mist: '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>',
  heling: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
  gunst: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  vlag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  zon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  sneeuw: '<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  op: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  slot: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  vink: '<path d="M20 6 9 17l-5-5"/>',
  hamer: '<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24">${IC[n]}</svg>`;

// ---------- plaatjes van de echte modellen ----------
const BEELD = {};
const GS_MODEL = { hout: 'resource_lumber', steen: 'resource_stone', zilver: 'munten' };
function maakPlaatjes() {
  BEELD.hout = w.plaatje('resource_lumber', { draai: [0.6, -0.5, 0], kader: 0.6 });
  BEELD.steen = w.plaatje('resource_stone', { draai: [0.6, -0.5, 0], kader: 0.6 });
  BEELD.zilver = w.plaatje('munten', { draai: [0.35, -0.5, 0], kader: 0.6, voorbereid: zilverKleur });
  BEELD.schip = w.plaatje('langschip', { draai: [0.35, -1.0, 0], kader: 0.5 });
  BEELD.schild = w.plaatje('shield_round_color', { draai: [0.2, 0.4, 0], kader: 0.55 });
  for (const [type, d] of Object.entries(GEBOUWEN)) { BEELD['g_' + type] = w.plaatje(d.natuur ? d.model : d.model + '_blue', { kader: 0.58 }); BEELD['r_' + type] = w.plaatje(d.natuur ? d.model : d.model + '_red', { kader: 0.58 }); }
  for (const soort of Object.keys(KRIJGERS)) BEELD['k_' + soort] = portret(soort);
  BEELD.vijandSchip = w.plaatje(maakSchip(w, 'red'), { draai: [0.35, -1.0, 0], kader: 0.5 });
  BEELD.kist = w.plaatje('kist', { draai: [0.45, -0.6, 0], kader: 0.6 });
}
function zilverKleur(o) { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(0xd9e2ea); m.material.metalness = 0.6; m.material.roughness = 0.35; if (m.material.map) m.material.map = null; } }); }
function portret(soort) {
  const f = maakKrijger(w, soort, 'blue'); const clip = w.clips.Idle; f.mixer.clipAction(clip).play(); f.mixer.update(0.4);
  f.groep.rotation.y = 0.5;
  return w.plaatje(f.groep, { draai: [0, 0, 0], kader: 0.52 });
}
function zetGsBeelden() { document.querySelectorAll('.gs[data-g]').forEach(el => { el.querySelector('img').src = BEELD[el.dataset.g]; }); }
const prijsHtml = (k, spel) => `<span class="prijsRij">${Object.entries(k).filter(([, v]) => v > 0).map(([g, v]) => `<span class="${spel && (spel.grond[g] || 0) < v ? 'te' : ''}"><img src="${BEELD[g]}" alt="">${v}</span>`).join('')}</span>`;
const pips = (n, max = MAX_NIVEAU) => `<div class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'aan' : ''}"></i>`).join('')}</div>`;

// ---------- opslaan ----------
let spel = null;
function laadSpel() { try { const s = JSON.parse(localStorage.getItem(OPSLAG)); if (s?.versie === 1) return bijwerkenOud(s); } catch { } return null; }
function bewaar() { if (spel) localStorage.setItem(OPSLAG, JSON.stringify(spel)); }
addEventListener('pagehide', bewaar); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') bewaar(); });

// ---------- schermen ----------
let modus = null; // 'thuis' | 'kaart' | 'strijd'
const toon = (id, aan) => $(id).classList.toggle('verborgen', !aan);
function knoppenVoor(m) {
  if (m !== 'kaart') haalKaartBubbelsWeg?.();
  if (m !== 'strijd') geluid.lus('brand', 0);
  toon('boven', m === 'thuis' || m === 'kaart'); toon('thuisKnoppen', m === 'thuis'); toon('kaartKnoppen', m === 'kaart');
  toon('levelPil', m === 'thuis' || m === 'kaart'); toon('strijdBoven', m === 'strijd'); toon('schepenBalk', m === 'strijd'); toon('krachten', m === 'strijd');
  sluitBlad();
}
function werkGrondBij(plop) {
  for (const el of document.querySelectorAll('#grond .gs')) {
    const g = el.dataset.g, b = el.querySelector('b'), oud = +b.dataset.n || 0, nieuw = spel.grond[g];
    b.textContent = nieuw; b.dataset.n = nieuw; if (plop && nieuw > oud) { el.classList.remove('plop'); void el.offsetWidth; el.classList.add('plop'); }
  }
  const winter = spel.seizoen === 'winter';
  $('seizoen').innerHTML = ic(winter ? 'sneeuw' : 'zon'); $('seizoen').classList.toggle('winter', winter);
  werkLevelBij();
}
function tekort(k) {
  for (const [g, v] of Object.entries(k)) if ((spel.grond[g] || 0) < v) { const el = document.querySelector(`#grond .gs[data-g="${g}"]`); el.classList.remove('tekort'); void el.offsetWidth; el.classList.add('tekort'); setTimeout(() => el.classList.remove('tekort'), 600); }
  geluid.speel('doek', { volume: 0.5 });
}
function zweef(x, y, g, n) {
  const el = document.createElement('div'); el.className = 'zweef'; el.style.left = (x - 30) + 'px'; el.style.top = (y - 20) + 'px';
  el.innerHTML = `<img src="${BEELD[g]}" alt="">+${n}`; document.body.appendChild(el); setTimeout(() => el.remove(), 1500);
}

// ---------- onderblad ----------
let bladSluit = null;
function openBlad(html, bijSluiten) { sluitBlad(); $('bladInhoud').innerHTML = html; toon('blad', true); bladSluit = bijSluiten; bladOpen = performance.now(); geluid.speel('doek', { volume: 0.3 }); }
// iPhone: de tik die het blad opent, geeft daarna nog een 'klik' op de plek van je vinger. Die klik negeren we,
// anders koos hij meteen het kaartje dat onder je vinger verscheen (Bob 19-12: 'hij bouwt gewoon direct een huis').
let bladOpen = 0;
$('blad').addEventListener('click', (e) => { if (performance.now() - bladOpen < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
function sluitBlad() { if ($('blad').classList.contains('verborgen')) return; toon('blad', false); const f = bladSluit; bladSluit = null; f?.(); }
$('bladDicht').innerHTML = ic('x'); $('bladDicht').addEventListener('click', sluitBlad);

// =====================================================================
// THUIS
// =====================================================================
let thuis = null; // { vorm, beeld, schepen:[{obj, plek}], kies }
const thuisVorm = maakEilandVorm(THUIS_ZAAD, THUIS_STRAAL);
const thuisNatuur = maakNatuur(thuisVorm, new Set(['0,0']), toeval(7));
function haven(n) {
  // ligplaatsen aan de kant van de camera (zuid), net voor het strand, netjes uit elkaar
  const kust = [];
  for (const h of thuisVorm.land.values()) {
    if (!h.kust) continue; let wx = 0, wz = 0; h.rand.forEach((nat, k) => { if (nat) { wx += Math.cos(k * Math.PI / 3); wz += Math.sin(k * Math.PI / 3); } });
    const l = Math.hypot(wx, wz); if (!l) continue; wx /= l; wz /= l; if (wz < 0.55) continue;
    kust.push({ x: h.x + wx * 2.1, z: h.z + wz * 2.1, rx: wx, rz: wz });
  }
  kust.sort((a, b) => a.x - b.x);
  const plekken = [];
  for (const k of kust) if (plekken.every(p => Math.hypot(p.x - k.x, p.z - k.z) > 3.2)) plekken.push(k);
  // het midden eerst
  plekken.sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  while (plekken.length < n) plekken.push({ x: (plekken.length - 2) * 3, z: 12, rx: 0, rz: 1 });
  return plekken.slice(0, n);
}
function naarThuis() {
  haalBubbelsWeg(); modus = 'thuis'; w.leeg(); knoppenVoor('thuis');
  const winter = spel.seizoen === 'winter'; w.zetSeizoen(winter); geluid.sfeer(winter);
  const beeld = new EilandBeeld(w, { vorm: thuisVorm, natuur: thuisNatuur, team: 'blue' });
  thuis = { vorm: thuisVorm, beeld, schepen: [], kies: null, bubbels: new Map() };
  for (const g of spel.gebouwen) beeld.zetGebouw(g);
  w.zetKust([...thuisVorm.land.values()], { x: -40, z: -40, b: 80 });
  w.kijk.min = 9; w.kijk.max = 36; w.kijk.grens = 9; w.kijk.mx = 0; w.kijk.mz = 2;
  w.zetKijk(0, 2, innerWidth < innerHeight ? 30 : 24, true);
  zetSchepenThuis(); zetDorpelingen();
  w.elkeFrame.add(stapThuis);
  w.tik = tikThuis;
  $('naarZee').querySelector('img').src = BEELD.schip; $('verdedig').querySelector('img').src = BEELD.vijandSchip;
  toon('naarZee', !winter); toon('verdedig', winter);
  // de zee op pas als je dorp klaar is voor de eerste tocht
  const zeeDicht = zeeOpSlot(); $('naarZee').classList.toggle('dicht', zeeDicht);
  $('naarZee').querySelector('.slotje')?.remove(); if (zeeDicht) $('naarZee').insertAdjacentHTML('beforeend', `<span class="slotje">${ic('slot')}</span>`);
  if (!heeftHal(spel)) kamp();
  werkGrondBij();
}
function zetSchepenThuis() {
  for (const s of thuis.schepen) w.groep.remove(s.obj);
  thuis.schepen = [];
  haven(spel.schepen.length).forEach((p, i) => {
    const obj = maakSchip(w, 'blue'); obj.position.set(p.x, 0, p.z); obj.rotation.y = Math.atan2(p.rz, -p.rx);
    // de krijger die meevaart staat op het dek
    const f = maakKrijger(w, spel.schepen[i], 'blue'); f.groep.scale.setScalar(1.1); f.groep.position.set(0, 0.05, 0.15); f.groep.rotation.y = Math.PI; obj.add(f.groep); w.mixers.add(f.mixer); speel(w, f, 'Idle');
    w.groep.add(obj); thuis.schepen.push({ obj, p, f, fase: i * 1.7 });
  });
}
let hamerKlok = 0;
// ---------- dorpelingen en werklui ----------
// Wandelaars lopen rond. Werklui hebben een taak: houthakkers hakken bomen en brengen stammen naar de zagerij,
// steenhouwers brengen steen van de groeve naar de hal, de koopman brengt zakken van de markt naar de hal.
const RICHT = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const WERK = { smidse: 'Interact', markt: 'Interact', bron: 'Spellcast_Raise', hal: 'Cheer', huis: 'Interact' };
const bezet = (q, r) => spel.gebouwen.some(g => g.q === q && g.r === r);
function loopbaar(q, r) { const t = thuisVorm.land.get(sleutel(q, r)); return !!t && !t.kust && !bezet(q, r) && !thuis.beeld.heeftNatuur(q, r); }
const vrijeHex = loopbaar;
const boomOp = (() => { const m = new Map(); for (const n of thuisNatuur) if (n.soort.startsWith('tree')) m.set(sleutel(n.q, n.r), n); return m; })();
// kortste weg over loopbare tegels naar een tegel naast het doel
function route(van, doel) {
  const naast = new Set(RICHT.map(([a, b]) => sleutel(doel.q + a, doel.r + b)));
  const vorig = new Map([[sleutel(van.q, van.r), null]]), rij = [van];
  while (rij.length) {
    const h = rij.shift(), k = sleutel(h.q, h.r);
    if (naast.has(k) && loopbaar(h.q, h.r) || (naast.has(k) && k === sleutel(van.q, van.r))) { const pad = []; let c = k; while (c) { const [q, r] = c.split(',').map(Number); pad.unshift({ q, r }); c = vorig.get(c); } return pad; }
    for (const [a, b] of RICHT) { const n = { q: h.q + a, r: h.r + b }, nk = sleutel(n.q, n.r); if (!vorig.has(nk) && loopbaar(n.q, n.r)) { vorig.set(nk, k); rij.push(n); } }
  }
  return null;
}
function maakDorpeling(soort, h) {
  const f = maakKrijger(w, soort, 'blue'); f.groep.scale.setScalar(1.05);
  f.groep.position.set(h.x + (Math.random() - 0.5) * 0.6, 0, h.z + (Math.random() - 0.5) * 0.6); w.groep.add(f.groep); w.mixers.add(f.mixer); speel(w, f, 'Idle');
  return { f, hex: { q: h.q, r: h.r }, pad: [], wacht: Math.random() * 2 };
}
function zetDorpelingen() {
  for (const d of thuis.dorp || []) { w.groep.remove(d.f.groep); w.mixers.delete(d.f.mixer); }
  thuis.dorp = [];
  const vrij = [...thuisVorm.land.values()].filter(h => loopbaar(h.q, h.r)); if (!vrij.length) return;
  const dichtbij = (g) => { const { x, z } = hexNaarXZ(g.q, g.r); return vrij.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; };
  for (const g of spel.gebouwen) {
    const taak = { zagerij: ['berserker', 'hout'], groeve: ['bijlwerper', 'steen'], markt: ['schildmaagd', 'zak'] }[g.type]; if (!taak) continue;
    if (!g.niveau) continue; // nog geen werkman aangesteld
    const ploeg = GEBOUWEN[g.type].natuur ? Math.min(3, g.niveau) : 1; // elke werkman loopt zelf rond
    for (let i = 0; i < ploeg; i++) { const d = maakDorpeling(taak[0], dichtbij(g)); d.taak = { soort: taak[1], gebouw: g, fase: 'heen' }; thuis.dorp.push(d); }
  }
  // bouwers: twee man per gebouw in aanbouw
  for (const g of spel.gebouwen) if (g.bouwTot > Date.now() && !GEBOUWEN[g.type].natuur) for (let i = 0; i < 2; i++) { const d = maakDorpeling(i ? 'schildmaagd' : 'berserker', dichtbij(g)); d.taak = { soort: 'bouw', gebouw: g, fase: 'heen' }; thuis.dorp.push(d); }
  const n = Math.min(8, 1 + aantalVan(spel, 'huis'));
  for (let i = 0; i < n; i++) thuis.dorp.push(maakDorpeling(['schildmaagd', 'volva', 'berserker', 'bijlwerper'][i % 4], vrij[(i * 7 + 3) % vrij.length]));
}
function draag(d, wat) {
  if (d.last) { d.f.groep.remove(d.last); d.last = null; }
  if (!wat) return;
  const o = w.kloon({ hout: 'resource_lumber', steen: 'resource_stone', zak: 'sack' }[wat]);
  o.scale.setScalar(wat === 'zak' ? 1.6 : 0.42); o.position.set(0, wat === 'zak' ? 0.62 : 0.68, 0.12); o.rotation.y = Math.PI / 2; d.f.groep.add(o); d.last = o;
}
function kijkNaar(d, q, r) { const { x, z } = hexNaarXZ(q, r), p = d.f.groep.position; d.f.groep.rotation.y = Math.atan2(x - p.x, z - p.z); }
function volgendeTaak(d) {
  const t = d.taak, g = t.gebouw, hal = spel.gebouwen.find(x => x.type === 'hal');
  if (t.soort === 'bouw') { if (!(g.bouwTot > Date.now())) { d.taak = null; return null; } t.doel = g; t.actie = '1H_Melee_Attack_Chop'; t.duur = 1.4; t.daarna = 'heen'; t.pak = null; return g; }
  // hout, steen en zakken: in het bos, bij de steengroeve of de markt oppakken, naar de hal brengen
  if (t.fase === 'heen') { t.doel = g; t.actie = t.soort === 'zak' ? 'Interact' : '1H_Melee_Attack_Chop'; t.duur = 2.6; t.daarna = 'terug'; t.pak = t.soort; return g; }
  t.doel = hal; t.actie = 'Interact'; t.duur = 1.2; t.daarna = 'heen'; t.pak = null; return hal;
}
function stapDorp(dt) {
  for (const d of thuis.dorp || []) {
    const p = d.f.groep.position;
    if (d.wacht > 0) {
      d.wacht -= dt;
      if (d.wacht <= 0 && d.klaarMet) { const t = d.taak; draag(d, t.pak); if (t.pak === 'hout' && Math.random() < 0.5) geluid.speel('bijl', { volume: 0.12 }); if (!t.pak) { stofWolk(p.x, p.z); } t.fase = t.daarna; d.klaarMet = false; }
      if (d.wacht <= 0) speel(w, d.f, 'Idle');
      continue;
    }
    if (!d.pad.length) {
      if (d.onderweg) { // aangekomen
        d.onderweg = false;
        if (d.taak && d.taak.doel) { kijkNaar(d, d.taak.doel.q, d.taak.doel.r); speel(w, d.f, d.taak.actie); d.wacht = d.taak.duur; d.klaarMet = true; continue; }
      }
      let doel;
      if (d.taak) doel = volgendeTaak(d);
      if (doel) { d.pad = route(d.hex, doel) || []; if (!d.pad.length) { d.taak.fase = d.taak.daarna; d.wacht = 1; continue; } d.onderweg = true; }
      else {
        // wandelaar: soms even werken bij een gebouw ernaast, anders een stukje lopen
        const buur = RICHT.map(([a, b]) => spel.gebouwen.find(g => g.q === d.hex.q + a && g.r === d.hex.r + b && g.bouwTot <= Date.now())).find(g => g && WERK[g.type]);
        if (buur && Math.random() < 0.4) { kijkNaar(d, buur.q, buur.r); speel(w, d.f, WERK[buur.type]); d.wacht = 3 + Math.random() * 3; continue; }
        const opties = RICHT.map(([a, b]) => ({ q: d.hex.q + a, r: d.hex.r + b })).filter(h => loopbaar(h.q, h.r));
        if (!opties.length) { d.wacht = 2; continue; }
        d.pad = [opties[Math.floor(Math.random() * opties.length)]];
        if (Math.random() < 0.3) { d.wacht = 1 + Math.random() * 2; continue; }
      }
      speel(w, d.f, 'Walking_A', { snel: d.last ? 0.85 : 1 });
    }
    const h = d.pad[0], c = hexNaarXZ(h.q, h.r);
    h.x ??= c.x + (Math.random() - 0.5) * 0.7; h.z ??= c.z + (Math.random() - 0.5) * 0.7;
    const dx = h.x - p.x, dz = h.z - p.z, l = Math.hypot(dx, dz);
    if (l < 0.06) { d.hex = { q: h.q, r: h.r }; d.pad.shift(); continue; }
    const v = Math.min(l, (d.last ? 0.62 : 0.78) * dt); p.x += dx / l * v; p.z += dz / l * v;
    let r = Math.atan2(dx, dz) - d.f.groep.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); d.f.groep.rotation.y += r * Math.min(1, dt * 8);
    speel(w, d.f, 'Walking_A', { snel: d.last ? 0.85 : 1 });
  }
}
function stapThuis(dt) {
  const nu = Date.now(); stapDorp(dt);
  thuis.levelKlok = (thuis.levelKlok || 0) - dt; if (thuis.levelKlok <= 0) { thuis.levelKlok = 1; werkLevelBij(); }
  for (const s of thuis.schepen) { s.fase += dt; s.obj.position.y = Math.sin(s.fase * 1.4) * 0.05; s.obj.rotation.z = Math.sin(s.fase) * 0.03; }
  // bouwen: steigers, hamers en stof
  let bouwt = false;
  for (const g of spel.gebouwen) {
    const e = thuis.beeld.gebouwen.get(g.id); if (!e) continue;
    if (g.bouwTot > nu) {
      bouwt = true; const van = g.bouwVan || g.bouwTot - 3200, f = (nu - van) / Math.max(1, g.bouwTot - van);
      const oud = e.fase, fase = thuis.beeld.bouwFase(g.id, f, g.nieuw);
      if (oud && fase !== oud) { stofWolk(e.houder.position.x, e.houder.position.z); geluid.speel('kraak', { volume: 0.4 }); }
      if (Math.random() < dt * 3) w.stof.zet({ x: e.houder.position.x + (Math.random() - 0.5), y: 0.2, z: e.houder.position.z + (Math.random() - 0.5), vy: 0.5, maat: 0.3, groei: 1.5, vervaag: true, duur: 1, r: 0.75, g: 0.68, b: 0.58 });
    } else if (e.fase && e.fase !== 'klaar') { thuis.beeld.bouwFase(g.id, 1); stofWolk(e.houder.position.x, e.houder.position.z); geluid.speel('kraak', { volume: 0.5 }); geluid.speel('juich', { volume: 0.15 }); zetDorpelingen(); }
  }
  if (bouwt) { hamerKlok -= dt; if (hamerKlok <= 0) { hamerKlok = 0.9 + Math.random() * 0.5; geluid.speel('hamer', { volume: 0.35, variatie: 0.12 }); } }
  // bubbels boven gebouwen waar iets klaar ligt
  for (const g of spel.gebouwen) {
    const soort = GEBOUWEN[g.type].maakt; if (!soort) continue;
    const n = klaarLigt(g, nu), drempel = Math.max(15, opbrengst(g.niveau) * 1.5);
    let b = thuis.bubbels.get(g.id);
    if (n >= drempel && g.bouwTot <= nu && !intro) {
      if (!b) { b = document.createElement('div'); b.className = 'bubbel'; b.innerHTML = `<img src="${BEELD[soort]}" alt="">`; document.body.appendChild(b); thuis.bubbels.set(g.id, b); }
      const e = thuis.beeld.gebouwen.get(g.id); const s = w.naarScherm(e.houder.position.x, e.hoogte + 0.5, e.houder.position.z);
      b.style.left = s.x + 'px'; b.style.top = s.y + 'px';
    } else if (b) { b.remove(); thuis.bubbels.delete(g.id); }
  }
  if (thuis.kies) { const r = thuis.kies; r.userData.t = (r.userData.t || 0) + dt; r.material.opacity = 0.55 + Math.sin(r.userData.t * 5) * 0.25; }
}
function haalBubbelsWeg() { if (thuis) { for (const b of thuis.bubbels.values()) b.remove(); thuis.bubbels.clear(); } }
function stofWolk(x, z) { for (let i = 0; i < 18; i++) { const h = Math.random() * Math.PI * 2, v = Math.random() * 1.2; w.stof.zet({ x, y: 0.15, z, vx: Math.cos(h) * v, vy: 0.4 + Math.random(), vz: Math.sin(h) * v, wrijving: 2.5, maat: 0.4 + Math.random() * 0.4, groei: 1.5, vervaag: true, duur: 1.1, r: 0.8, g: 0.74, b: 0.64 }); } }
function kiesRing(q, r) {
  if (thuis.kies) { w.groep.remove(thuis.kies); thuis.kies = null; }
  if (q === undefined) return;
  const { x, z } = hexNaarXZ(q, r);
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.08, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, 0.03, z); m.renderOrder = 3; w.groep.add(m); thuis.kies = m;
}
function tikThuis(x, z, px, py) {
  geluid.start();
  // een schip?
  for (const [i, s] of thuis.schepen.entries()) if (Math.hypot(s.obj.position.x - x, s.obj.position.z - z) < 1.3) { schipBlad(i); return; }
  const h = xzNaarHex(x, z), g = spel.gebouwen.find(g => g.q === h.q && g.r === h.r);
  if (g) {
    if (g.bouwTot > Date.now()) return;
    if (GEBOUWEN[g.type].maakt && thuis.bubbels.has(g.id)) { haalOp(g); return; }
    gebouwBlad(g); return;
  }
  const t = thuisVorm.land.get(sleutel(h.q, h.r));
  if (t && !t.kust) { bouwBlad(h.q, h.r); return; }
  sluitBlad();
}
function haalOp(g) {
  const r = verzamel(spel, g); if (!r) return;
  const e = thuis.beeld.gebouwen.get(g.id), s = w.naarScherm(e.houder.position.x, e.hoogte, e.houder.position.z);
  zweef(s.x, s.y, r.soort, r.n); geluid.speel(r.soort === 'zilver' ? 'munten' : r.soort === 'hout' ? 'kraak' : 'steen', { volume: 0.6 });
  werkGrondBij(true); bewaar();
}
function bouwBlad(q, r) {
  kiesRing(q, r);
  const h = halNiveau(spel);
  const geenHal = !heeftHal(spel);
  const kaartjes = (geenHal ? ['hal', ...BOUWBAAR] : BOUWBAAR).map(type => {
    const max = type === 'hal' ? 1 : geenHal ? 0 : AANTAL[type][h], n = aantalVan(spel, type), k = kosten(type, 1);
    const vol = n >= max, open = AANTAL[type].findIndex(v => v > 0);
    return `<button class="kaartje ${vol ? 'dicht' : ''}" data-type="${type}">
      ${max === 0 ? `<span class="slot">${ic('slot')}</span>` : `<span class="telt">${n}/${max}</span>`}
      <img class="beeld" src="${BEELD['g_' + type]}" alt=""><span class="naam">${GEBOUWEN[type].naam}</span>
      ${max === 0 ? `<span class="prijsRij"><span><img src="${BEELD.g_hal}" alt="">${open}</span></span>` : prijsHtml(k, spel)}</button>`;
  }).join('');
  openBlad(`<div class="raster">${kaartjes}</div>`, () => kiesRing());
  $('bladInhoud').querySelectorAll('.kaartje').forEach(el => el.addEventListener('click', () => {
    const type = el.dataset.type, fout = magBouwen(spel, thuisVorm, type, q, r);
    if (fout === 'geld') { tekort(kosten(type, 1)); return; }
    if (fout) { geluid.speel('doek'); return; }
    const res = bouw(spel, thuisVorm, type, q, r, Date.now());
    if (res.gebouw) { thuis.beeld.zetGebouw(res.gebouw); for (const d of thuis.dorp) if (d.hex.q === q && d.hex.r === r) { const n = [...thuisVorm.land.values()].find(h => vrijeHex(h.q, h.r)); if (n) { d.hex = { q: n.q, r: n.r }; d.pad = []; d.f.groep.position.set(n.x, 0, n.z); } } thuis.beeld.bouwFase(res.gebouw.id, 0, true); zetDorpelingen(); geluid.speel('hamer', { volume: 0.5 }); stofWolk(...Object.values(hexNaarXZ(q, r))); werkGrondBij(); bewaar(); sluitBlad(); }
  }));
}
function gebouwBlad(g) {
  kiesRing(g.q, g.r);
  const d = GEBOUWEN[g.type], fout = magOpwaarderen(spel, g), k = g.niveau < MAX_NIVEAU ? kosten(g.type, g.niveau + 1) : null;
  let extra = '';
  if (d.maakt) {
    const n = klaarLigt(g), max = Math.floor(OPSLAG_MIN * opbrengst(g.niveau));
    extra = `<div class="maakt"><img src="${BEELD[d.maakt]}" alt=""><span>${Math.round(opbrengst(g.niveau))}/min</span><span class="balkje"><i style="width:${Math.round(n / max * 100)}%"></i></span><span>${n}</span></div>`;
  }
  if (d.natuur) {
    // werklui: wie werkt hier, en hoeveel heb je er nog vrij (elk huis geeft er twee)
    const wie = BEELD[g.type === 'zagerij' ? 'k_berserker' : 'k_bijlwerper'];
    extra = (g.niveau ? extra : `<div class="maakt grijs"><img src="${BEELD[d.maakt]}" alt=""><span>0/min</span></div>`) +
      `<div class="maakt werklui">${Array.from({ length: g.niveau }, () => `<img src="${wie}" alt="">`).join('') || '<span class="leeg"></span>'}<span class="vrij"><img src="${BEELD.g_huis}" alt="">${werkluiVrij(spel)}/${werklui(spel)}</span></div>`;
  }
  if (g.type === 'smidse') extra = soortenLijst(true);
  if (g.type === 'hal') { const m = opslagMax(spel); extra = `<div class="maakt">${['hout', 'steen', 'zilver'].map(s => `<img src="${BEELD[s]}" alt=""><span>${m[s]}</span>`).join('')}</div>`; }
  const wieK = g.type === 'zagerij' ? 'k_berserker' : 'k_bijlwerper';
  const knop = !k ? '' : fout === 'hal'
    ? `<button class="groteKnop" disabled>${ic('slot')}<img src="${BEELD.g_hal}" alt="">${g.niveau + 1}</button>`
    : fout === 'werklui' ? `<button class="groteKnop" disabled>${ic('slot')}<img src="${BEELD.g_huis}" alt="">Eerst een woonhuis</button>`
    : d.natuur ? `<button class="groteKnop" id="opwaarderen"><img src="${BEELD[wieK]}" alt="">${g.niveau ? 'Extra werkman' : 'Werkman aanstellen'}${Object.keys(k).length ? prijsHtml(k, spel) : ''}</button>`
    : `<button class="groteKnop" id="opwaarderen">${ic('op')}${prijsHtml(k, spel)}</button>`;
  openBlad(`<div class="kop"><img src="${BEELD['g_' + g.type]}" alt="" class="${d.natuur && !g.niveau ? 'grijs' : ''}"><div><h2>${d.naam}</h2>${pips(g.niveau)}</div></div>${extra}${knop}`, () => kiesRing());
  $('opwaarderen')?.addEventListener('click', () => {
    const f = magOpwaarderen(spel, g); if (f === 'geld') { tekort(k); return; } if (f) return;
    const oudSchepen = spel.schepen.length;
    opwaarderen(spel, g, Date.now()); thuis.beeld.vernieuwGebouw(g); const natuur = GEBOUWEN[g.type].natuur; if (!natuur) { thuis.beeld.bouwFase(g.id, 0, false); zetDorpelingen(); }
    if (g.type === 'hal') for (const n of natuurAanvullen(spel, thuisVorm)) thuis.beeld.zetGebouw(n); // grotere hal: nieuw bos of nieuwe steengroeve
    if (spel.schepen.length !== oudSchepen) zetSchepenThuis();
    geluid.speel(natuur ? (g.type === 'zagerij' ? 'bijl' : 'steen') : 'hamer', { volume: 0.5 }); if (natuur) zetDorpelingen(); werkGrondBij(); bewaar(); sluitBlad();
  });
  koppelSmidse();
}
function soortenLijst(smidse) {
  const s = spel.gebouwen.find(x => x.type === 'smidse'), open = soortenOpen(spel);
  return Object.keys(KRIJGERS).map(soort => {
    const n = spel.smidse[soort] || 0, d = KRIJGERS[soort], isOpen = open.includes(soort);
    const k = smidseKosten(n), kan = isOpen && s && n < s.niveau;
    return `<div class="rij"><img src="${BEELD['k_' + soort]}" alt=""><div class="midden"><div class="naam">${d.naam}</div>${pips(n, MAX_NIVEAU - 1)}</div>
      ${!isOpen ? `<button disabled>${ic('slot')}<img src="${BEELD.g_hal}" alt="" style="width:28px;height:28px">${d.vanaf}</button>` : smidse ? `<button data-smidse="${soort}" ${kan ? '' : 'disabled'}>${ic('op')}${prijsHtml(k, spel)}</button>` : ''}</div>`;
  }).join('');
}
function koppelSmidse() {
  $('bladInhoud').querySelectorAll('[data-smidse]').forEach(b => b.addEventListener('click', () => {
    const soort = b.dataset.smidse, r = smidseOp(spel, soort);
    if (r.fout === 'geld') { tekort(smidseKosten(spel.smidse[soort] || 0)); return; }
    if (r.ok) { geluid.speel('klang', { volume: 0.7 }); werkGrondBij(); bewaar(); const g = spel.gebouwen.find(x => x.type === 'smidse'); gebouwBlad(g); }
  }));
}
function schipBlad(i) {
  kiesRing();
  const open = soortenOpen(spel);
  const kaartjes = Object.keys(KRIJGERS).map(soort => {
    const isOpen = open.includes(soort), gekozen = spel.schepen[i] === soort;
    return `<button class="kaartje ${gekozen ? 'gekozen' : ''} ${isOpen ? '' : 'dicht'}" data-soort="${soort}">
      ${isOpen ? '' : `<span class="slot">${ic('slot')}</span>`}
      <img class="beeld" src="${BEELD['k_' + soort]}" alt=""><span class="naam">${KRIJGERS[soort].naam}</span>
      <span class="prijsRij"><span>× ${krijgersInSchip(spel, soort)}</span></span></button>`;
  }).join('');
  openBlad(`<div class="kop"><img src="${BEELD.schip}" alt=""><div><h2>Langschip ${i + 1}</h2></div></div><div class="raster">${kaartjes}</div>`);
  $('bladInhoud').querySelectorAll('.kaartje').forEach(el => el.addEventListener('click', () => {
    const soort = el.dataset.soort; if (!open.includes(soort)) { geluid.speel('doek'); return; }
    spel.schepen[i] = soort; bewaar(); zetSchepenThuis(); geluid.speel('strijdkreet', { volume: 0.4 }); schipBlad(i);
  }));
}
function zeeOpSlot() { return !heeftHal(spel); }
const plunderOpSlot = () => spel.level < 1; // plunderen pas vanaf level 2 (eerst je dorp)
$('naarZee').addEventListener('click', () => {
  geluid.start(); if (zeeOpSlot()) { const b = $('naarZee'); b.classList.remove('schud'); void b.offsetWidth; b.classList.add('schud'); geluid.speel('doek'); levelKaart(); return; }
  geluid.speel('hoorn', { volume: 0.5 }); naarKaart();
});
// Zolang er geen hal is: een kamp met tenten op het strand, bij de schepen
function kamp() {
  const p = haven(1)[0]; if (!p) return;
  for (const [dx, dz, r] of [[-1.2, -2.6, 0.4], [0.9, -2.9, -0.5]]) { const t = w.kloon('tent'); t.scale.setScalar(1.6); t.position.set(p.x + dx, 0, p.z + dz); t.rotation.y = r; w.groep.add(t); }
  const k = w.kloon('crate_A_big'); k.scale.setScalar(2.2); k.position.set(p.x - 0.1, 0, p.z - 2.1); w.groep.add(k);
  const v = w.kloon('barrel'); v.scale.setScalar(2.2); v.position.set(p.x + 0.4, 0, p.z - 2.0); w.groep.add(v);
}
$('verdedig').addEventListener('click', () => { geluid.start(); startVerdediging(); });

// =====================================================================
// ZEEKAART
// =====================================================================
const EILANDEN = eilandLijst();
const KAART_SCHAAL = 0.32;
const eilandCache = new Map();
const vijandData = (e) => eilandCache.get(e.id) || eilandCache.set(e.id, maakVijandEiland(e)).get(e.id);
function naarKaart() {
  modus = 'kaart'; haalBubbelsWeg(); w.leeg(); knoppenVoor('kaart');
  const winter = spel.seizoen === 'winter'; w.zetSeizoen(winter);
  const zien = zichtbaar(EILANDEN, spel.verslagen);
  const kust = [];
  // je eigen eiland in het midden
  const eigen = new EilandBeeld(w, { vorm: thuisVorm, natuur: thuisNatuur, team: 'blue', schaal: KAART_SCHAAL });
  for (const g of spel.gebouwen) eigen.zetGebouw(g);
  for (const h of thuisVorm.land.values()) kust.push({ x: h.x * KAART_SCHAAL, z: h.z * KAART_SCHAAL, straal: 0.9 });
  kaartEilanden = [];
  for (const e of EILANDEN) {
    if (!zien.has(e.id)) { wolken(e.x, e.z); continue; }
    const d = vijandData(e);
    const verslagen = !!spel.verslagen[e.id];
    const eigen = e.soort === 'leeg' && spel.bezit?.[e.id];
    const b = new EilandBeeld(w, { vorm: d.vorm, natuur: d.natuur, team: eigen ? 'blue' : 'red', x: e.x, z: e.z, schaal: KAART_SCHAAL });
    d.gebouwen.forEach((g, i) => b.zetGebouw({ ...g, id: e.id + i }));
    if (eigen) b.zetGebouw({ id: e.id + 'h', type: 'huis', niveau: 1, q: 0, r: 0 });
    if (verslagen || eigen) { const v = w.kloon('flag_blue'); v.scale.setScalar(4.5); v.position.set(e.x + 0.4, 0, e.z + 0.2); w.groep.add(v); }
    for (const h of d.vorm.land.values()) kust.push({ x: e.x + h.x * KAART_SCHAAL, z: e.z + h.z * KAART_SCHAAL, straal: 0.9 });
    kaartEilanden.push({ e, b, straal: (e.soort === 'leeg' ? 3 : 6) * KAART_SCHAAL + 1.2 });
  }
  // een paar wolken voor de sfeer, verder weg
  for (let i = 0; i < 10; i++) { const a = i * 0.63, r = 38 + (i % 3) * 6; wolken(Math.cos(a) * r, Math.sin(a) * r * 0.8, 1); }
  w.zetKust(kust, { x: -60, z: -60, b: 120 });
  w.kijk.min = 12; w.kijk.max = 62; w.kijk.grens = 34; w.kijk.mx = 4; w.kijk.mz = 4;
  const volgende = plunderOpSlot() ? null : EILANDEN.find(e => zien.has(e.id) && !spel.verslagen[e.id] && e.soort === 'jarl');
  w.zetKijk(volgende ? volgende.x * 0.5 : 0, volgende ? volgende.z * 0.5 + 2 : 2, innerWidth < innerHeight ? 44 : 34, true);
  w.tik = tikKaart; w.elkeFrame.add(stapKaart);
  $('naarHuis').querySelector('img').src = BEELD.g_hal;
}
let kaartEilanden = [], wolkLijst = [];
function wolken(x, z, n = 3) {
  for (let i = 0; i < n; i++) {
    const c = w.kloon(i % 2 ? 'cloud_big' : 'cloud_small'); c.scale.setScalar(1.3 + (i % 3) * 0.35);
    c.position.set(x + (i - 1) * 2.2, 2.5 + i * 0.4, z + (i % 2) * 1.6); c.userData.fase = x + i;
    c.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.95; } });
    w.groep.add(c); wolkLijst.push(c);
  }
}
function stapKaart(dt, t) {
  for (const c of w.groep.children) if (c.userData.fase !== undefined) c.position.x += Math.sin(t * 0.2 + c.userData.fase) * dt * 0.15;
  // schatting die klaarligt: een bubbel met een kist boven het eiland
  kaartBubbels ||= new Map();
  for (const k of kaartEilanden) {
    const sch = schattingKlaar(spel, k.e), vol = sch && sch.hout >= schattingPerUur(k.e).hout * 0.5;
    let b = kaartBubbels.get(k.e.id);
    if (vol) { if (!b) { b = document.createElement('div'); b.className = 'bubbel'; b.innerHTML = `<img src="${BEELD.kist}" alt="">`; document.body.appendChild(b); kaartBubbels.set(k.e.id, b); } const p = w.naarScherm(k.e.x, 1.2, k.e.z); b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; }
    else if (b) { b.remove(); kaartBubbels.delete(k.e.id); }
  }
}
let kaartBubbels = null;
function haalKaartBubbelsWeg() { if (kaartBubbels) { for (const b of kaartBubbels.values()) b.remove(); kaartBubbels.clear(); } }
function tikKaart(x, z) {
  geluid.start();
  let best = null, bd = 1e9;
  for (const k of kaartEilanden) { const d = Math.hypot(k.e.x - x, k.e.z - z); if (d < k.straal && d < bd) { bd = d; best = k.e; } }
  if (!best) { sluitBlad(); return; }
  eilandBlad(best);
}
function eilandBlad(e) {
  if (e.soort === 'leeg') return eilandjeBlad(e);
  const d = vijandData(e), winter = spel.seizoen === 'winter', keer = spel.verslagen[e.id] || 0;
  const b = buit(e), f = keer ? 0.35 : 1;
  const hoofd = e.soort === 'klooster' ? 'r_klooster' : 'r_hal';
  const schilden = `<div class="schilden">${Array.from({ length: e.sterkte }, () => `<img src="${BEELD.schild}" alt="">`).join('')}</div>`;
  const sch = schattingKlaar(spel, e);
  const schHtml = sch ? `<div class="maakt" style="justify-content:center"><img src="${BEELD.kist}" alt="" style="width:44px;height:44px">${prijsHtml(sch)}</div>
    <button class="groteKnop" id="schatting" ${Object.values(sch).some(v => v > 0) ? '' : 'disabled'}><img src="${BEELD.kist}" alt="">Ophalen</button>` : '';
  openBlad(`<div class="kop"><img src="${BEELD[hoofd]}" alt=""><div><h2>${e.soort === 'klooster' ? 'Klooster' : 'Jarl ' + e.naam}</h2>${schilden}</div></div>
    ${schHtml}<div class="maakt" style="justify-content:center">${prijsHtml(Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v * f)])))}</div>
    <button class="groteKnop" id="plunder" ${winter || plunderOpSlot() ? 'disabled' : ''}>${winter ? ic('sneeuw') : plunderOpSlot() ? ic('slot') : `<img src="${BEELD.schip}" alt="">`}${plunderOpSlot() ? 'Plunderen vanaf level 2' : 'Plunder'}</button>`);
  w.zetKijk(e.x, e.z + 3, w.kijk.afstand);
  $('plunder').addEventListener('click', () => startStrijd(e));
  $('schatting')?.addEventListener('click', () => {
    const r = haalSchatting(spel, e); if (!r) return;
    const p = w.naarScherm(e.x, 1, e.z); let i = 0; for (const [g, v] of Object.entries(r)) if (v > 0) setTimeout(() => zweef(p.x - 30 + i++ * 30, p.y, g, v), i * 150);
    geluid.speel('munten', { volume: 0.7 }); werkGrondBij(true); bewaar(); sluitBlad();
  });
}
// Onbewoond eilandje rond je fjord: in bezit nemen (een paar mensen en een huis), daarna levert het elk uur hout en steen
function eilandjeBlad(e) {
  const eigen = spel.bezit?.[e.id], sch = eigen ? schattingKlaar(spel, e) : null, per = schattingPerUur(e);
  const fout = magInBezit(spel, e);
  openBlad(`<div class="kop"><img src="${BEELD.g_huis}" alt="" class="${eigen ? '' : 'grijs'}"><div><h2>${e.naam}</h2></div></div>
    <div class="maakt" style="justify-content:center">${prijsHtml(per)}<span>/uur</span></div>
    ${eigen ? `<div class="maakt" style="justify-content:center"><img src="${BEELD.kist}" alt="" style="width:44px;height:44px">${prijsHtml(sch)}</div>
      <button class="groteKnop" id="schatting" ${Object.values(sch).some(v => v > 0) ? '' : 'disabled'}><img src="${BEELD.kist}" alt="">Ophalen</button>`
    : `<button class="groteKnop" id="bezit" ${fout === 'hal' ? 'disabled' : ''}><img src="${BEELD.schip}" alt="">In bezit nemen ${prijsHtml(e.prijs, spel)}</button>`}`);
  w.zetKijk(e.x, e.z + 3, w.kijk.afstand);
  $('bezit')?.addEventListener('click', () => {
    const f = magInBezit(spel, e); if (f === 'geld') { tekort(e.prijs); return; } if (f) return;
    neemInBezit(spel, e); bewaar(); werkGrondBij(); geluid.speel('hoorn', { volume: 0.6 }); geluid.speel('strijdkreet', { volume: 0.4 }); sluitBlad();
    const zelfde = { x: w.kijk.x, z: w.kijk.z, a: w.kijk.afstand }; naarKaart(); w.zetKijk(zelfde.x, zelfde.z, zelfde.a, true);
  });
  $('schatting')?.addEventListener('click', () => {
    const r = haalSchatting(spel, e); if (!r) return;
    const p = w.naarScherm(e.x, 1, e.z); let i = 0; for (const [g, v] of Object.entries(r)) if (v > 0) setTimeout(() => zweef(p.x - 30 + i++ * 30, p.y, g, v), i * 150);
    geluid.speel('munten', { volume: 0.7 }); werkGrondBij(true); bewaar(); sluitBlad();
  });
}
$('naarHuis').addEventListener('click', () => naarThuis());

// =====================================================================
// STRIJD (aanvallen en verdedigen)
// =====================================================================
let strijd = null; // { st, sb, beeld, eiland, gekozen, kracht, rest }
function startStrijd(e) {
  modus = 'strijd'; w.leeg(); knoppenVoor('strijd'); w.zetSeizoen(false);
  const d = vijandData(e);
  const beeld = new EilandBeeld(w, { vorm: d.vorm, natuur: d.natuur, team: 'red' });
  const gebouwen = d.gebouwen.map((g, i) => ({ ...g, id: 'v' + i }));
  for (const g of gebouwen) beeld.zetGebouw(g);
  w.zetKust([...d.vorm.land.values()], { x: -40, z: -40, b: 80 });
  const st = strijdTegen(spel, e, { ...d, gebouwen });
  const sb = new StrijdBeeld(w, beeld, st, geluid, { aanvalTeam: 'blue' });
  strijd = { st, sb, beeld, eiland: e, groep: -1, gekozen: 0, kracht: null, rest: 0, aanval: true, eindeGetoond: false };
  sb.buitWolk = (ev) => { const s = w.naarScherm(ev.x, 1, ev.z); zweef(s.x, s.y, ev.soort, ev.n); geluid.speel('munten', { volume: 0.5 }); werkBuitBij(); };
  w.kijk.min = 8; w.kijk.max = 34; w.kijk.grens = 12; w.kijk.mx = 0; w.kijk.mz = 3;
  w.zetKijk(0, 4, innerWidth < innerHeight ? 25 : 20, true);
  w.tik = tikStrijd; w.elkeFrame.add(stapStrijd);
  maakStrijdKnoppen(); geluid.speel('hoorn', { volume: 0.8 });
}
function startVerdediging() {
  modus = 'strijd'; haalBubbelsWeg(); w.leeg(); knoppenVoor('strijd'); w.zetSeizoen(true);
  const beeld = new EilandBeeld(w, { vorm: thuisVorm, natuur: thuisNatuur, team: 'blue' });
  for (const g of spel.gebouwen) beeld.zetGebouw(g);
  w.zetKust([...thuisVorm.land.values()], { x: -40, z: -40, b: 80 });
  const aanvaller = winterAanvaller(spel);
  const st = strijdThuis(spel, thuisVorm, aanvaller);
  const sb = new StrijdBeeld(w, beeld, st, geluid, { aanvalTeam: 'red' });
  strijd = { st, sb, beeld, eiland: null, aanvaller, gekozen: -1, kracht: null, rest: 0, aanval: false, eindeGetoond: false };
  w.kijk.min = 8; w.kijk.max = 34; w.kijk.grens = 12; w.kijk.mx = 0; w.kijk.mz = 2;
  w.zetKijk(0, 2, innerWidth < innerHeight ? 25 : 20, true);
  w.tik = tikStrijd; w.elkeFrame.add(stapStrijd);
  maakStrijdKnoppen(); geluid.speel('hoorn', { volume: 0.9, toon: 0.85 });
  setTimeout(() => { if (strijd?.st === st) computerLandt(st); }, 1500);
}
function maakStrijdKnoppen() {
  const { st } = strijd;
  // schepen
  $('schepenBalk').innerHTML = strijd.aanval ? st.schepen.map((s, i) => `<button class="schipKaart" data-i="${i}"><img src="${BEELD['k_' + s.soort]}" alt=""><b>× ${s.aantal}</b></button>`).join('') : '';
  $('schepenBalk').querySelectorAll('.schipKaart').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, s = strijd.st.schepen[i]; if (s.geland) strijd.groep = strijd.groep === i ? -1 : i; else strijd.gekozen = i; werkSchepenBij(); geluid.speel('doek', { volume: 0.3 }); }));
  // krachten (in de winter alleen de bliksem)
  const namen = strijd.aanval ? ['heling', 'mist', 'bliksem'] : ['bliksem'];
  const icoon = { bliksem: 'zap', mist: 'mist', heling: 'heling' };
  $('krachten').innerHTML = `<div id="gunst"><span class="ic">${ic('gunst')}</span><b>0</b></div>` + namen.map(n => `<button class="kracht" data-k="${n}" aria-label="${KRACHTEN[n].naam}">${ic(icoon[n])}<span class="prijs"></span></button>`).join('');
  $('krachten').querySelectorAll('.kracht').forEach(b => b.addEventListener('click', () => { const n = b.dataset.k; strijd.kracht = strijd.kracht === n ? null : n; werkKrachtenBij(); geluid.speel('doek', { volume: 0.3 }); }));
  $('terug').innerHTML = ic('vlag'); toon('terug', strijd.aanval); $('voortgang').classList.toggle('thuis', !strijd.aanval);
  $('buitTeller').innerHTML = strijd.aanval ? ['hout', 'steen', 'zilver'].map(g => `<span class="gs" data-b="${g}"><img src="${BEELD[g]}" alt=""><b>0</b></span>`).join('') : '';
  werkSchepenBij(); werkKrachtenBij();
}
function werkSchepenBij() {
  if (!strijd) return; const { st } = strijd;
  if (strijd.aanval && (st.schepen[strijd.gekozen]?.geland || st.schepen[strijd.gekozen]?.onderweg)) { const v = st.volgendSchip(); strijd.gekozen = v ? v.i : -1; }
  // na het landen wordt een schipkaartje een groep: tik erop en de raaf stuurt alleen die groep
  if (strijd.groep >= 0 && !st.krijgers.some(k => !k.weg && k.kant === 'aanval' && k.schip === strijd.groep)) strijd.groep = -1;
  $('schepenBalk').querySelectorAll('.schipKaart').forEach(b => {
    const i = +b.dataset.i, s = st.schepen[i], levend = st.krijgers.filter(k => !k.weg && k.kant === 'aanval' && k.schip === i).length;
    b.classList.toggle('weg', s.onderweg || (s.geland && !levend)); b.classList.toggle('groep', s.geland && levend > 0);
    b.classList.toggle('gekozen', i === strijd.gekozen || (s.geland && i === strijd.groep));
    if (s.geland) b.querySelector('b').textContent = '× ' + levend;
  });
}
function werkKrachtenBij() {
  if (!strijd) return; const { st } = strijd;
  $('gunst').querySelector('b').textContent = st.gunst;
  $('krachten').querySelectorAll('.kracht').forEach(b => { const n = b.dataset.k, p = st.krachtPrijs[n]; b.querySelector('.prijs').textContent = p; b.disabled = st.gunst < p || !!st.uitslag; b.classList.toggle('klaar', strijd.kracht === n); });
  if (strijd.kracht && st.gunst < st.krachtPrijs[strijd.kracht]) strijd.kracht = null;
}
function werkBuitBij() {
  if (!strijd?.aanval) return;
  for (const el of $('buitTeller').querySelectorAll('.gs')) el.querySelector('b').textContent = strijd.st.buit[el.dataset.b];
}
function tikStrijd(x, z) {
  geluid.start();
  const s = strijd; if (!s || s.st.uitslag) return;
  const { st } = s;
  if (s.kracht) { if (st.kracht(s.kracht, x, z)) { s.kracht = null; werkKrachtenBij(); } return; }
  if (!s.aanval) return;
  const hex = xzNaarHex(x, z), t = st.vorm.land.get(sleutel(hex.q, hex.r));
  const opBinnenland = t && !t.kust;
  const kanLanden = s.gekozen >= 0 && st.schepen[s.gekozen] && !st.schepen[s.gekozen].geland && !st.schepen[s.gekozen].onderweg;
  const krijgers = st.krijgers.some(k => !k.weg);
  if (kanLanden && (!opBinnenland || !krijgers)) { st.land(s.gekozen, x, z); werkSchepenBij(); return; }
  if (krijgers && t) { st.stuurRaaf(x, z, strijd.groep ?? -1); return; }
  if (kanLanden) { st.land(s.gekozen, x, z); werkSchepenBij(); }
}
function stapStrijd(dt) {
  const s = strijd; if (!s) return;
  s.rest += dt;
  s.rest += dt * ((window.fjord.snel || 1) - 1); // tests mogen sneller
  while (s.rest >= 0.05) { s.rest -= 0.05; s.st.stap(0.05); }
  s.sb.verwerk(s.st.haalEv()); s.sb.stap(dt);
  const st = s.st, totaal = st.gebouwen.length, weg = st.gebouwen.filter(g => g.weg).length;
  $('voortgang').querySelector('i').style.width = (weg / totaal * 100) + '%';
  werkKrachtenBij(); werkSchepenBij();
  if (st.uitslag && !s.eindeGetoond) { s.eindeGetoond = true; setTimeout(() => toonUitslag(), 2600); }
}
$('terug').addEventListener('click', () => {
  if (!strijd || strijd.st.uitslag) return;
  if (!strijd.aanval) return; // je eigen eiland verlaat je niet
  strijd.st.einde(false);
});
function toonUitslag() {
  const s = strijd; if (!s) return; const { st } = s, gewonnen = st.uitslag.gewonnen;
  let html, erbij = {};
  if (s.aanval) {
    erbij = { ...st.buit };
    if (gewonnen) for (const k of Object.keys(erbij)) erbij[k] = Math.max(erbij[k], st.totaleBuit[k]);
    const echt = voegToe(spel, erbij);
    naTocht(spel, s.eiland, gewonnen);
    html = `<div class="uitslag"><img class="groot" src="${BEELD[gewonnen ? 'kist' : 'r_hal']}" alt="">
      <div class="prijsRij">${Object.entries(echt).map(([g, v]) => `<span><img src="${BEELD[g]}" alt="">+${v}</span>`).join('')}</div>
      <button class="groteKnop" id="naarHuisNa"><img src="${BEELD.g_hal}" alt=""></button></div>`;
    geluid.speel(gewonnen ? 'juich' : 'kreet', { volume: 0.7 });
  } else {
    // winter: gehouden = beloning, verloren = een deel kwijt
    if (gewonnen) { erbij = { zilver: 120 + 80 * spel.winters, hout: 150, steen: 150 }; voegToe(spel, erbij); }
    else { for (const k of Object.keys(spel.grond)) { erbij[k] = -Math.round(spel.grond[k] * s.aanvaller.buitVerlies); spel.grond[k] += erbij[k]; } }
    naWinter(spel, gewonnen);
    html = `<div class="uitslag"><img class="groot" src="${BEELD[gewonnen ? 'g_hal' : 'vijandSchip']}" alt="">
      <div class="prijsRij">${Object.entries(erbij).map(([g, v]) => `<span class="${v < 0 ? 'te' : ''}"><img src="${BEELD[g]}" alt="">${v > 0 ? '+' : ''}${v}</span>`).join('')}</div>
      <button class="groteKnop" id="naarHuisNa">${ic('zon')}</button></div>`;
    geluid.speel(gewonnen ? 'juich' : 'kreet', { volume: 0.7 });
  }
  bewaar();
  openBlad(html, () => { if (strijd === s) { strijd = null; naarThuis(); } });
  $('bladDicht').classList.add('verborgen');
  $('naarHuisNa').addEventListener('click', () => { $('bladDicht').classList.remove('verborgen'); sluitBlad(); });
}

// =====================================================================
// LEVELS
// =====================================================================
function werkLevelBij() {
  if (!spel) return; const s = levelStand(spel), pil = $('levelPil');
  if (s.uit) { pil.querySelector('img').src = BEELD.kist; pil.querySelector('b').textContent = 'Alle levels gehaald'; pil.querySelector('s').style.width = '100%'; pil.classList.remove('klaar'); return; }
  const t = s.volgende || s.taken[s.taken.length - 1];
  pil.querySelector('img').src = BEELD[t.beeld]; pil.querySelector('b').textContent = `Level ${s.level + 1} · ${s.nu}/${s.nodig} · ${t.doel}`;
  pil.querySelector('s').style.width = Math.round(s.nu / s.nodig * 100) + '%'; pil.classList.toggle('klaar', s.klaar);
  // een taak af: even oplichten en een hoorntje
  if (vorigeTaken !== null && s.nu > vorigeTaken && s.level === vorigLevel) { pil.classList.remove('taakAf'); void pil.offsetWidth; pil.classList.add('taakAf'); geluid.speel('hoorn', { volume: 0.35, toon: 1.2 }); }
  vorigeTaken = s.nu; vorigLevel = s.level;
  // alle taken af: na een tel een feestje, maar niet midden in iets anders
  if (s.klaar && modus === 'thuis' && $('blad').classList.contains('verborgen') && !feestGepland) { feestGepland = true; setTimeout(() => { feestGepland = false; if (modus === 'thuis' && $('blad').classList.contains('verborgen') && $('intro').classList.contains('verborgen')) levelFeest(); }, 900); }
}
let feestGepland = false, vorigeTaken = null, vorigLevel = null;
function levelKaart() {
  const s = levelStand(spel); if (s.uit) { openBlad(`<div class="levelKaart"><img class="groot" src="${BEELD.kist}" alt=""><h2>Koning van het noorden</h2></div>`); return; }
  if (s.klaar) { levelFeest(); return; }
  const rijen = s.taken.map(t => `<div class="taak ${t.klaar ? 'af' : ''}"><img src="${BEELD[t.beeld]}" alt=""><div class="midden"><div>${t.doel}</div>${t.nodig > 1 && !t.klaar ? `<div class="balkje"><i style="width:${Math.round(t.nu / t.nodig * 100)}%"></i></div>` : ''}</div><span class="vink">${t.klaar ? ic('vink') : t.nodig > 1 ? t.nu + '/' + t.nodig : ''}</span></div>`).join('');
  openBlad(`<div class="levelKaart"><div class="nr">Level ${s.level + 1}</div><h2>${s.l.naam}</h2>
    <p class="verhaal">${s.l.verhaal}</p><div class="taken">${rijen}</div>
    <div class="prijsRij">${prijsHtml(s.l.beloning)}</div><button class="groteKnop" id="levelOk">Aan de slag</button></div>`);
  $('levelOk').addEventListener('click', sluitBlad);
}
function levelFeest() {
  const s = levelStand(spel); if (!s.klaar || s.uit) return;
  const r = levelGehaald(spel); bewaar(); werkGrondBij(true);
  geluid.speel('juich', { volume: 0.6 }); geluid.speel('hoorn', { volume: 0.5 });
  openBlad(`<div class="levelKaart"><div class="nr">Level ${r.gehaald + 1} gehaald</div><h2>${LEVELS[r.gehaald].naam}</h2><img class="groot" src="${BEELD.kist}" alt="">
    <div class="prijsRij">${Object.entries(r.beloning).map(([g, v]) => `<span><img src="${BEELD[g]}" alt="">+${v}</span>`).join('')}</div>
    <button class="groteKnop" id="levelVerder">${LEVELS[spel.level] ? 'Level ' + (spel.level + 1) : 'Verder'}</button></div>`);
  $('levelVerder').addEventListener('click', () => { if (LEVELS[spel.level]) levelKaart(); else sluitBlad(); });
}
$('levelPil').addEventListener('click', () => { geluid.start(); levelKaart(); });

// ---------- wijzer: waar moet je tikken voor het doel van nu? ----------
const HINT = ['bouw:hal', 'bouw:huis', 'werkman:zagerij', 'werkman:groeve', 'bouw:huis', 'ophalen', 'bouw:toren', 'plunder:j0', 'plunder:k0', 'op:hal', 'smidse', 'plunder:j1,j2', 'winter', 'op:hal', 'plunder:j3', 'plunder:j4,j5', 'plunder:k0,k1,k2', 'op:hal', 'plunder:j6,j7', 'plunder:j8,j9'];
let laatsteTik = 0;
addEventListener('pointerdown', () => { laatsteTik = performance.now(); }, true);
function wijsDoel() {
  // geeft { x, y } op het scherm, of { el } voor een knop die moet oplichten, of null
  if (!spel || intro || !(modus === 'thuis' || modus === 'kaart') || !$('menu').classList.contains('verborgen') || !$('begin').classList.contains('verborgen')) return null;
  const s = levelStand(spel); if (s.uit || s.klaar) return null;
  const [soort, wat] = (s.volgende?.hint || '').split(':');
  const bladOpen = !$('blad').classList.contains('verborgen');
  const opTegel = (q, r, y = 0.4) => { const { x, z } = hexNaarXZ(q, r); const p = w.naarScherm(x, y, z); return { x: p.x, y: p.y }; };
  const gebouw = (type) => spel.gebouwen.find(g => g.type === type && !(g.bouwTot > Date.now()));
  if (modus === 'kaart') {
    if (soort === 'bezit') {
      if (bladOpen) return { el: $('bezit') };
      const e = EILANDEN.find(x => x.soort === 'leeg' && !spel.bezit?.[x.id]); if (!e) return null; const p = w.naarScherm(e.x, 0.5, e.z); return { x: p.x, y: p.y };
    }
    if (soort === 'plunder') {
      if (bladOpen) return { el: $('plunder') };
      const id = wat.split(',').find(i => !spel.verslagen[i]); const e = EILANDEN.find(x => x.id === id);
      if (e && kaartEilanden.some(k => k.e === e)) { const p = w.naarScherm(e.x, 0.5, e.z); return { x: p.x, y: p.y }; }
      return null;
    }
    return { el: $('naarHuis') };
  }
  // thuis
  if (soort === 'bouw' || soort === 'smidse') {
    const type = soort === 'smidse' ? 'smidse' : wat;
    if (soort === 'smidse' && gebouw('smidse')) { if (bladOpen) return { el: $('bladInhoud').querySelector('[data-smidse]:not([disabled])') }; const g = gebouw('smidse'); return opTegel(g.q, g.r, 1.2); }
    if (bladOpen) return { el: $('bladInhoud').querySelector(`.kaartje[data-type="${type}"]`) };
    // een lege plek dicht bij de hal
    const vrij = thuisVorm.binnen.filter(h => !spel.gebouwen.some(g => g.q === h.q && g.r === h.r)).sort((a, b) => Math.hypot(a.x, a.z) + (thuis?.beeld.heeftNatuur(a.q, a.r) ? 20 : 0) - Math.hypot(b.x, b.z) - (thuis?.beeld.heeftNatuur(b.q, b.r) ? 20 : 0))[0];
    return vrij ? opTegel(vrij.q, vrij.r) : null;
  }
  if (soort === 'ophalen') {
    if (bladOpen) return null;
    for (const [id, b] of thuis?.bubbels || []) return { x: parseFloat(b.style.left), y: parseFloat(b.style.top) - 50 };
    const g = spel.gebouwen.find(g => GEBOUWEN[g.type].maakt === 'hout'); return g ? opTegel(g.q, g.r, 1) : null;
  }
  if (soort === 'bezit') return bladOpen ? null : { el: $('naarZee') };
  if (soort === 'werkman') {
    const g = spel.gebouwen.filter(x => GEBOUWEN[x.type].natuur && (wat ? x.type === wat : x.niveau < halNiveau(spel))).sort((a, b) => Math.hypot(...Object.values(hexNaarXZ(a.q, a.r))) - Math.hypot(...Object.values(hexNaarXZ(b.q, b.r))))[0]; if (!g) return null;
    if (bladOpen) return { el: $('opwaarderen') || null }; return opTegel(g.q, g.r, 1.2);
  }
  if (soort === 'op') { const g = gebouw(wat); if (!g) return null; if (bladOpen) return { el: $('opwaarderen') }; return opTegel(g.q, g.r, 1.6); }
  if (soort === 'plunder') return bladOpen ? null : { el: $('naarZee') };
  if (soort === 'winter') return bladOpen ? null : { el: $(spel.seizoen === 'winter' ? 'verdedig' : 'naarZee') };
  return null;
}
let gewezen = null;
function stapWijzer() {
  const d = performance.now() - laatsteTik > 2200 ? wijsDoel() : null;
  const el = d?.el && !d.el.disabled ? d.el : null;
  if (gewezen && gewezen !== el) { gewezen.classList.remove('wijs'); gewezen = null; }
  if (el && el !== gewezen) { el.classList.add('wijs'); gewezen = el; }
  const pijl = $('wijzer');
  if (d && d.x !== undefined && d.x > 10 && d.y > 60 && d.x < innerWidth - 10 && d.y < innerHeight - 10) { pijl.style.left = d.x + 'px'; pijl.style.top = d.y + 'px'; pijl.classList.remove('verborgen'); }
  else pijl.classList.add('verborgen');
  requestAnimationFrame(stapWijzer);
}
requestAnimationFrame(stapWijzer);

// =====================================================================
// INTRO: de vloot vaart door de fjord naar huis
// =====================================================================
let intro = null;
function speelIntro(klaar) {
  naarThuis(); knoppenVoor(null); w.tik = () => {};
  const el = $('intro'); el.classList.remove('verborgen', 'weg'); $('introTitel').classList.remove('aan'); $('introTekst').classList.remove('aan');
  geluid.start(); geluid.sfeer(false);
  const schepen = [];
  for (let i = 0; i < 3; i++) { const s = maakSchip(w, 'blue'); w.groep.add(s); schepen.push({ s, x: -3 + i * 3.2, z0: 34 + i * 2.5, fase: i }); }
  const oud = { hoek: w.kijk.hoek, draai: w.kijk.draai, grens: w.kijk.grens };
  w.kijk.grens = 100; w.doelKijk = null;
  const teksten = [[0.6, 4.2, 'Noorwegen, het jaar 793.'], [4.8, 8.6, 'Jij bent de jarl van een klein eiland in de fjord.'], [9.2, 12.8, 'Bouw je dorp. Vaar uit. Word de sterkste jarl van het noorden.']];
  // camerapunten: [tijd, x, z, afstand, hoek, draai]
  const punten = [[0, 2, 42, 9, 0.16, -0.5], [5, 0, 30, 12, 0.24, -0.15], [10, 0, 16, 18, 0.5, 0.15], [14, 0, 4, 26, 0.85, 0.3], [17, 0, 2, innerWidth < innerHeight ? 30 : 24, oud.hoek, oud.draai]];
  const zacht = (f) => f * f * (3 - 2 * f);
  let t = 0, hoorn = [2.5, 11.5], tekst = -1;
  const stap = (dt) => {
    t += dt;
    let a = punten[0], b = punten[punten.length - 1];
    for (let i = 0; i < punten.length - 1; i++) if (t >= punten[i][0] && t <= punten[i + 1][0]) { a = punten[i]; b = punten[i + 1]; }
    const f = t >= b[0] ? 1 : zacht((t - a[0]) / (b[0] - a[0] || 1));
    const m = (k) => a[k] + (b[k] - a[k]) * f;
    w.kijk.x = m(1); w.kijk.z = m(2); w.kijk.afstand = m(3); w.kijk.hoek = m(4); w.kijk.draai = m(5);
    for (const sc of schepen) {
      const z = Math.max(9.5, sc.z0 - t * 1.9); sc.s.position.set(sc.x, Math.sin(t * 1.5 + sc.fase) * 0.05, z); sc.s.rotation.set(0, Math.PI, Math.sin(t + sc.fase) * 0.03);
      if (z > 9.6 && Math.random() < dt * 14) w.stof.zet({ x: sc.x + (Math.random() - 0.5) * 0.6, y: 0, z: z + 1.1, vz: 0.4, maat: 0.3, groei: 1.6, vervaag: true, duur: 1.2, r: 0.95, g: 0.97, b: 1 });
    }
    const nu = teksten.findIndex(([v, tot]) => t >= v && t < tot);
    if (nu !== tekst) { tekst = nu; const p = $('introTekst'); if (nu < 0) p.classList.remove('aan'); else { p.textContent = teksten[nu][2]; p.classList.add('aan'); } }
    if (hoorn.length && t > hoorn[0]) { hoorn.shift(); geluid.speel('hoorn', { volume: 0.7 }); }
    if (t > 12.6) $('introTitel').classList.add('aan');
    if (t > 15.6) el.classList.add('weg');
    if (t > 17.2) stop();
  };
  const stop = () => {
    if (!intro) return; w.elkeFrame.delete(stap); intro = null;
    for (const sc of schepen) w.groep.remove(sc.s);
    w.kijk.hoek = oud.hoek; w.kijk.draai = oud.draai; w.kijk.grens = oud.grens;
    el.classList.add('verborgen'); localStorage.setItem('fjordvuur-intro-gezien', '1');
    naarThuis(); klaar?.();
  };
  intro = { stop }; w.elkeFrame.add(stap);
}
$('introOver').addEventListener('click', () => intro?.stop());
$('menuIntro').addEventListener('click', () => { toon('menu', false); speelIntro(() => levelKaart()); });

// =====================================================================
// BEGIN, MENU, MAKERS, UPDATES
// =====================================================================
$('versieKnop').textContent = $('versieKnop2').textContent = 'Versie ' + VERSIE;
$('menuKnop').innerHTML = ic('menu');
async function start() {
  try {
    await w.laad(f => { $('laden').querySelector('i').style.width = Math.round(f * 100) + '%'; });
  } catch (e) { $('laden').outerHTML = '<p>Laden lukt niet. Probeer het later opnieuw.</p>'; throw e; }
  maakPlaatjes(); zetGsBeelden();
  spel = laadSpel() || nieuwSpel(Date.now(), { leeg: true }); natuurAanvullen(spel, thuisVorm); bewaar();
  // achtergrond op het beginscherm: je eigen eiland
  naarThuis(); knoppenVoor(null);
  toon('laden', false); toon('beginKnoppen', true);
  toonWijzigingenNaUpdate();
  window.fjord.klaar = true;
}
$('spelen').addEventListener('click', () => {
  geluid.start(); geluid.sfeer(spel.seizoen === 'winter'); toon('begin', false);
  if (!localStorage.getItem('fjordvuur-intro-gezien') && !spel.tochten && !Object.keys(spel.verslagen).length) speelIntro(() => levelKaart());
  else naarThuis();
});
$('menuKnop').addEventListener('click', () => { $('menuGeluid').textContent = geluid.aan ? 'Geluid uit' : 'Geluid aan'; $('menuOpnieuw').classList.remove('zeker'); $('menuOpnieuw').textContent = 'Opnieuw beginnen'; toon('menu', true); });
$('menuVerder').addEventListener('click', () => toon('menu', false));
$('menuGeluid').addEventListener('click', () => { geluid.start(); geluid.zetAan(!geluid.aan); $('menuGeluid').textContent = geluid.aan ? 'Geluid uit' : 'Geluid aan'; });
$('menuMakers').addEventListener('click', () => toonTekst(MAKERS));
$('menuOpnieuw').addEventListener('click', (e) => {
  const k = e.currentTarget; if (!k.classList.contains('zeker')) { k.classList.add('zeker'); k.textContent = 'Zeker? Tik nog een keer'; return; }
  spel = nieuwSpel(Date.now(), { leeg: true }); natuurAanvullen(spel, thuisVorm); bewaar(); toon('menu', false); speelIntro(() => levelKaart());
});
for (const id of ['versieKnop', 'versieKnop2']) $(id).addEventListener('click', () => toonTekst(wijzigingenHtml()));
$('tekstDicht').addEventListener('click', () => { if ($('nietMeer').checked) localStorage.setItem('fjordvuur-niet-meer', '1'); toon('tekstVenster', false); });
function toonTekst(html, nietMeer = false) { $('tekstInhoud').innerHTML = html; toon('nietMeerRij', nietMeer); toon('tekstVenster', true); }
function wijzigingenHtml() { return '<h2>Wat is er nieuw</h2>' + VERSIES.map(v => `<h3>${v.versie} · ${v.datum}</h3><ul>${v.tekst.map(t => `<li>${t}</li>`).join('')}</ul>`).join(''); }
function toonWijzigingenNaUpdate() {
  const gezien = localStorage.getItem('fjordvuur-versie-gezien'); localStorage.setItem('fjordvuur-versie-gezien', VERSIE);
  if (gezien && gezien !== VERSIE && !localStorage.getItem('fjordvuur-niet-meer')) toonTekst(wijzigingenHtml(), true);
}
const MAKERS = `<h2>Makers</h2>
<p><b>Krijgers, wapens en schilden:</b> KayKit Adventurers van Kay Lousberg (CC0).</p>
<p><b>Eilandtegels, gebouwen, bomen en wolken:</b> KayKit Medieval Hexagon Pack van Kay Lousberg (CC0). Gras iets groener gemaakt.</p>
<p><b>Munten:</b> KayKit Dungeon Remastered van Kay Lousberg (CC0).</p>
<p><b>Langschip:</b> Viking Boat van Quaternius (CC0), via Poly Pizza.</p>
<p><b>Vikinghelm:</b> Viking Helmet van Michael Fuchs (CC BY 3.0), via Poly Pizza.</p>
<p><b>Vuur en rook:</b> Kenney Particle Pack (CC0).</p>
<p><b>Raaf:</b> Flying Raven van Google Data Arts (CC BY 3.0), via Poly Pizza.</p>
<p><b>Geluid:</b> Freesound (CC0): Ali_6868, JoeDinesSound, Atrius1, magnuswaker, mglennsound, StevenMyat_, MrFossy, klavo1985, ReflektWave (zee en meeuwen), SoundsLikeYukon (raaf), Kinoton (donder), aidansamuel (hamer), craigsmith (instorten), WelvynZPorterSamples (strijdkreet), ldezem (bijl), Qvantor (heling), lastraindrop (winterwind), JohnBuhr (zwaard), helhel (mist). craigsmith en IENBA (gillen en paniek, CC0). Freesound (CC BY): skowix (brand), cetsoundcrew (katapult), Artninja (inslag), Hybrid_V (schild), qubodup (strijdgeroep), juskiddink (roeien). Kenney RPG Audio en Impact Sounds (CC0).</p>
<p><b>Iconen:</b> Lucide (ISC).</p>
<p><b>Techniek:</b> three.js (MIT), meshoptimizer (MIT).</p>`;

// updates: kijk bij openen, bij terugkomen en elk halfuur. Nooit vanzelf herladen.
const nieuwer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let nieuweVersie = null;
async function kijkUpdate() {
  if (nieuweVersie || document.visibilityState !== 'visible' || !navigator.onLine) return;
  try { const v = (await (await fetch('versie.json?t=' + Date.now(), { cache: 'no-store' })).json()).versie; if (v && nieuwer(v, VERSIE)) { nieuweVersie = v; $('menuKnop').classList.add('bolletje'); toon('bijwerken', true); toonBijwerkenBegin(); } } catch { }
}
function toonBijwerkenBegin() { if ($('bijwerkenBegin')) return; const k = $('bijwerken').cloneNode(true); k.id = 'bijwerkenBegin'; k.addEventListener('click', bijwerken); $('beginKnoppen').prepend(k); }
function bijwerken() { if (modus === 'strijd' && strijd && !strijd.st.uitslag) { toon('menu', false); return; } bewaar(); location.replace(location.pathname + '?v=' + nieuweVersie + '&bijgewerkt=' + Date.now()); }
$('bijwerken').addEventListener('click', bijwerken);
kijkUpdate(); document.addEventListener('visibilitychange', kijkUpdate); setInterval(kijkUpdate, 30 * 60 * 1000);
if (location.search.includes('bijgewerkt')) history.replaceState(null, '', location.pathname);

start();
