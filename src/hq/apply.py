"""통합과학 쪽(integrated.html)에 고품질 방과 재질을 넣는다: python3 src/hq/apply.py
실험의 규칙은 integrated.html에서 직접 고치고, 보이는 모습은 src/hq/hq.js(공통)와 src/hq/int.js(통합과학 기구)에서 고친 뒤 이 명령을 다시 부른다."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from patch import put, ver, R
p = R + (sys.argv[1] if len(sys.argv) > 1 else 'integrated.html'); s = open(p, encoding='utf-8').read()
s = put(s, ['int.js'], ("  EXP = acid; acid.g.visible = true;\n", "  hqDressInt(); EXP = acid; acid.g.visible = true;\n"))
for a, b in [("[0.1, 1.4, 2.6].flatMap(z => [-1.1, 1.1].map(x =>", "[0.3, 2.1, 3.9].flatMap(z => [-2.1, 0, 2.1].map(x =>"), ("SP_SKY = V3(-2.595, 0.62, 0.55)", "SP_SKY = V3(-3.7, 0.75, 1.15)")]:
    if a in s: s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print(os.path.basename(p), len(s), ver())
