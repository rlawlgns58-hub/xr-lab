"""고품질 견본 페이지(sample.html)를 만든다: python3 src/hq/build.py
화학 페이지(src/chem)의 몰질량 측정 실험 하나에 hq.js(미리 계산한 과학실, 실제 재질)를 붙인다. 다른 페이지는 바꾸지 않는다."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from patch import put, ver, R
src = open(R + 'src/chem/build.py', encoding='utf-8').read(); ns = {'__file__': R + 'src/chem/build.py'}
exec(src[:src.index('M = {S[')], ns)
S = json.loads(json.dumps(next(s for s in ns['SUBJ'] if s['id'] == 'chem'))); S['file'] = 'sample.html'; S['units'] = [{**u, 'exps': [k for k in u['exps'] if k == 'cmole']} for u in S['units']]; S['units'] = [u for u in S['units'] if u['exps']]
ns['page'](S); p = R + 'sample.html'; s = open(p, encoding='utf-8').read()
s = re.sub(r"<title>.*?</title>", '<title>고품질 견본 · 몰질량 측정</title>', s, count=1)
s = put(s, ['chem.js'], ("  EXP = CKX.cmole; EXP.g.visible = true;\n", "  EXP = CKX.cmole; hqDress(EXP); EXP.g.visible = true;\n"))
open(p, 'w', encoding='utf-8').write(s); print('sample.html', len(s), ver())
