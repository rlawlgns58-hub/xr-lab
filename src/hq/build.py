"""고품질 견본 페이지를 만든다: python3 src/hq/build.py
화학 페이지(src/chem)의 몰질량 측정 실험 하나에 hq.js(미리 계산한 과학실, 실제 재질)를 붙여 sample.html을 쓴다. 다른 페이지는 바꾸지 않는다."""
import os, json, re, hashlib, sys
H = os.path.dirname(os.path.abspath(__file__)) + '/'; R = os.path.abspath(H + '../..') + '/'
src = open(R + 'src/chem/build.py', encoding='utf-8').read(); ns = {'__file__': R + 'src/chem/build.py'}
exec(src[:src.index('M = {S[')], ns)
S = json.loads(json.dumps(next(s for s in ns['SUBJ'] if s['id'] == 'chem'))); S['file'] = 'sample.html'; S['units'] = [{**u, 'exps': [k for k in u['exps'] if k == 'cmole']} for u in S['units']]; S['units'] = [u for u in S['units'] if u['exps']]
ns['page'](S); p = R + 'sample.html'; s = open(p, encoding='utf-8').read()
ver = hashlib.md5(b''.join(open(R + 'hq/' + f, 'rb').read() for f in sorted(os.listdir(R + 'hq')) if os.path.isfile(R + 'hq/' + f))).hexdigest()[:8]
def sub(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:100]); s = s.replace(a, b)
sub("scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;\n", '')
s = re.sub(r"<title>.*?</title>", '<title>고품질 견본 · 몰질량 측정</title>', s, count=1)
i = s.index('/* ================= start / switch experiment'); s = s[:i] + f"const HQV = '{ver}';\n" + open(H + 'hq.js', encoding='utf-8').read() + '\n' + s[i:]
sub("  buildRoom(); buildLights(); buildMat(); buildWallBoard(); mergeStatic(room); mergeStatic(bench);\n",
    "  try { await hqLoad(k => { const e = $('#loading p'); if (e) e.textContent = `과학실을 불러오고 있어요 ${Math.round(k * 100)} %`; }); } catch (e) { console.error('hq', e); const l = $('#loading'); if (l) l.textContent = '과학실 그림을 받지 못했어요. 인터넷 연결을 확인하고 새로 고쳐 주세요.'; throw e; }\n  hqBench(); buildLights(); hqMat(); buildWallBoard(); mergeStatic(bench);\n")
sub("  EXP = CKX.cmole; EXP.g.visible = true;\n", "  EXP = CKX.cmole; hqDress(EXP); EXP.g.visible = true;\n")
sub("0.85 * (1 - k) + 0.12 * k", "HQ_ENV * (1 - 0.88 * k)"); sub("sun.intensity = 2.4 * (1 - k)", "sun.intensity = HQ_SUN * (1 - k)"); sub("hemi.intensity = 0.45 * (1 - k) + 0.08 * k", "hemi.intensity = 0")
sub("new THREE.HemisphereLight(0xffffff, 0x8a9096, 0.45)", "new THREE.HemisphereLight(0xffffff, 0x8a9096, 0)"); sub("new THREE.DirectionalLight(0xfff6ea, 2.4)", "new THREE.DirectionalLight(0xfff4e6, HQ_SUN)")
sub("  labRoot.add(hemi, sun, sun.target);", "  labRoot.add(sun, sun.target); sun.shadow.radius = 5;"); sub("const BG = new THREE.Color(0xdfe6e9);", "const HQ_SUN = 1.7, HQ_ENV = 0.68, BG = new THREE.Color(0xdfe6e9);")
sub("  glideBegin(dt); veilTick(dt); markTick(now); texFlush(); renderer.render(scene, camera);", "  glideBegin(dt); veilTick(dt); markTick(now); texFlush(); hqFrame(); renderer.render(scene, camera);")
sub("[['x', -2.59, 2.59], ['y', FLOOR, CEIL], ['z', -0.6, 3.37]]", "[['x', -3.59, 3.59], ['y', FLOOR, CEIL], ['z', -0.6, 6.37]]")
sub("K.ready = true; });", "K.ready = true; HQ.hw = true; });")
sub("  o.root.updateMatrixWorld(true);\n  st.offset.copy(f).invert().multiply(o.root.matrixWorld);\n  if (far)", "  o.root.updateMatrixWorld(true); let far = far0;\n  if (!viaRay) { const q = hqTouch(st, o, f); if (q) { far = { t: 0, p: o.root.position.clone(), q: o.root.quaternion.clone() }; const w = V3().setFromMatrixPosition(o.root.matrixWorld).add(q); o.root.position.copy(o.root.parent.worldToLocal(w)); o.root.updateMatrixWorld(true); } }\n  st.offset.copy(f).invert().multiply(o.root.matrixWorld);\n  if (far)")
sub("const far = viaRay && !o.onHeld ?", "const far0 = viaRay && !o.onHeld ?")
sub("lpK(2.2 + 45 * F.v, h)", "lpK(3.2 + 70 * F.v, h)"); sub("lpK(1.8 + 3.5 * F.w, h)", "lpK(2.6 + 5 * F.w, h)")
sub('const type = soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;', 'const type = THREE.PCFShadowMap;'); sub('renderer.shadowMap.type = THREE.PCFSoftShadowMap;', 'renderer.shadowMap.type = THREE.PCFShadowMap;')
sub('renderer.xr.setFoveation(hq ? 0 : 0.2);', 'renderer.xr.setFoveation(0);'); sub('renderer.xr.setFoveation(0.2);', 'renderer.xr.setFoveation(0);')
sub('new XRHandMeshModel(g, { joints: {} }, null, side,', "new XRHandMeshModel(g, { joints: {} }, 'hq/hand/', side,")
open(p, 'w', encoding='utf-8').write(s); print('sample.html', len(s), ver)
