"""튜토리얼 2(tutorial2.html, 실험 기구 기초 사용법)를 만든다: python3 src/tut2/build.py
화학 페이지의 엔진과 기구(src/chem/build.py, kit.js)에 이 폴더의 네 실험을 넣고, 고품질 방과 재질(src/hq)을 입힌다. 다른 페이지는 바꾸지 않는다."""
import json, os, re, sys
T = os.path.dirname(os.path.abspath(__file__)) + '/'; R = os.path.abspath(T + '../..') + '/'
sys.path.insert(0, R + 'src/hq'); from patch import put, ver
rd = lambda p: open(p, encoding='utf-8').read()
src = rd(R + 'src/chem/build.py'); ns = {'__file__': R + 'src/chem/build.py'}; src = src[:src.index('M = {S[')].replace("H + k + '.js'", 'EXPDIR + k + \'.js\''); ns['EXPDIR'] = T; exec(src, ns)
KEYS = ['tmic', 'tcyl', 'tbur', 'tbal']
S = {'id': 'tut2', 'name': '실험 기구 튜토리얼', 'file': 'tutorial2.html', 'units': [{'id': 't', 'no': '', 'name': '실험 기구', 'exps': KEYS}]}
ns['page'](S); p = R + 'tutorial2.html'; s = rd(p)
def sub(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
s = re.sub(r'<title>.*?</title>', '<title>튜토리얼 2 · 실험 기구 기초 사용법</title>', s, count=1); s = re.sub(r'<h2 id="stTitle">.*?</h2>', '<h2 id="stTitle">튜토리얼 2 · 실험 기구 기초 사용법</h2>', s, count=1)
i = s.index('/*META') if '/*META' in s else s.index("\nconst EXPS = CKX"); assert '/*META' not in s
j = s.index('\nconst META = ') if '\nconst META = ' in s else s.index('const META = ')
k = s.index("ckExp({\n    key: 'tmic'"); k = s.rindex('\n{\n', 0, k); s = s[:k] + '\n' + rd(T + 'base.js') + s[k:]
# 단계가 하나뿐이라 단계 고르기를 뺀다
sub("const LV_PICK = {};", 'const LV_PICK = ' + json.dumps({k: [0] for k in KEYS}) + ';'); sub("const LV_NAME = ['기본', '심화'];", "const LV_NAME = ['연습'];")
sub("lv > 0 ? p[1] : p[0]; };", '(lv > 0 && p[1]) || p[0]; };'); sub("g.fillText('단계', 44, ly);", ''); sub("lvPick(menuSel.exp).forEach((lv, i) => sbtn(s, g, 'm-lv' + i", "[].forEach((lv, i) => sbtn(s, g, 'm-lv' + i"); sub("const dy = ly + 14 + lbh + (compact ? 32 : 44)", 'const dy = ly + 14')
sub("g.fillText('실험 고르기', 44, tabsEnd + 34);", "g.fillText('익힐 기구 고르기', 44, tabsEnd + 34);"); sub("g.fillText('단원', 44, 150);", ''); sub("'이 실험 시작하기'", "'이 기구 시작하기'")
sub('    <div class="seg" role="radiogroup" aria-label="단계">', '    <div class="seg" role="radiogroup" aria-label="단계" hidden style="display:none">')
sub('← 과목·단원 다시 고르기', '← 첫 화면으로'); sub('실험과 단계를 고르세요. 헤드셋에서는', '익힐 기구를 고르세요. 순서는 상관없어요. 헤드셋에서는')
sub("get EXP() { return EXP; }, get studentName()", "mini: true, get EXP() { return EXP; }, get studentName()")
s = put(s, ['chem.js', '../tut2/look.js'], ("  hqDressChem(); EXP = CKX.tmic; EXP.g.visible = true;\n", "  t2Dress(); EXP = CKX.tmic; EXP.g.visible = true;\n"))
open(p, 'w', encoding='utf-8').write(s); print('tutorial2.html', len(s), ver())
