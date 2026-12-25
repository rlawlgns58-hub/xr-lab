/* 실험 노트: 모든 실험실이 함께 쓰는 파일
   - 실험 전 예상(결론 빈칸을 미리 골라 보기), 손에 드는 사진기, 과정 기록, 기록한 순간으로 돌아가기, 보고서(QR)
   - 입자 돋보기: EXP.lens가 있는 실험에서 그릇 속 이온과 분자를 실제 비율로 보여 준다
   - 정리(관찰한 내용, 알게 된 점)와 제출: send.js가 선생님의 구글 기록함으로 보낸다
   Photos stay in this browser (IndexedDB) and the report address carries everything else after '#'. Only [제출] sends anything, and only to the
   record box this device was connected to (connect.html). The student name never leaves the page. */
import { thinkOf } from './think.js?v=cf524631';
import './send.js?v=c862da1b';
const SEND = window.LABSEND;
const DB = 'xrlab-note', ST = 'notes', KEEP = 60, MAXE = 8;
export function noteDb() {
  return new Promise((ok, no) => { try { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST, { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); } catch (e) { no(e); } });
}
const dbDo = (mode, fn) => noteDb().then(d => new Promise((ok, no) => { const t = d.transaction(ST, mode), r = fn(t.objectStore(ST)); t.oncomplete = () => { d.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }));
export const noteGet = id => dbDo('readonly', s => s.get(id));
export const noteAll = () => dbDo('readonly', s => s.getAll()).then(a => (a || []).sort((x, y) => y.at - x.at));
export const notePut = n => dbDo('readwrite', s => s.put(n));
export const noteDel = id => dbDo('readwrite', s => s.delete(id));
export const TAGS = {
  chem: ['색이 변했다', '기체가 생겼다', '앙금이 생겼다', '녹거나 사라졌다', '값이 커졌다', '값이 작아졌다', '변화가 없다', '예상과 달랐다'],
  sci: ['색이나 모양이 변했다', '위치나 방향이 변했다', '값이 커졌다', '값이 작아졌다', '빨라졌다', '느려졌다', '변화가 없다', '예상과 달랐다']
};
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const str = v => String(v == null ? '' : v);

export function initNote(E) {
  const { THREE, V3, scene, labRoot, labInv, renderer, screens, M, FONT, rr, sbtn, fitFont, wrapText, checkMark, canvasTex, log, tone, tick, clamp, RoundedBoxGeometry, inputs, allGrabs, animTo, restFree, isShown, own } = E;
  const xr = () => renderer.xr.isPresenting, UP = V3(0, 1, 0), tags = TAGS[E.kind] || TAGS.sci;
  const N = { open: false, page: 'pre', sel: -1, cls: '', grp: '', picks: [], grabs: [], cur: null, scr: null, edit: null, showQr: false, roster: SEND.cached(), rep: { qr: null, busy: false, err: '', info: null, n: 0 } };
  try { const s = JSON.parse(localStorage.getItem('xrlab.class') || '{}'); N.cls = str(s.c); N.grp = str(s.g); } catch (e) { /* storage off */ }
  const saveClass = () => { try { localStorage.setItem('xrlab.class', JSON.stringify({ c: N.cls, g: N.grp })); } catch (e) { /* storage off */ } };

  /* ================= one note per run ================= */
  const newId = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return a[0].toString(36).padStart(7, '0').slice(-6) + a[1].toString(36).padStart(7, '0').slice(-4); };
  N.fresh = () => { N.cur = { id: newId(), key: E.EXP.key, lv: E.state.level, t0: performance.now(), pre: {}, ents: [], done: [], order: {}, obs: '', learn: '', sent: null }; N.sel = -1; N.edit = null; };
  N.start = () => { N.close(); N.fresh(); if (N.sub.st !== 'busy') N.sub = { st: '', msg: '' }; N.page = 'pre'; for (const o of N.grabs) { o.held = null; o.anim = null; o.free = false; o.latch = null; o.root.position.copy(o.homeP); o.root.quaternion.copy(o.homeQ); } lens.root.visible = !!E.EXP.lens; lens.label(null); };
  const secs = () => (performance.now() - N.cur.t0) / 1000;
  /* the first blank of up to three conclusion lines, answered before the experiment without being told whether it is right */
  N.questions = () => E.conclOf(E.EXP).map(l => { const p = l.find(q => typeof q !== 'string'); if (!p) return null; let seen = false; return { k: p.k, ans: p.ans, opts: p.opts, line: l.map(q => typeof q === 'string' ? q : q === p && !seen ? (seen = true, '\u0001') : '( ? )').join('') }; }).filter(Boolean).filter(q => q.opts.length < 5).slice(0, 3); // a blank with many numbers is a result to work out, not a guess
  let saveT = 0; const touch = () => { saveT = performance.now() + 1200; if (N.scr) N.scr.dirty = true; };
  async function save() {
    const c = N.cur; if (E.mini || !c || !(c.ents.length || Object.keys(c.pre).length || c.done.length || c.obs || c.learn)) return;
    try {
      const old = await noteGet(c.id).catch(() => null), n = { id: c.id, at: Date.now(), name: E.EXP.name, lv: E.lvName(c.key, c.lv), data: N.data(0), pics: await Promise.all(c.ents.map(e => e.blob || (e.blob = new Promise(r => e.cv ? e.cv.toBlob(r, 'image/jpeg', 0.86) : r(null))))) };
      const G = N.graphPic(); if (G) { n.gt = G.title; n.gpic = await new Promise(r => G.c.toBlob(r, 'image/png')); } if (N.cur !== c) return;
      if (old && old.memo) n.memo = old.memo; if (old && old.saved) n.saved = old.saved; await notePut(n); const a = await noteAll(); for (const o of a.slice(KEEP)) await noteDel(o.id);
    } catch (e) { /* storage off or full: the QR report still works */ }
  }

  /* ================= photographs ================= */
  const handsOf = () => inputs.filter(st => st.holding === phone.o).flatMap(st => [st.grip, st.viz && st.viz.g, st.hand, st.ray, st.cursor]).filter(Boolean); // the hand that holds the camera is behind the lens
  const mkRT = (w, h, s) => { const t = new THREE.WebGLRenderTarget(w, h, { samples: s, type: THREE.UnsignedByteType, format: THREE.RGBAFormat }); t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'; t.texture.generateMipmaps = false; t.isXRRenderTarget = true; return t; }; // same colours and shaders as the main picture
  let rtBig = null, rtSee = null; const cam = new THREE.PerspectiveCamera(50, 4 / 3, 0.01, 60); scene.add(cam);
  function shootTo(rt, hide) {
    const on = renderer.xr.enabled, was = renderer.getRenderTarget(), vis = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
    renderer.xr.enabled = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(was); renderer.xr.enabled = on; hide.forEach((o, i) => { o.visible = vis[i]; });
  }
  const eyeCam = () => { const c = xr() ? renderer.xr.getCamera() : E.camera; c.getWorldPosition(cam.position); c.getWorldQuaternion(cam.quaternion); cam.fov = xr() ? 58 : clamp(E.camera.fov * 0.92, 30, 60); };
  const toolCam = () => { const r = phone.root; r.updateMatrixWorld(true); cam.position.setFromMatrixPosition(r.matrixWorld); cam.quaternion.setFromRotationMatrix(_m.extractRotation(r.matrixWorld)); cam.position.add(_a.set(0, 0, -0.012).applyQuaternion(cam.quaternion)); cam.fov = 42; };
  const _m = new THREE.Matrix4(), _a = V3(), _b = V3(), _c = V3(), _q = new THREE.Quaternion();
  const aimed = p => { const c = xr() ? renderer.xr.getCamera() : E.camera; return _c.copy(p).applyMatrix4(labRoot.matrixWorld).sub(c.getWorldPosition(_a)).normalize().dot(_b.set(0, 0, -1).applyQuaternion(c.getWorldQuaternion(_q))) > 0.82; };
  N.want = null; // a picture is taken inside the frame loop, never between frames
  N.shoot = (by = 'eye') => { if (!E.EXP || N.want) return; if (N.cur.ents.length >= MAXE && E.mini) N.cur.ents.shift(); if (N.cur.ents.length >= MAXE) { log(`사진은 ${MAXE}장까지 남길 수 있어요. 실험 노트의 [과정]에서 필요 없는 사진을 지워요`, true); N.go('proc'); return; } N.want = by; };
  function takeNow(by) {
    if (!rtBig) rtBig = mkRT(800, 600, 4); (by === 'tool' ? toolCam : eyeCam)(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const hide = [phone.root, ...(by === 'tool' ? handsOf() : []), ...(N.scr ? [N.scr.group] : [])]; if (by !== 'tool' && lens.root.visible && !lens.o.latch && !lens.o.held) hide.push(lens.root); shootTo(rtBig, hide);
    const c = N.cur, e = { t: secs(), txt: str(E.EXP.readingText()), tags: [], cv: document.createElement('canvas'), snap: E.EXP.snapshot(), lens: lens.said() }; e.cv.width = 800; e.cv.height = 600; c.ents.push(e); N.sel = c.ents.length - 1;
    const buf = new Uint8Array(800 * 600 * 4), put = () => { const g = e.cv.getContext('2d'), im = g.createImageData(800, 600), W = 3200; for (let y = 0; y < 600; y++) im.data.set(buf.subarray((599 - y) * W, (600 - y) * W), y * W); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); touch(); };
    renderer.readRenderTargetPixelsAsync(rtBig, 0, 0, 800, 600, buf).then(put, () => { try { renderer.readRenderTargetPixels(rtBig, 0, 0, 800, 600, buf); put(); } catch (x) { console.error('photo', x); } });
    tone(2400, 1500, 0.04, 0.06, 'square'); tone(1300, 900, 0.05, 0.05, 'square', 0.06); phone.flash = 1; log(E.mini ? '찰칵! 사진을 찍었어요' : `사진 ${c.ents.length}을 찍었어요. ${mmss(e.t)}, ${e.txt}`, true); touch(); if (E.onShot) E.onShot(by);
  }

  /* ---- the camera: held like a phone, its screen shows what it sees. A finger of the other hand presses the big red button;
     let go anywhere, it stays there in the air, so one hand is enough ---- */
  const tray = new THREE.Group(); labRoot.add(tray); const P0 = E.trayAt || V3(0.475, 0, 0.16); tray.position.copy(P0);
  const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r), std = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  { const b = new THREE.Mesh(rbox(0.17, 0.006, 0.05, 0.0025), std(0x2a3337, 0.75)); b.position.y = 0.003; b.receiveShadow = b.castShadow = true; tray.add(b); }
  const phone = { root: new THREE.Group(), flash: 0, seeT: 0 }; {
    const r = phone.root, body = new THREE.Mesh(rbox(0.092, 0.112, 0.009, 0.004), std(0x1d2428, 0.45, 0.2)); body.position.y = -0.019; body.castShadow = true; r.add(body);
    for (const s of [-1, 1]) { const g = new THREE.Mesh(rbox(0.006, 0.05, 0.012, 0.0025), std(0x4a5960, 0.8)); g.position.set(s * 0.045, -0.049, 0); r.add(g); } // rubber grips: held by an edge, so the hand never covers the picture
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.005, 32), std(0x10161a, 0.35, 0.5)); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0, -0.0062); r.add(ring); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 28), std(0x25405a, 0.08, 0.6)); gl.rotation.y = Math.PI; gl.position.set(0, 0, -0.0088); r.add(gl);
    phone.plate = canvasTex(688, 296, () => {}); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.037), new THREE.MeshBasicMaterial({ map: phone.plate, toneMapped: false })); pl.position.set(0, -0.0535, 0.0047); pl.userData.noRest = true; pl.userData.magDone = true; r.add(pl);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.003, 48), std(0xf4f6f6, 0.4)); rim.rotation.x = Math.PI / 2; rim.position.set(0, -0.0535, 0.0055); r.add(rim);
    const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.014, 0.006, 48), std(0xe03a2a, 0.45)); bt.rotation.x = Math.PI / 2; bt.position.set(0, -0.0535, 0.0085); r.add(bt); phone.btn = bt;
    phone.hit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.037, 0.007), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); phone.hit.position.set(0, -0.0535, 0.0085); phone.hit.userData.noRest = true; r.add(phone.hit); // larger than the cap: a fingertip need not be exact
    phone.idle = canvasTex(512, 384, g => { g.fillStyle = '#0f1a1e'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#e8f2f0'; g.lineWidth = 12; rr(g, 156, 96, 200, 140, 24); g.stroke(); g.beginPath(); g.arc(256, 168, 42, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 50px ${FONT}`; g.fillText('사진기', 256, 318); g.textAlign = 'left'; });
    phone.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: phone.idle }, live: { value: 0 }, fl: { value: 0 } }, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform sampler2D map; uniform float live, fl; varying vec2 u; void main(){ vec3 c = texture2D(map, u).rgb; if (live < .5) c = pow(c, vec3(1. / 2.2)); vec2 e = min(u, 1. - u); if (live > .5 && min(e.x * 1.33, e.y) < .012) c = vec3(1.); gl_FragColor = vec4(mix(c, vec3(1.), fl), 1.); }' });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.0645), phone.mat); sc.position.z = 0.0048; sc.userData.noRest = true; r.add(sc); phone.meshes = [body, sc];
  }
  function plate(n) {
    const g = phone.plate.userData.g; g.fillStyle = '#10181b'; g.fillRect(0, 0, 688, 296); g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = `800 66px ${FONT}`; g.fillText('촬영', 116, 170);
    g.fillText(E.mini ? `${n}장` : `${n}/${MAXE}`, 572, 170); g.textAlign = 'left'; phone.plate.needsUpdate = true;
  }
  const tool = (kind, root, meshes, home, extra) => {
    const o = { kind, root, held: null, desk: false, deskMode: 'carry', anim: null, tip: V3(), seg: [V3(-0.03, 0, 0), V3(0.03, 0, 0)], anchor: V3(), homeP: home.clone().add(P0), homeQ: new THREE.Quaternion(), smoothed: false, stand: true, free: false, isNote: true };
    Object.defineProperties(o, Object.getOwnPropertyDescriptors(extra)); own(o, meshes, N.picks); root.position.copy(o.homeP); labRoot.add(root); N.grabs.push(o); allGrabs.push(o); return o;
  };
  phone.o = tool('ncam', phone.root, phone.meshes, V3(-0.034, 0.0815, 0), {
    name: '사진기', noMid: true, latch: null, seg: [V3(-0.042, -0.03, 0), V3(0.042, -0.03, 0)], anchor: V3(0.056, -0.078, 0), get onClick() { return xr() ? undefined : () => N.shoot('eye'); }, onSqueeze(on) { if (on) N.shoot('tool'); },
    gripQ: p => { const o = phone.o; o.anchor.x = o.held && o.held.source && o.held.source.handedness === 'left' ? -0.056 : 0.056; return faceQ(p, phone.q0 = new THREE.Quaternion()); },
    settle() { const o = phone.o; if (!xr() || o.root.position.distanceTo(o.homeP) < 0.1) { goHome(o); return; } o.anim = null; o.latch = true; o.free = true; log('사진기가 그 자리에 떠 있어요. 검지로 빨간 단추를 누르면 찍혀요', true); }
  });
  own({ kind: 'nshut', root: phone.btn, onClick: () => N.shoot(xr() ? 'tool' : 'eye') }, [phone.hit], N.picks);
  /* in the hand the camera looks where the wearer looks through it. Turning the wrist further than that aims it by hand; it never rolls */
  const _pq = new THREE.Quaternion(), _pi = new THREE.Quaternion(), _pd = V3();
  function phoneStep(now) {
    const o = phone.o, r = phone.root, nE = N.cur.ents.length; if (phone.nE !== nE) { phone.nE = nE; plate(nE); }
    if (o.held !== phone.was) { phone.was = o.held; if (o.held) log(o.held.isHand ? '사진기를 들었어요. 다른 손 검지로 빨간 단추를 누르면 찍혀요' : '사진기를 들었어요. 든 손의 다른 단추를 누르면 찍혀요', true); }
    if (o.held) {
      o.latch = null; if (!o.flyIn) {
        _pi.copy(phone.q0).invert().premultiply(r.quaternion); const a = 2 * Math.acos(Math.min(1, Math.abs(_pi.w))), free = o.held.isHand ? 0.6 : 0.2; // how far the wrist has turned since it was taken
        faceQ(r.position, r.quaternion); if (a > free) r.quaternion.premultiply(_pq.identity().slerp(_pi, (a - free) / a));
        _pd.set(0, 0, 1).applyQuaternion(r.quaternion); if (Math.abs(_pd.y) < 0.97) r.quaternion.setFromRotationMatrix(_m.lookAt(_pd, _a.set(0, 0, 0), UP));
      }
    } else if (!o.free) o.latch = null;
    const live = !!(o.held || o.latch), wait = o.held ? 80 : aimed(r.position) ? 160 : 1e9;
    if (live && now - phone.seeT > wait) { phone.seeT = now; see(); } phone.mat.uniforms.live.value = live && rtSee ? 1 : 0; phone.mat.uniforms.map.value = live && rtSee ? rtSee.texture : phone.idle;
  }
  function see() { if (!rtSee) rtSee = mkRT(480, 360, 0); toolCam(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); shootTo(rtSee, [phone.root, ...handsOf()]); }

  /* ================= 입자 돋보기: a window into the liquid behind it ================= */
  const lens = { root: new THREE.Group(), R: 0.043, set: '', list: [], P: [], tgt: null, info: null }; {
    const r = lens.root, rim = new THREE.Mesh(new THREE.TorusGeometry(lens.R + 0.0022, 0.0032, 16, 64), std(0xe9b949, 0.3, 0.75)); rim.castShadow = true; r.add(rim);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0062, 0.052, 20), std(0x2c3a40, 0.55)); hd.position.y = -lens.R - 0.03; hd.castShadow = true; r.add(hd); lens.rim = rim; lens.hd = hd;
    const hit = new THREE.Mesh(new THREE.CircleGeometry(lens.R, 40), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.userData.noRest = true; r.add(hit); lens.meshes = [rim, hd, hit];
    lens.disc = new THREE.Mesh(new THREE.CircleGeometry(lens.R, 64), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(0.1, 0.2, 0.26) }, on: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; uniform float on; varying vec2 u; void main(){ float r = length(u); vec3 k = mix(c * 1.35, c * .55, r * r); k += vec3(.1) * smoothstep(.9, 1., r); gl_FragColor = vec4(mix(vec3(.75, .88, .9), k, on), mix(.16, .96, on)); }' }));
    lens.disc.renderOrder = 20; lens.disc.userData.noRest = true; r.add(lens.disc);
    /* every ball is drawn where the wearer's sight line through the ring meets it, so each eye sees real depth and nothing spills over the rim */
    lens.atlas = canvasTex(1024, 1024, () => {}); const CAP = 96, geo = new THREE.PlaneGeometry(1, 1), at = lens.at = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), ps = lens.ps = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); at.setUsage(THREE.DynamicDrawUsage); ps.setUsage(THREE.DynamicDrawUsage);
    const ig = new THREE.InstancedBufferGeometry(); ig.index = geo.index; ig.setAttribute('position', geo.attributes.position); ig.setAttribute('uv', geo.attributes.uv); ig.setAttribute('ps', ps); ig.setAttribute('at', at); ig.instanceCount = 0; lens.geo = ig; lens.CAP = CAP;
    lens.balls = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: { map: { value: lens.atlas }, R: { value: lens.R } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec4 ps; attribute vec4 at; varying vec2 u; varying vec2 q; varying float a; void main(){ vec3 e = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vec2 o = position.xy * ps.w; float s = sin(at.w), c = cos(at.w); vec3 p = vec3(ps.xy + vec2(o.x * c - o.y * s, o.x * s + o.y * c), ps.z); float t = e.z / max(1e-4, e.z - p.z); q = e.xy + (p.xy - e.xy) * t; u = at.xy + uv * .25; a = at.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 0.0002, 1.); }',
      fragmentShader: 'uniform sampler2D map; uniform float R; varying vec2 u; varying vec2 q; varying float a; void main(){ float r = length(q); float k = 1. - smoothstep(R * .985, R, r); if (k <= 0.) discard; vec4 c = texture2D(map, u); gl_FragColor = vec4(pow(max(c.rgb, 0.), vec3(1. / 2.2)), c.a * a * k); }' }));
    lens.balls.frustumCulled = false; lens.balls.renderOrder = 21; lens.balls.userData.noRest = true; r.add(lens.balls);
    lens.tag = canvasTex(760, 250, () => {}); lens.tagM = new THREE.Mesh(new THREE.PlaneGeometry(0.114, 0.0375), new THREE.MeshBasicMaterial({ map: lens.tag, transparent: true, toneMapped: false, depthWrite: false })); lens.tagM.position.set(0, lens.R + 0.026, 0.001); lens.tagM.renderOrder = 22; lens.tagM.userData.noRest = true; lens.tagM.userData.magCopy = true; r.add(lens.tagM);
    lens.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(), V3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: 0xe9b949, transparent: true, opacity: 0.85 })); lens.line.visible = false; lens.line.frustumCulled = false; labRoot.add(lens.line);
  }
  const ATOM = { H: ['#f4f6f8', 0.62], O: ['#e23b32', 1], C: ['#4a5055', 1.02], N: ['#3b62e0', 1], S: ['#e8c62e', 1.2], Cl: ['#35b34a', 1.2], Na: ['#f0a52a', 1.02], Ca: ['#8d99a6', 1.25], K: ['#9a63d8', 1.3], Mg: ['#58c7a2', 0.95], Zn: ['#8fa3bd', 1], Cu: ['#2f86e8', 1], Fe: ['#7fb069', 1], Ag: ['#c7ced6', 1.2], Cr: ['#f1a13a', 1.1], Co: ['#d8579a', 1.1], I: ['#7a3fb0', 1.4], Mn: ['#8c5ca8', 1.1], P: ['#f08a2c', 1.15], X: ['#8fb7c9', 1.2], B: ['#3f7bd9', 2.2] };
  const flip = a => a.map(([e, x, y]) => [e, -x, y]);
  const G = { w: [['O', 0, 0.2], ['H', -0.78, -0.45], ['H', 0.78, -0.45]], so4: [['O', -0.95, 0.75], ['O', 0.95, 0.75], ['S', 0, 0], ['O', -0.8, -0.95], ['O', 0.8, -0.95]], ac: [['H', -2, 0.75], ['H', -2, -0.75], ['C', -1.15, 0], ['C', 0.25, 0], ['O', 1, 1], ['O', 1, -1]] };
  /* species: [formula, atoms or a big ball, name]. One picture per species; the formula is written on it */
  const SP = N.SP = {
    H2O: ['H₂O', G.w, '물'], H: ['H⁺', [['H', 0, 0, 1.25]], '수소 이온'], OH: ['OH⁻', [['O', -0.3, 0], ['H', 0.75, 0.25]], '수산화 이온'], Na: ['Na⁺', [['Na', 0, 0, 1.25]], '나트륨 이온'], K: ['K⁺', [['K', 0, 0, 1.1]], '칼륨 이온'], Cl: ['Cl⁻', [['Cl', 0, 0, 1.25]], '염화 이온'], Ca: ['Ca²⁺', [['Ca', 0, 0, 1.1]], '칼슘 이온'], Mg: ['Mg²⁺', [['Mg', 0, 0, 1.15]], '마그네슘 이온'], Zn: ['Zn²⁺', [['Zn', 0, 0, 1.15]], '아연 이온'], Cu: ['Cu²⁺', [['Cu', 0, 0, 1.2]], '구리 이온'], Fe: ['Fe²⁺', [['Fe', 0, 0, 1.2]], '철 이온'], Ag: ['Ag⁺', [['Ag', 0, 0, 1.15]], '은 이온'],
    SO4: ['SO₄²⁻', G.so4, '황산 이온'], NO3: ['NO₃⁻', [['O', 0, 1.05], ['O', -0.95, -0.6], ['O', 0.95, -0.6], ['N', 0, 0]], '질산 이온'], HA: ['CH₃COOH', [...G.ac, ['H', 1.9, -1.3]], '아세트산'], A: ['CH₃COO⁻', G.ac, '아세트산 이온'], NH3: ['NH₃', [['H', -0.85, -0.55], ['H', 0.85, -0.55], ['H', 0, -0.95], ['N', 0, 0.1]], '암모니아'], NH4: ['NH₄⁺', [['H', -0.95, -0.4], ['H', 0.95, -0.4], ['H', 0, 1.05], ['N', 0, 0], ['H', 0.1, -0.9]], '암모늄 이온'], CN: ['CN⁻', [['C', -0.6, 0], ['N', 0.6, 0]], '사이안화 이온'], HCN: ['HCN', [['H', -1.6, 0], ['C', -0.6, 0], ['N', 0.65, 0]], '사이안화 수소'],
    EtOH: ['C₂H₅OH', [['H', -1.9, 0.6], ['H', -1.6, -0.9], ['C', -1.1, 0], ['C', 0.2, 0.35], ['H', 0.3, 1.3], ['O', 1.15, -0.45], ['H', 1.95, -0.05]], '에탄올'], Glc: ['포도당', [['O', 0, 1.25], ['C', 1.05, 0.65], ['C', 1.05, -0.6], ['C', 0, -1.15], ['C', -1.05, -0.6], ['C', -1.05, 0.65], ['O', 1.95, -1.05], ['O', -1.95, -1.05], ['O', 0, -2], ['O', -1.95, 1.05]], '포도당 분자'], Suc: ['설탕', [['O', -1.2, 0.95], ['C', -0.4, 0.45], ['C', -0.4, -0.55], ['C', -1.3, -1], ['C', -2, -0.2], ['O', 0.35, 0.1], ['C', 1.15, 0.5], ['C', 2, 0], ['C', 1.6, -0.9], ['C', 0.8, -0.9], ['O', 2.1, 1.05]], '설탕 분자'], CO2: ['CO₂', [['O', -1.15, 0], ['O', 1.15, 0], ['C', 0, 0]], '이산화 탄소'], Hex: ['C₆H₁₄', [['C', -2, 0.3], ['C', -1.2, -0.3], ['C', -0.4, 0.3], ['C', 0.4, -0.3], ['C', 1.2, 0.3], ['C', 2, -0.3]], '헥세인'], I2: ['I₂', [['I', -0.8, 0], ['I', 0.8, 0]], '아이오딘'],
    CrO4: ['CrO₄²⁻', [['O', -0.95, 0.75], ['O', 0.95, 0.75], ['Cr', 0, 0], ['O', -0.8, -0.95], ['O', 0.8, -0.95]], '크로뮴산 이온(노란색)', '#ffd84a'], Cr2O7: ['Cr₂O₇²⁻', [['O', -1.8, 0.85], ['O', -1.8, -0.85], ['Cr', -1.05, 0], ['O', 0, 0.45], ['Cr', 1.05, 0], ['O', 1.8, 0.85], ['O', 1.8, -0.85]], '다이크로뮴산 이온(주황색)', '#ff9a3a'], CoW: ['Co(H₂O)₆²⁺', [['O', 0, 1.3], ['O', 1.2, 0.55], ['O', 1.2, -0.65], ['O', 0, -1.3], ['O', -1.2, -0.65], ['O', -1.2, 0.55], ['Co', 0, 0, 1.2]], '분홍색 코발트 이온', '#f191bd'], CoCl: ['CoCl₄²⁻', [['Cl', -1.05, 0.8], ['Cl', 1.05, 0.8], ['Co', 0, 0], ['Cl', -0.95, -1], ['Cl', 0.95, -1]], '파란색 코발트 이온', '#7da5ff'],
    Cit: ['시트르산', [['C', -0.7, 0.4], ['C', 0, -0.3], ['C', 0.7, 0.4], ['O', -1.3, 1], ['O', -1.3, -0.4], ['O', 1.3, 1], ['O', 1.3, -0.4], ['O', 0, -1.2]], '레몬즙의 산'], CitA: ['시트르산 이온', [['C', -0.7, 0.4], ['C', 0, -0.3], ['C', 0.7, 0.4], ['O', -1.3, 1], ['O', -1.3, -0.4], ['O', 1.3, 1], ['O', 1.3, -0.4]], '시트르산 이온'], Soap: ['RCOO⁻', [['C', -2, 0.3], ['C', -1.2, -0.3], ['C', -0.4, 0.3], ['C', 0.4, -0.3], ['C', 1.2, 0.2], ['O', 1.9, 0.9], ['O', 1.9, -0.6]], '비누의 음이온'],
    H2O2: ['H₂O₂', [['H', -1.35, 0.7], ['O', -0.6, 0], ['O', 0.6, 0], ['H', 1.35, 0.7]], '과산화 수소'], O2: ['O₂', [['O', -0.6, 0], ['O', 0.6, 0]], '산소'], H2: ['H₂', [['H', -0.5, 0, 1.2], ['H', 0.5, 0, 1.2]], '수소'], S2O3: ['S₂O₃²⁻', [['S', 0, 1.2], ['O', -1, -0.6], ['O', 1, -0.6], ['S', 0, 0]], '싸이오황산 이온'], S: ['S', [['S', 0, 0, 1.4]], '황'], SO2: ['SO₂', [['O', -1, -0.5], ['O', 1, -0.5], ['S', 0, 0.2]], '이산화 황'], IO3: ['IO₃⁻', [['O', -1.1, -0.5], ['O', 1.1, -0.5], ['O', 0, 1.2], ['I', 0, 0]], '아이오딘산 이온'], HSO3: ['HSO₃⁻', [['O', -1.05, -0.5], ['O', 1.05, -0.5], ['O', 0, 1.1], ['S', 0, 0], ['H', 1.8, -0.1]], '아황산수소 이온'], I: ['I⁻', [['I', 0, 0, 1.1]], '아이오딘화 이온'],
    H2PO4: ['H₂PO₄⁻', [['O', -0.95, 0.75], ['O', 0.95, 0.75], ['P', 0, 0], ['O', -0.8, -0.95], ['O', 0.8, -0.95], ['H', -1.7, 1.15], ['H', 1.7, 1.15]], '인산 이수소 이온'], HPO4: ['HPO₄²⁻', [['O', -0.95, 0.75], ['O', 0.95, 0.75], ['P', 0, 0], ['O', -0.8, -0.95], ['O', 0.8, -0.95], ['H', 1.7, 1.15]], '인산 수소 이온'], Fru: ['과당', [['O', 0, 1.2], ['C', 1.1, 0.4], ['C', 0.7, -0.85], ['C', -0.7, -0.85], ['C', -1.1, 0.4], ['C', 2, 1], ['O', 1.3, -1.7], ['O', -1.3, -1.7], ['O', -2, 1]], '과당 분자'],
    AgN: ['Ag(NH₃)₂⁺', [['N', -1.35, 0], ['Ag', 0, 0], ['N', 1.35, 0], ['H', -2, 0.6], ['H', -2, -0.6], ['H', 2, 0.6], ['H', 2, -0.6]], '은 암모니아 이온'], HM: ['H₂N(CH₂)₆NH₂', [['N', -2.2, 0.2], ['C', -1.4, -0.3], ['C', -0.7, 0.3], ['C', 0, -0.3], ['C', 0.7, 0.3], ['C', 1.4, -0.3], ['N', 2.2, 0.2]], '헥사메틸렌다이아민'], AdC: ['ClCO(CH₂)₄COCl', [['Cl', -2.2, 0.2], ['C', -1.3, -0.3], ['C', -0.5, 0.3], ['C', 0.5, -0.3], ['C', 1.3, 0.3], ['Cl', 2.2, -0.2]], '염화 아디프산'], DCM: ['CH₂Cl₂', [['H', 0, 1], ['Cl', -1.1, -0.4], ['Cl', 1.1, -0.4], ['C', 0, 0]], '다이클로로메테인'], SA: ['살리실산', [['C', -0.6, 1.05], ['C', 0.6, 1.05], ['C', 1.2, 0], ['C', 0.6, -1.05], ['C', -0.6, -1.05], ['C', -1.2, 0], ['O', 1.3, 1.9], ['C', 2.1, -0.2], ['O', 2.6, 0.7]], '살리실산'], ASA: ['아스피린', [['C', -0.9, 0.95], ['C', 0.1, 0.95], ['C', 0.6, 0], ['C', 0.1, -0.95], ['C', -0.9, -0.95], ['C', -1.4, 0], ['O', 0.9, 1.7], ['C', 1.8, 1.3], ['O', 2.2, 0.4], ['C', 1.5, -0.6], ['O', 2.2, -1.2]], '아세틸 살리실산'], AcO: ['(CH₃CO)₂O', [['C', -2, -0.4], ['C', -1.1, 0.3], ['O', -1.1, 1.3], ['O', 0, -0.3], ['C', 1.1, 0.3], ['O', 1.1, 1.3], ['C', 2, -0.4]], '아세트산 무수물'], Ink: ['잉크', [['B', 0, 0]], '잉크 입자'], SA0: ['?', [['X', 0, 0]], '입자']
  };
  function lensAtlas(ids, mute) { // up to 16 pictures, redrawn only when the kinds of particles change
    const g = lens.atlas.userData.g; g.clearRect(0, 0, 1024, 1024);
    ids.forEach((id, i) => {
      const [f, at, , tint] = SP[id] || SP.SA0, cx = (i % 4) * 256 + 128, cy = Math.floor(i / 4) * 256 + 128; let m = 0; for (const [e, x, y, s = 1] of at) m = Math.max(m, Math.hypot(x, y) + ATOM[e][1] * s); const u = 112 / Math.max(m, 1.3);
      if (tint) { g.fillStyle = tint; g.globalAlpha = 0.5; g.beginPath(); g.arc(cx, cy, 122, 0, 7); g.fill(); g.globalAlpha = 1; }
      for (const [e, x, y, s = 1] of at) { const r = ATOM[e][1] * s * u, X = cx + x * u, Y = cy - y * u, gr = g.createRadialGradient(X - r * 0.35, Y - r * 0.4, r * 0.08, X, Y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.28, ATOM[e][0]); gr.addColorStop(1, shade(ATOM[e][0])); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke(); }
      if (id !== 'H2O' && !mute) { g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 74; do { g.font = `900 ${fs}px ${FONT}`; fs -= 2; } while (g.measureText(f).width > 226 && fs > 22); g.lineWidth = 11; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,20,26,.88)'; g.strokeText(f, cx, cy + 3); g.fillStyle = '#fff'; g.fillText(f, cx, cy + 3); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
    }); lens.atlas.needsUpdate = true;
  }
  const shade = h => { const n = parseInt(h.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * 0.45)).join(',')})`; };
  /* amounts → balls: shares follow the real mole ratio, the total grows with the concentration */
  const counts = info => {
    const L = info.list.filter(q => q[1] > 0), tot = L.reduce((a, q) => a + q[1], 0); if (!tot) return []; const n0 = info.n || clamp(Math.round(24 * (tot / Math.max(info.ml || 1, 0.5) / 0.1) ** 0.35), 6, 44);
    let best = null, be = 1e9; for (let n = n0; n < n0 + 5; n++) { const r = L.map(([id, q]) => ({ id, n: Math.round(q / tot * n), e: q / tot * n })), e = r.reduce((a, q) => a + Math.abs(q.e - q.n), 0) / n; if (e < be - 1e-6) { be = e; best = r; } } return best; // the total that shows the ratio most truly (1 to 1 stays 1 to 1)
  };
  lens.label = info => {
    const g = lens.tag.userData.g, W = 760, H = 250; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(14,24,28,.98)'; rr(g, 0, 0, W, H, 26); g.fill(); g.textAlign = 'center';
    if (!info) { g.fillStyle = '#ffd166'; g.font = `900 52px ${FONT}`; g.fillText('입자 돋보기', W / 2, 96); g.fillStyle = '#e8f2f0'; fitFont(g, '용액이 든 그릇 앞에 대 보세요', 600, 40, W - 50); g.fillText('용액이 든 그릇 앞에 대 보세요', W / 2, 172); }
    else { g.fillStyle = '#ffd166'; fitFont(g, info.name, 900, 46, W - 50); g.fillText(info.name, W / 2, 62); const C = info.grid ? counts({ ...info, n: 24 }) : counts(info), t = C.length ? C.filter(q => q.id !== 'H2O').map(q => info.grid ? (SP[q.id] || SP.SA0)[0] : `${(SP[q.id] || SP.SA0)[0]} ${q.n || '거의 없음'}`).join('   ') : ''; const tx = t || (info.mute ? '물 분자 H₂O' : '녹아 있는 입자가 없어요'); g.fillStyle = '#fff'; fitFont(g, tx, 800, 44, W - 40); g.fillText(tx, W / 2, 132); const nt = info.note || (info.list.length > 1 || C.length ? '개수의 비가 실제 양의 비예요. 물은 일부만 보여요' : '물 분자만 보여요'); g.fillStyle = '#b9cbd0'; fitFont(g, nt, 600, 33, W - 40); g.fillText(nt, W / 2, 200); }
    g.textAlign = 'left'; lens.tag.needsUpdate = true;
  };
  lens.said = () => lens.info && (lens.o.held || lens.o.desk || lens.o.latch) ? `${lens.info.name}: ${counts(lens.info).filter(q => q.id !== 'H2O' && q.n).map(q => `${(SP[q.id] || SP.SA0)[0]} ${q.n}`).join(', ') || '물 분자'}` : '';
  lens.o = tool('nlens', lens.root, lens.meshes, V3(0.05, 0.102, 0), {
    name: '입자 돋보기', pickMsg: '입자 돋보기를 들었어요. 용액이 든 그릇 앞에 대면 녹아 있는 입자가 보여요', seg: [V3(0, -0.08, 0), V3(0, 0.03, 0)], tip: V3(0, 0, 0), anchor: V3(0, -0.06, 0),
    settle() { const o = lens.o; if (o.latch = lens.tgt) { park(); log('돋보기가 그릇 옆에 떠 있어요. 두 손으로 실험하면서 입자를 볼 수 있어요', true); } else if (Math.hypot(o.root.position.x - o.homeP.x, o.root.position.z - o.homeP.z) < 0.14 || !xr()) goHome(o); else restFree(o, { lie: true }); },
    deskMoveFn() { const c = E.camera, r = E.mouseRay(); lens.root.position.copy(r.origin).addScaledVector(r.direction, 0.3).applyMatrix4(labInv); }
  });
  const goHome = o => { o.free = false; animTo(o, o.homeP.clone(), o.homeQ.clone(), 0.35); };
  function park() { // beside its vessel, nearer to the wearer, so that it hides nothing
    const o = lens.o, t = lens.where(o.latch); if (!t) return; const s = t.p.x > 0.12 ? -1 : 1, p = V3(t.p.x + s * (t.r + lens.R + 0.02), Math.max(t.p.y + 0.055, 0.1), t.p.z + 0.02); faceQ(p, _q); animTo(o, p, _q.clone(), 0.35); o.free = true;
  }
  const eyeLab = (out = V3()) => (xr() ? renderer.xr.getCamera() : E.camera).getWorldPosition(out).applyMatrix4(labInv);
  const faceQ = (p, q) => { _m.lookAt(eyeLab(_a), p, UP); return q.setFromRotationMatrix(_m); };
  lens.where = k => (E.EXP.lens ? E.EXP.lens() : []).find(t => t.k === k) || null;
  function lensLook() { // the vessel seen through the ring
    const L = E.EXP.lens(), e = eyeLab(_b), c = lens.root.position; if (lens.o.latch != null) return L.find(t => t.k === lens.o.latch) || (lens.o.latch = null);
    const d = _c.copy(c).sub(e), n = d.length(); d.divideScalar(n || 1); let b = null, bs = 1e9;
    for (const t of L) { const v = V3().copy(t.p).sub(e), al = v.dot(d), off = v.addScaledVector(d, -al).length(), past = al - n; if (off > t.r + 0.028 || past < -t.r - 0.03 || past > (xr() ? 0.3 : 1.2)) continue; const s = off + Math.max(0, past) * 0.15; if (s < bs) { bs = s; b = t; } } return b;
  }
  const SITE = Array.from({ length: 25 }, (_, i) => [i % 5 - 2, Math.floor(i / 5) - 2]); // a slice through a crystal: opposite charges next to each other
  const gridOf = t => { const L = t.list.filter(q => q[1] > 0).map(q => q[0]); return SITE.map(([a, b]) => L.length < 2 ? L[0] : t.list[1][1] > t.list[0][1] * 1.5 ? L[((a + b) % 3 + 3) % 3 === 0 ? 0 : 1] : L[(a + b) & 1]); };
  const rnd = () => Math.random() * 2 - 1, turns = id => id === 'H2O' || !!(lens.info && lens.info.mute), _d = V3(), _iq = new THREE.Quaternion();
  const flat = v => _d.set(v[0], v[1], v[2]).applyQuaternion(_iq); // a direction on the bench as it looks through the ring
  function lensStep(dt, now) {
    const o = lens.o, r = lens.root; if (!r.visible) { lens.line.visible = false; return; } const act = o.held || o.desk || o.latch != null; lens.rest = !act;
    if (o.held || o.desk || (o.latch != null && !o.anim)) { faceQ(r.position, _q); if (o.latch != null && !o.held) r.quaternion.slerp(_q, Math.min(1, dt * 5)); else r.quaternion.copy(_q); }
    const t = act ? lensLook() : null, was = lens.tgt; lens.tgt = t ? t.k : null; lens.info = t; if (t && lens.tgt !== was) tick(1.3);
    const D = lens.disc.material.uniforms.on; D.value += ((t ? 1 : 0) - D.value) * Math.min(1, dt * 9);
    lens.line.visible = !!t && o.latch != null && !o.held; if (lens.line.visible) { const A = lens.line.geometry.attributes.position; A.setXYZ(0, r.position.x, r.position.y - 0.02, r.position.z - 0.002); A.setXYZ(1, t.p.x, t.p.y, t.p.z); A.needsUpdate = true; }
    const ids = t ? ['H2O', ...t.list.filter(q => q[1] > 0 && q[0] !== 'H2O').map(q => q[0])].slice(0, 16) : lens.list, GR = t && t.grid ? gridOf(t) : null, C = GR ? t.list.map(q => ({ id: q[0], n: GR.filter(z => z === q[0]).length })) : t ? counts(t) : [];
    if (t) { const k = ids.join() + (t.mute ? '|' : ''); if (k !== lens.set) { lens.set = k; lens.list = ids; lensAtlas(ids, t.mute); for (const p of lens.P) if (!ids.includes(p.id)) p.die = true; } const lk = t.name + (t.note || '') + C.map(q => q.id + q.n).join(); if (lk !== lens.lk) { lens.lk = lk; lens.label(t); } } else if (lens.lk !== null) { lens.lk = null; lens.label(null); }
    const want = t ? { ...(t.dry ? {} : { H2O: 16 }), ...Object.fromEntries(C.map(q => [q.id, q.n])) } : {}, have = {}; for (const p of lens.P) if (!p.die) { have[p.id] = (have[p.id] || 0) + 1; if (have[p.id] > (want[p.id] || 0)) p.die = true; }
    for (const id in want) for (let i = have[id] || 0; i < want[id] && lens.P.length < lens.CAP; i++) lens.P.push({ id, x: rnd() * lens.R * 1.1, y: rnd() * lens.R * 1.1, z: -0.004 - Math.random() * 0.05, vx: rnd(), vy: rnd(), vz: rnd(), a: 0, r: turns(id) ? Math.random() * 6.28 : 0, w: rnd(), s: id === 'H2O' && !(t && t.mute) ? 0.0115 : 0.0185 });
    const sp = 0.03 * (t ? clamp(1 + ((t.T ?? 25) - 25) / 55, 0.35, 2.6) : 1), B = lens.R * 1.3; let n = 0, aim = null; const go = {}; _iq.copy(r.quaternion).invert(); if (t && t.pull) { flat(t.pull); aim = Math.atan2(_d.y, _d.x); } if (t && t.go) for (const id in t.go) { flat(t.go[id]); go[id] = [_d.x, _d.y]; } // pull: the way the hydrogen ends turn, go: the way an ion travels in a current
    for (const p of lens.P) { p.a += ((p.die ? 0 : p.id === 'H2O' && !(t && t.mute) ? 0.5 : 1) - p.a) * Math.min(1, dt * 5); const j = Math.sqrt(dt) * 3; p.vx += rnd() * j; p.vy += rnd() * j; p.vz += rnd() * j; const v = Math.hypot(p.vx, p.vy, p.vz) || 1; p.vx /= v; p.vy /= v; p.vz /= v; p.x += p.vx * sp * dt; p.y += p.vy * sp * dt; p.z += p.vz * sp * dt; const gv = go[p.id]; if (gv) { p.x += gv[0] * dt; p.y += gv[1] * dt; if (Math.abs(p.x) > B && p.x * gv[0] > 0) p.x = -Math.sign(p.x) * B; if (Math.abs(p.y) > B && p.y * gv[1] > 0) p.y = -Math.sign(p.y) * B; } if (turns(p.id)) { p.w += (rnd() * 3 - p.w) * Math.min(1, dt * 2); if (aim != null) { const da = Math.atan2(Math.sin(aim - p.r + (p.id === 'H2O' ? Math.PI / 2 : 0)), Math.cos(aim - p.r + (p.id === 'H2O' ? Math.PI / 2 : 0))); p.r += (da * 4 + p.w * 1.6) * dt; } else p.r += p.w * dt; } if (Math.abs(p.x) > B) { p.x = Math.sign(p.x) * B; p.vx *= -1; } if (Math.abs(p.y) > B) { p.y = Math.sign(p.y) * B; p.vy *= -1; } if (p.z > -0.003) { p.z = -0.003; p.vz *= -1; } if (p.z < -0.056) { p.z = -0.056; p.vz *= -1; } }
    lens.P = lens.P.filter(p => !p.die || p.a > 0.03);
    if (GR) { const used = new Set(); for (const p of lens.P) if (p.at != null) { if (p.die || GR[p.at] !== p.id || used.has(p.at)) p.at = null; else used.add(p.at); }
      for (const p of lens.P) { if (p.die) continue; if (p.at == null) { const i = GR.findIndex((id, j) => id === p.id && !used.has(j)); if (i < 0) continue; p.at = i; used.add(i); } const k = Math.min(1, dt * 14), a = now / 130 + p.at * 2.4; p.x += (SITE[p.at][0] * 0.0165 + Math.sin(a) * 0.0004 - p.x) * k; p.y += (SITE[p.at][1] * 0.0165 + Math.cos(a * 1.3) * 0.0004 - p.y) * k; p.z += (-0.012 - p.z) * k; } }
    for (let i = 0; !GR && i < lens.P.length; i++) for (let k = i + 1; k < lens.P.length; k++) { const p = lens.P[i], q = lens.P[k]; if (p.id === 'H2O' || q.id === 'H2O') continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) + 1e-6, need = 0.0125; if (d < need) { const f = (need - d) * 0.5 * Math.min(1, dt * 5) / d; p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f; } } // names stay readable
    lens.P.sort((p, q) => (q.id === 'H2O') - (p.id === 'H2O') || p.z - q.z);
    for (const p of lens.P) { const i = lens.list.indexOf(p.id); if (i < 0) continue; lens.ps.setXYZW(n, p.x, p.y, p.z, p.s); lens.at.setXYZW(n, (i % 4) / 4, 0.75 - Math.floor(i / 4) / 4, p.a, p.r); n++; } lens.geo.instanceCount = n; lens.balls.visible = n > 0; if (n) { lens.ps.needsUpdate = lens.at.needsUpdate = true; }
  }

  /* ================= the notebook board ================= */
  function build() {
    const s = { cw: 1500, ch: 960, w: 0.55, h: 0.352, draw, hover: null, buttons: [], dirty: true, last: 0, live: () => N.open };
    s.tex = canvasTex(s.cw, s.ch, () => {}); s.mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, toneMapped: false })); s.mesh.userData.screen = s; s.mesh.userData.magCopy = true; s.mesh.position.z = 0.0002;
    const pos = V3(0, 0.28, 0.09), gr = new THREE.Group(); gr.position.copy(pos); gr.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(V3(0, 0.48, 0.45), pos, UP));
    const back = new THREE.Mesh(new RoundedBoxGeometry(s.w + 0.016, s.h + 0.016, 0.008, 3, 0.006), M.dark); back.position.z = -0.0048; gr.add(back, s.mesh); gr.visible = false; labRoot.add(gr); s.group = gr; screens.push(s); N.scr = s; E.sharpenText();
  }
  N.go = page => { if (!E.EXP) return; if (!N.scr) build(); E.howtoClose(); E.zvClose(); N.page = page || N.page; N.edit = null; N.open = true; N.scr.group.visible = true; N.scr.dirty = true; E.repick(); E.markScreens(); if (N.page === 'rep') { N.rep.info = info(); if (qrView()) makeQr(); } if (N.page !== 'proc') loadRoster(); };
  N.close = () => { N.open = false; N.edit = null; askClose(); if (N.scr) N.scr.group.visible = false; E.repick(); E.markScreens(); };
  N.toggle = () => N.open ? N.close() : N.go(N.cur.ents.length ? 'proc' : 'pre');
  function draw(g, s) {
    const W = s.cw, H = s.ch; g.fillStyle = '#fbfaf5'; rr(g, 0, 0, W, H, 34); g.fill(); g.fillStyle = '#0e7a66'; rr(g, 0, 0, W, 104, 34); g.fill(); g.fillRect(0, 60, W, 44); g.fillStyle = '#fff'; g.font = `900 46px ${FONT}`; g.fillText('실험 노트', 40, 70);
    [['pre', '1. 예상'], ['proc', `2. 과정 ${N.cur.ents.length || ''}`], ['sum', '3. 정리'], ['rep', '4. 제출']].forEach(([id, t], i) => sbtn(s, g, 'nt-' + id, 276 + i * 246, 18, 234, 68, t, { on: N.page === id, size: 32, click: () => N.go(id) }));
    sbtn(s, g, 'nt-x', W - 210, 18, 180, 68, '닫기', { size: 32, click: N.close });
    if (N.edit) return drawKeys(g, s, W);
    (N.page === 'pre' ? drawPre : N.page === 'proc' ? drawProc : N.page === 'sum' ? drawSum : qrView() ? drawRep : drawSend)(g, s, W, H);
  }
  /* class and group: the names on the teacher's list when this device is connected, plain numbers otherwise */
  const choices = k => !SEND.link() || !N.roster.length ? null : k === 'cls' ? N.roster.map(q => q.cls) : (N.roster.find(q => q.cls === N.cls) || { grps: [] }).grps;
  const known = k => { const L = choices(k); return !!N[k] && (!L || L.includes(N[k])); };
  function shift(k, by, max) {
    const L = choices(k); if (L) { if (!L.length) return; const i = L.indexOf(N[k]); N[k] = L[i < 0 ? (by > 0 ? 0 : L.length - 1) : (i + by + L.length) % L.length]; } else { const v = (+N[k] || (by > 0 ? 0 : 1)) + by; N[k] = String(v < 1 ? max : v > max ? 1 : v); }
    if (N.sub.st !== 'busy') N.sub = { st: '', msg: '' }; saveClass(); touch();
  }
  function step(g, s, id, x, y, k, max) {
    sbtn(s, g, id + '-', x, y + 16, 80, 68, '−', { size: 40, click: () => shift(k, -1, max) }); g.fillStyle = '#fff'; rr(g, x + 90, y + 16, 120, 68, 14); g.fill(); const ok = known(k), t = ok ? N[k] : '–';
    g.fillStyle = ok ? '#13201c' : '#8b9894'; g.textAlign = 'center'; fitFont(g, t, 800, 34, 110); g.fillText(t, x + 150, y + 62); g.textAlign = 'left'; sbtn(s, g, id + '+', x + 220, y + 16, 80, 68, '+', { size: 40, click: () => shift(k, 1, max) });
  }
  async function loadRoster() { if (!SEND.link()) return; const r = await SEND.groups(); if (r.ok) N.roster = r.groups; if (N.scr) N.scr.dirty = true; }
  function drawPre(g, s, W, H) {
    const Q = N.questions(), c = N.cur; g.fillStyle = '#13201c'; g.font = `800 36px ${FONT}`; g.fillText('실험하기 전에 어떻게 될지 먼저 골라 보세요', 44, 166); g.fillStyle = '#56635f'; g.font = `500 27px ${FONT}`; g.fillText('맞았는지는 알려 주지 않아요. 실험을 마치면 보고서에 예상과 결과가 나란히 나와요.', 44, 208);
    Q.forEach((q, i) => {
      const y = 232 + i * 178, pk = c.pre[q.k]; g.fillStyle = '#eef3f1'; rr(g, 32, y, W - 64, 166, 20); g.fill(); g.fillStyle = '#13201c'; const tx = `${i + 1}. ${q.line.replace('\u0001', pk && pk.v ? `[ ${pk.v} ]` : '[　　　]')}`; fitFont(g, tx, 700, 31, W - 130); g.fillText(tx, 58, y + 54);
      const n = q.opts.length, bw = Math.min(440, (W - 116 - (n - 1) * 14) / n); q.opts.forEach((o, j) => sbtn(s, g, `np-${i}-${j}`, 58 + j * (bw + 14), y + 80, bw, 68, o, { size: 29, on: !!pk && pk.v === o, bg: '#ffffff', border: '#b9c8c3', click: () => { c.pre[q.k] = { v: o, t: secs() }; touch(); } }));
    });
    const y = 786; g.fillStyle = '#13201c'; g.font = `800 32px ${FONT}`; g.fillText('우리 반', 58, y + 60); g.fillText('모둠', 560, y + 60);
    step(g, s, 'nc', 190, y, 'cls', 20); step(g, s, 'ng', 650, y, 'grp', 12); sbtn(s, g, 'npgo', W - 440, y + 6, 400, 88, '실험 시작하기', { primary: true, size: 36, click: N.close });
    g.fillStyle = '#56635f'; g.font = `500 25px ${FONT}`; g.fillText('반과 모둠은 이 기기에 기억돼요. 이름은 쓰지 않아요.', 58, y + 130);
  }
  function drawProc(g, s, W, H) {
    const c = N.cur, tw = 214, th = 160; if (N.sel >= c.ents.length) N.sel = c.ents.length - 1;
    for (let i = 0; i < MAXE; i++) {
      const x = 32 + (i % 2) * (tw + 16), y = 126 + Math.floor(i / 2) * (th + 40), e = c.ents[i]; g.fillStyle = '#e8eeeb'; rr(g, x, y, tw, th, 14); g.fill();
      if (e) { g.save(); rr(g, x, y, tw, th, 14); g.clip(); g.drawImage(e.cv, x, y, tw, th); g.restore(); if (i === N.sel) { g.strokeStyle = '#e0752d'; g.lineWidth = 7; rr(g, x, y, tw, th, 14); g.stroke(); } g.fillStyle = '#13201c'; const t = `${i + 1}. ${mmss(e.t)}`; g.font = `700 23px ${FONT}`; g.fillText(t, x + 4, y + th + 27); s.buttons.push({ id: 'ne' + i, x, y, w: tw, h: th, click: () => { N.sel = i; s.dirty = true; } }); }
      else { g.fillStyle = '#9aa8a3'; g.font = `700 40px ${FONT}`; g.textAlign = 'center'; g.fillText(String(i + 1), x + tw / 2, y + th / 2 + 14); g.textAlign = 'left'; }
    }
    const x = 500, w = W - x - 36, e = c.ents[N.sel];
    if (!e) {
      g.fillStyle = '#13201c'; g.font = `800 38px ${FONT}`; g.fillText('실험하면서 중요한 순간을 찍어 두세요', x, 180); const L = xr() ? ['오른쪽에 있는 사진기를 집어 원하는 곳을 비춰요.', '다른 손 검지로 빨간 단추를 누르면 찍혀요.', '손을 놓으면 그 자리에 떠 있어 한 손으로도 찍어요.', '가까이 대면 색과 눈금을 크게 담을 수 있어요.'] : ['아래 [사진 찍기]를 누르면 지금 보이는 화면이 찍혀요.', '화면을 돌리거나 가까이 당긴 뒤 찍어 보세요.']; g.fillStyle = '#3d4a46'; [...L, '시각과 측정값이 함께 적혀요.', '찍은 순간으로 돌아가 다르게 해 볼 수도 있어요.'].forEach((t, i) => { g.font = `500 31px ${FONT}`; fitFont(g, t, 500, 31, w); g.fillText('· ' + t, x, 250 + i * 52); });
      sbtn(s, g, 'nshot', x, 640, 460, 100, '지금 보이는 것 찍기', { primary: true, size: 36, click: () => N.shoot('eye') }); return;
    }
    const ph = 392, pw = ph * 4 / 3; g.save(); rr(g, x, 126, pw, ph, 18); g.clip(); g.drawImage(e.cv, x, 126, pw, ph); g.restore();
    const x2 = x + pw + 26, w2 = W - 36 - x2; g.fillStyle = '#13201c'; g.font = `900 40px ${FONT}`; g.fillText(`${mmss(e.t)}에 찍음`, x2, 168); g.fillStyle = '#0b5c4c'; g.font = `800 31px ${FONT}`; let y = wrapText(g, e.txt, x2, 218, w2, 40, 3); y = typeof y === 'number' ? y : 300; if (e.lens) { g.fillStyle = '#7a5410'; g.font = `600 25px ${FONT}`; wrapText(g, e.lens, x2, Math.max(y + 12, 330), w2, 34, 2); }
    sbtn(s, g, 'nback', x2, 398, w2, 58, '이 순간으로 돌아가기', { size: 27, click: () => N.back(N.sel) }); sbtn(s, g, 'ndel', x2, 464, w2, 54, '사진 지우기', { size: 25, click: () => { c.ents.splice(N.sel, 1); touch(); } });
    g.fillStyle = '#13201c'; g.font = `800 31px ${FONT}`; g.fillText('무엇을 관찰했나요? (여러 개 고를 수 있어요)', x, 572); const bw = (w - 3 * 14) / 4; tags.forEach((t, i) => sbtn(s, g, 'ng' + i, x + (i % 4) * (bw + 14), 594 + Math.floor(i / 4) * 86, bw, 74, t, { size: 26, on: e.tags.includes(i), bg: '#fff', border: '#b9c8c3', click: () => { const k = e.tags.indexOf(i); k < 0 ? e.tags.push(i) : e.tags.splice(k, 1); touch(); } }));
    sbtn(s, g, 'nshot', x, 792, 440, 92, '지금 보이는 것 찍기', { primary: true, size: 33, click: () => N.shoot('eye') }); sbtn(s, g, 'nmemo', x + 460, 792, w - 460, 92, e.memo ? `“${e.memo.length > 13 ? e.memo.slice(0, 12) + '…' : e.memo}”` : '이 사진에 한마디 쓰기', { size: 30, bg: '#fff', border: '#b9c8c3', click: () => write(`사진 ${N.sel + 1}에서 본 것`, () => e.memo, v => { e.memo = v; }, 120) });
  }
  N.back = i => { const e = N.cur.ents[i]; if (!e) return; E.recordUndo('기록한 순간으로 돌아가기'); E.EXP.restore(e.snap); e.snap = E.EXP.snapshot(); E.repick(); N.close(); E.checkMissions(); log(`${mmss(e.t)}에 찍은 순간으로 돌아왔어요. 이번에는 다르게 해 보세요 (되돌리기로 취소)`, true); };

  /* ================= report ================= */
  N.think = () => thinkOf(E.EXP.key, E.state.level);
  N.graphPic = () => { // bars and models are drawn by the experiment itself: they travel as a picture
    const gd = E.EXP.graphData(); if (!gd || !gd.draw || (gd.pts && gd.pts.length)) return null; const c = document.createElement('canvas'); c.width = 1100; c.height = 660; const g = c.getContext('2d'), k = 2.5; g.fillStyle = '#fff'; g.fillRect(0, 0, 1100, 660); g.scale(k, k); g.translate(6, 12);
    const w = 428, h = 242, f = () => gd.draw(g, 0, 0, w, h); try { if (E.roomyText) E.roomyText(g, w, h, f); else f(); } catch (e) { console.error('graph', e); return null; } return { c, title: str(gd.title) };
  };
  function graphOf(gd, nMax) {
    if (!gd || !gd.pts || !gd.pts.length) return null;
    const X = v => Math.round(clamp((v - gd.xMin) / (gd.xMax - gd.xMin || 1), 0, 1) * 500), Y = v => Math.round(clamp((v - gd.yMin) / (gd.yMax - gd.yMin || 1), 0, 1) * 200), ok = p => Number.isFinite(p[0]) && Number.isFinite(p[1]);
    const thin = pts => { const q = pts.filter(ok); if (q.length <= nMax) return q; const o = []; for (let i = 0; i < nMax; i++) o.push(q[Math.round(i * (q.length - 1) / (nMax - 1))]); return o; };
    const tk = (lo, hi, f, d) => [0, 1, 2, 3, 4].map(i => { const v = lo + (hi - lo) * i / 4; return str(f ? f(v) : d(v)); }), src = gd.series && gd.series.length ? gd.series : [{ pts: gd.pts, color: gd.color, label: '' }];
    return [str(gd.title), str(gd.xLabel), str(gd.yLabel), tk(gd.xMin, gd.xMax, gd.xFmt, v => Math.round(v)), tk(gd.yMin, gd.yMax, gd.yFmt, v => v.toFixed(1)), src.filter(q => q.pts && q.pts.length).map(q => { const o = []; let px = 0, py = 0; for (const p of thin(q.pts)) { const x = X(p[0]), y = Y(p[1]); o.push(x - px, y - py); px = x; py = y; } return [str(q.color), str(q.label), q.dash ? 1 : 0, o]; }), gd.dots ? 1 : 0, gd.zero != null ? Y(gd.zero) : -1];
  }
  const written = cut => { // what was typed in the notebook, under the names report.html gives to its own boxes
    const c = N.cur, o = {}, sh = (t, n) => cut < 3 || t.length <= n ? t : t.slice(0, n - 1) + '…', why = [c.obs, c.learn].filter(Boolean).join('\n'); if (why) o.why = sh(why, cut > 4 ? 40 : 120);
    c.ents.forEach((e, i) => { if (e.memo && cut < 5) o['m' + i] = sh(e.memo, 24); }); return Object.keys(o).length ? o : null;
  };
  N.data = (cut = 0) => { // cut 0 = everything … 5 = shortest, for a QR code that a phone can still read from across the desk
    const X = E.EXP, c = N.cur, td = X.tableData(), ms = X.missions(), d = new Date(), nRow = [40, 24, 16, 12, 8, 6][cut], Q = N.questions();
    const concl = E.conclOf(X).map(l => l.map(p => { if (typeof p === 'string') return p; const v = X.cAns[p.k]; return [v || '', v ? (v === p.ans ? 1 : 0) : 2]; }));
    const sh = (t, n) => cut < 3 || t.length <= n ? t : t.slice(0, n - 1) + '…';
    return [1, X.key, X.name, E.lvName(X.key, E.state.level), [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()], str(X.conditionText()), E.studentName || '', ms.map((m, i) => [m.done ? 1 : 0, cut > 2 ? '' : m.t, m.done && c.done[i] ? Math.round(c.done[i]) : 0]), td.cols.map(q => q.t), td.rows.slice(0, nRow).map(r => r.map(q => q && typeof q === 'object' && q.sw ? [str(q.t), q.sw] : E.cellText(q))), Math.max(0, td.rows.length - nRow),
      graphOf(X.graphData(), [48, 32, 24, 16, 10, 8][cut]), concl, [], E.predText ? E.predText() : '', written(cut),
      c.ents.map(e => [Math.round(e.t), sh(e.txt, 26), [...e.tags], cut > 3 ? '' : sh(e.lens, 40)]), Q.filter(q => c.pre[q.k]).map(q => [cut > 4 ? '' : q.line, c.pre[q.k].v, X.cAns[q.k] || '']), c.id, [N.cls, N.grp], E.kind, cut > 4 ? '' : N.think()];
  };
  N.pack = async data => {
    const raw = new TextEncoder().encode(JSON.stringify(data)); let b; if (typeof CompressionStream === 'undefined') b = [0, ...raw]; else b = [1, ...new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())];
    let hex = '1'; for (const x of b) hex += x.toString(16).padStart(2, '0'); return BigInt('0x' + hex).toString();
  };
  const base = () => new URL('report.html', location.href).href.split('#')[0].split('?')[0]; let lib = null;
  const qrLib = () => lib || (lib = new Promise((ok, no) => { if (window.qrcode) return ok(window.qrcode); const t = document.createElement('script'); t.src = 'qrcode.js'; t.onload = () => window.qrcode ? ok(window.qrcode) : no(new Error('qr')); t.onerror = () => { lib = null; no(new Error('qr')); }; document.head.append(t); }));
  const MAXV = 21; // modules stay large enough for a phone camera in front of a TV
  N.make = async () => { const Q = await qrLib(); let last = null; for (let cut = 0; cut < 6; cut++) { const dg = await N.pack(N.data(cut)); last = { url: `${base()}#${dg}`, cut, len: dg.length }; try { const q = Q(0, 'L'); q.addData(`${base()}#`, 'Byte'); q.addData(dg, 'Numeric'); q.make(); if (q.getModuleCount() > MAXV * 4 + 17) continue; return { ...last, n: q.getModuleCount(), on: (r, c) => q.isDark(r, c) }; } catch (e) { /* too long: cut more */ } } return { ...last, n: 0 }; };
  async function makeQr() {
    const R = N.rep, my = ++R.n; R.qr = null; R.err = ''; R.info = info(); N.scr.dirty = true; save();
    try { const q = await N.make(); if (my !== R.n) return; if (q.n) R.qr = q; else R.err = '기록이 너무 많아 QR 코드로 담지 못했어요. 사진 몇 장을 지워 보세요.'; } catch (e) { R.err = 'QR 코드를 만들지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.'; } N.scr.dirty = true;
  }
  const info = () => { const ms = E.EXP.missions(), cs = E.conclState(E.EXP), Q = N.questions(); return { sum: (N.cur.obs ? 1 : 0) + (N.cur.learn ? 1 : 0), pre: Q.filter(q => N.cur.pre[q.k]).length, nq: Q.length, ph: N.cur.ents.length, done: ms.filter(m => m.done).length, n: ms.length, rows: E.EXP.tableData().rows.length, concl: cs.filled ? (cs.correct ? '모두 맞음' : '다시 볼 빈칸 있음') : '아직 빈칸 있음', okC: cs.correct }; };

  /* ================= 정리: 관찰한 내용, 알게 된 점 ================= */
  const BOX = [['obs', '관찰한 내용', '무엇이 어떻게 변했는지, 본 그대로 써요.'], ['learn', '알게 된 점', '왜 그런 결과가 나왔는지, 예상과 무엇이 달랐는지 써요.']];
  function lines(g, t, w) { // breaks between words, and inside a word only when the word alone is too long
    const out = []; for (const par of String(t).split('\n')) { let l = ''; for (const wd of par.split(/(?<= )/)) { if (l && g.measureText(l + wd.trimEnd()).width > w) { out.push(l); l = ''; } for (const ch of wd) { if (l && ch !== ' ' && g.measureText(l + ch).width > w) { out.push(l); l = ''; } l += ch; } } out.push(l); } return out;
  }
  function drawSum(g, s, W) {
    BOX.forEach(([k, t, ph], i) => {
      const y = 126 + i * 404, v = N.cur[k], ask = k === 'learn' ? N.think() : ''; g.fillStyle = '#13201c'; g.font = `800 38px ${FONT}`; g.fillText(t, 44, y + 48); if (ask) { g.font = `700 27px ${FONT}`; g.fillStyle = '#8a4b12'; const q = lines(g, ask, W - 580).slice(0, 2); q.forEach((l, j) => g.fillText(l.trimEnd(), 262, y + (q.length > 1 ? 32 : 47) + j * 36)); } sbtn(s, g, 'nw-' + k, W - 296, y, 260, 68, v ? '고쳐 쓰기' : '쓰기', { size: 32, primary: !v, click: () => write(t, () => N.cur[k], q => { N.cur[k] = q; }, 400) });
      g.fillStyle = '#fff'; rr(g, 32, y + 82, W - 64, 300, 20); g.fill(); g.strokeStyle = '#b9c8c3'; g.lineWidth = 3; g.stroke(); g.fillStyle = v ? '#13201c' : '#6b7974'; g.font = `500 34px ${FONT}`; const L = lines(g, v || ph, W - 140), n = 5; L.slice(0, n).forEach((q, j) => g.fillText(j === n - 1 && L.length > n ? q.trimEnd().slice(0, -1) + '…' : q, 62, y + 140 + j * 50));
      s.buttons.push({ id: 'nb-' + k, x: 32, y: y + 82, w: W - 64, h: 300, click: () => write(t, () => N.cur[k], q => { N.cur[k] = q; }, 400) });
    });
  }

  /* ---- writing: a Korean keyboard on the board in the headset, an ordinary text box on a screen ---- */
  let ask = null; const askClose = () => { if (ask) { ask.remove(); ask = null; } };
  function write(title, get, set, max) {
    if (xr()) { N.edit = { title, set, ty: new SEND.Typer(get() || '', max), mode: 'ko', up: false }; if (N.scr) N.scr.dirty = true; return; }
    askClose(); ask = document.createElement('div'); ask.className = 'modal';
    ask.innerHTML = '<div class="card mcard" role="dialog" aria-modal="true"><h2 style="font-size:24px"></h2><textarea rows="7" style="width:100%;font:inherit;font-size:17px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--btn);color:var(--ink);resize:vertical"></textarea><button class="primary big" style="margin-top:12px">다 썼어요</button></div>';
    const T = ask.querySelector('textarea'); ask.querySelector('h2').textContent = title; T.setAttribute('aria-label', title); T.maxLength = max; T.value = get() || ''; T.addEventListener('input', () => { set(T.value.trim()); touch(); });
    ask.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') askClose(); }); ask.addEventListener('keyup', e => e.stopPropagation()); ask.querySelector('button').addEventListener('click', askClose); document.body.append(ask); T.focus();
  }
  N.write = write;
  const KEYS = { ko: ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'], koUp: ['ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'], en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], enUp: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], num: ['1234567890', '.,?!+-=()', '%℃→~:/·'], numUp: ['₁₂₃₄₅₆₇₈₉₀', '⁺⁻²³<>×÷°', '%℃→~:/·'] };
  function drawKeys(g, s, W) {
    const E1 = N.edit, ty = E1.ty, ch = () => { E1.set(ty.text.trim()); touch(); }, hit = f => () => { f(); ch(); };
    g.fillStyle = '#fff'; rr(g, 32, 118, W - 64, 214, 20); g.fill(); g.strokeStyle = '#0e7a66'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#0b5c4c'; g.font = `800 28px ${FONT}`; g.fillText(E1.title, 58, 160); g.textAlign = 'right'; g.fillStyle = '#56635f'; g.font = `500 24px ${FONT}`; g.fillText(`${ty.text.length}/${ty.max}`, W - 58, 160); g.textAlign = 'left';
    g.font = `600 38px ${FONT}`; g.fillStyle = '#13201c'; const L = lines(g, ty.text, W - 130).slice(-3); L.forEach((q, i) => g.fillText(q, 58, 212 + i * 48)); const cx = 58 + g.measureText(L[L.length - 1]).width + 4; g.fillStyle = '#e0752d'; g.fillRect(cx, 180 + (L.length - 1) * 48, 4, 42);
    let x = 32; const words = [...new Set(E.conclOf(E.EXP).flat().filter(q => typeof q !== 'string').flatMap(q => q.opts))].filter(t => t.length < 11); g.font = `700 28px ${FONT}`; const wide = words.map(t => Math.max(96, g.measureText(t).width + 44));
    words.forEach((t, i) => { if (x + wide[i] > W - 32) return; sbtn(s, g, 'kw' + i, x, 346, wide[i], 62, t, { size: 28, bg: '#dff1ec', click: hit(() => ty.word(t)) }); x += wide[i] + 12; });
    const P = (W - 64) / 10, y0 = 424, h = 122, R = KEYS[E1.mode + (E1.up ? 'Up' : '')], key = (id, t, kx, ky, kw, o, f) => sbtn(s, g, id, kx + 4, ky, kw - 8, h - 10, t, { size: 46, bg: '#e6ebe9', ...o, click: f });
    [...R[0]].forEach((c, i) => key('k' + c, c, 32 + i * P, y0, P, {}, hit(() => { ty.key(c); if (E1.mode !== 'num') E1.up = false; })));
    [...R[1]].forEach((c, i) => key('k' + c, c, 32 + (i + 0.5) * P, y0 + h, P, {}, hit(() => { ty.key(c); if (E1.mode !== 'num') E1.up = false; })));
    key('kup', E1.mode === 'num' ? '첨자' : '⇧', 32, y0 + 2 * h, P * 1.5, { size: 38, on: E1.up }, () => { E1.up = !E1.up; });
    [...R[2]].forEach((c, i) => key('k' + c, c, 32 + (i + 1.5) * P, y0 + 2 * h, P, {}, hit(() => { ty.key(c); if (E1.mode !== 'num') E1.up = false; }))); key('kdel', '지우기', 32 + 8.5 * P, y0 + 2 * h, P * 1.5, { size: 36, bg: '#d5dedb' }, hit(() => ty.back()));
    const go = m => () => { ty.done(); E1.mode = m; E1.up = false; }; key('knum', E1.mode === 'num' ? '한글' : '123', 32, y0 + 3 * h, P * 1.5, { size: 36, bg: '#d5dedb' }, go(E1.mode === 'num' ? 'ko' : 'num')); key('ken', E1.mode === 'en' ? '한글' : 'ABC', 32 + 1.5 * P, y0 + 3 * h, P * 1.5, { size: 36, bg: '#d5dedb' }, go(E1.mode === 'en' ? 'ko' : 'en'));
    key('ksp', '띄어쓰기', 32 + 3 * P, y0 + 3 * h, P * 4, { size: 34 }, hit(() => ty.key(' '))); key('kdot', '.', 32 + 7 * P, y0 + 3 * h, P, {}, hit(() => ty.key('.'))); key('kok', '다 썼어요', 32 + 8 * P, y0 + 3 * h, P * 2, { size: 36, primary: true }, () => { ch(); N.edit = null; });
  }

  /* ================= 제출: straight into the teacher's Google document ================= */
  N.sub = { st: '', msg: '' }; // '', busy, ok, held (kept here, goes out later), err
  const qrView = () => N.showQr || (!SEND.link() && !N.direct), team = () => `${N.cls.replace(/반$/, '')}반 ${N.grp.replace(/모둠$/, '')}모둠`;
  const asUrl = b => new Promise(ok => { if (!b) return ok(''); const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(b); });
  N.record = async () => { // the same facts as the report, in words the document can print; the student name is left out on purpose
    const D = N.data(0), c = N.cur, cell = q => Array.isArray(q) ? q[0] : q, pre = D[17].map((q, i) => `${i + 1}. ${q[0].replace('\u0001', `[${q[1]}]`)}${q[2] ? (q[2] === q[1] ? ' → 실험 뒤에도 같은 답' : ` → 실험 뒤에는 [${q[2]}]`) : ''}`);
    const shots = c.ents.map((e, i) => ({ blob: e.blob || (e.blob = new Promise(r => e.cv ? e.cv.toBlob(r, 'image/jpeg', 0.86) : r(null))), cap: [mmss(e.t), e.txt, e.tags.map(t => tags[t]).join(', '), e.lens, e.memo].filter(Boolean).join(' / ') }));
    const rec = { name: D[2], level: D[3], cond: D[5], pred: [D[14], ...pre].filter(Boolean).join('\n'), obs: c.obs, learn: c.learn && N.think() ? `[생각해 볼 문제] ${N.think()}\n${c.learn}` : c.learn, steps: D[7].map(m => [m[0], m[1] + (m[2] ? ` (${mmss(m[2])})` : '')]), cols: D[8], rows: D[9].map(r => r.map(cell)), concl: D[12], graph: SEND.graphPng(D[11]), graphTitle: D[11] ? D[11][0] : '', photos: [] }, G = rec.graph ? null : N.graphPic(); if (G) { rec.graph = G.c.toDataURL('image/png'); rec.graphTitle = G.title; }
    for (const q of shots) rec.photos.push({ img: await asUrl(await q.blob), cap: q.cap }); return rec;
  };
  N.submit = async () => {
    if (N.sub.st === 'busy' || !SEND.link() || !known('cls') || !known('grp')) return; const c = N.cur, cls = N.cls, grp = N.grp, S = N.sub = { st: 'busy', msg: '' }; if (N.scr) N.scr.dirty = true;
    let r; try { r = await SEND.submit(cls, grp, await N.record(), SEND.waiting().some(q => q.id === c.held) ? c.held : undefined); } catch (e) { console.error('submit', e); r = { ok: false, msg: '기록을 정리하지 못했어요. 다시 눌러 주세요.' }; }
    S.st = r.ok ? 'ok' : r.held ? 'held' : 'err'; S.msg = r.msg || ''; c.held = r.held ? r.id : null; if (r.ok) c.sent = Date.now(); if (N.cur !== c) N.sub = { st: '', msg: '' };
    log(r.ok ? '제출했어요. 선생님의 구글 문서에 저장됐어요' : r.held ? '지금은 보내지 못해 이 기기에 보관했어요. 연결되면 저절로 제출돼요' : `제출하지 못했어요. ${S.msg}`, true); if (r.code === 'group') loadRoster(); if (N.scr) N.scr.dirty = true;
  };
  function drawSend(g, s, W) {
    const I = N.rep.info = info(), S = N.sub, on = !!SEND.link(), ready = on && known('cls') && known('grp'), busy = S.st === 'busy', nm = `${E.EXP.name} · ${E.lvName(E.EXP.key, E.state.level)}`; g.fillStyle = '#13201c'; fitFont(g, nm, 800, 38, 800); g.fillText(nm, 44, 176);
    [['예상', `${I.pre}/${I.nq}`, I.pre === I.nq], ['과정 사진', `${I.ph}장`, I.ph > 0], ['미션', `${I.done}/${I.n}`, I.done === I.n], ['결과표', `${I.rows}줄`, I.rows > 0], ['결론', I.concl, I.okC], ['관찰·알게 된 점', I.sum === 2 ? '모두 씀' : I.sum ? '하나만 씀' : '아직 안 씀', I.sum === 2]].forEach(([a, b, ok], i) => { const y = 246 + i * 60; checkMark(g, 64, y - 12, 18, ok); g.fillStyle = '#13201c'; const t = `${a}: ${b}`; fitFont(g, t, 600, 34, 720); g.fillText(t, 100, y); });
    g.fillStyle = '#eef3f1'; rr(g, 32, 620, 820, 210, 22); g.fill(); g.fillStyle = '#13201c'; g.font = `800 32px ${FONT}`; g.fillText('누구의 기록인가요?', 58, 672); g.fillText('반', 58, 764); g.fillText('모둠', 444, 764); step(g, s, 'nc', 100, 702, 'cls', 20); step(g, s, 'ng', 524, 702, 'grp', 12);
    g.fillStyle = '#56635f'; g.font = `500 26px ${FONT}`; g.fillText('모둠원 모두의 기록으로 남아요.', 58, 880);
    const x = 892, w = W - x - 36; g.fillStyle = S.st === 'ok' ? '#dff1ec' : S.st === 'held' || S.st === 'err' || !on ? '#fdf0e3' : '#eef3f1'; rr(g, x, 132, w, 440, 26); g.fill(); g.textAlign = 'center';
    const [h, t] = !on ? ['연결이 필요해요', '선생님이 이 기기의 인터넷 브라우저에서 [기기 연결] 주소를 한 번 열면 바로 제출할 수 있어요. 그전에는 QR로 볼 수 있어요.'] : busy ? ['보내는 중이에요', '문서를 만드는 데 10초쯤 걸려요. 실험을 계속해도 괜찮아요.'] : S.st === 'ok' ? ['제출했어요!', `${team()}의 기록이 선생님의 구글 문서에 저장됐어요.`] : S.st === 'held' ? ['기기에 보관했어요', `${S.msg} 연결되면 저절로 제출돼요.`] : S.st === 'err' ? ['제출하지 못했어요', S.msg] : N.cur.sent ? ['이미 제출했어요', '고친 내용이 있으면 다시 제출하세요. 새 문서로 저장돼요.'] : ready ? ['제출할까요?', '누르면 예상, 과정, 결과, 결론이 구글 문서로 저장돼요.'] : ['반과 모둠을 골라 주세요', N.roster.length ? '왼쪽 아래에서 고르면 제출할 수 있어요.' : '선생님의 모둠 명단을 불러오는 중이거나 명단이 비어 있어요.'];
    g.fillStyle = S.st === 'ok' ? '#0b5c4c' : '#13201c'; fitFont(g, h, 900, 54, w - 50); g.fillText(h, x + w / 2, 268); g.fillStyle = '#3d4a46'; g.font = `500 31px ${FONT}`; lines(g, t, w - 80).slice(0, 5).forEach((q, i) => g.fillText(q.trimEnd(), x + w / 2, 336 + i * 46)); g.textAlign = 'left';
    sbtn(s, g, 'nsub', x, 596, w, 150, busy ? '보내는 중…' : !ready ? '제출하기' : `${team()}으로 ${N.cur.sent ? '다시 ' : ''}제출`, { primary: S.st !== 'ok', size: 46, disabled: !ready || busy, click: () => { N.submit(); } });
    const bw = (w - 14) / 2; sbtn(s, g, 'nqr', x, 768, bw, 88, 'QR로 보기', { size: 30, click: () => { N.showQr = true; N.go('rep'); } }); sbtn(s, g, 'nback2', x + bw + 14, 768, bw, 88, '실험으로 돌아가기', { size: 30, click: N.close });
  }
  function drawRep(g, s, W, H) {
    const R = N.rep, I = R.info || info(), B = 800, x0 = 40, y0 = 132; g.fillStyle = '#fff'; g.fillRect(x0, y0, B, B);
    if (R.qr) { const n = R.qr.n, px = Math.floor(B / (n + 8)), off = Math.floor((B - px * n) / 2); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (R.qr.on(r, c)) g.fillRect(x0 + off + c * px, y0 + off + r * px, px, px); }
    else { g.fillStyle = R.err ? '#b23a28' : '#56635f'; g.font = `700 36px ${FONT}`; wrapText(g, R.err || '보고서를 정리하고 있어요…', x0 + 90, y0 + B / 2, B - 180, 50, 3); }
    const x = 872, w = W - x - 36, nm = `${E.EXP.name} · ${E.lvName(E.EXP.key, E.state.level)}`; g.fillStyle = '#13201c'; fitFont(g, nm, 800, 34, w); g.fillText(nm, x, 168);
    [['실험 전 예상', `${I.pre}/${I.nq}`, I.pre === I.nq], ['과정 사진', `${I.ph}장`, I.ph > 0], ['미션', `${I.done}/${I.n}`, I.done === I.n], ['결과표', `${I.rows}줄`, I.rows > 0], ['결론', I.concl, I.okC]].forEach(([a, b, ok], i) => { const y = 224 + i * 50; checkMark(g, x + 18, y - 11, 15, ok); g.fillStyle = '#13201c'; const t = `${a}: ${b}`; fitFont(g, t, 600, 30, w - 60); g.fillText(t, x + 48, y); });
    g.fillStyle = '#e9f3ef'; rr(g, x, 476, w, 292, 22); g.fill(); ['휴대폰 카메라로 QR 코드를 찍어요', '까닭과 알게 된 점을 써요', '인쇄하거나 PDF로 저장해 제출해요'].forEach((t, i) => { const y = 536 + i * 62; g.fillStyle = '#0e7a66'; g.beginPath(); g.arc(x + 42, y - 9, 24, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 28px ${FONT}`; g.textAlign = 'center'; g.fillText(String(i + 1), x + 42, y + 1); g.textAlign = 'left'; g.fillStyle = '#13201c'; fitFont(g, t, 700, 29, w - 100); g.fillText(t, x + 82, y + 1); });
    g.fillStyle = '#7a5410'; g.font = `600 24px ${FONT}`; wrapText(g, xr() ? '사진은 이 헤드셋에만 저장돼요. VR을 끝내고 첫 화면의 [내 보고서]를 열면 사진까지 들어 있어요.' : '[보고서 열기]를 누르면 사진까지 들어 있는 보고서가 열려요.', x + 24, 716, w - 48, 32, 2);
    const bs = (w - 14) / 2; sbtn(s, g, 'nsend', x + bs + 14, 796, bs, 100, '바로 제출', { size: 33, primary: !!SEND.link(), click: () => { N.showQr = false; N.direct = true; N.go('rep'); } });
    sbtn(s, g, 'nrep', x, 796, bs, 100, xr() ? '실험 이어서 하기' : '보고서 열기', { primary: !SEND.link(), size: 33, click: () => xr() ? N.close() : N.openReport() });
  }
  N.openReport = async () => { const w = window.open('', '_blank'); try { await save(); const url = `${base()}#${await N.pack(N.data(0))}`; if (w) { w.opener = null; w.location.replace(url); log('새 창에 보고서를 열었어요', true); } else log('새 창이 막혀 있어요. 주소창 옆에서 팝업을 허용한 뒤 다시 눌러 주세요', true); } catch (e) { if (w) w.close(); console.error('report', e); log('보고서를 만들지 못했어요. 다시 눌러 주세요', true); } };

  /* ================= every frame, just before the picture is drawn ================= */
  let msT = 0;
  N.tick = (dt, now) => {
    if (!E.EXP || !N.cur) return;
    try {
      if (saveT && now > saveT) { saveT = 0; save(); }
      if (now - msT > 700) { msT = now; E.EXP.missions().forEach((m, i) => { if (m.done && !N.cur.done[i]) { N.cur.done[i] = secs(); saveT = saveT || now + 1500; } }); }
      phone.flash = Math.max(0, phone.flash - dt * 4); phone.mat.uniforms.fl.value = phone.flash * 0.8; phone.btn.position.z = 0.0085 - 0.0025 * (phone.flash > 0.3 ? 1 : 0);
      lensStep(dt, now);
      phoneStep(now);
      if (N.want) { const by = N.want; N.want = null; takeNow(by); if (by === 'tool') { see(); phone.seeT = now + 900; } } // the picture just taken stays on the screen for a moment
    } catch (e) { if (now - (N.eT || -1e9) > 3000) { N.eT = now; console.error('note', e); } }
  };
  N.lens = lens; N.phone = phone; N.save = save; N.tray = tray; N.info = info; return N;
}
