/* 두뇌 보드게임방 소리: 소리 파일 없이 Web Audio로 만든다. 소리 설계는 제미나이, 코드와 조율은 Claude.
   layers(이름, 값) → 층 목록 · play(이름, 값, 몇 초 뒤, 크기) · ofMove(게임, 두기 전, 수, 둔 뒤) → 그 수에 맞는 소리들
   층: w 파형(noise = 잡음) · f 주파수(숫자, [처음, 끝], [[시각, 주파수]...]) · t 시작 · d 길이 · v 크기 · a 커지는 시간
       lp 낮은 소리만 통과 · bp 그 근처만 통과(f와 같은 꼴) · q 통과 폭 · vib 떨림 */
const BGSound = (() => {
  const S = 'sine', T = 'triangle', N = 'noise';
  const C5 = 523.3, E5 = 659.3, G5 = 784, A5 = 880, C6 = 1046.5, G4 = 392, A4 = 440, E4 = 329.6, D4 = 293.7, C4 = 261.6;
  // 나무 막대(마림바) 한 음: 기본음 + 금방 사라지는 네 배 음 + 채가 닿는 소리
  const bar = (f, t, d, v) => [{ w: S, f, t, d, v }, { w: S, f: f * 3.95, t, d: Math.min(.07, d * .4), v: v * .2 }, { w: N, bp: 1700, q: 2, t, d: .012, v: v * .16 }];
  const R = {
    tap: () => [{ w: S, f: [660, 520], d: .045, v: .22 }, { w: N, bp: 1800, q: 2.5, d: .015, v: .08 }],
    pick: () => [{ w: T, f: [392, 587], lp: 1600, d: .075, v: .3 }, { w: S, f: [784, 880], t: .02, d: .06, v: .14 }, { w: N, bp: 1400, q: 2, d: .018, v: .07 }],
    turn: () => [{ w: S, f: C5, d: .13, v: .12, a: .008 }, { w: S, f: E5, t: .07, d: .2, v: .14, a: .008 }],
    nope: () => [{ w: T, f: [330, 294], lp: 900, d: .075, v: .24 }, { w: T, f: [294, 247], lp: 800, t: .085, d: .095, v: .2 }],
    hint: () => [...bar(C5, 0, .16, .24), ...bar(E5, .07, .18, .26), ...bar(G5, .14, .3, .28), { w: S, f: 1568, t: .14, d: .16, v: .06 }],
    undo: () => [{ w: T, f: [587, 440], lp: 1400, d: .085, v: .26, a: .015 }, { w: S, f: [440, 330], t: .065, d: .11, v: .24, a: .015 }, { w: N, bp: [1600, 700], q: 3, d: .12, v: .07 }],
    start: () => [{ w: T, f: [262, 220], lp: 1500, d: .07, v: .25 }, ...bar(C5, .04, .2, .28), ...bar(E5, .115, .2, .3), ...bar(G5, .19, .24, .32), ...bar(C6, .265, .42, .32), { w: T, f: G4, lp: 2200, t: .265, d: .36, v: .14 }],
    win: () => [...bar(C5, 0, .2, .32), ...bar(E5, .095, .2, .34), ...bar(G5, .19, .2, .36), ...bar(A5, .285, .18, .34), ...bar(G5, .38, .18, .32), ...bar(C6, .48, .7, .38),
      { w: S, f: C5, t: .48, d: .7, v: .2 }, { w: S, f: E5, t: .48, d: .7, v: .16 }, { w: S, f: [1568, 2093], t: .5, d: .2, v: .06 }],
    lose: () => [{ w: S, f: A4, d: .24, v: .28, a: .015 }, { w: S, f: G4, t: .16, d: .24, v: .26, a: .015 }, { w: S, f: E4, t: .32, d: .28, v: .25, a: .015 }, { w: S, f: [[0, D4], [.08, E4]], t: .5, d: .5, v: .26, a: .015 }, { w: T, f: C4, lp: 900, t: .5, d: .55, v: .22, a: .02 }, { w: S, f: G4, t: .5, d: .5, v: .12, a: .02 }],
    draw: () => [...bar(G4, 0, .2, .26), ...bar(C5, .12, .2, .28), ...bar(A4, .25, .2, .26), ...bar(G4, .38, .4, .22), { w: T, f: C5, lp: 1200, t: .38, d: .4, v: .2 }],
    step: () => [{ w: S, f: [[0, 310], [.03, 440], [.11, 290]], d: .125, v: .36 }, { w: N, bp: 1200, q: 3, d: .032, v: .24 }],
    jump: () => [{ w: S, f: [350, 760], d: .13, v: .34 }, { w: T, f: [700, 920], lp: 1600, t: .045, d: .085, v: .14 }, { w: S, f: [420, 260], t: .135, d: .08, v: .38 }, { w: N, bp: 1100, q: 2.5, t: .135, d: .028, v: .16 }],
    wall: () => [{ w: N, bp: [900, 1500], q: 2, d: .045, v: .18, a: .02 }, { w: T, f: [280, 205], lp: 950, t: .035, d: .11, v: .42 }, { w: S, f: [740, 590], t: .035, d: .05, v: .2 }, { w: N, bp: 2200, q: 3.5, t: .038, d: .018, v: .16 }],
    place(z) {
      const [f, h, d, v, n] = [[[560, 440], [1180, 1000], .065, .32, 1600], [[390, 300], [840, 710], .085, .38, 1250], [[275, 210], [560, 475], .115, .45, 900]][z];
      return [{ w: T, f, lp: [1500, 1300, 1150][z], d: d * 1.4, v }, { w: S, f: h, d: .075, v: .29 }, { w: N, bp: n, q: 2.5, d: .02, v: .12 }];
    },
    gulp: () => [{ w: S, f: [260, 540], d: .065, v: .38 }, { w: S, f: [[0, 620], [.05, 290], [.095, 430]], t: .06, d: .12, v: .44 }, { w: T, f: [310, 230], bp: [600, 1100], q: 4, t: .055, d: .09, v: .24 }, { w: N, bp: 1100, q: 2.2, t: .055, d: .022, v: .12 }],
    slide(n) {
      const d = slideLen(n);
      return [{ w: N, bp: [[0, 1800], [d * .65, 2600 + n * 140], [d, 1400]], q: 1.8, d, v: .34, a: .02 }, { w: S, f: [480, 520 + n * 22], d: d * .85, v: .06, a: .02 }, { w: S, f: [420, 520], t: d - .045, d: .055, v: .26 }];
    },
    fish(n) {
      const o = []; [C5, E5, G5].slice(0, n).forEach((f, i) => o.push({ w: S, f: [[0, f * .88], [.02, f]], t: i * .08, d: .16, v: .34 }, { w: T, f: f * 2, lp: 2400, t: i * .08, d: .07, v: .12 }));
      if (n === 3) o.push({ w: S, f: C6, t: .24, d: .24, v: .28 }); return o;
    },
    splash: () => [{ w: S, f: [340, 230], d: .045, v: .22 }, { w: S, f: [290, 740], t: .032, d: .095, v: .36 }, { w: S, f: [460, 980], t: .095, d: .055, v: .16 }, { w: N, bp: [1200, 2400], q: 2, t: .02, d: .11, v: .15 }],
    snap(n) {
      const k = n - 1, a = 440 - k * 42;
      return [{ w: T, f: [a, 330 - k * 28], lp: 1300, d: (.055 + k * .015) * 1.4, v: .3 + k * .04 }, { w: S, f: [a * 2.4, a * 1.9], t: .018, d: .04, v: .32 }, { w: N, bp: 2200 - n * 200, q: 3, d: .018, v: .14 }];
    },
    rot: flip => [{ w: N, bp: [1300, 2300], q: 3, d: .04, v: .11 }, { w: S, f: flip ? [640, 480] : [520, 640], t: .022, d: .035, v: .18 }],
    give: () => [{ w: N, bp: [950, 1500], q: 2.5, d: .055, v: .09 }, { w: S, f: [440, 493.9], t: .02, d: .075, v: .24 }, { w: S, f: 587.3, t: .085, d: .14, v: .28 }],
    // 몬스터 번호의 뜻은 games.js와 같다: 1 분홍 · 2 네모 · 4 키다리 · 8 모자
    mon(p) {
      const pink = p & 1, tall = p & 4, f = tall ? 260 : 460;
      const o = [{ w: T, f: tall ? [250, 205] : [360, 290], lp: 1100, d: .055, v: .28 },
        { w: p & 2 ? 'square' : S, f: pink ? [[0, f], [.07, f * 1.25], [.17, f * 1.1]] : [[0, f * 1.08], [.08, f * .88], [.17, f * .96]], lp: p & 2 ? pink ? 1450 : 850 : pink ? 1900 : 1100, t: .015, d: .2, v: p & 2 ? .2 : .34, a: .008, vib: p & 2 ? 28 : 0 }];
      if (p & 8) o.push({ w: S, f: tall ? C6 : 1318.5, t: .09, d: .12, v: .15 }); return o;
    }
  };
  const slideLen = n => .14 + n * .045;
  // 녹음해서 잰 크기로 맞춘 배율: 말 놓는 소리는 또렷하게, 승리 음악은 놀라지 않게, 자주 누르는 버튼은 작게
  const TRIM = { tap: 1.6, pick: 1.4, nope: 1.2, start: .75, win: .65, lose: .65, draw: .75, hint: .75, step: 1.35, place: 1.5, snap: 1.6, wall: 1.05, slide: 1.2, fish: 1.05, rot: 1.6, give: .8 };
  const VARY = new Set(['tap', 'pick', 'step', 'place', 'snap', 'rot', 'give', 'wall']);   // 자주 나는 소리는 매번 조금씩 다르게
  const layers = (name, v) => R[name](v);

  const pts = f => typeof f === 'number' ? [[0, f]] : typeof f[0] === 'number' ? [[0, f[0]], [null, f[1]]] : f;
  const glide = (param, f, t, d, k) => pts(f).forEach(([at, x], i) => i ? param.exponentialRampToValueAtTime(x * k, t + (at == null ? d : at)) : param.setValueAtTime(x * k, t));
  const noiseOf = new WeakMap();
  function noise(ctx) {
    let b = noiseOf.get(ctx); if (b) return b;
    b = ctx.createBuffer(1, ctx.sampleRate * 1.5 | 0, ctx.sampleRate); const a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    noiseOf.set(ctx, b); return b;
  }
  function render(ctx, out, name, val, at, vol) {
    const j = r => VARY.has(name) ? 1 + (Math.random() * 2 - 1) * r : 1, pitch = j(.03), loud = j(.08) * (vol == null ? 1 : vol) * (TRIM[name] || 1);
    for (const l of layers(name, val)) {
      const t = at + (l.t || 0), end = t + l.d, g = ctx.createGain(), use = [g]; let src, last;
      if (l.w === N) { src = ctx.createBufferSource(); src.buffer = noise(ctx); src.loop = true; }
      else { src = ctx.createOscillator(); src.type = l.w; glide(src.frequency, l.f, t, l.d, pitch); }
      last = src;
      for (const [type, f] of [['bandpass', l.bp], ['lowpass', l.lp]]) if (f) { const q = ctx.createBiquadFilter(); q.type = type; q.Q.value = type === 'lowpass' ? .7 : l.q; glide(q.frequency, f, t, l.d, l.w === N ? j(.1) : 1); last.connect(q); last = q; use.push(q); }
      if (l.vib) { const o = ctx.createOscillator(), m = ctx.createGain(); o.frequency.value = 26; m.gain.value = l.vib; o.connect(m).connect(src.frequency); o.start(t); o.stop(end + .02); use.push(m); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(l.v * loud, t + Math.min(l.a || .004, l.d / 2)); g.gain.exponentialRampToValueAtTime(l.v * loud * .006, end); g.gain.linearRampToValueAtTime(0, end + .01);
      last.connect(g).connect(out); src.onended = () => use.forEach(n => n.disconnect());
      if (l.w === N) src.start(t, Math.random() * 1.2); else src.start(t); src.stop(end + .02);
    }
  }
  function master(ctx) {          // 여러 소리가 겹쳐도 찢어지지 않게
    const g = ctx.createGain(), c = ctx.createDynamicsCompressor(); g.gain.value = .65;
    c.threshold.value = -12; c.knee.value = 12; c.ratio.value = 6; c.attack.value = .003; c.release.value = .12; g.connect(c).connect(ctx.destination); return g;
  }

  let ac, out, muted = false; const lastAt = {};
  function wake() {               // 손가락이 닿을 때마다 불러 아이패드의 소리 잠금을 푼다
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} ac = new A(); out = master(ac); }
      if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => {}); }
    } catch (e) {}
  }
  function play(name, val, at, vol) {
    if (muted || document.hidden) return; wake(); if (!ac) return;
    const t = ac.currentTime + (at || 0); if (t - (lastAt[name] ?? -1) < .045 && t >= lastAt[name]) return; lastAt[name] = t;
    try { render(ac, out, name, val, t + .005, vol); } catch (e) {}
  }
  /* 수 하나에 어울리는 소리: [이름, 값, 몇 초 뒤, 크기] */
  function ofMove(G, a, m) {
    if (m.pass) return [];
    if (G.id === 'wall') { if (m.t) return [['wall']]; const [r, c] = a.pos[a.turn]; return [[Math.abs(m.r - r) + Math.abs(m.c - c) > 1 ? 'jump' : 'step']]; }
    if (G.id === 'gulp') return [a.b[m.t].length ? ['gulp'] : ['place', m.z]];
    if (G.id === 'monster') return [m.g != null ? ['give'] : ['mon', a.mask === 3 ? a.hold & 3 : a.hold]];
    if (G.id === 'block') return [['snap', BG.sizeOf(m.p)]];
    if (m.i == null) return [['place', 1]];
    const p = a.pg[m.i].t, [r, c] = a.tiles[p], [r2, c2] = a.tiles[m.t], dr = Math.abs(r - r2), n = Math.max(1, Math.min(7, (dr + Math.abs(c - c2)) / 2)), d = slideLen(n);
    return [['slide', n], ['splash', 0, d * .6, .7], ['fish', a.f[p], d + .08]];
  }
  return { names: Object.keys(R), layers, render, master, play, wake, ofMove, mute: v => { muted = v; }, get state() { return ac ? ac.state : 'none'; } };
})();
if (typeof module !== 'undefined') module.exports = BGSound;
