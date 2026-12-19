// Een eiland in beeld: hex-tegels met strand, bomen, gebouwen, levensbalken, steigers en puin.
import { THREE } from './wereld.js';
import { GEBOUWEN, hexNaarXZ, sleutel } from './data.js';

// Kusttegels: aantal waterkanten op een rij → tegel + eerste waterkant van die tegel (gemeten in de bron)
const KUST = { 1: ['hex_coast_A', 1], 2: ['hex_coast_B', 1], 3: ['hex_coast_C', 0], 4: ['hex_coast_D', 5] };
const ZESTIG = Math.PI / 3;

// Langste rij waterkanten (rond): geeft [lengte, begin]
function waterRij(rand) {
  let best = [0, 0];
  for (let s = 0; s < 6; s++) {
    if (!rand[s] || rand[(s + 5) % 6]) continue; // begin van een rij
    let n = 0; while (n < 6 && rand[(s + n) % 6]) n++;
    if (n > best[0]) best = [n, s];
  }
  if (!best[0] && rand.every(Boolean)) best = [4, 0];
  return best;
}
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

export class EilandBeeld {
  constructor(wereld, { vorm, natuur = [], team = 'blue', ouder = null, x = 0, z = 0, schaal = 1 }) {
    this.w = wereld; this.vorm = vorm; this.team = team;
    this.groep = new THREE.Group(); this.groep.position.set(x, schaal < 1 ? -0.06 : 0, z); this.groep.scale.setScalar(schaal);
    (ouder || wereld.groep).add(this.groep);
    this.gebouwen = new Map(); this.balken = new Set(); this.natuurLijst = natuur;
    this.maakTegels();
  }
  // Tegels en natuur staan stil: die tekenen we in één keer per soort (instancing), dat scheelt veel werk voor de telefoon.
  maakTegels() {
    const lijst = new Map(); // naam -> [{m4, sleutel}]
    const zet = (naam, x, z, draai, sl) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), draai), new THREE.Vector3(1, 1, 1)); (lijst.get(naam) || lijst.set(naam, []).get(naam)).push({ m, sl }); };
    for (const h of this.vorm.land.values()) {
      let naam = 'hex_grass', draai = 0;
      if (h.kust) {
        const [n, begin] = waterRij(h.rand);
        const [tegel, bronBegin] = KUST[Math.min(4, Math.max(1, n))];
        naam = tegel; draai = -(begin - bronBegin) * ZESTIG;
      }
      zet(naam, h.x, h.z, draai, null);
    }
    for (const n of this.natuurLijst || []) { const { x, z } = hexNaarXZ(n.q, n.r); zet(n.soort, x, z, n.draai * ZESTIG, sleutel(n.q, n.r)); }
    this.plekken = new Map(); // sleutel -> [{mesh, i}]
    for (const [naam, items] of lijst) {
      const bron = this.w.mod[naam].scene; bron.updateMatrixWorld(true);
      bron.traverse(o => {
        if (!o.isMesh) return;
        const im = new THREE.InstancedMesh(o.geometry, naam.startsWith('hex_') ? this.w.tegelMat : o.material, items.length);
        im.castShadow = !naam.startsWith('hex_'); im.receiveShadow = true;
        items.forEach((it, i) => { im.setMatrixAt(i, it.m.clone().multiply(o.matrixWorld)); if (it.sl) (this.plekken.get(it.sl) || this.plekken.set(it.sl, []).get(it.sl)).push({ im, i }); });
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); this.groep.add(im);
      });
    }
  }
  haalNatuurWeg(q, r) {
    const l = this.plekken?.get(sleutel(q, r)); if (!l) return;
    const nul = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const { im, i } of l) { im.setMatrixAt(i, nul); im.instanceMatrix.needsUpdate = true; }
    this.plekken.delete(sleutel(q, r));
  }
  heeftNatuur(q, r) { return this.plekken?.has(sleutel(q, r)); }

  // ---------- gebouwen ----------
  modelVoor(type) { const d = GEBOUWEN[type]; return d.natuur ? d.model : d.model + '_' + this.team; } // natuur heeft geen teamkleur
  zetGebouw(g, { sleutelId = g.id } = {}) {
    const d = GEBOUWEN[g.type], { x, z } = hexNaarXZ(g.q, g.r);
    const houder = new THREE.Group(); houder.position.set(x, 0, z);
    const model = this.w.kloon(this.modelVoor(g.type));
    const s = d.schaal * (1 + (g.niveau - 1) * 0.045);
    model.scale.setScalar(s); model.rotation.y = Math.floor(hash(g.type + g.q + ',' + g.r) * 6) * ZESTIG + (g.type === 'hal' ? 0 : 0);
    houder.add(model);
    if (g.type === 'hal') { const v = this.w.kloon(this.team === 'blue' ? 'flag_blue' : 'flag_red'); v.scale.setScalar(2.4); v.position.set(0.55, 0, 0.55); v.userData.versiering = true; houder.add(v); }
    this.versier(g, houder);
    this.haalNatuurWeg(g.q, g.r);
    this.groep.add(houder);
    const e = { g, houder, model, hoogte: new THREE.Box3().setFromObject(model).max.y, kapot: false };
    this.gebouwen.set(sleutelId, e);
    return e;
  }
  versier(g, houder) {
    // kleine echte spullen bij het gebouw, zodat je ziet wat het maakt
    const bij = { zagerij: ['resource_lumber', 'resource_lumber'], groeve: ['resource_stone', 'wheelbarrow'], markt: ['sack', 'barrel'], smidse: ['weaponrack', 'crate_A_big'], hal: ['barrel', 'barrel'], wacht: ['weaponrack', 'target'], huis: ['crate_long_A'] }[g.type];
    if (!bij) return;
    const h = hash(g.id + 'v');
    bij.forEach((naam, i) => {
      const o = this.w.kloon(naam); const a = (h * 6 + i * 2.3) % 6 * ZESTIG + ZESTIG / 2, r = 0.92;
      o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.rotation.y = a + 1.2; o.scale.setScalar(naam.startsWith('resource') ? 0.75 : 1.1);
      o.userData.versiering = true; houder.add(o);
    });
  }
  haalGebouwWeg(id) { const e = this.gebouwen.get(id); if (e) { this.groep.remove(e.houder); this.gebouwen.delete(id); } }
  vernieuwGebouw(g) { this.haalGebouwWeg(g.id); return this.zetGebouw(g); }
  // Bouwen in fases (Bob 20-12): kale grond, materialen, geraamte, muren, dan het gebouw in de steigers.
  // f = 0..1, nieuw = een nieuw gebouw (anders: verbeteren, dan staat het gebouw er al met steigers eromheen).
  bouwFase(id, f, nieuw) {
    const e = this.gebouwen.get(id); if (!e) return;
    const fase = f >= 1 ? 'klaar' : !nieuw ? 'steiger' : f < 0.12 ? 'dirt' : f < 0.38 ? 'stage_A' : f < 0.62 ? 'stage_B' : f < 0.86 ? 'stage_C' : 'steiger';
    if (e.fase === fase) return fase; e.fase = fase;
    if (e.faseObj) { e.houder.remove(e.faseObj); e.faseObj = null; }
    if (e.steiger) { e.houder.remove(e.steiger); e.steiger = null; }
    const d = GEBOUWEN[e.g.type], groot = d.straal / 0.85;
    e.model.visible = fase === 'klaar' || fase === 'steiger';
    for (const c of e.houder.children) if (c !== e.model && c.userData.versiering) c.visible = fase === 'klaar';
    if (fase === 'klaar') return fase;
    if (fase !== 'steiger') { const o = this.w.kloon(fase); o.scale.setScalar(fase === 'dirt' ? 0.95 * groot : 1.45 * groot); o.rotation.y = e.model.rotation.y; e.houder.add(o); e.faseObj = o; }
    if (fase === 'stage_C' || fase === 'steiger') { const st = this.w.kloon('scaffolding'); st.scale.setScalar(0.95 * groot); st.rotation.y = e.model.rotation.y + Math.PI / 6; e.houder.add(st); e.steiger = st; }
    return fase;
  }
  // (oud) steigers aan/uit
  steigers(id, aan) { this.bouwFase(id, aan ? 0.9 : 1, false); }
  bouwVoortgang() {}
  // Levensbalk boven een gebouw (alleen als hij geraakt is)
  balk(id, frac) {
    const e = this.gebouwen.get(id); if (!e || e.kapot) return;
    if (!e.balk) {
      const b = new THREE.Group(), achter = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.16), new THREE.MeshBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.7, depthTest: false, fog: false }));
      const voor = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.1), new THREE.MeshBasicMaterial({ color: this.team === 'blue' ? 0x5aa0ff : 0xf2664f, depthTest: false, fog: false }));
      voor.geometry.translate(0.52, 0, 0); voor.position.x = -0.52; voor.position.z = 0.001; b.add(achter, voor); b.renderOrder = 20; achter.renderOrder = 20; voor.renderOrder = 21;
      b.position.set(0, e.hoogte + 0.35, 0); e.houder.add(b); e.balk = b; e.balkVoor = voor; this.balken.add(e);
    }
    e.balkVoor.scale.x = Math.max(0.001, frac);
  }
  richtBalken() { const q = this.w.camera.quaternion; for (const e of this.balken) if (e.balk) e.balk.quaternion.copy(q); }
  kapot(id) {
    const e = this.gebouwen.get(id); if (!e || e.kapot) return null; e.kapot = true;
    if (e.balk) { e.houder.remove(e.balk); this.balken.delete(e); e.balk = null; }
    e.houder.remove(e.model); for (const c of [...e.houder.children]) e.houder.remove(c);
    const puin = this.w.kloon('destroyed'); puin.scale.setScalar(GEBOUWEN[e.g.type].straal * 1.15); puin.rotation.y = e.model.rotation.y; e.houder.add(puin);
    return e;
  }
  wereldPlek(id) { const e = this.gebouwen.get(id); if (!e) return null; const p = new THREE.Vector3(); e.houder.getWorldPosition(p); return { x: p.x, y: e.hoogte, z: p.z }; }
}
