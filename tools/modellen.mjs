// Maakt de modellen klein voor het spel. Bronnen staan in /tmp/fjord-dl (zie README: "Modellen opnieuw").
// node tools/modellen.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, resample, meshopt, quantize } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const DL = '/tmp/fjord-dl';
const KAY = `${DL}/kay`, HEX = `${DL}/hex/addons/kaykit_medieval_hexagon_pack/Assets/gltf`, DUN = `${DL}/dung/addons/kaykit_dungeon_remastered/Assets/gltf`;
const UIT = new URL('../assets/modellen/', import.meta.url).pathname; fs.mkdirSync(UIT, { recursive: true });
const weg = (a) => { for (const c of a.listChannels()) c.dispose(); for (const sm of a.listSamplers()) sm.dispose(); a.dispose(); };
const klein = (doc, zonderTex) => {
  // zonder textuur: de UV's moeten blijven (het spel zet de gedeelde kleurenkaart erop)
  if (zonderTex) { for (const t of doc.getRoot().listTextures()) t.dispose(); }
  return doc.transform(dedup(), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
};
// Figuren (KayKit Adventurers): alle vier hetzelfde skelet, bewegingen één keer apart
const BEWEGINGEN = ['Idle', 'Walking_A', 'Running_A', 'Hit_A', 'Death_A', 'Death_A_Pose', 'Throw', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal',
  '2H_Melee_Attack_Chop', '2H_Melee_Attack_Spin', '2H_Melee_Idle', 'Spellcast_Shoot', 'Spellcast_Raise', 'Cheer', 'Block', 'Interact', 'Jump_Full_Short', 'Unarmed_Idle'];
for (const naam of ['Barbarian', 'Rogue', 'Rogue_Hooded', 'Mage']) {
  const doc = await io.read(`${KAY}/Characters/gltf/${naam}.glb`);
  for (const a of doc.getRoot().listAnimations()) weg(a);
  await klein(doc); await io.write(UIT + naam.toLowerCase() + '.glb', doc);
}
{
  const doc = await io.read(`${KAY}/Characters/gltf/Barbarian.glb`);
  const namen = doc.getRoot().listAnimations().map(a => a.getName());
  for (const b of BEWEGINGEN) if (!namen.includes(b)) console.log('MIST beweging', b);
  for (const a of doc.getRoot().listAnimations()) {
    if (!BEWEGINGEN.includes(a.getName())) { weg(a); continue; }
    for (const c of a.listChannels()) if (c.getTargetPath() === 'scale') { const sm = c.getSampler(); c.dispose(); sm?.dispose(); }
  }
  for (const m of doc.getRoot().listMeshes()) m.dispose();
  for (const t of doc.getRoot().listTextures()) t.dispose();
  for (const n of doc.getRoot().listNodes()) if (n.getSkin()) n.setSkin(null);
  await doc.transform(resample({ tolerance: 1e-3 }), dedup(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + 'bewegingen.glb', doc);
}
for (const naam of ['axe_1handed', 'shield_round_color', 'shield_round_barbarian', 'arrow']) {
  const doc = await io.read(`${KAY}/Assets/gltf/${naam}.gltf`); await klein(doc); await io.write(UIT + naam + '.glb', doc);
}
// Eilandtegels, gebouwen en natuur (KayKit Medieval Hexagon): één gedeelde kleurenkaart, die laadt het spel apart
const HEXLIJST = {
  'tiles/base': ['hex_grass', 'hex_water', 'hex_grass_sloped_high', 'hex_grass_sloped_low'], 'tiles/coast': ['hex_coast_A', 'hex_coast_B', 'hex_coast_C', 'hex_coast_D'],
  'decoration/nature': ['trees_A_large', 'trees_A_medium', 'trees_B_large', 'trees_B_medium', 'tree_single_A', 'tree_single_B', 'rock_single_A', 'rock_single_C', 'rock_single_E', 'hills_A_trees', 'hills_B_trees', 'mountain_A_grass_trees', 'mountain_B_grass', 'cloud_big', 'cloud_small'],
  'decoration/props': ['tent', 'weaponrack', 'resource_lumber', 'resource_stone', 'barrel', 'crate_A_big', 'crate_long_A', 'sack', 'flag_blue', 'flag_red', 'target', 'wheelbarrow'],
  'buildings/neutral': ['projectile_catapult', 'fence_wood_straight', 'building_destroyed', 'building_scaffolding', 'building_dirt', 'building_grain', 'building_stage_A', 'building_stage_B', 'building_stage_C'],
};
const GEB = ['tavern', 'lumbermill', 'mine', 'market', 'blacksmith', 'tower_A', 'tower_catapult', 'barracks', 'home_A', 'home_B', 'well', 'church', 'windmill'];
for (const kl of ['blue', 'red']) HEXLIJST['buildings/' + kl] = GEB.map(g => `building_${g}_${kl}`);
for (const [map, lijst] of Object.entries(HEXLIJST)) for (const naam of lijst) {
  const doc = await io.read(`${HEX}/${map}/${naam}.gltf`); await klein(doc, true); await io.write(UIT + naam.replace(/^building_/, '') + '.glb', doc);
}
// kleurenkaart: python3 -I tools/atlas.py (gras groener)
// Munten en kist (KayKit Dungeon), langschip (Quaternius), raaf (Google Data Arts)
for (const [bron, naam] of [[`${DUN}/coin_stack_large.gltf.glb`, 'munten'], [`${DUN}/chest_gold.glb`, 'kist'], [`${DL}/vikingboat.glb`, 'langschip'], [`${DL}/raaf_p4puYPVor6.glb`, 'raaf'], [`${DL}/helm_apPuLbVJ4N5.glb`, 'helm']]) {
  const doc = await io.read(bron); await doc.transform(dedup(), prune()); await io.write(UIT + naam + '.glb', doc);
}
let tot = 0; for (const f of fs.readdirSync(UIT)) { const s = fs.statSync(UIT + f).size; tot += s; }
console.log(fs.readdirSync(UIT).length, 'modellen,', (tot / 1024).toFixed(0), 'kB');
