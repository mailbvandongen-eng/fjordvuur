// Maakt assets/catalogus.json: elk model en geluid met grootte, driehoeken, textuur, bron, maker en licentie.
// node tools/assets.mjs   (bekijk op assets.html)
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = new URL('..', import.meta.url).pathname;
const BRON = (n) => {
  if (['barbarian', 'rogue', 'rogue_hooded', 'mage', 'bewegingen', 'axe_1handed', 'shield_round_color', 'shield_round_barbarian', 'arrow'].includes(n)) return { bron: 'KayKit Character Pack: Adventurers 1.0', maker: 'Kay Lousberg', licentie: 'CC0', url: 'https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0' };
  if (['munten', 'kist'].includes(n)) return { bron: 'KayKit Dungeon Remastered 1.0', maker: 'Kay Lousberg', licentie: 'CC0', url: 'https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0' };
  if (n === 'langschip') return { bron: 'Viking Boat (Poly Pizza)', maker: 'Quaternius', licentie: 'CC0', url: 'https://poly.pizza/m/J7SCPiNoSy' };
  if (n === 'helm') return { bron: 'Viking Helmet (Poly Pizza)', maker: 'Michael Fuchs', licentie: 'CC BY 3.0', url: 'https://poly.pizza/m/apPuLbVJ4N5' };
  if (n === 'raaf') return { bron: 'Flying Raven (Poly Pizza)', maker: 'Google Data Arts', licentie: 'CC BY 3.0', url: 'https://poly.pizza/m/p4puYPVor6' };
  return { bron: 'KayKit Medieval Hexagon Pack 1.0', maker: 'Kay Lousberg', licentie: 'CC0', url: 'https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0', textuur: 'gedeelde kleurenkaart hexagons_medieval.png (1024 px, gras groener gemaakt)' };
};
const oud = fs.existsSync(root + 'assets/catalogus.json') ? JSON.parse(fs.readFileSync(root + 'assets/catalogus.json', 'utf8')) : { modellen: [] };
const bekend = new Set(oud.modellen.map(m => m.naam));
const modellen = [];
for (const f of fs.readdirSync(root + 'assets/modellen').sort()) {
  const naam = f.replace('.glb', ''), doc = await io.read(root + 'assets/modellen/' + f);
  let tris = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() || p.getAttribute('POSITION').getCount()) / 3;
  const tex = doc.getRoot().listTextures().map(t => { const s = t.getSize(); return s ? Math.max(...s) : 0; });
  modellen.push({ naam, bestand: 'assets/modellen/' + f, kB: Math.round(fs.statSync(root + 'assets/modellen/' + f).size / 1024), driehoeken: Math.round(tris), textuurPx: tex.length ? Math.max(...tex) : 0, bewegingen: doc.getRoot().listAnimations().length, nieuw: !bekend.has(naam), ...BRON(naam) });
}
const g = JSON.parse(fs.readFileSync(root + 'assets/geluid/bronnen.json', 'utf8'));
const geluiden = fs.readdirSync(root + 'assets/geluid').filter(f => f.endsWith('.mp3')).sort().map(f => {
  const n = f.replace('.mp3', ''), b = g[n] || {};
  return { naam: n, bestand: 'assets/geluid/' + f, kB: Math.round(fs.statSync(root + 'assets/geluid/' + f).size / 1024), bron: b.url || b.bron, maker: b.username || 'Kenney', licentie: b.license ? (b.license.includes('zero') ? 'CC0' : 'CC BY 4.0'.replace('4.0', b.license.includes('3.0') ? '3.0' : '4.0')) : (b.license || 'CC0'), titel: b.name || b.bestand };
});
fs.writeFileSync(root + 'assets/catalogus.json', JSON.stringify({ gemaakt: new Date().toISOString().slice(0, 10), modellen, geluiden }, null, 1));
console.log(modellen.length, 'modellen,', geluiden.length, 'geluiden');
