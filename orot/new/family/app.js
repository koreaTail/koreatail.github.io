(() => {
const $ = i => document.getElementById(i), C = window.OROT || {}, live = !!(C.url && C.key);
const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e };
let off; const say = t => { clearTimeout(off); $('say').textContent = t || ''; if (t) off = setTimeout(() => $('say').textContent = '', 6000) };

/* 체험판: 이 기기에만 저장하고, 가짜 식구 두 명으로 승인 화면까지 보여 준다 */
function demo() {
  const K = 'orot-family-demo', fresh = () => ({ in: false, me: null, people: [
      { id: 'x1', name: '김새싹 (예시)', status: 'pending', role: 'member' }, { id: 'x2', name: '이나무 (예시)', status: 'approved', role: 'member' }],
    prayers: [{ id: 1, kind: '기도제목', body: '이번 주 처음 오시는 분들이 편안히 머물다 가시도록 함께 기도해 주세요.', name: '이나무 (예시)', created_at: new Date().toISOString(), mine: false, prayed: false, together: 2 }] });
  let s; try { s = JSON.parse(localStorage.getItem(K)) } catch {} if (!s || !Array.isArray(s.people)) s = fresh();
  const save = () => { try { localStorage.setItem(K, JSON.stringify(s)) } catch {} };
  return {
    session: async () => s.in, login: async () => { s.in = true; save() }, logout: async () => { s.in = false; save() },
    me: async () => s.me, join: async name => { s.me = { name, status: 'pending', role: 'member' }; save() },
    leave: async () => { s = fresh(); save() }, approveMe: async () => { s.me.status = 'approved'; s.me.role = 'admin'; save() },
    members: async () => [...s.people, { ...s.me, id: 'me', me: true }],
    setMember: async (id, status, role) => { Object.assign(s.people.find(p => p.id == id), { status, role }); save() },
    prayers: async () => s.prayers,
    add: async (kind, body, hide) => { s.prayers.unshift({ id: Date.now(), kind, body, name: hide ? null : s.me.name, created_at: new Date().toISOString(), mine: true, prayed: false, together: 0 }); save() },
    pray: async (id, on) => { const p = s.prayers.find(p => p.id == id); p.prayed = on; p.together += on ? 1 : -1; save() },
    del: async id => { s.prayers = s.prayers.filter(p => p.id != id); save() }
  };
}
function real() {
  const sb = supabase.createClient(C.url, C.key, { auth: { flowType: 'pkce' } });
  const rpc = async (f, a) => { const { data, error } = await sb.rpc(f, a); if (error) throw error; return data };
  return {
    session: async () => { const { data, error } = await sb.auth.getSession(); if (error) throw error; return !!data.session },
    login: async () => { const { error } = await sb.auth.signInWithOAuth({ provider: 'kakao', options: { redirectTo: location.origin + location.pathname } }); if (error) throw error; return 'away' },
    logout: async () => { const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) throw error },
    me: async () => (await rpc('orot_me'))[0] || null, join: name => rpc('orot_join', { p_name: name, p_agree: true }),
    leave: async () => { await rpc('orot_leave'); await sb.auth.signOut({ scope: 'local' }) },
    members: () => rpc('orot_members'), setMember: (id, status, role) => rpc('orot_set_member', { p_id: id, p_status: status, p_role: role }),
    prayers: () => rpc('orot_prayers'), add: (kind, body, hide) => rpc('orot_add_prayer', { p_kind: kind, p_body: body, p_hide: hide }),
    pray: (id, on) => rpc('orot_pray', { p_id: id, p_on: on }), del: id => rpc('orot_delete_prayer', { p_id: id })
  };
}

let api, me;
const why = e => { const m = e?.message || ''; return m.includes('last admin') ? '관리자가 한 명뿐이라 나갈 수 없습니다. 다른 분을 먼저 관리자로 정해 주세요.' : m.includes('too many') ? '하루에 올릴 수 있는 글은 20개입니다.' : m.includes('not allowed') ? '볼 수 있는 권한이 없습니다. 화면을 새로고침해 주세요.' : '연결이 잘 되지 않습니다. 잠시 뒤 다시 해 주세요.' };
/* 누른 단추는 끝날 때까지 잠가 두 번 눌리지 않게 한다 */
const run = async (b, f) => { if (b) b.disabled = true; say(''); try { return await f() } catch (e) { console.error(e); say(why(e)) } finally { if (b) b.disabled = false } };
const btn = (t, f, c = 'pill') => { const b = el('button', c, t); b.type = 'button'; b.onclick = () => run(b, () => f(b)); return b };
const show = id => { for (const s of document.querySelectorAll('[data-view]')) s.hidden = s.dataset.view != id };

async function go() {
  if (!await api.session()) return show('login');
  me = await api.me();
  if (!me) return show('join');
  if (me.status != 'approved') { $('w-title').textContent = me.status == 'pending' ? '승인을 기다리고 있어요' : '들어오실 수 없습니다'; $('w-text').textContent = me.status == 'pending' ? `${me.name} 님의 신청을 받았습니다. 관리자가 승인하면 들어오실 수 있습니다.` : '관리자에게 문의해 주세요.'; $('w-demo').hidden = live || me.status != 'pending'; $('w-check').hidden = me.status != 'pending'; $('w-leave').hidden = me.status != 'pending'; return show('wait') }
  show('home'); $('hello').textContent = `${me.name} 님, 반갑습니다.`; $('admin').hidden = me.role != 'admin';
  await Promise.all([drawPrayers(), me.role == 'admin' && drawMembers()]);
}
async function drawPrayers() {
  const a = await api.prayers();
  $('list').replaceChildren(...(a.length ? a.map(p => {
    const li = el('li'), d = new Date(p.created_at), row = el('div', 'row');
    const b = btn('', async () => { await api.pray(p.id, !p.prayed); await drawPrayers() });
    b.textContent = (p.prayed ? '기도했어요' : '함께 기도하기') + (+p.together ? ` · ${p.together}명` : ''); b.setAttribute('aria-pressed', p.prayed); row.append(b);
    if (p.mine || me.role == 'admin') row.append(btn('지우기', async () => { if (confirm('이 글을 지울까요? 되돌릴 수 없습니다.')) { await api.del(p.id); await drawPrayers(); say('지웠습니다.') } }));
    li.append(el('p', 'k', [p.kind, p.name || '이름 없이', `${d.getMonth() + 1}월 ${d.getDate()}일`].join(' · ')), el('p', 't', p.body), row); return li;
  }) : [el('li', '', '아직 올라온 글이 없습니다.')]));
}
async function drawMembers() {
  const a = await api.members(), wait = a.filter(m => m.status == 'pending');
  $('a-count').textContent = wait.length ? `${wait.length}명이 기다리고 있습니다.` : '기다리는 분이 없습니다.';
  const set = (m, st, ro, ask) => async () => { if (ask && !confirm(ask)) return; await api.setMember(m.id, st, ro); await drawMembers(); say('바꾸었습니다.') };
  $('people').replaceChildren(...a.map(m => {
    const li = el('li'), row = el('div', 'row'), st = { pending: '기다림', approved: m.role == 'admin' ? '관리자' : '식구', blocked: '막음' }[m.status];
    li.append(el('p', 'nm', m.name), el('p', 'k', st + (m.me ? ' · 나' : '')));
    if (!m.me) {
      if (m.status == 'pending') row.append(btn('승인', set(m, 'approved', 'member'), 'pill on'), btn('거절', set(m, 'blocked', 'member', `${m.name} 님의 신청을 거절할까요?`)));
      else if (m.status == 'approved') row.append(btn(m.role == 'admin' ? '관리자 해제' : '관리자로', set(m, 'approved', m.role == 'admin' ? 'member' : 'admin', m.role == 'admin' ? `${m.name} 님을 관리자에서 해제할까요?` : `${m.name} 님을 관리자로 정할까요? 다른 분을 승인하거나 막을 수 있게 됩니다.`)), btn('막기', set(m, 'blocked', 'member', `${m.name} 님을 들어오지 못하게 할까요?`)));
      else row.append(btn('다시 승인', set(m, 'approved', 'member')));
    }
    li.append(row); return li;
  }));
}

$('kakao').onclick = e => run(e.currentTarget, async () => { if (await api.login() != 'away') await go() });
$('join').onsubmit = e => { e.preventDefault(); const n = $('j-name').value.trim(); if (!n) { say('이름을 적어 주세요.'); return $('j-name').focus() } run(e.submitter, async () => { await api.join(n); await go() }) };
$('w-check').onclick = e => run(e.currentTarget, async () => { await go(); if (me?.status == 'pending') say('아직 기다리는 중입니다.') });
$('w-demo').onclick = e => run(e.currentTarget, async () => { await api.approveMe(); await go() });
$('f').onsubmit = e => { e.preventDefault(); const t = $('t').value.trim(); if (!t) { say('내용을 적어 주세요.'); return $('t').focus() } run(e.submitter, async () => { await api.add(document.querySelector('[name=k]:checked').value, t, $('hide').checked); $('t').value = ''; await drawPrayers(); say('올렸습니다.') }) };
document.querySelectorAll('[data-out]').forEach(b => b.onclick = () => run(b, async () => { await api.logout(); await go() }));
document.querySelectorAll('[data-leave]').forEach(b => b.onclick = () => run(b, async () => { if (confirm('탈퇴할까요? 이름과 올린 글이 모두 지워지고 되돌릴 수 없습니다.')) { await api.leave(); await go(); say('탈퇴했습니다.') } }));

$('demo-note').hidden = live;
run(null, async () => {
  if (live) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'supabase.js'; s.onload = ok; s.onerror = no; document.head.append(s) });
  api = live ? real() : demo(); await go();
}).then(() => { if (!document.querySelector('[data-view]:not([hidden])')) { show('login') } });
})();
