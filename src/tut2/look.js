/* ---- 튜토리얼 2 기구의 겉모양: 화학 기구의 겉모양(chem.js)을 네 실험에 입힌다 ---- */
function t2Dress() {
  for (const k in EXPS) {
    const X = EXPS[k]; try { hqDress(X); } catch (e) { console.error('look ' + k, e); }
    /* the paper sags to its lowest point in the middle: a grain under it keeps that point above the mat when it is laid down */
    for (const Q of Object.values(X.hd || {})) if (Q.isPaper) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.0002, 0.001), new THREE.MeshBasicMaterial({ visible: false })); m.position.y = 0.0001; Q.root.add(m); }
    for (const v of Object.values(X.vs || {})) { const c = v.c; if (c.shape === 'cyl') { const r = c.r, h = c.h, foot = c.foot !== false; v.glass.geometry = hqVesselGeo([[0, 0], [r + 0.0002, 0], [r + 0.0008, 0.001], [r + 0.0008, h * 0.4], [r + 0.0008, h * 0.7], [r + 0.0008, h]], 0.0008, foot ? 0.0042 : 0, 64);
      if (foot) { for (const m of v.root.children) if (m.geometry && m.geometry.type === 'CylinderGeometry' && m.geometry.parameters.height === 0.004) m.visible = false; const b = hqMesh(v.root, new THREE.LatheGeometry([[0, -0.003], [0.0232, -0.003], [0.0238, -0.0022], [0.0238, 0.0012], [0.0225, 0.0024], [0.0138, 0.0052], [0.0126, 0.0075], [r + 0.0009, 0.0078]].map(p => new THREE.Vector2(...p)), 6), t2Mat(0x2f66b0, 0.4)); b.geometry = b.geometry.toNonIndexed(); b.geometry.computeVertexNormals(); b.userData.noRest = false; } }
      else if (c.shape === 'erlen') v.glass.geometry = hqVesselGeo([[0, 0], [c.r - 0.004, 0], [c.r - 0.001, 0.001], [c.r, 0.004], [c.r * 0.97, c.h * 0.12], [c.r * 0.4, c.h * 0.74], [c.r * 0.38, c.h * 0.8], [c.r * 0.4, c.h]], 0.0011, 0, 64); }
  }
  hqAll(Object.values(EXPS).map(E => E.g));
}
