import { Chess, key } from './lib.js';
/* 체스닷컴 공개 기록 읽기 (로그인 없이 누구나 볼 수 있는 자료예요) */
export async function fetchGames(user, want, tell) {
  const base = 'https://api.chess.com/pub/player/' + encodeURIComponent(user.toLowerCase());
  const r = await fetch(base + '/games/archives');
  if (r.status === 404) throw new Error('그 아이디를 찾지 못했어요. 철자를 확인해 주세요.');
  if (!r.ok) throw new Error('체스닷컴이 응답하지 않아요. 잠시 뒤 다시 해 주세요.');
  const months = (await r.json()).archives.reverse(), out = [];
  for (const u of months.slice(0, 12)) {
    const j = await (await fetch(u)).json();
    out.push(...j.games.filter(g => g.rules === 'chess' && g.pgn && !/\[SetUp "1"\]/.test(g.pgn)).reverse());
    tell(Math.min(out.length, want));
    if (out.length >= want) break;
  }
  return out.slice(0, want);
}
export function pgnSans(pgn) {
  return pgn.slice(pgn.lastIndexOf(']\n') + 1).replace(/\{[^}]*\}|\([^)]*\)|\$\d+/g, ' ').replace(/\d+\.+/g, ' ')
    .split(/\s+/).filter(s => s && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(s));
}
const DRAW = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
function family(pgn) {
  const m = pgn.match(/\[ECOUrl "[^"]*\/openings\/([^"]+)"/); if (!m) return '기타';
  const w = decodeURIComponent(m[1]).split(/-\d|\.\.\./)[0].split('-');
  const i = w.findIndex(x => /^(Game|Defense|Opening|Gambit|System|Attack)$/.test(x));
  return w.slice(0, i < 0 ? 3 : i + 1).join(' ');
}
export function report(games, user, opens) {
  const tree = { w: {}, b: {} };
  for (const o of opens) if (o.id !== 'traps') for (const l of o.lines) l.moves.forEach((m, i) => { ((tree[l.side][key(m.before)] ||= {})[m.san]) ||= { line: l, ply: i }; });
  const me = {}, opp = {}, fam = { w: {}, b: {} }, tot = { n: 0, w: 0, d: 0 };
  let kept = 0, inBook = 0;
  for (const g of games) {
    const c = g.white.username.toLowerCase() === user.toLowerCase() ? 'w' : 'b', res = (c === 'w' ? g.white : g.black).result;
    const pt = res === 'win' ? 1 : DRAW.includes(res) ? .5 : 0;
    const add = o => { o.n = (o.n || 0) + 1; o.p = (o.p || 0) + pt; return o; };
    add(fam[c][family(g.pgn)] ||= {}); tot.n++; if (pt === 1) tot.w++; if (pt === .5) tot.d++;
    const b = new Chess(); let ply = 0;
    for (const s of pgnSans(g.pgn).slice(0, 26)) {
      const before = b.fen(), k = key(before), node = tree[c][k]; if (!node) break;
      const mine = b.turn() === c; let m; try { m = b.move(s); } catch { break; }
      if (!node[m.san]) {
        const id = c + k + m.san;
        if (!mine) add(opp[id] ||= { side: c, fen: before, after: b.fen(), san: m.san, ply, last: [m.from, m.to] });
        else if (ply > 1) add(me[id] ||= { side: c, fen: before, after: b.fen(), san: m.san, ply, last: [m.from, m.to], want: Object.keys(node)[0], ref: Object.values(node)[0] });
        break;
      }
      ply++;
    }
    kept += ply; if (ply >= 4) inBook++;
  }
  const top = (o, n) => Object.values(o).sort((a, b) => b.n - a.n).slice(0, n);
  const fams = c => Object.entries(fam[c]).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.n - a.n).slice(0, 6);
  return { tot, avg: kept / (games.length || 1) / 2, me: top(me, 8), opp: top(opp, 6), fam: { w: fams('w'), b: fams('b') } };
}
