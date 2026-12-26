/* ---- 통합과학 기구의 겉모양 ---- */
/* a glass thing drawn as one thin sheet gets a real wall, a rounded rim and a thick bottom */
function hqGlassGeo(o, n = 48) {
  const g = o.geometry, q = g.parameters; if (!q || g.userData.hq) return; let r = null;
  if (g.type === 'CylinderGeometry' && q.openEnded && q.radiusTop > 0.006 && q.height < 0.4) {
    const a = q.radiusBottom, b = q.radiusTop, h = q.height, t = Math.min(0.0012, b * 0.09); let bot = false; for (const s of o.parent.children) if (s !== o && s.isMesh && (s.material === o.material || (s.material.isMeshPhysicalMaterial && s.material.transparent && !s.material.map)) && s.geometry.type === 'CylinderGeometry' && s.geometry.parameters.height < 0.0025 && s.geometry.parameters.radiusTop > a * 0.85) { s.visible = false; bot = true; }
    r = hqVesselGeo([[0, 0], [a - 0.0016, 0], [a - 0.0004, 0.0005], [a, 0.0016], [(a + b) / 2, h / 2], [b, h]], t, 0, 56); r.translate(0, -h / 2, 0); void bot;
  } else if (g.type === 'LatheGeometry' && q.points && q.points.length > 3) {
    const P = q.points, R = P.reduce((m, v) => Math.max(m, v.x), 0); let up = P[0].x < 0.001 && R > 0.006; for (let i = 1; i < P.length; i++) if (P[i].y < P[i - 1].y - 1e-6) up = false; if (up && P[P.length - 1].x > 0.003) r = hqVesselGeo(P.map(v => [v.x, v.y]), Math.min(0.0012, R * 0.09), 0, n);
  }
  if (r) { r.userData.hq = true; o.geometry = r; }
}
/* wood: long grain with darker late-wood lines, laid along the longest side of each piece */
function hqWood(o) {
  if (!HT.wood) { const a = hqVal(512, 5), b = hqVal(512, 34), c = hqVal(512, 90);
    HT.wood = hqNoise(512, 512, d => { for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const w = a(x, y) * 1.5 + a((x * 3) & 511, y) * 0.4, l = Math.sin((y / 512 * 11 + w) * 6.283), k = Math.pow(0.5 + 0.5 * l, 3), f = c((x >> 3) & 511, y) - 0.5, e = b((x >> 2) & 511, (y * 3) & 511) - 0.5, v = 222 - 17 * k + 30 * f + 22 * e, i = (y * 512 + x) * 4; d[i] = v; d[i + 1] = v * (0.965 - 0.022 * k); d[i + 2] = v * (0.92 - 0.05 * k); d[i + 3] = 255; } }, { srgb: true, an: 8 }); }
  const g = o.geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.computeBoundingBox(); const s = g.boundingBox.getSize(V3()).toArray(), L = s.indexOf(Math.max(...s)), p = g.attributes.position, nn = g.attributes.normal, U = new Float32Array(p.count * 2), h = hqR();
  for (let i = 0; i < p.count; i++) { const n = [nn.getX(i), nn.getY(i), nn.getZ(i)].map(Math.abs), D = n.indexOf(Math.max(...n)), q = [p.getX(i), p.getY(i), p.getZ(i)], ax = [0, 1, 2].filter(k => k !== D), u = ax.includes(L) ? L : ax[0], v = ax.find(k => k !== u); U[i * 2] = q[u] / 0.34 + h; U[i * 2 + 1] = q[v] / 0.11 + h * 3 + D * 0.37; }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const m = o.material, k = 'wood' + m.color.getHex(); HM[k] = HM[k] || hqFx(new THREE.MeshStandardMaterial({ color: m.color.clone().multiplyScalar(1.12), map: HT.wood, roughness: 0.62 })); o.material = HM[k];
}
/* uneven surface: vertices move by a smooth noise of their place, so that corners shared by two faces stay together */
function hqLump(g, amp, f, seed = 0) {
  g = g.clone(); const p = g.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const l = v.length() || 1, a = Math.sin(v.x * f + seed) + Math.sin(v.y * f * 1.3 + seed * 2.1) + Math.sin(v.z * f * 0.9 + seed * 3.7) + 0.5 * Math.sin((v.x - v.z) * f * 2.3 + seed); v.multiplyScalar(1 + amp * a / l); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g;
}
/* one half of a pair of tweezers: a strip bent outwards, wide at the grip and narrow at the tip (tip at -L/2) */
function hqTweezers(arms, L, shut = 0) {
  arms.forEach((m, k) => { const s = k ? 1 : -1, n = 28, P = [], I = [], t = 0.0006; for (let i = 0; i <= n; i++) { const u = i / n, y = -L / 2 + L * u, w = 0.0007 + 0.0023 * Math.min(1, u / 0.42) ** 1.3 - 0.0006 * Math.max(0, u - 0.8) / 0.2, x = s * (0.0034 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8 - 0.0006 - (0.0009 + shut) * u); for (const [a, b] of [[-t, -w], [t, -w], [t, w], [-t, w]]) P.push(x + a, y, b); }
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const a = i * 4 + c, b = i * 4 + (c + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); } I.push(0, 1, 2, 0, 2, 3); const e = n * 4; I.push(e, e + 2, e + 1, e, e + 3, e + 2); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
    /* smooth along the length, sharp at the edges */ const N = g.attributes.normal, p = g.attributes.position, M2 = new Map(), key = i => [0, 1, 2].map(j => Math.round(p.getComponent(i, j) * 1e6)).join() + (Math.abs(N.getZ(i)) > 0.7 ? 'z' : N.getX(i) > 0 ? 'x' : 'n'); for (let i = 0; i < p.count; i++) { const q = key(i), v = M2.get(q) || M2.set(q, V3()).get(q); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); } for (let i = 0; i < p.count; i++) { const v = M2.get(key(i)).clone().normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    m.geometry = g; m.material = HM.steel; });
}
/* liquids: where on the liquid a point lies (height on the side, distance from the middle on top) tells the shader where the bright rings are */
function hqWater(o) {
  const g = o.geometry; if (!g.attributes.aw) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, n = g.attributes.normal, A = new Float32Array(p.count * 2), R = b.max.x || 1, H = b.max.y - b.min.y || 1; for (let i = 0; i < p.count; i++) { const top = n.getY(i) > 0.9; A[i * 2] = top ? 0 : Math.max(0.001, (p.getY(i) - b.min.y) / H); A[i * 2 + 1] = top ? Math.max(0.001, Math.hypot(p.getX(i), p.getZ(i)) / R) : 0; } g.setAttribute('aw', new THREE.BufferAttribute(A, 2)); }
  hqLiquid(o.material);
}
/* the spoons: handle and bowl pressed from one sheet, with the same bowl the powder rules use */
function hqSpoons(E) {
  E.g.traverse(bar => {
    if (!bar.isMesh || !bar.visible || bar.geometry.type !== 'BoxGeometry') return; bar.geometry.computeBoundingBox(); const e = bar.geometry.boundingBox.getSize(V3()), q = { width: e.x, height: e.y, depth: e.z }; if (!(q.width > 0.004 && q.width < 0.0075 && q.height < 0.0025 && q.depth >= 0.1)) return;
    const bowl = bar.parent.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.thetaStart > 1.5); if (!bowl) return; const r = bowl.geometry.parameters.radius, g = hqSpoonGeo(r * 1.04, r * bowl.scale.z * 1.04, r * bowl.scale.y, -bowl.position.z, q.depth / 2 - bar.position.z); g.rotateY(Math.PI); g.translate(0, 0.0005, 0);
    bar.geometry = g; bar.position.z = 0; HM.spoon = HM.spoon || hqFx(new THREE.MeshStandardMaterial({ color: 0xcfd0cd, metalness: 1, roughness: 0.2, side: THREE.DoubleSide })); bar.material = HM.spoon; bowl.visible = false;
  });
}
/* what every experiment gets: real glass, wood, paper that is not brighter than the room, reflections of this room */
function hqCommon(E) {
  const wood = new Set([0xc9a77c, 0x8a6a48, 0x6d5236, 0x8a5a3a, 0xc9a274, 0xc8a376, 0x5a4632, 0x6e5137, 0x8a6a4a, 0x7a5a3c]), list = []; E.g.traverse(o => { if (o.isMesh || o.isInstancedMesh) list.push(o); });
  for (const o of list) { const m = o.material; if (Array.isArray(m) || !m) continue; const c = m.color && m.color.getHex();
    if (m === M.glassHi || m === M.glassLo) { o.material = HM.glass; o.castShadow = false; hqGlassGeo(o); } else if (m === M.pipette) o.material = HM.pip;
    /* a liquid still without colour is not glass: the rules colour its material later */
    else if (o.isMesh && m.isMeshPhysicalMaterial && m.transparent && !m.map && !m.normalMap && !m.alphaMap && m.side === THREE.FrontSide && (o.geometry.type === 'CircleGeometry' || (o.geometry.type === 'CylinderGeometry' && !o.geometry.parameters.openEnded && o.geometry.parameters.height >= 0.01 && o.geometry.parameters.radiusTop < 0.08)) && m.opacity < 0.75 && !o.userData.owner) hqWater(o);
    else if (m.isMeshPhysicalMaterial && m.transparent && !m.map && !m.normalMap && !m.alphaMap && c === 0xffffff && m.opacity < 0.36) { o.material = HM.glass; o.castShadow = false; hqGlassGeo(o); }
    else if (m.isMeshBasicMaterial && m.map && m.transparent && o.renderOrder === 6 && c === 0xffffff) m.color.setHex(0xe3e1db);
    else if (o.isMesh && m.isMeshStandardMaterial && !m.map && !m.transparent && wood.has(c)) hqWood(o);
    else if (o.isMesh && m.isMeshPhysicalMaterial && m.transparent && !m.map && !m.normalMap && !m.alphaMap && m.side === THREE.FrontSide && m.opacity < 0.75 && ((o.geometry.type === 'CylinderGeometry' && !o.geometry.parameters.openEnded && o.geometry.parameters.radiusTop < 0.08) || o.geometry.type === 'LatheGeometry') && !o.userData.owner) hqWater(o);
    else if (o.isMesh && m.isMeshPhysicalMaterial && m.transparent && !m.map && m.opacity > 0.4 && m.opacity < 0.6 && c === 0xe8f4f4) m.opacity = 0.2;
    else if (m === M.steel) o.material = HM.steel;
  }
}
/* a school microscope: horseshoe foot, curved arm, turret with three lenses, slanted eyepiece */
function hqMicroscope(MC, stageY) {
  const K = MC.children.slice(), keep = o => o.material.isMeshBasicMaterial || (o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width === 0.008); for (const o of K) if (o.isMesh && !keep(o)) o.visible = false;
  const S = (c, r, x = {}) => hqFx(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...x })), white = S(0xdfe1df, 0.32, { clearcoat: 0.4, clearcoatRoughness: 0.2 }), dark = S(0x1f2326, 0.42), cyl = (a, b, h, m, x, y, z, n = 40) => hqMesh(MC, new THREE.CylinderGeometry(a, b, h, n), m, x, y, z), Z = 0.035;
  hqMesh(MC, hqSlab(0.128, 0.168, 0.022, 0.026, 0.004), white, 0, 0.0016, 0); hqMesh(MC, hqSlab(0.12, 0.16, 0.002, 0.024, 0.0006), HM.rubber, 0, 0, 0);
  { const s = new THREE.Shape(); s.moveTo(-0.082, 0.02); s.lineTo(-0.036, 0.02); s.bezierCurveTo(-0.044, 0.06, -0.05, 0.1, -0.05, 0.15); s.bezierCurveTo(-0.05, 0.2, -0.04, 0.226, -0.014, 0.236); s.lineTo(0.052, 0.236); s.quadraticCurveTo(0.06, 0.236, 0.06, 0.245); s.lineTo(0.06, 0.262); s.quadraticCurveTo(0.06, 0.272, 0.05, 0.272); s.lineTo(-0.024, 0.272); s.bezierCurveTo(-0.07, 0.268, -0.086, 0.22, -0.086, 0.15); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 4, curveSegments: 18 }); g.translate(0, 0, -0.015); g.rotateY(-Math.PI / 2); hqMesh(MC, g, white); }
  hqMesh(MC, hqSlab(0.122, 0.104, 0.007, 0.006, 0.001), dark, 0, stageY - 0.0072, Z); hqMesh(MC, hqSlab(0.05, 0.03, 0.02, 0.004), dark, 0, stageY - 0.027, -0.026);
  cyl(0.016, 0.013, 0.02, HM.steel, 0, stageY - 0.018, Z); cyl(0.0185, 0.0185, 0.006, dark, 0, stageY - 0.018, Z); cyl(0.022, 0.025, 0.014, dark, 0, 0.0245, Z); K.filter(o => o.isMesh && o.material.isMeshBasicMaterial && o.geometry.type === 'CylinderGeometry').forEach(o => { o.position.y = 0.0325; });
  /* turret */ const T = new THREE.Group(); T.position.set(0, 0.226, Z); T.rotation.x = 0.26; MC.add(T); hqMesh(T, new THREE.CylinderGeometry(0.021, 0.0235, 0.011, 48), dark); hqMesh(T, new THREE.CylinderGeometry(0.0245, 0.0245, 0.0045, 60), HM.steel, 0, -0.0055, 0);
  for (const [i, h, c] of [[0, 0.044, 0xd8b62a], [1, 0.03, 0xc23a30], [2, 0.036, 0x3a6fc0]]) { const A = new THREE.Group(), an = i * Math.PI * 2 / 3 + Math.PI / 2; if (i === 0) { A.position.set(0, 0.219, Z + 0.0); MC.add(A); } else { A.position.set(Math.cos(an) * 0.013, -0.006, Math.sin(an) * 0.013 - 0.004); A.rotation.set(-Math.sin(an) * 0.5, 0, Math.cos(an) * 0.5); T.add(A); }
    hqMesh(A, new THREE.CylinderGeometry(0.0088, 0.0085, h * 0.6, 32), HM.steel, 0, -h * 0.3, 0); hqMesh(A, new THREE.CylinderGeometry(0.0089, 0.0089, 0.0018, 32), S(c, 0.4), 0, -h * 0.42, 0); hqMesh(A, new THREE.CylinderGeometry(0.0085, 0.0045, h * 0.28, 32), HM.steel, 0, -h * 0.74, 0); hqMesh(A, new THREE.CylinderGeometry(0.0045, 0.004, h * 0.12, 24), dark, 0, -h * 0.94, 0); }
  /* head and eyepiece */ const H = new THREE.Group(); H.position.set(0, 0.276, 0.018); MC.add(H); hqMesh(H, new THREE.CylinderGeometry(0.0235, 0.0255, 0.012, 48), dark, 0, 0, 0); hqMesh(H, new THREE.SphereGeometry(0.0235, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), white, 0, 0.006, 0); const E = new THREE.Group(); E.position.set(0, 0.014, 0.006); E.rotation.x = 0.72; H.add(E); hqMesh(E, new THREE.CylinderGeometry(0.0125, 0.0145, 0.042, 40), white, 0, 0.021, 0); hqMesh(E, new THREE.CylinderGeometry(0.0118, 0.0118, 0.03, 40), HM.steel, 0, 0.05, 0); hqMesh(E, new THREE.CylinderGeometry(0.0148, 0.0135, 0.017, 40), dark, 0, 0.066, 0); hqMesh(E, new THREE.CylinderGeometry(0.0095, 0.0095, 0.0004, 32), HM.bezel, 0, 0.0747, 0, false);
  /* focus wheels on both sides */ for (const x of [-1, 1]) { const w = new THREE.Group(); w.position.set(x * 0.019, 0.075, -0.063); w.rotation.z = -x * Math.PI / 2; MC.add(w); const kn = (r, h, y, m) => { const g = new THREE.CylinderGeometry(r, r, h, 72, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getZ(i)); if (l > r * 0.9) { const k = 1 + 0.018 * (i % 2 ? 1 : -1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); hqMesh(w, g, m, 0, y, 0); }; kn(0.021, 0.013, 0.0065, dark); kn(0.0125, 0.011, 0.0185, dark); hqMesh(w, new THREE.CylinderGeometry(0.0085, 0.0085, 0.0004, 32), HM.steel, 0, 0.0242, 0); }
}
const HQM = f => (E, a = []) => { E.g.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && f(o, o.material, o.geometry, o.geometry.parameters || {})) a.push(o); }); return a; };
const hqHex = (o, c) => o.material.color && o.material.color.getHex() === c;
const HQI = {
  spec(E) { const G = E.grabs.find(o => o.kind === 'gloves'); if (!G) return; for (const m of G.root.children) if (m.isMesh) m.visible = false;
    const knit = hqFx(new THREE.MeshStandardMaterial({ color: 0xd9d2bf, roughness: 0.95, normalMap: Object.assign(HT.cry.clone(), { needsUpdate: true }), normalScale: new THREE.Vector2(0.35, 0.35) })), cuff = hqFx(new THREE.MeshStandardMaterial({ color: 0x3a6db5, roughness: 0.9 })); knit.normalMap.repeat.set(60, 60); G.root.children.forEach(o => { if (o.isMesh) o.visible = false; });
    for (const [x, z, r, y, f] of [[-0.03, 0.045, 0.2, 0.0065, 1], [0.034, 0.05, -0.16, 0.0075, -1]]) { const W = new THREE.Group(); W.position.set(x, y, z); W.rotation.y = r; W.scale.set(f, 1, 1); G.root.add(W); const k = f < 0 ? Object.assign(knit.clone(), { side: THREE.DoubleSide }) : knit; hqMesh(W, hqGloveGeo(0.0022, 0.0046), k); const b = hqMesh(W, new THREE.CylinderGeometry(0.0235, 0.0245, 0.026, 40), cuff, 0, 0.0012, 0.008); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.27); } },
  osm(E) {
    const TW = E.grabs.filter(o => o.kind === 'ostweez'); for (const T of TW) hqTweezers(T.root.children.filter(m => m.isMesh && m.geometry.type !== 'PlaneGeometry'), 0.11);
    const a = HQM((o, m, g, q) => g.type === 'RoundedBoxGeometry' && hqHex(o, 0xeef0ef) || (g.type === 'ExtrudeGeometry' && hqHex(o, 0xeef0ef)) || hqHex(o, 0xeef0ef))(E); for (const G of new Set(a.map(o => o.parent))) hqMicroscope(G, OS.stageY);
    /* onion scales: fine lines run from root to tip */
    const tex = (c, l) => { const t = canvasTex(512, 256, q => { q.fillStyle = c; q.fillRect(0, 0, 512, 256); for (let i = 0; i < 90; i++) { q.strokeStyle = l[i % l.length]; q.globalAlpha = 0.12 + 0.3 * hqR(); q.lineWidth = 0.8 + 3 * hqR(); const x = hqR() * 512; q.beginPath(); q.moveTo(x, 0); q.bezierCurveTo(x + 8 * hqR(), 80, x - 8 * hqR(), 170, x + 5, 256); q.stroke(); } q.globalAlpha = 1; }); return t; };
    const o1 = hqFx(new THREE.MeshPhysicalMaterial({ map: tex('#8a2f5e', ['#5d1540', '#c0749c', '#741f4e', '#a8497c']), roughness: 0.28, side: THREE.DoubleSide })), o2 = hqFx(new THREE.MeshPhysicalMaterial({ map: tex('#e9dfe2', ['#cfb4c1', '#f4eef0', '#d8c5cd']), roughness: 0.34, side: THREE.BackSide }));
    for (const o of HQM(o => hqHex(o, 0x8a2a5a) || hqHex(o, 0xf4eef0))(E)) { if (o.geometry.type !== 'CylinderGeometry') continue; const inn = hqHex(o, 0xf4eef0), g = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 40, 16, true, -0.8, 1.6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.02, k = Math.sqrt(1 - 0.32 * v * v) - (inn ? 0.045 : 0); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); o.geometry = g; o.material = inn ? o2 : o1; o.castShadow = true; const up = o.position.x < 0; o.rotation.set(up ? Math.PI / 2 : -Math.PI / 2, up ? 0.5 : -0.35, 0, 'YXZ'); o.position.set(up ? -0.014 : 0.018, up ? 0.0165 : -0.0085, up ? -0.006 : 0.008); }
    for (const o of HQM((o, m, g, q) => g.type === 'CylinderGeometry' && q.radiusTop === 0.045 && q.height === 0.006)(E)) { o.geometry = new THREE.LatheGeometry([[0, -0.003], [0.026, -0.003], [0.028, -0.0022], [0.036, -0.001], [0.046, 0.0034], [0.0465, 0.0041], [0.0458, 0.0044], [0.035, 0.0004], [0.029, -0.0006], [0, -0.0008]].map(v => new THREE.Vector2(...v)), 72); o.material = hqFx(new THREE.MeshPhysicalMaterial({ color: 0xe6e6e2, roughness: 0.16 })); }
  },
  enz(E) {
    const TW = E.grabs.filter(o => o.kind === 'eztweez'); for (const T of TW) hqTweezers(T.root.children.filter(m => m.isMesh && m.geometry.type !== 'SphereGeometry'), 0.12);
    const wet = {}, pot = hqFx(new THREE.MeshPhysicalMaterial({ color: 0xdccb93, roughness: 0.42, normalMap: HT.fine, normalScale: new THREE.Vector2(0.45, 0.45) })); let k = 0;
    for (const o of HQM((o, m, g) => hqHex(o, 0xe8d9a8) || hqHex(o, 0x6e1f22) || hqHex(o, 0x7a6656))(E)) { const c = o.material.color.getHex(); k++; if (c === 0xe8d9a8) { if (o.geometry.type !== 'SphereGeometry') { o.geometry = hqLump(new RoundedBoxGeometry(0.009, 0.007, 0.009, 3, 0.0006), 0.00012, 700, k); o.material = pot; } else o.material = pot; continue; }
      if (o.geometry.type === 'SphereGeometry') { const r = o.geometry.parameters.radius; o.geometry = hqLump(new THREE.SphereGeometry(r, 28, 20), r * 0.055, 2.6 / r, k * 1.7); } wet[c] = wet[c] || hqFx(new THREE.MeshPhysicalMaterial({ color: c === 0x6e1f22 ? 0x5e1a1c : 0x786555, roughness: c === 0x6e1f22 ? 0.2 : 0.42, normalMap: HT.fine, normalScale: new THREE.Vector2(0.3, 0.3) })); if (!TW.some(T => T.root.children.includes(o))) o.material = wet[c]; }
    for (const o of HQM(o => hqHex(o, 0xcdbb94))(E)) hqPowder(o.material, 'salt'); for (const o of HQM((o, m) => hqHex(o, 0x6b3a12) && m.transparent)(E)) { o.material = HM.amber; o.castShadow = true; hqGlassGeo(o, 64); }
  },
  ion(E) { for (const o of HQM(o => hqHex(o, 0xdfe2e4))(E)) { if (!o.material.userData.hqp) { hqPowder(o.material, 'salt'); o.material.userData.hqp = 1; } } const pm = HQ.glass('0.95,0.98,1.0', 0.09); for (const o of HQM(o => hqHex(o, 0xf2f7fa) || hqHex(o, 0xe6eef3))(E)) if (o.material.transparent) o.material = pm; },
  ab(E) { const o = ab.tweez; if (!o) return; hqTweezers(o.arms, 0.11, 0.0034); for (const m of o.arms) { m.geometry.rotateX(-Math.PI / 2); } },
  /* the clock hangs where the emergency door stood: the door goes further along the wall */
  esc(E) { if (E.doorGroup) E.doorGroup.position.x = -0.42; },
  cao(E) {
    for (const o of HQM((o, m, g, q) => g.type === 'CylinderGeometry' && Math.abs(q.radiusTop - 0.05) < 1e-3 && q.height < 0.004)(E)) if (o.material === HM.steel) { o.material = HM.pan; o.geometry = new THREE.LatheGeometry([[0, -0.0015], [0.0492, -0.0015], [0.0504, -0.0006], [0.0508, 0.0008], [0.0502, 0.0014], [0.0494, 0.0012], [0.048, 0.0006], [0, 0.0006]].map(v => new THREE.Vector2(...v)), 72); const p = o.geometry.attributes.position, u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * 6, p.getZ(i) * 14); }
    const jug = HQ.glass('0.86,0.94,1.0', 0.1); for (const o of HQM(o => hqHex(o, 0xcfe8ff))(E)) if (o.material.transparent) o.material = jug;
  },
  dna(E) { HQM((o, m) => { if (m.isMeshStandardMaterial && !m.map) m.roughness = Math.min(m.roughness, 0.34); })(E); },
  mom(E) {
    /* tape dispenser: heavy body, roll on a hub, toothed blade */
    for (const R of HQM((o, m, g, q) => g.type === 'TorusGeometry' && hqHex(o, 0xf6f0d0))(E)) { const B = R.parent.children.find(o => o.isMesh && hqHex(o, 0x2f6fb5)); if (B) { R.visible = B.visible = false; const p = B.position, D = new THREE.Group(); D.position.set(p.x, p.y - 0.015, p.z); B.parent.add(D);
      const s = new THREE.Shape(); s.moveTo(-0.043, 0.002); s.lineTo(0.043, 0.002); s.lineTo(0.044, 0.036); s.lineTo(0.036, 0.036); s.quadraticCurveTo(0.03, 0.02, 0.022, 0.018); s.lineTo(-0.02, 0.018); s.quadraticCurveTo(-0.04, 0.017, -0.043, 0.008); s.closePath(); const bg = new THREE.ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: true, bevelSize: 0.0018, bevelThickness: 0.002, bevelSegments: 4, curveSegments: 12 }); bg.translate(0, 0, -0.018); hqMesh(D, bg, hqFx(new THREE.MeshPhysicalMaterial({ color: 0x2b5f9c, roughness: 0.38 })));
      const ring = (a, b, w, m) => { const g = new THREE.LatheGeometry([[a, -w], [b - 0.0004, -w], [b, -w + 0.0004], [b, w - 0.0004], [b - 0.0004, w], [a, w], [a, -w]].map(v => new THREE.Vector2(...v)), 72); g.rotateX(Math.PI / 2); return hqMesh(D, g, m, -0.004, 0.0445, 0); }; ring(0.0155, 0.0255, 0.0065, hqFx(new THREE.MeshPhysicalMaterial({ color: 0xc9bd8a, roughness: 0.14 }))); ring(0.0125, 0.0157, 0.0068, hqFx(new THREE.MeshStandardMaterial({ color: 0xe2e2de, roughness: 0.5 }))); for (const z of [-1, 1]) hqMesh(D, new THREE.CylinderGeometry(0.0118, 0.0118, 0.004, 40), HM.dark, -0.004, 0.0445, z * 0.0075).rotation.x = Math.PI / 2; for (const z of [-1, 1]) hqMesh(D, hqSlab(0.009, 0.003, 0.032, 0.001, 0.0005), hqFx(new THREE.MeshPhysicalMaterial({ color: 0x2b5f9c, roughness: 0.38 })), -0.004, 0.016, z * 0.0115);
      hqMesh(D, hqSlab(0.003, 0.017, 0.003, 0.0004, 0.0003), HM.steel, 0.0452, 0.0365, 0); const strip = hqMesh(D, new THREE.PlaneGeometry(0.0375, 0.012), hqFx(new THREE.MeshPhysicalMaterial({ color: 0xf2ecd0, transparent: true, opacity: 0.35, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false })), 0.0275, 0.0415, 0, false); strip.rotation.set(-Math.PI / 2, 0.0, 0); strip.rotation.order = 'ZXY'; strip.rotation.z = -0.13; } }
    for (const o of HQM((o, m, g) => g.type === 'SphereGeometry' && hqHex(o, 0xffffff) && m.isMeshStandardMaterial && !m.transparent)(E)) { const r = o.geometry.parameters.radius; o.geometry = hqLump(new THREE.SphereGeometry(r, 28, 20), r * 0.03, 5 / r, 1); o.material = hqFx(new THREE.MeshStandardMaterial({ color: 0xe4e4e0, roughness: 1, normalMap: HT.fine, normalScale: new THREE.Vector2(0.9, 0.9) })); }
  }
};
HQI.bond = HQI.sil = E => { HQM((o, m, g) => { if (g.type === 'SphereGeometry' && m.isMeshStandardMaterial && !m.transparent) m.roughness = Math.min(m.roughness, 0.26); })(E); };
function hqDressInt() {
  for (const k in EXPS) { const E = EXPS[k]; try { hqCommon(E); hqSpoons(E); if (HQI[k]) HQI[k](E); for (const o of E.grabs) if (/gear$/.test(o.kind)) hqGearMesh(o.root); } catch (e) { console.error('hq ' + k, e); } }
  labRoot.traverse(o => { if (o.isMesh && (o.material === M.glassHi || o.material === M.glassLo)) o.material = HM.glass; }); M.glassHi = M.glassLo = HM.glass; M.pipette = HM.pip;
  hqAll(Object.values(EXPS).map(E => E.g)); try { loadHandSkin(inputs[0], 'left'); loadHandSkin(inputs[1], 'right'); } catch (e) { console.warn('hand', e); }
}
