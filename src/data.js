// Vaste gegevens: gebouwen, krijgers, godenkrachten, eilanden. Geen three.js hier: ook bruikbaar in de tests (node).

export const GRONDSTOFFEN = ['hout', 'steen', 'zilver'];
export const MAX_NIVEAU = 5;

// Eén hex-tegel is 2 breed (plat-tot-plat). As-coördinaten (q, r).
export const WORTEL3 = Math.sqrt(3);
export const hexNaarXZ = (q, r) => ({ x: 2 * q + r, z: WORTEL3 * r });
export function xzNaarHex(x, z) {
  const rf = z / WORTEL3, qf = (x - rf) / 2;
  // afronden in kubus-coördinaten
  let q = Math.round(qf), r = Math.round(rf); const s = Math.round(-qf - rf);
  const dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s - (-qf - rf));
  if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
  return { q, r };
}
export const RICHTINGEN = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; // 0°, 60°, ... vanaf +x naar +z
export const hexAfstand = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export const sleutel = (q, r) => q + ',' + r;

// Gebouwen. hp en schade groeien per niveau met GROEI.
export const GROEI = 1.32;
export const GEBOUWEN = {
  hal:      { naam: 'Mede-hal', model: 'tavern', bewaart: ['hout', 'steen', 'zilver'], hp: 4100, straal: 1.05, schaal: 1.75, verdediging: { bereik: 5, schade: 16, tussen: 0.7, soort: 'pijl' }, kosten: { hout: 300, steen: 200, zilver: 250 } },
  // Bos en steengroeve zijn natuur (Bob 19-12-2026): ze liggen op het eiland, je bouwt ze niet. Verbeteren = meer werklui.
  // Interne namen 'zagerij' en 'groeve' blijven, zodat opgeslagen spellen gewoon doorlopen.
  zagerij:  { naam: 'Bos', model: 'trees_A_large', natuur: true, hp: 760, straal: 0.8, schaal: 1.0, maakt: 'hout', kosten: { hout: 60, steen: 40 } },
  groeve:   { naam: 'Steengroeve', model: 'mountain_B_grass', natuur: true, hp: 840, straal: 0.85, schaal: 0.55, maakt: 'steen', kosten: { hout: 90, steen: 20 } },
  markt:    { naam: 'Markt', model: 'market', hp: 840, straal: 0.85, schaal: 1.0, maakt: 'zilver', kosten: { hout: 120, steen: 80 } },
  huis:     { naam: 'Woonhuis', model: 'home_A', bewaart: ['hout', 'steen'], hp: 600, straal: 0.8, schaal: 2.0, kosten: { hout: 100, steen: 50 } },
  smidse:   { naam: 'Smidse', model: 'blacksmith', hp: 900, straal: 0.85, schaal: 1.4, kosten: { hout: 160, steen: 160 } },
  bron:     { naam: 'Mímirs bron', model: 'well', hp: 700, straal: 0.75, schaal: 2.2, kosten: { hout: 80, steen: 140, zilver: 60 } },
  toren:    { naam: 'Uitkijktoren', model: 'tower_A', hp: 960, straal: 0.75, schaal: 1.45, verdediging: { bereik: 6.5, schade: 22, tussen: 1.0, soort: 'pijl' }, kosten: { hout: 140, steen: 90 } },
  werp:     { naam: 'Werptoren', model: 'tower_catapult', hp: 1120, straal: 0.8, schaal: 1.35, verdediging: { bereik: 8.5, min: 2.4, schade: 55, tussen: 3.2, plons: 1.35, soort: 'steen' }, kosten: { hout: 180, steen: 220 } },
  wacht:    { naam: 'Wachthuis', model: 'barracks', hp: 2000, straal: 0.9, schaal: 1.2, verdediging: { bereik: 4.2, schade: 9, tussen: 0.45, soort: 'pijl' }, kosten: { hout: 260, steen: 300 } },
  klooster: { naam: 'Klooster', model: 'church', bewaart: ['hout', 'steen', 'zilver'], hp: 1200, straal: 0.85, schaal: 1.6, alleenVijand: true },
  molen:    { naam: 'Molen', model: 'windmill', hp: 640, straal: 0.85, schaal: 1.5, alleenVijand: true },
};
// Hoeveel van elk gebouw mag er staan, per niveau van de mede-hal (index 1..5).
// Voor bos en steengroeve: hoeveel plekken er op het eiland vrijkomen (vanzelf, zie natuurAanvullen).
export const AANTAL = {
  hal:     [0, 1, 1, 1, 1, 1],
  zagerij: [0, 2, 2, 3, 3, 4],
  groeve:  [0, 2, 2, 2, 3, 3],
  markt:   [0, 1, 1, 2, 2, 3],
  huis:    [0, 2, 3, 4, 5, 6],
  smidse:  [0, 0, 1, 1, 1, 1],
  bron:    [0, 0, 1, 1, 1, 1],
  toren:   [0, 2, 2, 3, 4, 4],
  werp:    [0, 0, 1, 1, 2, 2],
  wacht:   [0, 0, 0, 1, 1, 2],
};
export const BOUWBAAR = Object.keys(AANTAL).filter(t => t !== 'hal' && !GEBOUWEN[t].natuur);
export const NATUUR = Object.keys(AANTAL).filter(t => GEBOUWEN[t].natuur);
export const BOUWTIJD = 3.2; // seconden: steigers en hamers, geen wachttijd om te kopen

export function kosten(type, niveau) { // kosten om naar dit niveau te gaan (1 = nieuw bouwen)
  if (type === 'hal' && niveau === 1) return { hout: 200, steen: 120 }; // de eerste hal: van wat je op de boot meenam
  if (GEBOUWEN[type].natuur && niveau === 1) return {}; // de eerste werkman in een bos of groeve: alleen een vrije werkman nodig
  const k = GEBOUWEN[type].kosten || {}, f = Math.pow(niveau, 1.75);
  return Object.fromEntries(Object.entries(k).map(([g, v]) => [g, Math.round(v * f / 10) * 10]));
}
export const hpVan = (type, niveau) => Math.round(GEBOUWEN[type].hp * Math.pow(GROEI, niveau - 1));
export const schadeVan = (type, niveau) => GEBOUWEN[type].verdediging.schade * Math.pow(GROEI, niveau - 1);
// Opbrengst per minuut en opslag (minuten werk) van een grondstofgebouw
export const opbrengst = (niveau) => 14 * niveau * (1 + niveau * 0.25);
export const OPSLAG_MIN = 45;

// Krijgers. plek = hoeveel ruimte in een schip.
export const KRIJGERS = {
  berserker:   { naam: 'Berserker', model: 'barbarian', hp: 240, schade: 26, tussen: 1.0, bereik: 0.35, snel: 1.65, plek: 1, wapens: ['1H_Axe', '1H_Axe_Offhand'], helm: true, slag: '1H_Melee_Attack_Chop', vanaf: 1 },
  schildmaagd: { naam: 'Schildmaagd', model: 'rogue', hp: 680, schade: 13, tussen: 0.9, bereik: 0.35, snel: 1.15, plek: 2, voorkeur: 'verdediging', helm: true, extra: ['shield_round_color', 'axe_1handed'], slag: '1H_Melee_Attack_Chop', vanaf: 1 },
  bijlwerper:  { naam: 'Bijlwerper', model: 'rogue_hooded', hp: 150, schade: 20, tussen: 1.25, bereik: 4.2, snel: 1.35, plek: 1, extra: ['axe_1handed'], slag: 'Throw', werp: true, vanaf: 2 },
  volva:       { naam: 'Völva', model: 'mage', hp: 190, schade: 30, tussen: 1.7, bereik: 3.4, plons: 1.25, snel: 1.1, plek: 2, wapens: ['2H_Staff'], slag: 'Spellcast_Shoot', vanaf: 3 },
};
export const SMIDSE_GROEI = 1.16; // per smidse-niveau van een krijger
export const smidseKosten = (niveau) => ({ steen: Math.round(120 * Math.pow(niveau + 1, 1.7) / 10) * 10, zilver: Math.round(60 * Math.pow(niveau + 1, 1.6) / 10) * 10 });
export const schepenVoor = (halNiveau) => [0, 2, 2, 3, 3, 4][halNiveau] || 2;
export const ruimtePerSchip = (huizen) => 4 + huizen;

// Godenkrachten. Gunst krijg je bij het begin (Mímirs bron) en voor elk gebouw dat valt.
export const KRACHTEN = {
  bliksem: { naam: 'Thors bliksem', prijs: 3, erbij: 1, schade: 260, straal: 1.3 },
  mist:    { naam: 'Njords mist', prijs: 2, erbij: 1, straal: 3.0, duur: 9 },
  heling:  { naam: 'Friggs heling', prijs: 3, erbij: 1, straal: 2.4, duur: 5, perSec: 38 },
};
export const startGunst = (bronNiveau) => 6 + 2 * bronNiveau;

// Seizoenen: na zoveel tochten komt de winter, met een aanval op je eigen eiland.
export const TOCHTEN_PER_ZOMER = 3;

// Eilanden op de zeekaart
export const JARLS = ['Ragnvald', 'Sigrun', 'Hallbjorn', 'Thyra', 'Eystein', 'Gunnhild', 'Ketil', 'Asta', 'Brand', 'Ulfhild'];
export function eilandLijst() {
  const lijst = [];
  // tien jarls, steeds sterker, in een spiraal rond je eigen eiland
  for (let i = 0; i < 10; i++) {
    const hoek = -0.6 + i * 0.95, afst = 9 + i * 2.3;
    lijst.push({ id: 'j' + i, soort: 'jarl', naam: JARLS[i], sterkte: i + 1, x: Math.cos(hoek) * afst, z: Math.sin(hoek) * afst * 0.8, zaad: 1000 + i * 77 });
  }
  // kloosters: weinig verdediging, veel zilver
  for (const [i, [x, z]] of [[-2, -11], [17, -12], [11, 23]].entries()) lijst.push({ id: 'k' + i, soort: 'klooster', naam: 'Klooster', sterkte: 2 + i * 3, x, z, zaad: 5000 + i * 31 });
  return lijst;
}
// Welke eilanden zie je? De eerste twee jarls en het eerste klooster meteen; elk verslagen eiland laat de volgende zien.
export function zichtbaar(eilanden, verslagen) {
  const jarls = eilanden.filter(e => e.soort === 'jarl'), n = jarls.filter(e => verslagen[e.id]).length;
  const kl = eilanden.filter(e => e.soort === 'klooster');
  return new Set([...jarls.slice(0, n + 2).map(e => e.id), ...kl.filter((e, i) => i === 0 || n >= i * 3).map(e => e.id)]);
}
export function buit(eiland) {
  const s = eiland.sterkte;
  if (eiland.soort === 'klooster') return { hout: 40 * s, steen: 30 * s, zilver: 160 + 110 * s };
  return { hout: 180 + 150 * s, steen: 140 + 130 * s, zilver: 60 + 70 * s };
}

// Levels: één doel per level, zoals in een echt spel. tel(spel) geeft [nu, nodig].
const verslagen = (s, ids) => ids.filter(id => s.verslagen[id]).length;
const telType = (s, t, niv = 1) => s.gebouwen.filter(g => g.type === t && g.niveau >= niv && !(g.bouwTot > Date.now())).length;
const hal = (s) => (s.gebouwen.find(g => g.type === 'hal') || { niveau: 1 }).niveau;
export const LEVELS = [
  { naam: 'Aan land', doel: 'Bouw je mede-hal', beeld: 'g_hal', tel: s => [Math.min(1, telType(s, 'hal')), 1], beloning: { hout: 150, steen: 100 } },
  { naam: 'Een dak', doel: 'Bouw een woonhuis voor je werklui', beeld: 'g_huis', tel: s => [Math.min(1, telType(s, 'huis')), 1], beloning: { hout: 100 } },
  { naam: 'Houthakkers', doel: 'Zet een werkman aan het werk in het bos', beeld: 'g_zagerij', tel: s => [Math.min(1, telType(s, 'zagerij')), 1], beloning: { steen: 80 } },
  { naam: 'Steenhouwers', doel: 'Zet een werkman aan het werk in de steengroeve', beeld: 'g_groeve', tel: s => [Math.min(1, telType(s, 'groeve')), 1], beloning: { hout: 120 } },
  { naam: 'Het eerste dorp', doel: 'Bouw een tweede woonhuis', beeld: 'g_huis', tel: s => [Math.min(2, telType(s, 'huis')), 2], beloning: { steen: 150 } },
  { naam: 'Hout voor de winter', doel: 'Haal 300 hout op uit het bos', beeld: 'hout', tel: s => [Math.min(300, s.stats?.hout || 0), 300], beloning: { zilver: 100 } },
  { naam: 'De wacht', doel: 'Bouw een uitkijktoren', beeld: 'g_toren', tel: s => [Math.min(1, telType(s, 'toren')), 1], beloning: { zilver: 80 } },
  { naam: 'De eerste tocht', doel: 'Plunder het eiland van Jarl Ragnvald', beeld: 'r_hal', tel: s => [verslagen(s, ['j0']), 1], beloning: { hout: 200, steen: 200 } },
  { naam: 'Zilver uit het klooster', doel: 'Plunder het klooster', beeld: 'r_klooster', tel: s => [verslagen(s, ['k0']), 1], beloning: { zilver: 200 } },
  { naam: 'Een grotere hal', doel: 'Maak je mede-hal niveau 2', beeld: 'g_hal', tel: s => [Math.min(2, hal(s)), 2], beloning: { hout: 300, steen: 300 } },
  { naam: 'Het vuur van de smid', doel: 'Bouw een smidse en maak een krijger sterker', beeld: 'g_smidse', tel: s => [Math.min(1, Object.values(s.smidse).reduce((a, b) => a + b, 0)), 1], beloning: { zilver: 250 } },
  { naam: 'Twee jarls', doel: 'Versla Jarl Sigrun en Jarl Hallbjorn', beeld: 'r_hal', tel: s => [verslagen(s, ['j1', 'j2']), 2], beloning: { hout: 500, steen: 500 } },
  { naam: 'De lange winter', doel: 'Houd je eiland in de winter', beeld: 'g_toren', tel: s => [Math.min(1, s.stats?.winterGehouden || 0), 1], beloning: { zilver: 400 } },
  { naam: 'Jarl van de fjord', doel: 'Maak je mede-hal niveau 3', beeld: 'g_hal', tel: s => [Math.min(3, hal(s)), 3], beloning: { hout: 800, steen: 800 } },
  { naam: 'Jarl Thyra', doel: 'Versla Jarl Thyra', beeld: 'r_hal', tel: s => [verslagen(s, ['j3']), 1], beloning: { zilver: 600 } },
  { naam: 'Het oosten', doel: 'Versla Jarl Eystein en Jarl Gunnhild', beeld: 'r_hal', tel: s => [verslagen(s, ['j4', 'j5']), 2], beloning: { hout: 1200, steen: 1200 } },
  { naam: 'Rijk aan zilver', doel: 'Plunder alle drie de kloosters', beeld: 'r_klooster', tel: s => [verslagen(s, ['k0', 'k1', 'k2']), 3], beloning: { zilver: 1200 } },
  { naam: 'De grote hal', doel: 'Maak je mede-hal niveau 5', beeld: 'g_hal', tel: s => [Math.min(5, hal(s)), 5], beloning: { hout: 2000, steen: 2000 } },
  { naam: 'Ketil en Asta', doel: 'Versla Jarl Ketil en Jarl Asta', beeld: 'r_hal', tel: s => [verslagen(s, ['j6', 'j7']), 2], beloning: { zilver: 1500 } },
  { naam: 'Koning van het noorden', doel: 'Versla Jarl Brand en Jarl Ulfhild', beeld: 'r_hal', tel: s => [verslagen(s, ['j8', 'j9']), 2], beloning: { zilver: 3000 } },
];

// Verdedigers die uit een gebouw komen als er aanvallers in de buurt zijn. n = niveau van de hal van dat eiland.
const rij = (soort, aantal) => Array.from({ length: Math.max(0, aantal) }, () => soort);
export const VERDEDIGERS = {
  hal: (n) => [...rij('berserker', 1 + Math.ceil(n / 2)), ...rij('schildmaagd', Math.floor(n / 3))],
  huis: () => ['berserker'],
  wacht: (n) => ['schildmaagd', ...rij('berserker', 1 + Math.floor(n / 4))],
};

// Korte opdracht per level, zoals een missie in een campagne (B1, hooguit twee zinnen)
export const VERHAAL = [
  'Je schepen liggen op het strand van een leeg eiland. Er is bos en steen, maar nog geen dorp. Begin met een hal.',
  'Wie gaat er werken? Bouw eerst een huis. Elk huis geeft je twee werklui.',
  'Het bos staat vol bomen, maar zonder houthakker komt er geen hout. Tik op het bos en zet een werkman aan het werk.',
  'Ook steen komt niet vanzelf. Stuur een werkman naar de steengroeve.',
  'Je volk groeit. Er is een dak nodig voor nieuwe werklui.',
  'De winter komt eraan. Zonder hout geen vuur en geen schepen.',
  'Wie de zee op gaat, moet het dorp bewaken. Bouw een uitkijktoren.',
  'Jarl Ragnvald woont op het eiland hiernaast. Zijn hal zit vol hout en steen. Tijd voor je eerste tocht.',
  'Op een klein eiland staat een klooster vol zilver. Er zijn bijna geen verdedigers.',
  'Een sterke jarl heeft een grote hal. Dan kun je meer bouwen en meer schepen uitsturen.',
  'De smid maakt betere bijlen en schilden. Daarmee worden je krijgers sterker.',
  'Sigrun en Hallbjorn hebben gehoord wat je deed. Kom ze voor.',
  'Als de fjord bevriest, komen zij naar jou. Zorg dat je torens klaarstaan.',
  'Je naam wordt bekend in het noorden. Laat zien dat je hal de grootste is.',
  'Jarl Thyra heeft werptorens en een wachthuis. Neem je beste krijgers mee.',
  'In het oosten wonen twee machtige jarls. Hun eilanden zijn groot en goed verdedigd.',
  'Drie kloosters, drie schatkisten. Haal al het zilver op.',
  'Een koning heeft een hal die van ver te zien is.',
  'Ketil en Asta zijn de sterkste jarls tot nu toe. Gebruik je godenkrachten goed.',
  'Nog twee jarls staan tussen jou en de troon van het noorden.',
];
