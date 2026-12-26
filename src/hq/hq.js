/* ======================================================================
   고품질 견본(sample): 빛을 미리 계산해 둔 과학실, 실제 모양의 기구, 실제 재질
   실험의 규칙(kit.js, cmole.js)은 그대로 두고 보이는 것만 바꾼다. 방은 src/hq/room의 Blender 스크립트로 만든다.
   ====================================================================== */
const HQ = { base: 'hq/', EXPO: 1.2, labO: { value: new THREE.Vector3() }, aoT: { value: null }, sh: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, occ: [], ready: null, gloves: false };
/* ---- files ---- */
async function hqLoad(say) {
  const V = '?v=' + HQV; let done = 0, all = 0; const bin = async f => { const r = await fetch(HQ.base + f + V); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.arrayBuffer(); step(); return b; }, step = () => say && say(++done / all);
  const img = async f => { const b = await bin(f), q = await createImageBitmap(new Blob([b], { type: 'image/webp' }), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = new THREE.Texture(q); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); t.needsUpdate = true; return t; };
  all = 6; const [env, out, ...R] = await Promise.all([bin('env.bin'), img('outdoor.webp'), ...['near', 'room'].map(async n => { const [b, t] = await Promise.all([bin(n + '.bin'), img(n + '.webp')]); return { b, t }; })]);
  /* reflections and fill light: the same room seen from the bench */
  const et = new THREE.DataTexture(new Uint32Array(env), 1024, 512, THREE.RGBFormat, THREE.UnsignedInt5999Type); et.internalFormat = 'RGB9_E5'; et.minFilter = et.magFilter = THREE.LinearFilter; et.mapping = THREE.EquirectangularReflectionMapping; et.needsUpdate = true;
  hqSH(new Uint32Array(env)); scene.environment = pmrem.fromEquirectangular(et).texture; et.dispose(); scene.environmentIntensity = HQ_ENV; renderer.toneMappingExposure = HQ.EXPO;
  HQ.room = R.map(({ b, t }) => {
    const [n, m] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 8, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, 8 + n * 12, n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 8 + n * 16, m), 1));
    const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.FrontSide })); q.renderOrder = 1; q.matrixAutoUpdate = false; q.frustumCulled = false; q.userData.magDone = true; q.raycast = () => {}; return q;
  });
  /* the view outside, on a sheet bent round the seat */
  const P = [], U = [], I = [], N = 40, J = 6; for (let j = 0; j <= J; j++) for (let i = 0; i <= N; i++) { const lo = (-88 + 176 * i / N) * Math.PI / 180, la = (-29.5 + 59 * j / J) * Math.PI / 180; P.push(-1.5 - 14 * Math.cos(la) * Math.cos(lo), 0.35 + 14 * Math.sin(la), 1.2 - 14 * Math.cos(la) * -Math.sin(lo)); U.push(1 - (lo * 180 / Math.PI + 90) / 180, (la * 180 / Math.PI + 30) / 60); }
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: out, toneMapped: false, side: THREE.DoubleSide })); o.renderOrder = 2; o.raycast = () => {}; o.userData.magDone = true; HQ.room.push(o); winMesh = o;
}
/* the even light that reaches a surface from the whole room, as nine numbers a colour: no picture has to be read for it */
function hqSH(d) {
  const W = 1024, H = 512, S = HQ.sh.value, q = 8; let sum = 0; for (const v of S) v.set(0, 0, 0);
  for (let j = 0; j < H; j += q) for (let i = 0; i < W; i += q) {
    let r = 0, g = 0, b = 0; for (let y = 0; y < q; y += 2) for (let x = 0; x < q; x += 2) { const v = d[(j + y) * W + i + x], e = 2 ** ((v >>> 27) - 24); r += (v & 511) * e; g += (v >>> 9 & 511) * e; b += (v >>> 18 & 511) * e; }
    const la = ((j + q / 2) / H - 0.5) * Math.PI, lo = ((i + q / 2) / W - 0.5) * 2 * Math.PI, c = Math.cos(la), x = c * Math.cos(lo), y = Math.sin(la), z = c * Math.sin(lo), w = c / 16; sum += c;
    [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)].forEach((k, n) => { S[n].x += r * k * w; S[n].y += g * k * w; S[n].z += b * k * w; });
  }
  for (const v of S) v.multiplyScalar(4 * Math.PI / sum);
}
/* curtains drawn, lamps off */
function hqDim(k) { if (!HQ.room) return; const v = 1 - 0.93 * k; for (const m of HQ.room) m.material.color.setRGB(v, v, v * (1 + 0.1 * k)); if (HQ.poster) HQ.poster.material.color.setRGB(0.851 * v, 0.839 * v, 0.812 * v); }
/* the light of the room does not turn with the wearer: it belongs to the laboratory */
function hqFrame() {
  const e = labRoot.matrixWorld.elements, ry = Math.atan2(-e[2], e[0]); if (scene.environmentRotation.y !== ry) scene.environmentRotation.set(0, ry, 0); HQ.labO.value.setFromMatrixPosition(labRoot.matrixWorld); hqAO(); hqHands();
}

/* ---- shading added to every lit material ----
   env   reflections are taken from where the thing stands in the room, not from infinitely far away
   ao    the bench and the mat are darker around whatever stands on them */
const HQ_SH = `uniform vec3 hqS[9]; vec3 hqIrr( vec3 n ) { return max( vec3( 0.0 ), hqS[0] * 0.886227 + 1.023328 * ( hqS[1] * n.y + hqS[2] * n.z + hqS[3] * n.x ) + 0.858086 * ( hqS[4] * n.x * n.y + hqS[5] * n.y * n.z + hqS[7] * n.x * n.z ) + hqS[6] * ( 0.743125 * n.z * n.z - 0.247708 ) + hqS[8] * 0.429043 * ( n.x * n.x - n.y * n.y ) ); }\n`;
/* the sun's shadow: where all five first looks agree the other twelve are left out (nearly everywhere) */
{ const K = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[K], i = c.indexOf('shadow = ('), j = c.indexOf('* ( 1.0 / 17.0 );', i), body = c.slice(i, j), T = body.match(/texture2DCompare\([^;+]*?(?:\+ vec2\([^)]*\)[^+]*?)?shadowCoord\.z \)/g), first = [0, 2, 8, 14, 16]; if (i > 0 && j > 0 && T && T.length === 17) THREE.ShaderChunk[K] = c.slice(0, i) + `shadow = ${first.map(k => T[k]).join(' + ')}; if ( shadow > 0.01 && shadow < 4.99 ) shadow = ( shadow + ${T.filter((_, k) => !first.includes(k)).join(' + ')} ) / 17.0; else shadow *= 0.2;` + c.slice(j + '* ( 1.0 / 17.0 );'.length); else console.warn('hq shadow', T && T.length); }
const HQ_PARS = 'uniform vec3 labO; vec3 hqLab() { return envMapRotation * ( ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz + cameraPosition - labO ); }\n';
const HQ_BOX = `vec3 hqBox( vec3 d ) { vec3 p = hqLab(); vec3 a = ( vec3( 3.6, 1.9, 6.4 ) - p ) / d, b = ( vec3( - 3.6, - 0.9, - 0.62 ) - p ) / d, m = max( a, b ); float t = max( 0.0, min( min( m.x, m.y ), m.z ) ); return p + d * min( t, 12.0 ) - vec3( 0.0, 0.16, 0.0 ); }\n`;
function hqFx(m, o = {}) {
  if (!m || !(m.isMeshStandardMaterial) || m.userData.hq) return m; m.userData.hq = true; const old = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), k0 = m.hasOwnProperty('customProgramCacheKey') ? key() : m.hasOwnProperty('onBeforeCompile') ? String(old) : '';
  m.onBeforeCompile = (s, r) => {
    if (old) old.call(m, s, r); s.uniforms.labO = HQ.labO; s.uniforms.hqS = HQ.sh; if (o.ao) s.uniforms.aoT = HQ.aoT; if (o.uni) Object.assign(s.uniforms, o.uni);
    if (o.vert) s.vertexShader = o.vert(s.vertexShader);
    let f = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', '#ifdef USE_ENVMAP\n' + HQ_PARS + HQ_BOX + HQ_SH + '#endif\n' + THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );', '').replace('return PI * envMapColor.rgb * envMapIntensity;', 'return hqIrr( envMapRotation * worldNormal ) * envMapIntensity;').replace('envMapRotation * reflectVec', 'hqBox( normalize( envMapRotation * reflectVec ) )') + '\n' + (o.pars || ''));
    if (o.ao) f = f.replace('#include <envmap_physical_pars_fragment>', '').replace('void main() {', 'uniform sampler2D aoT;\nvoid main() {').replace('#include <aomap_fragment>', `{ vec3 lp = hqLab(); float ao = texture2D( aoT, vec2( ( lp.x + 0.85 ) / 1.7, ( lp.z + 0.62 ) / 0.91 ) ).r; reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= 0.55 + 0.45 * ao; reflectedLight.indirectSpecular *= ao * ao * 0.85 + 0.15; }`);
    if (o.frag) f = o.frag(f); s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'hq' + k0 + (o.key || '') + (o.ao ? 'ao' : ''); m.needsUpdate = true; return m;
}
/* ---- how dark the bench is round the things on it: a small picture (3 mm a dot), redrawn only when something has moved ---- */
const hqAOx = { t: null, sc: null, cam: null, key: '', N: 20 };
function hqAOInit() {
  const A = hqAOx; A.t = new THREE.WebGLRenderTarget(512, 274, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); HQ.aoT.value = A.t.texture;
  A.u = { a: { value: Array.from({ length: A.N }, () => new THREE.Vector4()) }, b: { value: Array.from({ length: A.N }, () => new THREE.Vector4()) }, n: { value: 0 } };
  A.sc = new THREE.Scene(); A.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); A.sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: A.u, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 p; void main() { p = vec2( uv.x * 1.7 - 0.85, uv.y * 0.91 - 0.62 ); gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: `varying vec2 p; uniform vec4 a[${A.N}]; uniform vec4 b[${A.N}]; uniform int n;
      void main() { float ao = 1.0; for ( int i = 0; i < ${A.N}; i ++ ) { if ( i >= n ) break; vec2 d = p - a[i].xy; d = vec2( d.x * a[i].z - d.y * a[i].w, d.x * a[i].w + d.y * a[i].z );
        float R = min( b[i].x, b[i].y ) + b[i].w, h = b[i].z, u = max( 0.0, length( max( abs( d ) - b[i].xy, 0.0 ) ) - b[i].w ); float q = R / ( R + u * 1.05 + h * 1.4 ); ao *= 1.0 - 0.95 * q * q * smoothstep( 0.0, 0.004, R ) / ( 1.0 + h * 9.0 ); }
        gl_FragColor = vec4( vec3( ao ), 1.0 ); }` }))); A.sc.children[0].frustumCulled = false;
}
function hqAO() {
  const A = hqAOx, now = performance.now(); if (!A.t || !EXP || (A.key && now - (A.at || 0) < 27)) return; A.at = now; let n = 0, moved = A.key === ''; const F = A.f || (A.f = new Float32Array(A.N * 7)), set = (i, v, e) => { if (Math.abs(F[i] - v) > e) { F[i] = v; moved = true; } };
  const put = (x, z, y, yaw, a, b, r) => { if (n >= A.N) return; const i = n * 7; set(i, x, 0.0007); set(i + 1, z, 0.0007); set(i + 2, Math.max(0, y), 0.0007); set(i + 3, yaw, 0.01); set(i + 4, a, 0.0007); set(i + 5, b, 0.0007); set(i + 6, r, 0.0007); n++; };
  for (const q of HQ.occ) { if (!isShown(q.o)) continue; const m = _m.multiplyMatrices(labInv, q.o.matrixWorld), e = m.elements; const y = e[13] + (q.y || 0) - (q.lean ? 0 : 0); if (y > 0.3 || Math.abs(e[12]) > 1 || Math.abs(e[14]) > 0.8) continue; const up = Math.min(1, Math.abs(e[5])); put(e[12] + (q.x || 0) * e[0] + (q.z || 0) * e[8], e[14] + (q.x || 0) * e[2] + (q.z || 0) * e[10], y, Math.atan2(-e[2], e[0]), q.a || 0, q.b || 0, (q.r || 0) * (0.5 + 0.5 * up)); }
  if (!moved && n === A.u.n.value) return; A.key = '1'; A.u.n.value = n; for (let i = 0, k = 0; i < n; i++, k += 7) { A.u.a.value[i].set(F[k], F[k + 1], Math.cos(F[k + 3]), -Math.sin(F[k + 3])); A.u.b.value[i].set(F[k + 4], F[k + 5], F[k + 2], F[k + 6]); } const R = renderer, t = R.getRenderTarget(), x = R.xr.enabled, sh = R.shadowMap.needsUpdate; R.xr.enabled = false; R.shadowMap.needsUpdate = false; R.setRenderTarget(A.t); R.render(A.sc, A.cam); R.setRenderTarget(t); R.xr.enabled = x; R.shadowMap.needsUpdate = sh;
}

/* ---- textures made here ---- */
function hqNoise(w, h, f, opt = {}) { const d = new Uint8Array(w * h * 4); f(d); const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = opt.an || 4; if (opt.srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
const hqR = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
/* crystals lying at random: rg = which way each face looks, b = gaps between them, a = a number of its own */
const hqCrystal = () => {
  const W = 512, Z = new Float32Array(W * W).fill(-1), d = new Uint8Array(W * W * 4);
  for (let i = 0; i < 9000; i++) { const cx = hqR() * W, cy = hqR() * W, s = 4.5 + 4 * hqR(), an = hqR() * 1.57, c = Math.cos(an), q = Math.sin(an), tx = (hqR() - 0.5) * 1.1, ty = (hqR() - 0.5) * 1.1, z0 = hqR() * 6, id = hqR() * 255, s2 = s * (0.75 + 0.5 * hqR()), nl = 1 / Math.hypot(tx, ty, 1), e = Math.ceil(s * 1.6);
    for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) { const u = x * c + y * q, v = -x * q + y * c; if (Math.abs(u) > s || Math.abs(v) > s2) continue; const px = (Math.floor(cx + x) + W) % W, py = (Math.floor(cy + y) + W) % W, k = py * W + px, z = z0 - tx * x - ty * y; if (z <= Z[k]) continue; Z[k] = z; const b = Math.min(s - Math.abs(u), s2 - Math.abs(v)); d[k * 4] = 127.5 + 127.5 * tx * nl; d[k * 4 + 1] = 127.5 + 127.5 * ty * nl; d[k * 4 + 2] = 255 * Math.min(1, 0.42 + z / 14 + Math.min(0.18, b * 0.09)); d[k * 4 + 3] = id; } }
  return hqNoise(W, W, o => o.set(d));
};
/* value noise that repeats */
const hqVal = (W, F, sd) => { const g = Array.from({ length: F * F }, hqR); return (x, y) => { const u = x / W * F, v = y / W * F, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b), q = (m, n) => g[((n % F) + F) % F * F + ((m % F) + F) % F]; return (q(i, j) * (1 - A) + q(i + 1, j) * A) * (1 - B) + (q(i, j + 1) * (1 - A) + q(i + 1, j + 1) * A) * B; }; };
const hqBumpN = (W, hf, k) => hqNoise(W, W, d => { const H = new Float32Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) H[y * W + x] = hf(x, y); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const dx = (H[y * W + (x + 1) % W] - H[y * W + (x + W - 1) % W]) * k, dy = (H[((y + 1) % W) * W + x] - H[((y + W - 1) % W) * W + x]) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * W + x) * 4; d[i] = 127.5 - 127.5 * dx * l; d[i + 1] = 127.5 - 127.5 * dy * l; d[i + 2] = 127.5 + 127.5 * l; d[i + 3] = 255; } });
const HT = {};
function hqTex() {
  HT.cry = hqCrystal();
  { const a = hqVal(256, 128), b = hqVal(256, 40); HT.fine = hqBumpN(256, (x, y) => a(x, y) * 0.6 + b(x, y), 1.1); }
  { const a = hqVal(256, 9), b = hqVal(256, 22), c = hqVal(256, 60); HT.wrinkle = hqBumpN(256, (x, y) => Math.abs(a(x, y) - 0.5) * 3 + Math.abs(b(x, y) - 0.5) * 1.2 + c(x, y) * 0.25, 1.6); }
  /* brushed steel: long scratches along one side */
  HT.brush = hqNoise(256, 256, d => { const g = Array.from({ length: 256 }, hqR), v = hqVal(256, 6); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const q = 150 + 55 * g[y] + 40 * (hqR() - 0.5) + 26 * v(x, y), i = (y * 256 + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.min(255, q); d[i + 3] = 255; } }, { an: 8 });
  HT.brushN = hqNoise(256, 256, d => { const g = Array.from({ length: 256 }, hqR); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; d[i] = 127 + 5 * (hqR() - 0.5); d[i + 1] = 127 + 46 * (g[y] - 0.5); d[i + 2] = 252; d[i + 3] = 255; } }, { an: 8 });
  /* black epoxy top with pale specks */
  HT.epoxy = hqNoise(512, 512, d => { for (let i = 0; i < d.length; i += 4) { d[i] = 27; d[i + 1] = 30; d[i + 2] = 33; d[i + 3] = 255; } for (let k = 0; k < 5200; k++) { const x = hqR() * 512 | 0, y = hqR() * 512 | 0, v = 34 + hqR() * hqR() * 46, s = hqR() < 0.1 ? 2 : 1; for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) { const i = (((y + b) & 511) * 512 + ((x + a) & 511)) * 4; d[i] = v; d[i + 1] = v + 3; d[i + 2] = v + 4; } } }, { srgb: true, an: 16 });
}
/* ---- materials ---- */
const HM = {};
function hqMats() {
  const S = (c, r, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }), rp = (t, x, y) => { const q = t.clone(); q.repeat.set(x, y); q.needsUpdate = true; return q; };
  HM.steel = hqFx(S(0xd3d4d2, 0.17, { metalness: 1 })); HM.pan = hqFx(S(0xcfd0ce, 0.62, { metalness: 1, roughnessMap: HT.brush, normalMap: HT.brushN, normalScale: new THREE.Vector2(0.7, 0.7) })); HM.shell = hqFx(S(0xdfe1e2, 0.42, { normalMap: rp(HT.fine, 9, 9), normalScale: new THREE.Vector2(0.06, 0.06) })); HM.dark = hqFx(S(0x24272a, 0.5, { normalMap: rp(HT.fine, 8, 8), normalScale: new THREE.Vector2(0.2, 0.2) })); HM.rubber = hqFx(S(0x1b1d1f, 0.85)); HM.bezel = hqFx(S(0x101214, 0.09));
  Object.assign(M.steel, { roughness: 0.17 }); M.steel.color.setHex(0xd3d4d2);
  /* glass: the wall is thick, so its edge bends the room behind it */
  HQ.glass = (tint, base) => { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1, ior: 1.47 });
    return hqFx(m, { key: 'gl' + tint + base, frag: f => f.replace('#include <opaque_fragment>', `{ vec3 V = normalize( vViewPosition ), n = normal; float c = abs( dot( V, n ) ), fz = 1.0 - c;
      float ed = smoothstep( 0.52, 0.98, fz ), F = 0.04 + 0.96 * pow( fz, 5.0 ); vec3 rd = refract( - V, n, 0.68 ); if ( dot( rd, rd ) < 0.01 ) rd = reflect( - V, n ); vec3 seen = textureCubeUV( envMap, hqBox( normalize( envMapRotation * ( vec4( rd, 0.0 ) * viewMatrix ).xyz ) ), 0.05 ).rgb;
      vec3 sp = mix( vec3( dot( totalSpecular, vec3( 0.3, 0.5, 0.2 ) ) ), totalSpecular, 0.2 ); float ls = clamp( max( sp.r, max( sp.g, sp.b ) ), 0.0, 1.0 ); float ga = ${base.toFixed(3)} + 0.8 * ed * ed; float a = clamp( ga + ls * ( 0.6 + 0.4 * fz ) + 0.4 * F, 0.0, 0.97 );
      outgoingLight = ( seen * vec3( ${tint} ) * ga + sp ) / max( a, 0.02 ); diffuseColor.a = a; }\n#include <opaque_fragment>`) }); };
  HM.glass = HQ.glass('0.86,0.97,0.94', 0.02); HM.pip = HQ.glass('0.9,0.97,0.97', 0.05); HM.amber = HQ.glass('0.36,0.13,0.025', 0.82);
  /* skin and nitrile gloves */
  const skin = o => ({ key: 'sk' + o, vert: v => v.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position;'), uni: { wr: { value: HT.wrinkle } },
    pars: 'varying vec3 vOb; uniform sampler2D wr;\n', frag: f => f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 q = vOb * ${o ? '26.0' : '60.0'}, w = abs( normalize( cross( dFdx( vOb ), dFdy( vOb ) ) ) ); w /= w.x + w.y + w.z; vec2 t = ( texture2D( wr, q.yz ).xy * w.x + texture2D( wr, q.xz ).xy * w.y + texture2D( wr, q.xy ).xy * w.z ) * 2.0 - 1.0; vec3 tx = normalize( cross( normal, vec3( 0.0, 1.0, 0.2 ) ) ); normal = normalize( normal + ( tx * t.x + cross( normal, tx ) * t.y ) * ${o ? '0.34' : '0.16'} ); }`)
      .replace('#include <opaque_fragment>', o ? '#include <opaque_fragment>' : `{ float fz = 1.0 - abs( dot( normalize( vViewPosition ), normal ) ); outgoingLight += diffuseColor.rgb * vec3( 0.55, 0.16, 0.09 ) * pow( fz, 2.0 ) * 0.35; }\n#include <opaque_fragment>`) });
  HM.skin = hqFx(new THREE.MeshPhysicalMaterial({ color: 0xdfb39a, roughness: 0.52, specularIntensity: 0.7 }), skin(0)); HM.nitrile = hqFx(new THREE.MeshPhysicalMaterial({ color: 0x3a6db4, roughness: 0.4, specularIntensity: 0.9 }), skin(1));
}
/* powders: crystals of their real size, with a few of them flashing as the head or the powder moves */
function hqPowder(m, kind) {
  const [sz, dep, gl] = kind === 'sugar' ? [0.013, 0.75, 0.75] : [0.0105, 0.85, 1]; m.map = m.bumpMap = null;  m.roughness = 0.72; m.userData.hq = false; m.onBeforeCompile = () => {}; delete m.customProgramCacheKey;
  return hqFx(m, { key: 'pw' + kind, uni: { cry: { value: HT.cry } }, vert: v => v.replace('#include <common>', '#include <common>\nvarying vec3 vOb, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 osc = vec3( length( modelMatrix[0].xyz ), length( modelMatrix[1].xyz ), length( modelMatrix[2].xyz ) ); vOb = position * osc; vOn = normal / max( osc, vec3( 1e-6 ) );'),
    pars: `varying vec3 vOb, vOn; uniform sampler2D cry; vec3 h33( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }\nfloat hqGl;\n`,
    frag: f => f.replace('#include <normal_fragment_maps>', `{ vec3 w = pow( abs( normalize( vOn ) ), vec3( 3.0 ) ); w /= w.x + w.y + w.z; vec3 q = vOb / ${sz}; vec4 A = texture2D( cry, q.yz ) * w.x + texture2D( cry, q.xz ) * w.y + texture2D( cry, q.xy ) * w.z, B = texture2D( cry, q.zy * 0.23 + 0.31 ) * w.x + texture2D( cry, q.zx * 0.23 + 0.31 ) * w.y + texture2D( cry, q.yx * 0.23 + 0.31 ) * w.z;
        vec2 t = ( A.xy - 0.5 ) * 1.5 + ( B.xy - 0.5 ) * 1.3; vec3 tx = normalize( cross( normal, vec3( 0.13, 0.2, 1.0 ) ) ); vec3 n0 = normal; normal = normalize( normal + tx * t.x + cross( normal, tx ) * t.y );
        float gap = mix( 1.0, A.z * ( 0.55 + 0.45 * B.z ) * 1.28, ${dep} ); diffuseColor.rgb *= clamp( gap, 0.0, 1.0 ) * 0.82;
        float px = max( length( dFdx( vOb ) ), length( dFdy( vOb ) ) ), ce = 0.0003 * exp2( max( 0.0, ceil( log2( px * 1.3 / 0.0003 ) ) ) ); vec3 r = h33( floor( vOb / ce ) + 7.0 ), gn = normalize( n0 + ( r - 0.5 ) * 1.7 ), Rv = reflect( - normalize( vViewPosition ), gn ); vec3 Rw = ( vec4( Rv, 0.0 ) * viewMatrix ).xyz; hqGl = step( 0.78, r.z ) * smoothstep( 0.93, 0.985, dot( normalize( Rw ), normalize( vec3( - 0.28, 0.95, 0.12 ) ) ) ); }`)
      .replace('#include <opaque_fragment>', `outgoingLight += vec3( ${(gl * 1.6).toFixed(2)} ) * hqGl; outgoingLight += diffuseColor.rgb * 0.05;\n#include <opaque_fragment>`) });
}

/* ---- shapes ---- */
const hqMesh = (g, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast && !mat.transparent; m.receiveShadow = !mat.transparent; m.userData.noRest = true; g.add(m); return m; };
const hqRRect = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r + (a - r) * 0.02, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
/* a plate lying flat, bottom at y = 0, with soft edges */
const hqSlab = (w, d, h, r, bv = 0.001) => { const g = new THREE.ExtrudeGeometry(hqRRect(w - 2 * bv, d - 2 * bv, Math.max(0.0005, r - bv)), { depth: h - 2 * bv, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, bv); g.rotateX(-Math.PI / 2); return g; };
/* glass vessel with a real wall: prof = outside, from the middle of the bottom to the rim */
function hqVesselGeo(prof, t, spout, n = 72) {
  const P = [], v = (x, y) => new THREE.Vector2(Math.max(0, x), y), top = prof[prof.length - 1]; prof.forEach(([x, y], i) => { if (i === 1 && prof[0][0] < 1e-4 && x > 0.004) P.push(v(x * 0.9, y)); P.push(v(x, y)); }); const H = top[1], R = top[0];
  P.push(v(R + t * 0.55, H - t * 0.2), v(R + t * 0.75, H + t * 0.35), v(R + t * 0.35, H + t * 0.8), v(R - t * 0.35, H + t * 0.75), v(R - t * 0.95, H + t * 0.2), v(R - t, H - t));
  for (let i = prof.length - 2; i > 0; i--) if (prof[i][1] > t * 1.3) P.push(v(prof[i][0] - t, prof[i][1])); P.push(v(prof[Math.min(2, prof.length - 1)][0] - t * 1.2, t * 2), v(prof[1][0] - t * 1.5, t * 1.35), v((prof[1][0] - t * 1.5) * 0.9, t * 1.25), v(0, t * 1.25));
  const g = new THREE.LatheGeometry(P, n); if (spout) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, z); if (y < H - spout * 2.4 || l < 1e-4) continue; let a = Math.atan2(z, x) - Math.PI; a = Math.atan2(Math.sin(a), Math.cos(a)); const k = ((y - H + spout * 2.4) / (spout * 2.4)) ** 2, q = Math.exp(-((a * R / spout / 1.1) ** 2)), sh = 0.35 * Math.exp(-(((Math.abs(a) * R / spout - 2.1) / 0.8) ** 2)); p.setX(i, x * (1 + (q - sh) * k * spout * 0.8 / l)); p.setZ(i, z * (1 + (q - sh) * k * spout * 0.8 / l)); p.setY(i, y - q * k * spout * 0.18); } g.computeVertexNormals(); }
  return g;
}
/* a spoon pressed from one sheet of steel. The bowl is the bowl the powder rules use: half width a, half length b, depth d, middle at zb */
function hqSpoonGeo(a, b, d, zb, L) {
  const NZ = 150, NX = 14, z0 = zb - b, z1 = L, P = [], I = [], T = 0.0009; const row = NX * 2 + 2;
  for (let j = 0; j <= NZ; j++) {
    const u = j / NZ, z = z0 + (z1 - z0) * (u < 0.5 ? (zb + b - z0) / (z1 - z0) * (1 - Math.cos(u * 2 * Math.PI)) / 2 : ((zb + b - z0) + (z1 - zb - b) * (u - 0.5) * 2) / (z1 - z0));
    const e = Math.max(0, 1 - ((z - zb) / b) ** 2), wb = a * Math.sqrt(e), s = THREE.MathUtils.smoothstep(z, zb + b * 0.35, zb + b + 0.004), end = Math.max(0, z - (z1 - 0.0045)), wh = (0.0021 + 0.0026 * THREE.MathUtils.smoothstep(z, 0.0, z1)) * Math.sqrt(Math.max(0, 1 - (end / 0.0045) ** 2)), w = Math.max(0.00008, z > zb ? Math.max(wb, wh * s) : wb);
    const arch = 0.0035 * Math.sin(Math.PI * clamp((z - (zb + b)) / (z1 - zb - b), 0, 1)) * 1 + 0.0011, dep = d * Math.sqrt(e) * (1 - s * 0.6), th = T * (1 + 0.5 * s) * Math.min(1, w / 0.001);
    for (let q = 0; q <= NX; q++) { const x = -1 + 2 * q / NX, y = arch * s + 0.0008 * (1 - s) - dep * Math.sqrt(Math.max(0, 1 - x * x)) + (1 - s) * 0; P.push(x * w, y + th * (0.5 * Math.sqrt(Math.max(0, 1 - x ** 8)) + 0.0), z); }
    for (let q = NX; q >= 0; q--) { const x = -1 + 2 * q / NX, y = arch * s + 0.0008 * (1 - s) - dep * Math.sqrt(Math.max(0, 1 - x * x)); P.push(x * w, y - th * 0.5 * Math.sqrt(Math.max(0, 1 - x ** 8)), z); }
  }
  for (let j = 0; j < NZ; j++) for (let q = 0; q < row; q++) { const A = j * row + q, B = j * row + (q + 1) % row; I.push(A, A + row, B, B, A + row, B + row); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/* a heap of powder: radius 1, height 1, without corners */
function hqHeapGeo(sm) {
  const nr = 22, nk = 88, P = [0, 1, 0], I = [], v = hqVal(1, 7), w = hqVal(1, 16), n = (a, r, f) => { const x = 0.5 + Math.cos(a) * r * 0.42, z = 0.5 + Math.sin(a) * r * 0.42; return f(x, z) - 0.5; };
  for (let j = 1; j <= nr; j++) for (let k = 0; k < nk; k++) { const r = j / nr, a = k / nk * Math.PI * 2, q = r * (1 + (sm ? 0.02 : 0.16) * n(a, 1, v) * r), y = Math.max(0, (Math.sqrt((1 - r) ** 2 + 0.02) - 0.1414 * r) * 0.98 * (1 + 0.3 * n(a, r, v)) + 0.1 * n(a, r, w) * Math.min(1, (1 - r) * 4)); P.push(Math.cos(a) * q, j === nr ? 0 : y, Math.sin(a) * q); }
  for (let k = 0; k < nk; k++) { const k1 = (k + 1) % nk; I.push(0, 1 + k1, 1 + k); for (let j = 0; j < nr - 1; j++) { const a = 1 + j * nk + k, b = 1 + j * nk + k1; I.push(a, b, a + nk, b, b + nk, a + nk); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* water is clear: one sees its surface, the bright ring where it climbs the wall, and the bent light at the sides */
function hqLiquid(m) {
  if (m.userData.hq) return; m.envMapIntensity = 1; m.clearcoat = 0; m.roughness = 0.02; m.onBeforeCompile = () => {}; delete m.customProgramCacheKey;
  hqFx(m, { key: 'lq', vert: v => v.replace('#include <common>', '#include <common>\nattribute vec2 aw; varying vec2 vAw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAw = aw;'), pars: 'varying vec2 vAw;\n',
    frag: f => f.replace('#include <opaque_fragment>', `{ vec3 V = normalize( vViewPosition ); float c = abs( dot( V, normal ) ), fz = 1.0 - c, top = step( 0.0001, vAw.y ), side = 1.0 - top; float hi = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), sat = smoothstep( 0.07, 0.42, ( hi - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) ) / max( hi, 0.01 ) ); sat = max( sat, smoothstep( 0.5, 0.85, diffuseColor.a ) );
        float ring = max( smoothstep( 0.955, 1.0, vAw.x ) * side, smoothstep( 0.93, 1.0, vAw.y ) ); vec3 rd = refract( - V, normal, 0.75 ); vec3 seen = textureCubeUV( envMap, hqBox( normalize( envMapRotation * ( vec4( rd, 0.0 ) * viewMatrix ).xyz ) ), 0.05 ).rgb; vec3 tint = mix( vec3( 1.0, 0.985, 0.96 ), diffuseColor.rgb, 0.1 + 0.9 * sat );
        float ga = clamp( diffuseColor.a * ( 0.18 + 1.5 * sat ) + side * 0.5 * pow( fz, 2.2 ) + 0.22 * ring, 0.0, 0.96 ); /* a blue poster mirrored in clear water must not look like a blue solution */ vec3 sp = mix( vec3( dot( totalSpecular, vec3( 0.3, 0.5, 0.2 ) ) ), totalSpecular, 0.2 ); seen = mix( vec3( dot( seen, vec3( 0.3, 0.5, 0.2 ) ) ), seen, 0.35 ); float a = clamp( ga + max( sp.r, max( sp.g, sp.b ) ) * 0.9, 0.0, 0.98 );
        vec3 body = mix( seen * tint, diffuseColor.rgb * ( 0.25 + 0.75 * reflectedLight.indirectDiffuse / max( diffuseColor.rgb, vec3( 0.02 ) ) ), 0.65 * sat ); outgoingLight = ( ( body + vec3( 0.12 ) * ring ) * ga + sp ) / max( a, 0.02 ); diffuseColor.a = a; }\n#include <opaque_fragment>`) });
}
/* a glove lying flat: outline of a hand, slightly puffed */
const hqGloveGeo = (dep, bv) => { const s = new THREE.Shape(), F = [[-0.021, 0.0], [-0.0215, 0.028], [-0.031, 0.045], [-0.040, 0.058, -0.0445, 0.066, -0.037, 0.068], [-0.029, 0.06], [-0.021, 0.055], [-0.0225, 0.083, -0.018, 0.093, -0.0135, 0.083], [-0.0125, 0.064], [-0.0105, 0.064], [-0.0105, 0.09, -0.005, 0.1015, -0.0005, 0.09], [-0.0005, 0.064], [0.0015, 0.064], [0.003, 0.087, 0.0085, 0.096, 0.0115, 0.085], [0.0098, 0.062], [0.0118, 0.061], [0.0155, 0.076, 0.0215, 0.082, 0.0225, 0.072], [0.02, 0.05], [0.0205, 0.028], [0.021, 0.0]]; s.moveTo(-0.021, 0); for (const f of F.slice(1)) f.length === 2 ? s.lineTo(...f) : s.bezierCurveTo(...f); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelSize: bv * 0.92, bevelThickness: bv, bevelSegments: 5, curveSegments: 10 }); q.rotateX(-Math.PI / 2); return q; };
/* goggles and nitrile gloves */
function hqGearMesh(G) {
  for (const m of G.children) m.visible = false;
  const lens = new THREE.MeshPhysicalMaterial({ color: 0xffffff }), gm = HQ.glass('0.86,0.95,1.0', 0.13); lens.dispose(); const N = 40, M2 = 12, P = [], I = [], edge = [];
  const at = (u, v) => { const an = (u - 0.5) * 2.5, R = 0.052, x = Math.sin(an) * R * 1.32, z = Math.cos(an) * R * 0.62, nose = 0.017 * Math.exp(-(((u - 0.5) / 0.075) ** 2)), lo = 0.002 + nose + 0.006 * Math.abs(u - 0.5) ** 2 * 4, hi = 0.044 - 0.012 * Math.abs((u - 0.5) * 2) ** 3; return [x, lo + (hi - lo) * v, z + 0.05 - (0.004 * Math.sin(v * Math.PI))]; };
  for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) P.push(...at(i / N, j / M2)); for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); hqMesh(G, g, gm);
  for (let i = 0; i <= N; i++) edge.push(V3(...at(i / N, 0))); for (let j = 1; j <= 4; j++) edge.push(V3(...at(1, j / 4))); for (let i = N; i >= 0; i--) edge.push(V3(...at(i / N, 1))); for (let j = 3; j > 0; j--) edge.push(V3(...at(0, j / 4))); const soft = hqFx(new THREE.MeshPhysicalMaterial({ color: 0x4c5358, roughness: 0.55 })); hqMesh(G, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 160, 0.0021, 8, true), soft);
  const band = [at(1, 0.55), [0.071, 0.02, 0.045], [0.055, 0.012, 0.018], [0.0, 0.007, 0.006], [-0.055, 0.012, 0.018], [-0.071, 0.02, 0.045], at(0, 0.55)].map(p => V3(...p)), bg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band), 60, 0.0048, 8, false); { const p = bg.attributes.position; void p; } const bm = hqMesh(G, bg, hqFx(new THREE.MeshStandardMaterial({ color: 0x20262b, roughness: 0.9 }))); bm.scale.set(1, 0.9, 1);
  for (const [x, z, r, y, f] of [[-0.018, 0.012, 0.28, 0.0024, 1], [0.022, 0.018, -0.2, 0.0062, -1]]) { const m = hqMesh(G, hqGloveGeo(0.0004, 0.0012), HM.nitrile, x, y, z); m.rotation.y = r; m.scale.set(f * 0.86, 1, 0.86); if (f < 0) m.material = Object.assign(HM.nitrile, { side: THREE.DoubleSide }); }
  HQ.occ.push({ o: G, a: 0.045, b: 0.012, r: 0.004, z: 0.066, y: 0.002 }, { o: G, a: 0.028, b: 0.03, r: 0.005, z: -0.02 });
}

/* ---- the work place: bench top and mat ---- */
function hqBench() {
  hqTex(); hqMats(); hqAOInit(); for (const m of HQ.room) room.add(m);
  const t = HT.epoxy; t.repeat.set(1, 1); const g = hqSlab(1.7, 0.91, 0.035, 0.004, 0.0022), top = new THREE.Mesh(g, hqFx(new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 }), { ao: true })); { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * 3.4, p.getZ(i) * 3.4 + p.getY(i) * 3.4); } top.position.set(0, -0.035, -0.165); top.receiveShadow = true; top.userData.keep = true; bench.add(top);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.711), new THREE.MeshBasicMaterial({ map: canvasTex(2048, 1300, drawPT), color: 0xd9d6cf, toneMapped: false })); poster.position.set(1.1, 0.98, -0.6165); HQ.poster = poster; room.add(poster);
}
function hqMat() {
  const g = hqSlab(0.5, 0.37, 0.0016, 0.014, 0.0006), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 0.5 + 0.5, -p.getZ(i) / 0.37 + 0.5); const grid = canvasTex(2000, 1480, (q, W, H) => { q.fillStyle = '#4b5a60'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(225,238,240,.16)'; for (let i = 1; i < 50; i++) { q.lineWidth = i % 5 ? 1.2 : 3; q.beginPath(); q.moveTo(i * 40, 40); q.lineTo(i * 40, H - 40); q.stroke(); if (i < 37) { q.beginPath(); q.moveTo(40, i * 40); q.lineTo(W - 40, i * 40); q.stroke(); } } });
  const n = HT.fine.clone(); n.repeat.set(26, 19); n.needsUpdate = true; const m = new THREE.Mesh(g, hqFx(new THREE.MeshStandardMaterial({ map: grid, roughness: 0.74, normalMap: n, normalScale: new THREE.Vector2(0.28, 0.28) }), { ao: true })); m.position.y = -0.0010; m.receiveShadow = true; labRoot.add(m);
}
/* words on paper are lit like paper; everything else that is lit gets the room's reflections */
function hqAll(L = []) { for (const G of [labRoot, ...L]) G.traverse(o => { if (!o.isMesh && !o.isInstancedMesh) return; for (const m of [].concat(o.material)) hqFx(m); }); }

/* ---- hands ---- */
/* the hand model is coarse: every triangle is cut in four and the new corners are lifted onto the rounded surface */
function hqFine(g) {
  const A = g.attributes, ix = g.index.array, n0 = A.position.count, P = [], N = [], U = [], SI = [], SW = [], I = [], E = new Map(), a = V3(), b = V3(), na = V3(), nb = V3(), m = V3(), q = V3();
  const get = (t, i, k) => Array.from({ length: k }, (_, j) => t.getComponent(i, j)); for (let i = 0; i < n0; i++) { P.push(...get(A.position, i, 3)); N.push(...get(A.normal, i, 3)); U.push(...get(A.uv, i, 2)); SI.push(...get(A.skinIndex, i, 4)); SW.push(...get(A.skinWeight, i, 4)); }
  const mid = (i, j) => { const k = i < j ? i * 65536 + j : j * 65536 + i; if (E.has(k)) return E.get(k); a.fromArray(P, i * 3); b.fromArray(P, j * 3); na.fromArray(N, i * 3); nb.fromArray(N, j * 3); m.addVectors(a, b).multiplyScalar(0.5); const ka = q.copy(m).sub(a).dot(na), kb = q.copy(m).sub(b).dot(nb), x = m.clone().addScaledVector(na, -ka); x.add(q.copy(m).addScaledVector(nb, -kb)).multiplyScalar(0.5); m.lerp(x, 0.6); P.push(m.x, m.y, m.z); na.add(nb).normalize(); N.push(na.x, na.y, na.z); U.push((U[i * 2] + U[j * 2]) / 2, (U[i * 2 + 1] + U[j * 2 + 1]) / 2);
    const w = new Map(); for (const v of [i, j]) for (let e = 0; e < 4; e++) if (SW[v * 4 + e] > 0) w.set(SI[v * 4 + e], (w.get(SI[v * 4 + e]) || 0) + SW[v * 4 + e] / 2); const L = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), t = L.reduce((x, y) => x + y[1], 0) || 1; for (let e = 0; e < 4; e++) { SI.push(L[e] ? L[e][0] : 0); SW.push(L[e] ? L[e][1] / t : 0); } const r = P.length / 3 - 1; E.set(k, r); return r; };
  for (let i = 0; i < ix.length; i += 3) { const [x, y, z] = [ix[i], ix[i + 1], ix[i + 2]], p = mid(x, y), r = mid(y, z), s = mid(z, x); I.push(x, p, s, p, y, r, s, r, z, p, r, s); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); o.setIndex(I); return o;
}
function hqHands() {
  const g = !!(EXP && (EXP.S && EXP.S.f ? EXP.S.f.gear : EXP.gear)), m = g ? HM.nitrile : HM.skin; if (HQ.hm === m && !HQ.hw) return; if (HQ.hw) hqWarmHands(); HQ.hw = false; HQ.hm = m; for (const st of inputs) { st.viz.js.material = st.viz.bs.material = m; } for (const k in handSkin) handSkin[k].g.traverse(o => { if (o.isMesh) { if (o.isSkinnedMesh && !o.userData.fine) { o.userData.fine = true; try { o.geometry = hqFine(o.geometry); } catch (e) { console.warn('hand', e); } } o.material = m; o.castShadow = true; o.receiveShadow = true; } });
}
function hqWarmHands() { // both looks are prepared now, so that putting the gloves on does not halt the picture
  for (const k in handSkin) { const K = handSkin[k]; if (!K.ready || K.warm) continue; K.warm = true; const v = K.g.visible, L = []; K.g.visible = true; K.g.traverse(o => { if (o.isMesh) L.push(o); }); for (const w of [HM.nitrile, HM.skin]) { for (const o of L) { o.material = w; o.receiveShadow = true; } renderer.compile(K.g, camera, scene); } K.g.visible = v; }
}
/* taken with the fingers: the thing comes to the fingers, so that they touch it instead of holding it through the air */
function hqWide(o) { // a beaker or a jar is held at its wall; a tube or a rod between the fingers
  if (o.hqW != null) return o.hqW; let r = 0; const u = V3(), n = V3().subVectors(o.seg[1], o.seg[0]).normalize(); if (Math.abs(n.y) > 0.9) o.root.traverse(m => { if (!m.isMesh || m.material !== HM.glass) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getSize(u); if (u.y > 0.03) r = Math.max(r, Math.min(u.x, u.z) / 2); }); return o.hqW = r > 0.016 ? r : 0;
}
function hqTouch(st, o, f) {
  if (!st.isHand || o.onHeld || o.gripQ || !o.seg) return null; const p = V3().setFromMatrixPosition(f), a = o.seg[0].clone().applyMatrix4(o.root.matrixWorld), b = o.seg[1].clone().applyMatrix4(o.root.matrixWorld), ab = b.sub(a), t = clamp(p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1), 0, 1), q = a.addScaledVector(ab, t).sub(p), d = q.length(), kit = o.v && o.v.rAt, wide = !o.J && !kit ? hqWide(o) : 0, r = o.J ? o.J.r : kit ? o.v.rAt(clamp(t, 0.1, 0.95) * o.v.H) : wide ? wide : o.Q && o.Q.isPaper ? 0.004 : 0.0015; if (d < 1e-4) return null;
  if (o.J || kit || wide) { const n = ab.normalize(), h = q.dot(n); q.addScaledVector(n, -h); const e = q.length(); return e < 1e-4 ? null : q.multiplyScalar(-(1 - r / e)); } return q.multiplyScalar(-Math.max(0, 1 - r / d));
}
