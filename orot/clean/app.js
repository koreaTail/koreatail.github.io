// 화면 글과 진행 표시. 내용은 _data/orot/clean.json에서 온다.
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const br = s => esc(s).replace(/\n/g, '<br>');
const steps = [...D.steps].sort((a, b) => a.job - b.job);
const key = s => s.id || s.title, place = id => D.places.find(p => p.id === id);
const DAY = 864e5, day = s => { const [y, m, d] = String(s).slice(0, 10).split('-'); return Date.UTC(y, m - 1, d); };
const iso = t => new Date(t).toISOString().slice(0, 10), md = t => { const d = new Date(t); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };

// 한 주는 월요일부터 주일까지. 기준 주일에서 몇 주 지났는지로 조를 구한다.
const n = new Date(), today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
const sunday = today + (7 - new Date(today).getUTCDay()) % 7 * DAY;
function team(sun) {
  const R = D.roster, L = R.teams.length, sw = (R.swaps || []).find(s => String(s.sunday).slice(0, 10) === iso(sun));
  const i = sw ? sw.team - 1 : R.start_team - 1 + Math.round((sun - day(R.start_sunday)) / (7 * DAY));
  return R.teams[((i % L) + L) % L];
}
const who = t => esc(t.name) + (t.members ? ` <span class="sub">${esc(t.members)}</span>` : '');

const SK = 'orot-clean';
let S = { week: iso(sunday), done: [], note: '', out: [] };
try { const o = JSON.parse(localStorage.getItem(SK)); if (o && o.week === S.week) S = o; } catch {}
const save = () => { try { localStorage.setItem(SK, JSON.stringify(S)); } catch {} };
const isDone = s => S.done.includes(key(s));

// 물건: 있는 곳을 누르면 3D가 그 방을 보여 주고, 떨어진 것은 알림 글에 들어간다.
const things = D.things || [], isOut = t => (S.out || []).includes(t.name);
const where = t => t.place || t.spot ? [place(t.place)?.name, t.spot].filter(Boolean).join(', ') : '';
const thingRow = t => `<li><button data-thing="${things.indexOf(t)}"><b>${esc(t.name)}</b>${where(t) ? `<span>${esc(where(t))}</span>` : '<span class="none">아직 몰라요</span>'}${t.use ? `<span class="sub">쓰는 곳: ${esc(t.use)}</span>` : ''}${src(t.photo) ? '<span class="see">사진 보기</span>' : ''}</button><button data-out="${things.indexOf(t)}" aria-pressed="${isOut(t)}" aria-label="${esc(t.name)} 떨어졌어요">떨어졌어요</button></li>`;
const toolRow = s => { const t = things.find(x => s.includes(x.name)); return esc(s) + (t && where(t) && !s.includes(t.spot || '\0') ? ` <span class="sub">(${esc(where(t))})</span>` : ''); };
function thingsPage() {
  House.show(null);
  app.innerHTML = `<section><h2 tabindex="-1">물건 찾기</h2><p>물건을 누르면 어느 방에 있는지 사진과 그림으로 보여 줘요. 다 쓴 것은 ‘떨어졌어요’를 눌러 두면 다음 조에게 보내는 글에 들어가요.</p><ul class="things">${things.map(thingRow).join('')}</ul><p class="sub">쓰고 나면 꼭 제자리에 두어요.</p><button class="big line" data-go="">전체 보기</button></section>`;
}

const row = s => `<li><button data-step="${steps.indexOf(s)}" class="${isDone(s) ? 'ok' : ''}"><span class="dot" aria-hidden="true">${isDone(s) ? '✓' : ''}</span><span class="t">${esc(s.title)}</span>${isDone(s) ? '<span class="tag" style="color:var(--go)">다 했어요</span>' : s.must ? '<span class="tag">꼭 해요</span>' : s.adult ? '<span class="tag">어른과 함께</span>' : ''}</button></li>`;

function home() {
  const left = steps.findIndex(s => !isDone(s)), all = left < 0;
  House.show(null);
  app.innerHTML = `
<section><h1>${br(D.title)}</h1><p>${br(D.intro)}</p></section>
<section><p class="sub">이번 주 ${md(sunday - 6 * DAY)} ~ ${md(sunday)}</p><p class="week"><b>${who(team(sunday))}</b><span class="sub">다음 주는 ${esc(team(sunday + 7 * DAY).name)}</span></p>
<button class="big" ${all ? 'data-go="end"' : `data-step="${left}"`}>${all ? '다음 조에게 알리기' : S.done.length ? '이어서 하기' : '청소 시작하기'}</button>
<button class="big line" data-go="things">물건 찾기</button>
<div class="box warn"><b>시간이 없다면</b>${br(D.short)}</div></section>
<section><h2>청소의 네 가지 약속</h2><ol class="how">${D.rules.map(r => `<li><span><b>${esc(r.title)}</b><br>${br(r.text)}</span></li>`).join('')}</ol></section>
<section><h2>할 일</h2>${D.jobs.map((j, i) => `<div class="job"><h3>${i + 1}. ${esc(j.title)}<span>${esc(j.where)}</span></h3><ul>${steps.filter(s => +s.job === i + 1).map(row).join('')}</ul></div>`).join('')}</section>
<section><h2>걸레, 헷갈리지 않기</h2><ul class="rows">${D.cloths.map(c => `<li><b>${esc(c.name)}</b><div><p>${esc(c.use)}</p>${c.no ? `<p>${esc(c.no)}에는 쓰지 않아요</p>` : ''}</div></li>`).join('')}</ul></section>
<section><h2>청소 순서</h2><ul class="rows">${[0, 1, 2, 3, 4, 5].map(i => `<li class="${i ? '' : 'now'}"><span>${md(sunday + i * 7 * DAY)} 주일</span><span>${who(team(sunday + i * 7 * DAY))}</span></li>`).join('')}</ul></section>
<section id="end"><h2>다음 조에게 알리기</h2><label for="note">남길 말</label><textarea id="note" placeholder="예) 새 비닐봉지가 거의 떨어졌어요">${esc(S.note)}</textarea><button class="big line" data-share>알림 글 보내기</button><p class="sub" id="said" role="status">한 일과 못 한 일을 모아 글로 만들어요. 카톡방에 보내면 돼요.</p></section>
<section><h2>바뀐 점</h2><ul class="rows">${D.updates.slice(0, 5).map(u => `<li><span class="sub">${md(day(u.date))}</span><p>${br(u.text)}</p></li>`).join('')}</ul><p class="sub">더 좋은 방법을 찾았다면 <a href="/orot/admin/">관리 화면</a>의 ‘청소 설명서’에서 고쳐 주세요.</p></section>`;
}

function room(id) {
  const list = steps.filter(s => s.places.includes(id)), pics = (D.room_photos || []).filter(p => p.place === id && src(p.photo));
  House.show(id);
  app.innerHTML = `<section><h2 tabindex="-1">${esc(place(id).name)}에서 할 일</h2><div class="job"><ul>${list.map(row).join('') || '<li>정해진 청소가 없어요.</li>'}</ul></div></section>${things.some(t => t.place === id) ? `<section><h2>여기에 있는 물건</h2><ul class="things">${things.filter(t => t.place === id).map(thingRow).join('')}</ul></section>` : ''}${pics.length ? `<section><h2>사진으로 보기</h2>${pics.map(p => `<figure><img class="photo" src="${esc(p.photo)}" alt="${esc(p.text)}" loading="lazy"><figcaption>${esc(p.text)}</figcaption></figure>`).join('')}</section>` : ''}<section><button class="big line" data-go="">전체 보기</button></section>`;
}

// 짧은 영상이 있으면 3D 자리에 소리 없이 반복 재생하고, 없거나 열리지 않으면 3D를 보여 준다.
const clip = $('#clip'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; let V = null;
const src = u => /^(\/(?!\/)|https:)/.test(u || '') ? u : '';
function screen() {
  const u = V && src(V.bad ? V.s.dont_clip : V.s.clip), on = !!u && !V.model;
  clip.hidden = !on;
  if (on) { if (clip.getAttribute('src') !== u) clip.src = u; clip.controls = still; if (!still) clip.play().catch(() => clip.controls = true); } else clip.pause();
  $('#tags').innerHTML = V ? `<span id="badge" class="${V.bad ? 'bad' : ''}">${V.bad ? '✕ 이러면 안 돼요' : '○ 이렇게 해요'}</span>${u ? `<button id="swap" data-swap>${on ? '3D로 보기' : '영상으로 보기'}</button>` : '<span id="swap">영상 준비 중</span>'}` : '';
}
clip.addEventListener('error', () => { if (V && clip.getAttribute('src')) { V.model = true; screen(); } });

function step(i, at = 0, bad = false) {
  const s = steps[i], P = s.places.map(place).filter(Boolean);
  if (P[at]) House.show(P[at].id, s.motion, bad);
  V = { s, i, at, bad, model: false }; screen();
  const box = (c, t, x) => x ? `<div class="box ${c}"><b>${t}</b>${br(x)}</div>` : '';
  app.innerHTML = `<section><p class="sub">${esc(D.jobs[s.job - 1]?.title)} · ${i + 1}번째 / 모두 ${steps.length}개</p><h2 tabindex="-1">${esc(s.title)}</h2>
${s.adult ? '<p style="color:var(--red);font-weight:700">어른과 함께 해요</p>' : ''}
${P.length > 1 ? `<div class="chips" role="group" aria-label="하는 곳">${P.map((p, k) => `<button data-at="${k}" aria-pressed="${k === at}">${esc(p.name)}</button>`).join('')}</div>` : ''}
${s.dont ? `<div class="seg" role="group" aria-label="보는 그림"><button data-bad="0" aria-pressed="${!bad}">이렇게 해요</button><button data-bad="1" class="bad" aria-pressed="${bad}">이러면 안 돼요</button></div>${bad ? `<p role="status">${br(s.dont)}</p>` : ''}` : ''}</section>
<section style="gap:4px"><h3>준비물</h3><p>${s.tools.map(toolRow).join('<br>')}</p><p><a href="#things">어디 있는지 찾기</a></p></section>
<section><h3>이렇게 해요</h3><ol class="how">${s.how.map(h => `<li><span>${br(h)}</span></li>`).join('')}</ol>
${s.photo ? `<img class="photo" src="${esc(s.photo)}" alt="${esc(s.title)} 사진">` : ''}</section>
<section>${box('', '이러면 다 된 거예요', s.done)}${box('warn', '조심해요', s.warn)}${box('ask', '아직 정하는 중이에요', s.check)}</section>
<div class="nav"><button class="big line" data-go="">목록</button><button class="big" data-done="${i}">${isDone(s) ? '다음으로' : '다 했어요'}</button></div>`;
}

function route(ev) {
  const [k, v] = decodeURIComponent(location.hash.slice(1)).split('=');
  $('#prog').textContent = `${steps.filter(isDone).length} / ${steps.length} 끝냄`;
  V = null; screen();
  app.className = k === 'step' && steps[v] ? 'step' : '';
  if (k === 'step' && steps[v]) step(+v); else if (k === 'room' && place(v)) room(v); else if (k === 'things') thingsPage(); else home();
  if (ev) { scrollTo(0, 0); if (k === 'end') $('#end').scrollIntoView(); else $('h2[tabindex]')?.focus({ preventScroll: true }); }
}
const go = h => { if (location.hash.slice(1) === h) route(true); else location.hash = h; };

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.step) go('step=' + d.step);
  else if (d.room) go('room=' + d.room);
  else if ('go' in d) go(d.go);
  else if (d.thing) {
    const t = things[d.thing], li = b.parentElement, pic = li.querySelector('img');
    if (place(t.place)) House.show(t.place);
    if (pic) pic.remove(); else if (src(t.photo)) li.insertAdjacentHTML('beforeend', `<img class="photo" src="${esc(t.photo)}" alt="${esc(t.name)} 있는 곳">`);
    const see = b.querySelector('.see'); if (see) see.textContent = pic ? '사진 보기' : '사진 닫기';
  } else if (d.out) {
    const t = things[d.out]; S.out = isOut(t) ? S.out.filter(x => x !== t.name) : [...(S.out || []), t.name]; save(); b.setAttribute('aria-pressed', isOut(t));
  }
  else if (d.at) { const y = scrollY; step(V.i, +d.at, V.bad); scrollTo(0, y); $(`[data-at="${d.at}"]`).focus({ preventScroll: true }); }
  else if (d.bad) { const y = scrollY; step(V.i, V.at, d.bad === '1'); scrollTo(0, y); $(`[data-bad="${d.bad}"]`).focus({ preventScroll: true }); }
  else if ('swap' in d) { V.model = !V.model; screen(); $('[data-swap]').focus(); }
  else if (d.done) {
    const i = +d.done, s = steps[i]; if (!isDone(s)) { S.done.push(key(s)); save(); }
    const nx = [...steps.keys()].map(k => (i + 1 + k) % steps.length).find(k => !isDone(steps[k]));
    go(nx === undefined ? 'end' : 'step=' + nx);
  } else if ('share' in d) {
    const no = steps.filter(s => !isDone(s)).map(s => s.title);
    const text = [`[오롯이교회 청소] ${md(sunday)} 주일 · ${team(sunday).name}`, `${steps.length - no.length} / ${steps.length} 끝냈어요.`, no.length ? '못 한 일: ' + no.join(', ') : '모두 끝냈어요!', (S.out || []).length && '떨어진 물건: ' + S.out.join(', '), S.note.trim() && '남길 말: ' + S.note.trim(), `다음은 ${team(sunday + 7 * DAY).name}예요.`, location.href.split('#')[0]].filter(Boolean).join('\n');
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); $('#said').textContent = '글을 복사했어요. 카톡방에 붙여 넣으세요.'; }
    } catch (err) { if (err.name !== 'AbortError') { $('#note').value = text; $('#said').textContent = '자동으로 복사하지 못했어요. 위 글을 길게 눌러 복사하세요.'; } }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'note') { S.note = e.target.value; save(); } });
addEventListener('hashchange', () => route(true));
route();
