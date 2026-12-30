/* 자료 점검: node check.mjs [깊이]
   1) 모든 수가 규칙에 맞는지  2) 내 수가 자리마다 하나이고 설명이 있는지  3) 엔진이 보기에 나쁜 수가 없는지
   ('함정' 줄에서 상대 수에 뜨는 손해는 일부러 넣은 실수예요.) */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build, key, Chess } from './lib.js';
const depth = +process.argv[2] || 16, WORKERS = 5;
const lines = build().flatMap(o => o.lines);
let bad = 0;
const seen = {};
for (const l of lines) l.moves.forEach((m, i) => {
  if (m.color !== l.side) return;
  if (!m.note) { bad++; console.log('설명 없음:', l.open.id, l.name, m.san); }
  if (l.open.id === 'traps' && i < 2) return;
  const k = l.open.id + l.side + key(m.before);
  if (seen[k] && seen[k][0] !== m.san) { bad++; console.log('갈림:', l.open.id, l.name, m.san, '<>', ...seen[k]); }
  seen[k] ||= [m.san, l.name];
});
console.log(`${lines.length}줄 규칙 점검 끝, 문제 ${bad}`);

function engine() {
  const p = spawn(process.execPath, [fileURLToPath(new URL('./vendor/stockfish-18-lite-single.js', import.meta.url))]);
  let buf = '', sink = () => {};
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const s = buf.slice(0, i).trim(); buf = buf.slice(i + 1); sink(s); } });
  return { kill: () => p.kill(), ev: fen => new Promise(res => {
    const g = new Chess(fen);
    if (g.isCheckmate()) return res({ cp: -10000, pv: '' });
    let cp = 0, pv = '';
    sink = s => {
      const m = s.match(/score (cp|mate) (-?\d+).* pv (.+)/);
      if (m) { cp = m[1] === 'cp' ? +m[2] : Math.sign(+m[2]) * (10000 - Math.abs(m[2])); pv = m[3]; }
      if (s.startsWith('bestmove')) { try { pv = pv.split(' ').slice(0, 5).map(u => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san).join(' '); } catch {} res({ cp, pv }); }
    };
    p.stdin.write(`position fen ${fen}\ngo depth ${depth}\n`);
  }) };
}
const fens = [...new Set(lines.flatMap(l => l.moves.flatMap(m => [m.before, m.after])))], res = {};
await Promise.all(Array.from({ length: WORKERS }, async () => { const e = engine(); let f; while ((f = fens.pop())) res[f] = await e.ev(f); e.kill(); }));
for (const l of lines) {
  const out = []; let last;
  for (const m of l.moves) {
    const a = res[m.before], b = res[m.after], mine = m.color === l.side, loss = a.cp + b.cp;
    last = mine ? -b.cp : b.cp;
    if (loss > (mine ? 45 : 70)) out.push(`   ${mine ? '내 수!!' : '상대'} ${m.san} -${loss}  최선: ${a.pv}`);
  }
  console.log(`${l.open.id} / ${l.name}: 끝 평가 ${last}`); out.forEach(x => console.log(x));
}
