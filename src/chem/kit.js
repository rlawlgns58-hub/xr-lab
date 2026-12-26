/* ===================================================================
   화학 실험 도구 상자: 그릇·스포이트·약숟가락·전자저울·측정기·기체·입자 모형
   Every chemistry experiment is written on top of these parts (see README.md in src/chem).
   X.S is plain data (saved for undo): v = vessels {ml, n: {substance: mmol}, T, g}, dr = droppers, hd = spoons and papers, f = flags, recs = records.
   =================================================================== */
const CKX = {}, CKLV = {};
const _k1 = V3(), _k2 = V3(), _k3 = V3(), _kq = new THREE.Quaternion(), _km = new THREE.Matrix4(), _kc = new THREE.Color(), _ks = V3();
const ckHeld = o => !!(o && (o.held || o.desk));
const ckDrop = o => { if (o.held) { const st = o.held; st.holding = null; o.held = null; } if (o.desk) deskDrop(false); };
const ckLab = (obj, l, out = V3()) => { obj.updateWorldMatrix(true, false); return out.copy(l).applyMatrix4(obj.matrixWorld).applyMatrix4(labInv); };
const ckQ = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const ckStd = (c, r = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
/* ---- how glass, liquids and powders look ----
   Glass: clear where one looks straight through it, brighter along the outline where the wall is seen edge-on, with the room's lights mirrored in it.
   One cheap pass, the same on a headset and on a computer. */
const ckGlassFx = (m, tint = [0.8, 0.9, 0.9], base = 0.035, edge = 0.5) => {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
      float fz = 1.0 - abs(dot(normalize(vViewPosition), normal)); float ga = ${base.toFixed(3)} + ${edge.toFixed(3)} * pow(fz, 3.0);
      vec3 sp = totalSpecular; float sl = clamp(max(sp.r, max(sp.g, sp.b)), 0.0, 1.0) * (0.35 + 0.65 * fz); float a = clamp(ga + sl, 0.0, 1.0);
      outgoingLight = (mix(vec3(${tint.map(v => v.toFixed(3)).join(',')}), vec3(0.3, 0.37, 0.38), 0.75 * smoothstep(0.8, 0.97, fz)) * ga + sp * (0.35 + 0.65 * fz)) / max(a, 0.001); diffuseColor.a = a; }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ckglass' + tint + base + edge; return m;
};
M.glassHi = M.glassLo = ckGlassFx(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5, specularIntensity: 1 }));
M.pipette = ckGlassFx(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.7 }), [0.84, 0.92, 0.93], 0.05, 0.6);
/* a room with bright windows and dark corners, for things that shine like a mirror */
const ckShine = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 128); [[0, '#ffffff'], [0.3, '#cfd9df'], [0.5, '#8b989f'], [0.56, '#46525a'], [0.72, '#a9b5bb'], [1, '#dfe6e9']].forEach(([a, b]) => v.addColorStop(a, b)); g.fillStyle = v; g.fillRect(0, 0, 256, 128); for (const [x, w, k] of [[14, 26, '#ffffff'], [66, 9, '#1b2125'], [92, 34, '#ffffff'], [150, 12, '#20272b'], [176, 22, '#f4fbff'], [226, 14, '#171c1f']]) { g.fillStyle = k; g.fillRect(x, 26, w, 90); } const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; const r = pmrem.fromEquirectangular(t).texture; t.dispose(); return r; })();
/* a liquid in a vessel: attribute aw = (how high up the side, how far out on the surface). A brighter ring where it climbs the wall, a mirror-like top */
const ckIce = ckGlassFx(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, transparent: true, depthWrite: false, envMapIntensity: 1.6 }), [0.86, 0.94, 0.98], 0.3, 0.55);
const ckLiq = (c = [0.85, 0.94, 1], a = 0.3, body = false) => {
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(...c), transparent: true, opacity: a, roughness: 0.04, clearcoat: 1, depthWrite: false, envMapIntensity: 1.2, side: THREE.DoubleSide });
  /* light comes through a liquid and takes its colour; it is not lit like paint */
  const thru = 'outgoingLight += diffuseColor.rgb * 0.82 - totalDiffuse;';
  if (!body) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${thru}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'ckliq0'; }
  else {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aw; varying vec2 vAw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAw = aw;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAw;').replace('#include <opaque_fragment>', `{ ${thru}
        float fz = 1.0 - abs(dot(normalize(vViewPosition), normal)); float ring = max(smoothstep(0.93, 1.0, vAw.x), smoothstep(0.9, 1.0, vAw.y));
        float side = step(vAw.y, 0.0001) * step(0.0001, vAw.x); outgoingLight = mix(outgoingLight, outgoingLight * 0.72, side * pow(fz, 2.5)); outgoingLight += vec3(0.16) * ring;
        diffuseColor.a = clamp(diffuseColor.a + 0.2 * ring + side * 0.22 * pow(fz, 3.0) + (1.0 - side) * 0.25 * pow(fz, 4.0), 0.0, 1.0); }
      #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'ckliq';
  } return m;
};
/* grains of a powder: a speckled picture used as colour and as relief, and a heap that is not a perfect dome */
const ckGrain = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256), R = snRand(41), n = Array.from({ length: 65536 }, () => R());
  for (let i = 0; i < 65536; i++) { const x = i & 255, y = i >> 8, at = (a, b) => n[((b & 255) << 8) | (a & 255)], big = (at(x >> 2, y >> 2) + at((x >> 2) + 64, (y >> 2) + 64)) / 2, v = 138 + 62 * n[i] + 40 * big; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return (u, v, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); t.anisotropy = maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
})();
const ckGrainT = {}, ckPow = (c, u = 3, v = 1.5) => { const k = u + '_' + v, t = ckGrainT[k] || (ckGrainT[k] = [ckGrain(u, v, true), ckGrain(u, v, false)]); return new THREE.MeshStandardMaterial({ color: c, roughness: 0.98, map: t[0], bumpMap: t[1], bumpScale: 3 }); };
/* unit heap: radius 1, height 1; slope 0 = level powder in a jar, 1 = a poured cone with a rounded top */
const ckHeapGeo = (slope = 1, seed = 5) => {
  const g = new THREE.CircleGeometry(1, 40, 0, Math.PI * 2), R = snRand(seed), nr = 12, nk = 40, P = [0, 1, 0], U = [0.5, 0.5], I = [], ph = Array.from({ length: 6 }, () => R() * 6.28); g.dispose();
  for (let j = 1; j <= nr; j++) for (let k = 0; k < nk; k++) { const r = j / nr, a = k / nk * Math.PI * 2, w = 0.05 * Math.sin(3 * a + ph[0]) + 0.04 * Math.sin(5 * a + ph[1]) + 0.03 * (R() - 0.5), rr = j === nr && slope < 1 ? 1 : r * (1 + w * r * slope), y = Math.max(0, slope ? (Math.sqrt((1 - r) ** 2 + 0.02) - 0.1414 * r) * 0.98 * (1 + 0.1 * (R() - 0.5)) : 0) + (slope < 1 ? (1 - slope) * (0.5 + 0.35 * Math.sin(2 * a + ph[2]) * r * (1 - r) * 3 - 0.35 * r * r + 0.08 * (R() - 0.5)) : 0);
    P.push(Math.cos(a) * rr, j === nr && slope === 1 ? 0 : y, Math.sin(a) * rr); U.push(0.5 + Math.cos(a) * r / 2, 0.5 + Math.sin(a) * r / 2); }
  for (let k = 0; k < nk; k++) { const k1 = (k + 1) % nk; I.push(0, 1 + k1, 1 + k); for (let j = 0; j < nr - 1; j++) { const a = 1 + j * nk + k, b = 1 + j * nk + k1; I.push(a, b, a + nk, b, b + nk, a + nk); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); return q;
};
/* a paper label stuck round a vessel: it follows the glass, and the words are as large as the glass allows (long names go on two lines) */
const ckSheet = (rT, rB, h, w) => { const a = w / ((rT + rB) / 2); return new THREE.CylinderGeometry(rT, rB, h, 20, 1, true, -a / 2, a); };
/* the side that faces the seat */
const ckFace = (x, z) => Math.atan2(-0.03 - x, 0.45 - z);
function ckWrap(text, sub, rAt, y, H, lw, room) {
  const W = 640, g0 = ckWrap.g || (ckWrap.g = document.createElement('canvas').getContext('2d')), fit = (t, px, wt) => { g0.font = `${wt} ${px}px ${FONT}`; const w = g0.measureText(t).width; return w > W - 56 ? px * (W - 56) / w : px; };
  text = String(text).replace(/(\d) (M|mL|g|%)(?= |$)/g, '$1\u00a0$2'); let L = [text]; const sp = text.split(' '); if (sp.length > 1 && fit(text, 150, 900) < 118) { let b = 1, bd = 1e9; for (let i = 1; i < sp.length; i++) { const d = Math.abs(sp.slice(0, i).join(' ').length - sp.slice(i).join(' ').length); if (d < bd) { bd = d; b = i; } } L = [sp.slice(0, b).join(' '), sp.slice(b).join(' ')]; }
  const f = Math.min(...L.map(t => fit(t, L.length > 1 ? 128 : 150, 900))), fs = sub && sub.trim() ? fit(sub, 82, 700) : 0, ch = Math.ceil(f * 1.18 * L.length + (fs ? fs * 1.25 : 0) + 34);
  const r = rAt(y); let w = Math.min(Math.max(lw * 1.25, 0.036), r * 1.75), h = w * ch / W; if (h > room) { w *= room / h; h = room; }
  const y0 = clamp(y, h / 2 + 0.003, H - h / 2 - 0.003), t = canvasTex(W, ch, g => { g.fillStyle = '#fdfdfb'; rr(g, 3, 3, W - 6, ch - 6, 26); g.fill(); g.strokeStyle = '#b9c4c2'; g.lineWidth = 5; g.stroke(); g.textAlign = 'center'; g.fillStyle = '#10201b'; L.forEach((q, i) => { g.font = `900 ${f}px ${FONT}`; g.fillText(q, W / 2, 17 + f * 1.18 * (i + 0.8)); }); if (fs) { g.font = `700 ${fs}px ${FONT}`; g.fillStyle = '#43524d'; g.fillText(sub, W / 2, 17 + f * 1.18 * L.length + fs * 0.9); } }, { ss: 0.8 });
  const m = new THREE.Mesh(ckSheet(rAt(y0 + h / 2) + 0.0009, rAt(y0 - h / 2) + 0.0009, h, w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.y = y0; m.renderOrder = 6; m.userData.noRest = true; return m;
}
/* the white scale printed on beakers and flasks */
const ckScaleT = {};
function ckScale(root, rAt, hOf, max, H) {
  const st = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(q => max / q <= 6) || 500, y1 = hOf(Math.floor(max / st) * st), h = y1 + 0.004, w = Math.min(0.024, rAt(h / 2) * 0.95), W = 256, C = Math.round(W * h / w), key = [st, max, h, w].join(), Y = ml => C - hOf(ml) / h * C, fp = Math.min(0.0056 / h * C, W * 0.27);
  const t = ckScaleT[key] || (ckScaleT[key] = canvasTex(W, C, g => { g.fillStyle = g.strokeStyle = '#f2f7f7'; g.font = `800 ${fp}px ${FONT}`; for (let ml = st / 2; ml <= max + 1e-6; ml += st / 2) { const big = Math.abs(ml / st - Math.round(ml / st)) < 1e-6, y = Y(ml); g.fillRect(0, y - 2.5, big ? W * 0.34 : W * 0.2, 5); if (big) g.fillText(String(Math.round(ml)), W * 0.4, Math.max(fp * 0.8, y + fp * 0.35)); } }));
  const m = new THREE.Mesh(ckSheet(rAt(h) + 0.0007, rAt(0.004) + 0.0007, h, w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.85 })); m.position.y = h / 2; m.rotation.y = 1.02; m.renderOrder = 6; m.userData.noRest = true; root.add(m); return m;
}
const ckMesh = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !mat.transparent; g.add(m); return m; };
const ckBox = (w, h, d, r = 0.002) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const ckCyl = (r0, r1, h, n = 36, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const ckMix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/* molar mass, g/mol */
const CK_M = { NaCl: 58.4, C12H22O11: 342.3, C6H12O6: 180, H2O: 18, C2H5OH: 46.1, CaCO3: 100, CO2: 44, HCl: 36.5, NaOH: 40, Na2SO4: 142, CH3COOH: 60, HM: 116, SA: 138 };

function ckExp(d) {
  const g = new THREE.Group(); g.visible = false; labRoot.add(g);
  const X = { key: d.key, name: d.name, d, g, G: new THREE.Group(), L: [new THREE.Group(), new THREE.Group()], grabs: [], pickables: [], cAns: {}, mPrev: [], S: null, vs: {}, dr: {}, hd: {}, parts: [], targets: [], warnT: 0, lookers: [], homes: [] };
  g.add(X.G, ...X.L); CKX[d.key] = X; CKLV[d.key] = d.lv.map(t => ({ desc: t }));
  const lv = () => state.level > 0 ? 1 : 0; X.lv = lv;
  X.warn = msg => { const n = performance.now(); if (n - X.warnT < 1700) return; X.warnT = n; tone(300, 220, 0.18, 0.05, 'square'); log(msg, true); };
  X.changed = () => { checkMissions(); X.card(); markScreens(); renderBar(); };
  X.flag = (k, msg) => { if (X.S.f[k]) return false; X.S.f[k] = true; if (msg) log(msg, true); X.changed(); return true; };
  X.rec = r => { X.S.recs.push(r); X.changed(); };
  /* one undo entry for one gesture with a tool */
  X.once = (o, label) => { if (o.undoOn) return; o.undoOn = true; recordUndo(label); };
  X.fresh = () => { const S = { v: {}, dr: {}, hd: {}, b: {}, f: {}, recs: [], ...(d.fresh ? d.fresh(lv()) : {}) }; for (const p of X.parts) if (p.fresh) p.fresh(S, lv()); return S; };
  X.look = () => { for (const p of X.parts) if (p.look) p.look(); if (d.look) d.look(X, lv()); shadowDirty = true; };
  X.build = () => { ckFx(X); ckPiles(X); d.build(X, X.G, X.L); X.S = X.fresh(); X.cardTex = canvasTex(640, 600, () => {}, { ss: 2 }); X.card(); };
  X.reset = () => {
    for (const o of X.grabs) { ckDrop(o); o.anim = null; o.free = false; o.undoOn = false; if (o.homes) o.homeP = o.homes[lv()].clone(); if (o.deskMode !== 'drag') sendHome(o); o.root.visible = o.lv == null || o.lv === lv(); }
    X.S = X.fresh(); X.FX.clear(); X.look();
  };
  X.setLevel = () => { X.L[0].visible = lv() === 0; X.L[1].visible = lv() === 1; X.cAns = {}; X.reset(); X.card(); };
  X.renew = () => { recordUndo('새로 하기'); const recs = X.S.recs, f = X.S.f, keep = (d.keep || []).map(k => [k, X.S[k]]); X.reset(); X.S.recs = recs; X.S.f = f; for (const [k, v] of keep) X.S[k] = v; X.look(); log('기구를 처음 상태로 돌려놓았어요 (기록은 그대로)', true); X.changed(); };
  X.steps = () => { const st = d.steps(X, lv()).map(q => Array.isArray(q) ? { t: q[0], done: !!q[1], v: q[2] } : q); st.push({ t: '결론 빈칸 채우기', done: conclState(X).correct }); return st; };
  X.missions = () => { const st = X.steps(), m = d.mis ? d.mis[lv()] : null; return [...(m ? m.map(([t, ...i]) => ({ t, done: i.every(k => st[k].done) })) : st.slice(-4, -1)), { t: '결론 빈칸을 모두 맞게 채우기', done: st[st.length - 1].done }]; };
  X.conclusions = () => { let n = 0; return d.concl(X, lv()).map(s => s.split(/(\{[^}]*\})/).filter(Boolean).map(p => { if (p[0] !== '{') return p; const o = p.slice(1, -1).split('|'); return { k: 'q' + n++, opts: o, ans: o[0] }; })); };
  X.update = (dt, now) => {
    for (const p of X.parts) if (p.step && (p.lv == null || p.lv === lv())) p.step(dt, now);
    if (d.step) d.step(X, dt, now, lv());
    X.FX.step(dt, now);
    if (now - (X.cT || 0) > 350) { X.cT = now; const k = X.steps().map(s => `${+s.done}${s.v || ''}`).join('|'); if (k !== X.cK) { X.card(); checkMissions(); } const r = X.readingText(); if (r !== X.rK) { X.rK = r; screens[0].dirty = true; drawerDirty = true; } }
  };
  X.card = () => {
    if (!X.cardTex) return; const st = X.steps(), l = lv(), C = d.card[l], g = X.cardTex.userData.g, W = 640, H = 600, cur = st.findIndex(s => !s.done), dy = Math.min(72, 432 / st.length);
    X.cK = st.map(s => `${+s.done}${s.v || ''}`).join('|');
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, W, H); g.fillStyle = '#0e7a66'; g.fillRect(0, 0, W, 66); g.fillStyle = '#fff'; const tt = `탐구 과정 · ${C[0]}`; fitFont(g, tt, 800, 32, W - 40); g.fillText(tt, 22, 44);
    st.forEach((s, i) => {
      const y = 72 + dy * (i + 0.62), on = i === cur; if (on) { g.fillStyle = '#d9f1ea'; rr(g, 8, y - dy * 0.55, W - 16, dy - 6, 12); g.fill(); }
      let vw = 0; if (s.v) { fitFont(g, s.v, 700, 22, 150); vw = g.measureText(s.v).width + 18; g.textAlign = 'right'; g.fillStyle = '#56635f'; g.fillText(s.v, W - 22, y); g.textAlign = 'left'; }
      g.fillStyle = s.done ? '#0e7a66' : on ? '#0b5c4c' : '#7b8682'; const tx = `${s.done ? '✓' : `${i + 1}.`} ${s.t}`; fitFont(g, tx, on ? 800 : 600, 26, W - 44 - vw); g.fillText(tx, 22, y);
    });
    g.fillStyle = '#3d4a46'; fitFont(g, C[1], 700, 23, W - 44); g.fillText(C[1], 22, H - 54); g.fillStyle = '#9a4a2b'; const w = `⚠ ${C[2]}`; fitFont(g, w, 600, 21, W - 44); g.fillText(w, 22, H - 18);
    X.cardTex.needsUpdate = true;
  };
  X.conditionText = () => d.cond(X, lv()); X.readingText = () => d.read(X, lv());
  X.tableData = () => { const t = d.table(X, lv()); return { cols: t.cols.map(([a, w]) => ({ t: a, w })), rows: t.rows, empty: t.empty || '실험을 하면 자동으로 기록돼요' }; };
  X.graphData = () => ({ pts: [], empty: '실험을 하면 그래프가 그려져요', ...d.graph(X, lv()) });
  const extra = () => d.bar ? d.bar(X, lv()) : [];
  X.actions = () => [...extra().slice(0, 2).map(b => ({ id: 'ck-' + b.id, label: b.label, disabled: b.disabled, click: b.click })), { id: 'ck-new', label: '새로 하기', click: X.renew }, { id: 'center', label: renderer.xr.isPresenting ? '자리 맞추기' : '시점 초기화', click: recenter }];
  X.bar = () => { const o = deskObj; return [{ id: 'put', label: '내려놓기', disabled: !o }, { id: 'sq', label: `${o && o.sqName || '기울이기·짜기'} (누르고 있기)`, hold: true, disabled: !(o && o.onSqueeze) }, ...extra().map(b => ({ id: b.id, label: b.label, disabled: b.disabled })), { id: 'new', label: '새로 하기' }]; };
  X.barAction = id => { if (id === 'put') deskDrop(); else if (id === 'new') X.renew(); else { const b = extra().find(q => q.id === id); if (b) b.click(); } };
  X.hold = (id, on) => { if (id === 'sq' && deskObj) setSqueeze(deskObj, on); };
  X.needShadow = () => false; X.onLeave = () => { if (d.leave) d.leave(X); };
  X.help = [...d.lv.map((_, i) => `<b>${['초급', '중급'][i]}</b>: ${d.help[i]}`), '마우스: 기구를 클릭해 들고, 그릇 위에서 스페이스(또는 아래 [기울이기·짜기])를 누르고 있어요. 다시 클릭하면 내려놓아요. 되돌리기: Ctrl+Z'];
  { const f = ckLens(X); Object.defineProperty(X, 'lens', { get: () => CK_NOLENS[d.key + lv()] ? null : f }); }
  X.poseOf = o => ({ p: o.root.position.toArray(), q: o.root.quaternion.toArray(), free: !!o.free, vis: o.root.visible });
  X.snapshot = () => ({ cAns: { ...X.cAns }, S: JSON.parse(JSON.stringify(X.S)), poses: X.grabs.map(X.poseOf) });
  X.restore = s => {
    for (const o of X.grabs) { ckDrop(o); o.anim = null; }
    X.cAns = { ...s.cAns }; X.S = JSON.parse(JSON.stringify(s.S));
    X.grabs.forEach((o, i) => { const q = s.poses[i]; o.root.position.fromArray(q.p); o.root.quaternion.fromArray(q.q); o.free = q.free; o.root.visible = q.vis; });
    X.look(); X.card(); markScreens(); renderBar(); looseCheck();
  };
  X.finishHowto = () => {
    const has = k => k === 'pour' ? Object.values(X.vs).some(v => v.o) || Object.values(X.hd).length : k === 'drop' ? Object.keys(X.dr).length : 0, D = d.how || {};
    X.howto = {
      hand: [...(D.hand || []), ...(has('pour') ? [{ i: 'pour', t: '붓기', d: '그릇이나 숟가락을 집어 입구 위에서 손을 기울여요' }] : []), ...(has('drop') ? [{ i: 'middle', t: '스포이트 짜기', d: '집은 채 중지를 엄지에 대고 있으면 방울이 떨어져요' }] : [])],
      ctrl: [...(D.ctrl || D.hand || []).map(q => ({ ...q, i: { pinch: 'trigger', middle: 'button' }[q.i] || q.i })), ...(has('pour') ? [{ i: 'pour', t: '붓기', d: '잡은 채 입구 위에서 컨트롤러를 기울여요' }] : []), ...(has('drop') ? [{ i: 'button', t: '스포이트 짜기', d: '잡은 채 다른 버튼을 누르고 있어요' }] : [])],
      mouse: [...(D.mouse || D.hand || []).map(q => ({ ...q, i: { pinch: 'drag' }[q.i] || q.i })), ...(has('pour') || has('drop') ? [{ i: 'space', t: '붓기·짜기', d: '들고 그릇 위로 옮긴 뒤 스페이스나 마우스를 누르고 있어요' }] : [])]
    };
  };
  return X;
}
/* ---- a thing that can be picked up ---- */
function ckTool(X, kind, root, meshes, homeP, homeQ, extra = {}) {
  const o = Object.assign({ kind, root, held: null, desk: false, deskMode: 'carry', anim: null, tip: V3(), seg: [V3(-0.01, 0, 0), V3(0.01, 0, 0)], anchor: V3(), homeP: homeP.clone(), homeQ: homeQ || new THREE.Quaternion(), smoothed: false, X }, extra);
  own(o, meshes, X.pickables); root.position.copy(o.homeP); root.quaternion.copy(o.homeQ); if (!root.parent) X.G.add(root); X.grabs.push(o); allGrabs.push(o);
  const st = o.settle; o.settle = () => { o.undoOn = false; if (st && st() !== false) return; restFree(o, { lie: !!o.lie }); };
  o.deskMoveFn = () => { const h = rayToPlane(0.03); if (!h) return; h.x = clamp(h.x, -0.6, 0.6); h.z = clamp(h.z, -0.42, 0.26); o.dp = h; if (o.deskPose) o.deskPose(h, 0); else { o.root.quaternion.copy(o.carryQ || o.homeQ); o.root.position.copy(h).sub(o.tip.clone().applyQuaternion(o.root.quaternion)); } };
  X.parts.push({ step(dt) { if (o.desk && o.dp && o.deskPose) o.deskPose(o.dp, dt); }, lv: o.lv });
  return o;
}
/* ---- effects: falling drops and grains, bubbles, vapour, streams ---- */
function ckFx(X) {
  const G = X.G, inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.userData.noRest = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _kc.set(0xffffff)); G.add(m); return m; };
  const sp = new THREE.SphereGeometry(1, 10, 8), F = X.FX = {
    dr: inst(sp, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }), 90), bb: inst(sp, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.02, clearcoat: 1, depthWrite: false }), 260), L: [], S: {}, puffs: []
  }; F.bb.renderOrder = 4;
  /* p: start (lab), y: where it lands, c: [r,g,b] */
  F.drop = (p, y, c, r = 0.0019, done) => { if (F.L.length < 90) F.L.push({ p: p.clone(), y, c, r, v: 0, done }); else if (done) done(); };
  F.clear = () => { F.L.length = 0; for (const k in F.S) F.S[k].visible = false; };
  F.stream = (key, a, y, w, c) => { let m = F.S[key]; if (!m) { m = F.S[key] = new THREE.Mesh(ckCyl(1, 0.7, 1, 12, true), ckLiq([1, 1, 1], 0.55)); m.userData.noRest = true; m.renderOrder = 3; G.add(m); } if (!a || a.y <= y) { m.visible = false; return; } m.visible = true; m.material.color.setRGB(c[0], c[1], c[2]); m.material.opacity = Math.max(0.4, c[3] || 0.4); const h = a.y - y; m.scale.set(w, h, w); m.position.set(a.x, y + h / 2, a.z); };
  F.step = (dt, now) => {
    let n = 0; for (let i = F.L.length - 1; i >= 0; i--) { const q = F.L[i]; q.v += 9.8 * dt; q.p.y -= q.v * dt; if (q.p.y <= q.y) { F.L.splice(i, 1); if (q.done) q.done(); } }
    for (const q of F.L) { F.dr.setMatrixAt(n, _km.compose(q.p, _kq.identity(), _ks.setScalar(q.r))); F.dr.setColorAt(n++, _kc.setRGB(...q.c.slice(0, 3))); }
    if (n || F.dr.count) { F.dr.count = n; F.dr.instanceMatrix.needsUpdate = true; if (F.dr.instanceColor) F.dr.instanceColor.needsUpdate = true; }
    n = 0; const t = now / 1000;
    for (const k in X.vs) {
      const v = X.vs[k], fz = v.fizz || 0; if (fz <= 0.004 || !isShown(v.root)) continue; const s = X.S.v[k], h = v.h2 || 0; if (h < 0.002) continue; const m = Math.min(70, Math.ceil(fz * 60));
      for (let j = 0; j < m && n < 260; j++) { const ph = (t * (0.7 + 0.5 * ((j * 7) % 5) / 5) * (v.fizzV || 1) + j * 0.137) % 1, a = j * 2.4, y = 0.002 + ph * (h - 0.002), q = v.rAt(y) * 0.82 * Math.sqrt(((j * 13) % 17) / 17) * (v.fizzR || 1); _k1.set(Math.cos(a) * q, y, Math.sin(a) * q); ckLab(v.root, _k1, _k1); F.bb.setMatrixAt(n, _km.compose(_k1, _kq.identity(), _ks.setScalar((v.fizzS || 0.0009) * (0.6 + 0.8 * ((j * 11) % 7) / 7)))); F.bb.setColorAt(n++, _kc.set(0xffffff)); }
      void s;
    }
    if (n || F.bb.count) { F.bb.count = n; F.bb.instanceMatrix.needsUpdate = true; }
  };
}
/* ---- vessels ---- */
const CK_SHAPE = {
  beaker: (r, h) => [[0, 0], [r - 0.003, 0], [r, 0.003], [r, h]],
  erlen: (r, h) => [[0, 0], [r - 0.003, 0], [r, 0.004], [r * 0.97, h * 0.12], [r * 0.4, h * 0.74], [r * 0.38, h * 0.8], [r * 0.4, h]],
  volf: (r, h) => { const p = [[0, 0], [r * 0.5, 0]]; for (let i = 1; i <= 14; i++) { const a = -1.05 + i * 2.35 / 14; p.push([Math.cos(a) * r, r * 0.87 + Math.sin(a) * r]); } const nk = Math.max(0.0052, r * 0.17); p.push([nk, r * 1.95], [nk, h]); return p; },
  tube: (r, h) => [[0, 0], [r * 0.5, 0.0009], [r * 0.86, r * 0.42], [r, r * 0.95], [r, h]],
  cyl: (r, h) => [[0, 0], [r - 0.001, 0], [r, 0.001], [r, h]]
};
/* c: shape, r, h, max (mL), x, z, y, lab, sub, lv, fixed, init(lv) → {ml, n, T}, tare (g), marks: [[mL, text]], homes, ring: false */
function ckVessel(X, name, c) {
  const root = new THREE.Group(), prof = CK_SHAPE[c.shape || 'beaker'](c.r, c.h), H = c.h, N = 80, dy = H / N, Vt = [0];
  const rAt = y => { y = clamp(y, 0, H); for (let i = prof.length - 1; i > 0; i--) if (y >= prof[i - 1][1] && prof[i][1] > prof[i - 1][1]) { const a = prof[i - 1], b = prof[i]; if (y > b[1]) return b[0]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return prof[prof.length - 1][0]; };
  for (let i = 0; i < N; i++) { const q = rAt((i + 0.5) * dy); Vt.push(Vt[i] + Math.PI * q * q * dy * 1e6); }
  const full = Vt[N], hOf = ml => { if (ml <= 0) return 0; let i = 0; while (i < N && Vt[i + 1] < ml) i++; return i >= N ? H : (i + (ml - Vt[i]) / (Vt[i + 1] - Vt[i])) * dy; };
  const glass = ckMesh(root, new THREE.LatheGeometry([...prof, [prof[prof.length - 1][0] + 0.0011, H + 0.0006]].map(p => new THREE.Vector2(p[0] + 0.0004, p[1])), 48), M.glassHi); glassObjects.push(glass); glass.renderOrder = 5;
  const rm = prof[prof.length - 1][0];
  if (c.ring !== false) { const t = ckMesh(root, new THREE.TorusGeometry(rm + 0.0006, 0.0007, 8, 48), M.glassLo, 0, H, 0); t.rotation.x = Math.PI / 2; }
  if (c.shape === 'cyl' && c.foot !== false) ckMesh(root, ckCyl(c.r * 1.9, c.r * 2.1, 0.004), M.glassLo, 0, -0.001, 0);
  /* liquid: a lathe whose upper edge stays level however the vessel is tilted */
  const K = 36, J = 14, geo = new THREE.BufferGeometry(), P = new Float32Array(((J + 1) * (K + 1) + 2 * (K + 2)) * 3), idx = []; geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { const a = j * (K + 1) + k, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const top0 = (J + 1) * (K + 1), bot0 = top0 + K + 2; for (let k = 0; k < K; k++) idx.push(top0, top0 + k + 2, top0 + k + 1, bot0, bot0 + k + 1, bot0 + k + 2); geo.setIndex(idx);
  { const A = new Float32Array(P.length / 3 * 2); let i = 0; for (let j = 0; j <= J; j++) for (let k = 0; k <= K; k++) { A[i++] = Math.max(0.001, j / J); A[i++] = 0; } i += 2; for (let k = 0; k <= K; k++) { A[i++] = 0; A[i++] = 1; } geo.setAttribute('aw', new THREE.BufferAttribute(A, 2)); }
  const mat = ckLiq(undefined, undefined, true), liq = new THREE.Mesh(geo, mat); liq.renderOrder = 2; liq.frustumCulled = false; liq.userData.noRest = true; liq.visible = false; root.add(liq);
  const v = { X, name, c, root, glass, liq, rAt, H, rm, full, max: c.max || full * 0.92, hOf, h2: 0, fizz: 0, tl: 0, side: 1, sx: 0, sz: 0, lv: c.lv };
  const shape = (h, sx, sz) => {
    let i = 0; const top = [], rr0 = rAt(h) * 0.985; for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2; top.push(clamp(h - (sx * Math.cos(a) + sz * Math.sin(a)) * rr0, 0.0004, H)); }
    for (let j = 0; j <= J; j++) for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2, yy = 0.0006 + (top[k] - 0.0006) * (j / J) ** 1.5, q = rAt(yy) * 0.985; P[i++] = Math.cos(a) * q; P[i++] = yy; P[i++] = Math.sin(a) * q; }
    P[i++] = 0; P[i++] = h; P[i++] = 0; for (let k = 0; k <= K; k++) { const s = (J * (K + 1) + k) * 3; P[i++] = P[s]; P[i++] = P[s + 1]; P[i++] = P[s + 2]; }
    P[i++] = 0; P[i++] = 0.0006; P[i++] = 0; for (let k = 0; k <= K; k++) { P[i++] = P[k * 3]; P[i++] = P[k * 3 + 1]; P[i++] = P[k * 3 + 2]; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  v.mouth = (out = V3()) => ckLab(root, _k3.set(0, H, 0), out); v.surf = () => ckLab(root, _k3.set(0, Math.max(0.001, v.h2), 0), V3()).y;
  Object.defineProperty(v, 's', { get: () => X.S.v[name] });
  if (c.lab) { v.tag = ckWrap(c.lab, c.sub, rAt, c.ly ?? H * 0.4, H, c.lw || clamp(c.r * 1.9, 0.02, 0.06), H * 0.5); root.add(v.tag); }
  if (!c.marks && c.scale !== false && (c.shape === 'beaker' || c.shape === 'erlen' || !c.shape) && c.r >= 0.02) v.scl = ckScale(root, rAt, hOf, v.max, H);
  if (c.marks) for (const [ml, t] of c.marks) { const y = hOf(ml), r = ckMesh(root, new THREE.TorusGeometry(rAt(y) + 0.0006, 0.00035, 6, 40, t ? Math.PI * 2 : 0.7), ckStd(c.markCol || 0xf4f7f8, 0.5), 0, y, 0); r.rotation.x = Math.PI / 2; r.rotation.z = t ? 0 : -Math.PI / 2 - 0.35; r.castShadow = false; if (t && t !== '|') { const l = csLabel(t, null, 0.018, 'rgba(255,255,255,.85)'); l.position.set(rAt(y) * 0.2, y + 0.004, rAt(y) + 0.002); root.add(l); } }
  v.face = k => { const a = ckFace(root.position.x, root.position.z) - 2 * Math.atan2(root.quaternion.y, root.quaternion.w), y = v.fy == null ? a : v.fy + (a - v.fy) * k; if (y === v.fy) return; v.fy = y; if (v.tag) v.tag.rotation.y = y; if (v.scl) v.scl.rotation.y = y + (v.tag ? 1.05 : 0.35); };
  root.position.set(c.x, c.y || 0.0008, c.z); v.face(1);
  if (!c.noBlob && c.fixed && !c.y) blob(c.lv == null ? X.G : X.L[c.lv], c.x, c.z, c.r * 3, c.r * 3, 0.35);
  if (c.fixed) { X.G.add(root); X.parts.push({ look() { root.visible = c.lv == null || c.lv === X.lv(); } }); }
  else {
    const o = v.o = ckTool(X, 'vessel', root, [glass], root.position.clone(), null, { v, lv: c.lv, homes: c.homes, seg: [V3(0, H * 0.15, 0), V3(0, H * 0.9, 0)], anchor: V3(0, H * 0.5, 0), stand: true, sqName: '기울이기', pickMsg: c.pick || `${c.name || c.lab || '그릇'}을(를) 들었어요. 다른 그릇 위에서 기울이면 부어져요`, settle: () => { X.FX.stream(name); if (X.d.place && X.d.place(X, v)) return; if (ckOnBalance(X, o)) return; return false; } });
    o.onSqueeze = on => { if (!on) o.undoOn = false; }; o.canSqueeze = () => !!o.tg;
    o.deskPose = (h, dt) => {
      let tg = null, bd = 9; for (const t of ckTargets(X, v)) { const q = t.mouth(_k2), e = Math.hypot(h.x - q.x, h.z - q.z), lim = Math.max(t.rm, 0.014) + 0.016; if (e < lim && e < bd) { bd = e; tg = t; } }
      if (tg !== o.tg) { o.tg = tg; if (tg) v.side = h.x >= tg.mouth(_k2).x ? 1 : -1; }
      const want = o.squeeze && tg && v.s.ml > 0 && !v.shut; if (want) { if (!(v.flow > 0.45)) v.tl = Math.min(2.2, v.tl + dt * (v.flow > 0.02 ? 0.5 : 2)); } else v.tl = Math.max(0, v.tl - dt * 4);
      if (tg) { const m = tg.mouth(V3()); root.quaternion.setFromAxisAngle(_k1.set(0, 0, 1), v.side * v.tl); root.position.set(m.x + v.side * tg.rm * 0.25, m.y + 0.012, m.z).sub(_k1.set(-v.side * rm, H, 0).applyQuaternion(root.quaternion)); }
      else { root.quaternion.identity(); root.position.set(h.x, 0.03, h.z); }
    };
  }
  X.parts.push({
    lv: c.lv,
    fresh(S, l) { const q = c.init ? typeof c.init === 'function' ? c.init(l) || {} : c.init : {}; S.v[name] = { ml: q.ml || 0, n: { ...(q.n || {}) }, T: q.T ?? 25, g: q.g || 0 }; v.tl = 0; v.fizz = 0; },
    step(dt) {
      const s = v.s; if (!s) return; if (!isShown(root)) { v.flow = 0; return; }
      if (v.o && !v.o.held) v.face(Math.min(1, dt * 6));
      const u = _k1.set(0, 1, 0).applyQuaternion(_kq.copy(root.quaternion).invert()), uy = Math.max(0.12, u.y); let sx = u.x / uy, sz = u.z / uy, dx = 0, dz = 0; const o0 = v.o, h = v.h2 = s.ml > 0.01 ? hOf(s.ml) : 0;
      const sl = Math.hypot(sx, sz), col = X.d.color ? X.d.color(X, name, s) : null, C = col || [0.85, 0.94, 1, 0.28]; v.col = C;
      /* the surface lags behind when the vessel is moved, and settles */
      if (o0) { const p = _k2.setFromMatrixPosition(root.matrixWorld), d = Math.min(dt, 0.05) || 0.016; if (ckHeld(o0) || v.wv > 0.0004) { const L0 = v.wl || (v.wl = { p: p.clone(), v: V3(), a: V3(), s: V3(), u: V3() }); if (!ckHeld(o0) && !v.wh) L0.p.copy(p); v.wh = ckHeld(o0); const jump = L0.p.distanceTo(p) > 0.25; _k3.copy(p).sub(L0.p).divideScalar(d); if (jump) _k3.set(0, 0, 0); L0.a.copy(_k3).sub(L0.v).divideScalar(d).clampLength(0, 6); L0.v.lerp(_k3, 0.5); L0.p.copy(p); const w = 22 * Math.sqrt(0.03 / Math.max(0.008, rm)); for (const e of ['x', 'z']) { L0.u[e] += (-w * w * (L0.s[e] - L0.a[e] / 9.8 * 0.55) - 5.5 * L0.u[e]) * d; L0.s[e] = clamp(L0.s[e] + L0.u[e] * d, -0.42, 0.42); } v.wv = Math.abs(L0.s.x) + Math.abs(L0.s.z) + (Math.abs(L0.u.x) + Math.abs(L0.u.z)) * 0.04; if (!(v.wv < 9)) { L0.s.set(0, 0, 0); L0.u.set(0, 0, 0); v.wv = 0; } _k3.set(L0.s.x, 0, L0.s.z).applyQuaternion(_kq); const lim = h ? Math.min(1, Math.max(0.0005, Math.min(H - h, h) * 0.8) / (rm * 0.45)) : 0; dx = _k3.x * lim; dz = _k3.z * lim; } }
      if (Math.abs(h - (v.sh || 0)) > 1e-5 || Math.abs(sx + dx - v.sx) + Math.abs(sz + dz - v.sz) > 0.004) { v.sh = h; v.sx = sx + dx; v.sz = sz + dz; if (h) shape(h, sx + dx, sz + dz); }
      liq.visible = h > 0.0003; { /* a new colour spreads through in a moment instead of switching */ const e = v.eS === X.S && v.eC && dt > 0 ? 1 - Math.exp(-dt * (c.mixV || 5)) : 1, E = v.eC || (v.eC = [0, 0, 0, 0]); v.eS = X.S; for (let i = 0; i < 4; i++) E[i] += ((C[i] ?? 0.3) - E[i]) * e; mat.color.setRGB(E[0], E[1], E[2]); const pale = E[3] < 0.42 ? Math.min(1, 0.5 + 1.2 * (Math.max(E[0], E[1], E[2]) - Math.min(E[0], E[1], E[2]))) : 1; mat.opacity = E[3] * pale; }
      v.flow = 0; const o = v.o; if (v.shut) return; if (!o || !ckHeld(o) || !h || sl < 0.1) { if (v.strOn) { v.strOn = false; X.FX.stream(name); } return; }
      const ex = u.y < 0.12 ? 1 : h + rm * sl - H; if (ex <= 0.0002) { if (v.strOn) { v.strOn = false; X.FX.stream(name); } return; }
      v.flow = clamp(ex / 0.012, 0.03, 1); const lip = ckLab(root, _k2.set(-u.x, 0, -u.z).normalize().multiplyScalar(rm).setY(H), V3());
      let dv = Math.min(s.ml, v.flow ** 1.4 * (c.rate || Math.max(6, full * 0.45)) * dt); const t = ckUnder(X, lip, v); if (c.keepIn && ckNowGap(X, 'kp' + name, 5000)) log(`${c.name || c.lab || '용액'}이(가) 쏟아지고 있어요. ${c.keepIn}. 되돌리기로 돌아갈 수 있어요`, true); if (X.d.onTake && s.ml > 0) X.d.onTake(X, name, dv / s.ml);
      if (!t) { if (ckNowGap(X, 'spill', 2500)) X.warn('그릇 밖으로 흐르고 있어요. 입구 바로 위에서 기울여요'); X.FX.stream(name, lip, 0.002, 0.0016, C); v.strOn = true; ckTake(s, dv); return; }
      if (t.recv) { X.once(o, `${c.name || c.lab || '용액'} 붓기`); t.recv(ckTake(s, dv), v); X.FX.stream(name, lip, t.surf(), 0.0012 + 0.0016 * v.flow, C); v.strOn = true; return; }
      if (t.s.ml + dv > t.max) { X.warn('그릇이 가득 찼어요. 더 부으면 넘쳐요'); dv = 0; X.FX.stream(name); return; }
      X.once(o, `${c.name || c.lab || '용액'} 붓기`); ckGive(t.s, ckTake(s, dv)); if (X.d.onMix) X.d.onMix(X, t.name, name, dv);
      X.FX.stream(name, lip, t.surf(), 0.0012 + 0.0016 * v.flow, C); v.strOn = true; if (ckNowGap(X, 'gl', 160)) tone(420 + Math.random() * 260, 300, 0.12, 0.02);
    }
  });
  X.vs[name] = v; return v;
}
const _ckGap = {}; function ckNowGap(X, k, ms) { const n = performance.now(); if (n - (_ckGap[k] || -1e9) < ms) return false; _ckGap[k] = n; return true; }
function ckTake(s, dv) { const f = s.ml > 0 ? Math.min(1, dv / s.ml) : 0, q = { ml: s.ml * f, n: {}, T: s.T }; for (const k in s.n) { q.n[k] = s.n[k] * f; s.n[k] -= q.n[k]; } s.ml -= q.ml; if (s.ml < 0.02) { s.ml = 0; for (const k in s.n) s.n[k] = 0; } return q; }
function ckGive(s, q) { const t = s.ml + q.ml; if (t > 0) s.T = (s.T * s.ml + q.T * q.ml) / t; s.ml = t; for (const k in q.n) s.n[k] = (s.n[k] || 0) + q.n[k]; }
function ckTargets(X, self) { const a = []; for (const k in X.vs) { const v = X.vs[k]; if (v !== self && !v.c.noPour && isShown(v.root) && !(v.o && v.o.held && ckTiltUp(v.root) < 0.6)) a.push(v); } for (const t of X.targets) if (t !== self && t.on()) a.push(t); return a; }
/* the open mouth straight under a point */
function ckUnder(X, p, self, pad = 0.004) { let b = null, by = -9; for (const t of ckTargets(X, self)) { const m = t.mouth(_k1); if (Math.hypot(p.x - m.x, p.z - m.z) < t.rm + pad && m.y < p.y + 0.004 && m.y > by) { by = m.y; b = t; } } return b; }
/* inside a vessel (for probes and tips): below the rim, within the wall */
function ckInside(X, p, self) { for (const k in X.vs) { const v = X.vs[k]; if (v === self || !isShown(v.root)) continue; const l = _k3.copy(p).applyMatrix4(labRoot.matrixWorld); v.root.worldToLocal(l); if (l.y > -0.002 && l.y < v.H && Math.hypot(l.x, l.z) < v.rAt(l.y) + 0.002) return v; } return null; }

/* ---- reagent bottle with a dropper ---- c: x, z, lab, sub, n (mmol per mL), T, col, drop (mL), cap (mL), glass, danger, lv, fast */
const ckSat = c => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
function ckBottleMesh(G, c) {
  const g = new THREE.Group(); g.position.set(c.x, 0, c.z); G.add(g); const s = c.s || 1;
  const gl = ckMesh(g, new THREE.LatheGeometry(bottleProfile(s), 48), !c.glass ? M.glassLo : new THREE.MeshPhysicalMaterial({ color: c.glass || 0xbfd8dc, roughness: 0.08, transparent: true, opacity: c.glass ? 0.72 : 0.32, clearcoat: 1, depthWrite: !!c.glass })); gl.castShadow = true;
  if (!c.glass || c.col) { const k = c.col || [0.8, 0.9, 0.96], l = ckMesh(g, ckCyl(0.0186 * s, 0.0186 * s, 0.05 * s, 36), ckLiq(k.slice(0, 3), c.col && ckSat(c.col) > 0.25 ? Math.max(0.45, c.col[3] || 0.35) : 0.16), 0, 0.027 * s, 0); l.renderOrder = 1; }
  g.add(ckWrap(c.lab, c.sub, () => 0.02 * s, 0.033 * s, 0.062 * s, c.lw || 0.05, 0.034 * s)); g.children[g.children.length - 1].rotation.y = ckFace(c.x, c.z); blob(g, 0, 0, 0.06 * s, 0.06 * s, 0.4); return g;
}
function ckDropper(X, name, c) {
  const P = c.lv == null ? X.G : X.L[c.lv], bottle = ckBottleMesh(P, c), root = new THREE.Group(), cap = c.cap || 2, drop = c.drop || 0.05;
  const bulb = ckMesh(root, new THREE.LatheGeometry(new THREE.SplineCurve([[0.0052, -0.001], [0.0056, 0.003], [0.0074, 0.009], [0.0084, 0.02], [0.0077, 0.03], [0.0046, 0.0362], [0, 0.0376]].map(p => new THREE.Vector2(...p))).getPoints(28).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), 36), ckStd(c.bulb || 0x3f6f8c, 0.5));
  const pip = ckMesh(root, new THREE.LatheGeometry([[0.0046, 0], [0.0046, -0.062], [0.003, -0.072], [0.0013, -0.082], [0.0008, -0.0825]].map(p => new THREE.Vector2(...p)), 22), M.pipette);
  const lm = ckLiq((c.col || [0.88, 0.95, 1]).slice(0, 3), c.col && ckSat(c.col) > 0.25 ? Math.max(0.5, c.col[3] || 0.4) : 0.26), liq = ckMesh(root, ckCyl(0.004, 0.0036, 1, 14), lm); liq.renderOrder = 1;
  const home = V3(c.x, 0.0905, c.z), D = { name, c, root, squish: 0, t: 0, lv: c.lv, bottle };
  const o = D.o = ckTool(X, 'cdrop', root, [bulb, pip], home, null, { D, lv: c.lv, tip: V3(0, -0.0825, 0), seg: [V3(0, -0.07, 0), V3(0, 0.034, 0)], anchor: V3(0, 0.015, 0), lie: true, sqName: '짜기', pickMsg: `${c.lab} 스포이트를 들었어요. 그릇 위에서 짜면 방울이 떨어져요`, settle: () => { const p = root.position; if (Math.hypot(p.x - c.x, p.z - c.z) < 0.045) { o.free = false; animTo(o, home.clone(), new THREE.Quaternion(), 0.3); return; } return false; } });
  Object.defineProperty(D, 's', { get: () => X.S.dr[name] });
  /* squeezed under the surface of a vessel and let go: the bulb draws liquid up (longer squeeze, more of it). s.mix = what was drawn, null = the bottle's own reagent */
  const under = () => { const t = tipLab(o), v = ckInside(X, t); return v && v.s.ml > 0.05 && t.y < v.surf() + 0.0004 ? v : null; };
  o.onSqueeze = on => {
    const s = D.s; if (on) { D.dipV = under(); } else if (D.dipV && under() === D.dipV && !D.dipV.shut) {
      const v = D.dipV, dv = Math.min(v.s.ml, cap * clamp((D.hold || 0) / 0.35, 0.15, 1) - s.ml); if (dv > 0.01) {
        recordUndo('스포이트로 빨아들이기'); const f = dv / v.s.ml, m = s.mix || { ml: s.ml, T: c.T ?? 25, n: Object.fromEntries(Object.entries(c.n || {}).map(([k, q]) => [k, q * s.ml])) }; if (X.d.onTake) X.d.onTake(X, v.name, f); s.c = (v.col || [0.85, 0.94, 1]).slice(0, 3).map(q => +q.toFixed(3)); ckGive(m, ckTake(v.s, dv)); m.ml = s.ml + dv; s.ml = m.ml; s.mix = m; s.from = v.name; tick(0.7); log(`${v.c.name || v.c.lab || '그릇'}에서 ${dv.toFixed(1)} mL를 빨아들였어요. 다른 그릇이나 폐액통에 옮겨요`, true); } }
    D.t = on ? 0.2 : 0; D.hold = 0; if (!on) { o.undoOn = false; D.dipV = null; }
  };
  o.canSqueeze = () => !!o.tg; const q0 = new THREE.Quaternion();
  o.deskPose = h => {
    let y = 0.07, tg = null; if (Math.hypot(h.x - c.x, h.z - c.z) < 0.018) y = 0.012; else { let bd = 9; for (const t of ckTargets(X)) { const m = t.mouth(_k2), e = Math.hypot(h.x - m.x, h.z - m.z); if (e < Math.max(t.rm, 0.009) + 0.004 && e < bd) { bd = e; tg = t; y = m.y + 0.01; } } }
    /* mouse: an empty dropper goes down into the liquid, ready to draw */
    if (tg && tg.root && D.s.ml < 0.02 && tg.s.ml > 0.05 && (!o.squeeze || D.dipV)) y = Math.max(ckLab(tg.root, _k3.set(0, 0.002, 0), V3()).y, tg.surf() - 0.008);
    o.tg = tg; root.quaternion.copy(q0); root.position.set(h.x, y + 0.0825, h.z); if (tg && tg.rm < 0.02) { const m = tg.mouth(_k2); root.position.x = m.x; root.position.z = m.z; }
  };
  X.parts.push({
    lv: c.lv, fresh(S) { S.dr[name] = { ml: cap }; },
    step(dt) {
      const s = D.s; if (!s) return; D.squish += ((o.squeeze ? 1 : 0) - D.squish) * Math.min(1, dt * 14); bulb.scale.set(1 + 0.12 * D.squish, 1 - 0.18 * D.squish, 1 + 0.12 * D.squish);
      const f = clamp(s.ml / cap, 0, 1); liq.visible = f > 0.01; liq.scale.y = Math.max(1e-3, 0.058 * f); liq.position.y = -0.073 + 0.029 * f;
      const t = tipLab(o); if (Math.hypot(t.x - c.x, t.z - c.z) < 0.016 && t.y < 0.075) { if (s.ml < cap || s.mix) { s.mix = null; if (ckHeld(o) && s.ml < cap * 0.98) { tick(0.7); log(`${c.lab} 스포이트를 다시 채웠어요`); } s.ml = cap; } return; }
      if (s.mix) lm.color.setRGB(...s.c); else lm.color.setRGB(...(c.col || [0.88, 0.95, 1]).slice(0, 3)); if (!ckHeld(o) || !o.squeeze) return; if (D.dipV && s.ml < 0.02) { D.hold += dt; return; } D.t += dt; D.hold += dt; const fast = c.fast && D.hold > 0.7, per = fast ? 0.05 : 0.17, amt = drop * (D.hold > 2 ? 2 : 1);
      while (D.t >= per) {
        D.t -= per; if (s.ml < 1e-6) { if (ckNowGap(X, 'emp', 2500)) log('스포이트가 비었어요. 병에 담그면 다시 채워져요', true); D.t = 0; break; }
        const T = ckUnder(X, t); const dv = Math.min(s.ml, amt), mx = s.mix, C = mx ? s.c : c.col || [0.85, 0.94, 1], T0 = T; if (T && !T.recv && T.s.ml + dv > T.max) { X.warn('그릇이 가득 찼어요'); D.t = 0; break; }
        if (T) X.once(o, `${c.lab} 떨어뜨리기`); const qm = mx ? ckTake(mx, dv) : null, fr = mx ? s.from : name; s.ml -= dv; if (s.ml < (mx ? 0.02 : 1e-6)) { s.ml = 0; s.mix = null; } const S = X.S;
        X.FX.drop(t, T ? T.surf() : 0.002, C, 0.0011 + 0.0016 * Math.cbrt(dv / 0.05) * 0.7, () => { if (X.S !== S) return; plink(0.9 + Math.random() * 0.2); if (!T0) { X.warn('그릇 밖에 떨어졌어요'); return; } const q = qm || { ml: dv, n: {}, T: c.T ?? 25 }; if (!qm) for (const k in c.n || {}) q.n[k] = c.n[k] * dv; if (T0.recv) T0.recv(q, D); else { ckGive(T0.s, q); if (X.d.onMix && T0.name !== fr) X.d.onMix(X, T0.name, fr, dv); } });
      }
    }
  }); X.dr[name] = D; return D;
}
/* ---- powder: jars, spoon, weighing paper ----
   Powder is real stuff here: every jar, spoon, paper and pile holds grams, and grams only move from one to another.
   · A spoon takes as much as it is pushed into the powder: a light touch brings a little, a deep and quick dig brings a heap.
   · A tilted spoon or paper keeps only what can lie on it at that slope. The rest slides off, and it stops when the hand turns back.
   · Tapping (squeeze) shakes off a few grains. Powder that misses lands on the bench and stays there.
   bulk density, g/cm3 (how loosely the grains lie) */
const CK_RHO = { NaCl: 1.2, C12H22O11: 0.9, C6H12O6: 0.75, CaCO3: 0.9, CuSO4: 1.2, I2: 2.2, KI: 1.6, NaOH: 1.2, SA: 0.7, HM: 0.65 }, ckRho = k => CK_RHO[k] || 1, CK_SLOPE = 0.68;
const ckHeapR = (g, k) => Math.cbrt(3 * g / ckRho(k) / (Math.PI * CK_SLOPE)) / 100; // radius (m) of a free heap
const ckTiltUp = root => _k1.set(0, 1, 0).applyQuaternion(root.quaternion).y;
/* the way a tilted thing leans, level with the bench (lab) */
const ckLean = (root, out) => { out.set(0, 1, 0).applyQuaternion(root.quaternion); out.y = 0; const l = out.length(); return l > 1e-4 ? out.divideScalar(l) : out.set(0, 0, -1); };
function ckPile(X, p, y, k, g) { // powder that missed: it stays where it fell
  const L = X.S.sp || (X.S.sp = []); let q = L.find(e => e.k === k && Math.hypot(e.x - p.x, e.z - p.z) < 0.03); if (!q) { if (L.length >= 12) q = L[L.length - 1]; else L.push(q = { x: p.x, z: p.z, y, k, g: 0 }); } q.g += g;
}
/* grains on their way from a to a target (or to the bench); the sound of falling grains */
function ckGrains(X, Q, p, y, k, dt, w = 0.006) { Q.gr = (Q.gr || 0) + dt; if (Q.gr < 0.022) return; Q.gr = 0; _kc.set(ckPowCol(X, k)); const C = [_kc.r, _kc.g, _kc.b]; for (let i = 0; i < 2; i++) X.FX.drop(_k1.set(p.x + (Math.random() - 0.5) * w, p.y, p.z + (Math.random() - 0.5) * w), y, C, 0.0007 + 0.0005 * Math.random()); if (ckNowGap(X, 'grs', 110)) tone(2200 + Math.random() * 700, 1500, 0.03, 0.012, 'triangle'); }
/* move dg of k from a holder to whatever is under p. false = it cannot go there */
function ckPowGive(X, Q, p, k, dg, dt) {
  let T = null, by = -9; for (const q of ckPowTargets(X, Q)) { const m = q.mouth(_k2); const lo = q.g || q.root; if (Math.hypot(p.x - m.x, p.z - m.z) < q.rm + 0.004 && (m.y < p.y + 0.014 || (lo && lo.position && p.y > lo.position.y - 0.004)) && m.y > by) { T = q; by = m.y; } }
  if (T && (T.isPaper || T.isJar) && T.s.g > 0.004 && T.s.k !== k) { X.warn(T.isJar ? '시약병에 다른 시약을 넣으면 못 쓰게 돼요' : '시약포지에 다른 시약이 있어요. 새 시약포지를 써요'); return false; }
  if (T && T.isJar && T.s.g + dg > T.full) { X.warn('시약병이 가득 찼어요'); return false; }
  if (T && T.isPaper && T.s.g + dg > T.fullOf(k)) { if (ckNowGap(X, 'pfull', 3000)) log('시약포지에 더 쌓을 수 없어 옆으로 흘러내려요', true); _k3.copy(p); _k3.x += T.half * (p.x < T.mouth(_k2).x ? -1.1 : 1.1); ckPile(X, _k3, 0.0005, k, dg); ckGrains(X, Q, p, Math.min(by, p.y), k, dt); return true; }
  if (!T) { let y = 0.0005; for (const B of Object.values(X.bal || {})) if ((B.lv == null || B.lv === X.lv()) && Math.abs(p.x - B.at.x) < B.hw && Math.abs(p.z - B.at.z) < B.hd) y = B.top; if (ckNowGap(X, 'psp', 4000)) log(y > 0.01 ? '가루가 저울 접시에 떨어졌어요. 숟가락을 대면 쓸어 담을 수 있어요' : '가루를 실험대에 흘렸어요. 숟가락을 대면 쓸어 담을 수 있어요', true); ckPile(X, p, y, k, dg); ckGrains(X, Q, p, y, k, dt); return true; }
  if (T.isPaper || T.isJar) { T.s.k = k; T.s.g += dg; } else if (T.recvPow) T.recvPow(k, dg, Q); else { T.s.n[k] = (T.s.n[k] || 0) + dg / (CK_M[k] || 100) * 1000; if (X.d.onPowder) X.d.onPowder(X, T.name, k, dg); }
  ckGrains(X, Q, p, T.surf(), k, dt, Math.min(0.006, T.rm)); return true;
}
/* c: x, z, k (substance), col, lab, sub, lv, r, h, g (grams inside). The jar can be picked up, moved and poured */
function ckJar(X, name, c) {
  const r = c.r || 0.025, h = c.h || 0.036, rho = ckRho(c.k), A = Math.PI * (r * 100) ** 2, root = new THREE.Group(), full = rho * A * h * 100 * 0.86, g0 = c.g || rho * A * h * 100 * 0.62;
  const gl = ckMesh(root, new THREE.LatheGeometry([[0, 0], [r - 0.002, 0], [r, 0.002], [r, h], [r + 0.0012, h + 0.001]].map(p => new THREE.Vector2(...p)), 40), M.glassLo); glassObjects.push(gl);
  const sg = ckCyl(r - 0.0014, r - 0.0014, 1, 36, true), pw = ckMesh(root, sg, ckPow(c.col, 5, 1)), tg = ckHeapGeo(0, 7 + name.length), top = ckMesh(root, tg, ckPow(c.col, 2, 2)), S0 = sg.attributes.position.array.slice(), T0 = tg.attributes.position.array.slice(); pw.material.side = THREE.DoubleSide; top.receiveShadow = true; pw.userData.noRest = top.userData.noRest = true;
  const tag = ckWrap(c.lab, c.sub, () => r, h * 0.45, h, c.lw || 0.052, h * 0.72); root.add(tag); const J = { name, c, r, h, g: root, lv: c.lv, isJar: true, rm: r, full, X }; Object.defineProperty(J, 's', { get: () => X.S.jr[name] });
  J.lvl = () => 0.001 + (J.s ? J.s.g : g0) / rho / A / 100; Object.defineProperty(J, 'at', { get: () => ckLab(root, V3(0, h * 0.7, 0)) });
  const home = V3(c.x, 0.0006, c.z), o = J.o = ckTool(X, 'cjar', root, [gl, pw], home, null, { J, lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, h * 0.15, 0), V3(0, h * 0.9, 0)], anchor: V3(0, h * 0.5, 0), stand: true, sqName: '기울이기', noMid: true, mass: () => (c.tare || 45) + J.s.g, pickMsg: `${c.lab} 병을 들었어요. 옮기거나, 시약포지 위에서 기울여 부을 수 있어요`, settle: () => { if (ckOnBalance(X, o)) return; return false; } });
  J.on = () => isShown(root); J.mouth = (out = V3()) => ckLab(root, _k3.set(0, h, 0), out); J.surf = () => ckLab(root, _k3.set(0, J.lvl(), 0), V3()).y; o.canSqueeze = () => !!o.tg && J.s.g > 0; o.onSqueeze = on => { if (!on) o.undoOn = false; };
  o.deskPose = (q, dt) => {
    let tg = null, bd = 9; for (const t of ckPowTargets(X, J)) { const m = t.mouth(_k2), e = Math.hypot(q.x - m.x, q.z - m.z); if (e < Math.max(t.rm, 0.014) + 0.014 && e < bd) { bd = e; tg = t; } } if (tg !== o.tg) { o.tg = tg; if (tg) J.side = q.x >= tg.mouth(_k2).x ? 1 : -1; }
    J.tl = o.squeeze && tg ? Math.min(2.3, (J.tl || 0) + dt * (J.flow > 0 ? 0.22 : 1.6)) : Math.max(0, (J.tl || 0) - dt * 4);
    if (tg) { const m = tg.mouth(V3()), s = J.side || 1, y = Math.max(m.y, tg.surf()) + 0.014; root.quaternion.setFromAxisAngle(_k1.set(0, 0, 1), s * J.tl); root.position.set(m.x + s * Math.min(tg.rm * 0.2, 0.008), y, m.z).sub(_k1.set(-s * r, h, 0).applyQuaternion(root.quaternion)); } else { root.quaternion.identity(); root.position.set(q.x, 0.03, q.z); }
  };
  let sh = '';
  X.parts.push({ lv: c.lv, fresh(S) { (S.jr || (S.jr = {}))[name] = { k: c.k, g: g0 }; J.tl = 0; J.flow = 0; }, look() { sh = ''; tag.rotation.y = ckFace(root.position.x, root.position.z); }, step(dt) {
    const s = J.s; if (!s) return; const lv = J.lvl(), up = clamp(ckTiltUp(root), -1, 1), th = Math.acos(up), hd = ckHeld(o); if (!hd) { const a = ckFace(root.position.x, root.position.z) - 2 * Math.atan2(root.quaternion.y, root.quaternion.w); tag.rotation.y += (a - tag.rotation.y) * Math.min(1, dt * 6); }
    /* the powder lies still up to about 33 degrees, then its face slides towards the lip */
    const lean = Math.min(th, 1.45) - 0.58, k = lean > 0 ? Math.min(Math.tan(lean), (h - 0.0012 - lv) / r + 0.9, Math.max(0.05, lv / r * 1.6)) : 0; _k2.set(0, 1, 0).applyQuaternion(_kq.copy(root.quaternion).invert()); const l = Math.hypot(_k2.x, _k2.z) || 1, dx = J.dx = -_k2.x / l * k, dz = J.dz = -_k2.z / l * k, key = `${lv.toFixed(4)}|${dx.toFixed(2)}|${dz.toFixed(2)}`;
    if (key !== sh) { sh = key; const a = sg.attributes.position, b = tg.attributes.position, R1 = r - 0.0014; for (let i = 0; i < a.count; i++) { const x = S0[i * 3], z = S0[i * 3 + 2]; a.setY(i, S0[i * 3 + 1] < 0 ? 0.001 : clamp(lv + dx * x + dz * z, 0.0011, h - 0.0004)); } for (let i = 0; i < b.count; i++) { const x = T0[i * 3] * R1, z = T0[i * 3 + 2] * R1; b.setXYZ(i, x, clamp(lv + dx * x + dz * z, 0.0011, h - 0.0004) + T0[i * 3 + 1] * 0.005 * Math.min(1, lv / 0.008), z); } a.needsUpdate = b.needsUpdate = true; sg.computeVertexNormals(); tg.computeVertexNormals(); pw.visible = top.visible = s.g > 0.01; }
    J.flow = 0; if (!hd) return; const th0 = Math.atan((h - lv) / r) * 0.92 + 0.5; if (th < th0 || s.g <= 0) return;
    J.flow = clamp((th - th0) / 0.55, 0.02, 1); const p = ckLab(root, V3(-_k2.x / l, 0, -_k2.z / l).multiplyScalar(r).setY(h));
    const dg = Math.min(s.g, (0.5 + 28 * J.flow ** 1.5) * rho * dt); X.once(o, `${c.lab} 붓기`); if (ckPowGive(X, J, p, c.k, dg, dt)) { s.g -= dg; if (s.g < 0.01) s.g = 0; }
  } }); (X.jars || (X.jars = {}))[name] = J; return J;
}
/* holder of a powder. c: form 'spoon' | 'paper', cap (g, a heaped spoon) or v (cm3), size (m, paper), x, z, lab */
function ckHolder(X, name, c) {
  const root = new THREE.Group(), pap = c.form === 'paper', half = (c.size || 0.075) / 2, ms = []; let q0, tip, seg, carry;
  /* the spoon is as big as its load: a heaped spoon of 1.9 cm3 has scale 1 */
  const jk = Object.values(X.jars || {}).find(j => j.lv == null || c.lv == null || j.lv === c.lv), vol = c.v || (c.cap || 4) / ckRho(jk && jk.c.k), sc = clamp(Math.cbrt(vol / 1.9), 0.62, 1.55), ba = 0.0081 * sc, bb = 0.0128 * sc, bd0 = 0.00475 * sc, bz = -0.0225 - 0.0075 * sc, Vb = 2.0944 * ba * bb * bd0 * 1e6, capOf = k => vol * ckRho(k);
  if (pap) { const q = c.size ? 1.6 : 3.2, sh = new THREE.PlaneGeometry(half * 2, half * 2, 10, 10); sh.rotateX(-Math.PI / 2); const p = sh.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.0012 + q * (x * x) + q * 0.4 * z * z); } sh.computeVertexNormals(); ms.push(ckMesh(root, sh, ckStd(0xcfdcea, 0.9, { side: THREE.DoubleSide }))); tip = V3(0, 0.004, -half); seg = [V3(-half * 0.8, 0.004, half * 0.5), V3(half * 0.8, 0.004, half * 0.5)]; q0 = ckQ(); carry = ckQ(); }
  else { ms.push(ckMesh(root, ckBox(0.0055 * Math.sqrt(sc), 0.0016, 0.105), M.steel, 0, 0, 0.03)); const b = ckMesh(root, new THREE.SphereGeometry(0.0095 * sc, 26, 12, 0, 7, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }), 0, 0.0008, bz); b.scale.set(0.85, 0.5, 1.35); ms.push(b); tip = V3(0, 0, bz); seg = [V3(0, 0, bz), V3(0, 0, 0.08)]; q0 = ckQ(0, c.yaw || 0, 0); carry = ckQ(0.12, 0, 0); }
  const heapM = ckPow(0xffffff, 2, 2), heap = ckMesh(root, ckHeapGeo(1, 9), heapM, 0, pap ? 0.0014 : -0.0006, pap ? 0 : bz); heap.visible = false; heap.userData.noRest = true;
  const Q = { name, c, root, heap, lv: c.lv, pour: 0, X, half, cap: vol }; Object.defineProperty(Q, 's', { get: () => X.S.hd[name] });
  const base = pap ? 0.001 + (c.up || 0) : 0.0002 + bd0;
  const o = Q.o = ckTool(X, pap ? 'cpaper' : 'cspoon', root, ms, V3(c.x, base, c.z), q0, { Q, lv: c.lv, homes: c.homes, tip, seg, anchor: pap ? V3(0, 0.004, 0.02) : V3(0, 0, 0.045), noMid: true, sqName: pap ? '기울이기' : '기울이기(짧게 누르면 톡톡 털기)', carryQ: carry, pickMsg: pap ? '시약포지를 들었어요. 그릇 위에서 기울이면 가루가 들어가요' : '약숟가락을 들었어요. 깊이 넣을수록 많이 떠져요. 손을 많이 기울이면 떨어지고, 다른 손 검지로 자루를 톡 치면 조금씩 떨어져요', settle: () => { if (pap && ckOnBalance(X, o)) return; if (!pap && Q.s.g > 0 && Math.hypot(root.position.x - c.x, root.position.z - c.z) < 0.06) { Q.s.g = 0; log('숟가락을 제자리에 두고 남은 시약을 닦았어요'); } return false; } });
  o.onSqueeze = on => { Q.sqT = 0; Q.tapT = 0; if (on) Q.tap = 1; else o.undoOn = false; }; o.canSqueeze = () => !!o.tg && Q.s.g > 0;
  /* mouse: an empty spoon goes down into the powder and digs deeper while it stays there; a loaded one waits above what it is held over */
  o.deskPose = (h, dt) => {
    let y = 0.045, tg = null, bd = 9; const s = Q.s; for (const t of ckPowTargets(X, Q)) { const m = t.mouth(_k2), e = Math.hypot(h.x - m.x, h.z - m.z); if (e < Math.max(t.rm, 0.012) + 0.006 && e < bd) { bd = e; tg = t; y = Math.max(m.y, t.surf()) + 0.02; } }
    let src = null; if (!pap) for (const t of ckPowSrc(X, Q)) { const m = t.mid(_k2), e = Math.hypot(h.x - m.x, h.z - m.z); if (e < t.rm && t.s.g > 0.004 && (!src || t.isJar)) src = t; }
    if (src !== Q.dsrc) { Q.dsrc = src; Q.dip = !!src && s.g < 0.004; Q.dig = 0; }
    if (Q.dip) { Q.dig = Math.min(1, Q.dig + dt * (o.squeeze ? 2.5 : 0.8)); const m = src.mid(_k2); _k1.set(h.x, 0, h.z); if (src.isJar) { const d = Math.hypot(h.x - m.x, h.z - m.z), lim = Math.max(0, src.rm - ba - 0.003); if (d > lim) { _k1.x = m.x + (h.x - m.x) * lim / d; _k1.z = m.z + (h.z - m.z) * lim / d; } } root.quaternion.copy(carry); _k1.y = Math.max(src.floor() + bd0 + 0.0005, src.at2(_k1.x, _k1.z) + bd0 - Q.dig * bd0 * 2.6); o.tg = null; Q.tl = 0; root.position.copy(_k1).sub(_k2.copy(tip).applyQuaternion(root.quaternion)); return; }
    o.tg = tg; const go = o.squeeze && tg; Q.sqT = go ? (Q.sqT || 0) + dt : 0; Q.tl = go ? (Q.sqT > 0.3 ? Math.min(1.35, (Q.tl || 0) + dt * (Q.pour > 0 ? 0.1 + 0.3 * Math.min(1, Q.sqT - 0.3) : 1.2)) : Q.tl || 0) : Math.max(0, (Q.tl || 0) - dt * 5); root.quaternion.copy(carry).premultiply(_kq.setFromAxisAngle(_k1.set(1, 0, 0), -Q.tl));
    _k1.copy(h).setY(y); if (tg) { const m = tg.mouth(_k2); _k1.x = m.x; _k1.z = m.z + 0.002; } else if (pap) { root.position.copy(_k1); return; } root.position.copy(_k1).sub(_k2.copy(tip).applyQuaternion(root.quaternion));
  };
  if (pap) { Q.on = () => isShown(root) && !o.desk; Q.rm = half * 0.9; Q.mouth = (out = V3()) => ckLab(root, _k3.set(0, 0.006, 0), out); Q.fullOf = k => ckRho(k) * Math.PI * CK_SLOPE / 3 * (half * 94) ** 3; Q.surf = () => ckLab(root, _k3.set(0, 0.0014 + (Q.s.g > 0 ? CK_SLOPE * ckHeapR(Q.s.g, Q.s.k) : 0), 0), V3()).y; Q.isPaper = true;
    Q.mid = Q.mouth; Q.floor = () => ckLab(root, _k3.set(0, 0.0012, 0), V3()).y; Q.at2 = (x, z) => { const f = Q.floor(), m = Q.mouth(_k3), R = ckHeapR(Q.s.g, Q.s.k); return f + Math.max(0, CK_SLOPE * (R - Math.hypot(x - m.x, z - m.z))); }; }
  X.parts.push({
    lv: c.lv, fresh(S) { S.hd[name] = { k: null, g: 0 }; Q.tl = 0; Q.pour = 0; Q.src = null; Q.vp = null; },
    step(dt) {
      const s = Q.s; if (!s) return; heap.visible = s.g > 0.004;
      if (heap.visible) { heapM.color.set(ckPowCol(X, s.k)); if (pap) { const R = ckHeapR(s.g, s.k); heap.scale.set(R, R * CK_SLOPE, R); } else { const V = s.g / ckRho(s.k), f = Math.min(1, Math.cbrt(V / Vb)), a = ba * f * 0.97, b = bb * f * 0.97; heap.scale.set(a, Math.max(0.0005, 0.0012 * sc * f + Math.max(0, V - Vb) * 1e-6 / (Math.PI * a * b / 3)), b); heap.position.y = 0.0006 - bd0 * (1 - f) * 0.9; } }
      Q.pour = 0; if (!ckHeld(o)) { Q.src = null; Q.vp = null; Q.lvK = 0; return; } const hand = !pap && !o.desk;
      if (hand) { Q.lvK = clamp((Q.lvK || 0) + (s.g > 0.004 && !Q.src ? dt * 5 : s.g > 0.004 ? 0 : -dt * 5), 0, 1); ckLevel(o, Q.lvK); for (const st of inputs) { if (!st.isHand || st === o.held || st.holding) continue; const i = jw(st, 'index-finger-tip', _k1); if (!i) continue; const d = distToSeg(i, o); if (d > 0.026) st.tapOk = o; else if (d < 0.013 && st.tapOk === o) { st.tapOk = null; Q.tap = 1; tick(1.6); } } }
      const t = tipLab(o);
      if (!pap) { // digging
        let src = null, dp = 0; for (const q of ckPowSrc(X, Q)) { const m = q.mid(_k2, t); if (q.s.g <= 0.004 || Math.hypot(t.x - m.x, t.z - m.z) > q.rm || t.y > m.y + 0.06 || (q.isJar && t.y < q.floor() - 0.03)) continue; const d = q.at2(t.x, t.z) - (Math.max(t.y, q.floor() + bd0) - bd0); if (d > 0.0004 && d > dp) { src = q; dp = d; } }
        if (hand) { const f = ckFloorAt(X, t.x, t.z, t.y, src && !src.isPile ? src : null) + bd0; if (t.y < f) { root.position.y += f - t.y; t.y = f; } }
        const mv = Q.vp ? Math.hypot(t.x - Q.vp.x, t.z - Q.vp.z) : 0; if (Q.vp && dt > 0) { const v = Math.min(1.5, Q.vp.distanceTo(t) / dt); Q.v = (Q.v || 0) + (v - (Q.v || 0)) * Math.min(1, dt * 14); } (Q.vp || (Q.vp = V3())).copy(t);
        const up = ckTiltUp(root); if (src && s.g > 0.004 && up < 0.62) src = src.isJar && dp > bd0 * 0.5 ? src : null; // turned over: it gives, it does not take
        if (src !== Q.src) { if (Q.src && !src && s.g > Q.g0 + 0.01) { const f = s.g / capOf(s.k); tick(0.8); log(`${j2n(X, s.k)}을(를) ${f > 0.75 ? '듬뿍' : f > 0.35 ? '반쯤' : f > 0.1 ? '조금' : '아주 조금'} 떴어요`, true); } if (src) { Q.g0 = s.g; Q.deep = 0; Q.ur = false; } if (Q.src && !src && up > 0.25) Q.grace = 0.5; Q.src = src; }
        if (src) {
          if (s.g > 0.004 && s.k !== src.s.k) { X.warn('숟가락에 다른 시약이 남아 있어요. 먼저 털어 내거나 제자리에 두어 닦아요'); return; }
          const cap = capOf(src.s.k), f = clamp(dp / (bd0 * 2.1), 0, 1); let want = 0;
          /* from a full jar: as deep as it is pushed in. From a small heap (paper, bench): as much as the edge of the spoon pushes together, little by little, so a few grains can be taken off */
          if (src.isJar || o.desk) { const d = Math.max(Q.deep, f ** 1.3 * (0.82 + 0.18 * Math.min(1, (Q.v || 0) / 0.2))); want = Math.max(0, Math.min(cap * d - s.g, cap * 7 * dt)); Q.deep = d; if (up < 0.62) want = 0; }
          else want = cap * (src.isPile ? 0.9 * dt + mv * 45 * Math.max(f, 0.5) : f ** 1.2 * (0.3 * dt + Math.min(mv, 0.02) * 40));
          const dg = Math.min(want, cap - s.g, src.s.g);
          if (dg > 0) { if (!Q.ur) { Q.ur = true; recordUndo(`${j2n(X, src.s.k)} 뜨기`); } s.k = src.s.k; s.g += dg; src.s.g -= dg; if (src.s.g < 0.004) { s.g += src.s.g; src.s.g = 0; } if (ckNowGap(X, 'dig', 90)) tone(900 + Math.random() * 500, 700, 0.04, 0.014, 'triangle'); }
          else if (up < 0.62 && s.g > 0) { const g = Math.min(s.g, Math.max(0, s.g - ckHoldG(cap, up)), cap * 4 * dt); s.g -= g; src.s.g += g; Q.g0 = Math.min(Q.g0, s.g); }
          return;
        }
        if (Q.grace > 0) { Q.grace -= dt; if (up > 0.25) return; }
      }
      if (s.g <= 0) return;
      const up = ckTiltUp(root), keep = pap ? s.g * clamp((up - 0.3) / 0.52, 0, 1) : ckHoldG(capOf(s.k), up); let dg = 0; if (s.g > keep) dg = pap ? Math.min(s.g, (s.g - keep) * 3.5 * dt + 0.4 * dt) : Math.min(s.g - keep, ((s.g - keep) * 7 + capOf(s.k) * 0.04) * dt);
      if (Q.tap > 0 && !pap) { dg += Math.min(0.02 * vol * ckRho(s.k) / 1.9, 0.03); Q.tap = 0; } if (o.squeeze && o.held && !pap) { Q.tapT = (Q.tapT || 0) + dt; if (Q.tapT > 0.2) { Q.tapT = 0; Q.tap = 1; } }
      dg = Math.min(dg, s.g); if (dg <= 0) { if (o.held && !o.squeeze) o.undoOn = false; return; } Q.pour = dg / Math.max(dt, 1e-3);
      const L = ckLean(root, V3()), p = pap ? V3().copy(root.position).addScaledVector(L, half * 0.95).setY(root.position.y - half * Math.sqrt(Math.max(0, 1 - up * up))) : V3().copy(t).addScaledVector(L, ba); if (pap && o.desk) p.copy(t);
      X.once(o, `${j2n(X, s.k)} 넣기`); if (ckPowGive(X, Q, p, s.k, dg, dt)) { s.g -= dg; if (s.g < 0.004) s.g = 0; }
    }
  }); X.hd[name] = Q; return Q;
}
/* how many grams stay on a spoon at this slope */
const ckHoldG = (cap, up) => up >= 0.8 ? cap : up <= 0.42 ? 0 : cap * ((up - 0.42) / 0.38) ** 1.2;
/* A hand in the air does not feel the spoon, so a loaded spoon helps: small slopes of the hand are evened out, a clear turn passes through whole.
   The spoon turns about the fingers that hold it. k = how much of this help is on (0 to 1) */
const _lvA = V3(), _lvU = V3(), _lvP = V3(), _lvQ = new THREE.Quaternion();
function ckLevel(o, k) {
  _lvU.set(0, 1, 0).applyQuaternion(o.root.quaternion); const th = Math.acos(clamp(_lvU.y, -1, 1)), t1 = th < 0.6 ? 0.15 * th : th < 1.35 ? 0.09 + (th - 0.6) * 1.68 : th; if (th < 0.01 || k <= 0) return;
  _lvA.set(-_lvU.z, 0, _lvU.x); if (_lvA.lengthSq() < 1e-8) return; _lvQ.setFromAxisAngle(_lvA.normalize(), (th - t1) * k); _lvP.copy(o.grabL && o.held && o.held.source ? o.grabL : o.anchor).applyQuaternion(o.root.quaternion).add(o.root.position);
  o.root.position.sub(_lvP).applyQuaternion(_lvQ).add(_lvP); o.root.quaternion.premultiply(_lvQ);
}
/* what lies under a spoon: it cannot be pushed through the bench, the pan, the paper or the bottom of a jar */
function ckFloorAt(X, x, z, y, src) {
  if (src) return src.floor(); let f = 0.0004; for (const B of Object.values(X.bal || {})) if ((B.lv == null || B.lv === X.lv()) && Math.abs(x - B.at.x) < B.hw && Math.abs(z - B.at.z) < B.hd) f = B.top;
  for (const q of Object.values(X.hd)) if (q.isPaper && isShown(q.root) && !ckHeld(q.o) && Math.abs(x - q.root.position.x) < q.half * 0.8 && Math.abs(z - q.root.position.z) < q.half * 0.8) f = Math.max(f, q.floor()); return y > f - 0.09 ? f : -9;
}
/* where a spoon can dig: jars, papers, spilled piles. at2(x, z) = height of the powder there, floor() = what lies under it */
function ckPowSrc(X, self) {
  const a = []; for (const j of Object.values(X.jars || {})) if (isShown(j.root || j.g) && ckTiltUp(j.g) > 0.6) { if (!j.at2) { j.mid = (o, t) => { if (!t) return j.mouth(o); _k3.copy(t).sub(j.g.position).applyQuaternion(_kq.copy(j.g.quaternion).invert()); const y = clamp(_k3.y, 0, j.h); ckLab(j.g, _k3.set(0, y, 0), o); return o; }; j.floor = () => j.g.position.y + 0.001; j.at2 = (x, z) => { const c = ckLab(j.g, _k3.set(0, j.lvl(), 0), V3()), n = V3(-(j.dx || 0), 1, -(j.dz || 0)).applyQuaternion(j.g.quaternion); return c.y - (n.x * (x - c.x) + n.z * (z - c.z)) / Math.max(0.2, n.y); }; } a.push(j); }
  for (const q of Object.values(X.hd)) if (q !== self && q.isPaper && isShown(q.root) && !q.o.desk && ckTiltUp(q.root) > 0.6) a.push(q);
  for (const e of X.S.sp || []) if (e.g > 0.004) { const R = Math.max(0.018, ckHeapR(e.g, e.k) * 1.9); a.push({ isPile: true, s: e, rm: R, mid: o => o.set(e.x, e.y, e.z), floor: () => e.y, at2: () => e.y + 0.008 }); } return a;
}
const j2n = (X, k) => { const j = Object.values(X.jars || {}).find(q => q.c.k === k); return j ? j.c.lab : k; }, ckPowCol = (X, k) => { const j = Object.values(X.jars || {}).find(q => q.c.k === k); return j ? j.c.col : 0xffffff; };
function ckPowTargets(X, self) { const a = ckTargets(X).filter(t => t.recvPow || t.s); for (const q of Object.values(X.hd)) if (q !== self && q.c.form === 'paper' && isShown(q.root) && !q.o.desk && ckTiltUp(q.root) > 0.6) a.push(q); for (const j of Object.values(X.jars || {})) if (j !== self && isShown(j.g)) a.push(j); return a; }
/* spilled powder on the bench */
function ckPiles(X) {
  const L = []; X.parts.push({ step() { const S = X.S.sp || (X.S.sp = []); for (let i = 0; i < Math.max(S.length, L.length); i++) { const e = S[i], m = L[i] || (L[i] = ckMesh(X.G, ckHeapGeo(1, 20 + i), ckPow(0xffffff, 2, 2))); m.userData.noRest = true; m.visible = !!e && e.g > 0.004; if (!m.visible) continue; const R = ckHeapR(e.g, e.k) * 1.7; m.position.set(e.x, e.y, e.z); m.scale.set(R, R * 0.14, R); m.material.color.set(ckPowCol(X, e.k)); } } });
}
/* ---- electronic balance ---- */
function ckBalance(X, name, c) {
  const P = c.lv == null ? X.G : X.L[c.lv], g = new THREE.Group(); g.position.set(c.x, 0, c.z); P.add(g); const w = c.w || 0.13, d = 0.15;
  const body = ckMesh(g, ckBox(w, 0.022, d, 0.006), ckStd(0xf0f3f4, 0.45), 0, 0.011, 0.012); body.receiveShadow = true; const pl = ckMesh(g, ckBox(w * 0.84, 0.0035, 0.088, 0.0015), M.steel, 0, 0.0255, -0.012); pl.receiveShadow = true;
  const face = new THREE.Group(); face.position.set(-0.012, 0.0225, 0.066); face.rotation.x = -Math.PI / 2 + 0.0; g.add(face); const tex = canvasTex(360, 120, () => {}), lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.026), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.add(lcd);
  blob(P, c.x, c.z + 0.01, w * 1.35, d * 1.3, 0.4);
  const B = { name, c, g, top: 0.0275, at: V3(c.x, 0.0275, c.z - 0.012), hw: w * 0.42, hd: 0.044, val: 0, lv: c.lv }; Object.defineProperty(B, 's', { get: () => X.S.b[name] });
  B.items = () => X.grabs.filter(o => (o.v || o.Q || o.mass) && isShown(o.root) && !ckHeld(o) && !o.anim && Math.abs(o.root.position.x - B.at.x) < B.hw && Math.abs(o.root.position.z - B.at.z) < B.hd && o.root.position.y > 0.02);
  B.mass = () => B.items().reduce((a, o) => a + (o.mass ? o.mass() : o.v ? (X.d.mass ? X.d.mass(X, o.v) : (o.v.c.tare || 0) + o.v.s.ml + (o.v.s.g || 0)) : (o.Q.c.tare ?? 0.6) + o.Q.s.g), 0) + (X.S.sp || []).reduce((a, e) => a + (e.y > 0.01 && Math.abs(e.x - B.at.x) < B.hw && Math.abs(e.z - B.at.z) < B.hd ? e.g : 0), 0);
  ckButton(X, P, { x: c.x + w / 2 - 0.018, y: 0.0225, z: c.z + 0.066, w: 0.024, d: 0.02, label: '0점', col: 0x2b6fc9, lv: c.lv, click: () => { recordUndo('저울 영점 맞추기'); B.s.tare = B.mass(); log('저울의 영점을 맞췄어요', true); X.changed(); } });
  X.parts.push({ lv: c.lv, fresh(S) { S.b[name] = { tare: 0 }; }, step(dt, now) {
    if (!B.s) return; B.raw = B.mass() - B.s.tare; B.val += (B.raw - B.val) * Math.min(1, dt * 7); if (Math.abs(B.raw - B.val) < 0.003) B.val = B.raw; B.steady = B.val === B.raw; const dg = c.dg ?? 2, t = (Math.abs(B.val) < 0.5 * 10 ** -dg ? 0 : B.val).toFixed(dg);
    if (t !== B.t && now - (B.tT || 0) > 70) { B.t = t; B.tT = now; const q = tex.userData.g; q.fillStyle = '#c9dcc4'; q.fillRect(0, 0, 360, 120); q.strokeStyle = '#4a5a50'; q.lineWidth = 6; q.strokeRect(3, 3, 354, 114); q.fillStyle = '#16231a'; q.font = "700 78px 'Courier New', monospace"; q.textAlign = 'right'; q.fillText(t, 300, 86); q.font = `700 40px ${FONT}`; q.fillText('g', 340, 86); q.textAlign = 'left'; tex.needsUpdate = true; } } });
  (X.bal || (X.bal = {}))[name] = B; return B;
}
function ckOnBalance(X, o) { // let go above the pan: stand on it
  for (const B of Object.values(X.bal || {})) { if (B.lv != null && B.lv !== X.lv()) continue; const p = o.root.position; if (Math.abs(p.x - B.at.x) > B.hw + 0.015 || Math.abs(p.z - B.at.z) > B.hd + 0.02) continue; const n = B.items().filter(q => q !== o); if (n.length && !(o.v && n.every(q => q.Q)) && !(o.Q && n.every(q => q.v))) { X.warn('저울 위에 이미 다른 것이 있어요'); return false; } if (n.length) return false; o.free = true; animTo(o, V3(B.at.x, B.top + 0.0005, B.at.z), o.homeQ.clone(), 0.25); tick(1); looseCheck(); return true; }
  return false;
}
/* waste beaker: anything poured in is gone */
function ckWaste(X, c) { // c: x, z, lv
  const P = c.lv == null ? X.G : X.L[c.lv], g = new THREE.Group(), r = c.r || 0.03, h = c.h || 0.06; g.position.set(c.x, 0, c.z); P.add(g); const b = ckMesh(g, new THREE.LatheGeometry([[0, 0.001], [r - 0.003, 0], [r, 0.003], [r + 0.001, h], [r - 0.0005, h], [r - 0.002, 0.003], [0, 0.002]].map(p => new THREE.Vector2(...p)), 40), ckStd(0x6f7f86, 0.6)); b.receiveShadow = true;
  { const t = ckWrap(c.lab || '폐액통', null, () => r + 0.0006, h * 0.5, h, 0.04, h * 0.5); t.rotation.y = ckFace(c.x, c.z); g.add(t); } blob(g, 0, 0, r * 3, r * 3, 0.4);
  const T = { name: 'waste', rm: r, lv: c.lv, on: () => c.lv == null || c.lv === X.lv(), mouth: (out = V3()) => out.set(c.x, h, c.z), surf: () => 0.01, recv() {}, recvPow() {} }; X.targets.push(T); return T;
}
/* ---- push button, screen on a foot, table card ---- */
function ckButton(X, P, c) { // c: x, y, z, w, d, label, col, click
  const g = new THREE.Group(); g.position.set(c.x, c.y || 0, c.z); if (c.rx) g.rotation.x = c.rx; P.add(g); const b = ckMesh(g, ckBox(c.w, 0.007, c.d || 0.022, 0.0025), ckStd(c.col || 0x0e7a66, 0.45), 0, 0.0035, 0);
  const l = csLabel(c.label, null, c.w * (c.label.length > 9 ? 0.96 : c.label.length > 6 ? 0.92 : c.label.length < 4 ? 1.7 : 1.15), 'rgba(0,0,0,0)', '#ffffff'); l.rotation.x = -Math.PI / 2; l.position.y = 0.0072; g.add(l); let t = 0; const o = { kind: 'cbtn', root: b, label: c.label, onClick: () => { t = 1; tick(1.2); c.click(); } }; own(o, [b], X.pickables);
  X.parts.push({ lv: c.lv, step(dt) { if (t > 0) { t = Math.max(0, t - dt * 5); b.position.y = 0.0035 - 0.0025 * Math.sin(Math.PI * t); l.position.y = b.position.y + 0.0037; } } }); return { g, b, l, o };
}
function ckScreen(X, P, c) { // c: x, z, ry, w, h (m), cw, ch, draw(g, W, H), y
  const T = new THREE.Group(); T.position.set(c.x, 0, c.z); T.rotation.y = c.ry || 0; P.add(T); const w = c.w || 0.3, h = w * c.ch / c.cw, y0 = c.y ?? 0.03;
  ckMesh(T, ckBox(w * 0.45, 0.01, 0.08, 0.004), M.dark, 0, 0.005, 0); ckMesh(T, ckCyl(0.005, 0.005, y0 + h * 0.6, 12), M.steel, 0, (y0 + h * 0.6) / 2, -0.016); const st = new THREE.Group(); st.position.set(0, y0 + h / 2 + 0.008, -0.002); st.rotation.x = -0.24; T.add(st); ckMesh(st, ckBox(w + 0.014, h + 0.014, 0.01, 0.005), M.dark, 0, 0, -0.0055); blob(T, 0, 0, w * 0.7, 0.12, 0.35);
  const tex = canvasTex(c.cw, c.ch, () => {}), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.z = 0.0002; st.add(m); const s = { tex, T, st, t: 0, dirty: true };
  s.paint = () => { const g = tex.userData.g; g.fillStyle = '#10191d'; g.fillRect(0, 0, c.cw, c.ch); c.draw(g, c.cw, c.ch); tex.needsUpdate = true; };
  X.parts.push({ lv: c.lv, look() { s.dirty = true; }, step(dt, now) { if (now - s.t < (c.ms || 150)) return; const k = c.key ? c.key() : now; if (k === s.k && !s.dirty) return; s.k = k; s.t = now; s.dirty = false; s.paint(); } }); return s;
}
/* a small line graph on a dark screen. S: [{pts, col, dots}] */
function ckPlot(g, x, y, w, h, o) {
  const X = v => x + (v - o.x0) / (o.x1 - o.x0) * w, Y = v => y + h - (v - o.y0) / (o.y1 - o.y0) * h; g.strokeStyle = '#33454d'; g.lineWidth = 1.5; g.fillStyle = '#9fb3bb'; g.font = `600 ${o.fs || 20}px ${FONT}`;
  for (let i = 0; i <= (o.ny || 4); i++) { const v = o.y0 + (o.y1 - o.y0) * i / (o.ny || 4); g.beginPath(); g.moveTo(x, Y(v)); g.lineTo(x + w, Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(o.yf ? o.yf(v) : String(+v.toFixed(2)), x - 8, Y(v) + 7); }
  for (let i = 0; i <= (o.nx || 5); i++) { const v = o.x0 + (o.x1 - o.x0) * i / (o.nx || 5); g.textAlign = 'center'; g.fillText(o.xf ? o.xf(v) : String(+v.toFixed(2)), X(v), y + h + 26); }
  g.textAlign = 'right'; g.fillText(o.xl || '', x + w, y + h + 52); g.textAlign = 'left'; g.fillText(o.yl || '', x - 40, y - 14);
  g.save(); g.beginPath(); g.rect(x - 6, y - 6, w + 12, h + 12); g.clip(); for (const s of o.S) { if (!s.pts.length) continue; g.strokeStyle = g.fillStyle = s.col; if (!s.dots || s.line) { g.lineWidth = s.lw || 4; g.setLineDash(s.dash ? [10, 8] : []); g.beginPath(); s.pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); g.setLineDash([]); } if (s.dots) for (const p of s.pts) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), s.r || 7, 0, 7); g.fill(); } } g.restore(); return { X, Y };
}
/* ---- hand-held meter with a probe ---- c: x, z, col, title, unit, read(v) → number|null, dg, lv, tau */
function ckProbe(X, name, c) {
  const root = new THREE.Group(), tex = canvasTex(256, 128, () => {}), L = c.len || 0.075; const body = ckMesh(root, ckBox(0.03, 0.062, 0.016, 0.004), ckStd(c.col || 0xf0c020, 0.5), 0, L + 0.031, 0), st = ckMesh(root, ckCyl(0.0036, 0.0036, L, 14), M.steel, 0, L / 2 + 0.002, 0); ckMesh(root, new THREE.SphereGeometry(0.0038, 14, 10), M.dark, 0, 0.003, 0);
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.013), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); lcd.position.set(0, L + 0.045, 0.0083); root.add(lcd); const tg = csLabel(c.title, null, 0.026, '#23292c', '#ffffff'); tg.position.set(0, L + 0.028, 0.0083); root.add(tg);
  /* a stand holds it when it is not in use */
  const P = c.lv == null ? X.G : X.L[c.lv], sg = new THREE.Group(); sg.position.set(c.x, 0, c.z); P.add(sg); ckMesh(sg, ckCyl(0.02, 0.023, 0.012), M.dark, 0, 0.006, 0); blob(sg, 0, 0, 0.07, 0.07, 0.4);
  const R = { name, c, root, val: null, v: null, lv: c.lv, big: null }, o = R.o = ckTool(X, 'cprobe', root, [body, st], V3(c.x, 0.012, c.z), null, { lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, 0.02, 0), V3(0, L + 0.055, 0)], anchor: V3(0, L + 0.02, 0), lie: true, pickMsg: `${c.title} 측정기를 들었어요. 끝을 용액에 담가요`, settle: () => { const v = ckInside(X, root.position); if (v && root.position.y < v.mouth(_k1).y - 0.004) { o.free = true; const p = ckLab(v.root, V3(v.rAt(v.H) * 0.45, 0.0018, 0)); animTo(o, p, new THREE.Quaternion(), 0.25); looseCheck(); return; } if (Math.hypot(root.position.x - c.x, root.position.z - c.z) < 0.05) { o.free = false; animTo(o, o.homeP.clone(), o.homeQ.clone(), 0.3); return; } return false; } });
  o.deskPose = h => { let y = 0.045; for (const k in X.vs) { const v = X.vs[k]; if (!isShown(v.root) || ckHeld(v.o)) continue; const m = v.mouth(_k2); if (Math.hypot(h.x - m.x, h.z - m.z) < Math.max(v.rm, 0.006)) y = v.root.position.y + 0.0018; } root.quaternion.identity(); root.position.set(h.x, y, h.z); };
  X.parts.push({ lv: c.lv, fresh() { R.val = null; R.t = null; R.v = null; R.inT = 0; }, step(dt, now) {
    if (o.anim && !ckHeld(o)) return; const p = ckLab(root, _k1.set(0, 0.001, 0), V3()), v = ckInside(X, p); const on = v && v.s.ml > 0 && p.y < v.surf() + 0.001 ? v : null; if (on !== R.v) { R.v = on; R.inT = 0; R.done = false; } if (on) R.inT += dt;
    const want = on ? c.read(on, X) : c.idle ?? null; if (want == null) R.val = null; else R.val = R.val == null ? c.from ?? want : R.val + (want - R.val) * Math.min(1, dt / (c.tau || 0.35));
    R.steady = on && R.inT > (c.wait || 1.4) && Math.abs(R.val - want) < 0.6 * 10 ** -(c.dg ?? 2); const t = R.val == null ? '– –' : R.val.toFixed(c.dg ?? 2); if (R.steady && !R.done && c.done) { R.done = true; c.done(on, want); }
    if (t !== R.t && now - (R.tT || 0) > 90) { R.t = t; R.tT = now; const q = tex.userData.g; q.fillStyle = '#c9dcc4'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#16231a'; q.font = "700 80px 'Courier New', monospace"; q.textAlign = 'center'; q.fillText(t, 128, 78); q.font = `700 30px ${FONT}`; q.fillText(c.unit || '', 128, 116); q.textAlign = 'left'; tex.needsUpdate = true; } } });
  return R;
}
/* ---- goggles and gloves ---- */
function ckGear(X, x, z, lv) {
  const root = new THREE.Group(), gm = ckStd(0x3a71b8, 0.85), ms = []; for (const s of [-1, 1]) { const m = ckMesh(root, new THREE.CapsuleGeometry(0.017, 0.04, 6, 12), gm, s * 0.023, 0.008, 0.01); m.rotation.set(Math.PI / 2, 0, s * 0.2); m.scale.set(1, 1, 0.42); ms.push(m); }
  const lens = ckMesh(root, ckCyl(0.04, 0.04, 0.03, 24, true), new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.4, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), 0, 0.016, 0.068); lens.scale.set(1, 1, 0.4); ms.push(lens); const band = ckMesh(root, new THREE.TorusGeometry(0.0405, 0.0022, 6, 36), ckStd(0x1f6fd0, 0.6), 0, 0.0305, 0.068); band.rotation.x = Math.PI / 2; band.scale.y = 0.4; ms.push(band);
  const o = ckTool(X, 'cgear', root, ms, V3(x, 0, z), ckQ(0, -0.3, 0), { lv, seg: [V3(-0.03, 0.01, 0), V3(0.03, 0.01, 0.05)], anchor: V3(0, 0.01, 0), pickMsg: '', settle: () => {} }), tag = csFlat(lv == null ? X.G : X.L[lv], '보안경 · 장갑', '집으면 착용해요', x - 0.012, z + 0.108, 0.07);
  X.parts.push({ lv, look() { const w = !!X.S.f.gear; if (w) ckDrop(o); root.visible = !w && (lv == null || lv === X.lv()); tag.visible = !w; }, step() { if (ckHeld(o) && !X.S.f.gear) { recordUndo('보안경·장갑 착용'); ckDrop(o); X.flag('gear', '보안경을 쓰고 실험용 장갑을 꼈어요'); X.look(); tick(1.1); } } }); return o;
}
/* ---- models of particles in a see-through box ----
   types: { name: [{ c: colour, r: radius (m), o: [x, y, z] }, …] }; set({ name: count }) keeps the numbers, the molecules wander and bounce */
function ckBoxOf(X, P, c) { // c: x, y, z, w, h, d, max, types, v
  const g = new THREE.Group(); g.position.set(c.x, c.y, c.z); if (c.ry) g.rotation.y = c.ry; P.add(g); const B = { g, w: c.w, h: c.h, d: c.d, L: [], v: c.v || 0.05, sp: 1, lv: c.lv, on: true };
  B.shell = ckMesh(g, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: c.tint || 0xdff0fa, transparent: true, opacity: c.op || 0.13, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); B.shell.renderOrder = 3; B.edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x4b6470 })); g.add(B.edge);
  const im = B.im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), c.max || 260); im.frustumCulled = false; im.count = 0; im.userData.noRest = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, _kc.set(0xffffff)); g.add(im);
  const R = () => Math.random() - 0.5; B.size = (w, h, d) => { B.w = w; B.h = h; B.d = d ?? B.d; B.shell.scale.set(B.w, B.h, B.d); B.edge.scale.copy(B.shell.scale); }; B.size(c.w, c.h, c.d);
  B.add = (k, at) => { const m = { k, p: at ? at.clone() : V3(R() * B.w * 0.86, R() * B.h * 0.86, R() * B.d * 0.86), v: V3(R(), R(), R()).normalize(), q: new THREE.Quaternion().random(), w: V3(R(), R(), R()).multiplyScalar(4), a: 0, m: c.types[k].m || 1, fx: 0 }; B.L.push(m); return m; };
  B.set = want => { for (const k in want) { let have = B.L.filter(m => m.k === k); while (have.length > want[k]) { const m = have.pop(); B.L.splice(B.L.indexOf(m), 1); } for (let i = have.length; i < want[k]; i++) B.add(k); } };
  B.count = k => B.L.reduce((a, m) => a + (m.k === k), 0);
  X.parts.push({ lv: c.lv, step(dt) {
    if (!isShown(g)) return; let n = 0; const mx = c.max || 260;
    for (const m of B.L) {
      m.a = Math.min(1, m.a + dt * 4); if (m.fx > 0) m.fx = Math.max(0, m.fx - dt * 1.6); const T = c.types[m.k], rb = T.R || T[0].r * 1.3; if (!m.still) { m.p.addScaledVector(m.v, B.v * B.sp * dt / Math.sqrt(m.m)); for (const [a, s] of [['x', B.w], ['y', B.h], ['z', B.d]]) { const l = s / 2 - rb; if (m.p[a] > l) { m.p[a] = l; m.v[a] = -Math.abs(m.v[a]); } else if (m.p[a] < -l) { m.p[a] = -l; m.v[a] = Math.abs(m.v[a]); } } const w = m.w.length(); if (w > 1e-4) m.q.premultiply(_kq.setFromAxisAngle(_k1.copy(m.w).divideScalar(w), w * dt * B.sp)); }
      for (const s of T) { if (n >= mx) break; _k1.set(...(s.o || [0, 0, 0])).applyQuaternion(m.q).multiplyScalar(m.a).add(m.p); im.setMatrixAt(n, _km.compose(_k1, _kq.identity(), _ks.setScalar(s.r * m.a * (1 + 0.5 * m.fx)))); _kc.set(s.c); if (m.fx > 0) _kc.lerp(_ckW, m.fx * 0.6); im.setColorAt(n++, _kc); }
    }
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  } }); return B;
}
const _ckY = V3(0, 1, 0), _ckW = new THREE.Color(0xffffff);
/* ---- a tap (burette, gas valve) ---- shut = lying across, open = along the tube. It opens whichever way it is turned; turned back it stops at shut.
   While it is held a small sign tells how far it is open. Squeezing (middle finger, Space) while holding it lets one drop through.
   c: get(), set(k), tap (opening of a quick pinch), drop(), read(k) → text, undo, names for the log */
function ckTap(X, hb, c) {
  const z = c.z || 0.0125, sz = c.s || 1, mt = ckStd(0x2f6fd6, 0.38), bar = ckMesh(hb, new RoundedBoxGeometry(0.0105 * sz, 0.042 * sz, 0.0075, 3, 0.0032), mt, 0, 0, z), ax = ckMesh(hb, ckCyl(0.0036, 0.0036, z + 0.006, 18), mt, 0, 0, (z - 0.006) / 2), cap = ckMesh(hb, ckCyl(0.0058, 0.0058, 0.003, 24), ckStd(0xf0f4f6, 0.4), 0, 0, z + 0.0046); ax.rotation.x = cap.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) for (const e of [0, 1]) ckMesh(hb, ckBox(0.0108 * sz, 0.0012, 0.0079), ckStd(0x1f4fa6, 0.5), 0, s * (0.0135 + e * 0.0032) * sz, z);
  const hit = ckMesh(hb, ckBox(0.05, 0.06, 0.034), new THREE.MeshBasicMaterial({ visible: false }), 0, 0, z); hit.userData.noRest = true;
  /* the sign */
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 128; const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.022), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthTest: false })); sg.renderOrder = 30; sg.visible = false; sg.userData.noRest = true; hb.parent.add(sg); sg.position.copy(hb.position).add(V3(c.sx || 0.058, 0.03, z + 0.012));
  const T = { dir: 1, show: 0, txt: '' }, draw = () => { const k = c.get(), t = [k < 0.02 ? '잠김' : `열림 ${Math.round(k * 100)} %`, c.read ? c.read(k) : '']; if (t.join() === T.txt) return; T.txt = t.join(); g.clearRect(0, 0, 384, 128); g.fillStyle = 'rgba(20,34,40,.92)'; rr(g, 2, 2, 380, 124, 26); g.fill(); g.fillStyle = k < 0.02 ? '#ffd27a' : '#fff'; g.font = `800 46px ${FONT}`; g.textAlign = 'center'; g.fillText(t[0], 192, t[1] ? 56 : 80); g.fillStyle = '#9fd8ff'; g.font = `700 34px ${FONT}`; g.fillText(t[1], 192, 104); tx.needsUpdate = true; };
  T.pose = () => { hb.rotation.z = Math.PI / 2 * (1 - T.dir * c.get()); };
  const o = T.o = turnPart(X, [bar, cap, hit], { root: hb, axis: 'z', rMin: 0.004, knob: true, arm: 0.03, seg: [V3(0, -0.02 * sz, z), V3(0, 0.02 * sz, z)], c: () => ckLab(hb, V3(0, 0, z)), lever: () => [-Math.sin(hb.rotation.z), Math.cos(hb.rotation.z)], msg: c.msg, snap: () => [c.get(), T.dir], back(v) { c.set(v[0]); T.dir = v[1]; T.pose(); },
    turn(d) {
      let k = c.get(); const q = d / (Math.PI / 2); if (o.fresh !== o.t0) { o.fresh = o.t0; T.shut = false; o.acc = 0; }
      if (k <= 0) { if (T.shut && Math.sign(q) === T.dir) return; o.acc += q; if (Math.abs(o.acc) < 0.012) return; T.dir = o.acc < 0 ? 1 : -1; T.shut = false; }
      recordUndo(c.undo || '꼭지 돌리기'); const n = clamp(k - q * T.dir, 0, 1), n5 = Math.floor(n * 20), k5 = Math.floor(k * 20); c.set(n); T.pose();
      if (n <= 0 && k > 0) { T.shut = true; o.acc = 0; tick(0.6); if (o.held && o.held.source) haptic(o.held, 0.6, 30); } else if (n5 !== k5 && o.held && o.held.source) haptic(o.held, 0.15, 8);
    },
    done() { const k = c.get(); if (k > 0 && k < 0.045) { c.set(0); T.pose(); tick(0.6); } T.show = 1.2; }, tap() { recordUndo(c.undo || '꼭지 돌리기'); const op = c.get() > 0.02; T.dir = 1; c.set(op ? 0 : c.tap || 0.2); T.pose(); tick(op ? 0.6 : 1.1); log(op ? '꼭지를 잠갔어요' : '꼭지를 조금 열었어요'); } });
  if (c.lv != null) o.lv = c.lv; if (c.drop) { o.onSqueeze = on => { if (on) { recordUndo('한 방울 떨어뜨리기'); c.drop(); } }; o.canSqueeze = () => false; o.sqName = '한 방울'; }
  T.step = dt => { const h = ckHeld(o); T.show = h ? 1.2 : Math.max(0, T.show - dt); sg.visible = T.show > 0; if (sg.visible) draw(); }; return T;
}
/* ---- burette on a stand ---- the tap is turned by hand: 0 = shut, 1 = fully open. The burette itself is a fixed vessel (S.v[name]); S.tap[name] keeps the tap */
function ckBurette(X, name, c) { // c: x, z, lv, init, max (mL), y (height of the tip), n, col
  const P = c.lv == null ? X.G : X.L[c.lv], y0 = c.y || 0.1, g = new THREE.Group(); g.position.set(c.x, 0, c.z); P.add(g); const back = -0.075;
  ckMesh(g, ckBox(0.11, 0.008, 0.15, 0.003), ckStd(0x3a4246, 0.6), 0, 0.004, -0.02).receiveShadow = true; ckMesh(g, ckCyl(0.004, 0.004, y0 + 0.24, 14), M.steel, 0, (y0 + 0.24) / 2, back); const cy = y0 + 0.12; ckMesh(g, ckBox(0.016, 0.014, 0.018), M.dark, 0, cy, back); ckMesh(g, ckCyl(0.0028, 0.0028, -back - 0.008, 10), M.steel, 0, cy, back / 2 - 0.004).rotation.x = Math.PI / 2; for (const s of [-1, 1]) ckMesh(g, ckBox(0.0025, 0.012, 0.02), M.dark, s * 0.0075, cy, 0);
  const v = ckVessel(X, name, { shape: 'cyl', foot: false, r: c.r || 0.0052, h: c.h || 0.2, x: c.x, y: y0 + 0.028, z: c.z, fixed: true, lv: c.lv, init: c.init, max: c.max, name: c.name, noBlob: true, ring: true }); v.rm += 0.006; // a small funnel stands on it
  const fn = ckMesh(v.root, new THREE.LatheGeometry([[0.0016, -0.012], [0.0022, -0.001], [0.0135, 0.014], [0.014, 0.0145]].map(p => new THREE.Vector2(...p)), 30), M.glassLo, 0, v.H, 0); if (c.funnel === false) fn.visible = false; v.fn = fn; const H0 = v.H; v.mouth = (o = V3()) => ckLab(v.root, _k3.set(0, H0 + 0.015, 0), o);
  const tick2 = canvasTex(64, 1024, q => { q.clearRect(0, 0, 64, 1024); q.fillStyle = '#1b2a30'; const n = (c.scale || 30); for (let i = 0; i <= n * 1; i++) { const y = 12 + i / n * 1000; q.fillRect(0, y - 1.2, i % 5 ? 18 : 34, 2.6); if (i % 5 === 0) { q.font = '800 24px sans-serif'; q.fillText(String(i), 36, y + 8); } } }), h0 = v.hOf(c.scale || 30), sc = new THREE.Mesh(new THREE.PlaneGeometry(0.012, h0 * 1.024), new THREE.MeshBasicMaterial({ map: tick2, transparent: true, depthWrite: false })); sc.position.set(0.0012, h0 / 2, (c.r || 0.0052) + 0.0014); sc.renderOrder = 6; v.root.add(sc);
  ckMesh(g, new THREE.LatheGeometry([[0.0011, 0], [0.0014, 0.012], [0.0034, 0.028]].map(p => new THREE.Vector2(...p)), 18), M.glassLo, 0, y0, 0);
  const hb = new THREE.Group(); hb.position.set(0, y0 + 0.018, 0); g.add(hb);
  const B = { v, g, tip: V3(c.x, y0, c.z), lv: c.lv }; const S = () => X.S.tap || (X.S.tap = {});
  B.open = () => S()[name] || 0; B.set = k => { S()[name] = clamp(k, 0, 1); };
  B.rate = q => (c.rate || 6) * q ** (c.pw || 2.5); const drops = () => { const f = B.rate(B.open()); return B.open() < 0.02 ? '' : f > 1.6 ? `1초에 ${f.toFixed(1)} mL` : f >= 0.05 ? `1초에 ${(f / 0.05).toFixed(1)}방울` : `${(0.05 / f).toFixed(1)}초에 1방울`; };
  const T = ckTap(X, hb, { z: 0.0125, lv: c.lv, get: B.open, set: B.set, tap: c.tapOpen, read: drops, undo: '뷰렛 꼭지 돌리기', drop: c.jet ? null : () => { B.one = (B.one || 0) + 1; }, msg: `뷰렛 꼭지를 잡았어요. 돌린 만큼 열려요. 천천히 돌리면 더 섬세해져요${c.jet ? '' : '. 잡은 채 중지를 톡 붙이면 한 방울'}` }), pose = T.pose; B.o = T.o; B.T = T;
  X.parts.push({ lv: c.lv, look: pose, fresh(q) { q.tap = q.tap || {}; q.tap[name] = 0; B.acc = 0; B.one = 0; T.dir = 1; }, step(dt) {
    const k = B.open(), s = v.s; pose(); T.step(dt); if (!s || s.ml <= 0) B.one = 0; if ((k < 0.02 && !B.one) || !s || s.ml <= 0) { X.FX.stream(name); B.flow = 0; return; } const rate = k < 0.02 ? 0 : B.rate(k); B.flow = rate; if (c.jet) { c.jet(dt, rate, B); return; }
    const t = ckUnder(X, B.tip, v, 0.002), C = v.col || [0.85, 0.94, 1, 0.3], give = ml => { const q = ckTake(s, ml); if (!t) { X.warn('뷰렛 아래에 그릇이 없어요. 꼭지를 잠가요'); return; } if (t.s.ml + ml > t.max) { X.warn('그릇이 가득 찼어요'); B.set(0); return; } ckGive(t.s, q); if (X.d.onMix) X.d.onMix(X, t.name, name, ml); };
    if (rate > 1.6) { X.FX.stream(name, B.tip, t ? t.surf() : 0.002, 0.0011, C); give(rate * dt); } else { X.FX.stream(name); if (B.one) { B.acc += 0.05 * B.one; B.one = 0; } B.acc += rate * dt; while (B.acc >= 0.05) { B.acc -= 0.05; X.FX.drop(B.tip, t ? t.surf() : 0.002, C, 0.0018, () => plink(1)); give(0.05); } } } });
  return B;
}
/* conical beaker of the stand etc.: plain flat rack for test tubes. returns slots */
function ckRack(X, P, c) { // c: x, z, n, dx
  const w = (c.n - 1) * c.dx + 0.05; for (const y of [0.004, 0.05]) { const m = ckMesh(P, ckBox(w, 0.005, 0.036), M.plastic, c.x, y, c.z); m.receiveShadow = true; } for (const s of [-1, 1]) ckMesh(P, ckBox(0.005, 0.054, 0.032), M.plastic, c.x + s * (w / 2 - 0.004), 0.027, c.z); blob(P, c.x, c.z, w * 1.15, 0.07, 0.4); return Array.from({ length: c.n }, (_, i) => V3(c.x + (i - (c.n - 1) / 2) * c.dx, 0.0068, c.z));
}
/* let go near a slot: stand in it */
function ckSnap(X, o, list, r = 0.03) { let b = null, bd = r; for (const s of list) { const e = Math.hypot(o.root.position.x - s.x, o.root.position.z - s.z); if (e < bd && !X.grabs.some(q => q !== o && !ckHeld(q) && isShown(q.root) && q.v && Math.hypot(q.root.position.x - s.x, q.root.position.z - s.z) < 0.006)) { bd = e; b = s; } } if (!b) return null; o.free = b.distanceTo(o.homeP) > 0.004; animTo(o, V3(b.x, b.y, b.z), new THREE.Quaternion(), 0.25); tick(1); looseCheck(); return b; }
/* ---- wires and crocodile clips ---- S.clip[name] = id of the terminal it bites (null = free) */
const ckLastP = X => { const r = [...X.S.recs].reverse().find(q => q.p != null); return r ? `마지막으로 잰 pH ${r.p.toFixed(X.key === 'rka' && !X.lv() ? 0 : 2)}` : 'pH를 재기 전'; };
function ckWire(X, P, col, a, b, sag = 0.03) { // a(), b(): ends in lab space
  const n = 18, m = new THREE.Mesh(new THREE.BufferGeometry(), ckStd(col, 0.55)); m.userData.noRest = true; m.frustumCulled = false; P.add(m); const pa = V3(9, 9, 9), pb = V3();
  const step = () => { const A = a(), B = b(); if (A.distanceTo(pa) + B.distanceTo(pb) < 4e-4) return; pa.copy(A); pb.copy(B); const L = A.distanceTo(B), m1 = A.clone().lerp(B, 0.3), m2 = A.clone().lerp(B, 0.7), y = Math.max(0.004, Math.min(A.y, B.y) - sag * Math.max(0.2, 1 - L * 1.6)); m1.y = Math.max(y, m1.y - sag * 1.2); m2.y = Math.max(y, m2.y - sag * 1.2); m.geometry.dispose(); m.userData.pts = [A, m1, m2, B]; m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(m.userData.pts), n, 0.0015, 7); };
  m.userData.cv = () => new THREE.CatmullRomCurve3(m.userData.pts || [a(), b()]);
  X.parts.push({ step, look() { pa.set(9, 9, 9); step(); } }); return m;
}
/* electrons in a wire, seen only while the particle lens is in use. dir(): 1 from the start of the wire to its end, -1 back, 0 no current */
let ckElT = null; const ckLensOn = () => !!NOTE && !!(NOTE.lens.o.held || NOTE.lens.o.desk || NOTE.lens.o.latch != null);
function ckFlow(X, w, P, dir) {
  if (!ckElT) ckElT = canvasTex(96, 96, g => { g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fill(); g.strokeStyle = '#1b2a30'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1b2a30'; g.font = `900 56px ${FONT}`; g.textAlign = 'center'; g.fillText('e⁻', 48, 67); g.textAlign = 'left'; });
  const N = 9, ge = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(N * 3), 3), p = V3(); at.setUsage(THREE.DynamicDrawUsage); ge.setAttribute('position', at); const m = new THREE.Points(ge, new THREE.PointsMaterial({ map: ckElT, size: 0.0085, transparent: true, depthTest: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 19; m.visible = false; m.userData.noRest = true; P.add(m); let u = 0;
  X.parts.push({ step(dt) { const d = dir(); m.visible = !!d && ckLensOn(); if (!m.visible) return; const c = w.userData.cv(); u = (u + d * dt * 0.09 + 1) % 1; for (let i = 0; i < N; i++) { c.getPoint((i / N + u) % 1, p); at.setXYZ(i, p.x, p.y, p.z); } at.needsUpdate = true; } });
}
function ckClip(X, name, c) { // c: x, z, col, from: V3 (where its wire starts), ends: () => [{ id, p: V3, ok }], lv, label
  const root = new THREE.Group(), mt = ckStd(c.col, 0.5), b = ckMesh(root, ckBox(0.011, 0.024, 0.009, 0.0025), mt, 0, 0.022, 0), j = ckMesh(root, ckBox(0.0055, 0.014, 0.007, 0.0012), M.steel, 0, 0.007, 0), hit = ckMesh(root, ckBox(0.03, 0.045, 0.03), new THREE.MeshBasicMaterial({ visible: false }), 0, 0.018, 0); hit.userData.noRest = true;
  const C = { name, c, root }; const S = () => X.S.clip || (X.S.clip = {}); Object.defineProperty(C, 'on', { get: () => S()[name] || null });
  const near = p => { let r = null, d = 0.032; for (const e of c.ends()) { if (Object.keys(S()).some(k => k !== name && S()[k] === e.id)) continue; const q = e.p.distanceTo(p); if (q < d) { d = q; r = e; } } return r; };
  const o = C.o = ckTool(X, 'cclip', root, [b, j, hit], V3(c.x, 0.0045, c.z), ckQ(0, 0, Math.PI / 2), { lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, 0.004, 0), V3(0, 0.032, 0)], anchor: V3(0, 0.02, 0), lie: false, pickMsg: `${c.label} 집게를 들었어요. 단자에 대고 놓으면 물려요`, settle: () => { const e = near(root.position); if (!e) return false; recordUndo('집게 연결'); S()[name] = e.id; o.free = true; tick(1.3); log(`${c.label} 집게를 ${e.t || '단자'}에 연결했어요`, true); X.changed(); } });
  o.deskPose = h => { let e = null, d = 0.035; for (const q of c.ends()) { const r = Math.hypot(q.p.x - h.x, q.p.z - h.z); if (r < d) { d = r; e = q; } } root.quaternion.identity(); if (e) root.position.copy(e.p); else root.position.set(h.x, 0.05, h.z); };
  X.parts.push({ lv: c.lv, fresh(q) { q.clip = q.clip || {}; q.clip[name] = null; }, look() { C.was = null; }, step() { if (ckHeld(o)) { if (S()[name]) { S()[name] = null; X.changed(); } return; } const id = S()[name]; if (!id) return; const e = c.ends().find(q => q.id === id); if (!e || e.ok === false) { S()[name] = null; restFree(o, { lie: true }); return; } o.anim = null; root.position.copy(e.p); root.quaternion.copy(e.q || _kq.identity()); } });
  C.wire = ckWire(X, c.lv == null ? X.G : X.L[c.lv], c.col, () => c.from, () => ckLab(root, _k3.set(0, 0.034, 0), V3())); return C;
}
/* bubbles that rise inside a narrow part: B.rate 0…1 */
/* vapour: soft puffs that swell, drift and fade (same call as ckRise) */
let ckPuffT = null;
function ckMist(X, P, c) {
  if (!ckPuffT) ckPuffT = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const u = i / 10; q.addColorStop(u, `rgba(255,255,255,${(Math.exp(-u * u * 4.5) * (1 - u ** 4)).toFixed(3)})`); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const n = Math.round((c.n || 12) * 2.6), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), k4 = new Float32Array(n * 4).fill(1); g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(k4, 4).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: ckPuffT, size: c.s * 7.5, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.2, color: c.col || 0xffffff })); m.frustumCulled = false; m.userData.noRest = true; m.renderOrder = 7; m.position.set(c.x || 0, c.y || 0, c.z || 0); m.visible = false; P.add(m); const B = { m, rate: 0, h: c.h, sp: c.sp || 1, r: c.r };
  X.parts.push({ lv: c.lv, step(dt, now) { const k = clamp(B.rate, 0, 1); m.visible = k > 0.01; if (!m.visible) return; const t = now / 1000 * B.sp; for (let i = 0; i < n; i++) { const w = (t * (0.7 + 0.35 * ((i * 7) % 5) / 5) + i * 0.618) % 1, a = i * 2.4 + Math.sin(t * 0.9 + i) * 0.5, q = c.r * (0.75 * Math.sqrt(((i * 13) % 11) / 11) + 0.35 * w); p[i * 3] = Math.cos(a) * q + 0.006 * w * Math.sin(t * 1.7 + i * 1.3); p[i * 3 + 1] = w * B.h * 1.25; p[i * 3 + 2] = Math.sin(a) * q; k4[i * 4 + 3] = Math.min(1, w * 5) * (1 - w) ** 1.4 * k; } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } }); return B;
}
function ckRise(X, P, c) { // c: x, y, z, r (radius of the column), h, n, s (size), lv
  if ((c.s || 0) >= 0.003) return ckMist(X, P, c);
  const n = c.n || 24, m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshPhysicalMaterial({ color: c.col || 0xffffff, transparent: true, opacity: 0.75, roughness: 0.05, clearcoat: 1, depthWrite: false }), n); m.frustumCulled = false; m.userData.noRest = true; m.renderOrder = 4; m.position.set(c.x || 0, c.y || 0, c.z || 0); m.count = 0; P.add(m); const B = { m, rate: 0, h: c.h, sp: c.sp || 1 };
  X.parts.push({ lv: c.lv, step(dt, now) { const k = Math.round(n * clamp(B.rate, 0, 1)); if (!k && !m.count) return; m.count = k; const t = now / 1000 * B.sp; for (let i = 0; i < k; i++) { const u = (t * (0.8 + 0.4 * ((i * 7) % 5) / 5) + i * 0.618) % 1, a = i * 2.4 + t, q = c.r * 0.7 * Math.sqrt(((i * 13) % 11) / 11); m.setMatrixAt(i, _km.compose(_k1.set(Math.cos(a) * q, u * B.h, Math.sin(a) * q), _kq.identity(), _ks.setScalar((c.s || 0.0008) * (0.6 + 0.7 * u)))); } m.instanceMatrix.needsUpdate = true; } }); return B;
}
/* battery box with two posts. returns { plus, minus } in lab space */
function ckBattery(X, P, c) { // c: x, z, label
  const g = new THREE.Group(); g.position.set(c.x, 0, c.z); P.add(g); ckMesh(g, ckBox(0.062, 0.044, 0.034, 0.004), ckStd(0x23292c, 0.5), 0, 0.022, 0).receiveShadow = true; ckMesh(g, ckBox(0.063, 0.014, 0.035, 0.003), ckStd(0xd9822b, 0.5), 0, 0.036, 0); const l = csLabel(c.label || '9 V', null, 0.03, '#23292c', '#ffffff'); l.position.set(0, 0.016, 0.0176); g.add(l); blob(P, c.x, c.z, 0.1, 0.08, 0.4);
  for (const [s, col, t] of [[-1, 0xd0342c, '+'], [1, 0x2a3034, '−']]) { ckMesh(g, ckCyl(0.0055, 0.0055, 0.009, 18), ckStd(col, 0.4), s * 0.018, 0.0485, 0); const q = csLabel(t, null, 0.011, s < 0 ? '#d0342c' : '#4a5a63', '#ffffff'); q.position.set(s * 0.018, 0.036, 0.0181); g.add(q); }
  return { g, plus: V3(c.x - 0.018, 0.053, c.z), minus: V3(c.x + 0.018, 0.053, c.z) };
}
/* rod that is charged by rubbing it on a cloth. S.rod[name] = 0…1 */
const _k3b = new THREE.Vector3();
function ckRod(X, name, c) { // c: x, z, col, label, sign, lv, yAt(h) → height of the tip on the PC, op
  const root = new THREE.Group(), L = 0.17, m = ckMesh(root, ckCyl(0.0045, 0.0045, L, 18), c.op ? new THREE.MeshPhysicalMaterial({ color: c.col, transparent: true, opacity: c.op, roughness: 0.05, clearcoat: 1 }) : ckStd(c.col, 0.35), 0, 0, L / 2); m.rotation.x = Math.PI / 2; const tag = csLabel(c.label, null, 0.045); tag.rotation.x = -Math.PI / 2; tag.position.set(0, 0.0052, 0.125); root.add(tag);
  const sg = csLabel(c.sign < 0 ? '−  −  −' : '+  +  +', null, 0.034, c.sign < 0 ? '#2b6fc9' : '#d0342c', '#ffffff'); sg.position.set(0, 0.014, 0.03); root.add(sg); const R = { name, c, root, L, last: V3() }; Object.defineProperty(R, 'q', { get: () => (X.S.rod || {})[name] || 0 });
  const o = R.o = ckTool(X, 'crod', root, [m], V3(c.x, 0.005, c.z), ckQ(0, c.yaw || 0, 0), { lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, 0, 0.04), V3(0, 0, L)], anchor: V3(0, 0, 0.13), lie: false, pickMsg: `${c.label}를 들었어요. 다른 손에 천을 들고 감싸서 문지르거나, 바닥에 둔 천에 문질러요` });
  o.deskPose = h => { const cl = X.cloth; let y = 0.07; if (cl && Math.abs(h.x - cl.x) < 0.05 && Math.abs(h.z - cl.z) < 0.045) y = 0.013; else if (c.yAt) y = c.yAt(h); root.quaternion.identity(); root.position.set(h.x, y, h.z); };
  X.parts.push({ lv: c.lv, fresh(S) { S.rod = S.rod || {}; S.rod[name] = 0; }, step(dt) {
    sg.visible = R.q > 0.45; const cl = X.cloth; if (!cl) return; const co = cl.o, both = ckHeld(co), p = both ? cl.root.position : _k1.set(cl.x, 0.012, cl.z);
    /* where the cloth is, seen from the rod: rubbing is a change of this place while they touch */
    let touch = false; const q = _k3b.copy(p).sub(root.position).applyQuaternion(_kq2.copy(root.quaternion).invert()); if (both) touch = q.z > -0.005 && q.z < L + 0.005 && Math.hypot(q.x, q.y) < 0.032; else if (ckHeld(o)) { const t = root.position; touch = (Math.abs(t.x - cl.x) < 0.055 && Math.abs(t.z - cl.z) < 0.06 && t.y < 0.05) || (q.z > 0 && q.z < L && Math.hypot(q.x, q.y) < 0.03); }
    const d = q.distanceTo(R.last); if (touch && R.tc && d < 0.12) { if (d > 0.0015 && ckNowGap(X, 'rub', 120)) { tone(900 + Math.random() * 500, 500, 0.06, 0.012, 'triangle'); if (typeof haptic === 'function') for (const h of [o.held, co.held]) if (h && h.source) haptic(h, 0.18, 20); } if (R.q < 1) { const was = R.q; X.S.rod[name] = Math.min(1, was + d / 0.6); if (was < 0.5 && R.q >= 0.5) { tick(1.4); log(`${c.label}이(가) ${c.sign < 0 ? '(−)' : '(+)'}전하를 띠었어요. 천은 반대 전하를 띠어요`, true); X.changed(); } } } R.tc = touch; R.last.copy(q);
  } }); (X.rods || (X.rods = [])).push(R);
  return R;
}
function ckWeave(fur) { return canvasTex(512, 512, g => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 512, 512); if (fur) for (let i = 0; i < 9000; i++) { const x = Math.random() * 512, y = Math.random() * 512, v = 120 + Math.random() * 135 | 0; g.strokeStyle = `rgba(${v},${v},${v},.6)`; g.lineWidth = 1 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + Math.random() * 7, y + 12 + Math.random() * 10); g.stroke(); } else for (let i = 0; i < 512; i += 4) { g.fillStyle = `rgba(90,90,100,${0.1 + 0.12 * Math.random()})`; g.fillRect(i, 0, 1.6, 512); g.fillStyle = `rgba(255,255,255,${0.12 + 0.12 * Math.random()})`; g.fillRect(0, i, 512, 1.6); } }); }
/* a soft cloth. It lies on the bench or is picked up with the other hand; it folds round the rod it touches, and rubbing in any direction, with either thing moving, charges the rod */
function ckCloth(X, P, c) { // c: x, z, col, label
  const W = 0.1, D = 0.09, g = new THREE.PlaneGeometry(W, D, 30, 24); g.rotateX(-Math.PI / 2); const root = new THREE.Group(), m = ckMesh(root, g, ckStd(c.col || 0x9a78b4, 0.95, { side: THREE.DoubleSide, map: ckWeave(c.fur) })), pa = g.attributes.position, S0 = pa.array.slice(); m.receiveShadow = true;
  csFlat(P, c.label || '명주 천', '들어서 막대를 감싸 문질러요', c.x, c.z + 0.058, 0.075); const C = X.cloth = { root, w: 0, pq: new THREE.Quaternion() }; for (const a of ['x', 'z']) Object.defineProperty(C, a, { get: () => root.position[a] });
  const o = C.o = ckTool(X, 'ccloth', root, [m], V3(c.x, 0.0006, c.z), null, { lv: c.lv ?? 0, tip: V3(), seg: [V3(-0.035, 0.004, 0), V3(0.035, 0.004, 0)], anchor: V3(0, 0.003, 0), lie: false, noFlat: true, pickMsg: `${c.label || '명주 천'}을 들었어요. 다른 손에 든 막대를 감싸고 앞뒤로 문질러요` });
  /* w = 0: spread on the bench, 1: hanging over the fingers or folded round the rod */
  const shape = w => { for (let i = 0; i < pa.count; i++) { const x = S0[i * 3], z = S0[i * 3 + 2], r = 0.0068, s = Math.abs(x), a = Math.min(s / r, 1.9), t = Math.max(0, s - 1.9 * r), sg = Math.sign(x), rp = 0.0016 * Math.sin(z * 95 + s * 60) * w, fx = sg * (r * Math.sin(a) + t * Math.cos(1.9) * 0.35) + rp, fy = r * Math.cos(a) - t * 0.93 + 0.002 * Math.sin(z * 120) * t / 0.03; pa.setXYZ(i, x + (fx - x) * w, (0.003 + 0.0016 * Math.sin(x * 130) * Math.cos(z * 90)) * (1 - w) + fy * w, z * (1 - 0.18 * w)); } pa.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); }; shape(0); const st0 = o.settle; o.settle = () => { C.w = 0; shape(0); m.position.set(0, 0, 0); m.quaternion.identity(); root.updateMatrixWorld(true); st0(); };
  o.deskPose = h => { let y = 0.045; for (const R of X.rods || []) { if (!isShown(R.root)) continue; const q = ckOnRod(R, _k1.set(h.x, R.root.position.y, h.z), _k2); if (q < 0.03) y = R.root.position.y + 0.002; } root.quaternion.identity(); root.position.set(h.x, y, h.z); };
  X.parts.push({ step(dt) {
    let near = null, bd = 0.032; const hd = ckHeld(o); if (hd) for (const R of X.rods || []) { if (!isShown(R.root)) continue; const d = ckOnRod(R, root.position, _k2); if (d < bd) { bd = d; near = R; } }
    const w = C.w + ((hd ? 1 : 0) - C.w) * Math.min(1, dt * 9), w1 = Math.abs(w - (hd ? 1 : 0)) < 0.004 ? (hd ? 1 : 0) : w; if (w1 !== C.w) { C.w = w1; shape(w1); }
    /* the cloth turns to lie along the rod it holds */
    if (near) { _kq.copy(root.quaternion).invert().multiply(near.root.quaternion); ckOnRod(near, root.position, _k2); _k2.sub(root.position).applyQuaternion(_kq2.copy(root.quaternion).invert()); } else { _kq.identity(); _k2.set(0, 0, 0); } m.quaternion.slerp(_kq, Math.min(1, dt * 12)); m.position.lerp(_k2, Math.min(1, dt * 14)); C.near = near;
  } }); return C;
}
const _kq2 = new THREE.Quaternion();
/* distance from a point to the rod; out = the nearest point on its axis (lab) */
function ckOnRod(R, p, out) { const a = R.root.position, b = _k3.set(0, 0, R.L).applyQuaternion(R.root.quaternion), t = clamp(out.copy(p).sub(a).dot(b) / b.lengthSq(), 0.02, 0.98); out.copy(a).addScaledVector(b, t); return out.distanceTo(p); }
/* shaking a held thing: cb(amount in seconds). On the PC: hold Space */
function ckShake(X, o, cb, name = '흔들기') {
  o.sqName = name; const L = V3(), dp = o.deskPose; o.canSqueeze = () => true; o.deskPose = (h, dt) => { const s = o.squeeze; o.squeeze = false; dp(h, dt); o.squeeze = s; if (s) { const t = performance.now() / 1000; o.root.position.y += 0.03 + 0.014 * Math.sin(t * 34); o.root.position.x += 0.006 * Math.sin(t * 27); } };
  X.parts.push({ lv: o.lv, step(dt) { if (!ckHeld(o)) { L.copy(o.root.position); return; } const v = o.root.position.distanceTo(L) / Math.max(dt, 1e-3); L.copy(o.root.position); if (o.squeeze || (o.held && v > 0.35 && v < 6)) { cb(dt); if (ckNowGap(X, 'shk', 150)) tone(500 + Math.random() * 300, 380, 0.06, 0.02); } } });
}
/* gas syringe lying on a stand, closed end on the left; the plunger is pulled and pushed by hand. c: x (closed end), y, z, r, vmin, vmax (mL), get(), set(v, first), done(), lv, tap(), msg, tick (mL) */
function ckSyringe(X, P, c) {
  const g = new THREE.Group(), r = c.r || 0.012, A = Math.PI * r * r * 1e6, len = v => v / A, Lm = len(c.vmax) + 0.008; g.position.set(c.x, c.y, c.z); P.add(g); const Y = { g, r, len, lv: c.lv };
  const b = ckMesh(g, ckCyl(r + 0.0013, r + 0.0013, Lm, 40, true), M.glassHi, Lm / 2, 0, 0); b.rotation.z = Math.PI / 2; b.renderOrder = 5; glassObjects.push(b); const cap = ckMesh(g, ckCyl(r + 0.0014, r * 0.5, 0.008, 32), M.glassLo, -0.004, 0, 0); cap.rotation.z = -Math.PI / 2; const nz = ckMesh(g, ckCyl(0.0035, 0.0035, 0.014, 16), ckStd(c.capCol || 0x2f6fd6, 0.5), -0.014, 0, 0); nz.rotation.z = Math.PI / 2;
  const gas = Y.gas = ckMesh(g, ckCyl(r * 0.985, r * 0.985, 1, 36), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.6, depthWrite: false })); gas.rotation.z = Math.PI / 2; gas.userData.noRest = true; gas.renderOrder = 2;
  for (const k of [0.12, 0.88]) { ckMesh(g, ckBox(0.01, c.y - r, 0.02), M.dark, Lm * k, -(c.y + r) / 2, 0); ckMesh(g, ckBox(0.012, 0.006, 0.03), M.dark, Lm * k, -r - 0.003, 0); } blob(P, c.x + Lm / 2, c.z, Lm * 1.1, 0.07, 0.35);
  const n = Math.round(c.vmax / (c.tick || 5)), st = canvasTex(1024, 96, q => { q.clearRect(0, 0, 1024, 96); q.fillStyle = '#1b2a30'; for (let i = 0; i <= n; i++) { const x = 12 + i / n * 1000, big = i % 2 === 0; q.fillRect(x - 1.5, 0, 3, big ? 34 : 20); if (big) { q.font = '800 32px sans-serif'; q.textAlign = 'center'; q.fillText(String(i * (c.tick || 5)), clamp(x, 18, 1000), 70); } } }), sc = new THREE.Mesh(new THREE.PlaneGeometry(len(c.vmax) * 1.024, len(c.vmax) * 0.096), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); sc.position.set(len(c.vmax) / 2, -r * 0.2, r + 0.0024); sc.renderOrder = 6; g.add(sc);
  const pl = new THREE.Group(); g.add(pl); const rub = ckMesh(pl, ckCyl(r * 0.99, r * 0.99, 0.008, 32), ckStd(0x23292c, 0.6), 0.004, 0, 0), rod = ckMesh(pl, ckCyl(0.0036, 0.0036, Lm - 0.004, 14), ckStd(0xdfe6e8, 0.4), Lm / 2, 0, 0), kn = ckMesh(pl, ckCyl(0.017, 0.017, 0.006, 30), ckStd(0xd9822b, 0.45), Lm, 0, 0); rub.rotation.z = rod.rotation.z = kn.rotation.z = Math.PI / 2; const hit = ckMesh(pl, ckBox(0.03, 0.044, 0.044), new THREE.MeshBasicMaterial({ visible: false }), Lm, 0, 0); hit.userData.noRest = true; Y.pl = pl;
  Y.o = dragPart(X, [kn, rod, hit], { root: pl, seg: [V3(Lm - 0.004, -0.012, 0), V3(Lm - 0.004, 0.012, 0)], msg: c.msg || '피스톤을 잡았어요. 밀거나 당겨요', at: () => ckLab(pl, V3(Lm, 0, 0)), tap: c.tap, done: c.done, move(p, dt, first) { if (first) recordUndo('피스톤 움직이기'); const want = clamp((p.x - c.x - Lm) * A, c.vmin, c.vmax); c.set(want, first, dt); } }); Y.o.lv = c.lv;
  Y.show = () => { const v = c.get(), l = len(v); pl.position.x = l; gas.scale.y = Math.max(1e-4, l); gas.position.x = l / 2; }; X.parts.push({ lv: c.lv, look() { Y.show(); }, step() { Y.show(); } }); return Y;
}
/* a wide beaker of water that keeps its temperature. Vessels that stand in it take its temperature (see ckHeat) */
function ckBath(X, name, c) { // c: x, z, T, lab, sub, r, h, ml, lv, ice, steam
  const v = ckVessel(X, name, { shape: 'beaker', r: c.r || 0.045, h: c.h || 0.065, x: c.x, z: c.z, fixed: true, lv: c.lv, noPour: true, lab: c.lab, sub: c.sub, lw: c.lw || 0.05, ly: 0.012, name: c.lab, init: { ml: c.ml || 210, T: c.T } }); v.bath = c.T;
  if (c.ice) for (let i = 0; i < 7; i++) { const a = i * 2.4, m = ckMesh(v.root, ckBox(0.013, 0.012, 0.013, 0.002), ckIce, Math.cos(a) * 0.028, 0.037, Math.sin(a) * 0.028); m.rotation.set(i, i * 2, 0.3 * i); }
  if (c.steam) { const B = ckRise(X, v.root, { y: 0.045, r: 0.034, h: 0.075, n: 14, s: 0.0042, sp: 0.35, lv: c.lv }); B.m.material.opacity = 0.22; B.rate = 1; }
  return v;
}
/* v takes the temperature of the bath it stands in, otherwise of the room */
function ckHeat(X, v, dt, tau = 3.5, room = 25) { const p = ckLab(v.root, _k1.set(0, 0.004, 0), V3()); let T = room, b = null; for (const k in X.vs) { const w = X.vs[k]; if (w.bath != null && isShown(w.root) && Math.hypot(p.x - w.root.position.x, p.z - w.root.position.z) < w.c.r && p.y < w.root.position.y + 0.04) { T = w.bath; b = w; } } v.s.T += (T - v.s.T) * Math.min(1, dt / (b ? tau : tau * 2.2)); return b; }
/* let go over a bath: stand in it, side by side with what is already there */
function ckInBath(X, o, h = 0.006) { for (const k in X.vs) { const w = X.vs[k]; if (w.bath == null || !isShown(w.root)) continue; const c = w.root.position; if (Math.hypot(o.root.position.x - c.x, o.root.position.z - c.z) > w.c.r + 0.008) continue; for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5, p = V3(c.x + Math.cos(a) * w.c.r * 0.52, c.y + h, c.z + Math.sin(a) * w.c.r * 0.52); if (X.grabs.some(q => q !== o && !ckHeld(q) && isShown(q.root) && q.root.position.distanceTo(p) < 0.017)) continue; o.free = true; animTo(o, p, new THREE.Quaternion(), 0.3); tick(0.8); looseCheck(); return w; } } return null; }
/* sealed round flask with a coloured gas */
function ckGasFlask(X, name, c) { // c: x, z, lab, lv, r
  const root = new THREE.Group(), r = c.r || 0.024, prof = [[0, 0], [r * 0.5, 0]]; for (let i = 1; i <= 14; i++) { const a = -1.05 + i * 2.3 / 14; prof.push([Math.cos(a) * r, r * 0.87 + Math.sin(a) * r]); } prof.push([r * 0.3, r * 2.0], [r * 0.3, r * 2.7]); const gl = ckMesh(root, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), 44), M.glassHi); glassObjects.push(gl); gl.renderOrder = 5;
  const gas = ckMesh(root, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0] * 0.965, p[1] + 0.0004)), 40), new THREE.MeshStandardMaterial({ color: 0xb5541c, transparent: true, opacity: 0.1, roughness: 0.7, depthWrite: false, side: THREE.DoubleSide })); gas.renderOrder = 2; gas.userData.noRest = true; const cork = ckMesh(root, ckCyl(r * 0.36, r * 0.29, 0.014, 20), ckStd(0x23292c, 0.7), 0, r * 2.75, 0); const t = csLabel(c.lab, null, 0.022, '#23292c', '#ffffff'); t.position.set(0, r * 0.75, r + 0.0015); root.add(t);
  const F = { name, root, gas, c }; F.o = ckTool(X, 'cflask', root, [gl, cork], V3(c.x, 0.0008, c.z), null, { lv: c.lv, seg: [V3(0, r * 0.5, 0), V3(0, r * 2.8, 0)], anchor: V3(0, r * 1.5, 0), stand: true, pickMsg: `${c.lab} 플라스크를 들었어요`, settle: c.settle }); (X.tools || (X.tools = {}))[name] = F.o; return F;
}
const CK_NO2 = c => ({ op: 1 - Math.exp(-c * 26), col: [0.72, 0.33, 0.1] });
/* glass rod for stirring: cb(vessel, dt) while it moves in a liquid. On the PC: hold Space */
function ckStir(X, name, c) { // c: x, z, lv, cb
  const root = new THREE.Group(), m = ckMesh(root, ckCyl(0.0026, 0.0026, 0.15, 14), new THREE.MeshPhysicalMaterial({ color: 0xe8f6fb, transparent: true, opacity: 0.6, roughness: 0.03, clearcoat: 1 }), 0, 0.075, 0), L = V3(); let t = 0;
  const o = ckTool(X, 'crodst', root, [m], V3(c.x, 0.004, c.z), ckQ(Math.PI / 2, 0, c.yaw || 0), { lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, 0.03, 0), V3(0, 0.145, 0)], anchor: V3(0, 0.12, 0), lie: true, sqName: '젓기', pickMsg: '유리 막대를 들었어요. 용액에 넣고 저어요', settle: () => { o.free = false; animTo(o, o.homeP.clone(), o.homeQ.clone(), 0.35); } }); (X.tools || (X.tools = {}))[name] = o; o.onSqueeze = () => {}; o.canSqueeze = () => !!o.tv;
  o.deskPose = h => { let v = null; for (const k in X.vs) { const w = X.vs[k]; if (isShown(w.root) && w.rm > 0.015 && !ckHeld(w.o) && Math.hypot(h.x - w.root.position.x, h.z - w.root.position.z) < w.rm) v = w; } o.tv = v; const a = performance.now() / 1000 * 11, k = v && o.squeeze ? v.rAt(0.01) * 0.55 : 0; root.quaternion.copy(ckQ(0.12, 0, -0.16)); root.position.set(h.x + Math.cos(a) * k, v ? v.root.position.y + 0.006 : 0.05, h.z + Math.sin(a) * k); };
  X.parts.push({ lv: c.lv, step(dt) { const p = root.position, d = p.distanceTo(L) / Math.max(dt, 1e-3); L.copy(p); if (!ckHeld(o)) return; const v = ckInside(X, p); if (v && v.s.ml > 1 && d > 0.05 && d < 5) { c.cb(v, dt); t += dt; if (t > 0.3) { t = 0; tone(2600 + Math.random() * 900, 2000, 0.05, 0.012, 'triangle'); } } } }); return o;
}
/* pH of a mixture at 25 ℃. q: { sa, sb: mmol of strong acid / base, wa: [[mmol acid + base form, Ka, mmol of the salt (base form) put in], …] }, V in mL. Charge balance, solved by halving */
function ckPH(q, V) {
  if (!(V > 0)) return 7; const net = ((q.sa || 0) - (q.sb || 0) - (q.wa || []).reduce((a, w) => a + (w[2] || 0), 0)) / V; let lo = -1, hi = 15;
  for (let i = 0; i < 44; i++) { const p = (lo + hi) / 2, H = 10 ** -p; let f = H - 1e-14 / H - net; for (const w of q.wa || []) f -= w[0] / V * w[1] / (w[1] + H); if (f > 0) lo = p; else hi = p; } return (lo + hi) / 2;
}
const ckBTB = p => p < 6 ? [0.95, 0.8, 0.15] : p < 7 ? ckMix([0.95, 0.8, 0.15], [0.25, 0.68, 0.3], p - 6) : p < 7.8 ? ckMix([0.25, 0.68, 0.3], [0.12, 0.32, 0.85], (p - 7) / 0.8) : [0.12, 0.32, 0.85];
/* 0 … 1: how pink phenolphthalein is */
const ckPink = p => 1 / (1 + 10 ** (1.3 * (9.1 - p)));
/* ---- multi-well plate ---- c: x, z (centre), ids, labs, cols, lv, init, name(i), max. The wells are fixed vessels */
function ckWells(X, c) {
  const P = c.lv == null ? X.G : X.L[c.lv], n = c.ids.length, co = c.cols || 3, ro = Math.ceil(n / co), D = c.dx || 0.041, r = 0.0165, w = co * D + 0.01, d = ro * D + 0.01, g = new THREE.Group(); g.position.set(c.x, 0, c.z); P.add(g);
  ckMesh(g, ckBox(w, 0.003, d, 0.0012), ckStd(0xf3f7f8, 0.5), 0, 0.0016, 0).receiveShadow = true; for (const s of [-1, 1]) { ckMesh(g, ckBox(0.0016, 0.019, d), M.glassLo, s * (w / 2 - 0.001), 0.011, 0); ckMesh(g, ckBox(w, 0.019, 0.0016), M.glassLo, 0, 0.011, s * (d / 2 - 0.001)); } blob(P, c.x, c.z, w * 1.25, d * 1.3, 0.4);
  c.ids.forEach((id, i) => { const x = (i % co - (co - 1) / 2) * D, z = (Math.floor(i / co) - (ro - 1) / 2) * D; ckVessel(X, id, { shape: 'cyl', foot: false, r, h: 0.0185, x: c.x + x, y: 0.0034, z: c.z + z, fixed: true, noBlob: true, lv: c.lv, max: c.max || 14, name: c.name ? c.name(i) : `홈 ${c.labs[i]}`, init: c.init }); const t = csLabel(c.labs[i], null, 0.0085, '#23292c', '#ffffff'); t.rotation.x = -Math.PI / 2; t.position.set(x - D / 2 + 0.0058, 0.0212, z - D / 2 + 0.0058); g.add(t); });
  return g;
}
/* colour of universal pH paper */
const _ckU = [[0, .78, .1, .16], [1, .87, .16, .13], [2, .92, .3, .14], [3, .95, .45, .16], [4, .96, .58, .18], [5, .97, .73, .2], [6, .88, .82, .25], [7, .45, .72, .3], [8, .2, .6, .36], [9, .08, .5, .48], [10, .1, .36, .6], [11, .16, .25, .6], [12, .25, .17, .55], [13, .32, .12, .47], [14, .34, .08, .38]];
const ckUni = p => { p = clamp(p, 0, 14); const i = Math.min(13, Math.floor(p)); return ckMix(_ckU[i].slice(1), _ckU[i + 1].slice(1), p - i); };
/* ---- pH paper held in tweezers + a colour chart ---- S.pap = { ph, id } once it is wet. c: x, z (box of strips), cx, cz (chart), lv, ph(v), done(id, patch, ok) */
function ckPaper(X, c) {
  const P = c.lv == null ? X.G : X.L[c.lv], root = new THREE.Group(), dry = ckStd(0xe9c65a, 0.9), wet = ckStd(0xe9c65a, 0.7), N = 14, pw = 0.0165, W = N * pw; const s0 = ckMesh(root, ckBox(0.0075, 0.03, 0.0007, 0.0002), dry, 0, 0.033, 0), s1 = ckMesh(root, ckBox(0.0076, 0.019, 0.0008, 0.0002), wet, 0, 0.0095, 0), legs = [];
  for (const s of [-1, 1]) { const m = ckMesh(root, ckBox(0.0042, 0.1, 0.0013), M.steel, 0, 0.092, s * 0.0036); m.rotation.x = -s * 0.05; legs.push(m); } legs.push(ckMesh(root, ckBox(0.005, 0.012, 0.004), M.steel, 0, 0.143, 0));
  const box = new THREE.Group(); box.position.set(c.x, 0, c.z); P.add(box); ckMesh(box, ckBox(0.044, 0.018, 0.034), ckStd(0xffffff, 0.6), 0, 0.009, 0); for (let i = 0; i < 5; i++) ckMesh(box, ckBox(0.0075, 0.012, 0.0007, 0.0002), dry, -0.014 + i * 0.007, 0.022, -0.006); const bl = csLabel('pH 시험지', null, 0.04); bl.position.set(0, 0.009, 0.0176); box.add(bl); blob(P, c.x, c.z, 0.07, 0.06, 0.4);
  const tex = canvasTex(1120, 250, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1120, 250); for (let i = 1; i <= N; i++) { g.fillStyle = `rgb(${ckUni(i).map(v => Math.round(v * 255))})`; g.fillRect((i - 1) * 80 + 4, 74, 72, 172); g.fillStyle = '#23292c'; g.font = '800 46px sans-serif'; g.textAlign = 'center'; g.fillText(i, (i - 1) * 80 + 40, 54); } }), ch = new THREE.Mesh(new THREE.PlaneGeometry(W, W * 250 / 1120), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); ch.rotation.x = -Math.PI / 2; ch.position.set(c.cx, 0.0024, c.cz); P.add(ch); const hd = W * 125 / 1120;
  const lay = ckQ(Math.PI / 2, 0, 0), near = p => Math.abs(p.x - c.cx) < W / 2 + 0.01 && p.z > c.cz - hd - 0.012 && p.z < c.cz + 0.05, slot = x => clamp(Math.floor((x - c.cx + W / 2) / pw), 0, N - 1), at = i => V3(c.cx - W / 2 + (i + 0.5) * pw, 0.0036, c.cz + hd * 0.15); const Q = { root };
  const o = Q.o = ckTool(X, 'cpaper', root, [s0, s1, ...legs], V3(c.x + 0.045, 0.004, c.z - 0.05), ckQ(Math.PI / 2, 0, 0), { lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, 0.05, 0), V3(0, 0.14, 0)], anchor: V3(0, 0.1, 0), lie: true, pickMsg: '핀셋으로 pH 시험지를 집었어요. 끝을 용액에 살짝 담가요', settle: () => { const p = root.position; if (!near(p)) return false; const i = slot(p.x), S = X.S.pap; o.free = true; animTo(o, at(i), lay.clone(), 0.2); looseCheck(); tick(1); if (S && S.ph != null) c.done(S.id, i + 1, S.ph); else log('시험지를 먼저 용액에 담가요', true); } });
  o.deskPose = h => { root.quaternion.identity(); if (near(h)) { root.quaternion.copy(lay); root.position.copy(at(slot(h.x))); root.position.y += 0.004; return; } let y = 0.05; if (Math.hypot(h.x - c.x, h.z - c.z) < 0.03) y = 0.022; for (const k in X.vs) { const v = X.vs[k]; if (!isShown(v.root) || ckHeld(v.o)) continue; const m = v.mouth(_k2); if (Math.hypot(h.x - m.x, h.z - m.z) < v.rm) y = v.root.position.y + 0.003; } root.position.set(h.x, y, h.z); };
  X.parts.push({ lv: c.lv, fresh(S) { S.pap = { ph: null }; }, step(dt) {
    const S = X.S.pap; if (!S) return; const C = S.ph == null ? [0.91, 0.78, 0.35] : ckUni(S.ph); Q.c = Q.c ? ckMix(Q.c, C, Math.min(1, dt * 5)) : C; wet.color.setRGB(...Q.c, THREE.SRGBColorSpace); if (!ckHeld(o)) return; const p = ckLab(root, _k1.set(0, 0.002, 0), V3());
    if (Math.hypot(p.x - c.x, p.z - c.z) < 0.026 && p.y < 0.045) { if (S.ph != null) { S.ph = null; S.id = null; tick(0.8); log('새 pH 시험지로 바꾸었어요'); } return; }
    const v = ckInside(X, p); if (v && v.s.ml > 0.4 && p.y < v.surf()) { if (S.ph == null) { X.once(o, 'pH 시험지 담그기'); S.ph = c.ph(v); S.id = v.name; plink(1.1); log('시험지의 색이 변했어요. 색 비교표에 대어 가장 비슷한 색을 찾아요', true); } else if (S.id !== v.name && ckNowGap(X, 'usedp', 3000)) X.warn('이미 쓴 시험지예요. 시험지 통에 대면 새것으로 바뀌어요'); }
  } }); (X.tools || (X.tools = {})).pap = o; return Q;
}
/* ---- probe that must be rinsed between solutions ---- c as in ckProbe, wash: name of the water beaker. S.pd = solution still on the probe */
function ckRinse(X, name, c) {
  const rd = c.read, dn = c.done, R = ckProbe(X, name, { ...c, read(v) { if (v.name === c.wash) { if (R.inT > 0.7 && X.S.pd) { X.S.pd = null; tick(0.8); log('측정기를 증류수로 헹궜어요'); } return X.S.pd ? null : 7; } const p = rd(v, X); if (p == null) return null; return X.S.pd && X.S.pd !== v.name ? p + (7 - p) * 0.09 : p; }, done(v, val) { if (v.name === c.wash) return; if (X.S.pd && X.S.pd !== v.name) { X.warn('앞에서 잰 용액이 묻어 있어 값이 정확하지 않아요. 증류수로 헹군 뒤 다시 재요'); return; } X.S.pd = v.name; dn(v, val); } }); return R;
}
/* ---- name cards that are laid in front of things ---- c: items [{ id, t, s, col }], slots [V3], x, z, dx, dz, cols (home grid), w, lv, set(id, slot). S.card[id] = slot or null */
function ckCards(X, c) {
  const P = c.lv == null ? X.G : X.L[c.lv], w = c.w || 0.05, d = 0.024, C = { of: i => Object.keys(X.S.card || {}).find(k => X.S.card[k] === i) || null }, O = {};
  c.slots.forEach(s => { const m = ckMesh(P, new THREE.PlaneGeometry(w + 0.006, d + 0.006), new THREE.MeshBasicMaterial({ color: 0x9fc3cf, transparent: true, opacity: 0.35 }), s.x, 0.0016, s.z); m.rotation.x = -Math.PI / 2; m.castShadow = false; m.userData.noRest = true; });
  c.items.forEach((q, i) => {
    const root = new THREE.Group(), b = ckMesh(root, ckBox(w, 0.004, d, 0.0018), ckStd(q.col || 0x0e7a66, 0.5), 0, 0.002, 0), l = csLabel(q.t, q.s || null, w * 0.92, 'rgba(0,0,0,0)', '#ffffff'); l.rotation.x = -Math.PI / 2; l.position.y = 0.0044; root.add(l); const co = c.cols || c.items.length, near = p => { let r = -1, bd = 0.036; c.slots.forEach((s, j) => { const e = Math.hypot(s.x - p.x, s.z - p.z); if (e < bd) { bd = e; r = j; } }); return r; };
    const o = O[q.id] = ckTool(X, 'ccard', root, [b], V3(c.x + (i % co) * (c.dx || w + 0.008), 0.001, c.z + Math.floor(i / co) * (c.dz || 0.032)), null, { lv: c.lv, seg: [V3(-w * 0.3, 0.002, 0), V3(w * 0.3, 0.002, 0)], anchor: V3(0, 0.002, 0), pickMsg: `'${q.t}' 카드를 들었어요. 비커 앞에 놓아요`, settle: () => { const j = near(root.position); if (j < 0) return false; const k = C.of(j); recordUndo('카드 놓기'); if (k && k !== q.id) { X.S.card[k] = null; sendHome(O[k]); } X.S.card[q.id] = j; o.free = true; animTo(o, V3(c.slots[j].x, 0.0018, c.slots[j].z), new THREE.Quaternion(), 0.2); tick(1.1); looseCheck(); if (c.set) c.set(q.id, j); X.changed(); } });
    o.deskPose = h => { const j = near(h); root.quaternion.identity(); if (j >= 0) root.position.set(c.slots[j].x, 0.012, c.slots[j].z); else root.position.set(h.x, 0.03, h.z); }; (X.tools || (X.tools = {}))[q.id] = o;
    X.parts.push({ lv: c.lv, fresh(S) { (S.card || (S.card = {}))[q.id] = null; }, step() { if (ckHeld(o) && X.S.card[q.id] != null) { X.S.card[q.id] = null; X.changed(); } } });
  }); return C;
}
/* ---- metal plate (or anything that is hung in a solution) ---- c: x, z, w, h, t, col, lab, dip (height of the part that changes), dx, dz (place in a vessel), lv, make(root) → { ms, wet }, mass(), out() when it is put down outside.
   P.v = vessel whose liquid it touches; S.pl[name] = { c: 0…1 coat, k: colour of the coat, … } */
function ckPlate(X, name, c) {
  const root = new THREE.Group(), h = c.h || 0.06, w = c.w || 0.014, t = c.t || 0.0014, dip = c.dip || h * 0.45, base = new THREE.Color(c.col), mt = new THREE.MeshStandardMaterial({ color: c.col, metalness: 0.75, roughness: 0.38 }), wet = mt.clone(); wet.bumpMap = ckGrain(Math.max(1, w * 90), dip * 90, false); wet.bumpScale = 0; let ms;
  if (c.make) ms = c.make(root, wet, mt); else ms = [ckMesh(root, ckBox(w, h - dip, t, 0.0003), mt, 0, dip + (h - dip) / 2, 0), ckMesh(root, ckBox(w * 1.002, dip, t * 1.02, 0.0003), wet, 0, dip / 2, 0)];
  if (c.lab) { const l = csLabel(c.lab, null, Math.min(w * 0.95, 0.016), 'rgba(255,255,255,.88)'); l.position.set(0, h - 0.007, t / 2 + 0.0008); root.add(l); }
  const hit = ckMesh(root, ckBox(Math.max(w, 0.02), h, 0.014), new THREE.MeshBasicMaterial({ visible: false }), 0, h / 2, 0); hit.userData.noRest = true; ms.push(hit);
  const Q = { name, c, root, h, wet, v: null, inT: 0, lv: c.lv }; Object.defineProperty(Q, 's', { get: () => (X.S.pl || (X.S.pl = {}))[name] }); const off = v => { const m = v.rAt(0.004) * 0.8; return V3(clamp(c.dx || 0, -m, m), 0.0022, clamp(c.dz || 0, -m, m)); };
  const over = p => { let b = null, d = 0.03; for (const k in X.vs) { const v = X.vs[k]; if (!isShown(v.root) || ckHeld(v.o) || v.c.noPlate || v.bath != null) continue; const m = v.mouth(_k2), e = Math.hypot(p.x - m.x, p.z - m.z); if (e < Math.max(v.rm, 0.009) + 0.004 && e < d) { d = e; b = v; } } return b; };
  const o = Q.o = ckTool(X, 'cplate', root, ms, V3(c.x, 0.0014, c.z), c.homeQ || ckQ(-Math.PI / 2, 0, 0), { lv: c.lv, tip: V3(0, 0, 0), seg: [V3(0, h * 0.55, 0), V3(0, h, 0)], anchor: V3(0, h * 0.8, 0), pickMsg: c.msg || `${c.name}을(를) 들었어요. 용액에 담가요`, settle: () => { const v = ckInside(X, root.position) || over(root.position); if (v && !v.c.noPlate && v.bath == null) { o.free = true; animTo(o, ckLab(v.root, off(v)), new THREE.Quaternion(), 0.25); looseCheck(); tick(0.8); return; } if (c.settle && c.settle(Q)) return; if (c.mass && ckOnBalance(X, o)) { const B = Object.values(X.bal).find(q => (q.lv == null || q.lv === X.lv()) && o.anim && Math.abs(root.position.x - q.at.x) < 0.09); if (B) animTo(o, V3(B.at.x, B.top + 0.001, B.at.z + h * 0.45), o.homeQ.clone(), 0.25); return; } if (c.out) c.out(Q); root.quaternion.copy(o.homeQ); return false; } });
  if (c.mass) o.mass = () => c.mass(Q);
  o.deskPose = p => { const v = over(p); root.quaternion.identity(); if (v) root.position.copy(ckLab(v.root, off(v), _k2)); else { root.position.set(p.x, c.yAt ? c.yAt(p) : 0.05, p.z); } };
  X.parts.push({ lv: c.lv, fresh(S) { (S.pl || (S.pl = {}))[name] = { c: 0, ...(c.init || {}) }; Q.v = null; Q.inT = 0; }, step(dt) {
    const S = Q.s; if (!S) return; wet.color.copy(base); if (S.c > 0) wet.color.lerp(_kc.setHex(S.k ?? 0x7a3a22), Math.min(1, S.c)); wet.metalness = 0.75 - 0.55 * S.c * (c.matte ?? 1); wet.roughness = 0.38 + 0.5 * S.c * (c.matte ?? 1); wet.bumpScale = 5 * S.c * (c.matte ?? 1); if (o.anim && !ckHeld(o)) return;
    const p = ckLab(root, _k1.set(0, 0.001, 0), V3()), v = ckInside(X, p), on = v && v.s.ml > 0.3 && p.y < v.surf() + 0.001 ? v : null; if (on !== Q.v) { Q.v = on; Q.inT = 0; if (on) { if (ckHeld(o)) plink(0.8); if (c.enter) c.enter(on, Q); } } if (on) Q.inT += dt;
  } }); Q.top = () => ckLab(root, _k3.set(0, h + 0.0015, 0), V3()); (X.tools || (X.tools = {}))[name] = o; (X.pls || (X.pls = {}))[name] = Q; return Q;
}
/* ---- gas in a box with a piston that is moved by hand ---- c: x, z, w, hm (highest gas column), lo (lowest), y0, get() → height of the gas (m), set(h, first), can(), done(), lv, types, max, msg, col */
function ckPiston(X, P, c) {
  const w = c.w || 0.085, y0 = c.y0 || 0.014, g = new THREE.Group(); g.position.set(c.x, 0, c.z); P.add(g); ckMesh(g, ckBox(w + 0.022, y0, w + 0.022, 0.004), ckStd(0x3a4246, 0.6), 0, y0 / 2, 0).receiveShadow = true; blob(P, c.x, c.z, w * 1.8, w * 1.8, 0.4); for (const a of [-1, 1]) for (const b of [-1, 1]) ckMesh(g, ckCyl(0.0022, 0.0022, c.hm + 0.012, 10), M.steel, a * (w / 2 + 0.004), y0 + (c.hm + 0.012) / 2, b * (w / 2 + 0.004));
  const B = ckBoxOf(X, P, { x: c.x, y: y0 + 0.05, z: c.z, w, h: 0.1, d: w, max: c.max || 160, types: c.types, v: c.v || 0.11, lv: c.lv, tint: c.tint }), pl = new THREE.Group(); g.add(pl); const HH = c.hh || 0.036, m0 = ckMesh(pl, ckBox(w + 0.004, 0.006, w + 0.004, 0.0015), ckStd(c.col || 0x8b979d, 0.4), 0, 0.003, 0), m1 = ckMesh(pl, ckCyl(0.005, 0.005, HH, 16), M.steel, 0, 0.006 + HH / 2, 0), m2 = ckMesh(pl, ckBox(0.056, 0.012, 0.018, 0.005), ckStd(0xd9822b, 0.45), 0, 0.01 + HH, 0);
  const Q = { g, B, pl, lv: c.lv, w }; Q.o = dragPart(X, [m2, m1, m0], { root: pl, seg: [V3(-0.02, 0.01 + HH, 0), V3(0.02, 0.01 + HH, 0)], msg: c.msg || '피스톤을 잡았어요. 누르거나 당겨요', at: () => ckLab(pl, V3(0, 0.01 + HH, 0)), done: c.done, move(p, dt, first) { if (c.can && !c.can(first)) return; if (first) { recordUndo('피스톤 움직이기'); Q.dy = p.y - (y0 + c.get() + 0.01 + HH); } c.set(clamp(p.y - Q.dy - y0 - 0.01 - HH, c.lo, c.hm), first); } }); Q.o.lv = c.lv;
  Q.show = () => { const h = c.get(); pl.position.y = y0 + h; B.size(w, h, w); B.g.position.y = y0 + h / 2; }; X.parts.push({ lv: c.lv, look() { Q.show(); }, step() { Q.show(); } }); return Q;
}
/* round pressure gauge. c: x, y, z, r, max, unit, dg, get(), n (marks), ry, lab */
function ckDial(X, P, c) {
  const r = c.r || 0.024, g = new THREE.Group(); g.position.set(c.x, c.y, c.z); g.rotation.y = c.ry || 0; P.add(g); const b = ckMesh(g, ckCyl(r * 1.08, r * 1.08, 0.01, 40), M.dark, 0, 0, -0.005); b.rotation.x = Math.PI / 2; const tex = canvasTex(320, 320, () => {}), f = new THREE.Mesh(new THREE.CircleGeometry(r, 44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); f.position.z = 0.0004; g.add(f); if (c.stem) ckMesh(g, ckCyl(0.0028, 0.0028, c.stem, 12), M.steel, 0, -r - c.stem / 2, -0.005);
  let last = null; const n = c.n || 6, A = v => Math.PI * (1.25 - 1.5 * clamp(v / c.max, 0, 1)); X.parts.push({ lv: c.lv, look() { last = null; }, step(dt, now) { const v = c.get(), t = v.toFixed(c.dg ?? 2); if (t === last || now - (g.userData.t || 0) < 60) return; last = t; g.userData.t = now; const q = tex.userData.g; q.fillStyle = '#fbfcfc'; q.fillRect(0, 0, 320, 320); q.strokeStyle = q.fillStyle = '#23292c'; q.textAlign = 'center'; for (let i = 0; i <= n * 2; i++) { const a = A(c.max * i / n / 2), k = i % 2 ? 122 : 114; q.lineWidth = i % 2 ? 3 : 6; q.beginPath(); q.moveTo(160 + Math.cos(a) * k, 160 - Math.sin(a) * k); q.lineTo(160 + Math.cos(a) * 138, 160 - Math.sin(a) * 138); q.stroke(); if (i % 2 === 0) { q.font = '800 28px sans-serif'; q.fillText(String(+(c.max * i / n / 2).toFixed(1)), 160 + Math.cos(a) * 90, 170 - Math.sin(a) * 90); } } const a = A(v); q.strokeStyle = '#d0342c'; q.lineWidth = 7; q.beginPath(); q.moveTo(160 - Math.cos(a) * 18, 160 + Math.sin(a) * 18); q.lineTo(160 + Math.cos(a) * 104, 160 - Math.sin(a) * 104); q.stroke(); q.beginPath(); q.arc(160, 160, 11, 0, 7); q.fill(); q.fillStyle = '#10191d'; q.font = '800 44px sans-serif'; q.fillText(t, 160, 262); q.font = `700 24px ${FONT}`; q.fillText(c.unit || '기압', 160, 292); q.textAlign = 'left'; tex.needsUpdate = true; } }); return g;
}
/* hand pump: one push down = on(). c: x, z, col, lab, sub, lv, can() */
function ckPump(X, P, c) {
  const g = new THREE.Group(); g.position.set(c.x, 0, c.z); P.add(g); ckMesh(g, ckBox(0.05, 0.006, 0.034, 0.002), M.dark, 0, 0.003, 0); const cy = ckMesh(g, ckCyl(0.0125, 0.0125, 0.06, 28), ckStd(c.col, 0.45), 0, 0.036, 0); cy.receiveShadow = true; blob(P, c.x, c.z, 0.08, 0.06, 0.4); const h = new THREE.Group(); g.add(h); const r = ckMesh(h, ckCyl(0.0028, 0.0028, 0.06, 12), M.steel, 0, 0.045, 0), b = ckMesh(h, ckBox(0.05, 0.01, 0.013, 0.004), ckStd(0x23292c, 0.5), 0, 0.078, 0), T = 0.045; let u = 0, up = false; if (c.lab) csFlat(P, c.lab, c.sub || '손잡이를 당겼다가 눌러요', c.x, c.z + 0.036, c.lw || 0.056);
  const o = dragPart(X, [b, r], { root: h, seg: [V3(-0.018, 0.078, 0), V3(0.018, 0.078, 0)], msg: '펌프 손잡이를 잡았어요. 위로 당겼다가 아래로 눌러요', at: () => ckLab(h, V3(0, 0.078, 0)), move(p, dt, first) { if (first) { o.dy = p.y - 0.078 - u * T; up = u > 0.6; } u = clamp((p.y - o.dy - 0.078) / T, 0, 1); h.position.y = u * T; if (u > 0.75 && !up) { up = true; tick(0.7); } if (u < 0.15 && up) { up = false; if (!c.can || c.can()) { recordUndo(`${c.lab || '기체'} 넣기`); tone(420, 160, 0.16, 0.05); c.on(); } } } }); o.lv = c.lv; return { o, g };
}
