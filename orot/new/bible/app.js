(() => {
const B = 'gen 창세기 50|exo 출애굽기 40|lev 레위기 27|num 민수기 36|deu 신명기 34|jos 여호수아 24|jdg 사사기 21|rut 룻기 4|1sa 사무엘상 31|2sa 사무엘하 24|1ki 열왕기상 22|2ki 열왕기하 25|1ch 역대상 29|2ch 역대하 36|ezr 에스라 10|neh 느헤미야 13|est 에스더 10|job 욥기 42|psa 시편 150|pro 잠언 31|ecc 전도서 12|sng 아가 8|isa 이사야 66|jer 예레미야 52|lam 예레미야애가 5|ezk 에스겔 48|dan 다니엘 12|hos 호세아 14|jol 요엘 3|amo 아모스 9|oba 오바댜 1|jnh 요나 4|mic 미가 7|nam 나훔 3|hab 하박국 3|zep 스바냐 3|hag 학개 2|zec 스가랴 14|mal 말라기 4|mat 마태복음 28|mrk 마가복음 16|luk 누가복음 24|jhn 요한복음 21|act 사도행전 28|rom 로마서 16|1co 고린도전서 16|2co 고린도후서 13|gal 갈라디아서 6|eph 에베소서 6|php 빌립보서 4|col 골로새서 4|1th 데살로니가전서 5|2th 데살로니가후서 3|1ti 디모데전서 6|2ti 디모데후서 4|tit 디도서 3|phm 빌레몬서 1|heb 히브리서 13|jas 야고보서 5|1pe 베드로전서 5|2pe 베드로후서 3|1jn 요한일서 5|2jn 요한이서 1|3jn 요한삼서 1|jud 유다서 1|rev 요한계시록 22'
  .split('|').map(s => s.split(' ')).map(([id, name, n]) => ({ id, name, n: +n }));
let at = 0; for (const b of B) { b.at = at; at += b.n }
const ALL = at, NT = B[39].at, K = 'orot-bible', $ = i => document.getElementById(i);
const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e };
let off; const say = t => { clearTimeout(off); $('say').textContent = t; off = setTimeout(() => $('say').textContent = '', 5000) };

/* 읽은 장은 1,189칸짜리 표로 기억한다. 옮기기 링크에도 같은 표를 짧은 글자로 담는다 */
const pack = r => { const a = new Uint8Array(Math.ceil(ALL / 8)); r.forEach(i => a[i >> 3] |= 1 << (i & 7)); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '') };
const unpack = t => { const r = new Set(), a = atob(String(t).replace(/-/g, '+').replace(/_/g, '/')); for (let i = 0; i < ALL; i++) if (a.charCodeAt(i >> 3) >> (i & 7) & 1) r.add(i); return r };
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-') };
let read, s;
const load = () => { try { s = JSON.parse(localStorage.getItem(K)) || {} } catch { s = {} } try { read = unpack(s.read || '') } catch { read = new Set() } };
const save = () => { s.read = pack(read); try { localStorage.setItem(K, JSON.stringify(s)) } catch { say('이 브라우저에서는 기록을 저장할 수 없습니다.') } };
const fresh = () => { if (s.day != today()) { s.day = today(); s.today = [] } };
/* 다른 탭에서 바꾼 기록을 덮어쓰지 않도록, 바꾸기 직전에 다시 읽는다 */
const mark = (list, on, now = true) => { load(); fresh(); for (const i of list) { if (on && !read.has(i)) { read.add(i); if (now) s.today.push(i) } else if (!on) { read.delete(i); s.today = s.today.filter(x => x != i) } } save() };

const unit = b => b.id == 'psa' ? '편' : '장';
const spot = i => { const b = B.findLast(b => b.at <= i); return { b, c: i - b.at + 1 } };
const href = i => { const { b, c } = spot(i); return `#${b.id}/${c}` };
const label = i => { const { b, c } = spot(i); return `${b.name} ${c}${unit(b)}` };
const count = (a, z) => { let n = 0; for (let i = a; i < z; i++) n += read.has(i); return n };
/* 마지막으로 본 곳부터 아직 안 읽은 첫 장 */
const nextUp = () => { const from = s.last ?? 0; for (let k = 0; k < ALL; k++) { const i = (from + k) % ALL; if (!read.has(i)) return i } return null };
const view = id => { for (const v of ['home', 'book', 'chap']) $(v).hidden = v != id; $('tools').hidden = id != 'chap' };
const head = (t, back, text) => { $('title').textContent = t; document.title = t + ' · 오롯이 교회'; $('back').href = back; $('back').textContent = '‹ ' + text };

function home() {
  view('home'); head('성경 읽기', '/orot/new/family/', '우리끼리'); fresh();
  const n = read.size, p = n / ALL * 100, left = ALL - n, now = new Date(), days = Math.round((new Date(now.getFullYear() + 1, 0, 1) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  $('pct').textContent = (n && p < 10 ? Math.max(.1, Math.floor(p * 10) / 10) : Math.floor(p)) + '%'; $('cnt').textContent = `${ALL.toLocaleString()}장 가운데 ${n.toLocaleString()}장`; $('all').style.width = p + '%';
  const t = s.today.length ? `오늘 ${s.today.length}장 읽으셨어요. ` : '';
  $('pace').textContent = left ? t + `하루 ${Math.ceil(left / days)}장씩 읽으면 올해 안에 다 읽습니다.` : '성경을 모두 읽으셨습니다. 축하합니다!';
  const i = nextUp(); $('next').hidden = i == null; if (i != null) { $('next').href = href(i); $('next').textContent = `${n ? '이어서 읽기' : '읽기 시작'} · ${label(i)}` }
  $('ot').textContent = `${count(0, NT)} / ${NT}장`; $('nt').textContent = `${count(NT, ALL)} / ${ALL - NT}장`;
  const card = b => { const k = count(b.at, b.at + b.n), a = el('a', k == b.n ? 'full' : ''); a.href = '#' + b.id; const bar = el('span', 'bar'), f = el('i'); f.style.width = k / b.n * 100 + '%'; bar.append(f); const w = el('span'); w.append(el('b', '', b.name), el('small', '', k == b.n ? '다 읽음' : `${k} / ${b.n}${unit(b)}`)); a.append(w, bar); return a };
  $('old').replaceChildren(...B.slice(0, 39).map(card)); $('new').replaceChildren(...B.slice(39).map(card)); $('link').hidden = true;
}
let marking = false;
function book(b) {
  view('book'); head(b.name, '#', '전체 보기');
  const k = count(b.at, b.at + b.n), full = k == b.n;
  $('b-cnt').textContent = full ? `${b.n}${unit(b)}을 다 읽으셨습니다.` : `${b.n}${unit(b)} 가운데 ${k}${unit(b)} 읽음`;
  $('m-read').setAttribute('aria-pressed', !marking); $('m-mark').setAttribute('aria-pressed', marking);
  const was = document.activeElement?.dataset?.i;
  $('chs').replaceChildren(...Array.from({ length: b.n }, (_, c) => {
    const i = b.at + c, on = read.has(i), x = el('button', on ? 'on' : '', c + 1); x.type = 'button'; x.dataset.i = i; x.setAttribute('aria-label', `${c + 1}${unit(b)}${on ? ', 읽음' : ''}`);
    if (marking) x.setAttribute('aria-pressed', on);
    x.onclick = () => { if (marking) { mark([i], !read.has(i)); book(b) } else location.hash = href(i) }; return x;
  }));
  if (was) document.querySelector(`[data-i="${was}"]`)?.focus();
  $('whole').hidden = !marking; $('whole').textContent = full ? '모두 지우기' : '모두 읽음으로';
  $('whole').onclick = () => { if (full && !confirm(`${b.name}의 읽은 표시를 모두 지울까요?`)) return; mark(Array.from({ length: b.n }, (_, c) => b.at + c), !full, false); book(b) };
  $('m-read').onclick = () => { marking = false; book(b) }; $('m-mark').onclick = () => { marking = true; book(b) };
}
const texts = {}, text = id => texts[id] ||= fetch(`text/${id}.json`).then(r => { if (!r.ok) throw r.status; return r.json() }).catch(e => { delete texts[id]; throw e });
/* 공회 사이트 주소. 절 위치(#focus)는 그 사이트가 스스로 붙이므로 여기서 붙이면 안 된다. 아가 6장은 다른 번역이 13절까지라 마지막 절로 맞춘다 */
const out = (v, b, c, n) => `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=${v}&book=${b.id}&chap=${c}${n ? `&sec=${b.id == 'sng' && c == 6 ? Math.min(n, 13) : n}` : ''}`;
let turn = 0;
async function chap(b, c, v) {
  const my = ++turn, i = b.at + c - 1;
  view('chap'); head(`${b.name} ${c}${unit(b)}`, '#' + b.id, b.name); $('vs').replaceChildren(el('p', 'dim', '불러오는 중입니다.'));
  s.last = i; save();
  const on = read.has(i); $('done').textContent = on ? (i + 1 < ALL ? '읽음 ✓ 다음으로' : '읽음 ✓') : '다 읽었어요'; $('undo').hidden = !on;
  $('done').onclick = () => { if (!read.has(i)) mark([i], true); if (i + 1 < ALL) { say(`${label(i)} 읽음으로 표시했습니다.`); location.hash = href(i + 1) } else location.hash = '' };
  $('undo').onclick = () => { mark([i], false); say('읽은 표시를 지웠습니다.'); chap(b, c, null) };
  $('prev').hidden = !i; if (i) $('prev').href = href(i - 1); $('foll').hidden = i + 1 == ALL; if (i + 1 < ALL) $('foll').href = href(i + 1);
  const pick = n => {
    for (const li of $('vs').children) { const y = +li.dataset?.v == n; li.classList.toggle('on', y); li.querySelector('button')?.setAttribute('aria-pressed', y) }
    $('where').textContent = n ? `${c}${unit(b)} ${n}절` : `${c}${unit(b)} 전체`; $('gae').href = out('GAE', b, c, n); $('sae').href = out('SAENEW', b, c, n);
    for (const [a, t] of [['gae', '개역개정'], ['sae', '새번역']]) $(a).setAttribute('aria-label', `${b.name} ${$('where').textContent} ${t}으로 읽기, 새 창`);
  };
  pick(0);
  let list; try { list = (await text(b.id))[c - 1] } catch { if (my == turn) { const r = el('button', 'pill', '다시 불러오기'); r.onclick = () => chap(b, c, v); $('vs').replaceChildren(el('p', '', '본문을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'), r) } return }
  if (my != turn) return;
  let cur = 0;
  $('vs').replaceChildren(...list.flatMap((t, k) => {
    if (!t) return [];
    let z = k + 1; while (list[z] === 0) z++;
    const li = el('li'), n = el('button', '', z > k + 1 ? `${k + 1}-${z}` : k + 1); n.type = 'button'; n.setAttribute('aria-label', n.textContent + '절 고르기'); li.dataset.v = k + 1; li.append(n, el('span', '', t));
    li.onclick = () => { if (String(getSelection())) return; cur = cur == k + 1 ? 0 : k + 1; pick(cur); history.replaceState(null, '', `#${b.id}/${c}${cur ? '/' + cur : ''}`) }; return li;
  }));
  if (v) { const li = [...$('vs').children].findLast(l => +l.dataset.v <= v); if (li) { cur = +li.dataset.v; pick(cur); const go = () => li.scrollIntoView({ block: 'center' }); go(); const y = scrollY; document.fonts?.ready.then(() => { if (my == turn && Math.abs(scrollY - y) < 2) go() }) } }
}
const size = d => { s.size = Math.min(28, Math.max(15, (s.size || 18) + d)); document.documentElement.style.setProperty('--fs', s.size + 'px'); if (d) save() };
$('small').onclick = () => size(-2); $('large').onclick = () => size(2);
$('move').onclick = async () => {
  const u = location.origin + location.pathname + '#m=' + pack(read); $('link').textContent = u; $('link').hidden = false;
  try { await navigator.clipboard.writeText(u); say('링크를 복사했습니다. 나에게 보내서 다른 기기에서 열어 주세요.') } catch { say('아래 링크를 길게 눌러 복사해 주세요.') }
};
$('reset').onclick = () => { if (confirm('읽은 표시를 모두 지우고 처음부터 다시 할까요? 되돌릴 수 없습니다.')) { s = { size: s.size }; read = new Set(); save(); home(); scrollTo(0, 0) } };

let first = true;
function route() {
  load(); size(0); ++turn;
  const h = location.hash.slice(1);
  if (h.startsWith('m=')) {
    let got; try { got = unpack(h.slice(2)) } catch { got = new Set() }
    history.replaceState(null, '', location.pathname);
    if (got.size && confirm(`읽은 기록 ${got.size}장을 이 기기에 합칠까요?`)) { load(); got.forEach(i => read.add(i)); save(); say('기록을 합쳤습니다.') } else if (!got.size) say('옮길 기록이 없는 링크입니다.');
    return home();
  }
  const [id, c, v] = h.split('/'), b = B.find(b => b.id == id);
  if (b && c >= 1 && c <= b.n && +c % 1 == 0) chap(b, +c, +v || 0); else if (b) book(b); else home();
  if (!v) scrollTo(0, 0);
  if (!first) $('title').focus({ preventScroll: true }); first = false;
}
addEventListener('hashchange', route); addEventListener('pageshow', e => { if (e.persisted) route() }); route();
})();
