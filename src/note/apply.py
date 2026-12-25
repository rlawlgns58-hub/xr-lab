"""실험 노트(note.js)를 실험실 엔진에 연결한다: python3 src/note/apply.py
integrated, earth, space, system.html에(tutorial.html은 사진기만 쓰므로 버전 표시만) 한 번만 적용된다(이미 적용된 파일은 버전 표시만 바꾼다).
화학 세 쪽은 earth.html을 바탕으로 만들어지므로 이어서 src/chem/build.py를 실행한다."""
import os, re, hashlib
R = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..') + '/'
rd = lambda p: open(R + p, encoding='utf-8').read()
ver = lambda p: hashlib.sha1(rd(p).encode()).hexdigest()[:8]
_n = re.sub(r"send\.js\?v=\w+'", f"send.js?v={ver('send.js')}'", rd('note.js')); _n = re.sub(r"think\.js\?v=\w+'", f"think.js?v={ver('think.js')}'", _n); open(R + 'note.js', 'w', encoding='utf-8').write(_n)
V = ver('note.js')

INIT = """  NOTE = initNote({ THREE, V3, scene, labRoot, labInv, renderer, camera, screens, M, FONT, rr, sbtn, fitFont, wrapText, checkMark, canvasTex, log, tone, tick, clamp, RoundedBoxGeometry, inputs, allGrabs, animTo, restFree, isShown, own, state, conclOf, conclState, cellText, lvName, recordUndo, checkMissions, markScreens, sharpenText, zvClose, ROOMY
    kind: 'sci', trayAt: V3(0.55, 0, 0.255), get EXP() { return EXP; }, get studentName() { return studentName; }, repick() { pickFor = null; }, howtoClose() { if (howto.open) howtoClose(); }, mouseRay() { raycaster.setFromCamera(mouse, camera); return raycaster.ray; }PRED });
"""

def patch(f):
    s = rd(f)
    if "from './note.js" in s:
        if f != 'integrated.html' and 'zvClose, roomyText,' not in s: s = s.replace('sharpenText, zvClose,\n', 'sharpenText, zvClose, roomyText,\n')
        s = re.sub(r"from './note\.js\?v=\w+'", f"from './note.js?v={V}'", s); open(R + f, 'w', encoding='utf-8').write(s); print(f, 'version', V); return
    def sub(x, y, n=1):
        nonlocal s
        assert s.count(x) == n, (f, s.count(x), x[:100]); s = s.replace(x, y)
    x = "import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';\n"
    sub(x, x + f"import {{ initNote }} from './note.js?v={V}';\n")
    sub("let EXP = null;\n", "let EXP = null, NOTE = null;\n")
    sub("function activeGrabs() { return EXP.grabs; }", "const agc = { e: null, n: -1, a: [] };\nfunction activeGrabs() { if (!NOTE) return EXP.grabs; if (agc.e !== EXP || agc.n !== EXP.grabs.length) { agc.e = EXP; agc.n = EXP.grabs.length; agc.a = [...EXP.grabs, ...NOTE.grabs]; } return agc.a; } // the notebook's camera and particle lens belong to every experiment")
    sub("...EXP.pickables, ...ZOOMV.btns]", "...EXP.pickables, ...(NOTE ? NOTE.picks : []), ...ZOOMV.btns]")
    sub("tabs.push(['howto', '조작법']);", "tabs.push(['howto', '조작법']); if (NOTE) tabs.push(['note', '노트']); const tw1 = tabs.length > 4 ? 112 : 130;")
    sub("W - 40 - (tabs.length - i) * 136 + 6, 36, 130, 60, label, { on: s.page === id,", "W - 40 - (tabs.length - i) * (tw1 + 6) + 6, 36, tw1, 60, label, { on: s.page === id || (id === 'note' && NOTE.open),")
    sub("if (id === 'howto') howtoOpen(true); else s.page = id;", "if (id === 'howto') howtoOpen(true); else if (id === 'note') NOTE.toggle(); else s.page = id;")
    sub("  hist.past.length = 0; hist.future.length = 0; res.page = 0;", "  hist.past.length = 0; hist.future.length = 0; res.page = 0; if (NOTE) NOTE.start();")
    sub("  glideBegin(dt); veilTick(dt);", "  if (NOTE) NOTE.tick(dt, now);\n  glideBegin(dt); veilTick(dt);")
    sub("disabled: !hist.future.length }, { id: 'sheet'", "disabled: !hist.future.length }, { id: 'shot', label: '사진 찍기' }, { id: 'note', label: '실험 노트', pressed: !!(NOTE && NOTE.open) }, { id: 'sheet'")
    sub("else if (id === 'sheet') toggleDrawer();", "else if (id === 'sheet') toggleDrawer(); else if (id === 'shot') NOTE.shoot('eye'); else if (id === 'note') NOTE.toggle();")
    i = s.index("  if (Q_EXP) { stSel.exp = Q_EXP;"); pred = ''
    if f == 'integrated.html':  # its first report code moves into note.js
        a = s.index("/* ================= 실험 보고서 ================="); b = s.index("/* ================= main loop ================= */"); s = s[:a] + s[b:]
        i = s.index("  if (Q_EXP) { stSel.exp = Q_EXP;")
        pred = ", predText: () => EXP === em && em.predict ? EM_SCEN.map((sc, i) => em.preds[i] ? `${sc.t}: ${em.preds[i]}` : '').filter(Boolean).join(', ') : ''"
    s = s[:i] + INIT.replace('PRED', pred).replace(' ROOMY', '' if f == 'integrated.html' else ' roomyText,') + s[i:]
    if f == 'integrated.html':
        sub("click: () => { repOpen(); } });", "click: () => NOTE.go('rep') });"); sub("else if (id === 'report') repOpen(); ", ""); sub("$('#btnReport').addEventListener('click', () => repOpen());", "$('#btnReport').addEventListener('click', () => NOTE.openReport());")
        sub(" if (rep.open) repClose();", "", s.count(" if (rep.open) repClose();")); sub("window.__lab = { rep, repOpen, repData, repPack, repMake, grab,", "window.__lab = { NOTE, grab,")
        s = re.sub(r"\{ id: 'report', label: '보고서'[^}]*\}, ?", '', s); assert 'repOpen' not in s and 'repClose' not in s, [m.start() for m in re.finditer('repOpen|repClose', s)]
    else:
        sub("window.__lab = { grab,", "window.__lab = { NOTE, grab,")
        sub('<div class="row"><button id="btnCopy">', '<div class="row"><button id="btnReport" class="primary">보고서 만들기</button><button id="btnCopy">')
        x = "$('#btnCopy').addEventListener("; assert s.count(x) == 1; s = s.replace(x, "$('#btnReport').addEventListener('click', () => NOTE.openReport());\n" + x)
    open(R + f, 'w', encoding='utf-8').write(s); print(f, 'connected', V)

s = rd('report.html'); open(R + 'report.html', 'w', encoding='utf-8').write(re.sub(r"note\.js\?v=\w+'", f"note.js?v={V}'", s))
for f in ['integrated.html', 'earth.html', 'space.html', 'system.html', 'tutorial.html']: patch(f)
