import { Chess } from './vendor/chess.js';
/* Stockfish 감싸개. 부탁은 한 줄로 서서 차례대로 처리해요. 점수는 '지금 둘 차례인 쪽' 기준(폰 100). */
let w, ready, chain = Promise.resolve(), sink = () => {}, opts = '';
export let failed = false;
function boot() {
  return ready ||= new Promise((ok, no) => {
    w = new Worker('vendor/stockfish-18-lite-single.js');
    w.onmessage = e => { const s = String(e.data); if (s === 'readyok') ok(); sink(s); };
    w.onerror = e => { failed = true; no(e); };
    w.postMessage('uci'); w.postMessage('setoption name Hash value 16'); w.postMessage('isready');
  });
}
const mateCp = n => Math.sign(n) * (10000 - Math.abs(n));
export function analyse(fen, { ms = 500, multi = 1, elo = 0 } = {}) {
  const job = async () => {
    const g = new Chess(fen);
    if (g.isCheckmate()) return { cp: -10000, lines: [] };
    if (g.isDraw() || g.isStalemate()) return { cp: 0, lines: [] };
    await boot();
    const o = multi + '/' + elo;
    if (o !== opts) {
      w.postMessage('setoption name MultiPV value ' + multi);
      w.postMessage('setoption name UCI_LimitStrength value ' + (elo ? 'true' : 'false'));
      if (elo) w.postMessage('setoption name UCI_Elo value ' + elo);
      opts = o;
    }
    return new Promise(res => {
      const lines = [];
      sink = s => {
        const m = s.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+).*? pv (.+)/);
        if (m) lines[m[1] - 1] = { cp: m[2] === 'cp' ? +m[3] : mateCp(+m[3]), pv: m[4].split(' ') };
        if (s.startsWith('bestmove')) { sink = () => {}; res({ cp: lines[0]?.cp ?? 0, best: s.split(' ')[1], lines: lines.filter(Boolean) }); }
      };
      w.postMessage('position fen ' + fen); w.postMessage('go movetime ' + ms);
    });
  };
  const p = chain.then(job); chain = p.catch(() => {}); return p;
}
export const uci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
export function sans(fen, pv, n = 4) {
  const g = new Chess(fen), out = [];
  for (const u of pv.slice(0, n)) { try { out.push(g.move(uci(u)).san); } catch { break; } }
  return out;
}
