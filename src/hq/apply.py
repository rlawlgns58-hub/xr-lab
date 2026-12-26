"""과목 한 쪽에 고품질 방과 재질을 넣는다: python3 src/hq/apply.py [integrated|earth|space|system ...]  (없으면 네 쪽 모두)
실험의 규칙은 그 HTML에서 직접 고치고, 보이는 모습은 src/hq/hq.js(공통), int.js(통합과학과 공통 기구), geo.js(지구과학 세 교과)에서 고친 뒤 이 명령을 다시 부른다."""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from patch import put, ver, R
for n in sys.argv[1:] or ['integrated', 'earth', 'space', 'system']:
    p = R + n + '.html'; s = open(p, encoding='utf-8').read(); m = re.search(r"\n  (?:hqDressInt\(\); )?(EXP = \w+; \w+\.g\.visible = true;[^\n]*\n)", s)
    s = put(s, ['int.js'] if n in ('integrated', 'zint') else ['int.js', 'geo.js'], ('  ' + m[1], '  hqDressInt(); ' + m[1]))
    if n in ('integrated', 'zint'):
        for a, b in [("[0.1, 1.4, 2.6].flatMap(z => [-1.1, 1.1].map(x =>", "[0.3, 2.1, 3.9].flatMap(z => [-2.1, 0, 2.1].map(x =>"), ("SP_SKY = V3(-2.595, 0.62, 0.55)", "SP_SKY = V3(-3.7, 0.75, 1.15)")]: s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s); print(n, len(s), ver())
