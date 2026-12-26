/* 🎲 두뇌 보드게임방 — 게임 규칙·그림·컴퓨터 상대 (화면 틀은 index.html)
   게임 하나 = 객체 하나:
     init(n, opt, extra, first) → 상태(그냥 JSON)     moves/cand(s) → 둘 수 있는 수
     apply(s, m) → 새 상태                           eval(s, me) → 컴퓨터가 보는 점수
     view(s, ui) → SVG 글자                          ptr(s, ui, x, y, type) → 둘 수(m) 또는 없음
   s.turn = 지금 둘 사람, s.over = null 또는 {win:[이긴 사람], text}
   판 좌표는 모두 1000×1000 */
(function (root) {
'use strict';
const C = [
  { c: '#f0713c', d: '#b8461b', l: '#ffc09c', n: '여우' },
  { c: '#3f8fe8', d: '#1f5ca8', l: '#b5d8ff', n: '고래' },
  { c: '#f7c42e', d: '#b98605', l: '#fff0ae', n: '병아리' },
  { c: '#4fb365', d: '#2a7a3e', l: '#c2efc6', n: '개구리' }
];
const clone = s => JSON.parse(JSON.stringify(s));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const range = n => Array.from({ length: n }, (_, i) => i);

/* ---------- 그림: 동물 말 (빛은 왼쪽 위) ---------- */
function face(o, r) {
  const k = C[o], ear = [
    `<path d="M-42-14L-38-58L-8-38Z M42-14L38-58L8-38Z" fill="${k.c}" stroke="${k.d}" stroke-width="4" stroke-linejoin="round"/><path d="M-34-28L-32-46L-19-36Z M34-28L32-46L19-36Z" fill="#fff3e6"/>`,
    `<path d="M0-40C-2-58-20-62-26-56C-22-46-10-44 0-40C2-58 20-62 26-56C22-46 10-44 0-40Z" fill="#dff1ff" stroke="${k.d}" stroke-width="4" stroke-linejoin="round"/>`,
    `<path d="M-2-40C-14-54-8-62 0-54C4-64 16-58 6-40Z" fill="${k.c}" stroke="${k.d}" stroke-width="4" stroke-linejoin="round"/>`,
    `<circle cx="-24" cy="-36" r="17" fill="${k.c}" stroke="${k.d}" stroke-width="4"/><circle cx="24" cy="-36" r="17" fill="${k.c}" stroke="${k.d}" stroke-width="4"/>`][o];
  const ey = o === 3 ? -36 : -6, ex = o === 3 ? 24 : 19;
  const mid = [
    `<path d="M-44 6C-30 0-12 6 0 20C12 6 30 0 44 6C40 34 20 45 0 45C-20 45-40 34-44 6Z" fill="#fff3e6"/><ellipse cx="0" cy="17" rx="7" ry="5" fill="#43281c"/>`,
    `<path d="M-41 16C-20 24 20 24 41 16C36 36 18 45 0 45C-18 45-36 36-41 16Z" fill="#e9f5ff"/><path d="M-9 10Q0 18 9 10" fill="none" stroke="#1b3557" stroke-width="4" stroke-linecap="round"/>`,
    `<path d="M-13 7Q0-3 13 7Q0 22-13 7Z" fill="#f28a1c" stroke="#b95e08" stroke-width="3" stroke-linejoin="round"/>`,
    `<path d="M-22 8Q0 28 22 8" fill="none" stroke="#1d4a28" stroke-width="5" stroke-linecap="round"/>`][o];
  return `<g transform="scale(${r / 50})">${ear}<circle r="45" fill="${k.c}" stroke="${k.d}" stroke-width="4"/>
    <path d="M38-20A43 43 0 0 1-30 31A52 52 0 0 0 38-20Z" fill="${k.d}" opacity=".28"/><ellipse cx="-17" cy="-29" rx="12" ry="6" transform="rotate(-28-17-29)" fill="#fff" opacity=".45"/>${mid}
    <circle cx="${-ex}" cy="${ey}" r="6.5" fill="#2b1b16"/><circle cx="${ex}" cy="${ey}" r="6.5" fill="#2b1b16"/><circle cx="${-ex - 2}" cy="${ey - 2.5}" r="2.2" fill="#fff"/><circle cx="${ex - 2}" cy="${ey - 2.5}" r="2.2" fill="#fff"/>
    <circle cx="-31" cy="9" r="6" fill="#ff7d7d" opacity=".5"/><circle cx="31" cy="9" r="6" fill="#ff7d7d" opacity=".5"/></g>`;
}
/* 움직이는 말: data-k가 같으면 화면 틀이 옛 자리에서 새 자리로 미끄러뜨려 준다 */
const piece = (key, x, y, body) => `<g class="pc" data-k="${key}" data-x="${x}" data-y="${y}" transform="translate(${x} ${y})"><g class="mv">${body}</g></g>`;
const shadow = (rx, y) => `<ellipse cx="4" cy="${y}" rx="${rx}" ry="${rx * .3}" fill="#000" opacity=".22"/>`;
const pawn = (o, r) => shadow(r * .95, r * .9) + face(o, r);
const ring = (x, y, r) => `<circle class="pulse" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="7"/>`;

/* ---------- 컴퓨터 상대: 나 = 최대, 나머지 모두 = 최소 ---------- */
const OUT = {};
function search(G, s, me, depth, a, b, end) {
  if (s.over) { const w = s.over.win; return w.includes(me) ? (w.length > 1 ? 100 : 1e5 + depth) : w.length ? -1e5 - depth : 0; }
  if (depth <= 0) return G.eval(s, me);
  if (Date.now() > end) throw OUT;
  const max = s.turn === me; let best = max ? -Infinity : Infinity;
  for (const m of G.cand(s)) {
    const v = search(G, G.apply(s, m), me, depth - 1, a, b, end);
    if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
    if (a >= b) break;
  }
  return best;
}
function think(G, s, level, ms) {
  if (G.think) return G.think(s, level);
  let list = shuffle(G.cand(s)); if (!list.length) return null;
  const me = s.turn;
  if (level === 1 && Math.random() < .3) return list[0];
  const [d1, d2, d3] = G.depth, maxD = level === 1 ? d1 : level === 2 ? d2 : d3, end = Date.now() + (ms || 900);
  let best = list[0];
  for (let d = 1; d <= maxD; d++) {
    try {
      let a = -Infinity, scored = [];
      for (const m of list) { const v = search(G, G.apply(s, m), me, d - 1, a, Infinity, end); scored.push([v, m]); if (v > a) { a = v; } }
      scored.sort((p, q) => q[0] - p[0]); list = scored.map(p => p[1]); best = list[0];
      if (a > 9e4) break;
    } catch (e) { if (e !== OUT) throw e; break; }
  }
  return best;
}

/* =====================================================================
   1. 벽 미로 달리기 (쿼리도)
   ===================================================================== */
const D4 = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const wall = {
  id: 'wall', name: '벽 미로 달리기', orig: '쿼리도', color: '#8d5a34', players: [2, 3, 4], depth: [1, 1, 2],
  desc: '반대편까지 먼저 달려가요. 벽으로 길을 돌아가게 만들 수 있어요.',
  how: ['내 차례에는 <b>한 칸 움직이기</b>나 <b>벽 하나 세우기</b> 중 하나만 해요.',
    '내 색깔 줄에 먼저 닿으면 이겨요.',
    '친구가 바로 앞에 있으면 폴짝 뛰어넘을 수 있어요.',
    '길을 완전히 막는 벽은 세울 수 없어요. 돌아갈 길은 꼭 남겨요.'],
  tip: '벽은 친구가 가장 짧은 길로 갈 때, 많이 돌아가야 하는 곳에 세워요.',
  opts: [{ v: 7, label: '작은 판 (7칸)' }, { v: 9, label: '진짜 판 (9칸)' }],
  extra: { label: '벽', min: 0, max: 15, def: (n, opt) => (opt === 7 ? { 2: 7, 3: 5, 4: 4 } : { 2: 10, 3: 7, 4: 5 })[n] },
  init(n, N, ex, first) {
    const m = (N - 1) / 2, side = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];   // 아래, 왼쪽, 위, 오른쪽에서 출발
    return { n, N, turn: first, side, pos: side.map(k => [[N - 1, m], [m, 0], [0, m], [m, N - 1]][k]), left: ex.slice(), w: Array((N - 1) * (N - 1)).fill(0), by: {}, last: null, ply: 0, over: null };
  },
  goal(s, o, r, c) { const k = s.side[o]; return k === 0 ? r === 0 : k === 1 ? c === s.N - 1 : k === 2 ? r === s.N - 1 : c === 0; },
  W(s, r, c) { const M = s.N - 1; return r < 0 || c < 0 || r >= M || c >= M ? 0 : s.w[r * M + c]; },
  open(s, r, c, d) {      // (r,c)에서 d쪽으로 갈 수 있나 (1=가로벽, 2=세로벽)
    const [dr, dc] = D4[d], R = r + dr, K = c + dc;
    if (R < 0 || K < 0 || R >= s.N || K >= s.N) return false;
    if (dr) { const y = Math.min(r, R); return this.W(s, y, c) !== 1 && this.W(s, y, c - 1) !== 1; }
    const x = Math.min(c, K); return this.W(s, r, x) !== 2 && this.W(s, r - 1, x) !== 2;
  },
  path(s, o) {            // 가장 짧은 길 [[r,c],...] (없으면 null)
    const N = s.N, [r0, c0] = s.pos[o], prev = new Int16Array(N * N).fill(-1), q = [r0 * N + c0]; prev[q[0]] = q[0];
    for (let i = 0; i < q.length; i++) {
      const r = q[i] / N | 0, c = q[i] % N;
      if (this.goal(s, o, r, c)) { const out = []; let k = q[i]; while (k !== prev[k]) { out.push([k / N | 0, k % N]); k = prev[k]; } out.push([r0, c0]); return out.reverse(); }
      for (let d = 0; d < 4; d++) if (this.open(s, r, c, d)) { const k = (r + D4[d][0]) * N + c + D4[d][1]; if (prev[k] < 0) { prev[k] = q[i]; q.push(k); } }
    }
    return null;
  },
  steps(s, o) {
    const at = (r, c) => s.pos.some(p => p[0] === r && p[1] === c), [r, c] = s.pos[o], out = [];
    const add = (R, K) => { if (!out.some(m => m.r === R && m.c === K)) out.push({ r: R, c: K }); };
    for (let d = 0; d < 4; d++) {
      if (!this.open(s, r, c, d)) continue;
      const R = r + D4[d][0], K = c + D4[d][1];
      if (!at(R, K)) { add(R, K); continue; }
      const R2 = R + D4[d][0], K2 = K + D4[d][1];
      if (this.open(s, R, K, d) && !at(R2, K2)) { add(R2, K2); continue; }
      for (const e of [(d + 1) % 4, (d + 3) % 4]) { const A = R + D4[e][0], B = K + D4[e][1]; if (this.open(s, R, K, e) && !at(A, B)) add(A, B); }
    }
    return out;
  },
  canWall(s, r, c, t) {
    const M = s.N - 1;
    if (!(s.left[s.turn] > 0) || r < 0 || c < 0 || r >= M || c >= M || s.w[r * M + c]) return false;
    if (t === 1 ? this.W(s, r, c - 1) === 1 || this.W(s, r, c + 1) === 1 : this.W(s, r - 1, c) === 2 || this.W(s, r + 1, c) === 2) return false;
    s.w[r * M + c] = t; const ok = range(s.n).every(o => this.path(s, o)); s.w[r * M + c] = 0; return ok;
  },
  cand(s) {
    const out = this.steps(s, s.turn), seen = {};
    if (s.left[s.turn] > 0) for (let o = 0; o < s.n; o++) {
      if (o === s.turn) continue; const p = this.path(s, o);
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1], [r, c] = p[i], t = a !== r ? 1 : 2, y = Math.min(a, r), x = Math.min(b, c);
        for (const w of t === 1 ? [[y, c - 1], [y, c]] : [[r - 1, x], [r, x]]) { const k = w + '-' + t; if (!seen[k]) { seen[k] = 1; if (this.canWall(s, w[0], w[1], t)) out.push({ wr: w[0], wc: w[1], t }); } }
      }
    }
    return out.length ? out : [{ pass: 1 }];
  },
  apply(s, m) {
    s = clone(s); const o = s.turn;
    if (m.pass) s.last = null;
    else if (m.t) { const k = m.wr * (s.N - 1) + m.wc; s.w[k] = m.t; s.by[k] = o; s.left[o]--; s.last = { w: k }; }
    else { s.last = { from: s.pos[o] }; s.pos[o] = [m.r, m.c]; if (this.goal(s, o, m.r, m.c)) s.over = { win: [o], text: '반대편에 먼저 도착했어요!' }; }
    s.turn = (o + 1) % s.n; if (!s.over && ++s.ply > 400) s.over = { win: [], text: '너무 오래 걸려서 비겼어요' };
    return s;
  },
  eval(s, me) {
    const d = range(s.n).map(o => this.path(s, o).length - 1), opp = Math.min(...d.filter((_, o) => o !== me));
    return (opp - d[me]) * 10 + s.left[me] * 2 - s.left.reduce((a, b, o) => a + (o === me ? 0 : b), 0) / (s.n - 1) * 1.5 - d[me] + (s.turn === me ? 4 : 0);
  },
  ui: () => ({ mode: 'go', g: null }),
  geo(s) { const L = 46, c = (1000 - 2 * L) / (s.N + (s.N - 1) * .2), p = c * 1.2; return { L, c, p, g: c * .2, x: k => L + k * p }; },
  wallRect(s, r, c, t, cls, fill) {
    const { x, c: S, g, p } = this.geo(s), len = p + S, e = g * .06;
    const [X, Y, w, h] = t === 1 ? [x(c), x(r) + S + e, len, g - 2 * e] : [x(c) + S + e, x(r), g - 2 * e, len];
    return `<g class="${cls}"><rect x="${X + 3}" y="${Y + 6}" width="${w}" height="${h}" rx="8" fill="#000" opacity=".28"/><rect x="${X}" y="${Y}" width="${w}" height="${h}" rx="8" fill="${fill[0]}" stroke="${fill[1]}" stroke-width="3"/><rect x="${X + 5}" y="${Y + 4}" width="${t === 1 ? w - 10 : 5}" height="${t === 1 ? 5 : h - 10}" rx="2" fill="#fff" opacity=".5"/></g>`;
  },
  view(s, ui) {
    const { L, c: S, x, p } = this.geo(s), N = s.N; let h = `<rect width="1000" height="1000" rx="40" fill="#6b4022"/><rect x="${L - 12}" y="${L - 12}" width="${1024 - 2 * L}" height="${1024 - 2 * L}" rx="18" fill="#54301a"/>`;
    s.side.forEach((k, o) => { const a = L + 8, w = 984 - 2 * L; const q = [[a, 8, w, 20], [972, a, 20, w], [a, 972, w, 20], [8, a, 20, w]][k]; h += `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" rx="10" fill="${C[o].c}"/>`; });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const o = range(s.n).find(o => this.goal(s, o, r, c) && (r === 0 || r === N - 1 || c === 0 || c === N - 1));
      h += `<rect x="${x(c)}" y="${x(r)}" width="${S}" height="${S}" rx="12" fill="${(r + c) % 2 ? '#e3b277' : '#ebbf88'}"/>` + (o == null ? '' : `<rect x="${x(c)}" y="${x(r)}" width="${S}" height="${S}" rx="12" fill="${C[o].l}" opacity=".8"/>`);
    }
    if (s.last && s.last.from) h += `<circle cx="${x(s.last.from[1]) + S / 2}" cy="${x(s.last.from[0]) + S / 2}" r="${S * .14}" fill="#54301a" opacity=".45"/>`;
    s.w.forEach((t, k) => { if (t) { const o = s.by[k]; h += this.wallRect(s, k / (N - 1) | 0, k % (N - 1), t, s.last && s.last.w === k ? 'pop' : '', [C[o].l, C[o].d]); } });
    if (ui.live && ui.mode === 'go') for (const m of this.steps(s, s.turn)) h += `<circle class="pulse" cx="${x(m.c) + S / 2}" cy="${x(m.r) + S / 2}" r="${S * .27}" fill="${C[s.turn].c}" stroke="#fff" stroke-width="5" opacity=".85"/>`;
    s.pos.forEach(([r, c], o) => { const X = x(c) + S / 2, Y = x(r) + S / 2; h += (ui.live && o === s.turn ? ring(X, Y, S * .49) : '') + piece('p' + o, X, Y, pawn(o, S * .4)); });
    if (ui.g) { const g = ui.g; h += this.wallRect(s, g.r, g.c, g.t, 'ghost', g.ok ? ['#fff', '#2a7a3e'] : ['#ff8d8d', '#a01818']); }
    if (ui.hint) { const m = ui.hint; h += m.t ? this.wallRect(s, m.wr, m.wc, m.t, 'pulse', ['#fff68a', '#d18b00']) : m.pass ? '' : `<rect class="pulse" x="${x(m.c)}" y="${x(m.r)}" width="${S}" height="${S}" rx="12" fill="none" stroke="#fff68a" stroke-width="12"/>`; }
    return h;
  },
  ghost(s, ui, r, c, t) { const M = s.N - 2; r = Math.max(0, Math.min(M, r)); c = Math.max(0, Math.min(M, c)); ui.g = { r, c, t, ok: this.canWall(s, r, c, t) }; },
  ptr(s, ui, X, Y, type) {
    const { L, c: S, p, g } = this.geo(s);
    if (ui.mode === 'go') {
      if (type !== 'down') return;
      const c = Math.floor((X - L + g / 2) / p), r = Math.floor((Y - L + g / 2) / p);
      return this.steps(s, s.turn).find(m => m.r === r && m.c === c);
    }
    if (type === 'up') return;
    const u = (X - L - S - g / 2) / p, v = (Y - L - S - g / 2) / p, cu = Math.round(u), rv = Math.round(v);   // 홈 가운데가 정수
    const t = Math.abs(u - cu) < Math.abs(v - rv) ? 2 : 1;
    this.ghost(s, ui, rv, cu, t);
  },
  btns(s, ui) {
    const a = [{ id: 'go', label: '🐾 움직이기', on: ui.mode === 'go' }, { id: 'w', label: '🧱 벽 세우기', on: ui.mode === 'w', dis: !s.left[s.turn] }];
    if (ui.mode === 'w') a.push({ id: 'rot', label: '⟳ 벽 돌리기', dis: !ui.g }, { id: 'ok', label: '✔ 여기 세우기', dis: !ui.g || !ui.g.ok, main: 1 });
    return a;
  },
  press(s, ui, id) {
    if (id === 'go' || id === 'w') { ui.mode = id; ui.g = null; }
    if (id === 'rot' && ui.g) this.ghost(s, ui, ui.g.r, ui.g.c, 3 - ui.g.t);
    if (id === 'ok' && ui.g && ui.g.ok) return { wr: ui.g.r, wc: ui.g.c, t: ui.g.t };
  },
  stat(s, o) { return `🧱 ${s.left[o]} · 도착까지 ${this.path(s, o).length - 1}칸`; },
  say(s, ui) {
    if (ui.mode === 'go') return '반짝이는 칸을 눌러 움직이거나, 벽을 세워요';
    if (!ui.g) return '벽을 세울 곳을 손가락으로 짚어요';
    if (!ui.g.ok) return '여기는 못 세워요 (겹치거나 길이 다 막혀요)';
    const t = this.apply(s, { wr: ui.g.r, wc: ui.g.c, t: ui.g.t });
    const ch = range(s.n).map(o => [o, this.path(s, o).length - 1, this.path(t, o).length - 1]).filter(a => a[1] !== a[2]);
    return ch.length ? '길이 바뀌어요: ' + ch.map(a => `${ui.names[a[0]]} ${a[1]}→${a[2]}칸`).join(', ') : '아무도 돌아가지 않는 벽이에요';
  }
};

/* =====================================================================
   2. 꿀꺽 세 줄 (고블렛 고블러스)
   ===================================================================== */
const L3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const top = a => a.length ? a[a.length - 1] : null;
const gulp = {
  id: 'gulp', name: '꿀꺽 세 줄', orig: '고블렛 고블러스', color: '#7a4fb0', players: [2], depth: [1, 2, 4],
  desc: '큰 친구가 작은 친구를 꿀꺽 덮는 삼목 놀이. 규칙이 제일 쉬워요.',
  how: ['내 친구 셋을 <b>한 줄</b>로 놓으면 이겨요.',
    '큰 친구는 작은 친구를 <b>꿀꺽</b> 덮을 수 있어요.',
    '판 위에 있는 내 친구를 다른 칸으로 옮겨도 돼요.',
    '옮길 때 밑에 숨어 있던 친구가 나와요. 그걸로 상대가 한 줄이 되면 상대가 이겨요!'],
  tip: '제일 큰 친구 둘은 아껴 두었다가 꼭 막아야 할 때 써요.',
  opts: [{ v: 'show', label: '숨은 친구 표시하기' }, { v: 'hide', label: '기억력으로 하기' }],
  init: (n, opt, ex, first) => ({ n: 2, opt, turn: first, b: range(9).map(() => []), hand: [[2, 2, 2], [2, 2, 2]], last: null, ply: 0, over: null }),
  cand(s) {
    const o = s.turn, out = [], can = (z, t) => { const u = top(s.b[t]); return !u || u[1] < z; };
    for (let z = 2; z >= 0; z--) if (s.hand[o][z]) for (let t = 0; t < 9; t++) if (can(z, t)) out.push({ z, t });
    for (let f = 0; f < 9; f++) { const u = top(s.b[f]); if (u && u[0] === o) for (let t = 0; t < 9; t++) if (t !== f && can(u[1], t)) out.push({ f, z: u[1], t }); }
    return out.length ? out : [{ pass: 1 }];
  },
  apply(s, m) {
    s = clone(s); const o = s.turn;
    if (!m.pass) {
      const pc = m.f == null ? (s.hand[o][m.z]--, [o, m.z, o * 6 + m.z * 2 + s.hand[o][m.z]]) : s.b[m.f].pop();
      s.b[m.t].push(pc); s.last = m.t;
    } else s.last = null;
    const line = q => L3.find(l => l.every(i => { const u = top(s.b[i]); return u && u[0] === q; }));
    const other = line(1 - o), mine = line(o);
    if (other) { s.over = { win: [1 - o], text: '숨어 있던 친구가 나와서 한 줄이 됐어요!' }; s.line = other; }
    else if (mine) { s.over = { win: [o], text: '한 줄 완성!' }; s.line = mine; }
    else if (++s.ply >= 60) s.over = { win: [], text: '막상막하! 비겼어요' };
    s.turn = 1 - o; return s;
  },
  eval(s, me) {
    let v = 0;
    for (const l of L3) { let a = 0, b = 0; for (const i of l) { const u = top(s.b[i]); if (u) u[0] === me ? a++ : b++; } if (!b) v += a * a; if (!a) v -= b * b; }
    s.b.forEach(k => { const u = top(k); if (u) v += (u[0] === me ? 1 : -1) * u[1] * .6; });
    return v + s.hand[me][2] * 1.5 - s.hand[1 - me][2] * 1.5;
  },
  ui: () => ({ sel: null }),
  R: [46, 68, 92],
  cell: i => [290 + (i % 3) * 210, 290 + (i / 3 | 0) * 210],
  handAt(o, z, k) { const X = [[90, 160], [270, 380], [520, 700]]; return [[X[0][k], X[1][k] - 10, X[2][k]][z] + 100, o ? 88 : 912]; },
  view(s, ui) {
    let h = `<rect width="1000" height="1000" rx="40" fill="#5a3a8c"/><rect x="14" y="14" width="972" height="150" rx="34" fill="#ffffff22"/><rect x="14" y="836" width="972" height="150" rx="34" fill="#ffffff22"/>`;
    const sel = ui.sel, z = sel ? sel.z : -1;
    for (let i = 0; i < 9; i++) {
      const [x, y] = this.cell(i), u = top(s.b[i]), can = sel && sel.f !== i && (!u || u[1] < z);
      h += `<rect x="${x - 98}" y="${y - 98}" width="196" height="196" rx="30" fill="${s.line && s.line.includes(i) ? '#ffe27a' : '#f3e6ff'}"/><rect x="${x - 98}" y="${y + 74}" width="196" height="24" rx="12" fill="#c9afe6"/>` + (can ? `<rect class="pulse" x="${x - 90}" y="${y - 90}" width="180" height="180" rx="26" fill="none" stroke="${C[s.turn].c}" stroke-width="9" stroke-dasharray="22 14"/>` : '');
    }
    const cup = (p, x, y, key, on) => (on ? ring(x, y, this.R[p[1]] + 8) : '') + piece(key, x, y, pawn(p[0], this.R[p[1]]));
    for (const o of [0, 1]) for (let q = 0; q < 3; q++) for (let k = 0; k < s.hand[o][q]; k++) { const [x, y] = this.handAt(o, q, k); h += `<g transform="translate(${x} ${y}) scale(.74) translate(${-x} ${-y})">${cup([o, q], x, y, 'g' + (o * 6 + q * 2 + k), sel && sel.f == null && o === s.turn && q === z && k === s.hand[o][q] - 1)}</g>`; }
    for (let i = 0; i < 9; i++) {
      const [x, y] = this.cell(i), k = s.b[i], u = top(k); if (!u) continue;
      h += cup(u, x, y - 4, 'g' + u[2], sel && sel.f === i);
      if (s.opt === 'show') k.slice(0, -1).reverse().forEach((p, j) => { h += `<circle cx="${x + 76 - j * 38}" cy="${y + 76}" r="19" fill="#fff"/><g transform="translate(${x + 76 - j * 38} ${y + 77})">${face(p[0], 14)}</g>`; });
    }
    if (ui.hint && !ui.hint.pass) { const m = ui.hint, a = m.f == null ? this.handAt(s.turn, m.z, s.hand[s.turn][m.z] - 1) : this.cell(m.f), b = this.cell(m.t); h += arrow(a, b); }
    return h;
  },
  ptr(s, ui, X, Y, type) {
    if (type === 'move') return;
    const o = s.turn; let hit = null;
    for (let q = 0; q < 3 && !hit; q++) for (let k = 0; k < s.hand[o][q]; k++) { const p = this.handAt(o, q, k); if (Math.hypot(p[0] - X, p[1] - Y) < 76) hit = { z: q }; }
    if (type === 'down' && hit) { ui.sel = hit; ui.hit = 1; return; }
    const c = Math.floor((X - 185) / 210), r = Math.floor((Y - 185) / 210); if (c < 0 || r < 0 || c > 2 || r > 2) return;
    const i = r * 3 + c, u = top(s.b[i]);
    if (ui.sel && ui.sel.f !== i && (!u || u[1] < ui.sel.z)) return Object.assign({ t: i }, ui.sel);
    if (type === 'down') { ui.sel = u && u[0] === o ? { f: i, z: u[1] } : null; if (ui.sel) ui.hit = 1; }
  },
  stat: (s, o) => `남은 친구 ${s.hand[o].reduce((a, b) => a + b, 0)}`,
  say: (s, ui) => ui.sel ? '놓을 칸을 눌러요 (작은 친구는 꿀꺽!)' : '내 친구 하나를 골라요'
};
function arrow(a, b) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), e = [b[0] - Math.cos(an) * 24, b[1] - Math.sin(an) * 24], w = t => `${b[0] - Math.cos(an + t) * 60} ${b[1] - Math.sin(an + t) * 60}`;
  const p = `M${a[0]} ${a[1]}L${e[0]} ${e[1]}M${w(.5)}L${b[0]} ${b[1]}L${w(-.5)}`;
  return `<g class="pulse" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${p}" stroke="#7a4b00" stroke-width="24"/><path d="${p}" stroke="#fff07a" stroke-width="13"/></g>`;
}

/* =====================================================================
   3. 몬스터 네 줄 (쿼르토) — 비트 1=색 2=모양 4=키 8=모자
   ===================================================================== */
const L4 = []; for (let i = 0; i < 4; i++) { L4.push(range(4).map(k => i * 4 + k), range(4).map(k => k * 4 + i)); } L4.push([0, 5, 10, 15], [3, 6, 9, 12]);
const monster = {
  id: 'monster', name: '몬스터 네 줄', orig: '쿼르토', color: '#1f8f86', players: [2, 3, 4], depth: [1, 2, 6],
  desc: '내가 둘 몬스터를 상대가 골라 줘요! 닮은 점 하나로 네 줄 만들기.',
  how: ['몬스터는 모두 같이 써요. 내 것, 네 것이 없어요.',
    '내가 놓을 몬스터는 <b>앞 사람이 골라서</b> 줘요.',
    '<b>닮은 점이 하나라도 같은</b> 몬스터 넷을 한 줄로 만든 사람이 이겨요. (색, 모양, 키, 모자)',
    '놓은 다음에는 다음 사람에게 줄 몬스터를 골라요. 이기는 몬스터를 주면 안 돼요!'],
  tip: '몬스터를 주기 전에 “이걸 받으면 네 줄이 될까?”를 꼭 확인해요.',
  opts: [{ v: 3, label: '쉬움 (색·모양만)' }, { v: 15, label: '진짜 (색·모양·키·모자)' }],
  init: (n, mask, ex, first) => ({ n, mask, turn: first, b: Array(16).fill(-1), pool: range(16), hold: -1, last: null, over: null }),
  same(s, l) { let a = s.mask, b = s.mask; for (const i of l) { const p = s.b[i]; if (p < 0) return 0; a &= p; b &= ~p; } return a | b; },
  cand(s) {
    if (s.hold < 0) return s.pool.map(g => ({ g }));
    const out = []; for (let t = 0; t < 16; t++) if (s.b[t] < 0) out.push({ t }); return out;
  },
  apply(s, m) {
    s = clone(s);
    if (m.g != null) { s.hold = m.g; s.pool = s.pool.filter(p => p !== m.g); s.turn = (s.turn + 1) % s.n; return s; }
    s.b[m.t] = s.hold; s.hold = -1; s.last = m.t;
    const l = L4.find(l => this.same(s, l));
    if (l) {
      const x = this.same(s, l), p = s.b[l[0]], why = [[1, p & 1 ? '분홍색' : '하늘색'], [2, p & 2 ? '네모난 모양' : '동그란 모양'], [4, p & 4 ? '키다리' : '꼬마'], [8, p & 8 ? '모자 쓴' : '모자 없는']].filter(a => x & a[0]).map(a => a[1]).join(', ');
      s.over = { win: [s.turn], text: `네 몬스터가 모두 “${why}”!` }; s.line = l;
    } else if (!s.pool.length) s.over = { win: [], text: '몬스터를 다 놓았어요. 비겼어요!' };
    return s;
  },
  eval: () => 0,
  ui: () => ({}),
  cell: i => [290 + (i % 4) * 140, 90 + (i / 4 | 0) * 140],
  poolAt: p => [82 + (p % 8) * 119, 715 + (p / 8 | 0) * 170],
  mon(p, mask, k) {
    const easy = mask === 3, tall = !easy && p & 4, hat = !easy && p & 8, sq = p & 2, [c, d, l] = p & 1 ? ['#ff7fa8', '#b93566', '#ffd0df'] : ['#49bfe6', '#17759a', '#c6f0ff'];
    const H = easy ? 76 : tall ? 104 : 60, W = 68, t = 44 - H, ey = t + (tall ? 30 : 26);
    return `<g transform="scale(${k || 1})"><ellipse cx="3" cy="44" rx="38" ry="9" fill="#000" opacity=".2"/><rect x="${-W / 2}" y="${t}" width="${W}" height="${H}" rx="${sq ? 7 : 34}" ${sq ? '' : `ry="${Math.min(34, H / 2)}"`} fill="${c}" stroke="${d}" stroke-width="4"/>
      <path d="M${W / 2 - 13} ${t + 20}V${44 - (sq ? 9 : 24)}" stroke="${d}" stroke-width="9" stroke-linecap="round" opacity=".3"/><path d="M${-W / 2 + 12} ${t + 24}V${ey + 12}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>
      <circle cx="-13" cy="${ey}" r="10" fill="#fff"/><circle cx="13" cy="${ey}" r="10" fill="#fff"/><circle cx="-11" cy="${ey + 1}" r="5" fill="#26202e"/><circle cx="11" cy="${ey + 1}" r="5" fill="#26202e"/>
      <path d="M-10 ${ey + 15}Q0 ${ey + 24} 10 ${ey + 15}" fill="none" stroke="#26202e" stroke-width="4" stroke-linecap="round"/>${tall ? `<circle cx="-10" cy="28" r="5" fill="${l}"/><circle cx="8" cy="20" r="6" fill="${l}"/>` : ''}
      ${hat ? `<path d="M-22 ${t + 5}L2 ${t - 34}L24 ${t + 5}Q0 ${t + 14}-22 ${t + 5}Z" fill="#ffd23e" stroke="#a87400" stroke-width="4" stroke-linejoin="round"/><circle cx="2" cy="${t - 35}" r="7" fill="#fff" stroke="#a87400" stroke-width="3"/>` : ''}</g>`;
  },
  view(s, ui) {
    const give = s.hold < 0; let h = `<rect width="1000" height="1000" rx="40" fill="#176f68"/><rect x="206" y="6" width="588" height="588" rx="36" fill="#0f514c"/><rect x="14" y="616" width="972" height="370" rx="34" fill="#ffffff1f"/>`;
    for (let i = 0; i < 16; i++) { const [x, y] = this.cell(i); h += `<circle cx="${x}" cy="${y}" r="64" fill="${s.line && s.line.includes(i) ? '#ffe27a' : '#dff3e4'}"/><path d="M${x - 60} ${y + 20}A64 64 0 0 0 ${x + 60} ${y + 20}A70 70 0 0 1 ${x - 60} ${y + 20}Z" fill="#a9d3b8"/>` + (ui.live && !give && s.b[i] < 0 ? `<circle class="pulse" cx="${x}" cy="${y}" r="52" fill="none" stroke="${C[s.turn].c}" stroke-width="7" stroke-dasharray="16 12"/>` : ''); }
    h += `<rect x="18" y="150" width="172" height="264" rx="30" fill="${give ? '#ffffff14' : '#fff6e3'}"/><text x="104" y="196" text-anchor="middle" font-size="30" fill="${give ? '#bfe0da' : '#3b2f2a'}">${give ? '줄 몬스터' : '놓을 차례'}</text>`;
    if (give) h += `<text x="104" y="345" text-anchor="middle" font-size="80" fill="#bfe0da">?</text>`; else h += piece('m' + s.hold, 104, 345, this.mon(s.hold, s.mask, 1.05));
    for (const p of s.pool) { const [x, y] = this.poolAt(p); h += (ui.live && give ? `<rect x="${x - 54}" y="${y - 78}" width="108" height="150" rx="24" fill="#ffffff2e"/>` : '') + piece('m' + p, x, y + 4, this.mon(p, s.mask, .98)); }
    s.b.forEach((p, i) => { if (p >= 0) { const [x, y] = this.cell(i); h += piece('m' + p, x, y + 6, this.mon(p, s.mask, .82)); } });
    if (ui.hint) { const [x, y] = ui.hint.g != null ? this.poolAt(ui.hint.g) : this.cell(ui.hint.t); h += `<circle class="pulse" cx="${x}" cy="${y}" r="68" fill="none" stroke="#fff07a" stroke-width="13"/>`; }
    return h;
  },
  ptr(s, ui, X, Y, type) {
    if (type === 'move') return;
    if (s.hold < 0) { if (type === 'down') { const g = s.pool.find(p => { const [x, y] = this.poolAt(p); return Math.abs(x - X) < 59 && Math.abs(y - Y) < 84; }); if (g != null) return { g }; } return; }
    const t = range(16).find(i => { const [x, y] = this.cell(i); return s.b[i] < 0 && Math.hypot(x - X, y - Y) < 70; }); if (t != null) return { t };
  },
  stat: (s, o) => s.turn === o && !s.over ? (s.hold < 0 ? '골라 주는 중' : '놓는 중') : '',
  say: (s, ui) => s.hold < 0 ? `<b>${ui.names[(s.turn + 1) % s.n]}</b>에게 줄 몬스터를 골라요` : '받은 몬스터를 빈 칸에 놓아요'
};

/* =====================================================================
   4. 펭귄 물고기 잡기 (헤이, 댓츠 마이 피시)
   ===================================================================== */
const D6 = [[0, 2], [1, 1], [1, -1], [0, -2], [-1, -1], [-1, 1]];
const penguin = {
  id: 'penguin', name: '펭귄 물고기 잡기', orig: '헤이, 댓츠 마이 피시!', color: '#2f7fc2', players: [2, 3, 4], depth: [1, 2, 3],
  desc: '미끄러지며 물고기를 모아요. 지나간 얼음은 사라져요!',
  how: ['먼저 돌아가며 펭귄을 <b>물고기 1마리 얼음</b>에 놓아요.',
    '내 차례에 펭귄 하나를 <b>곧게 쭉</b> 미끄러뜨려요. 원하는 만큼 가도 돼요.',
    '떠난 얼음은 물고기와 함께 내 것이 되고, 그 자리는 바다가 돼요.',
    '구멍과 다른 펭귄은 못 지나가요. 모두 못 움직이면 물고기가 많은 사람이 이겨요.'],
  tip: '친구 펭귄을 외딴 얼음에 가두면, 넓은 얼음은 전부 내 차지예요.',
  opts: [{ v: 6, label: '작은 얼음 (33칸)' }, { v: 8, label: '진짜 얼음 (60칸)' }],
  init(n, R, ex, first) {
    const W = R, tiles = []; for (let r = 0; r < R; r++) for (let c = 0; c < (r % 2 ? W : W - 1); c++) tiles.push([r, 2 * c + (r % 2 ? 0 : 1)]);
    const T = tiles.length, two = Math.round(T / 3), three = Math.round(T / 6), f = shuffle([...Array(T - two - three).fill(1), ...Array(two).fill(2), ...Array(three).fill(3)]);
    const per = R === 8 ? { 2: 4, 3: 3, 4: 2 }[n] : { 2: 3, 3: 2, 4: 2 }[n];
    return { n, R, first, turn: first, tiles, f, pg: [], put: Array(n).fill(per), fish: Array(n).fill(0), cnt: Array(n).fill(0), last: null, over: null };
  },
  map(s) { if (!this._m[s.R]) { const M = {}; s.tiles.forEach((t, i) => M[t[0] + ',' + t[1]] = i); this._m[s.R] = s.tiles.map(t => D6.map(d => { const k = M[(t[0] + d[0]) + ',' + (t[1] + d[1])]; return k == null ? -1 : k; })); } return this._m[s.R]; },
  _m: {},
  slides(s, at) { const nb = this.map(s), occ = new Set(s.pg.map(p => p.t)), out = []; for (let d = 0; d < 6; d++) for (let k = nb[at][d]; k >= 0 && s.f[k] && !occ.has(k); k = nb[k][d]) out.push(k); return out; },
  placing: s => s.put.some(x => x > 0),
  cand(s) {
    if (this.placing(s)) { const occ = new Set(s.pg.map(p => p.t)); return s.f.map((f, t) => f === 1 && !occ.has(t) ? { t } : null).filter(Boolean); }
    const out = []; s.pg.forEach((p, i) => { if (p.o === s.turn) for (const t of this.slides(s, p.t)) out.push({ i, t }); }); return out;
  },
  apply(s, m) {
    s = clone(s); const o = s.turn;
    if (m.i == null) {
      s.pg.push({ o, t: m.t }); s.put[o]--; s.last = null; s.turn = (o + 1) % s.n;
      if (this.placing(s)) return s; s.turn = (s.first + s.n - 1) % s.n;
    } else { const p = s.pg[m.i]; s.fish[o] += s.f[p.t]; s.cnt[o]++; s.f[p.t] = 0; s.last = { from: p.t, to: m.t }; p.t = m.t; }
    for (let k = 1; k <= s.n; k++) { const q = (s.turn + k) % s.n; if (s.pg.some(p => p.o === q && this.slides(s, p.t).length)) { s.turn = q; return s; } }
    for (const p of s.pg) { s.fish[p.o] += s.f[p.t]; s.cnt[p.o]++; }
    const best = Math.max(...s.fish), tie = range(s.n).filter(q => s.fish[q] === best), c = Math.max(...tie.map(q => s.cnt[q]));
    s.over = { win: tie.filter(q => s.cnt[q] === c), text: `물고기 ${best}마리로 가장 많이 잡았어요!` }; return s;
  },
  eval(s, me) {
    const nb = this.map(s), v = s.fish.map(x => x * 10), seen = new Uint8Array(s.f.length);
    for (const p of s.pg) {
      v[p.o] += Math.min(this.slides(s, p.t).length, 10) * 1.5;
      if (seen[p.t]) continue; const q = [p.t]; seen[p.t] = 1; let sum = 0;
      for (let i = 0; i < q.length; i++) { sum += s.f[q[i]]; for (const k of nb[q[i]]) if (k >= 0 && s.f[k] && !seen[k]) { seen[k] = 1; q.push(k); } }
      const own = s.pg.filter(a => q.includes(a.t)); for (const a of own) v[a.o] += sum * 8 / own.length;
    }
    return v[me] - Math.max(...v.filter((_, o) => o !== me));
  },
  ui: () => ({ sel: null }),
  geo(s) { const w = 960 / s.R; return { w, xy: i => { const [r, c] = s.tiles[i]; return [20 + w / 2 + c * w / 2, 500 + (r - (s.R - 1) / 2) * w * .87]; } }; },
  pen(o, k) {
    const c = C[o];
    return `<g transform="scale(${k})"><ellipse cx="4" cy="44" rx="36" ry="10" fill="#000" opacity=".25"/><path d="M-20 40l-10 8h18zM20 40l10 8h-18z" fill="#f79a2a" stroke="#b86208" stroke-width="3" stroke-linejoin="round"/><path d="M-32 0Q-46 14-38 28L-26 18ZM32 0Q46 14 38 28L26 18Z" fill="#2c3550"/>
      <path d="M0-50C30-50 34-20 34 8C34 34 20 44 0 44C-20 44-34 34-34 8C-34-20-30-50 0-50Z" fill="#39435f" stroke="#1d2338" stroke-width="4"/><path d="M0-24C10-38 26-30 25-12C24 0 26 6 24 16C22 34 10 40 0 40C-10 40-22 34-24 16C-26 6-24 0-25-12C-26-30-10-38 0-24Z" fill="#fff"/>
      <circle cx="-10" cy="-19" r="5" fill="#1b1d2b"/><circle cx="10" cy="-19" r="5" fill="#1b1d2b"/><path d="M-7-11H7L0-2Z" fill="#f79a2a" stroke="#b86208" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-33 2Q0 16 33 2L33 14Q0 28-33 14Z" fill="${c.c}" stroke="${c.d}" stroke-width="3" stroke-linejoin="round"/><path d="M12 14L26 10L28 36L15 38Z" fill="${c.c}" stroke="${c.d}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-23-38Q0-62 23-38Z" fill="${c.c}" stroke="${c.d}" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-54" r="7" fill="#fff" stroke="${c.d}" stroke-width="3"/></g>`;
  },
  view(s, ui) {
    const { w, xy } = this.geo(s), R = w * .555, hex = (x, y, r) => range(6).map(k => `${(x + r * Math.sin(k * Math.PI / 3)).toFixed(1)},${(y + r * Math.cos(k * Math.PI / 3)).toFixed(1)}`).join(' ');
    let h = `<rect width="1000" height="1000" rx="40" fill="#1c6aa8"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".16"><path d="M60 40q25-20 50 0t50 0M800 60q25-20 50 0t50 0M120 965q25-20 50 0t50 0M720 950q25-20 50 0t50 0"/></g>`;
    const go = ui.live ? (this.placing(s) ? this.cand(s).map(m => m.t) : ui.sel != null ? this.slides(s, s.pg[ui.sel].t) : []) : [], occ = new Set(s.pg.map(p => p.t));
    s.f.forEach((f, i) => {
      const [x, y] = xy(i); if (!f) { if (s.last && s.last.from === i) h += `<circle cx="${x}" cy="${y}" r="${R * .4}" fill="none" stroke="#fff" stroke-width="5" opacity=".5"/>`; return; }
      const on = go.includes(i);
      h += `<polygon points="${hex(x, y + 11, R)}" fill="#7fb6dc"/><polygon points="${hex(x, y, R)}" fill="${on ? '#fff3a8' : '#f2fbff'}" stroke="${on ? '#e0a100' : '#cfe8f7'}" stroke-width="${on ? 6 : 3}"/>`;
      if (!occ.has(i)) { const P = { 1: [[0, 0]], 2: [[0, -.3], [0, .3]], 3: [[0, -.46], [-.05, 0], [0, .46]] }[f]; for (const p of P) h += `<g transform="translate(${x + p[0] * R} ${y + p[1] * R}) scale(${R / 62})"><path d="M-26 0Q-6-19 14 0L27-11V11L14 0Q-6 19-26 0Z" fill="${['', '#5aa9d6', '#f29b38', '#e8577e'][f]}" stroke="#23455e" stroke-width="3" stroke-linejoin="round"/><circle cx="-14" cy="-2" r="3" fill="#23455e"/></g>`; }
    });
    s.pg.forEach((p, i) => { const [x, y] = xy(p.t); h += (ui.live && !this.placing(s) && p.o === s.turn && (ui.sel === i || (ui.sel == null && this.slides(s, p.t).length)) ? ring(x, y, R * .8) : '') + piece('n' + i, x, y - R * .1, this.pen(p.o, R / 62)); });
    if (ui.hint) { const m = ui.hint, b = xy(m.t); h += m.i == null ? `<circle class="pulse" cx="${b[0]}" cy="${b[1]}" r="${R * .8}" fill="none" stroke="#ffb300" stroke-width="13"/>` : arrow(xy(s.pg[m.i].t), b); }
    return h;
  },
  ptr(s, ui, X, Y, type) {
    if (type === 'move') return;
    const { w, xy } = this.geo(s); let t = -1, d = w * .56; s.f.forEach((f, i) => { if (f) { const [x, y] = xy(i), q = Math.hypot(x - X, y - Y); if (q < d) { d = q; t = i; } } }); if (t < 0) return;
    if (this.placing(s)) return type === 'down' ? this.cand(s).find(m => m.t === t) : undefined;
    const i = s.pg.findIndex(p => p.t === t);
    if (i >= 0) { if (type === 'down' && s.pg[i].o === s.turn) { ui.sel = i; ui.hit = 1; } return; }
    if (ui.sel != null && this.slides(s, s.pg[ui.sel].t).includes(t)) return { i: ui.sel, t };
  },
  stat: (s, o) => `🐟 ${s.fish[o]}` + (s.put[o] ? ` · 놓을 펭귄 ${s.put[o]}` : ''),
  say(s, ui) { return this.placing(s) ? '노란 얼음에 펭귄을 놓아요' : ui.sel == null ? '움직일 펭귄을 골라요' : '노란 얼음 중 한 곳으로 쭉 미끄러져요'; }
};

/* =====================================================================
   5. 모서리 블록 (블로커스)
   ===================================================================== */
const SH = ['#', '##', '###', '##/#.', '####', '##/##', '###/.#.', '###/#..', '##./.##', '#####', '####/#...', '####/.#..', '###/##.', '###/#.#', '###/#../#..', '##./.##/..#', '.#./###/.#.', '###/.#./.#.', '.##/##./.#.', '##../.###', '##./.#./.##']
  .map(t => { const o = []; t.split('/').forEach((l, y) => [...l].forEach((ch, x) => ch === '#' && o.push([x, y]))); return o; });
const norm = a => { const x = Math.min(...a.map(p => p[0])), y = Math.min(...a.map(p => p[1])); return a.map(p => [p[0] - x, p[1] - y]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); };
const rot = a => norm(a.map(([x, y]) => [-y, x])), flip = a => norm(a.map(([x, y]) => [-x, y]));
const OR = SH.map(a => { const out = [], seen = {}; let b = norm(a); for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) { const k = JSON.stringify(b); if (!seen[k]) { seen[k] = 1; out.push(b); } b = rot(b); } b = flip(b); } return out; });
const orIdx = (p, a) => { const k = JSON.stringify(a); return OR[p].findIndex(b => JSON.stringify(b) === k); };
const DG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const block = {
  id: 'block', name: '모서리 블록', orig: '블로커스', color: '#c9503c', players: [2, 3, 4],
  desc: '내 블록끼리 모서리만 콕! 닿게 놓아 땅을 넓혀요.',
  how: ['첫 블록은 <b>내 구석 칸</b>을 덮게 놓아요.',
    '다음부터는 내 블록과 <b>모서리(꼭짓점)만</b> 콕 닿게 놓아요.',
    '내 블록끼리 옆면이 붙으면 안 돼요. 친구 블록과는 붙어도 괜찮아요.',
    '더 놓을 수 없으면 쉬어요. 모두 끝났을 때 칸을 가장 많이 채운 사람이 이겨요.'],
  tip: '큰 블록부터, 가운데 쪽으로 먼저 뻗어 나가요. 작은 블록은 마지막 틈에 써요.',
  opts: [{ v: 9, label: '꼬마 블록 (9개씩)' }, { v: 21, label: '진짜 블록 (21개씩)' }],
  init(n, K, ex, first) { const N = K === 9 ? { 2: 8, 3: 10, 4: 11 }[n] : { 2: 14, 3: 17, 4: 20 }[n]; return { n, K, N, turn: first, b: Array(N * N).fill(-1), used: Array(n).fill(0), out: Array(n).fill(false), sc: Array(n).fill(0), last: null, over: null }; },
  corner(s, o) { const e = s.N - 1; return (s.n === 2 ? [[0, 0], [e, e]] : [[0, 0], [e, 0], [e, e], [0, e]])[o]; },
  at: (s, x, y) => x < 0 || y < 0 || x >= s.N || y >= s.N ? -2 : s.b[y * s.N + x],
  side(s, o, x, y) { return D4.some(d => this.at(s, x + d[0], y + d[1]) === o); },
  ok(s, o, cells, X, Y) {
    let touch = false; const c = s.used[o] ? null : this.corner(s, o);
    for (const [a, b] of cells) {
      const x = a + X, y = b + Y; if (this.at(s, x, y) !== -1 || this.side(s, o, x, y)) return false;
      if (c ? x === c[0] && y === c[1] : DG.some(d => this.at(s, x + d[0], y + d[1]) === o)) touch = true;
    }
    return touch;
  },
  anchors(s, o) {
    if (!s.used[o]) return [this.corner(s, o)];
    const out = []; for (let y = 0; y < s.N; y++) for (let x = 0; x < s.N; x++) if (s.b[y * s.N + x] === -1 && !this.side(s, o, x, y) && DG.some(d => this.at(s, x + d[0], y + d[1]) === o)) out.push([x, y]); return out;
  },
  gen(s, o, one, only) {
    const out = [], an = this.anchors(s, o), seen = new Set();
    for (let p = 0; p < s.K; p++) { if (s.used[o] >> p & 1 || (only != null && p !== only)) continue; for (let k = 0; k < OR[p].length; k++) for (const [ax, ay] of an) for (const [cx, cy] of OR[p][k]) { const x = ax - cx, y = ay - cy, key = ((p * 8 + k) * 32 + x + 5) * 32 + y + 5; if (seen.has(key)) continue; seen.add(key); if (this.ok(s, o, OR[p][k], x, y)) { out.push({ p, k, x, y }); if (one) return out; } } }
    return out;
  },
  cand(s) { return this.gen(s, s.turn); },
  apply(s, m) {
    s = clone(s); const o = s.turn, cs = OR[m.p][m.k].map(c => (c[1] + m.y) * s.N + c[0] + m.x);
    cs.forEach(i => s.b[i] = o); s.used[o] |= 1 << m.p; s.sc[o] += cs.length; s.last = cs;
    for (let k = 1; k <= s.n; k++) { const q = (o + k) % s.n; if (s.out[q]) continue; if (this.gen(s, q, true).length) { s.turn = q; return s; } s.out[q] = true; }
    const b = Math.max(...s.sc); s.over = { win: range(s.n).filter(q => s.sc[q] === b), text: `땅을 ${b}칸이나 채웠어요!` }; return s;
  },
  think(s, level) {
    const o = s.turn, all = shuffle(this.gen(s, o)); if (!all.length) return null;
    const z = m => OR[m.p][0].length; if (level === 1 && Math.random() < .5) return all.slice(0, 6).sort((a, b) => z(b) - z(a))[0];
    all.sort((a, b) => z(b) - z(a)); const mid = (s.N - 1) / 2, early = s.sc[o] < s.N * 1.2, hard = level === 3;
    const put = m => { const t = Object.assign({}, s, { b: s.b.slice(), used: s.used.slice() }); OR[m.p][m.k].forEach(c => t.b[(c[1] + m.y) * s.N + c[0] + m.x] = o); t.used[o] |= 1 << m.p; return t; };
    let list = all.slice(0, hard ? 500 : 120).map(m => {
      let v = z(m) * 6 + this.anchors(put(m), o).length * 1.6 + Math.random() * (hard ? .5 : 8);
      if (early) v -= Math.min(...OR[m.p][m.k].map(c => Math.abs(c[0] + m.x - mid) + Math.abs(c[1] + m.y - mid))) * 1.5;
      return [v, m];
    }).sort((a, b) => b[0] - a[0]);
    if (!hard) return list[0][1];
    // 어려움: 좋은 후보 몇 개는 "다음에 놓을 수 있는 칸 수"까지 세어 비교 (내 것은 많게, 상대는 적게)
    const room = (t, q) => { if (s.out[q] || !t.used[q]) return 0; const by = {}; for (const m of this.gen(t, q)) by[m.p] = (by[m.p] || 0) + 1; let r = 0; for (const p in by) r += OR[p][0].length * Math.min(1, .5 + by[p] / 12); return r; };
    let best = null, bv = -Infinity; const end = Date.now() + 900;
    for (const [v, m] of list.slice(0, 36)) { const t = put(m); let w = z(m) * 2 + room(t, o) + v * .15; for (let q = 0; q < s.n; q++) if (q !== o) w -= room(t, q) / (s.n - 1); if (w > bv) { bv = w; best = m; } if (Date.now() > end) break; }
    return best;
  },
  ui: () => ({ p: null }),
  geo: s => ({ L: 24, q: 952 / s.N }),
  sq(x, y, q, o, cls) { const c = C[o]; return `<g${cls ? ` class="${cls}"` : ''}><rect x="${x + 1}" y="${y + 1}" width="${q - 2}" height="${q - 2}" rx="${q * .14}" fill="${c.c}" stroke="${c.d}" stroke-width="${q * .05}"/><path d="M${x + q * .18} ${y + q * .72}V${y + q * .18}H${x + q * .72}" fill="none" stroke="#fff" stroke-width="${q * .09}" stroke-linecap="round" opacity=".55"/></g>`; },
  view(s, ui) {
    const { L, q } = this.geo(s); let h = `<rect width="1000" height="1000" rx="30" fill="#8f3527"/><rect x="${L - 6}" y="${L - 6}" width="964" height="964" rx="10" fill="#e8dccb"/>`;
    for (let i = 0; i < s.N * s.N; i++) { const x = L + (i % s.N) * q, y = L + (i / s.N | 0) * q; h += s.b[i] < 0 ? `<rect x="${x + 1.5}" y="${y + 1.5}" width="${q - 3}" height="${q - 3}" rx="${q * .12}" fill="#f8f0e3"/>` : this.sq(x, y, q, s.b[i], s.last && s.last.includes(i) ? 'pop' : ''); }
    for (let o = 0; o < s.n; o++) if (!s.used[o]) { const [x, y] = this.corner(s, o); h += `<rect x="${L + x * q + 3}" y="${L + y * q + 3}" width="${q - 6}" height="${q - 6}" rx="${q * .12}" fill="${C[o].c}" opacity=".35"/><g transform="translate(${L + (x + .5) * q} ${L + (y + .5) * q})">${face(o, q * .36)}</g>`; }
    if (ui.live) for (const [x, y] of s.used[s.turn] ? this.anchors(s, s.turn) : []) h += `<circle cx="${L + (x + .5) * q}" cy="${L + (y + .5) * q}" r="${q * .16}" fill="${C[s.turn].c}" stroke="#fff" stroke-width="3"/>`;
    const ghost = (m, col, cls) => OR[m.p][m.k].map(c => `<rect class="${cls}" x="${L + (c[0] + m.x) * q + 2}" y="${L + (c[1] + m.y) * q + 2}" width="${q - 4}" height="${q - 4}" rx="${q * .14}" fill="${col[0]}" stroke="${col[1]}" stroke-width="${q * .1}"/>`).join('');
    if (ui.p != null) h += this.good(s, ui) ? ghost(ui, [C[s.turn].c, '#1d7a34'], 'ghost') : ghost(ui, ['#ff9b9b', '#b01c1c'], 'ghost');
    if (ui.hint) h += ghost(ui.hint, ['#fff07a', '#b07a00'], 'pulse');
    return h;
  },
  good(s, ui) { return ui.p != null && this.ok(s, s.turn, OR[ui.p][ui.k], ui.x, ui.y); },
  clampG(s, ui) { const c = OR[ui.p][ui.k], w = Math.max(...c.map(a => a[0])), h = Math.max(...c.map(a => a[1])); ui.x = Math.max(0, Math.min(s.N - 1 - w, ui.x)); ui.y = Math.max(0, Math.min(s.N - 1 - h, ui.y)); return [w, h]; },
  ptr(s, ui, X, Y, type) {       // 끌면 손가락이 움직인 만큼, 톡 누르면 그 자리로
    if (ui.p == null) return; const { L, q } = this.geo(s);
    if (type === 'down') { ui.d = { X, Y, x: ui.x, y: ui.y, m: 0 }; return; }
    if (!ui.d) return;
    const dx = X - ui.d.X, dy = Y - ui.d.Y; if (Math.hypot(dx, dy) > q * .45) ui.d.m = 1;
    if (ui.d.m) { ui.x = ui.d.x + Math.round(dx / q); ui.y = ui.d.y + Math.round(dy / q); this.clampG(s, ui); }
    else if (type === 'up') { const [w, h] = this.clampG(s, ui); ui.x = Math.round((X - L) / q - (w + 1) / 2); ui.y = Math.round((Y - L) / q - (h + 1) / 2); this.clampG(s, ui); }
    if (type === 'up') ui.d = null;
  },
  btns(s, ui) { const no = ui.p == null; return [{ id: 'rot', label: '⟳ 돌리기', dis: no }, { id: 'flip', label: '⇋ 뒤집기', dis: no }, { id: 'ok', label: '✔ 여기 놓기', dis: !this.good(s, ui), main: 1 }]; },
  tray(s, ui) {
    const o = s.turn; return range(s.K).reverse().map(p => {
      const a = OR[p][0], w = Math.max(...a.map(c => c[0])) + 1, h = Math.max(...a.map(c => c[1])) + 1, used = s.used[o] >> p & 1;
      return `<button class="tp${ui.p === p ? ' on' : ''}" data-act="p${p}" ${used ? 'disabled' : ''} aria-label="블록 ${p + 1}">${used ? '' : `<svg viewBox="${w * 5 - 27} ${h * 5 - 27} 54 54">${a.map(c => this.sq(c[0] * 10, c[1] * 10, 10, o)).join('')}</svg>`}</button>`;
    }).join('');
  },
  press(s, ui, id) {
    if (id === 'ok') return this.good(s, ui) ? { p: ui.p, k: ui.k, x: ui.x, y: ui.y } : undefined;
    if (id === 'rot' || id === 'flip') { if (ui.p != null) { ui.k = orIdx(ui.p, (id === 'rot' ? rot : flip)(OR[ui.p][ui.k])); this.clampG(s, ui); } return; }
    const p = +id.slice(1); if (ui.p === p) { ui.p = null; return; }
    const m = shuffle(this.gen(s, s.turn, false, p))[0]; ui.none = !m; Object.assign(ui, m || { p, k: 0, x: s.N / 2 - 1 | 0, y: s.N / 2 - 1 | 0 });
  },
  stat: (s, o) => `${s.sc[o]}칸` + (s.out[o] ? ' · 다 놓았어요' : ''),
  say(s, ui) { return ui.p == null ? '아래에서 블록을 하나 골라요' : this.good(s, ui) ? '좋아요! 끌어서 옮기거나 “여기 놓기”를 눌러요' : ui.none ? '이 블록은 지금 놓을 곳이 없어요. 다른 블록을 골라요' : '동그란 점을 덮게 끌어 봐요. 옆면은 붙으면 안 돼요'; }
};

const api = { C, face, games: [gulp, wall, penguin, block, monster], think, clone, sizeOf: p => OR[p][0].length };
if (typeof module !== 'undefined') module.exports = api; else root.BG = api;
})(this);
