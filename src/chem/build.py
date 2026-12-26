"""화학 세 교과 페이지를 만든다: python3 src/chem/build.py
엔진(실험실·손·화면)은 저장소의 earth.html에서 그대로 가져오고, kit.js와 실험 파일을 붙여
chemistry.html, reaction.html, matter.html을 쓰고 index.html의 화학 목록을 고친다."""
import re, os, json, sys
H = os.path.dirname(os.path.abspath(__file__)) + '/'; R = os.path.abspath(H + '../..') + '/'
rd = lambda p: open(p, encoding='utf-8').read()
SUBJ = json.loads(rd(H + 'subjects.json'))
E = rd(R + 'earth.html')
sys.path.insert(0, R + 'src/hq'); from patch import put # 고품질 방과 재질(src/hq)

def cut(s, a, b, start=0):
    i = s.index(a, start); return s[i:s.index(b, i)]

def page(S):
    keys = [k for u in S['units'] for k in u['exps'] if os.path.exists(H + k + '.js')]
    if not keys: return None
    src, meta = [], {}
    for k in keys:
        t = rd(H + k + '.js'); m = re.match(r'/\*META (.*?) \*/\n', t, re.S); meta[k] = json.loads(m.group(1)); src.append(t[m.end():])
    s = E
    a = s.index('/* ======================================================================\n   심층 순환') if '/* ======================================================================\n   심층 순환' in s else s.index("/* ======================================================================", s.index('shared helpers (kept from'))
    b = s.index('/* shared helpers (labels, seeded random) */'); c = s.index("/* ================= 순행·역행: 지구에서 하늘 보기"); d = s.index('/* ================= start / switch experiment')
    hub = {k: S['id'] + '/' + u['id'] for u in S['units'] for k in u['exps'] if k in keys}
    regs = f"const META = {json.dumps({k: {'lv': meta[k]['lv']} for k in keys}, ensure_ascii=False)};\n"
    body = regs + rd(H + 'kit.js') + '\n' + rd(H + 'part.js') + '\n' + '\n'.join(src) + "\nconst EXPS = CKX, LVMAP = CKLV;\nfunction buildHands() { for (const k in CKX) CKX[k].finishHowto(); }\n\n"
    s = s[:a] + s[b:c] + body + s[d:]
    def sub(x, y, n=1):
        nonlocal s
        assert s.count(x) == n, (s.count(x), x[:90]); s = s.replace(x, y)
    def rx(p, y, n=1):
        nonlocal s
        s, k = re.subn(p, lambda m: y, s, flags=re.S); assert k == n, (k, p[:80])
    f = keys[0]; title = f"XR {S['name']} 실험실"
    rx(r'<title>.*?</title>', f'<title>{title}</title>'); rx(r'<h1 id="expTitle">.*?</h1>', f'<h1 id="expTitle">{meta[f]["title"]}</h1>'); rx(r'<h2 id="stTitle">.*?</h2>', f'<h2 id="stTitle">{title}</h2>')
    picks = ''.join(f'''      <button class="pick" role="radio" data-exp="{k}" aria-checked="false">
        <svg viewBox="0 0 220 70" aria-hidden="true">{meta[k]['icon']}</svg>
        <b>{meta[k]['title']}</b><span>{meta[k]['topic']}</span>
      </button>
''' for k in keys)
    i = s.index('<div class="picks"'); j = s.index('>', i) + 1; k = s.index('    <div class="seg" role="radiogroup" aria-label="단계">'); s = s[:j] + '\n' + picks + '    </div>\n' + s[k:]
    rx(r'const LV_PICK = \{.*?\};', 'const LV_PICK = {};')
    rx(r"const UNIT_NAME = \{.*?\};\n", 'const UNIT_NAME = ' + json.dumps({S['id'] + '/' + u['id']: [u['no'], u['name']] for u in S['units']}, ensure_ascii=False) + ';\n')
    rx(r"const all = \[\[.*?\]\]\.filter", 'const all = ' + json.dumps([[k, meta[k]['menu']] for k in keys], ensure_ascii=False) + '.filter')
    rx(r"const HUB = \{.*?\};", 'const HUB = ' + json.dumps(hub) + ';')
    sub("(HUB[k] || 'earth/')", f"(HUB[k] || '{S['id']}/')")
    for x in ["let menuSel = { exp: 'deep', level: 0 };", "const state = { exp: 'deep', level: 0 };", "stSel = { exp: 'deep', level: 0 };"]: sub(x, x.replace('deep', f))
    i = s.index('  buildDeep();\n'); j = s.index('  NOTE = initNote(', i)
    s = s[:i] + f"  for (const k in CKX) try {{ CKX[k].build(); }} catch (e) {{ console.error('build ' + k, e); delete CKX[k]; }}\n  EXP = CKX.{f}; EXP.g.visible = true;\n" + s[j:]
    rx(r"window\.__lab = \{.*?\};\n", "window.__lab = { NOTE, grab, release, distToSeg, settle, labInv, inputs, glide, glideArm, clickScreen, IMMnow: immNow, updateHeld, dynRes, WARM, allGrabs, veil, TEX_Q, handSkin, ZOOMV, zvToggle, zvClose, mouse, labRoot, EXPS, activePickables, raycaster, screens, camera, controls, renderer, scene, loop, wall, tidyUp, looseGrabs, restFree, staticLayout, state, applyBlackout, startExp, undo, redo, setConcl, deskPick, deskDrop, setSqueeze, conclState };\n")
    sub("/[0-9]/.test(c) ? [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][+c] : -1;", "/[0-9₀-₉]/.test(c) ? [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][+c.normalize('NFKC')] : /[A-Za-z]/.test(c) ? (/[lr]/i.test(c) ? 8 : /[mn]/i.test(c) ? 16 : 0) : -1;")
    rx(r"if \(Q_EXP && HUB\[Q_EXP\]\.startsWith\('space/'\)\).*?\n", '\n')
    sub("kind: 'sci', trayAt: V3(0.55, 0, 0.255)", "kind: 'chem', trayAt: V3(0.475, 0, 0.16)")
    assert "deep" not in re.sub(r'hist\.|rdeep', '', cut(s, '/* ================= start / switch', '/* ================= boot'))
    s = put(s, ['int.js', 'chem.js', 'ckx.js'], (f"  EXP = CKX.{f}; EXP.g.visible = true;\n", f"  hqDressChem(); EXP = CKX.{f}; EXP.g.visible = true;\n"))
    open(R + S['file'], 'w', encoding='utf-8').write(s); print(S['file'], len(s), keys); return meta

def index(metas):
    p = R + 'index.html'; s = rd(p); a, b = '/* CHEM-BEGIN */', '/* CHEM-END */'; i, j = s.index(a) + len(a), s.index(b)
    ic = {k: f'<svg viewBox="0 0 220 70" aria-hidden="true">{m["icon"]}</svg>' for M in metas.values() for k, m in M.items()}
    ex = {k: {'title': m['title'], 'topic': m['topic'], 'lv': m['lv']} for M in metas.values() for k, m in M.items()}
    sj = {S['id']: {'name': S['name'], 'grade': S['grade'], 'cls': 'chem', 'icon': S['icon'], 'file': S['file'], 'desc': S['desc'], 'units': [{'id': u['id'], 'no': u['no'], 'name': u['name'], 'exps': [k for k in u['exps'] if k in ex]} for u in S['units']]} for S in SUBJ}
    icons = json.loads(rd(H + 'subjects_icons.json'))
    D = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
    s = s[:i] + f"\nObject.assign(ICON, {D({**icons, **ic})});\nObject.assign(EXPS, {D(ex)});\nObject.assign(SUBJ, {D(sj)});\n" + s[j:]
    open(p, 'w', encoding='utf-8').write(s)

M = {S['id']: page(S) or {} for S in SUBJ}
if '/* CHEM-BEGIN */' in rd(R + 'index.html'): index(M)
