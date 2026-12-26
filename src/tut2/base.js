/* ===================================================================
   튜토리얼 2 공통 부품: 돌리는 손잡이, 화면 달린 판, 메니스커스, 눈금, 눈높이
   Everything is written on top of kit.js (src/chem) and the looks of hq.js (src/hq).
   =================================================================== */
const T2 = ['tmic', 'tcyl', 'tbur', 'tbal'], T2_NAME = { tmic: '광학 현미경', tcyl: '눈금실린더', tbur: '뷰렛', tbal: '전자저울' };
for (const k of T2) CK_NOLENS[k + 0] = CK_NOLENS[k + 1] = 1;
const T2_DYE = [0.42, 0.68, 0.95, 0.5]; // water with a little food colour, so that its surface is easy to see
const t2Next = X => { const n = T2[(T2.indexOf(X.key) + 1) % T2.length]; return { id: 'nx', label: `다음 기구: ${T2_NAME[n]}`, click: () => startExp(n, 0) }; };
const t2Mat = (c, r, o = {}) => hqFx(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...o }));
/* a wheel turned by hand. c: at (V3 in P), axis, r, h, out (which way it sticks out along its axis), col, turn(d) in radians, get/set for undoing what the opening fingers do, label */
function t2Knurl(r, h, n = 72, k = 0.022) { const g = new THREE.CylinderGeometry(r, r, h, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > r * 0.9) { const q = 1 + k * (i % 2 ? 1 : -1); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); return g; }
function t2Knob(X, P, c) {
  const g = new THREE.Group(), w = new THREE.Group(), ax = c.axis || 'x', out = c.out || 1; g.position.copy(c.at); P.add(g); g.add(w);
  const body = new THREE.Group(); w.add(body); if (ax === 'x') body.rotation.z = -Math.PI / 2 * out; if (ax === 'z') body.rotation.x = Math.PI / 2 * out; if (ax === 'y' && out < 0) body.rotation.x = Math.PI;
  const m = hqMesh(body, t2Knurl(c.r, c.h), c.mat || HM.dark), cap = hqMesh(body, new THREE.CylinderGeometry(c.r * 0.72, c.r * 0.72, 0.0006, 32), HM.steel, 0, c.h / 2 + 0.0002, 0, false), dot = hqMesh(body, new THREE.CylinderGeometry(0.0013, 0.0013, 0.0006, 12), t2Mat(0xe8e6df, 0.5), c.r * 0.84, c.h / 2 + 0.0002, 0, false); void dot;
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(c.r + 0.003, c.r + 0.003, c.h + 0.002, 16), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.noRest = true; body.add(hit);
  const s = V3(); s[ax] = c.h / 2; let cl = 0;
  const o = turnPart(X, [m, cap, hit], { root: g, axis: ax, knob: true, arm: c.arm || Math.max(0.02, c.r), rMin: 0.003, seg: [s.clone().negate(), s], c: () => ckLab(g, V3()), msg: c.msg, snap: c.snap, back: c.back,
    turn(d) { recordUndo(c.undo || `${c.label} 돌리기`); const q = c.turn(d); if (q !== false) { w.rotation[ax] += d; cl += Math.abs(d); if (cl > 0.35) { cl = 0; if (o.held && o.held.source) haptic(o.held, 0.12, 8); } } }, tap: c.tap });
  t2Desk(o, ax, c.arm || Math.max(0.02, c.r), () => ckLab(g, V3())); return { g, w, o };
}
/* mouse: a wheel turns by how far the pointer is pulled, up or to the right, wherever on the wheel it was caught. The pull is handed on as a finger going round the rim. */
function t2Desk(o, ax, arm, c) {
  let p0 = null, a = 0; const k = ax === 'y' ? 1 : -1, end = o.settle; o.settle = () => { end(); p0 = null; };
  o.deskMoveFn = () => { const p = deskHold(o), n = performance.now(), dt = o.dgT ? Math.min(0.1, (n - o.dgT) / 1000) : 0.016; o.dgT = n; if (!p) return; if (!o.on || !p0) { p0 = p.clone(); a = 0; } a += k * (p.x - p0.x + p.y - p0.y) / arm; p0.copy(p); const u = Math.cos(a) * arm, v = Math.sin(a) * arm, q = c(); q.add(ax === 'y' ? V3(u, 0, -v) : ax === 'z' ? V3(u, v, 0) : V3(0, -v, u)); o.onHeld(q, dt); };
}
/* a small panel with buttons on a foot. draw(g, s): s is the screen for sbtn */
function t2Panel(X, c) {
  const T = new THREE.Group(); T.position.set(c.x, 0, c.z); T.rotation.y = c.ry || 0; X.G.add(T); const w = c.w, h = w * c.ch / c.cw, st = new THREE.Group(); st.position.set(0, h / 2 + (c.y ?? 0.035), 0); st.rotation.x = -0.2; T.add(st);
  hqMesh(T, hqSlab(w * 0.42, 0.1, 0.007, 0.012, 0.0015), HM.dark, 0, 0, -0.01); hqMesh(T, new THREE.CylinderGeometry(0.0065, 0.0065, h * 0.6 + 0.03, 20), HM.steel, 0, (h * 0.6 + 0.03) / 2, -0.022);
  const fr = hqMesh(st, new RoundedBoxGeometry(w + 0.014, h + 0.014, 0.01, 3, 0.004), HM.dark, 0, 0, -0.0058); fr.userData.noRest = false; const face = new THREE.Group(); st.add(face);
  const s = makeSubScreen(c.cw, c.ch, w, h, face, (g, q) => { g.fillStyle = '#10191d'; g.fillRect(0, 0, c.cw, c.ch); c.draw(g, q); }, () => EXP === X); s.st = st; let k = null, t = 0;
  X.parts.push({ look() { s.dirty = true; }, step(dt, now) { if (!c.key || now - t < (c.ms || 120)) return; t = now; const n = c.key(); if (n !== k) { k = n; s.dirty = true; } } }); return s;
}
/* where the wearer's eye is against a level in the lab: degrees above it */
function t2Eye(p) { const d = Math.hypot(camLab.x - p.x, camLab.z - p.z), y = camLab.y - p.y; return { deg: Math.atan2(y, Math.max(d, 0.02)) * 57.3, tan: y / Math.max(d, 0.02), up: y }; }
/* the surface of water in a narrow glass: it climbs the wall over a few millimetres (capillary length 2.7 mm). The lowest point is where the volume is read. */
function t2Meniscus(X, v, c = {}) {
  const R = v.c.r * 0.985, rise = c.rise || Math.min(0.0024, R * 0.36), a = c.a || Math.min(0.0024, R * 0.42), nr = 14, nk = 56, P = [], I = [], z = r => rise * (Math.exp(-(R - r) / a) - Math.exp(-R / a)) / (1 - Math.exp(-R / a));
  for (let j = 0; j <= nr; j++) for (let k = 0; k <= nk; k++) { const r = R * Math.sqrt(j / nr), t = k / nk * Math.PI * 2; P.push(Math.cos(t) * r, z(r), Math.sin(t) * r); }
  for (let j = 0; j < nr; j++) for (let k = 0; k < nk; k++) { const p = j * (nk + 1) + k, q = p + nk + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  /* seen nearly edge-on the curved surface mirrors the dark part of the room: the dark line one looks for */
  const look = (m, key, k) => hqFx(m, { key, frag: f => f.replace('#include <opaque_fragment>', `{ float fz = 1.0 - abs( dot( normalize( vViewPosition ), normal ) ); float e = smoothstep( 0.4, 0.96, fz ); vec3 sp = totalSpecular; float a = clamp( ${k[0]} + ${k[1]} * e + max( sp.r, max( sp.g, sp.b ) ) * 0.8, 0.0, 0.96 ); outgoingLight = mix( diffuseColor.rgb * 0.8, diffuseColor.rgb * vec3( 0.05, 0.1, 0.2 ), e ) + sp * 0.8; diffuseColor.a = a; }\n#include <opaque_fragment>`) });
  const mat = look(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(...T2_DYE.slice(0, 3)), roughness: 0.03, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 't2men', ['0.16', '0.8']), top = new THREE.Mesh(g, mat);
  /* the water between the lowest point and the wall */
  const wall = new THREE.CylinderGeometry(R, R, rise, nk, 1, true); wall.translate(0, rise / 2, 0); const ring = new THREE.Mesh(wall, look(new THREE.MeshPhysicalMaterial({ color: mat.color, roughness: 0.03, transparent: true, depthWrite: false }), 't2rim', ['0.3', '0.3']));
  const G = new THREE.Group(); G.add(ring, top); top.renderOrder = 4; ring.renderOrder = 3; for (const m of [top, ring]) { m.userData.noRest = true; } v.root.add(G); v.men = G;
  X.parts.push({ step() { const s = v.s; if (!s) return; const up = ckTiltUp(v.root), k = s.ml > 0.3 ? clamp((up - 0.985) / 0.01, 0, 1) * clamp(1 - Math.abs(v.sx || 0) * 8 - Math.abs(v.sz || 0) * 8, 0, 1) : 0; G.visible = k > 0.02; if (G.visible) { G.position.y = v.hOf(s.ml); G.scale.y = k; } } });
  v.menAt = (o = V3()) => ckLab(v.root, _k3.set(0, v.hOf(v.s.ml), 0), o); return G;
}
/* a printed scale round the front of the glass. c: max, minor, mid, big (mL), down (0 at the top), num(ml) */
function t2Scale(X, v, c) {
  const h0 = v.hOf(c.lo || 0), h1 = v.hOf(c.max), pad = 0.004, H = h1 - h0 + pad * 2, C = 4096, W = 512, px = C / H, rad = v.c.r + 0.0009, w = Math.min(c.w || 0.02, rad * 2.5), ang = w / rad, X0 = W * 0.06;
  const t = canvasTex(W, C, g => { g.clearRect(0, 0, W, C); g.fillStyle = c.col || '#f4f8f8'; const n = Math.round((c.max - (c.lo || 0)) / c.minor), lw = (c.lw || 0.00034) * px; for (let i = 0; i <= n; i++) { const ml = (c.lo || 0) + i * c.minor, y = C - (v.hOf(ml) - h0 + pad) * px, q = Math.abs(ml / c.big - Math.round(ml / c.big)) < 1e-6 ? 0.5 : Math.abs(ml / c.mid - Math.round(ml / c.mid)) < 1e-6 ? 0.37 : 0.25; g.fillRect(X0, y - lw / 2, W * q, lw); if (q === 0.5 && Math.abs(ml / c.numAt - Math.round(ml / c.numAt)) < 1e-6) { const fs = (c.fs || 0.0042) * px, sq = W / w / px; g.save(); g.translate(W * 0.6, y + fs * 0.36); g.scale(sq, 1); g.font = `700 ${fs}px ${FONT}`; g.fillText(c.num(ml), 0, 0); g.restore(); } } });
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, H, 28, 1, true, -ang / 2, ang), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.96 })); m.position.y = (h0 + h1) / 2; m.renderOrder = 7; m.userData.noRest = true; v.root.add(m); v.t2s = m; v.t2R = rad;
  X.parts.push({ step() { m.rotation.y = v.o ? v.fy || 0 : ckFace(v.root.position.x, v.root.position.z); } }); return m;
}
/* the volume the front scale seems to show from where the eye is now (mL above the true volume) */
const t2Par = v => { const e = t2Eye(v.menAt(_ks)); return { ...e, off: clamp(e.tan, -3, 3) * v.t2R * Math.PI * (v.c.r * 1000) ** 2 }; };
/* a magnified picture of what the eye sees at the surface. o: read (apparent), true, per (mL shown), minor, mid, big, down, lim */
function t2Zoom(g, x, y, w, h, o) {
  const cy = y + h * 0.5, k = h / o.per, Y = ml => cy + (o.down ? 1 : -1) * (ml - o.read) * k, tilt = clamp(Math.abs(o.tan), 0, 1.2), rise = w * 0.075;
  g.save(); rr(g, x, y, w, h, 14); g.clip(); g.fillStyle = '#dfe6e6'; g.fillRect(x, y, w, h); if (o.empty) { g.restore(); return; }
  const ry = Math.max(0.5, w * 0.36 * tilt / Math.sqrt(1 + tilt * tilt)), x0 = x + w * 0.1, x1 = x + w * 0.9, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2; g.fillStyle = '#eef4f5'; g.fillRect(x0, y, x1 - x0, h);
  /* water: up to the rim line that climbs the wall; from above the round surface opens up */
  g.fillStyle = '#7fb4ea'; g.beginPath(); g.moveTo(x0, y + h); g.lineTo(x0, cy - rise); g.quadraticCurveTo(x0 + rx * 0.16, cy, cx, cy); g.quadraticCurveTo(x1 - rx * 0.16, cy, x1, cy - rise); g.lineTo(x1, y + h); g.closePath(); g.fill();
  if (tilt > 0.05) { g.fillStyle = 'rgba(150,200,245,.95)'; g.beginPath(); g.ellipse(cx, cy - (o.tan > 0 ? 0 : 0), rx, ry, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,60,110,.55)'; g.lineWidth = 3; g.stroke(); }
  g.strokeStyle = '#17335c'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, cy - rise); g.quadraticCurveTo(x0 + rx * 0.16, cy, cx, cy); g.quadraticCurveTo(x1 - rx * 0.16, cy, x1, cy - rise); g.stroke();
  g.strokeStyle = '#8fa3a8'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0, y + h); g.moveTo(x1, y); g.lineTo(x1, y + h); g.stroke();
  g.fillStyle = '#14242b'; const a = Math.floor((o.read - o.per / 2) / o.minor) - 1, b = Math.ceil((o.read + o.per / 2) / o.minor) + 1; for (let i = a; i <= b; i++) { const ml = i * o.minor; if (ml < -1e-6 || ml > o.lim + 1e-6) continue; const big = Math.abs(ml / o.big - Math.round(ml / o.big)) < 1e-6, mid = Math.abs(ml / o.mid - Math.round(ml / o.mid)) < 1e-6, yy = Y(ml); g.fillRect(x0 + 8, yy - 2, (x1 - x0) * (big ? 0.5 : mid ? 0.38 : 0.26), 4); if (big || o.all) { g.font = `800 ${o.fs || 34}px ${FONT}`; g.textAlign = 'left'; g.fillText(o.num(ml), x0 + (x1 - x0) * 0.56, yy + 12); } }
  g.restore(); g.textAlign = 'left';
}
/* how high the eye is against the surface */
function t2Gauge(g, x, y, w, e, ok) {
  const s = Math.abs(e.deg) <= ok, cm = Math.round(Math.abs(e.up) * 100); g.fillStyle = s ? '#0f5a48' : '#5a3a12'; rr(g, x, y, w, 84, 14); g.fill(); g.fillStyle = '#fff'; g.font = `800 30px ${FONT}`; const t = s ? '눈높이가 맞아요' : e.deg > 0 ? `눈이 액체 면보다 ${cm} cm 높아요` : `눈이 액체 면보다 ${cm} cm 낮아요`; fitFont(g, t, 800, 30, w - 36); g.fillText(t, x + 18, y + 38); g.fillStyle = 'rgba(255,255,255,.8)'; const u = s ? '지금 읽으면 정확해요' : e.deg > 0 ? `${Math.round(e.deg)}° 내려다보고 있어요` : `${Math.round(-e.deg)}° 올려다보고 있어요`; g.font = `600 24px ${FONT}`; g.fillText(u, x + 18, y + 70);
}
/* number typed with four keys */
function t2Pad(s, g, x, y, w, val, dg, steps, set) {
  const bw = (w - 30) / 4; g.fillStyle = '#fff'; rr(g, x, y, w, 92, 14); g.fill(); g.fillStyle = '#10201b'; g.font = `900 62px ${FONT}`; g.textAlign = 'center'; g.fillText(`${val.toFixed(dg)} mL`, x + w / 2, y + 68); g.textAlign = 'left';
  steps.forEach((d, i) => sbtn(s, g, 'pd' + i, x + i * (bw + 10), y + 106, bw, 78, `${d > 0 ? '+' : '−'}${Math.abs(d)}`, { size: 30, click: () => { set(+(val + d).toFixed(dg)); markScreens(); } }));
}
const t2Head = (g, a, b, W) => { g.fillStyle = '#fff'; fitFont(g, a, 800, 40, W - 60); g.fillText(a, 30, 58); g.fillStyle = '#9fd8c8'; fitFont(g, b, 600, 27, W - 60); g.fillText(b, 30, 100); };
