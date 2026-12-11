/* ===== 🔍 들여다보기: 늘 보던 물건 속 분자들이 실제로 어떻게 생기고 움직이는지 =====
   분자 수의 비율은 실제와 비슷하게 맞추고, 너무 큰 분자(지방·설탕 등)는 이름표 덩어리로 그려요. */

const XK = {
  Ar:{a:'Ar', ko:'아르곤', c:'#c7a6ff', t:'#333', r:.5},
  Na:{a:'Na', ko:'나트륨', c:EL.Na.c, t:'#fff', r:.8},
  Cl:{a:'Cl', ko:'염소', c:EL.Cl.c, t:'#fff', r:.8},
  Ca:{a:'Ca', ko:'칼슘', c:EL.Ca.c, t:'#333', r:.8},
  Mg:{a:'Mg', ko:'마그네슘', c:'#7fd1b9', t:'#222', r:.8},
  fat:{blob:'지방', ko:'지방 방울', c:'#fff4cf', r:2.6},
  protein:{blob:'단백질', ko:'단백질', c:'#efc39a', r:1.8},
  lactose:{blob:'젖당', ko:'젖당 (우유 설탕)', c:'#ffd3e8', r:1.15},
  sugar:{blob:'설탕', ko:'설탕', c:'#ffffff', r:1.2}
};
const MB = Object.fromEntries(M.map(m => [m.id, m]));
const kindKo = k => MB[k] ? MB[k].ko : XK[k].ko;
const kindR = k => MB[k] ? Math.max(...MB[k].at.map(([s, x, y]) => Math.hypot(x, y) + EL[s].r)) : XK[k].r;

const ZS = [
  {id:'air', temp:true, fact:['🚀 실제로는 이것보다 5,000억 배 빨라요! 1초에 약 500m, 비행기보다 2배 빨라요 ✈️','💥 분자 하나가 1초에 약 70억 번 부딪혀요. 뜨거워지면 빨라져서 더 자주 부딪혀요','🫁 숨 한 번에 들이마시는 분자는 약 120해 개예요 (1 뒤에 0이 22개)','🕳️ 실제로는 분자 사이가 더 텅 비어 있어요. 분자 크기의 약 10배만큼 떨어져 있어요'], e:'🌬️', ko:'우리가 숨 쉬는 공기', st:'gas', s:15,
    mix:[['n2', 39], ['o2', 10], ['Ar', 1], ['co2', 1], ['h2o', 1]],
    note:{n2:'10개 중 8개! 제일 많아요', o2:'10개 중 2개, 숨 쉴 때 필요해요', Ar:'아주 조금', co2:'아주아주 조금 (실제로는 이것보다 더 적어요)', h2o:'날씨가 습하면 많아져요'},
    say:'공기는 텅 빈 것 같지만, 아주 작은 분자들이 엄청 빠르게 날아다녀요. 질소가 제일 많고, 숨 쉴 때 필요한 산소는 다섯 개 중 하나쯤이에요. 분자 사이는 텅텅 비어 있어서 우리가 공기 속을 걸어 다닐 수 있어요.'},
  {id:'breath', temp:true, fact:['🚀 실제로는 이것보다 5,000억 배 빨라요! 1초에 약 500m, 비행기보다 2배 빨라요 ✈️','🌡️ 몸속에서 데워져서 나와요. 따뜻할수록 분자가 조금 더 빨라요','💧 내쉰 숨 속 물 분자가 차가운 유리를 만나면 모여서 뿌연 물방울이 돼요'], e:'😮‍💨', ko:'내가 내쉰 숨', st:'gas', s:15,
    mix:[['n2', 39], ['o2', 7], ['co2', 3], ['h2o', 4]],
    note:{n2:'그대로예요', o2:'몸이 써서 줄었어요', co2:'몸에서 나와서 늘었어요', h2o:'입김! 늘었어요'},
    say:'숨을 쉬면 몸이 산소를 조금 쓰고, 대신 이산화탄소와 물을 내보내요. 들이마신 공기보다 산소가 줄고 이산화탄소가 늘었어요. 차가운 유리에 입김을 불면 뿌옇게 되는 게 바로 이 물이에요.'},
  {id:'water', fact:['💧 물 한 방울에 물 분자가 약 17해 개 있어요 (1 뒤에 0이 21개)','🏃 물 분자도 실제로는 1초에 약 600m 빠르기로 움직여요. 그런데 꽉 붙어 있어서 바로 옆 분자와 계속 부딪혀요'], e:'🚰', ko:'우리가 마시는 물', st:'liquid', s:12,
    mix:[['h2o', 74], ['Ca', 1], ['Mg', 1]],
    note:{h2o:'거의 전부 물 분자예요', Ca:'미네랄, 뼈에 좋아요', Mg:'미네랄, 몸에 필요해요'},
    say:'물 분자들이 빽빽하게 붙어서 미끄러지듯 움직여요. 그래서 물은 흐르고 모양이 그릇 따라 바뀌어요. 사이사이에 칼슘과 마그네슘 같은 미네랄이 아주 조금 들어 있어요.'},
  {id:'sea', fact:['🧂 바닷물 1L에는 소금이 약 35g, 밥숟가락으로 3숟가락쯤 녹아 있어요','🔢 화면에선 소금이 많아 보이지만, 실제로는 물 분자 100개쯤에 나트륨이 1개 정도예요'], e:'🌊', ko:'바닷물', st:'liquid', s:12,
    mix:[['h2o', 66], ['Na', 3], ['Cl', 3], ['Mg', 1]],
    note:{h2o:'대부분은 물이에요', Na:'소금에서 떨어져 나왔어요', Cl:'소금에서 떨어져 나왔어요', Mg:'바다 미네랄'},
    say:'바닷물에는 소금이 녹아 있어요. 소금이 물에 녹으면 나트륨과 염소로 떨어져서 따로따로 떠다녀요. 그래서 바닷물은 짜요. 물이 마르면 둘이 다시 만나서 소금이 돼요.'},
  {id:'milk', fact:['🥛 우유 100g 중 약 87g이 물이에요','🔍 지방 방울은 분자 수천만 개가 뭉친 거라, 실제로는 물 분자보다 1만 배 넘게 커요'], e:'🥛', ko:'우유', st:'liquid', s:12,
    mix:[['h2o', 52], ['fat', 3], ['protein', 2], ['lactose', 3], ['Ca', 2]],
    note:{h2o:'우유도 대부분은 물!', fat:'고소한 맛, 빛을 흩뜨려 하얗게 보여요', protein:'몸을 자라게 해요', lactose:'살짝 단맛', Ca:'뼈와 이를 튼튼하게'},
    say:'우유도 대부분은 물이에요! 그 속에 지방 방울, 단백질, 우유 설탕인 젖당, 뼈를 튼튼하게 하는 칼슘이 떠 있어요. 지방 방울이 빛을 사방으로 흩뜨려서 우유가 하얗게 보여요.'},
  {id:'soda', fact:['🫧 병 속에는 이산화탄소가 꾹 눌려서 녹아 있어요. 뚜껑을 열면 눌린 힘이 빠지며 거품이 돼요','🧊 차가운 사이다가 김이 덜 빠져요. 차가울수록 기체가 물속에 잘 남아 있어요'], e:'🥤', ko:'사이다', st:'liquid', s:12, ctl:'soda',
    mix:[['h2o', 52], ['sugar', 3], ['co2', 7]],
    note:{h2o:'대부분은 물', sugar:'단맛', co2:'꾹 눌려 들어간 톡 쏘는 기체'},
    say:'사이다에는 물과 설탕, 그리고 이산화탄소가 꾹 눌려 들어가 있어요. 뚜껑을 열면 이산화탄소가 거품이 되어 빠져나가요. 그래서 오래 열어 두면 김이 빠져요. 뚜껑 열기를 눌러 봐요!'},
  {id:'states', fact:['🧊 얼음 속 분자도 가만히 있지 않아요. 제자리에서 1초에 수조 번 떨어요','♨️ 물이 수증기가 되면 차지하는 자리가 약 1,700배 커져요','❄️ 얼음은 분자가 틈을 두고 줄 서서 물보다 가벼워요. 그래서 얼음이 물에 떠요'], e:'🧊', ko:'얼음 · 물 · 수증기', st:'solid', s:13, ctl:'states',
    mix:[['h2o', 30]],
    note:{h2o:'세 가지 모두 똑같은 물 분자예요'},
    say:'얼음, 물, 수증기는 모두 똑같은 물 분자예요. 얼음에서는 분자들이 줄을 서서 제자리에서 떨고, 물에서는 서로 붙은 채 미끄러지고, 수증기에서는 멀리멀리 날아다녀요. 아래 버튼을 눌러 바꿔 봐요.'},
  {id:'stove', fact:['🔥 불꽃 속은 1,000도가 훨씬 넘어서, 분자가 1초에 1km 넘게 날아요','💧 가스가 타면 물이 생겨요. 찬 냄비 바닥에 물방울이 맺히는 이유예요'], e:'🔥', ko:'가스레인지 불꽃', st:'gas', s:14, ctl:'stove',
    mix:[['n2', 18], ['o2', 12], ['ch4', 1]],
    note:{ch4:'가스레인지 가스(메탄)', o2:'불이 타려면 꼭 필요해요', n2:'공기 속 질소, 구경만 해요', co2:'잘 타면 생겨요', h2o:'잘 타면 생겨요', co:'⚠️ 산소가 모자라면 생겨요'},
    extra:['co2', 'h2o', 'co'],
    say:'가스레인지 가스는 메탄이에요. 메탄이 산소 둘을 만나 타면 이산화탄소와 물이 돼요. 그런데 창문을 닫아서 산소가 모자라면, 산소가 하나 모자란 일산화탄소가 생겨요. 일산화탄소는 보이지도 않고 냄새도 없어서 위험해요. 그래서 불을 피울 땐 창문을 열어요. 창문 닫기를 눌러 봐요!'}
];

let Z = null, zRAF = 0;
// 온도: 분자 빠르기는 (절대온도의 제곱근)에 비례 → 영하 150도는 0.65배, 1000도는 약 2배
// 부딪힘(닫힌 통 속, 분자 수 그대로일 때)은 빠르기에 비례: 20도에서 1초에 약 70억 번
// 남극 영하 40도 = 0.89배, 화산 용암(약 1000도) = 약 2배
const TEMPS = [[.89, '🧊 남극', '영하 40도', '약 60억'], [1, '🌤️ 우리 방', '20도', '약 70억'], [2.08, '🌋 화산 용암', '1000도', '약 150억']];
function openZoomList(){
  stopZoom();
  $('zlist').innerHTML = ZS.map(z => `<button class="bk" data-z="${z.id}"><div class="ce">${z.e}</div><b>${z.ko}</b></button>`).join('');
  show('zoomList');
}
$('zlist').onclick = e => { const b = e.target.closest('[data-z]'); if (b) { ac(); sfx.tap(); openZoom(ZS.find(z => z.id === b.dataset.z)); } };
$('zBack').onclick = () => { sfx.tap(); speechSynthesis && speechSynthesis.cancel(); openZoomList(); };
$('zSay').onclick = () => Z && say(Z.sc.say);

function openZoom(sc){
  stopZoom();
  $('zTitle').textContent = `${sc.e} ${sc.ko}`;
  $('zText').textContent = sc.say;
  $('zFact').innerHTML = (sc.fact || []).map(f => `<div>${f}</div>`).join('');
  show('zoom');
  // 확대되는 장면
  const zi = $('zin'); zi.innerHTML = `<div class="zie">${sc.e}</div><div class="zit">🔍 1억 배로 확대!</div>`; zi.classList.remove('on'); void zi.offsetWidth; zi.classList.add('on');
  $('zcv').parentNode.classList.remove('cold', 'hot'); $('zStage').className = 'zstage'; $('zDeco').innerHTML = '';
  clearTimeout(openZoom.t); openZoom.t = setTimeout(() => zi.classList.remove('on'), 1800);
  const cv = $('zcv'), W = cv.clientWidth || 360, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = W * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  Z = {sc, g, W, R:W / 2 - 4, cx:W / 2, cy:W / 2, k:W / 420, temp:1, hits:0, P:[], st:sc.st, hl:null, open:false, win:true, t:0, spawn:0, fx:[], msgT:0};
  sc.mix.forEach(([k, n]) => { for (let i = 0; i < n; i++) Z.P.push(newP(k)); });
  setState(sc.st, true);
  drawCtl(); drawLegend();
  setTimeout(() => { if (Z && Z.sc === sc) say(sc.say); }, 900);
  let last = performance.now();
  const loop = now => { if (!Z) return; const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); draw(); zRAF = requestAnimationFrame(loop); };
  zRAF = requestAnimationFrame(loop);
}
function stopZoom(){ cancelAnimationFrame(zRAF); Z = null; }
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', stopZoom));

function newP(k, x, y){
  const r = kindR(k) * Z.sc.s * Z.k;
  if (x === undefined) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (Z.R - r - 2); x = Z.cx + Math.cos(a) * d; y = Z.cy + Math.sin(a) * d; }
  const sp = (Z.st === 'gas' ? 70 + Math.random() * 60 : 12) * Z.k, a = Math.random() * 6.283;
  return {k, x, y, r, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, ang:Math.random() * 6.283, va:(Math.random() - .5) * (Z.st === 'gas' ? 3 : 1), age:0};
}
function setState(st, first){
  Z.st = st;
  Z.grav = Z.sc.id === 'states' && st === 'liquid';
  if (st === 'solid') {   // 얼음: 벌집처럼 줄 서기
    const n = Z.P.length, cols = 6, gap = Z.P[0].r * 2.5, rows = Math.ceil(n / cols);
    Z.P.forEach((p, i) => { const c = i % cols, r = Math.floor(i / cols);
      p.hx = Z.cx + (c - (cols - 1) / 2 + (r % 2 ? .5 : 0) - .25) * gap; p.hy = Z.cy + (r - (rows - 1) / 2) * gap * .9; p.ha = (r % 2) ? 3.14 : 0;
      if (first) { p.x = p.hx; p.y = p.hy; p.ang = p.ha; } });
  }
  if (st === 'gas') Z.P.forEach(p => { const a = Math.random() * 6.283, sp = (70 + Math.random() * 60) * Z.k; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.va = (Math.random() - .5) * 3; });
  if (st === 'liquid') Z.P.forEach(p => { p.vx *= .2; p.vy *= .2; p.va = (Math.random() - .5); });
  if (!first) drawCtl();
}

function step(dt){
  const P = Z.P, k = Z.k, sc = Z.sc; Z.t += dt;
  for (const p of P) {
    p.age += dt;
    if (Z.st === 'solid') {
      p.vx += ((p.hx - p.x) * 40 + (Math.random() - .5) * 900 * k) * dt; p.vy += ((p.hy - p.y) * 40 + (Math.random() - .5) * 900 * k) * dt;
      p.vx *= .85; p.vy *= .85; p.ang += ((p.ha - p.ang) * 5 + (Math.random() - .5) * 8) * dt;
    } else if (Z.st === 'liquid') {
      p.vx += (Math.random() - .5) * 500 * k * dt; p.vy += (Math.random() - .5) * 500 * k * dt;
      if (Z.grav) p.vy += 120 * k * dt;
      if (sc.id === 'soda' && Z.open && p.k === 'co2') p.vy -= 260 * k * dt;   // 거품이 되어 위로
      p.vx *= .96; p.vy *= .96; p.ang += p.va * dt;
      const sp = Math.hypot(p.vx, p.vy), mx = (sc.id === 'soda' && Z.open && p.k === 'co2' ? 160 : 45) * k; if (sp > mx) { p.vx *= mx / sp; p.vy *= mx / sp; }
    } else {
      if (sc.id === 'stove' && Z.win) p.vx += 7 * k * dt;   // 창문 열면 바람이 지나가요
      const sp = Math.hypot(p.vx, p.vy), want = 95 * k * Z.temp; p.vx += (p.vx / sp) * (want - sp) * dt; p.vy += (p.vy / sp) * (want - sp) * dt;
      p.ang += p.va * dt;
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const dx = p.x - Z.cx, dy = p.y - Z.cy, d = Math.hypot(dx, dy), lim = Z.R - p.r;
    if (d > lim) {
      const out = (sc.id === 'stove' && Z.win && dx > 0) || (sc.id === 'soda' && Z.open && p.k === 'co2' && dy < 0);
      if (out) { p.dead = true; if (sc.id === 'soda') Z.fx.push({x:p.x, y:p.y, t:0, e:'🫧'}); continue; }
      const nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny;
      if (vn > 0) { p.vx -= 2 * vn * nx; p.vy -= 2 * vn * ny; }
      p.x = Z.cx + nx * lim; p.y = Z.cy + ny * lim;
    }
  }
  if (Z.st === 'gas') {   // 기체: 분자끼리 부딪혀 튕기기
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = (a.r + b.r) * .8;
      if (d < m) {
        const nx = dx / d, ny = dy / d, dv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, o = (m - d) / 2;
        a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        if (dv < 0) { a.vx += dv * nx; a.vy += dv * ny; b.vx -= dv * nx; b.vy -= dv * ny; a.va = -a.va; b.va = -b.va; Z.hits++; }
      }
    }
  }
  if (Z.st !== 'gas') {   // 액체·고체: 서로 겹치지 않게 살짝 밀기
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = (a.r + b.r) * .92;
      if (d < m) { const o = (m - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; }
    }
  }
  if (sc.id === 'stove') stove(dt);
  if (sc.temp) { Z.msgT += dt; if (Z.msgT > .4) { Z.msgT = 0; $('zStat').innerHTML = `🌡️ 지금 <b>${TEMPS.find(t => t[0] === Z.temp)[2]}</b> · 화면 속 부딪힘 <b>${Z.hits}</b>번 <small>(실제로는 1초에 ${TEMPS.find(t => t[0] === Z.temp)[3]} 번!)</small>`; } }
  if (Z.P.some(p => p.dead)) { Z.P = Z.P.filter(p => !p.dead); if (sc.id === 'soda' && Z.open && !Z.P.some(p => p.k === 'co2') && !Z.flat) { Z.flat = true; status('김이 다 빠졌어요! 이제 그냥 설탕물이에요 😅'); say('김이 다 빠졌어요. 이제 그냥 설탕물이에요'); } }
  Z.fx.forEach(f => f.t += dt); Z.fx = Z.fx.filter(f => f.t < .8);
}

/* 가스레인지: 메탄 + 산소 둘 → 이산화탄소 + 물 둘, 산소가 모자라면 일산화탄소 */
function stove(dt){
  const P = Z.P, fx = Z.cx, fy = Z.cy + Z.R * .55, cnt = k => P.filter(p => p.k === k).length;
  Z.spawn += dt;
  if (Z.spawn > 1.3 && cnt('ch4') < 6) { Z.spawn = 0; const p = newP('ch4', fx + (Math.random() - .5) * 20 * Z.k, fy + 18 * Z.k); p.vx = (Math.random() - .5) * 30 * Z.k; p.vy = -80 * Z.k; P.push(p); }
  if (Z.win && Math.random() < dt * 7) {   // 창문으로 새 공기
    const k = cnt('o2') < 12 ? 'o2' : cnt('n2') < 18 ? 'n2' : null;
    if (k) { const a = Math.PI + (Math.random() - .5) * 1.4, p = newP(k, Z.cx + Math.cos(a) * (Z.R - 20 * Z.k), Z.cy + Math.sin(a) * (Z.R - 20 * Z.k)); p.vx = Math.abs(p.vx); P.push(p); }
  }
  const o2 = P.filter(p => p.k === 'o2');
  for (const c of P.filter(p => p.k === 'ch4' && p.age > .5 && Math.hypot(p.x - fx, p.y - fy) < 70 * Z.k)) {
    if (!o2.length) break;
    o2.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    const enough = o2.length >= 5, use = o2.splice(0, enough ? 2 : 1);
    use.forEach(p => p.dead = true); c.dead = true;
    const mk = k => { const p = newP(k, c.x + (Math.random() - .5) * 20 * Z.k, c.y + (Math.random() - .5) * 20 * Z.k); p.vy = -Math.abs(p.vy); P.push(p); return p; };
    mk(enough ? 'co2' : 'co'); mk('h2o'); mk('h2o');
    Z.fx.push({x:c.x, y:c.y, t:0, e:'🔥'});
    if (!enough && !SAVE.unl.includes('co')) { SAVE.unl.push('co'); save(); setTimeout(() => status('🆕 이제 🧪 만들기에서 일산화탄소를 만들 수 있어요'), 1500); }
  }
  Z.msgT += dt;
  if (Z.msgT > .5) { Z.msgT = 0;
    const co = cnt('co'), ox = cnt('o2');
    $('zStat').innerHTML = `산소 <b>${ox}</b> · 이산화탄소 <b>${cnt('co2')}</b> · 일산화탄소 <b style="color:${co ? '#ff6b6b' : 'inherit'}">${co}${co ? ' ⚠️' : ''}</b>` +
      (ox === 0 ? '<br>🧯 산소가 하나도 없어서 불이 꺼졌어요!' : !Z.win && ox < 5 ? '<br>⚠️ 산소가 모자라요! 일산화탄소가 생겨요' : '');
  }
}

function ball(g, x, y, r, c, label, tc){
  g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .3, 0, 7); g.fill();
  if (label && r > 8) { g.fillStyle = tc; g.font = `900 ${r * .85}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + 1); }
}
function drawKind(g, k, x, y, ang, s){
  if (MB[k]) {
    const m = MB[k], ca = Math.cos(ang), sa = Math.sin(ang);
    const P = m.at.map(([sy, ax, ay]) => [sy, x + (ax * ca - ay * sa) * s, y + (ax * sa + ay * ca) * s]);
    g.strokeStyle = '#c9c9c9'; g.lineWidth = s * .14; g.lineCap = 'round';
    m.b.forEach(([i, j, o]) => { if (o) { g.beginPath(); g.moveTo(P[i][1], P[i][2]); g.lineTo(P[j][1], P[j][2]); g.stroke(); } });
    P.forEach(([sy, px, py]) => ball(g, px, py, EL[sy].r * s, EL[sy].c));
    return;
  }
  const e = XK[k], r = e.r * s;
  if (e.blob) {
    const gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, e.c);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#5a4630'; g.font = `800 ${Math.max(10, Math.min(r * .55, 18))}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.blob, x, y);
    return;
  }
  ball(g, x, y, r, e.c, e.a, e.t);
}
function draw(){
  const {g, W, cx, cy, R, sc} = Z;
  g.clearRect(0, 0, W, W);
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  g.fillStyle = Z.st === 'gas' ? (sc.id === 'stove' ? '#1d2233' : '#16213f') : sc.id === 'milk' ? '#2b3550' : '#0f2a4a'; g.fillRect(0, 0, W, W);
  if (sc.temp && Z.temp !== 1) {   // 남극 / 불꽃 속 배경
    const gr = g.createLinearGradient(0, 0, 0, W);
    if (Z.temp < 1) { gr.addColorStop(0, '#5f8fc4'); gr.addColorStop(.75, '#a9d2f2'); gr.addColorStop(1, '#eef8ff'); }
    else { gr.addColorStop(0, '#3a0d05'); gr.addColorStop(.6, '#8a2a08'); gr.addColorStop(1, '#ff8a2a'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
    if (Z.temp < 1) {
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, W); g.lineTo(0, W * .86); g.lineTo(W * .18, W * .8); g.lineTo(W * .32, W * .88); g.lineTo(W * .55, W * .78); g.lineTo(W * .78, W * .87); g.lineTo(W, W * .82); g.lineTo(W, W); g.fill();
      Z.snow = Z.snow || Array.from({length:28}, () => ({x:Math.random() * W, y:Math.random() * W, v:15 + Math.random() * 25, s:8 + Math.random() * 10}));
      g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center';
      for (const f of Z.snow) { f.y += f.v / 60; if (f.y > W) { f.y = -10; f.x = Math.random() * W; } g.font = `${f.s}px serif`; g.fillText('❄', f.x + Math.sin(f.y / 30) * 6, f.y); }
    } else {   // 화산 용암: 아래에서 출렁이는 용암
      const t = Z.t, top = W * .78;
      const lg = g.createLinearGradient(0, top, 0, W); lg.addColorStop(0, '#ffe14a'); lg.addColorStop(.35, '#ff7a1a'); lg.addColorStop(1, '#a81400');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, W);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, top + Math.sin(x / 38 + t * 1.6) * 7 * Z.k + Math.sin(x / 17 - t * 2.3) * 3 * Z.k);
      g.lineTo(W, W); g.fill();
      for (let i = 0; i < 7; i++) {   // 부글부글 거품
        const x = (i * 137 + 40) % W, ph = (t * .7 + i * .37) % 1, r = (3 + i % 3 * 2) * Z.k * (1 - ph * .5);
        g.fillStyle = `rgba(255,240,140,${.9 - ph})`; g.beginPath(); g.arc(x, top + 18 * Z.k - ph * 30 * Z.k, r, 0, 7); g.fill();
      }
    }
  }
  if (sc.id === 'stove') {   // 불꽃 자리
    const fx = cx, fy = cy + R * .55, on = Z.P.some(p => p.k === 'o2');
    const gr = g.createRadialGradient(fx, fy, 2, fx, fy, 70 * Z.k);
    gr.addColorStop(0, on ? 'rgba(120,170,255,.9)' : 'rgba(90,90,90,.4)'); gr.addColorStop(.5, on ? 'rgba(255,140,40,.35)' : 'rgba(60,60,60,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(fx, fy, 70 * Z.k, 0, 7); g.fill();
    g.fillStyle = '#555'; g.fillRect(fx - 40 * Z.k, fy + 22 * Z.k, 80 * Z.k, 10 * Z.k);
  }
  const s = Z.sc.s * Z.k;
  for (const p of Z.P) { g.globalAlpha = Z.hl && Z.hl !== p.k ? .15 : 1; drawKind(g, p.k, p.x, p.y, p.ang, s); }
  g.globalAlpha = 1;
  for (const f of Z.fx) { g.globalAlpha = 1 - f.t / .8; g.font = `${24 * Z.k}px serif`; g.textAlign = 'center'; g.fillText(f.e, f.x, f.y - f.t * 30); }
  g.globalAlpha = 1; g.restore();
}

function status(t){ $('zStat').textContent = t; }
function drawCtl(){
  const sc = Z.sc; let h = '';
  if (sc.temp) h = TEMPS.map(([f, t]) => `<button class="zc${Z.temp === f ? ' on' : ''}" data-t="${f}">${t}</button>`).join('');
  if (sc.ctl === 'states') h = [['solid', '🧊 얼음'], ['liquid', '💧 물'], ['gas', '♨️ 수증기']].map(([st, t]) => `<button class="zc${Z.st === st ? ' on' : ''}" data-st="${st}">${t}</button>`).join('');
  if (sc.ctl === 'soda') h = Z.open ? '<button class="zc" data-c="close">🔄 새 병으로</button>' : '<button class="zc" data-c="open">🍾 뚜껑 열기</button>';
  if (sc.ctl === 'stove') h = Z.win ? '<button class="zc" data-c="win">🪟 창문 닫기</button>' : '<button class="zc on" data-c="win">🪟 창문 열기</button>';
  $('zCtl').innerHTML = h; $('zCtl').style.display = h ? 'flex' : 'none';
  if (sc.ctl !== 'stove' && !sc.temp) status('');
}
$('zCtl').onclick = e => {
  const b = e.target.closest('button'); if (!b || !Z) return; sfx.tap();
  if (b.dataset.t) { Z.temp = +b.dataset.t; drawCtl();
    say({'0.89':'남극처럼 영하 40도! 분자가 조금 느려져요. 생각보다 조금만 느려지죠?', '1':'우리 방 온도, 20도예요', '2.08':'화산 용암 바로 위처럼 1000도! 분자가 두 배쯤 빨라져요'}[b.dataset.t]);
    $('zcv').parentNode.classList.toggle('cold', Z.temp < 1); $('zcv').parentNode.classList.toggle('hot', Z.temp > 1); stageDeco(); return; }
  if (b.dataset.st) { setState(b.dataset.st); say({solid:'얼음! 분자들이 줄을 서서 제자리에서 떨어요', liquid:'물! 분자들이 붙은 채로 미끄러져요', gas:'수증기! 분자들이 멀리멀리 날아다녀요'}[b.dataset.st]); return; }
  if (b.dataset.c === 'open') { Z.open = true; Z.flat = false; say('치익! 이산화탄소가 거품이 되어 빠져나가요'); }
  if (b.dataset.c === 'close') { openZoom(Z.sc); return; }
  if (b.dataset.c === 'win') { Z.win = !Z.win; say(Z.win ? '창문을 열었어요. 새 산소가 들어오고 나쁜 가스는 나가요' : '창문을 닫았어요. 산소가 점점 줄어들어요'); }
  drawCtl();
};
function drawLegend(){
  const sc = Z.sc, ks = [...sc.mix.map(m => m[0]), ...(sc.extra || [])];
  $('zLeg').innerHTML = ks.map(k => {
    const icon = MB[k] ? molSVG(MB[k], false).replace('class="mol still"', 'class="mol still lg"') : `<span class="atom" style="background:${XK[k].c};color:${XK[k].t || '#333'};width:${XK[k].blob ? 40 : 30}px;height:${XK[k].blob ? 40 : 30}px;font-size:${XK[k].blob ? 11 : 13}px">${XK[k].a || XK[k].blob}</span>`;
    return `<button class="zl" data-k="${k}">${icon}<span><b>${kindKo(k)}</b><small>${sc.note[k] || ''}</small></span></button>`;
  }).join('');
}
$('zLeg').onclick = e => {
  const b = e.target.closest('[data-k]'); if (!b || !Z) return; sfx.tap();
  const k = b.dataset.k; Z.hl = Z.hl === k ? null : k;
  document.querySelectorAll('.zl').forEach(x => x.classList.toggle('on', x.dataset.k === Z.hl));
  if (Z.hl) say(`${kindKo(k)}. ${Z.sc.note[k] || ''}`);
};
renderMenu();

/* 돋보기 둘레 꾸미기: 남극(눈 언덕·펭귄·눈송이) / 화산(화산·용암·불똥) */
function stageDeco(){
  const st = $('zStage'), d = $('zDeco'), t = Z ? Z.temp : 1;
  st.className = 'zstage' + (t < 1 ? ' cold' : t > 1 ? ' hot' : '');
  const R = (a, b) => a + Math.random() * (b - a);
  if (t < 1) d.innerHTML =
    '<div class="hill" style="left:-10%;width:60%;height:160px"></div><div class="hill" style="right:-12%;width:65%;height:190px"></div><div class="hill" style="left:30%;width:45%;height:120px"></div>' +
    '<span class="peng" style="left:3%">🐧</span><span class="peng" style="right:4%;font-size:36px">🐧</span>' +
    Array.from({length:26}, () => `<span class="flake" style="left:${R(0, 100)}%;font-size:${R(10, 22)}px;animation-duration:${R(5, 11)}s;animation-delay:-${R(0, 10)}s">❄</span>`).join('');
  else if (t > 1) d.innerHTML =
    '<div class="volc" style="left:-6%"></div><div class="volc" style="right:-8%;height:42%"></div><div class="lava"></div>' +
    Array.from({length:18}, () => `<span class="ember" style="left:${R(0, 100)}%;animation-duration:${R(2.5, 5)}s;animation-delay:-${R(0, 5)}s"></span>`).join('');
  else d.innerHTML = '';
}
