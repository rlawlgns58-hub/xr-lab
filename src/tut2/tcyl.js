/*META {"key":"tcyl","title":"눈금실린더와 메니스커스 읽기","topic":"액체의 부피 · 눈높이 · 스포이트","menu":"눈금실린더","lv":["색을 넣은 물을 눈금실린더에 붓고 스포이트로 30.0 mL에 맞춰요. 실험용 잭으로 실린더를 눈높이까지 올려 메니스커스의 가장 낮은 곳을 읽고, 내려다보고 읽으면 얼마나 달라지는지 확인해요."],"icon":"<path d='M98 4 V58 H124 V4' fill='#eef8fc' stroke='#5b7a86' stroke-width='2'/><path d='M99 27 Q101 33 111 33 Q121 33 123 27 V57 H99 Z' fill='#7fb4ea'/><path d='M88 60 H134' stroke='#5b7a86' stroke-width='5' stroke-linecap='round'/><path d='M112 14 H123 M116 20 H123 M112 33 H123 M116 40 H123 M112 47 H123' stroke='#33454d' stroke-width='1.6'/><path d='M126 33 H160' stroke='#d0342c' stroke-width='2' stroke-dasharray='5 4'/><path d='M164 33 Q174 24 184 33 Q174 42 164 33 Z' fill='#fff' stroke='#33454d' stroke-width='2'/><circle cx='174' cy='33' r='3.6' fill='#33454d'/>"} */
{
  const JK = { x: 0.02, z: -0.09, lo: 0.052, hi: 0.3 }, NM = ['a', 'b'], KN = { a: '빈 실린더', b: '문제 실린더' }, GOAL = 30, EYE = 4;
  const newB = () => +(17.4 + Math.random() * 24).toFixed(1);
  ckExp({
    key: 'tcyl', name: '눈금실린더와 메니스커스 읽기', lv: META.tcyl.lv, fresh: () => ({ h: JK.lo, slot: { a: -1, b: 1 }, ans: 25, qn: 1 }),
    card: [['메니스커스 읽기', '눈높이를 맞추고 가장 낮은 곳을 최소 눈금의 1/10까지 읽어요', '실린더를 든 채 읽지 않고 평평한 곳에 놓고 읽어요']],
    color: () => T2_DYE,
    build(X, G) {
      /* laboratory jack: two pairs of crossed arms between two plates, spread by a screw */
      const J = X.J = new THREE.Group(); J.position.set(JK.x, 0, JK.z); G.add(J); const al = t2Mat(0xb9bfc2, 0.36, { metalness: 0.85 }), W = 0.15, D = 0.11; hqMesh(J, hqSlab(W, D, 0.006, 0.006, 0.001), al, 0, 0, 0).userData.noRest = false; X.top = new THREE.Group(); J.add(X.top); const tp = hqMesh(X.top, hqSlab(W, D, 0.005, 0.006, 0.001), al, 0, -0.005, 0);
      X.arms = []; for (const z of [-1, 1]) for (const s of [-1, 1]) { const m = hqMesh(J, new RoundedBoxGeometry(1, 0.011, 0.003, 2, 0.0014), HM.steel, 0, 0, z * (0.042 - (s > 0 ? 0.0036 : 0))); m.userData.s = s; X.arms.push(m); }
      X.pins = [-1, 1].map(() => { const m = hqMesh(J, new THREE.CylinderGeometry(0.003, 0.003, 0.092, 16), HM.steel); m.rotation.x = Math.PI / 2; return m; });
      X.kn = t2Knob(X, J, { at: V3(0, 0.03, 0.074), axis: 'z', r: 0.021, h: 0.016, mat: t2Mat(0x2b62a8, 0.45), label: '높이 조절 손잡이', undo: '잭 높이 바꾸기', arm: 0.028, msg: '잭의 손잡이를 잡았어요. 오른쪽으로 돌리면 올라가요', snap: () => X.S.h, back: v => { X.S.h = v; }, turn: d => { const S = X.S, n = clamp(S.h - d * 0.018, JK.lo, JK.hi), go = n !== S.h; S.h = n; S.f.jk = 1; return go; } });
      const rod = hqMesh(X.kn.g, new THREE.CylinderGeometry(0.0035, 0.0035, 0.07, 16), HM.steel, 0, 0, -0.037); rod.rotation.x = Math.PI / 2; csFlat(G, '실험용 잭', '파란 손잡이를 돌리면 오르내려요', JK.x, JK.z + 0.108, 0.1);
      /* cylinders: 50 mL, 1 mL a line */
      for (const k of NM) { const v = ckVessel(X, k, { shape: 'cyl', r: 0.0113, h: 0.15, x: k === 'a' ? -0.13 : JK.x + 0.036, z: k === 'a' ? 0.02 : JK.z, max: 54, name: k === 'a' ? '눈금실린더' : '문제 실린더', rate: 16, keepIn: k === 'b' ? '이 실린더는 눈금을 읽을 문제예요' : undefined, noPour: k === 'b', init: { ml: k === 'b' ? newB() : 0 }, ring: true }); t2Meniscus(X, v); t2Scale(X, v, { max: 50, minor: 1, mid: 5, big: 10, numAt: 10, num: m => m, w: 0.021, fs: 0.0054 }); v.o.mass = undefined;
        v.tg2 = csLabel(k === 'a' ? '가' : '나', null, 0.036, k === 'a' ? '#dff1ec' : '#ffe9c4'); v.tg2.position.set(0, 0.161, 0); v.root.add(v.tg2); X.parts.push({ step() { v.tg2.rotation.y = v.fy || 0; v.tg2.visible = !ckHeld(v.o); } }); }
      ckVessel(X, 'w', { shape: 'beaker', r: 0.031, h: 0.078, x: -0.25, z: 0.05, lab: '색소 물', sub: '부어 써요', lw: 0.036, name: '색소 물 비커', rate: 14, init: { ml: 150 } });
      ckDropper(X, 'd', { x: -0.27, z: -0.07, lab: '색소 물', sub: '스포이트', cap: 2, drop: 0.05, fast: true, col: [...T2_DYE.slice(0, 3), 0.55] }); ckWaste(X, { x: -0.17, z: -0.1, r: 0.024, h: 0.045 });
      X.pan = t2Panel(X, { x: 0.31, z: -0.12, ry: -0.42, w: 0.32, cw: 1100, ch: 800, y: 0.04, key: () => { const v = X.vs.b, e = t2Par(v), a = X.vs.a, q = t2Par(a); return [e.deg.toFixed(0), q.deg.toFixed(0), a.s.ml.toFixed(1), X.S.recs.length, X.S.qn, X.S.slot.a].join(); }, draw: (g, s) => panel(X, g, s) });
      X.blockers = () => [-0.05, 0, 0.05].map(d => ({ x: JK.x + d, z: JK.z, r: 0.06 }));
    },
    place(X, v) {
      const p = v.o.root.position, S = X.S; if (!NM.includes(v.name)) return false; if (Math.abs(p.x - JK.x) > 0.1 || Math.abs(p.z - JK.z) > 0.08) return false; const s = p.x < JK.x ? -1 : 1, o = NM.find(k => k !== v.name), q = S.slot[o] === s ? -s : s; S.slot[v.name] = q; v.o.free = true; animTo(v.o, V3(JK.x + q * 0.036, S.h + 0.001, JK.z), new THREE.Quaternion(), 0.2); tick(1); if (v.name === 'a') X.flag('up', '실린더를 잭 위에 놓았어요'); looseCheck(); return true;
    },
    step(X, dt) {
      const S = X.S, h = S.h; X.top.position.y = h; const H = h - 0.005 - 0.006, L = 0.136, HH = Math.min(H * 0.5, L * 0.98), two = H > L * 0.98; void two;
      /* the arms: one storey when low, stretched to two when high (each storey half as tall) */
      const st = 2, hs = H / st, a = Math.asin(clamp(hs / L, 0, 1)), wd = L * Math.cos(a); X.arms.forEach(m => { const s = m.userData.s; m.scale.x = L + 0.008; m.position.y = 0.006 + hs * 0.5; m.rotation.z = s * a; }); if (!X.arm2) { X.arm2 = X.arms.map(m => { const c = m.clone(); X.J.add(c); return c; }); } X.arm2.forEach((m, i) => { m.scale.x = L + 0.008; m.position.set(0, 0.006 + hs * 1.5, X.arms[i].position.z); m.rotation.z = X.arms[i].userData.s * a; }); X.pins.forEach((m, i) => { m.position.set((i ? 1 : -1) * wd / 2, 0.006 + hs, 0); }); X.kn.g.position.y = Math.max(0.028, 0.006 + hs * 0.5); void HH;
      for (const k of NM) { const v = X.vs[k], o = v.o; if (ckHeld(o)) { S.slot[k] = 0; continue; } if (S.slot[k] && !o.anim) { o.free = true; o.root.position.set(JK.x + S.slot[k] * 0.036, h + 0.001, JK.z); o.root.quaternion.identity(); } }
      const A = X.vs.a, ml = A.s.ml, F = S.f; if (!F.pour && ml > 24) X.flag('pour'); const quiet = !X.dr.d.o.squeeze && !ckHeld(A.o) && !(X.vs.w.flow > 0); X.q = quiet && Math.abs(ml - GOAL) < 0.26 ? (X.q || 0) + dt : 0; if (X.q > 0.8 && !F.thirty) { chime(); X.flag('thirty', `메니스커스의 가장 낮은 곳이 ${GOAL} 눈금에 닿았어요. ${ml.toFixed(1)} mL예요`); }
      const e = t2Eye(X.vs.b.menAt(_ks)); X.lv0 = Math.abs(e.deg) < EYE && S.slot.b && !ckHeld(X.kn.o) ? (X.lv0 || 0) + dt : 0; if (X.lv0 > 0.6 && !F.eye) { chime(); X.flag('eye', '눈높이가 액체 면과 같아졌어요. 이제 눈금을 읽어요'); }
    },
    onEnterX() {},
    steps: X => { const S = X.S, F = S.f, R = S.recs; return [['실린더 [가]를 잭 위에 똑바로 놓기', F.up || F.pour], ['비커를 기울여 30 mL 조금 아래까지 붓기', F.pour, `${X.vs.a.s.ml.toFixed(1)} mL`], ['스포이트로 30.0 mL에 맞추기', F.thirty], ['내려다본 채로 [나]의 눈금 읽어 기록하기', R.some(r => r.deg > 12)], ['잭을 올려 액체 면을 눈높이에 맞추기', F.eye], ['눈높이에서 [나]를 다시 읽어 기록하기', R.some(r => r.ok)]]; },
    mis: [[['스포이트로 30.0 mL 맞추기', 2], ['눈높이에서 정확히 읽기', 5]]],
    cond: () => '50 mL 눈금실린더 · 최소 눈금 1 mL', read: X => `실린더 [가] ${X.vs.a.s.ml.toFixed(1)} mL`,
    table: X => ({ cols: [['문제', 80], ['눈의 위치', 220], ['읽은 값', 130], ['실제 부피', 140], ['차이', 120]], rows: X.S.recs.map(r => [`${r.q}`, Math.abs(r.deg) <= EYE ? '눈높이' : r.deg > 0 ? `${Math.round(r.deg)}° 위에서` : `${Math.round(-r.deg)}° 아래에서`, `${r.v.toFixed(1)} mL`, `${r.t.toFixed(1)} mL`, `${r.v - r.t >= 0 ? '+' : '−'}${Math.abs(r.v - r.t).toFixed(1)}`]), empty: '눈금을 읽어 기록하면 여기에 나타나요' }),
    graph: X => { const pts = X.S.recs.map(r => [r.deg, +(r.v - r.t).toFixed(2)]); return { title: '눈의 각도와 읽은 값의 차이', xLabel: '눈의 각도(°), 0 = 눈높이', yLabel: '차이(mL)', xMin: -20, xMax: 50, yMin: -3, yMax: 5, pts, series: [{ pts: [[-20, 0], [50, 0]], color: '#9aa6aa', dash: true, label: '실제 부피' }, { pts, color: '#2b6fc9', dots: true, label: '내가 읽은 값' }], xFmt: v => v.toFixed(0), yFmt: v => v.toFixed(0), empty: '눈금을 읽으면 점이 찍혀요' }; },
    concl: () => ['유리 기구 속 물의 부피는 메니스커스의 {가장 낮은 곳|가장 높은 곳|벽에 닿은 곳}을 읽는다.', '눈을 액체 면보다 높은 곳에 두고 읽으면 실제보다 {크게|작게} 읽힌다.', '최소 눈금이 1 mL인 실린더는 {0.1 mL|1 mL|0.01 mL} 자리까지 어림하여 읽는다.'],
    help: ['[가] 실린더를 잭 위에 놓고 색소 물 비커를 기울여 30 mL 조금 아래까지 부어요. 나머지는 스포이트로 한 방울씩 넣어요. 넘으면 빈 스포이트로 빨아들여 덜어 내요. [나]는 물의 양을 모르는 실린더예요. 먼저 앉은 자리에서 내려다본 채로 읽고, 파란 손잡이를 돌려 잭을 올린 뒤 눈높이에서 다시 읽어 비교해요.'],
    how: { hand: [{ i: 'pinch', t: '잭 손잡이 돌리기', d: '파란 손잡이를 집고 오른쪽으로 돌리면 올라가요' }, { i: 'poke', t: '읽은 값 입력', d: '화면의 +, − 단추를 검지로 눌러요' }], mouse: [{ i: 'drag', t: '잭 손잡이', d: '파란 손잡이를 누른 채 오른쪽이나 위로 끌면 올라가요' }, { i: 'click', t: '읽은 값 입력', d: '화면의 +, − 단추를 클릭해요' }] },
    bar: X => [t2Next(X), { id: 'nb', label: '새 문제', click: () => { recordUndo('새 문제'); const S = X.S; S.qn++; X.vs.b.s.ml = newB(); log('문제 실린더의 물의 양이 바뀌었어요. 다시 읽어 봐요', true); X.changed(); } }]
  });
  function rec(X) {
    const S = X.S, v = X.vs.b, e = t2Par(v), t = v.s.ml, a = t + e.off, q = S.ans; if (ckHeld(v.o)) return X.warn('실린더를 평평한 곳에 놓고 읽어요'); recordUndo('읽은 값 기록'); const lev = Math.abs(e.deg) <= EYE, ok = lev && Math.abs(q - t) <= 0.35; X.rec({ q: S.qn, v: q, t, deg: e.deg, ok });
    if (ok) { chime(); log(`정확해요. 실제 부피는 ${t.toFixed(1)} mL예요`, true); } else if (lev) log(`읽은 값이 실제와 ${Math.abs(q - t).toFixed(1)} mL 달라요. 휘어진 면의 가장 낮은 곳을 다시 봐요`, true); else log(`이 자리에서는 ${a.toFixed(1)} mL쯤으로 보여요. 실제는 ${t.toFixed(1)} mL예요. 눈높이가 다르면 눈금이 어긋나 보여요`, true);
  }
  function panel(X, g, s) {
    const S = X.S, v = X.vs.b, e = t2Par(v), W = 1100, last = S.recs[S.recs.length - 1]; t2Head(g, '실린더 [나]의 부피 읽기', '돋보기 창은 지금 내 눈에 보이는 모습이에요', 1060); t2Zoom(g, 30, 126, 420, 644, { read: v.s.ml + e.off, per: 9, minor: 1, mid: 5, big: 5, num: m => m, lim: 50, tan: e.tan, fs: 40 });
    t2Gauge(g, 480, 126, 590, e, EYE); g.fillStyle = '#9fb3bb'; g.font = `600 26px ${FONT}`; g.fillText('내가 읽은 값', 484, 252); t2Pad(s, g, 480, 268, 590, S.ans, 1, [-1, -0.1, 0.1, 1], n => { S.ans = clamp(n, 0, 50); }); sbtn(s, g, 'rec', 480, 470, 590, 92, '읽은 값 기록하기', { primary: true, size: 36, click: () => rec(X) });
    g.fillStyle = '#1d2a30'; rr(g, 480, 580, 590, 190, 14); g.fill(); g.fillStyle = '#c9d6da'; g.font = `600 28px ${FONT}`; if (last) { const d = last.v - last.t; g.fillStyle = last.ok ? '#7dffb2' : '#ffd27a'; g.font = `800 32px ${FONT}`; g.fillText(`읽은 값 ${last.v.toFixed(1)}, 실제 ${last.t.toFixed(1)} mL`, 502, 628); g.fillStyle = '#c9d6da'; g.font = `600 27px ${FONT}`; wrapText(g, !last.ok && Math.abs(last.deg) > EYE && Math.abs(d) <= 0.35 ? '값은 맞았지만 눈높이가 아니에요. 눈을 액체 면과 나란히 두고 다시 읽어요.' : last.ok ? '눈높이에서 가장 낮은 곳을 정확히 읽었어요. [새 문제]로 한 번 더 해 봐요.' : last.deg > EYE ? '위에서 내려다보면 앞쪽 눈금이 액체 면보다 위의 것과 겹쳐 보여 크게 읽혀요. 잭을 올려 다시 읽어요.' : last.deg < -EYE ? '아래에서 올려다보면 작게 읽혀요. 잭을 내려 다시 읽어요.' : '물이 벽을 타고 오른 가장자리가 아니라 가운데의 가장 낮은 곳을 읽어요.', 502, 670, 550, 38, 3); void d; } else wrapText(g, '한 칸은 1 mL예요. 두 눈금 사이는 10등분해 0.1 mL 자리까지 어림해요.', 502, 628, 550, 40, 3);
  }
}
