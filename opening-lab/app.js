import { build, key, Chess } from './lib.js';
import { Board, mini, NAMES } from './board.js?v=3';
import { analyse, uci, sans } from './engine.js';
import { fetchGames, report } from './games.js';

const SITE = 'opening-lab', P = window.Players, app = document.getElementById('app');
const OPENS = build(), LINES = OPENS.flatMap(o => o.lines);
const lineOf = id => LINES.find(l => l.id === id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const other = c => (c === 'w' ? 'b' : 'w'), sideName = c => (c === 'w' ? '백' : '흑');
const $ = s => app.querySelector(s);
const go = h => { if (location.hash === h) route(); else location.hash = h; };

/* ── 기억하기: 틀리지 않고 끝낼 때마다 다음 복습이 멀어져요 ── */
const GAP = [0, 1, 3, 7, 16, 35];
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const sid = l => l.open.id + '/' + l.name;
const srs = () => P.get(SITE, 'srs', {});
const cardOf = l => srs()[sid(l)];
function grade(l, misses) {
  const all = srs(), c = all[sid(l)] || { box: 0, n: 0 };
  if (misses) { c.box = 0; c.due = day(); }
  else if (!c.n || c.due <= day()) { c.box = Math.min(5, c.box + 1); c.due = day(GAP[c.box]); }   // 하루에 여러 번 맞혀도 한 칸만
  c.n++; all[sid(l)] = c; P.set(SITE, 'srs', all);
  P.log(SITE, { kind: 'quiz', q: `${l.open.name} · ${l.name}`, ok: !misses });
  return c;
}
const dueLines = () => LINES.filter(l => { const c = cardOf(l); return c && c.due <= day(); });
const boxes = l => { const b = cardOf(l)?.box || 0; return `<span class="box" role="img" aria-label="익힘 ${b}/5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span>`; };

/* 처음 배우는 순서: 자주 만나는 것과 바로 지는 것부터 */
const ORDER = ['italian:0', 'e5:0', 'e5:4', 'd4:2', 'italian:1', 'd4:0', 'e4others:0', 'e4others:2', 'e4others:3', 'e4others:4', 'traps:0', 'e5:3', 'e5:2'];
const nextNew = () => [...ORDER.map(lineOf), ...LINES].find(l => !cardOf(l));

const endFen = l => l.moves.at(-1).after;
const num = i => (i >> 1) + 1 + (i % 2 ? '...' : '. ');
const moveList = (moves, on, click) => `<div class="list">${moves.map((m, i) => `${m.color === 'w' || !i ? `<span>${num(i + (moves[0].color === 'b' ? 1 : 0)).trim()}</span>` : ''}${click ? `<button data-i="${i + 1}" class="${i + 1 === on ? 'on' : ''}">${m.san}</button>` : `<em class="${i + 1 === on ? 'on' : ''}">${m.san}</em>`}`).join('')}</div>`;
const scrollList = () => { const l = $('.list'), o = $('.list .on'); if (l && o) l.scrollTop = o.offsetTop - l.offsetTop - 60; };
const score = cp => Math.abs(cp) > 9000 ? (cp > 0 ? '메이트로 이기는 자리' : '메이트로 지는 자리') : (cp >= 0 ? '+' : '−') + (Math.abs(cp) / 100).toFixed(1);

/* ── 첫 화면 ── */
function home() {
  const due = dueLines(), l = due[0] || nextNew() || LINES[0], done = LINES.filter(cardOf).length;
  const group = (g, title, text) => `<section class="sec"><h2>${title}</h2><p>${text}</p><div class="cards">${OPENS.filter(o => o.group === g).map(o => {
    const n = o.lines.length, sum = o.lines.reduce((a, x) => a + (cardOf(x)?.box || 0), 0);
    return `<button class="card" data-go="#/o/${o.id}">${mini(o.lines[0].moves[Math.min(5, o.lines[0].moves.length - 1)].after, o.side === 'b')}<span><h3>${o.name}</h3><p>${o.short}</p><span class="bar" role="img" aria-label="익힘 ${Math.round(sum / n * 20)}퍼센트"><i style="width:${sum / n * 20}%"></i></span></span></button>`;
  }).join('')}</div></section>`;
  app.innerHTML = `<div class="hero"><div class="wrap"><div class="top"><a href="../">← 놀이터</a></div>
    <div class="in">${mini(endFen(l), l.side === 'b')}<div class="txt"><h1>체스 오프닝 연습장</h1>
      <p class="now">${due.length ? `오늘 복습할 줄이 ${due.length}개 있어요` : `${done ? '다음에 배울 줄' : '여기부터 시작해요'}: ${l.open.name}, ${l.name}`}</p>
      <p>${due.length ? '틀리지 않고 끝내면 다음 복습이 며칠 뒤로 멀어져요.' : '왜 그 수를 두는지 먼저 보고, 그다음 직접 두면서 외워요.'}</p>
      <div class="row">${due.length ? '<button class="btn key" data-go="#/review">복습 시작</button>' : `<button class="btn key" data-go="#/learn/${l.id}">배우기</button><button class="btn ghost" data-go="#/drill/${l.id}">바로 연습</button>`}</div>
    </div></div></div></div>
    <div class="wrap">${group('w', '백으로 둘 때', '첫 수를 e4나 d4 하나로 정하면 외울 것이 절반으로 줄어요.')}
      ${group('b', '흑으로 둘 때', 'e4에는 e5나 카로칸 중 하나, d4에는 d5를 익혀요.')}
      ${group('t', '함정과 처벌', '상대의 흔한 실수를 놓치지 않는 연습이에요.')}</div>
    <div class="band"><div class="wrap tools"><div><h2>오프닝 이름 찾기</h2><p class="sub">수를 하나씩 두면 무슨 오프닝인지, 괜찮은 수인지 알려 줘요.</p></div><button class="btn go" data-go="#/name">이름 찾기</button></div>
      <div class="wrap tools"><div><h2>내 게임 점검</h2><p class="sub">체스닷컴 아이디로 최근 게임을 읽어, 오프닝에서 어디부터 벗어나는지 찾아요.</p></div><button class="btn go" data-go="#/games">점검하기</button></div></div>
    <div class="wrap foot">줄마다 수순은 Stockfish로 확인했어요. 기록은 이 기기 안에만 남아요. 엔진 Stockfish.js(<a href="vendor/stockfish-COPYING.txt">GPL-3.0</a>, <a href="https://github.com/nmrugg/stockfish.js">소스</a>), 규칙 chess.js(<a href="vendor/chess.js-LICENSE.txt">BSD-2</a>), 오프닝 이름 <a href="https://github.com/lichess-org/chess-openings">Lichess</a>(CC0), 기물 그림 Cburnett(<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>).</div>`;
}

/* ── 오프닝 하나 ── */
function opening(id) {
  const o = OPENS.find(x => x.id === id); if (!o) return go('#/');
  app.innerHTML = `<div class="wrap head"><div class="top"><button data-go="#/">← 오프닝 목록</button></div>
    <div class="intro">${mini(endFen(o.lines[0]), o.side === 'b')}<div class="txt"><div><h1>${o.name}</h1><span class="en">${esc(o.en)}</span></div>
      <button class="btn go" data-go="#/mix/${o.id}">전체 섞어 연습</button></div><p class="long">${o.why}</p></div>
    ${o.lines.map(l => `<div class="ln"><div><h3>${l.name}${l.risky ? '<span class="pill warn">도박 수</span>' : ''}</h3><small>${o.id === 'traps' ? sideName(l.side) + '으로 두기 · ' : ''}${esc(l.tag)}</small></div>${boxes(l)}
      <div class="row"><button class="btn" data-go="#/learn/${l.id}">배우기</button><button class="btn" data-go="#/drill/${l.id}">연습</button></div></div>`).join('')}
    <div class="foot">동그라미는 익힌 정도예요. 틀리지 않고 끝낼 때마다 하나씩 차고, 틀리면 처음부터 다시 차요.</div></div>`;
}

/* 판 화면의 공통 틀 */
let board;
function stage(back, title) {
  app.innerHTML = `<div class="wrap head"><div class="top"><button data-go="${back}">← ${esc(title)}</button></div><div class="stage"><div id="bd"></div><div class="panel" id="pn"></div></div></div>`;
}

/* ── 배우기 ── */
let stepKey = null;
function learn(id, at = 0) {
  const l = lineOf(id); if (!l) return go('#/');
  let i = +at || 0, note = '';
  stage('#/o/' + l.open.id, l.open.name);
  board = new Board($('#bd'), m => {
    if (m.san === l.moves[i].san) return step(i + 1);
    note = `<p class="r">${esc(m.san)}도 규칙에는 맞지만, 이 줄에서는 주황 화살표의 수를 둬요.</p>`; draw();
  });
  const step = n => { i = Math.max(0, Math.min(l.moves.length, n)); note = ''; draw(); };
  const draw = () => {
    const m = l.moves[i - 1], n = l.moves[i], mine = n?.color === l.side, nm = nameAt(l.moves.slice(0, i));
    board.set({ fen: m ? m.after : l.moves[0].before, flip: l.side === 'b', last: m && [m.from, m.to], arrows: mine ? [[n.from, n.to]] : [], can: mine ? l.side : null });
    // 같은 자리에서 상대가 다르게 두는 다른 줄
    const alts = n && !mine ? l.open.lines.filter(x => x !== l && x.side === l.side).map(x => ({ x, j: x.moves.findIndex(y => key(y.before) === key(n.before)) })).filter(a => a.j >= 0 && a.x.moves[a.j].san !== n.san) : [];
    $('#pn').innerHTML = `<div><h2>${l.name}${l.risky ? '<span class="pill warn">도박 수</span>' : ''}</h2><span class="sub">${sideName(l.side)}으로 두기</span>${nm ? `<p class="en">지금 이름: ${esc(nm.ko)}</p>` : ''}</div>
      <div class="say" aria-live="polite">${note}${m ? `<p><b class="mv">${m.san}</b> <span class="sub">${m.color === l.side ? '내 수' : '상대'}</span></p>${m.note ? `<p>${m.note}</p>` : ''}` : '<p>화살표대로 직접 두거나, 다음 버튼으로 넘겨 보세요. 수마다 이유가 나와요.</p>'}
        ${!n ? `<h3>이제부터의 계획</h3><ul class="plan">${l.plan.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}</div>
      ${n ? `<div class="nav"><button class="btn" data-a="first" aria-label="처음으로">«</button><button class="btn" data-a="prev" aria-label="이전 수">‹</button><button class="btn go" data-a="next">다음 ›</button></div>`
        : `<div class="row"><button class="btn go" data-go="#/drill/${l.id}">외워서 둬 보기</button><button class="btn" data-a="play">여기서 이어 두기</button><button class="btn" data-a="prev">‹ 이전</button></div>`}
      ${alts.length ? `<div class="alt"><span class="sub">상대가 여기서 다르게 두면</span>${alts.map(a => `<button class="btn" data-go="#/learn/${a.x.id}/${a.j + 1}">${a.x.moves[a.j].san} → ${a.x.name}</button>`).join('')}</div>` : ''}
      ${moveList(l.moves, i, true)}`;
    scrollList();
  };
  acts = { first: () => step(0), prev: () => step(i - 1), next: () => step(i + 1), play: () => startPlay({ fen: endFen(l), side: l.side, back: location.hash, title: l.name }) };
  $('#pn').onclick = e => { const b = e.target.closest('.list button'); if (b) step(+b.dataset.i); };
  const token = view; stepKey = d => step(i + d); draw();
  if (!NM) loadNames().then(() => { if (token === view) draw(); }, () => {});
}

/* ── 이름 찾기: 양쪽 수를 자유롭게 두면 오프닝 이름을 알려 줘요 ── */
let NM, nmJob;
const loadNames = () => nmJob ||= fetch('names.json?v=1').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => NM = j).catch(e => { nmJob = null; throw e; });
const named = fen => { const p = NM?.pos[key(fen)]; return p && { en: NM.names[p[0]][0], ko: NM.names[p[0]][1], w: p[1] }; };
/* 지나온 자리 가운데 마지막으로 이름이 붙은 곳 */
const nameAt = moves => { for (let i = moves.length; i > 0; i--) { const n = named(moves[i - 1].after); if (n) return { ...n, at: i }; } return null; };
let nmMoves = [], nmAt = 0, nmFlip = false;

/* 둔 수의 평가: 두기 전 자리와 둔 뒤 자리를 엔진으로 견줘요 */
const EV = new Map(), cap = n => Math.max(-1000, Math.min(1000, n));
const QUAL = [['괜찮은 수', 'g'], ['조금 손해', 'y'], ['큰 실수', 'r']];
function quality(m) {
  const a = EV.get(m.before), b = EV.get(m.after); if (!a || !b) return null;
  const same = a.best === m.from + m.to + (m.promotion || ''), mated = b.cp > 9000 && a.cp > -9000;
  const loss = same ? 0 : Math.max(0, cap(a.cp) + cap(b.cp));
  return { a, b, same, mated, loss, q: same ? 0 : mated || loss >= 150 ? 2 : loss >= 50 ? 1 : 0 };
}
const bat = (w, yes, no) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? yes : no);
const ro = w => bat(w, (w.charCodeAt(w.length - 1) - 0xAC00) % 28 === 8 ? '로' : '으로', '로');
function tellMove(fen, u) {   // 첫 수가 하는 일을 말로
  const g = new Chess(fen), x = g.move(uci(u)), t = [];
  if (x.captured) t.push(`${ro(NAMES[x.piece])} ${bat(NAMES[x.captured], '을', '를')} 잡아요`);
  if (g.isCheckmate()) t.push('체크메이트예요'); else if (g.isCheck()) t.push('체크예요');
  return t.join('. ') + (t.length ? '.' : '');
}
const standing = cp => { const s = Math.abs(cp), who = cp > 0 ? '백' : '흑'; return s > 9000 ? `${who}이 메이트로 이기는 자리예요.` : s < 50 ? '지금은 둘이 비슷해요.' : `지금은 ${who}이 ${s < 150 ? '조금' : '많이'} 좋아요 (약 ${(s / 100).toFixed(1)}점).`; };
function finder() {
  const token = view, START = new Chess().fen(); let failed = false, broken = false, busy = false;
  stage('#/', '오프닝 목록');
  const put = m => { nmMoves = [...nmMoves.slice(0, nmAt), { san: m.san, from: m.from, to: m.to, color: m.color, promotion: m.promotion, before: m.before, after: m.after }]; nmAt++; draw(); };
  const draw = () => {
    const done = nmMoves.slice(0, nmAt), m = done.at(-1), fen = m ? m.after : START, n = nameAt(done), g = new Chess(fen);
    board.set({ fen, flip: nmFlip, last: m && [m.from, m.to], can: g.turn() });
    const next = NM ? g.moves({ verbose: true }).map(x => ({ x, n: named(x.after) })).filter(a => a.n).sort((a, b) => b.n.w - a.n.w).slice(0, 8) : [];
    const seen = new Set(), less = m ? LINES.map(l => ({ l, j: l.moves.findIndex(y => key(y.after) === key(fen)) })).filter(a => a.j >= 0 && !seen.has(a.l.open.id) && seen.add(a.l.open.id)).slice(0, 4) : [];
    $('#pn').innerHTML = `<div class="say" aria-live="polite">${failed ? '<p class="r">이름 자료를 불러오지 못했어요. 인터넷을 확인하고 새로 고쳐 주세요.</p>' : !NM ? '<p class="sub">이름을 불러오는 중…</p>' : !m ? '<h2>오프닝 이름 찾기</h2><p>백과 흑의 수를 번갈아 둬 보세요. 둘 때마다 오프닝 이름과, 괜찮은 수인지 실수인지를 알려 줘요.</p>'
      : n ? `<h2>${esc(n.ko)}</h2><p class="en">${esc(n.en)}</p>${n.at < nmAt ? `<p class="sub">${num(n.at - 1)}${n.at % 2 ? '' : ' '}${esc(done[n.at - 1].san)}까지의 이름이에요. 그 뒤로는 새 이름이 붙지 않았어요.</p>` : ''}` : '<h2>아직 이름이 없어요</h2>'}</div>
      <div class="nav four"><button class="btn" data-a="first" aria-label="처음으로" ${nmAt ? '' : 'disabled'}>«</button><button class="btn" data-a="prev" aria-label="이전 수" ${nmAt ? '' : 'disabled'}>‹</button><button class="btn" data-a="next" aria-label="다음 수" ${nmAt < nmMoves.length ? '' : 'disabled'}>›</button><button class="btn" data-a="flip">판 돌리기</button></div>
      ${m ? '<div class="verdict" id="vd" aria-live="polite"></div>' : ''}
      ${nmMoves.length ? moveList(nmMoves, nmAt, true) : ''}
      ${next.length ? `<div class="alt"><h3>다음 수에 따라</h3><div class="nexts">${next.map(a => `<button data-m="${esc(a.x.san)}"><b>${esc(a.x.san)}</b><span>${n && a.n.en === n.en ? '같은 오프닝' : esc(a.n.ko)}</span></button>`).join('')}</div></div>` : ''}
      ${less.length ? `<div class="alt"><span class="sub">이 자리를 지나는 배우기</span><div class="row">${less.map(a => `<button class="btn" data-go="#/learn/${a.l.id}/${a.j + 1}">${a.l.open.name}</button>`).join('')}</div></div>` : ''}`;
    scrollList(); verdict(); pump();
  };
  /* 판과 단추는 그대로 두고 평가만 채워요 */
  const verdict = () => {
    app.querySelectorAll('.list button').forEach(b => { b.dataset.q = ['', '?!', '?'][quality(nmMoves[b.dataset.i - 1])?.q || 0]; });
    const m = nmMoves[nmAt - 1], el = $('#vd'); if (!m || !el) return;
    const r = quality(m), mv = `<b>${esc(m.san)}</b>`;
    if (!r) { el.innerHTML = `<p class="sub">${broken ? '엔진을 켜지 못해 평가는 못 보여 줘요. 이름은 그대로 볼 수 있어요.' : m.san + ' 평가 중…'}</p>`; return; }
    const [t, c] = QUAL[r.q], own = NM && named(m.after), pv = r.b.lines[0]?.pv, over = new Chess(m.after).isGameOver();
    const why = r.mated ? '메이트를 허용해요.' : r.q ? `약 ${(r.loss / 100).toFixed(1)}점 손해예요.` : r.same ? '엔진이 고른 수와 같아요.' : '';
    const nm = !NM || over ? '' : r.q && own ? '이름은 있지만 좋은 수는 아니에요.' : !r.q && !own ? '이름은 없지만 약점은 아니에요.' : '';
    el.innerHTML = `<p>${mv} <span class="tag ${c}">${t}</span> ${why} ${nm}</p>${r.q && pv ? `<p>${r.q > 1 ? '벌주는 수' : '상대의 좋은 답'}: <b>${esc(sans(m.after, pv, 1)[0])}</b> ${tellMove(m.after, pv[0])}</p>${pv.length > 1 ? `<p class="sub">이어지는 흐름: ${esc(sans(m.after, pv, 5).join(' '))}</p>` : ''}` : ''}
      ${r.q && r.a.best ? `<p>더 좋았던 수: <b>${esc(sans(m.before, [r.a.best], 1)[0])}</b></p>` : ''}<p class="sub">${over ? (new Chess(m.after).isCheckmate() ? '체크메이트로 끝났어요.' : '무승부로 끝났어요.') : standing(m.color === 'w' ? -r.b.cp : r.b.cp)}</p>`;
    board.arrows(r.q && pv ? [[pv[0].slice(0, 2), pv[0].slice(2, 4)]] : []);
  };
  /* 보고 있는 수부터, 한 자리씩 */
  const pump = async () => {
    if (busy || broken) return; busy = true;
    try {
      for (;;) {
        const m = nmMoves[nmAt - 1], f = [...(m ? [m.before, m.after] : [START]), ...nmMoves.flatMap(x => [x.before, x.after])].find(x => !EV.has(x));
        if (!f) break;
        const r = await analyse(f, { ms: 600 }); EV.set(f, r);
        if (token !== view) return;
        verdict();
      }
    } catch { broken = true; if (token === view) verdict(); }
    busy = false;
  };
  board = new Board($('#bd'), put);
  const step = k => { nmAt = Math.max(0, Math.min(nmMoves.length, k)); draw(); };
  acts = { first: () => step(0), prev: () => step(nmAt - 1), next: () => step(nmAt + 1), flip: () => { nmFlip = !nmFlip; draw(); } };
  stepKey = d => step(nmAt + d);
  $('#pn').onclick = e => {
    const b = e.target.closest('.list button'), c = e.target.closest('[data-m]');
    if (b) step(+b.dataset.i);
    if (c) put(new Chess(nmAt ? nmMoves[nmAt - 1].after : START).move(c.dataset.m));
  };
  draw(); loadNames().catch(() => { failed = true; }).then(() => { if (token === view) draw(); });
}

/* ── 연습: 상대 수는 저절로, 내 수는 기억해서 ── */
function drill(queue, back, title, total = queue.length) {
  const l = queue[0]; if (!l) return go(back);
  let i = 0, miss = 0, here = 0, hint = 0, said = '', busy = false, over = false, lastOwn = null, lastOpp = null;
  const token = view;
  stage(back, title);
  const show = () => {
    const m = l.moves[i - 1], n = l.moves[i];
    board.set({ fen: m ? m.after : l.moves[0].before, flip: l.side === 'b', last: m && [m.from, m.to], can: n && n.color === l.side && !busy ? l.side : null,
      hint: n && hint > 0 ? n.from : null, arrows: n && hint > 1 ? [[n.from, n.to]] : [] });
    panel();
  };
  const panel = () => {
    const who = l.open.id === 'traps' || total === 1 || over ? l.name : l.open.name;
    const c = over && cardOf(l);
    $('#pn').innerHTML = `<div><h2>${who}</h2><span class="sub">${sideName(l.side)}으로 두기${total > 1 ? ` · ${total - queue.length + 1}/${total}번째 줄` : ''}</span></div>
      <div class="say" aria-live="polite">${over ? `<p class="${miss ? 'r' : 'g'}">${miss ? `끝! ${miss}번 틀렸어요. 오늘 한 번 더 해 봐요.` : '완벽해요! 하나도 안 틀렸어요.'}</p>${!miss && c.due > day() ? `<p class="sub">다음 복습은 ${GAP[c.box]}일 간격으로 잡았어요.</p>` : ''}<h3>이제부터의 계획</h3><ul class="plan">${l.plan.map(p => `<li>${p}</li>`).join('')}</ul>`
        : said || `${lastOwn ? `<p><span class="g">맞아요, ${lastOwn.san}.</span> ${lastOwn.note}</p>` : ''}${lastOpp ? `<p><b>상대 ${lastOpp.san}.</b> ${lastOpp.note}</p>` : ''}${busy ? '' : '<p>내 차례예요. 어떤 수를 둘까요?</p>'}`}</div>
      <div class="row">${over ? `${queue.length > 1 ? '<button class="btn go" data-a="next">다음 줄</button>' : `<button class="btn go" data-a="done">${total > 1 ? '마치기' : '목록으로'}</button>`}<button class="btn" data-a="again">다시</button><button class="btn" data-a="play">여기서 이어 두기</button>`
        : `<button class="btn" data-a="hint" ${busy || hint > 1 ? 'disabled' : ''}>${hint ? '답 보기' : '힌트'}</button><button class="btn" data-a="learn">설명 보며 배우기</button>`}</div>
      ${moveList(l.moves.slice(0, i), i)}`;
    scrollList();
  };
  const oppMove = () => {
    if (i >= l.moves.length) { over = true; busy = false; grade(l, miss); return show(); }
    if (l.moves[i].color === l.side) { busy = false; return show(); }
    busy = true; show();
    setTimeout(() => { if (token !== view) return; lastOpp = l.moves[i]; i++; oppMove(); }, 550);
  };
  board = new Board($('#bd'), m => {
    const n = l.moves[i];
    if (m.san === n.san) { lastOwn = n; lastOpp = null; here = hint = 0; said = ''; i++; return oppMove(); }
    if (!here++) miss++;
    if (here > 1) hint = Math.max(hint, 1); if (here > 2) hint = 2;
    const at = i, base = `<p class="r">${esc(m.san)}는 이 줄의 수가 아니에요.</p>`;
    said = base + '<p class="sub">왜 그런지 엔진이 보고 있어요…</p>'; show();
    judge(n.before, m, n).then(t => { if (token !== view || at !== i || !said.startsWith(base)) return; said = base + t; panel(); });
  });
  acts = {
    hint: () => { if (!here) { miss++; here = 1; } hint++; said = `<p>${hint > 1 ? '주황 화살표가 답이에요. 직접 둬 보세요.' : `${NAMES[new Chess(l.moves[i].before).get(l.moves[i].from).type]}를 움직여요. 표시한 칸을 보세요.`}</p>`; show(); },
    learn: () => go(`#/learn/${l.id}/${i}`), again: () => { view++; drill(queue, back, title, total); }, done: () => go(back),
    next: () => { view++; drill(queue.slice(1), back, title, total); },
    play: () => startPlay({ fen: endFen(l), side: l.side, back, title: l.name })
  };
  oppMove();
}

/* 내가 둔 수가 정답보다 얼마나 나쁜지, 상대가 어떻게 벌주는지 */
async function judge(fen, m, book) {
  try {
    const a = await analyse(m.after, { ms: 450 }), b = await analyse(book.after, { ms: 450 });
    const loss = a.cp - b.cp, punish = a.lines[0] ? sans(m.after, a.lines[0].pv, 3) : [];
    if (loss < 35) return '<p>나쁜 수는 아니에요. 엔진은 비슷하게 봐요. 다만 한 가지로 외워 두면 실전에서 덜 헷갈려요.</p>';
    if (a.cp > 9000) return `<p>그 수는 메이트를 허용해요. 상대가 <b>${punish.join(' ')}</b>로 공격해요.</p>`;
    const size = loss < 90 ? '조금 손해예요' : loss < 220 ? '폰 하나 넘게 손해예요' : '크게 손해예요';
    return `<p>${size} (약 ${(Math.min(loss, 2000) / 100).toFixed(1)}점). 상대가 <b>${punish.join(' ')}</b>로 받으면 곤란해요.</p>`;
  } catch { return '<p class="sub">엔진을 켜지 못해 설명은 못 보여 줘요. 다른 수를 찾아보세요.</p>'; }
}

/* ── 이어 두기: 오프닝 다음을 엔진과 ── */
const LEVELS = [['easy', '가볍게'], ['1320', '보통'], ['1700', '세게']];
let playCfg = null;
function startPlay(c) { playCfg = c; go('#/play'); }
function play() {
  if (!playCfg) return go('#/');
  const { fen, side, back, title } = playCfg, token = view;
  const g = new Chess(fen), hist = [];
  let level = P.get(SITE, 'level', '1320'), say = '이제 외운 수는 없어요. 계획을 떠올리며 직접 둬 보세요. 큰 실수를 하면 알려 줄게요.', busy = false, arrow = null, flip = side === 'b', last = playCfg.last || null, evalCp = null, evalOn = P.get(SITE, 'eval', false);
  stage(back, title);
  const live = () => token === view;
  const ending = () => g.isCheckmate() ? (g.turn() === side ? '체크메이트. 이번에는 졌어요. 무르기로 어디서 갈렸는지 찾아보세요.' : '체크메이트! 이겼어요.') : g.isDraw() || g.isStalemate() ? '무승부로 끝났어요.' : '';
  const draw = () => {
    const end = ending();
    board.set({ fen: g.fen(), flip, last, can: !busy && !end ? side : null, arrows: arrow ? [arrow] : [] });
    $('#pn').innerHTML = `<div><h2>이어 두기</h2><span class="sub">${esc(title)}에서 시작 · ${sideName(side)}으로 두기</span></div>
      ${evalOn ? `<div><div class="meter"><i style="width:${evalCp == null ? 50 : 50 + 50 * (2 / (1 + Math.exp(-(side === 'w' ? evalCp : -evalCp) / 300)) - 1)}%"></i></div><span class="sub">${evalCp == null ? '계산 중…' : '내 쪽 평가 ' + score(evalCp)}</span></div>` : ''}
      <div class="say" aria-live="polite"><p>${end ? `<b>${end}</b>` : say}</p>${busy && !end ? '<p class="sub">상대가 생각하고 있어요…</p>' : ''}</div>
      <div class="row"><button class="btn" data-a="undo" ${hist.length && !busy ? '' : 'disabled'}>무르기</button><button class="btn" data-a="best" ${busy || end ? 'disabled' : ''}>좋은 수 보기</button><button class="btn" data-a="flip">판 돌리기</button><button class="btn" data-a="restart" ${busy ? 'disabled' : ''}>처음 자리로</button></div>
      <div class="row"><label>상대 세기<select id="lv">${LEVELS.map(([v, t]) => `<option value="${v}" ${v === level ? 'selected' : ''}>${t}</option>`).join('')}</select></label><button class="btn" data-a="eval" style="align-self:end" aria-pressed="${evalOn}">평가 ${evalOn ? '숨기기' : '보기'}</button></div>
      ${hist.length ? moveList(hist, hist.length) : ''}`;
    $('#lv').onchange = e => { level = e.target.value; P.set(SITE, 'level', level); };
    scrollList();
  };
  const push = m => { const x = g.move(m); hist.push(x); last = [x.from, x.to]; arrow = null; };
  const look = async () => { const f = g.fen(), r = await analyse(f, { ms: 500 }); if (live() && f === g.fen()) { evalCp = r.cp; if (evalOn) draw(); } return r; };
  let before = null;   // 내 차례 자리의 엔진 판단
  const mine = () => { evalCp = null; if (!ending()) { before = look(); before.catch(() => {}); } };
  async function reply() {
    if (ending()) { busy = false; return draw(); }
    const f = g.fen(); let u;
    if (level === 'easy') {   // 가끔 덜 좋은 수를 골라요
      const r = await analyse(f, { ms: 300, multi: 5 }), ok = r.lines.filter(x => r.cp - x.cp < 220);
      u = (Math.random() < .55 ? ok[Math.floor(Math.random() * ok.length)] : r.lines[0]).pv[0];
    } else u = (await analyse(f, { ms: 300, elo: +level })).best;
    if (!live()) return;
    push(uci(u)); busy = false; mine(); draw();
  }
  const oops = () => { if (live()) { busy = false; say = '엔진을 켜지 못했어요. 인터넷 연결을 확인하고 새로 고쳐 주세요.'; draw(); } };
  board = new Board($('#bd'), async m => {
    const was = g.fen(), prev = before; push(m); busy = true; say = ''; draw();
    try {
      const a = prev && await prev, b = await analyse(g.fen(), { ms: 400 }); if (!live()) return;
      const loss = a ? a.cp + b.cp : 0, best = a?.lines[0] && sans(was, a.lines[0].pv, 1)[0];
      if (loss > 130 && best !== m.san && !(a.cp > 700 && -b.cp > 500)) say = `<span class="r">${esc(m.san)}는 아까운 수예요 (약 ${(Math.min(loss, 2000) / 100).toFixed(1)}점).</span> ${b.lines[0] ? `상대에게 <b>${sans(g.fen(), b.lines[0].pv, 1)[0]}</b>가 있어요. ` : ''}<b>${best}</b>가 더 좋았어요. 무르기로 다시 둘 수 있어요.`;
      else if (best === m.san) say = `<span class="g">${esc(m.san)}, 엔진이 고른 수와 같아요.</span>`;
      else say = `${esc(m.san)}, 괜찮은 수예요.`;
      await reply();
    } catch { oops(); }
  });
  acts = {
    undo: () => { do { g.undo(); hist.pop(); } while (hist.length && g.turn() !== side); if (g.turn() !== side) return acts.restart(); const p = hist.at(-1); last = p ? [p.from, p.to] : null; arrow = null; say = '한 수 물렀어요. 다시 골라 보세요.'; mine(); draw(); },
    best: async () => { const f = g.fen(); try { const r = await (before || analyse(f)); if (live() && f === g.fen() && r.lines[0]) { const b = uci(r.lines[0].pv[0]); arrow = [b.from, b.to]; say = `엔진은 <b>${sans(f, r.lines[0].pv, 4).join(' ')}</b> 흐름을 가장 좋게 봐요.`; draw(); } } catch { oops(); } },
    flip: () => { flip = !flip; draw(); }, restart: () => { view++; play(); },
    eval: () => { evalOn = !evalOn; P.set(SITE, 'eval', evalOn); draw(); }
  };
  if (g.turn() === side) { mine(); draw(); } else { busy = true; draw(); reply().catch(oops); }
}

/* ── 내 게임 점검 ── */
let gameRes = null;
function games() {
  const saved = P.get(SITE, 'user', '');
  app.innerHTML = `<div class="wrap head"><div class="top"><button data-go="#/">← 오프닝 목록</button></div>
    <h1>내 게임 점검</h1><p class="sub" style="margin:8px 0 16px;max-width:62ch">체스닷컴에 공개된 최근 게임을 읽어요. 비밀번호는 필요 없고, 결과는 이 기기에서만 계산해요.</p>
    <form class="row" id="gf"><label>체스닷컴 아이디<input id="gu" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(saved)}" required></label>
      <label>몇 판<select id="gn"><option>50</option><option selected>100</option><option>200</option></select></label><button class="btn go" style="align-self:end">읽어 오기</button></form>
    <div id="gr" aria-live="polite"></div></div>`;
  const token = view, out = $('#gr');
  if (gameRes) showGames(out);
  $('#gf').onsubmit = async e => {
    e.preventDefault();
    const u = $('#gu').value.trim(), b = $('#gf button'); if (!u) return;
    b.disabled = true; out.innerHTML = '<p class="wait">게임을 읽고 있어요…</p>';
    try {
      const list = await fetchGames(u, +$('#gn').value, n => { if (token === view) out.innerHTML = `<p class="wait">${n}판 읽었어요…</p>`; });
      if (token !== view) return;
      P.set(SITE, 'user', u);
      if (!list.length) { out.innerHTML = '<p class="wait">최근 1년 안에 둔 일반 체스 게임이 없어요.</p>'; return; }
      gameRes = report(list, u, OPENS); showGames(out);
    } catch (x) { if (token === view) out.innerHTML = `<p class="wait">${esc(x instanceof TypeError ? '체스닷컴에 연결하지 못했어요. 인터넷을 확인해 주세요.' : x.message)}</p>`; }
    finally { b.disabled = false; }
  };
}
function showGames(out) {
  const r = gameRes, pct = x => Math.round(x.p / x.n * 100), token = view;
  const fam = c => `<div class="fam"><h3>${sideName(c)}으로 자주 나온 오프닝</h3>${r.fam[c].map(f => `<div><span>${esc(f.name)}</span><span class="sub">${f.n}판 · 득점률 ${pct(f)}%</span><span class="bar"><i style="width:${pct(f)}%"></i></span></div>`).join('') || '<p class="sub">게임이 없어요.</p>'}</div>`;
  out.innerHTML = `<div class="nums"><div><b>${r.tot.n}판</b><span class="sub">${r.tot.w}승 ${r.tot.d}무 ${r.tot.n - r.tot.w - r.tot.d}패</span></div><div><b>${r.avg.toFixed(1)}수</b><span class="sub">연습장 수순과 평균으로 같았던 길이</span></div></div>
    <div class="sec"><h2>내가 먼저 벗어난 자리</h2><p>연습장과 다르게 둔 수예요. 꼭 나쁜 수는 아니니, 엔진이 매긴 손해를 같이 보세요.</p></div>
    <div class="res">${r.me.map((d, i) => `<div class="dev">${mini(d.after, d.side === 'b')}<div class="txt"><h3>${num(d.ply)}${esc(d.san)} <span class="sub">대신 ${esc(d.want)}</span></h3><span class="sub">${d.n}판 · 득점률 ${pct(d)}%</span><span data-j="${i}" class="sub">엔진이 보는 중…</span><button class="btn" data-go="#/learn/${d.ref.line.id}/${d.ref.ply}">이 자리 배우기</button></div></div>`).join('') || '<p class="sub">벗어난 자리가 없어요.</p>'}</div>
    <div class="sec"><h2>상대가 자주 둔, 연습장에 없는 수</h2><p>외우기보다 직접 두면서 대답을 찾아보세요.</p></div>
    <div class="res">${r.opp.map((d, i) => `<div class="dev">${mini(d.after, d.side === 'b')}<div class="txt"><h3>${num(d.ply)}${esc(d.san)}</h3><span class="sub">${d.n}판 · 내 득점률 ${pct(d)}%</span><button class="btn" data-play="${i}">여기서 둬 보기</button></div></div>`).join('') || '<p class="sub">없어요.</p>'}</div>
    <div class="sec"><h2>오프닝별 성적</h2><p>득점률은 이기면 1점, 비기면 0.5점으로 셌어요. 판 수가 적으면 우연일 수 있어요.</p></div><div class="res">${fam('w')}${fam('b')}</div><div class="foot"></div>`;
  out.onclick = e => { const b = e.target.closest('[data-play]'); if (b) { const d = r.opp[b.dataset.play]; startPlay({ fen: d.after, side: d.side, back: '#/games', title: num(d.ply) + d.san, last: d.last }); } };
  (async () => {
    for (const [i, d] of r.me.entries()) {
      try { if (d.loss == null) d.loss = (await analyse(d.after, { ms: 350 })).cp - (await analyse(d.ref.line.moves[d.ref.ply].after, { ms: 350 })).cp; } catch { d.loss = NaN; }
      if (token !== view) return;
      const s = out.querySelector(`[data-j="${i}"]`); if (!s) return;
      s.className = d.loss >= 90 ? 'r' : ''; s.style.color = d.loss >= 90 ? 'var(--bad)' : d.loss < 35 ? 'var(--good)' : '';
      s.textContent = Number.isNaN(d.loss) ? '엔진을 켜지 못했어요' : d.loss < 35 ? '괜찮은 수예요. 그대로 둬도 돼요.' : `약 ${(Math.min(d.loss, 2000) / 100).toFixed(1)}점 손해`;
    }
  })();
}

/* ── 길 찾기 ── */
let view = 0, acts = {};
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function route() {
  view++; acts = {}; stepKey = null;
  const [, page, a, b] = location.hash.split('/');
  if (page === 'o') opening(a);
  else if (page === 'learn') learn(a, b);
  else if (page === 'drill') { const l = lineOf(a); l ? drill([l], '#/o/' + l.open.id, l.open.name) : go('#/'); }
  else if (page === 'mix') { const o = OPENS.find(x => x.id === a); o ? drill(shuffle(o.lines), '#/o/' + o.id, o.name) : go('#/'); }
  else if (page === 'review') drill(shuffle(dueLines()), '#/', '오늘의 복습');
  else if (page === 'play') play();
  else if (page === 'games') games();
  else if (page === 'name') finder();
  else home();
  scrollTo(0, 0);
}
app.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-a]'); if (!b || b.disabled) return;
  if (b.dataset.go) go(b.dataset.go); else acts[b.dataset.a]?.();
});
addEventListener('keydown', e => {
  if (!stepKey || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); stepKey(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); stepKey(-1); }
});
addEventListener('hashchange', route);

const svg = await (await fetch('vendor/pieces.svg')).text();
document.getElementById('sprite').innerHTML = svg.slice(svg.lastIndexOf('<svg'));
P.start({ site: SITE, onChange: () => { gameRes = null; route(); } });
if (!P.cur) route();
