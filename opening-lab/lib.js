import { Chess } from './vendor/chess.js';
import { OPENINGS } from './data.js';
export { Chess };

/* 자리를 비교할 때 쓰는 열쇠: 수 번호를 뺀 FEN */
export const key = fen => fen.split(' ').slice(0, 4).join(' ');

/* data.js의 글을 앱이 쓰는 모양으로 풀어요 */
export function build() {
  const all = {};   // 자기 오프닝에 설명이 없으면 다른 오프닝의 설명을 빌려요
  const opens = OPENINGS.map(o => {
    const notes = {};
    const lines = o.lines.map((l, i) => {
      const g = new Chess(), moves = [];
      for (const row of l.moves.trim().split('\n')) {
        const [sans, note] = row.split('|').map(s => s.trim());
        const list = sans.split(/\s+/);
        list.forEach((san, k) => {
          const before = g.fen();
          let m;
          try { m = g.move(san); } catch { throw new Error(`${o.id} / ${l.name}: ${san} 를 둘 수 없어요 (${before})`); }
          moves.push({ san: m.san, from: m.from, to: m.to, color: m.color, before, after: g.fen() });
          if (note && k === list.length - 1) { const k = key(before) + '>' + m.san; notes[k] = note; all[k] ||= note; }
        });
      }
      return { id: o.id + ':' + i, open: o, name: l.name, tag: l.tag, side: l.side || o.side, risky: !!l.risky, plan: l.plan, moves };
    });
    lines.forEach(l => l.moves.forEach(m => { m.note = notes[key(m.before) + '>' + m.san] || ''; }));
    return { ...o, lines };
  });
  for (const o of opens) for (const l of o.lines) for (const m of l.moves) m.note ||= all[key(m.before) + '>' + m.san] || '';
  return opens;
}
