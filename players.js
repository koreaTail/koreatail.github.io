/* 🙋 누가 하나요? — 놀이터 공용 프로필
   - 이 기기(브라우저) localStorage 안에만 저장해요. 어디에도 보내지 않아요.
   - 같은 주소(koreatail.github.io) 아래 모든 놀이가 같은 사람 목록을 함께 써요.
   쓰는 법:
     <script src="../players.js"></script>
     Players.start({site:'four-forces', onChange: p => { ... }});   // 처음에 "누가 하나요?" 묻기
     Players.get('four-forces', 'pass', {}) / Players.set('four-forces', 'pass', obj)  // 사람별 저장
     Players.log('four-forces', {kind:'quiz', q:'...', ok:true})      // 사람별 기록 쌓기
     Players.star('four-forces', 'grav-0', '중력 1단계 통과')            // ⭐ 탐험 별 (같은 id는 한 번만, 4번째 true면 알림 없이)
     Players.quiet({onChange})   // 묻지 않고, 이번 창에서 고른 사람만 이어받기 (놀이터 첫 화면용)
   예전부터 localStorage 키를 쓰던 놀이는 scope로 그 키들을 사람별로 나눠요 (본 스크립트보다 먼저 start 호출):
     Players.start({site:'block-words', scope:['block-words-best', ...]});
     → 사람을 고르면 페이지를 다시 열고, 그 키들은 'pl:<사람>:ls:<키>'에 저장돼요.
       예전(사람 구분 전) 기록은 처음 고른 사람에게 한 번 옮겨 줘요.
*/
(function(){
  const LS = window.localStorage;
  const K_LIST = 'pl:list', K_LAST = 'pl:last';
  const EMOJIS = ['🦊','🐼','🐯','🐰','🐸','🐧','🦁','🐨','🐵','🦄','🐳','🦖','🐱','🐶','🐹','🐙'];
  const rd = (k, d) => { try { const v = JSON.parse(LS.getItem(k)); return v == null ? d : v; } catch(e) { return d; } };
  const wr = (k, v) => { try { LS.setItem(k, JSON.stringify(v)); } catch(e) {} };
  const esc = t => String(t).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));

  const P = {
    cur: null, site: '', onChange: null,
    list(){ return rd(K_LIST, []); },
    saveList(l){ wr(K_LIST, l); },
    add(name, e){
      const l = P.list(), p = {id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name.trim().slice(0, 12), e: e || EMOJIS[l.length % EMOJIS.length], made: Date.now()};
      l.push(p); P.saveList(l); return p;
    },
    remove(id){
      P.saveList(P.list().filter(p => p.id !== id));
      Object.keys(LS).filter(k => k.startsWith('pl:' + id + ':')).forEach(k => LS.removeItem(k));
      if (rd(K_LAST, '') === id) LS.removeItem(K_LAST);
    },
    use(p){
      const before = P.cur && P.cur.id;
      P.cur = p; wr(K_LAST, p.id);
      try { sessionStorage.setItem('pl:now', p.id); } catch(e) {}
      P.visit(P.site, p.id);
      if (P.scoped && before !== p.id) { location.reload(); return; }
      P.renderBadge();
      if (P.onChange) P.onChange(p);
    },
    /* 예전 키들을 사람별 칸으로 돌려 보내요 */
    patch(keys, id, migrate){
      const SP = Storage.prototype, g = SP.getItem, s = SP.setItem, r = SP.removeItem;
      const on = (st, k) => st === LS && keys.indexOf(k) >= 0;
      const nk = k => 'pl:' + id + ':ls:' + k;
      SP.getItem = function(k){
        if (!on(this, k)) return g.call(this, k);
        let v = g.call(LS, nk(k));
        if (v === null && migrate && !g.call(LS, 'pl:mig:' + k)) {
          const old = g.call(LS, k); s.call(LS, 'pl:mig:' + k, id);
          if (old !== null) { s.call(LS, nk(k), old); v = old; }
        }
        return v;
      };
      SP.setItem = function(k, v){ return on(this, k) ? s.call(LS, nk(k), v) : s.call(this, k, v); };
      SP.removeItem = function(k){ return on(this, k) ? r.call(LS, nk(k)) : r.call(this, k); };
    },
    key(site, k){ return 'pl:' + (P.cur ? P.cur.id : 'guest') + ':' + site + ':' + k; },
    get(site, k, d){ return rd(P.key(site, k), d); },
    set(site, k, v){ wr(P.key(site, k), v); },
    log(site, entry){
      if (!P.cur) return;
      const k = 'pl:' + P.cur.id + ':log', l = rd(k, []);
      l.push(Object.assign({t: Date.now(), site}, entry));
      if (l.length > 3000) l.splice(0, l.length - 3000);
      wr(k, l);
    },
    logOf(id){ return rd('pl:' + id + ':log', []); },
    /* ⭐ 탐험 별: 놀이터 어디서나 모으는 별. 같은 id는 한 번만 받아요 */
    star(site, id, label, silent){
      if (!P.cur) return false;
      const k = 'pl:' + P.cur.id + ':stars', s = rd(k, {}), key = site + ':' + id;
      if (s[key]) return false;
      s[key] = {t: Date.now(), site, label: label || id}; wr(k, s);
      if (silent) return true;
      P.log(site, {kind: 'star', what: label || id});
      toast('⭐ 탐험 별을 얻었어요!', label || '', Object.keys(s).length);
      return true;
    },
    starsOf(id){ return rd('pl:' + id + ':stars', {}); },
    /* 🪐 가 본 놀이 */
    visit(site, id){
      id = id || (P.cur && P.cur.id); if (!id || !site) return;
      const k = 'pl:' + id + ':seen', s = rd(k, {});
      if (!s[site]) { s[site] = Date.now(); wr(k, s); }
    },
    seenOf(id){ return rd('pl:' + id + ':seen', {}); },
    quiet(o){
      injectCSS(); P.onChange = (o && o.onChange) || null; P.site = (o && o.site) || '';
      let now = ''; try { now = sessionStorage.getItem('pl:now') || ''; } catch(e) {}
      P.cur = P.list().find(x => x.id === now) || null;
      return P.cur;
    },

    /* 처음 화면: 이번 창에서 이미 고른 사람이 있으면 그대로, 아니면 묻기 */
    start(o){
      P.site = o.site || ''; P.onChange = o.onChange || null;
      injectCSS();
      let now = ''; try { now = sessionStorage.getItem('pl:now') || ''; } catch(e) {}
      const p = P.list().find(x => x.id === now);
      if (o.scope && o.scope.length) {
        P.scoped = true;
        if (p) { P.cur = p; wr(K_LAST, p.id); P.visit(P.site, p.id); P.patch(o.scope, p.id, true); Object.keys(LS).filter(k => k.startsWith('pl:_wait:')).forEach(k => LS.removeItem(k)); }
        else P.patch(o.scope, '_wait', false);       // 고르기 전에는 임시 칸 (고르면 다시 열어요)
        const go = () => { if (p) P.renderBadge(); else P.ask(); };
        if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
        return;
      }
      if (p) P.use(p); else P.ask();
    },
    ask(){
      injectCSS();
      let ov = document.getElementById('plAsk');
      if (!ov) { ov = document.createElement('div'); ov.id = 'plAsk'; document.body.appendChild(ov); }
      const l = P.list(), last = rd(K_LAST, '');
      let pick = EMOJIS[l.length % EMOJIS.length];
      ov.innerHTML = `<div class="plBox"><h2>🙋 누가 하나요?</h2>
        <div class="plList">${l.map(p => `<button class="plP${p.id === last ? ' last' : ''}" data-id="${p.id}"><span>${esc(p.e)}</span>${esc(p.name)}</button>`).join('')}</div>
        <div class="plNew"><p>${l.length ? '처음 왔나요? 이름을 적어 주세요' : '이름(또는 별명)을 적어 주세요'}</p>
          <div class="plEm">${EMOJIS.map(e => `<button data-e="${e}" class="${e === pick ? 'on' : ''}">${e}</button>`).join('')}</div>
          <div class="plRow"><input id="plName" maxlength="12" placeholder="이름" autocomplete="off"><button id="plAdd">시작 ▶</button></div>
          <small>기록은 이 기기 안에만 남아요.</small></div></div>`;
      ov.style.display = 'flex';
      ov.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.id) { const p = P.list().find(x => x.id === b.dataset.id); if (p) { ov.style.display = 'none'; P.use(p); } }
        if (b.dataset.e) { pick = b.dataset.e; ov.querySelectorAll('[data-e]').forEach(x => x.classList.toggle('on', x === b)); }
        if (b.id === 'plAdd') add();
      };
      const add = () => {
        const n = document.getElementById('plName').value.trim(); if (!n) { document.getElementById('plName').focus(); return; }
        const p = P.add(n, pick); ov.style.display = 'none'; P.use(p);
      };
      document.getElementById('plName').onkeydown = e => { if (e.key === 'Enter') add(); };
    },
    /* 오른쪽 위 작은 이름표: 누르면 사람 바꾸기 */
    renderBadge(){
      let b = document.getElementById('plBadge');
      if (!b) { b = document.createElement('button'); b.id = 'plBadge'; b.title = '사람 바꾸기'; b.onclick = () => P.ask(); document.body.appendChild(b); }
      b.innerHTML = P.cur ? `<span>${esc(P.cur.e)}</span>${esc(P.cur.name)}` : '🙋';
    }
  };

  /* 별을 얻으면 위에서 잠깐 내려오는 알림 */
  function toast(title, sub, n){
    const go = () => {
      injectCSS();
      const d = document.createElement('div'); d.className = 'plToast';
      d.innerHTML = `<b>${esc(title)}</b><span>${esc(sub)}</span><small>모은 별 ${n}개 · 놀이터 우주 지도에서 볼 수 있어요</small>`;
      document.body.appendChild(d);
      requestAnimationFrame(() => d.classList.add('on'));
      setTimeout(() => d.classList.remove('on'), 3200); setTimeout(() => d.remove(), 3800);
    };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }

  function injectCSS(){
    if (document.getElementById('plCSS')) return;
    const s = document.createElement('style'); s.id = 'plCSS';
    s.textContent = `
#plAsk{position:fixed;inset:0;z-index:9999;background:#0b1026ee;display:none;align-items:center;justify-content:center;padding:16px;font-family:system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#fff}
#plAsk .plBox{background:#1d2550;border-radius:24px;padding:20px;width:min(560px,100%);max-height:92vh;overflow:auto;box-shadow:0 10px 0 #0008}
#plAsk h2{margin:0 0 12px;text-align:center;font-size:30px}
#plAsk .plList{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
#plAsk .plP{border:0;border-radius:18px;padding:14px 8px;background:#ffffff1c;color:#fff;font:inherit;font-size:20px;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px}
#plAsk .plP span{font-size:46px;line-height:1}
#plAsk .plP.last{outline:3px solid #ffd84d}
#plAsk .plNew{margin-top:14px;background:#ffffff10;border-radius:16px;padding:12px}
#plAsk .plNew p{margin:0 0 8px;font-weight:700}
#plAsk .plEm{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
#plAsk .plEm button{border:0;background:#ffffff14;border-radius:12px;font-size:26px;width:46px;height:46px;cursor:pointer}
#plAsk .plEm button.on{background:#ffd84d}
#plAsk .plRow{display:flex;gap:8px}
#plAsk input{flex:1;min-width:0;font:inherit;font-size:20px;padding:10px 12px;border-radius:12px;border:2px solid #ffffff40;background:#0b1026;color:#fff}
#plAsk #plAdd{border:0;border-radius:12px;background:#3fbf5f;color:#fff;font:inherit;font-size:20px;font-weight:900;padding:0 18px;cursor:pointer}
#plAsk small{display:block;margin-top:8px;opacity:.7}
#plBadge{position:fixed;top:8px;right:8px;z-index:50;border:0;border-radius:999px;background:#ffffff26;color:#fff;font:inherit;font-weight:800;font-size:15px;padding:4px 12px 4px 6px;display:flex;align-items:center;gap:4px;cursor:pointer;backdrop-filter:blur(4px)}
#plBadge span{font-size:24px;line-height:1}
.plToast{position:fixed;left:50%;top:-140px;transform:translateX(-50%);z-index:10000;background:linear-gradient(135deg,#2a2f7a,#5b3fa8);color:#fff;border:3px solid #ffd84d;border-radius:20px;padding:12px 22px;text-align:center;box-shadow:0 8px 24px #0006;transition:top .45s cubic-bezier(.2,1.4,.4,1);font-family:system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;max-width:92vw}
.plToast.on{top:14px}
.plToast b{display:block;font-size:22px}.plToast span{display:block;font-size:17px;font-weight:700;margin-top:2px}.plToast small{display:block;opacity:.75;margin-top:4px}`;
    document.head.appendChild(s);
  }
  window.Players = P;
})();
