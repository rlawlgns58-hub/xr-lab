/*META {"key":"cstoi","title":"화학 반응에서의 양적 관계","topic":"화학 반응식과 양적 관계 · 탐구 활동 · 교과서 40~41쪽","menu":"탄산 칼슘과 염산의 양적 관계 (40쪽)","lv":["교과서 탐구 그대로: 탄산 칼슘 1.00 g, 2.00 g, 3.00 g을 염산 80 mL와 반응시키고, 반응 전후의 질량 차이로 발생한 이산화 탄소의 양을 구해요. 두 물질의 몰비를 화학 반응식의 계수비와 비교해요.","염산의 농도를 0.5 M로 줄이고 탄산 칼슘을 4.00 g까지 늘려요. 어느 순간부터 이산화 탄소가 더 나오지 않는 까닭을 한계 반응물로 설명해요."],"icon":"<path d='M88 14 L88 28 L66 60 Q64 64 70 64 L118 64 Q124 64 122 60 L100 28 L100 14 Z' fill='#eaf6fb' stroke='#5b7a86' stroke-width='1.6'/><path d='M78 44 L70 60 Q70 62 74 62 L114 62 Q118 62 118 60 L110 44 Z' fill='#bfe0ee'/><circle cx='88' cy='54' r='2.4' fill='#fff'/><circle cx='98' cy='50' r='3' fill='#fff'/><circle cx='93' cy='40' r='2' fill='#fff'/><circle cx='95' cy='22' r='2.6' fill='#fff' stroke='#9fc6d6'/><text x='150' y='30' font-size='13' font-weight='700' fill='#a8325f'>CO₂ ↑</text><text x='150' y='52' font-size='12' font-weight='700' fill='#4b6470'>1 : 1</text>"} */
{
  const G0 = [1, 2, 3, 4], fl = l => l ? 4 : 3, TARE = 68, HM = l => l ? 0.5 : 1.0;
  ckExp({
    key: 'cstoi', name: '화학 반응에서의 양적 관계', lv: META.cstoi.lv,
    fresh: () => ({ fl: {} }),
    card: [['탄산 칼슘과 염산', 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂', '묽은 염산이 튀지 않게 플라스크를 기울여 넣어요'], ['한계 반응물 찾기', 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂', '염산은 0.5 M, 80 mL예요. HCl은 0.040몰']],
    color: (X, k, s) => (s.n.CaCO3 || 0) > 0.05 ? [0.93, 0.95, 0.96, 0.62] : [0.86, 0.94, 0.98, 0.3],
    mass: (X, v) => v.c.tare + v.s.ml + ((X.S.fl[v.name] || {}).add || 0) - (v.s.g || 0),
    build(X, G, L) {
      ckBalance(X, 'b', { x: 0.03, z: -0.05, w: 0.14 }); ckGear(X, 0.34, 0.0);
      for (let i = 0; i < 4; i++) ckVessel(X, 'f' + i, { shape: 'erlen', r: 0.034, h: 0.098, x: i === 3 ? 0.055 : -0.27 + i * 0.108, z: i === 3 ? -0.25 : -0.21, lab: '묽은 염산', sub: '80 mL', lw: 0.036, ly: 0.018, tare: TARE, keepIn: '플라스크 속 용액은 쏟지 않아요. 똑바로 세워 옮겨요', name: `플라스크 ${'ABCD'[i]}`, lv: i === 3 ? 1 : undefined, init: l => ({ ml: 80, n: { HCl: 80 * HM(l) } }), });
      for (let i = 0; i < 4; i++) { const v = X.vs['f' + i], t = csLabel('ABCD'[i], null, 0.02, '#23292c', '#ffffff'); t.position.set(0, 0.056, v.rAt(0.056) + 0.002); v.root.add(t); v.fizzS = 0.0012; }
      ckJar(X, 'ca', { x: -0.29, z: -0.02, k: 'CaCO3', col: 0xf6f7f5, lab: '탄산 칼슘', sub: 'CaCO₃ 가루', h: 0.045, r: 0.03 });
      ckHolder(X, 'spoon', { x: -0.2, z: 0.1, cap: 1.6, back: 0.15, yaw: 0.3 });
      for (let i = 0; i < 4; i++) ckHolder(X, 'p' + i, { form: 'paper', x: -0.09 + i * 0.09, z: 0.13, lv: i === 3 ? 1 : undefined });
      ckScreen(X, G, { x: 0.31, z: -0.19, ry: -0.38, w: 0.3, cw: 960, ch: 660, key: () => JSON.stringify(X.S.fl) + X.lv() + X.now, draw: (g, W, H) => draw(X, g, W, H) });
    },
    onTake(X, k, f) { const F = X.S.fl[k], s = X.vs[k].s; if (F && F.add) F.add *= 1 - f; s.g = (s.g || 0) * (1 - f); },
    onPowder(X, to, k, g) { const F = X.S.fl[to] || (X.S.fl[to] = {}); if (F.m0 == null && ckNowGap(X, 'nom0', 4000)) X.warn('반응 전 플라스크의 질량을 아직 재지 않았어요. 되돌리기로 돌아가 먼저 재어요'); F.add = (F.add || 0) + g; },
    step(X, dt) {
      const S = X.S, B = X.bal.b; X.now = '';
      for (let i = 0; i < fl(X.lv()); i++) {
        const k = 'f' + i, v = X.vs[k], s = v.s, c = s.n.CaCO3 || 0, h = s.n.HCl || 0; let r = 0;
        if (c > 1e-3 && h > 1e-3) { r = Math.min(c, h / 2, (0.35 + 0.16 * c) * Math.min(1, h / 12 + 0.15) * dt); s.n.CaCO3 = c - r; s.n.HCl = h - 2 * r; s.n.CaCl2 = (s.n.CaCl2 || 0) + r; s.g = (s.g || 0) + r * 0.044 * 0.985; }
        v.fizz += (clamp(r / dt / 2.4, 0, 1) - v.fizz) * Math.min(1, dt * 5); if (r && v.fizz > 0.05 && ckNowGap(X, 'fz' + k, 240)) tone(5200 + Math.random() * 1500, 3000, 0.09, 0.006 * v.fizz, 'triangle');
        const F = S.fl[k]; if (F && F.add && !F.done && (s.n.CaCO3 < 2e-3 || s.n.HCl < 2e-3)) { F.done = true; log(s.n.CaCO3 > 0.5 ? `플라스크 ${'ABCD'[i]}: 거품이 멎었는데 탄산 칼슘이 남아 있어요` : `플라스크 ${'ABCD'[i]}: 거품이 멎고 탄산 칼슘이 모두 녹았어요`, true); X.changed(); }
      }
      const q = B.items()[0]; if (!q) { X.st = 0; return; } if (q.v && B.items().length === 1) {
        const k = q.v.name, F = S.fl[k] || (S.fl[k] = {}); X.st = B.steady ? (X.st || 0) + dt : 0; X.now = k;
        if (X.st > 0.7) {
          const tared = Math.abs(B.s.tare) > 0.004; if (tared) { if ((F.m0 == null || (F.done && F.m1 == null)) && ckNowGap(X, 'tr', 5000)) X.warn('0점이 맞지 않아요. 저울을 비우고 [0점]을 눌러요'); return; }
          if (F.m0 == null && !F.add) { recordUndo('질량 기록'); F.m0 = +B.val.toFixed(2); chime(); log(`반응 전 플라스크 ${'ABCD'[+k[1]]}: ${B.val.toFixed(2)} g`, true); X.changed(); }
          else if (F.done && F.m1 == null && F.m0 != null) { recordUndo('질량 기록'); F.m1 = +B.val.toFixed(2); chime(); log(`반응 후 플라스크 ${'ABCD'[+k[1]]}: ${B.val.toFixed(2)} g. 이산화 탄소 ${(F.m0 + F.add - F.m1).toFixed(2)} g이 빠져나갔어요`, true); X.changed(); }
        }
      } else X.st = 0;
    },
    steps: (X, l) => { const F = Array.from({ length: fl(l) }, (_, i) => X.S.fl['f' + i] || {}), N = fl(l), c = k => F.filter(k).length, tg = G0.slice(0, N).every(m => F.some(f => f.m1 != null && Math.abs(f.add - m) < 0.13)) && F.every(f => f.m1 != null); const pp = G0.slice(0, N).filter(m => Object.values(X.S.hd).some(q => q.k && Math.abs(q.g - m) < 0.09)).length; if (pp === N) X.S.f.pap = 1; return [['보안경·실험용 장갑 착용하기', X.S.f.gear], [`탄산 칼슘 ${G0.slice(0, N).join('·')} g을 시약포지에 덜기`, X.S.f.pap || c(f => f.add) === N, `${Math.max(pp, c(f => f.add))}/${N}`], ['염산이 든 플라스크 질량 재기 (반응 전)', c(f => f.m0 != null) === N, `${c(f => f.m0 != null)}/${N}`], ['플라스크마다 탄산 칼슘을 하나씩 넣기', c(f => f.add) === N, `${c(f => f.add)}/${N}`], ['거품이 멎으면 다시 질량 재기 (반응 후)', tg, `${c(f => f.m1 != null)}/${N}`]]; },
    mis: [[['세 가지 양에서 발생한 이산화 탄소의 질량 구하기', 2, 3, 4]], [['탄산 칼슘 1~4 g에서 발생한 이산화 탄소 비교하기', 2, 3, 4]]],
    cond: (X, l) => `묽은 염산 ${HM(l).toFixed(1)} M, 80 mL · 25 ℃`, read: X => `저울 ${X.bal.b.val.toFixed(2)} g`,
    table: (X, l) => ({ cols: [['플라스크', 110], ['CaCO₃(g)', 110], ['반응 전(g)', 120], ['반응 후(g)', 120], ['CO₂(g)', 100], ['CaCO₃(몰)', 120], ['CO₂(몰)', 110]], rows: ['A', 'B', 'C', 'D'].slice(0, fl(l)).map((n, i) => [n, X.S.fl['f' + i]]).filter(([, f]) => f && f.m0 != null).map(([n, f]) => { const c = f.m1 != null ? f.m0 + f.add - f.m1 : null; return [n, f.add ? f.add.toFixed(2) : '–', f.m0.toFixed(2), f.m1 != null ? f.m1.toFixed(2) : '–', c != null ? c.toFixed(2) : '–', f.add ? (f.add / 100).toFixed(3) : '–', c != null ? (c / 44).toFixed(3) : '–']; }), empty: '저울에 플라스크를 올리면 질량이 자동으로 기록돼요' }),
    graph: (X, l) => { const p = Object.values(X.S.fl).filter(f => f.m1 != null).map(f => [f.add / 100, (f.m0 + f.add - f.m1) / 44]).sort((a, b) => a[0] - b[0]); return { title: 'CaCO₃와 CO₂의 양(몰)', xLabel: 'CaCO₃(몰)', yLabel: 'CO₂(몰)', xMin: 0, xMax: l ? 0.045 : 0.035, yMin: 0, yMax: l ? 0.03 : 0.035, pts: p.length ? [[0, 0], ...p] : [], dots: true, color: '#a8325f', empty: '반응 후 질량까지 재면 점이 찍혀요' }; },
    concl: (X, l) => l ? ['HCl 0.040몰과 남김없이 반응하는 탄산 칼슘은 {0.020몰(2 g)|0.040몰(4 g)|0.010몰(1 g)}이다.', '탄산 칼슘을 3 g, 4 g으로 늘려도 이산화 탄소가 더 나오지 않은 까닭은 {염산|탄산 칼슘|이산화 탄소}이 모두 반응했기 때문이다.', '이때 먼저 모두 소모되어 생성물의 양을 정하는 물질을 {한계 반응물|촉매|지시약}이라고 한다.'] : ['플라스크의 질량이 줄어든 까닭은 {이산화 탄소|수증기|염화 수소}가 공기 중으로 빠져나갔기 때문이다.', '반응한 탄산 칼슘과 생성된 이산화 탄소의 몰비는 약 {1:1|1:2|2:1}이다.', '이 몰비는 화학 반응식의 {계수비|질량비|화학식량의 비}와 같다.'],
    help: ['빈 저울이 0.00 g일 때 플라스크를 올리면 질량이 기록돼요. 시약포지는 저울에 올려 [0점]을 누른 뒤 탄산 칼슘을 덜어요. 시약포지를 플라스크 입구 위에서 기울이면 거품이 나요. 거품이 멎으면 플라스크를 다시 저울에 올려요. 저울을 비우고 [0점]을 눌러 두는 것을 잊지 마세요.', '플라스크가 네 개로 늘고 염산은 0.5 M로 묽어졌어요. 탄산 칼슘이 바닥에 남는 플라스크를 찾아보세요.']
  });
  function draw(X, g, W, H) {
    const l = X.lv(), S = X.S; g.fillStyle = '#fff'; g.font = `800 40px ${FONT}`; g.fillText('질량 차이로 CO₂의 양 구하기', 34, 62); g.fillStyle = '#9fb3bb'; g.font = `600 27px ${FONT}`; g.fillText('CO₂ = 반응 전 질량 + CaCO₃ − 반응 후 질량', 34, 106);
    const N = fl(l), h = 484 / N; for (let i = 0; i < N; i++) { const f = S.fl['f' + i] || {}, y = 136 + i * h; g.fillStyle = X.now === 'f' + i ? '#24404a' : '#1b2a30'; rr(g, 24, y, W - 48, h - 14, 16); g.fill(); g.fillStyle = '#fff'; g.font = `800 38px ${FONT}`; g.fillText('ABCD'[i], 48, y + h / 2 + 4); g.font = `700 29px ${FONT}`; g.fillStyle = '#c9d6da'; const t = f.m0 == null ? '저울에 올려 반응 전 질량을 재요' : !f.add ? `반응 전 ${f.m0.toFixed(2)} g` : f.m1 == null ? `${f.m0.toFixed(2)} + ${f.add.toFixed(2)} − ?` : `${f.m0.toFixed(2)} + ${f.add.toFixed(2)} − ${f.m1.toFixed(2)}`; g.fillText(t, 110, y + h / 2 + 4); g.textAlign = 'right'; if (f.m1 != null) { g.fillStyle = '#7dffb2'; g.font = `800 38px ${FONT}`; g.fillText(`${(f.m0 + f.add - f.m1).toFixed(2)} g`, W - 48, y + h / 2 + 4); } else if (f.add) { g.fillStyle = f.done ? '#ffd166' : '#8fd0ff'; g.font = `700 29px ${FONT}`; g.fillText(f.done ? '저울에 올려요' : '반응 중', W - 48, y + h / 2 + 4); } g.textAlign = 'left'; }
    g.fillStyle = '#8fa1a9'; g.font = `600 25px ${FONT}`; g.fillText('CO₂ 44 g = 1몰,  CaCO₃ 100 g = 1몰', 34, H - 18);
  }
}
