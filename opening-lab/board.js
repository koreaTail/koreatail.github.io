import { Chess } from './vendor/chess.js';
const F = 'abcdefgh';
export const NAMES = { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹' };
const piece = c => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#${c}"/></svg>`;
const place = fen => { const o = {}; fen.split(' ')[0].split('/').forEach((r, y) => { let x = 0; for (const c of r) { if (+c) x += +c; else { o[F[x] + (8 - y)] = (c < 'a' ? 'w' : 'b') + c.toLowerCase(); x++; } } }); return o; };

/* 작은 그림판 (목록용) */
export function mini(fen, flip) {
  const p = place(fen); let s = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) s += `M${x * 40} ${y * 40}h40v40h-40z`;
  const us = Object.entries(p).map(([q, c]) => { let x = F.indexOf(q[0]), y = 8 - q[1]; if (flip) { x = 7 - x; y = 7 - y; } return `<use href="#${c}" x="${x * 40}" y="${y * 40}"/>`; }).join('');
  return `<svg class="mini" viewBox="0 0 320 320" aria-hidden="true"><rect width="320" height="320" fill="var(--lt)"/><path d="${s}" fill="var(--dk)"/>${us}</svg>`;
}

/* 누르거나 끌어서 두는 판 */
export class Board {
  constructor(el, onMove) {
    this.el = el; this.onMove = onMove; this.map = {}; this.flip = false; this.sel = null;
    el.classList.add('board');
    el.innerHTML = '<div class="sqs"></div><div class="pcs"></div><svg class="arr" viewBox="0 0 80 80" aria-hidden="true"></svg>';
    [this.sqs, this.pcs, this.arr] = el.children;
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.moveP(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => { this.drag = null; this.layout(); });
  }
  xy(q) { let x = F.indexOf(q[0]), y = 8 - q[1]; return this.flip ? [7 - x, 7 - y] : [x, y]; }
  at(e) {
    const r = this.el.getBoundingClientRect(); let x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    if (this.flip) { x = 7 - x; y = 7 - y; } return F[x] + (8 - y);
  }
  /* fen: 자리, flip: 흑이 아래, last: [from,to], arrows: [[from,to,색]], hint: 칸, can: 움직일 수 있는 색 */
  set({ fen, flip = this.flip, last = null, arrows = [], hint = null, can = null }) {
    this.g = new Chess(fen); this.last = last; this.hint = hint; this.can = can; this.sel = null; this.drag = null;
    const next = place(fen), old = this.map, now = {}; this.flip = flip;
    const free = Object.entries(old).filter(([q, p]) => next[q] !== p.c);
    for (const [q, c] of Object.entries(next)) {
      if (old[q]?.c === c) { now[q] = old[q]; continue; }
      let i = free.findIndex(([a, p]) => p.c === c && last && a === last[0] && q === last[1]);
      if (i < 0) i = free.findIndex(([, p]) => p.c === c);
      if (i >= 0) now[q] = free.splice(i, 1)[0][1];
      else { const d = document.createElement('div'); d.className = 'pc'; d.innerHTML = piece(c); this.pcs.append(d); now[q] = { c, d }; }
    }
    free.forEach(([, p]) => p.d.remove()); this.map = now;
    this.arrows(arrows);
    const turn = this.g.turn() === 'w' ? '백' : '흑';
    this.el.setAttribute('role', 'img'); this.el.setAttribute('aria-label', `체스판, ${turn} 차례. ` + Object.entries(next).map(([q, c]) => (c[0] === 'w' ? '백 ' : '흑 ') + NAMES[c[1]] + ' ' + q).join(', '));
    this.layout();
  }
  arrows(list) {   // 고르던 말은 그대로 두고 화살표만 바꿔요
    this.arr.innerHTML = list.map(([a, b, c = 'var(--arrow)']) => {
      const [x1, y1] = this.xy(a).map(v => v * 10 + 5), [x2, y2] = this.xy(b).map(v => v * 10 + 5), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, bx = x2 - ux * 4, by = y2 - uy * 4;
      return `<g fill="${c}" stroke="${c}"><line x1="${x1 + ux * 3}" y1="${y1 + uy * 3}" x2="${bx}" y2="${by}" stroke-width="1.7"/><path stroke="none" d="M${x2} ${y2}L${bx - uy * 2.4} ${by + ux * 2.4}L${bx + uy * 2.4} ${by - ux * 2.4}z"/></g>`;
    }).join('');
  }
  layout() {
    const dst = this.sel ? this.g.moves({ square: this.sel, verbose: true }) : [];
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const q = this.flip ? F[7 - x] + (y + 1) : F[x] + (8 - y), k = (x + y) % 2 ? 'd' : 'l';
      const m = dst.find(m => m.to === q);
      h += `<i class="${k}${this.last?.includes(q) ? ' last' : ''}${this.sel === q ? ' sel' : ''}${this.hint === q ? ' hint' : ''}${m ? (m.captured ? ' cap' : ' dot') : ''}">${x === 0 ? `<b>${q[1]}</b>` : ''}${y === 7 ? `<u>${q[0]}</u>` : ''}</i>`;
    }
    this.sqs.innerHTML = h;
    for (const [q, p] of Object.entries(this.map)) { const [x, y] = this.xy(q); p.d.style.transform = `translate(${x * 100}%,${y * 100}%)`; p.d.classList.remove('up'); }
  }
  mine(q) { return this.can && this.g.turn() === this.can && this.map[q]?.c[0] === this.can; }
  down(e) {
    const q = this.at(e); if (!q || !this.can) return;
    if (this.sel && q !== this.sel && !this.mine(q)) { this.go(this.sel, q); return; }
    if (!this.mine(q)) return;
    this.was = this.sel === q; this.sel = q; this.layout();
    this.drag = q; this.x0 = e.clientX; this.y0 = e.clientY; this.moved = false;
    try { this.el.setPointerCapture(e.pointerId); } catch {}
  }
  moveP(e) {
    if (!this.drag) return;
    if (!this.moved && Math.hypot(e.clientX - this.x0, e.clientY - this.y0) < 6) return;
    this.moved = true;
    const r = this.el.getBoundingClientRect(), s = r.width / 8, p = this.map[this.drag].d;
    p.classList.add('up'); p.style.transform = `translate(${e.clientX - r.left - s / 2}px,${e.clientY - r.top - s / 2}px) scale(1.15)`;
  }
  up(e) {
    if (!this.drag) return;
    const a = this.drag, q = this.at(e); this.drag = null;
    if (this.moved && q && q !== a) return this.go(a, q);
    if (!this.moved && this.was) this.sel = null;
    this.layout();
  }
  go(a, b) {
    const m = this.g.moves({ square: a, verbose: true }).find(m => m.to === b && (!m.promotion || m.promotion === 'q'));
    this.sel = null; this.layout();
    if (m) this.onMove(m);
  }
}
