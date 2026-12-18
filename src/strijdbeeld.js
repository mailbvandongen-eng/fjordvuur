// De strijd in beeld: schepen, krijgers met echte bewegingen, pijlen, stenen, bijlen, bliksem, mist, heling en de raaf.
import { THREE, SkeletonUtils } from './wereld.js';
import { KRIJGERS, GEBOUWEN } from './data.js';
const GEB_STRAAL = (t) => GEBOUWEN[t]?.straal || 0.8;

const SCHAAL_K = 0.26; // krijger ongeveer een derde van een huis (Bob 19-12)
const KAAP = { blue: 0x2f6fd6, red: 0xc8392f };

// ---------- krijgers ----------
let helmBron = null;
function helm(w) {
  if (!helmBron) {
    const o = w.mod.helm.scene.clone(true); const b = new THREE.Box3().setFromObject(o), z = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const g = new THREE.Group(); o.position.set(-c.x, -b.min.y, -c.z); g.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material = m.material.clone(); m.material.roughness = 0.5; m.material.metalness = 0.25; } });
    g.scale.setScalar(HELM.breed / z.x); helmBron = g;
  }
  const h = helmBron.clone(true); h.position.set(0, HELM.hoog, HELM.voor); h.rotation.x = HELM.kantel; return h;
}
export const HELM = { breed: 1.12, hoog: 0.62, voor: -0.02, kantel: -0.12 };
export function maakKrijger(w, soort, team, { civiel = false } = {}) {
  const d = KRIJGERS[soort], bron = w.mod[d.model];
  const model = SkeletonUtils.clone(bron.scene);
  const houd = civiel ? [] : d.wapens || [];
  const wapenDelen = /Axe|Shield|Crossbow|Knife|Throwable|Mug|Spellbook|Wand|Staff/;
  const slots = {};
  model.traverse(o => {
    if (o.name === 'handslot.l' || o.name === 'handslot.r') slots[o.name] = o;
    if (!o.isMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    if (wapenDelen.test(o.name) && !houd.includes(o.name)) o.visible = false;
    if (o.name === 'Barbarian_Hat' || o.name === 'Mage_Hat') o.visible = false; // geen berenmuts of tovenaarshoed
    if (/Cape/.test(o.name)) { o.material = o.material.clone(); o.material.map = null; o.material.color = new THREE.Color(KAAP[team]); }
  });
  // extra echte wapens in de handen (schild links, bijl rechts)
  for (const naam of civiel ? [] : d.extra || []) {
    const o = w.mod[team === 'red' && naam === 'shield_round_barbarian' ? 'shield_round_color' : naam].scene.clone();
    const links = naam.startsWith('shield');
    o.traverse(m => { if (m.isMesh) m.castShadow = true; });
    (slots[links ? 'handslot.l' : 'handslot.r'] || model).add(o);
  }
  // vijanden in de winter: een rood schild in de linkerhand, zodat je ze herkent
  if (!civiel && team === 'red' && !(d.extra || []).some(n => n.startsWith('shield')) && slots['handslot.l'] && soort !== 'volva') {
    const s = w.mod.shield_round_color.scene.clone(); slots['handslot.l'].add(s);
  }
  if (d.helm && !civiel) { // Vikinghelm (Michael Fuchs, CC BY) op het hoofd
    let hoofd = null; model.traverse(o => { if (o.isBone && o.name === 'head') hoofd = o; });
    if (hoofd) hoofd.add(helm(w));
  }
  model.scale.setScalar(SCHAAL_K);
  const groep = new THREE.Group(); groep.add(model);
  const mixer = new THREE.AnimationMixer(model);
  return { groep, model, mixer, acties: {}, huidig: null, soort, team };
}
export function speel(w, f, naam, { eenmaal = false, snel = 1, vervaag = 0.18 } = {}) {
  const clip = w.clips[naam]; if (!clip) return;
  let a = f.acties[naam]; if (!a) a = f.acties[naam] = f.mixer.clipAction(clip);
  if (f.huidig === a && !eenmaal) { a.timeScale = snel; return; }
  a.reset(); a.timeScale = snel; a.setLoop(eenmaal ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = eenmaal;
  if (f.huidig && f.huidig !== a) a.crossFadeFrom(f.huidig, vervaag, false);
  a.play(); f.huidig = a;
}

// ---------- langschip ----------
export function maakSchip(w, team) {
  const s = w.kloon('langschip');
  s.traverse(o => { if (o.isMesh) { o.castShadow = true; if (team === 'red' && /sail|zeil|Sail|cloth/i.test(o.material?.name || '')) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.7); } } });
  const g = new THREE.Group(); s.scale.setScalar(0.55); s.position.y = -0.2; g.add(s);
  // schilden langs de rand: echte schilden van KayKit
  for (let i = 0; i < 4; i++) for (const kant of [-1, 1]) {
    const sh = w.mod[team === 'red' ? 'shield_round_color' : 'shield_round_barbarian'].scene.clone();
    sh.scale.setScalar(0.22); sh.position.set(kant * 0.39, 0.12, -0.55 + i * 0.36); sh.rotation.y = kant * Math.PI / 2; g.add(sh);
  }
  return g;
}

function ring(kleur, binnen = 0.75, buiten = 0.95) {
  const m = new THREE.Mesh(new THREE.RingGeometry(binnen, buiten, 48), new THREE.MeshBasicMaterial({ color: kleur, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 4; return m;
}

export class StrijdBeeld {
  constructor(w, eiland, st, geluid, { aanvalTeam = 'blue' } = {}) {
    this.w = w; this.e = eiland; this.st = st; this.g = geluid; this.team = aanvalTeam;
    this.krijgers = new Map(); this.schepen = new Map(); this.vliegers = []; this.zones = []; this.gebouwIds = new Map();
    // koppel de gebouwen uit de strijd aan wat in beeld staat
    st.gebouwen.forEach((g, i) => this.gebouwIds.set(g.id, g.beeldId));
    this.lichtFlits = new THREE.PointLight(0xcfe3ff, 0, 30); this.lichtFlits.position.set(0, 6, 0); w.groep.add(this.lichtFlits);
    this.vuren = new Map(); this.burgers = [];
    this.maakSchepenOpZee();
    if (st.aanval) this.maakBurgers();
  }
  maakSchepenOpZee() {
    // de vloot wacht op zee, aan de kant waar de camera kijkt
    this.st.schepen.forEach((s, i) => {
      const sch = maakSchip(this.w, this.team); const n = this.st.schepen.length;
      const a = this.st.aanval ? Math.PI / 2 + (i - (n - 1) / 2) * 0.22 : 0; const r = 17;
      sch.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); sch.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
      sch.visible = this.st.aanval; this.w.groep.add(sch);
      this.schepen.set(i, { obj: sch, wacht: { x: sch.position.x, z: sch.position.z }, fase: Math.random() * 6 });
    });
  }
  bladGeluid(naam, o = {}) { this.g?.speel(naam, o); }
  // gebeurtenissen uit de regels
  verwerk(evs) {
    for (const ev of evs) {
      switch (ev.t) {
        case 'vaart': {
          const s = this.schepen.get(ev.schip); if (!s) break;
          const van = { x: ev.x + ev.zeeX * 14, z: ev.z + ev.zeeZ * 14 };
          if (this.st.aanval) { van.x = s.obj.position.x; van.z = s.obj.position.z; }
          s.obj.visible = true; s.vaart = { van, naar: { x: ev.x + ev.zeeX * 1.15, z: ev.z + ev.zeeZ * 1.15 }, t: 0, duur: 2.4 };
          this.bladGeluid('roei', { volume: 0.6 }); if (ev.schip === 0) this.bladGeluid('hoorn', { volume: 0.7 });
          break;
        }
        case 'geland': this.paniek(); this.bladGeluid('plons', { volume: 0.5 }); this.bladGeluid('strijdkreet', { volume: 0.55, variatie: 0.15 }); break;
        case 'krijger': {
          const ander = this.team === 'blue' ? 'red' : 'blue';
          const f = maakKrijger(this.w, ev.k.soort, ev.k.kant === 'aanval' ? this.team : ander); f.k = ev.k; f.groep.position.set(ev.k.x, 0, ev.k.z); f.groep.rotation.y = ev.k.kijk;
          this.w.groep.add(f.groep); this.w.mixers.add(f.mixer); speel(this.w, f, 'Idle'); this.krijgers.set(ev.k.id, f);
          if (ev.uit) { this.stof(ev.k.x, ev.k.z, 0.5); f.groep.scale.setScalar(0.01); f.groei = 0; } else f.sprong = 0.35; // springen van het schip
          break;
        }
        case 'alarm': {
          if (!this.alarmGehad) { this.alarmGehad = true; this.bladGeluid('hoorn', { volume: 0.6, toon: 0.8 }); }
          this.bladGeluid('strijdkreet', { volume: 0.45, toon: 0.9, variatie: 0.2 }); this.paniek(ev.x, ev.z);
          break;
        }
        case 'slaat': { const f = this.krijgers.get(ev.id); if (f && ev.krijger) { speel(this.w, f, KRIJGERS[f.soort].slag, { eenmaal: true, snel: 1.5 }); f.slaatTot = this.w.tijd + 0.6; if (Math.random() < 0.6) this.bladGeluid(Math.random() < 0.5 ? 'zwaard' : 'klang', { volume: 0.3 }); break; } if (f) { speel(this.w, f, KRIJGERS[f.soort].slag, { eenmaal: true, snel: 1.4 }); f.slaatTot = this.w.tijd + 0.7; if (Math.random() < 0.5) this.bladGeluid(Math.random() < 0.5 ? 'bijl' : 'zwaard', { volume: 0.35 }); } break; }
        case 'werpt': {
          const f = this.krijgers.get(ev.id); if (!f) break;
          speel(this.w, f, KRIJGERS[f.soort].slag, { eenmaal: true, snel: 1.5 }); f.slaatTot = this.w.tijd + 0.7;
          const van = { x: f.groep.position.x, y: 0.55, z: f.groep.position.z };
          this.vlieg(ev.soort, van, { x: ev.naar.x, y: 0.6, z: ev.naar.z }, ev.vlucht, 0.8);
          if (ev.soort === 'vuurbal') this.bladGeluid('vuur', { volume: 0.3 });
          break;
        }
        case 'schiet': {
          const p = this.e.wereldPlek(this.gebouwIds.get(ev.id)); if (!p) break;
          const van = { x: p.x, y: p.y * 0.9, z: p.z };
          this.vlieg(ev.soort, van, { x: ev.naar.x, y: 0.35, z: ev.naar.z }, ev.vlucht, ev.soort === 'steen' ? 3.5 : 0.6);
          this.bladGeluid(ev.soort === 'steen' ? 'katapult' : 'boog', { volume: ev.soort === 'steen' ? 0.4 : 0.25 });
          break;
        }
        case 'inslag': {
          if (ev.soort === 'steen') { this.stof(ev.x, ev.z, 1.2); this.bladGeluid('inslag', { volume: 0.45 }); }
          else if (ev.soort === 'vuurbal') { this.vuurbalInslag(ev.x, ev.z); }
          else if (ev.soort === 'pijl') { if (Math.random() < 0.3) this.bladGeluid('pijlhout', { volume: 0.2 }); }
          else if (ev.soort === 'bijl') { this.bladGeluid('bijl', { volume: 0.3 }); this.stof(ev.x, ev.z, 0.3); }
          break;
        }
        case 'raakG': { const id = this.gebouwIds.get(ev.id); this.e.balk(id, ev.hp); if (ev.hp < 0.75) this.steekAan(id, (0.75 - ev.hp) / 0.75); break; }
        case 'raakK': { const f = this.krijgers.get(ev.id); if (f) { f.rood = 0.15; if (!f.balk) this.maakBalk(f); f.balkVoor.scale.x = Math.max(0.001, ev.hp); } break; }
        case 'sterft': {
          const f = this.krijgers.get(ev.id); if (!f) break;
          speel(this.w, f, 'Death_A', { eenmaal: true }); f.dood = this.w.tijd; if (f.balk) f.balk.visible = false;
          this.bladGeluid('au' + (1 + Math.floor(Math.random() * 3)), { volume: 0.45, variatie: 0.12 }); this.bladGeluid('val', { volume: 0.3 });
          break;
        }
        case 'valt': {
          const id = this.gebouwIds.get(ev.id);
          const doe = () => { const e = this.e.kapot(id); if (!e) return; const p = e.houder.getWorldPosition(new THREE.Vector3()); this.instorten(p.x, p.z); this.steekAan(id, 1, p, e.straal || 0.8); };
          if (ev.later) setTimeout(doe, ev.later * 1000); else doe();
          break;
        }
        case 'buit': this.buitWolk?.(ev); break;
        case 'raaf': this.raaf(ev.x, ev.z, ev.gebouw); break;
        case 'kracht': this.kracht(ev); break;
        case 'einde': this.einde(ev); break;
      }
    }
  }
  maakBalk(f) {
    const b = new THREE.Group(), achter = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.08), new THREE.MeshBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0.7, depthTest: false, fog: false }));
    const voor = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.05), new THREE.MeshBasicMaterial({ color: this.team === 'blue' ? 0x7fb6ff : 0xff6a52, depthTest: false, fog: false }));
    voor.geometry.translate(0.215, 0, 0); voor.position.x = -0.215; voor.position.z = 0.001; b.add(achter, voor); b.renderOrder = 20; achter.renderOrder = 20; voor.renderOrder = 21;
    b.position.y = 0.82; f.groep.add(b); f.balk = b; f.balkVoor = voor;
  }
  // ---------- vliegende dingen ----------
  vlieg(soort, van, naar, duur, boog) {
    let obj;
    if (soort === 'pijl') { obj = this.w.kloon('arrow'); obj.scale.setScalar(0.32); }
    else if (soort === 'steen') { obj = this.w.kloon('projectile_catapult'); obj.scale.setScalar(1.3); }
    else if (soort === 'bijl') { obj = this.w.kloon('axe_1handed'); obj.scale.setScalar(0.3); }
    else { obj = new THREE.Group(); }
    this.w.groep.add(obj);
    this.vliegers.push({ soort, obj, van, naar, duur, boog, t: 0 });
  }
  stapVliegers(dt) {
    for (let i = this.vliegers.length - 1; i >= 0; i--) {
      const v = this.vliegers[i]; v.t += dt; const f = Math.min(1, v.t / v.duur);
      const x = v.van.x + (v.naar.x - v.van.x) * f, z = v.van.z + (v.naar.z - v.van.z) * f, y = v.van.y + (v.naar.y - v.van.y) * f + Math.sin(f * Math.PI) * v.boog;
      if (v.soort === 'pijl') { const vy = (v.naar.y - v.van.y) + Math.cos(f * Math.PI) * Math.PI * v.boog; v.obj.position.set(x, y, z); v.obj.lookAt(x + (v.naar.x - v.van.x), y + vy, z + (v.naar.z - v.van.z)); v.obj.rotateX(Math.PI / 2); }
      else if (v.soort === 'bijl') { v.obj.position.set(x, y, z); v.obj.rotation.set(v.t * 18, Math.atan2(v.naar.x - v.van.x, v.naar.z - v.van.z), 0); }
      else if (v.soort === 'steen') { v.obj.position.set(x, y, z); v.obj.rotation.x += dt * 4; }
      else { // vuurbal: gloeiend spoor
        for (let k = 0; k < 2; k++) this.w.gloed.zet({ x: x + (Math.random() - 0.5) * 0.1, y, z: z + (Math.random() - 0.5) * 0.1, maat: 0.32, krimp: true, duur: 0.35, r: 1, g: 0.55 + Math.random() * 0.2, b: 0.15 });
      }
      if (f >= 1) { this.w.groep.remove(v.obj); this.vliegers.splice(i, 1); }
    }
  }
  // ---------- effecten ----------
  stof(x, z, kracht = 1) {
    for (let i = 0; i < 14 * kracht; i++) {
      const h = Math.random() * Math.PI * 2, v = Math.random() * 1.4 * kracht;
      this.w.stof.zet({ x, y: 0.1, z, vx: Math.cos(h) * v, vy: 0.6 + Math.random() * 1.2, vz: Math.sin(h) * v, wrijving: 2.2, maat: 0.35 + Math.random() * 0.4 * kracht, groei: 1.6, vervaag: true, duur: 0.9 + Math.random() * 0.6, r: 0.72, g: 0.65, b: 0.55 });
    }
    for (let i = 0; i < 6 * kracht; i++) {
      const h = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 2;
      this.w.stof.zet({ x, y: 0.15, z, vx: Math.cos(h) * v, vy: 2 + Math.random() * 2, vz: Math.sin(h) * v, zw: 9, maat: 0.07 + Math.random() * 0.06, duur: 1, r: 0.42, g: 0.36, b: 0.3 });
    }
  }
  vuurbalInslag(x, z) {
    for (let i = 0; i < 26; i++) {
      const h = Math.random() * Math.PI * 2, v = Math.random() * 1.6;
      this.w.gloed.zet({ x, y: 0.3, z, vx: Math.cos(h) * v, vy: 0.4 + Math.random() * 1.5, vz: Math.sin(h) * v, wrijving: 2.5, maat: 0.35 + Math.random() * 0.3, krimp: true, duur: 0.6 + Math.random() * 0.4, r: 1, g: 0.45 + Math.random() * 0.3, b: 0.1 });
    }
    this.bladGeluid('vuur', { volume: 0.35 });
  }
  instorten(x, z) {
    this.stof(x, z, 2.4); this.bladGeluid('instort', { volume: 0.6, variatie: 0.1 });
    // rook en vuur blijven een tijdje
    const eind = this.w.tijd + 7;
    const rook = (dt) => {
      if (this.w.tijd > eind) { this.w.elkeFrame.delete(rook); return; }
      if (Math.random() < dt * 9) this.w.stof.zet({ x: x + (Math.random() - 0.5) * 0.6, y: 0.4, z: z + (Math.random() - 0.5) * 0.6, vx: 0.25, vy: 0.8, vz: -0.1, maat: 0.45, groei: 2.4, vervaag: true, duur: 2.6, r: 0.34, g: 0.32, b: 0.31 });
      if (Math.random() < dt * 14) this.w.gloed.zet({ x: x + (Math.random() - 0.5) * 0.7, y: 0.25, z: z + (Math.random() - 0.5) * 0.7, vy: 0.9, maat: 0.3, krimp: true, duur: 0.6, r: 1, g: 0.5, b: 0.12 });
    };
    this.w.elkeFrame.add(rook);
  }
  raaf(x, z) {
    this.bladGeluid('raaf', { volume: 0.7 });
    if (this.raafMarker) this.w.groep.remove(this.raafMarker);
    const m = ring(0xffffff, 0.55, 0.7); m.position.set(x, 0.05, z); this.w.groep.add(m); this.raafMarker = m; m.userData.t = 0;
    if (!this.raafObj) {
      const g = this.w.mod.raaf; const o = g.scene.clone(true);
      o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.material = c.material.clone(); c.material.color?.set(0x222428); } });
      const box = new THREE.Box3().setFromObject(o), s = 1.5 / Math.max(...box.getSize(new THREE.Vector3()).toArray());
      const h = new THREE.Group(); o.scale.setScalar(s); h.add(o); this.w.groep.add(h);
      const mixer = new THREE.AnimationMixer(o); if (g.animations[0]) mixer.clipAction(g.animations[0]).play(); this.w.mixers.add(mixer);
      this.raafObj = h; h.position.set(x - 8, 7, z + 6);
    }
    this.raafDoel = { x, z, t: 0 };
  }
  stapRaaf(dt) {
    const r = this.raafObj; if (!r || !this.raafDoel) return;
    const d = this.raafDoel; d.t += dt;
    const a = d.t * 1.6, tx = d.x + Math.cos(a) * 1.1, tz = d.z + Math.sin(a) * 1.1, ty = 2.4;
    const f = 1 - Math.pow(0.12, dt);
    const nx = r.position.x + (tx - r.position.x) * f, ny = r.position.y + (ty - r.position.y) * f, nz = r.position.z + (tz - r.position.z) * f;
    const rx = nx - r.position.x, rz = nz - r.position.z; if (Math.hypot(rx, rz) > 0.0005) r.rotation.y = Math.atan2(rx, rz);
    r.position.set(nx, ny, nz);
    if (this.raafMarker) { this.raafMarker.userData.t += dt; const s = 1 + Math.sin(this.raafMarker.userData.t * 5) * 0.08; this.raafMarker.scale.set(s, s, s); if (this.raafMarker.userData.t > 6) this.raafMarker.material.opacity *= 0.95; }
    if (d.t > 12) { r.position.y += dt * 3; if (d.t > 15) { this.raafDoel = null; r.visible = false; setTimeout(() => { r.visible = true; }, 50); r.position.set(d.x - 8, 7, d.z + 6); } }
  }
  kracht(ev) {
    if (ev.naam === 'bliksem') {
      this.bladGeluid('donder', { volume: 0.9, variatie: 0.05 });
      this.lichtFlits.position.set(ev.x, 5, ev.z); this.lichtFlits.intensity = 260; this.flits = 0.35;
      // de schicht: een gekarteld lijntje van de lucht naar de grond, een paar keer opnieuw getekend
      const punten = []; let x = ev.x + (Math.random() - 0.5) * 2, z = ev.z + (Math.random() - 0.5) * 2;
      for (let y = 14; y >= 0; y -= 1.1) { punten.push(new THREE.Vector3(x, y, z)); x += (ev.x - x) * 0.3 + (Math.random() - 0.5) * 0.9; z += (ev.z - z) * 0.3 + (Math.random() - 0.5) * 0.9; }
      punten.push(new THREE.Vector3(ev.x, 0, ev.z));
      const buis = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punten, false, 'catmullrom', 0.1), 60, 0.11, 6), new THREE.MeshBasicMaterial({ color: 0xe8f2ff, transparent: true, opacity: 1, fog: false, blending: THREE.AdditiveBlending }));
      const gloei = new THREE.Mesh(buis.geometry, new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.5, fog: false, blending: THREE.AdditiveBlending, side: THREE.BackSide }));
      gloei.scale.set(2.6, 1, 2.6); gloei.position.set(ev.x * -1.6, 0, ev.z * -1.6); this.w.groep.add(buis, gloei);
      let t = 0; const weg = (dt) => { t += dt; buis.material.opacity = gloei.material.opacity = Math.max(0, (t < 0.12 || (t > 0.2 && t < 0.28) ? 1 : 0.35) * (1 - t / 0.6)); if (t > 0.6) { this.w.groep.remove(buis, gloei); this.w.elkeFrame.delete(weg); } };
      this.w.elkeFrame.add(weg);
      for (let i = 0; i < 40; i++) { const h = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3; this.w.gloed.zet({ x: ev.x, y: 0.2, z: ev.z, vx: Math.cos(h) * v, vy: 1 + Math.random() * 3, vz: Math.sin(h) * v, zw: 6, maat: 0.12, krimp: true, duur: 0.7, r: 0.7, g: 0.85, b: 1 }); }
      this.stof(ev.x, ev.z, 1.6);
      const r = ring(0x9cc4ff, 0.1, ev.straal); r.position.set(ev.x, 0.05, ev.z); this.w.groep.add(r);
      let tr = 0; const rw = (dt) => { tr += dt; r.material.opacity = 0.7 * (1 - tr / 0.8); if (tr > 0.8) { this.w.groep.remove(r); this.w.elkeFrame.delete(rw); } }; this.w.elkeFrame.add(rw);
    } else if (ev.naam === 'mist') {
      this.bladGeluid('mist', { volume: 0.7 });
      const eind = this.w.tijd + 9;
      const m = (dt) => {
        if (this.w.tijd > eind) { this.w.elkeFrame.delete(m); return; }
        for (let i = 0; i < 3; i++) if (Math.random() < dt * 22) { const h = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ev.straal; this.w.stof.zet({ x: ev.x + Math.cos(h) * r, y: 0.3 + Math.random() * 0.8, z: ev.z + Math.sin(h) * r, vx: (Math.random() - 0.5) * 0.3, vy: 0.05, vz: (Math.random() - 0.5) * 0.3, maat: 1.4 + Math.random(), groei: 0.6, vervaag: true, duur: 2.6, r: 0.92, g: 0.95, b: 0.98 }); }
      };
      this.w.elkeFrame.add(m);
    } else if (ev.naam === 'heling') {
      this.bladGeluid('heel', { volume: 0.7 });
      const eind = this.w.tijd + 5; const r = ring(0x7dffb0, ev.straal - 0.1, ev.straal); r.position.set(ev.x, 0.05, ev.z); this.w.groep.add(r);
      const m = (dt) => {
        if (this.w.tijd > eind) { this.w.elkeFrame.delete(m); this.w.groep.remove(r); return; }
        r.rotation.z += dt; for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) { const h = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * ev.straal; this.w.gloed.zet({ x: ev.x + Math.cos(h) * rr, y: 0.1, z: ev.z + Math.sin(h) * rr, vy: 0.8 + Math.random(), maat: 0.14, krimp: true, duur: 1.1, r: 0.45, g: 1, b: 0.6 }); }
      };
      this.w.elkeFrame.add(m);
    }
  }
  // ---------- vuur: geraakte gebouwen vatten vlam, branden harder naarmate ze zwakker worden ----------
  steekAan(id, sterkte, plek, straal) {
    let v = this.vuren.get(id);
    if (!v) {
      const e = this.e.gebouwen.get(id); if (!e && !plek) return;
      const p = plek || e.houder.getWorldPosition(new THREE.Vector3());
      v = { x: p.x, z: p.z, h: e ? Math.min(2.2, e.hoogte * 0.75) : 0.5, r: straal || (e ? (e.g && GEB_STRAAL(e.g.type)) : 0.7), sterkte: 0, tot: Infinity };
      this.vuren.set(id, v);
    }
    v.sterkte = Math.max(v.sterkte, Math.min(1.3, sterkte));
    if (plek) { v.h = 0.45; v.tot = this.w.tijd + 22; v.sterkte = 1.3; }
  }
  stapVuur(dt) {
    let totaal = 0;
    for (const [id, v] of this.vuren) {
      if (this.w.tijd > v.tot) { v.sterkte -= dt * 0.25; if (v.sterkte <= 0) { this.vuren.delete(id); continue; } }
      totaal += v.sterkte;
      const st = 0.35 + v.sterkte, n = st * 30 * dt, W = this.w;
      for (let i = 0; i < n + (Math.random() < n % 1 ? 1 : 0); i++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * v.r * 0.65, y = v.h * (0.3 + Math.random() * 0.6), geel = Math.random();
        W.vlam.zet({ x: v.x + Math.cos(a) * r, y, z: v.z + Math.sin(a) * r, vx: (Math.random() - 0.5) * 0.15, vy: 0.7 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.15, maat: 0.35 + st * 0.4, hoog: 1.5, krimp: true, duur: 0.5 + Math.random() * 0.35, r: 1, g: 0.35 + geel * 0.4, b: 0.08 });
      }
      if (Math.random() < dt * 10 * st) W.vuurgloed.zet({ x: v.x + (Math.random() - 0.5) * v.r * 0.6, y: v.h * 0.6, z: v.z + (Math.random() - 0.5) * v.r * 0.6, vy: 0.4, maat: 0.8 + st * 0.6, vervaag: true, duur: 0.7, r: 1, g: 0.45, b: 0.12 });
      if (Math.random() < dt * 8 * st) this.w.gloed.zet({ x: v.x + (Math.random() - 0.5) * v.r, y: v.h, z: v.z + (Math.random() - 0.5) * v.r, vx: (Math.random() - 0.5) * 1.2, vy: 2 + Math.random() * 2, vz: (Math.random() - 0.5) * 1.2, zw: 2, maat: 0.06, duur: 1.2, r: 1, g: 0.7, b: 0.3 });
      if (Math.random() < dt * 9 * st) W.rook.zet({ x: v.x + (Math.random() - 0.5) * v.r, y: v.h + 0.4, z: v.z + (Math.random() - 0.5) * v.r, vx: 0.35, vy: 0.9, vz: -0.2, maat: 0.8 + st * 0.4, groei: 2.2, vervaag: true, duur: 3.6, r: 0.2, g: 0.18, b: 0.17 });
    }
    this.g?.lus('brand', Math.min(0.55, totaal * 0.12));
  }
  // ---------- burgers: vrouwen en kinderen die gillend wegvluchten (ze worden niet geraakt) ----------
  maakBurgers() {
    const huizen = this.st.gebouwen.filter(g => ['huis', 'hal', 'markt', 'molen', 'klooster'].includes(g.type));
    const n = Math.min(12, 3 + huizen.length);
    for (let i = 0; i < n; i++) {
      const g = huizen[i % huizen.length]; if (!g) break;
      const kind = i % 3 === 2, soort = kind ? (i % 2 ? 'bijlwerper' : 'schildmaagd') : i % 2 ? 'volva' : 'schildmaagd';
      const f = maakKrijger(this.w, soort, 'red', { civiel: true }); if (kind) f.groep.scale.setScalar(0.68);
      const a = Math.random() * Math.PI * 2, r = g.straal + 0.35 + Math.random() * 0.4;
      f.groep.position.set(g.x + Math.cos(a) * r, 0, g.z + Math.sin(a) * r); f.groep.rotation.y = Math.random() * 6;
      this.w.groep.add(f.groep); this.w.mixers.add(f.mixer); speel(this.w, f, 'Idle');
      this.burgers.push({ f, kind, wacht: Math.random() * 3, doel: null, vlucht: false });
    }
  }
  paniek(x, z) {
    if (this.paniekGehad && x === undefined) return;
    // eerste schip aan land: iedereen vlucht weg van de aanvallers, naar de verste kust
    const aanv = this.st.krijgers.filter(k => !k.weg && k.kant === 'aanval');
    const bx = x ?? (aanv.reduce((s, k) => s + k.x, 0) / Math.max(1, aanv.length)), bz = z ?? (aanv.reduce((s, k) => s + k.z, 0) / Math.max(1, aanv.length));
    if (!this.paniekGehad) { this.paniekGehad = true; this.bladGeluid('paniek', { volume: 0.55 }); setTimeout(() => this.bladGeluid('menigte', { volume: 0.35 }), 1200); }
    for (const b of this.burgers) {
      if (b.vlucht || b.weg) continue;
      const p = b.f.groep.position; if (x !== undefined && Math.hypot(p.x - x, p.z - z) > 7) continue;
      let ver = null, vd = -1; for (const h of this.st.stranden) { const d = Math.hypot(h.x - bx, h.z - bz) - Math.hypot(h.x - p.x, h.z - p.z) * 0.6; if (d > vd) { vd = d; ver = h; } }
      b.vlucht = true; b.doel = ver ? { x: ver.x, z: ver.z } : { x: p.x * 2, z: p.z * 2 }; b.wacht = Math.random() * 0.6;
      if (Math.random() < 0.45) setTimeout(() => this.bladGeluid(Math.random() < 0.5 ? 'gil1' : 'gil2', { volume: 0.3, variatie: 0.15, toon: b.kind ? 1.25 : 1 }), 300 + Math.random() * 2500);
    }
  }
  stapBurgers(dt) {
    for (const b of this.burgers) {
      if (b.weg) continue; const p = b.f.groep.position;
      if (b.wacht > 0) { b.wacht -= dt; continue; }
      if (!b.vlucht) { // rustig rondscharrelen
        if (!b.doel) { b.doel = { x: p.x + (Math.random() - 0.5) * 1.4, z: p.z + (Math.random() - 0.5) * 1.4 }; speel(this.w, b.f, 'Walking_A'); }
        const dx = b.doel.x - p.x, dz = b.doel.z - p.z, l = Math.hypot(dx, dz);
        if (l < 0.05 || this.st.gebouwOp(b.doel.x, b.doel.z, 0.15)) { b.doel = null; b.wacht = 1 + Math.random() * 3; speel(this.w, b.f, 'Idle'); continue; }
        p.x += dx / l * 0.35 * dt; p.z += dz / l * 0.35 * dt; b.f.groep.rotation.y = Math.atan2(dx, dz); continue;
      }
      const dx = b.doel.x - p.x, dz = b.doel.z - p.z, l = Math.hypot(dx, dz);
      speel(this.w, b.f, 'Running_A', { snel: 1.2 });
      if (l < 0.3) { b.weg = true; this.stof(p.x, p.z, 0.3); this.bladGeluid('plons', { volume: 0.2 }); let t = 0; const g = b.f.groep; const zak = (d) => { t += d; g.position.y -= d * 0.6; if (t > 1.2) { this.w.groep.remove(g); this.w.mixers.delete(b.f.mixer); this.w.elkeFrame.delete(zak); } }; this.w.elkeFrame.add(zak); continue; }
      // om gebouwen heen
      let sx = dx / l, sz = dz / l;
      for (const g of this.st.gebouwen) { if (g.weg) continue; const ox = p.x - g.x, oz = p.z - g.z, ol = Math.hypot(ox, oz), m = g.straal + 0.6; if (ol < m && ol > 0.01) { sx += ox / ol * (m - ol) * 2.5; sz += oz / ol * (m - ol) * 2.5; } }
      const sl = Math.hypot(sx, sz) || 1; p.x += sx / sl * 1.7 * dt; p.z += sz / sl * 1.7 * dt;
      let r = Math.atan2(sx, sz) - b.f.groep.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); b.f.groep.rotation.y += r * Math.min(1, dt * 10);
    }
  }
  einde(ev) {
    const winnaar = ev.gewonnen ? 'blue' : 'red';
    for (const f of this.krijgers.values()) if (!f.dood && f.team === winnaar) speel(this.w, f, 'Cheer');
  }
  // ---------- elke frame ----------
  stap(dt) {
    // schepen
    for (const s of this.schepen.values()) {
      s.fase += dt; const o = s.obj;
      if (s.vaart) {
        const v = s.vaart; v.t += dt; const f = Math.min(1, v.t / v.duur), e = 1 - Math.pow(1 - f, 2.2);
        o.position.x = v.van.x + (v.naar.x - v.van.x) * e; o.position.z = v.van.z + (v.naar.z - v.van.z) * e;
        o.rotation.y = Math.atan2(v.naar.x - v.van.x, v.naar.z - v.van.z);
        if (f < 1 && Math.random() < dt * 20) this.w.stof.zet({ x: o.position.x + (Math.random() - 0.5) * 0.6, y: 0, z: o.position.z + (Math.random() - 0.5) * 0.6, maat: 0.25, groei: 1.5, vervaag: true, duur: 0.9, r: 0.95, g: 0.97, b: 1 });
        if (f >= 1) s.vaart = null;
      }
      o.position.y = Math.sin(s.fase * 1.6) * 0.04; o.rotation.z = Math.sin(s.fase * 1.2) * 0.03;
    }
    // krijgers volgen de regels
    for (const f of this.krijgers.values()) {
      const k = f.k, p = f.groep.position;
      if (f.dood) { if (this.w.tijd - f.dood > 2.5) { p.y -= dt * 0.25; if (this.w.tijd - f.dood > 5) { this.w.groep.remove(f.groep); this.w.mixers.delete(f.mixer); this.krijgers.delete(k.id); } } continue; }
      const dx = k.x - p.x, dz = k.z - p.z; p.x += dx * Math.min(1, dt * 14); p.z += dz * Math.min(1, dt * 14);
      if (f.groei !== undefined && f.groei < 1) { f.groei = Math.min(1, f.groei + dt * 4); f.groep.scale.setScalar(Math.max(0.01, f.groei)); }
      if (f.sprong > 0) { f.sprong -= dt; p.y = Math.max(0, Math.sin((0.35 - f.sprong) / 0.35 * Math.PI) * 0.25); } else p.y = 0;
      // draaien naar waar hij heen kijkt
      let d = k.kijk - f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.groep.rotation.y += d * Math.min(1, dt * 10);
      if (this.w.tijd < (f.slaatTot || 0)) { /* slag loopt nog */ }
      else if (k.actie === 'loopt') speel(this.w, f, 'Running_A', { snel: KRIJGERS[f.soort].snel / 1.6 + 0.2 });
      else if (k.actie === 'juicht') speel(this.w, f, 'Cheer');
      else if (k.actie === 'slaat') speel(this.w, f, KRIJGERS[f.soort].bereik > 1 ? 'Idle' : '2H_Melee_Idle');
      else speel(this.w, f, 'Idle');
      if (f.balk) f.balk.quaternion.copy(this.w.camera.quaternion).premultiply(f.groep.quaternion.clone().invert());
      if (f.rood > 0) f.rood -= dt;
    }
    if (this.flits > 0) { this.flits -= dt; this.lichtFlits.intensity = Math.max(0, this.flits / 0.35) * 260 * (Math.random() < 0.7 ? 1 : 0.3); } else this.lichtFlits.intensity = 0;
    this.stapVliegers(dt); this.stapRaaf(dt); this.stapVuur(dt); this.stapBurgers(dt); this.e.richtBalken();
  }
}
