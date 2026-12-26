/* ---- 화학 36개 실험의 겉모양: 실험마다 다른 기구 ---- */
/* materials that many experiments share: metal plates with fine scratches, filter paper with fibres. The material itself stays, because the rules change its colour */
function hqStuff(X) {
  X.g.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isMeshStandardMaterial || m.map || m.normalMap || m.transparent || Object.values(HM).includes(m)) return; const c = m.color.getHex(), box = o.geometry.type === 'BoxGeometry';
    if (box && m.metalness >= 0.5) { m.normalMap = HT.brushN; m.normalScale = new THREE.Vector2(0.35, 0.35); m.needsUpdate = true; } else if (c === 0xf6f4ea) { m.normalMap = HT.fine; m.normalScale = new THREE.Vector2(0.3, 0.3); m.needsUpdate = true; } });
}
const hqOf = (X, ...cs) => { const L = []; X.g.traverse(o => { if (o.isMesh && o.material.color && cs.includes(o.material.color.getHex())) L.push(o); }); return L; };
const CKQ = {
  rplat(X) { for (const o of hqOf(X, 0x8b5b3b)) hqPowder(o.material, 'salt'); }, // sandpaper
  mspon(X) { hqPowder(X.dm.material, 'salt'); X.dm.geometry = hqLump(new THREE.IcosahedronGeometry(0.0165, 6), 0.0009, 260, 2).scale(0.95, 0.66, 0.95); }, // dry ice
  mbp(X) { for (const o of hqOf(X, 0xf6f1e4)) { const m = o.material; m.normalMap = HT.wrinkle; m.normalScale = new THREE.Vector2(0.45, 0.45); m.needsUpdate = true; } } // paper bag
};
function hqDressChem() {
  const keys = Object.keys(EXPS); for (const k of keys) { const X = EXPS[k]; try { hqDress(X, true); } catch (e) { console.error('look ' + k, e); } try { hqCommon({ g: X.g }); hqStuff(X); if (CKQ[k]) CKQ[k](X); } catch (e) { console.error('hq ' + k, e); } }
  hqAll(keys.map(k => EXPS[k].g)); try { loadHandSkin(inputs[0], 'left'); loadHandSkin(inputs[1], 'right'); } catch (e) { console.warn('hand', e); } // both hands are ready before the headset is put on
}
