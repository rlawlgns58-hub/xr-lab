/*META {"key":"cmole","title":"몰질량과 물질의 양 측정하기","topic":"몰 · 탐구 활동 · 교과서 30~31쪽","menu":"몰질량 측정 (30쪽)","lv":["교과서 탐구 그대로: 카드에서 고른 n(0.1~0.4몰)에 맞추어 염화 나트륨과 설탕의 질량을 계산하고, 시약포지와 전자저울로 그 질량만큼 정확히 덜어 내요.","물과 에탄올 n몰의 질량을 비커와 스포이트로 정확히 재고, 네 물질 n몰에 들어 있는 분자 수와 질량비를 비교해요."],"icon":"<rect x='62' y='44' width='96' height='18' rx='4' fill='#eef1f3' stroke='#8a979d'/><rect x='70' y='38' width='80' height='6' rx='2' fill='#b9c2c6'/><path d='M84 36 L110 28 L136 36 Z' fill='#fff' stroke='#9aa6ac'/><path d='M98 32 Q110 18 122 32 Z' fill='#e8eef0' stroke='#b9c2c6'/><rect x='92' y='49' width='36' height='9' rx='2' fill='#c9dcc4'/><text x='110' y='57' font-size='8' font-weight='700' text-anchor='middle' fill='#16231a'>5.84 g</text>"} */
{
  const SUB = [{ k: 'NaCl', nm: '염화 나트륨', f: 'NaCl', M: 58.4 }, { k: 'C12H22O11', nm: '설탕', f: 'C₁₂H₂₂O₁₁', M: 342.3 }, { k: 'H2O', nm: '물', f: 'H₂O', M: 18.0 }, { k: 'C2H5OH', nm: '에탄올', f: 'C₂H₅OH', M: 46.1 }];
  const at = l => l ? [2, 3] : [0, 1], tol = 0.02;
  const X = ckExp({
    key: 'cmole', name: '몰질량과 물질의 양 측정하기', lv: META.cmole.lv,
    fresh: () => ({ n: 0, sel: null }), keep: ['n', 'sel'],
    card: [['두 가지 고체 n몰의 질량', '질량(g) = 물질의 양(mol) × 몰질량(g/mol)', '시약을 맛보거나 맨손으로 만지지 않아요'], ['두 가지 액체 n몰의 질량', '몰질량: 물 18.0 g/mol, 에탄올 46.1 g/mol', '에탄올은 불에 잘 타요. 불 가까이에 두지 않아요']],
    color: (X, k, s) => (s.n.C2H5OH || 0) > (s.n.H2O || 0) ? [0.93, 0.96, 1, 0.24] : [0.8, 0.92, 1, 0.32],
    mass: (X, v) => v.c.tare + (v.s.n.H2O || 0) * 0.018 + (v.s.n.C2H5OH || 0) * 0.0461,
    build(X, G, L) {
      ckBalance(X, 'b', { x: 0.02, z: -0.07 }); ckGear(X, 0.33, -0.02);
      ckJar(X, 'nacl', { x: -0.27, z: 0.02, k: 'NaCl', col: 0xfbfcfc, lab: '염화 나트륨', sub: 'NaCl', lv: 0, h: 0.055, r: 0.031, g: 110 }); ckJar(X, 'suc', { x: -0.27, z: -0.1, k: 'C12H22O11', col: 0xf5f1e6, lab: '설탕', sub: 'C₁₂H₂₂O₁₁', lv: 0, h: 0.085, r: 0.04, g: 270 });
      ckHolder(X, 'spoon', { x: -0.16, z: 0.08, v: 5, yaw: 0.25, lv: 0 });
      ckHolder(X, 'p0', { form: 'paper', size: 0.13, x: 0.0, z: 0.11, lv: 0, up: 0.0016 }); ckHolder(X, 'p1', { form: 'paper', size: 0.13, x: 0.0, z: 0.11, lv: 0 });
      ckVessel(X, 'w', { shape: 'beaker', r: 0.024, h: 0.052, x: -0.06, z: 0.09, lab: '물', lv: 1, tare: 32, name: '물 비커' }); ckVessel(X, 'e', { shape: 'beaker', r: 0.024, h: 0.052, x: 0.04, z: 0.1, lab: '에탄올', lv: 1, tare: 32, name: '에탄올 비커' });
      ckDropper(X, 'dw', { x: -0.27, z: -0.12, lab: '증류수', sub: 'H₂O', n: { H2O: 1000 / 18 }, cap: 5, drop: 0.05, fast: true, lv: 1, col: [0.8, 0.92, 1, 0.35] }); ckDropper(X, 'de', { x: -0.27, z: 0.0, lab: '에탄올', sub: 'C₂H₅OH', n: { C2H5OH: 789 / 46.1 }, cap: 5, drop: 0.05, fast: true, lv: 1, glass: 0x8a5a2a });
      ckVessel(X, 'ws', { shape: 'beaker', r: 0.027, h: 0.06, x: -0.17, z: -0.05, lab: '증류수', sub: '부어 써요', lv: 1, tare: 38, name: '증류수', init: { ml: 60, n: { H2O: 60000 / 18 } } });
      ckWaste(X, { x: 0.17, z: 0.15, r: 0.024, h: 0.045 });
      ckScreen(X, G, { x: 0.29, z: -0.16, ry: -0.35, w: 0.27, cw: 900, ch: 620, key: () => `${X.S.n}|${X.S.recs.length}|${X.lv()}|${X.bal.b.t}`, draw: (g, W, H) => draw(X, g, W, H) });
      for (let i = 0; i < 4; i++) ckButton(X, G, { x: -0.105 + i * 0.05, z: 0.215, w: 0.042, d: 0.03, label: `0.${i + 1}몰`, col: 0x7a4cc9, click: () => pick(X, (i + 1) / 10) });
      csFlat(G, '카드 뽑기: 몇 몰을 잴까요?', null, -0.03, 0.247, 0.17);
      ckButton(X, G, { x: 0.17, z: 0.06, w: 0.06, d: 0.032, label: '기록하기', col: 0x0e7a66, click: () => rec(X) });
    },
    steps: (X, l) => { const S = X.S, D = at(l).map(i => S.recs.some(r => r.i === i)); return [['보안경·실험용 장갑 착용하기', S.f.gear], ['카드에서 물질의 양(몰) 고르기', S.n > 0, S.n ? `${S.n}몰` : ''], [l ? '빈 비커를 저울에 올리고 0점 맞추기' : '시약포지를 저울에 올리고 0점 맞추기', S.f['t' + l] || (D[0] && D[1])], ...at(l).map((i, k) => [`${SUB[i].nm} ${S.n || 'n'}몰의 질량 재고 기록하기`, D[k], S.n ? `${(S.n * SUB[i].M).toFixed(2)} g` : ''])]; },
    mis: [[['고른 양(몰)만큼 두 고체의 질량을 정확히 재기', 3, 4]], [['고른 양(몰)만큼 두 액체의 질량을 정확히 재기', 3, 4]]],
    step(X) { const B = X.bal.b; if (!X.S.f['t' + X.lv()] && B.s.tare > 0.3 && B.items().length && Math.abs(B.raw) < 0.05) X.flag('t' + X.lv()); },
    cond: (X, l) => `${X.S.n ? `${X.S.n}몰` : '몰수 고르는 중'} · 화학식량으로 계산`, read: X => `저울 ${X.bal.b.val.toFixed(2)} g`,
    table: (X, l) => ({ cols: [['물질', 190], ['몰질량(g/mol)', 160], ['양(mol)', 110], ['계산한 질량', 150], ['잰 질량', 130], ['입자 수', 170]], rows: X.S.recs.map(r => [SUB[r.i].nm, SUB[r.i].M.toFixed(1), r.n.toFixed(1), `${(r.n * SUB[r.i].M).toFixed(2)} g`, `${r.m.toFixed(2)} g`, `${(r.n * 6.02).toFixed(2)}×10²³개`]), empty: '정확히 덜어 내고 [기록하기]를 누르면 기록돼요' }),
    graph: X => { const n = X.S.n || 0.1, R = X.S.recs.filter(r => Math.abs(r.n - n) < 1e-6); return { title: `${n}몰의 질량 비교`, xLabel: '물질', yLabel: '질량(g)', draw(g, x, y, w, h) { const mx = n * 342.3 * 1.12, by = y + h - 26; SUB.forEach((s, j) => { if (j < X.lv() * 2 || j >= X.lv() * 2 + 2) return; const i = j, r = R.filter(q => q.i === i).pop(), cx = x + w * (i % 2 + 0.5) / 2, bh = (r ? r.m : 0) / mx * (h - 50); g.fillStyle = r ? ['#3a8fd6', '#e0a23a', '#1f9f8f', '#7a5cc8'][i] : '#d5dbd8'; g.fillRect(cx - 20, by - Math.max(2, bh), 40, Math.max(2, bh)); g.fillStyle = '#3d4a46'; g.font = `700 15px ${FONT}`; g.textAlign = 'center'; g.fillText(s.nm, cx, by + 18); g.fillText(r ? `${r.m.toFixed(2)} g` : '–', cx, by - Math.max(2, bh) - 7); g.textAlign = 'left'; }); } }; },
    concl: (X, l) => l ? ['같은 양(mol)이어도 물질마다 질량이 다른 까닭은 {몰질량|부피|온도}이 다르기 때문이다.', '물 0.1몰과 에탄올 0.1몰에 들어 있는 분자 수는 {서로 같다|에탄올이 많다|물이 많다}.', '물 36 g은 {2몰|1몰|0.5몰}이다.'] : ['물질의 질량은 물질의 양(mol)에 {몰질량|아보가드로수|부피}을 곱해 구한다.', '염화 나트륨 0.1몰과 설탕 0.1몰의 질량을 비교하면 {설탕|염화 나트륨}이 더 크다.', '시약포지를 올린 뒤 0점을 맞추면 {시약의 질량|시약과 시약포지의 질량}만 표시된다.'],
    help: ['아래 보라색 버튼으로 0.1~0.4몰 가운데 하나를 골라요. 시약포지를 저울에 올리고 [0점]을 누른 뒤, 약숟가락으로 시약을 떠서 시약포지 위에서 기울여요. 깊이 넣으면 많이, 살짝 대면 조금 떠져요. 양이 많으면 시약병을 들어 부어도 돼요. 많이 넣었으면 빈 숟가락으로 다시 떠서 병에 돌려놓아요. 숟가락은 제자리에 두면 닦여요. 계산한 질량과 맞으면 [기록하기]를 눌러요.', '빈 비커를 저울에 올리고 [0점]을 눌러요. 물은 비커로 대강 부은 뒤 스포이트로 한 방울씩 맞춰요. 에탄올은 스포이트로 넣어요. 스포이트를 계속 누르면 빨리 나와요. 많이 넣었으면 빈 스포이트 끝을 액체에 담가 눌렀다 놓아 빨아들이고 폐액통에 버려요.'],
    how: { hand: [{ i: 'poke', t: '카드·0점·기록 버튼', d: '검지 끝으로 톡 눌러요' }] }
  });
  function pick(X, n) { recordUndo('물질의 양 고르기'); X.S.n = n; log(`카드에서 ${n}몰을 골랐어요. 필요한 질량을 화면에서 확인해요`, true); X.changed(); }
  function now(X) { // which substance lies on the pan
    const B = X.bal.b, q = B.items()[0]; if (!q) return null; if (q.Q) return q.Q.s.g > 0.004 ? { i: SUB.findIndex(s => s.k === q.Q.s.k), g: q.Q.s.g } : null;
    const n = q.v.s.n, k = (n.C2H5OH || 0) > 0 ? 3 : 2; if ((n.C2H5OH || 0) > 1 && (n.H2O || 0) > 1) return { mix: true }; return q.v.s.ml > 0.02 ? { i: k, g: X.d.mass(X, q.v) - q.v.c.tare } : null;
  }
  function rec(X) {
    const S = X.S, q = now(X), B = X.bal.b; if (!S.n) return X.warn('먼저 카드에서 물질의 양을 골라요'); if (!q) return X.warn('저울 위의 시약포지나 비커에 물질을 덜어 내요'); if (q.mix) return X.warn('물과 에탄올이 섞였어요. 새로 하기를 눌러요');
    if (Math.abs(B.raw - q.g) > 0.03) return X.warn('그릇의 질량이 함께 재어졌어요. 빈 그릇으로 0점을 먼저 맞춰요');
    const want = S.n * SUB[q.i].M, d = q.g - want; if (Math.abs(d) > Math.max(0.05, want * tol)) return X.warn(`${SUB[q.i].nm} ${S.n}몰은 ${want.toFixed(2)} g이에요. ${Math.abs(d).toFixed(2)} g ${d > 0 ? '덜어 내요' : '더 넣어요'}`);
    recordUndo('질량 기록'); chime(); log(`${SUB[q.i].nm} ${S.n}몰 = ${q.g.toFixed(2)} g으로 기록했어요`, true); X.rec({ i: q.i, n: S.n, m: +q.g.toFixed(2) });
  }
  function draw(X, g, W, H) {
    const S = X.S, l = X.lv(); g.fillStyle = '#fff'; g.font = `800 38px ${FONT}`; g.fillText('물질의 양(mol)과 질량', 34, 62); g.fillStyle = '#9fb3bb'; g.font = `600 27px ${FONT}`; g.fillText(S.n ? `고른 양: ${S.n}몰` : '카드에서 몇 몰을 잴지 골라요', 34, 106);
    at(l).forEach((i, k) => { const s = SUB[i], y = 136 + k * 168, done = S.recs.some(r => r.i === i && r.n === S.n), q = now(X), on = q && q.i === i; g.fillStyle = on ? '#24404a' : '#1b2a30'; rr(g, 26, y, W - 52, 150, 18); g.fill(); g.fillStyle = '#fff'; g.font = `800 34px ${FONT}`; g.fillText(s.nm, 52, y + 52); g.fillStyle = '#9fd4c8'; g.font = `700 28px ${FONT}`; g.fillText(`${s.f}   몰질량 ${s.M.toFixed(1)} g/mol`, 52, y + 98); g.textAlign = 'right'; g.fillStyle = done ? '#7dffb2' : '#ffd166'; g.font = `800 40px ${FONT}`; g.fillText(S.n ? `${(S.n * s.M).toFixed(2)} g` : '? g', W - 54, y + 62); g.fillStyle = '#c9d6da'; g.font = `600 25px ${FONT}`; g.fillText(done ? '✓ 기록했어요' : on ? `지금 ${q.g.toFixed(2)} g` : `${S.n || 'n'} × ${s.M.toFixed(1)}`, W - 54, y + 108); g.textAlign = 'left'; });
    g.fillStyle = '#c9d6da'; g.font = `600 26px ${FONT}`; g.fillText(l ? '1몰에는 어떤 물질이든 입자가 6.02×10²³개 들어 있어요' : '질량(g) = 물질의 양(mol) × 몰질량(g/mol)', 34, 520); g.fillStyle = '#8fa1a9'; g.fillText(`계산한 값과 ${tol * 100} % 안쪽으로 맞으면 기록할 수 있어요`, 34, 566);
  }
}
