"""고품질 방과 재질(hq.js)을 실험실 한 쪽에 넣는다.
  put(s, dress, boot)  엔진의 몇 군데를 한 번만 바꾸고, 표시(HQ-BEGIN … HQ-END) 사이에 hq.js와 기구 겉모양(dress)을 넣는다. 다시 부르면 그 사이만 새로 바꾼다."""
import os, re, hashlib
H = os.path.dirname(os.path.abspath(__file__)) + '/'; R = os.path.abspath(H + '../..') + '/'
A, Z = '/* HQ-BEGIN: src/hq 에서 만든 부분. 여기를 고치지 말고 src/hq 를 고친 뒤 다시 만든다 */', '/* HQ-END */'
def ver():
    return hashlib.md5(b''.join(open(R + 'hq/' + f, 'rb').read() for f in sorted(os.listdir(R + 'hq')) if os.path.isfile(R + 'hq/' + f))).hexdigest()[:8]
def block(dress):
    return A + f"\nconst HQV = '{ver()}';\n" + open(H + 'hq.js', encoding='utf-8').read() + '\n' + '\n'.join(open(H + d, encoding='utf-8').read() for d in dress) + '\n' + Z
def put(s, dress, boot):
    if 'geo.js' in dress: s = s.replace("sc.build(sc.G); pickFor = null;", "sc.build(sc.G); hqImm(sc); pickFor = null;") # 몰입 보기의 땅
    if A in s: i, j = s.index(A), s.index(Z) + len(Z); s = s[:i] + block(dress) + s[j:]; return s.replace(*boot) if boot else s
    if 'hqFrame();' in s: # 엔진은 이미 바뀐 쪽(earth.html에서 만든 화학 쪽): 끼워 넣기만
        i = s.index('/* ================= start / switch experiment'); s = s[:i] + block(dress) + '\n' + s[i:]; assert s.count(boot[0]) == 1; return s.replace(*boot)
    def sub(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:100]); s = s.replace(a, b)
    sub("scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;\n", '')
    i = s.index('/* ================= start / switch experiment'); s = s[:i] + block(dress) + '\n' + s[i:]
    sub("  buildRoom(); buildLights(); buildMat(); buildWallBoard(); mergeStatic(room); mergeStatic(bench);\n",
        "  try { await hqLoad(k => { const e = $('#loading p'); if (e) e.textContent = `과학실을 불러오고 있어요 ${Math.round(k * 100)} %`; }); } catch (e) { console.error('hq', e); const l = $('#loading'); if (l) l.textContent = '과학실 그림을 받지 못했어요. 인터넷 연결을 확인하고 새로 고쳐 주세요.'; throw e; }\n  hqBench(); buildLights(); hqMat(); buildWallBoard(); mergeStatic(bench);\n")
    sub(*boot)
    s = re.sub(r"scene\.environmentIntensity = 0\.85 \* \(1 - k\) \+ 0\.12 \* k;", "scene.environmentIntensity = HQ_ENV * (1 - 0.88 * k); hqDim(k);", s)
    s, n = re.subn(r"sun\.intensity = 2\.4 \* \(1 - k\)", "sun.intensity = HQ_SUN * (1 - k)", s); assert n == 1
    s, n = re.subn(r"  if \(hemi\) hemi\.intensity = 0\.45 \* \(1 - k\) \+ 0\.08 \* k;\n", "  if (hemi) hemi.intensity = 0;\n", s); assert n == 1
    sub("new THREE.HemisphereLight(0xffffff, 0x8a9096, 0.45)", "new THREE.HemisphereLight(0xffffff, 0x8a9096, 0)"); sub("new THREE.DirectionalLight(0xfff6ea, 2.4)", "new THREE.DirectionalLight(0xfff4e6, HQ_SUN)")
    sub("  labRoot.add(hemi, sun, sun.target);", "  labRoot.add(sun, sun.target); sun.shadow.radius = 5;"); sub("const BG = new THREE.Color(0xdfe6e9);", "const HQ_SUN = 1.7, HQ_ENV = 0.68, BG = new THREE.Color(0xdfe6e9);")
    sub("  glideBegin(dt); veilTick(dt); markTick(now); texFlush(); renderer.render(scene, camera);", "  glideBegin(dt); veilTick(dt); markTick(now); texFlush(); hqFrame(); renderer.render(scene, camera);")
    sub("[['x', -2.59, 2.59], ['y', FLOOR, CEIL], ['z', -0.6, 3.37]]", "[['x', -3.59, 3.59], ['y', FLOOR, CEIL], ['z', -0.6, 6.37]]")
    sub("K.ready = true; });", "K.ready = true; HQ.hw = true; });")
    sub("  o.root.updateMatrixWorld(true);\n  st.offset.copy(f).invert().multiply(o.root.matrixWorld);\n  if (far)", "  o.root.updateMatrixWorld(true); let far = far0;\n  if (!viaRay) { const q = hqTouch(st, o, f); if (q) { far = { t: 0, p: o.root.position.clone(), q: o.root.quaternion.clone() }; const w = V3().setFromMatrixPosition(o.root.matrixWorld).add(q); o.root.position.copy(o.root.parent.worldToLocal(w)); o.root.updateMatrixWorld(true); } }\n  st.offset.copy(f).invert().multiply(o.root.matrixWorld);\n  if (far)")
    sub("const far = viaRay && !o.onHeld ?", "const far0 = viaRay && !o.onHeld ?")
    sub("lpK(2.2 + 45 * F.v, h)", "lpK(3.2 + 70 * F.v, h)"); sub("lpK(1.8 + 3.5 * F.w, h)", "lpK(2.6 + 5 * F.w, h)")
    sub('const type = soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;', 'const type = THREE.PCFShadowMap;'); sub('renderer.shadowMap.type = THREE.PCFSoftShadowMap;', 'renderer.shadowMap.type = THREE.PCFShadowMap;')
    # 끊김 줄이기: 눈 가장자리만 조금 성기게, 화면 크기는 기기가 권하는 크기의 1.12배까지
    sub('renderer.xr.setFoveation(hq ? 0 : 0.2);', 'renderer.xr.setFoveation(0.35);'); sub('renderer.xr.setFoveation(0.2);', 'renderer.xr.setFoveation(0.35);'); sub('xrRes = clamp(nat, 1, dynRes.can() ? 1.3 : 1.15)', 'xrRes = clamp(nat, 1, 1.12)')
    sub('new XRHandMeshModel(g, { joints: {} }, null, side,', "new XRHandMeshModel(g, { joints: {} }, 'hq/hand/', side,")
    return s
