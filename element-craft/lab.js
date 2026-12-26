/* ===== ⚗️ 가상 실험실: 물질을 섞고 불·전기·열·시간을 주면 실제처럼 반응해요 =====
   진짜 실험은 위험한 것도 있어서, 여기서는 화면 속에서만 해요. */

const LI = {
  h2:{ko:'수소 통', short:'수소', tank:'#ff8a2a', gas:'#f4f4f4'},
  o2:{ko:'산소 통', short:'산소', tank:'#3fbf5f', gas:'#ff8a80'},
  ch4:{ko:'가스 통', short:'메탄 가스', tank:'#5b7bd6', gas:'#9aa7c7'},
  water:{ko:'물', e:'💧', liq:'rgba(110,180,255,.6)'},
  vinegar:{ko:'식초', e:'🍶', liq:'rgba(255,236,160,.7)'},
  h2o2:{ko:'과산화수소', e:'🧴', liq:'rgba(215,235,255,.7)'},
  lime:{ko:'석회수', e:'🫙', liq:'rgba(170,215,240,.55)'},
  hcl:{ko:'묽은 염산', e:'⚗️', liq:'rgba(205,255,205,.6)'},
  soda:{ko:'베이킹소다', e:'🥄'},
  yeast:{ko:'효모', e:'🍞'},
  salt:{ko:'소금', e:'🧂'},
  na:{ko:'나트륨', e:'🧈'},
  zn:{ko:'아연', e:'🔘'},
  steel:{ko:'철솜', e:'🧽'},
  candle:{ko:'양초', e:'🕯️'},
  co2:{ko:'이산화탄소', short:'이산화탄소', gas:'#6d6d6d'}
};
const SHELF = ['h2', 'o2', 'ch4', 'water', 'vinegar', 'h2o2', 'lime', 'hcl', 'soda', 'yeast', 'salt', 'na', 'zn', 'steel', 'candle'];
const TOOLS = [['fire', '🔥', '불'], ['elec', '⚡', '전기'], ['heat', '🌡️', '가열'], ['time', '⏩', '시간']];
const WET = ['water', 'vinegar', 'h2o2', 'lime', 'hcl'];

const SAFE = '🥽 진짜로는 과학자가 보호 안경을 쓰고 실험실에서만 해요. 집에서 따라 하면 안 돼요!';
const RX = {
  boom:{ko:'수소 폭발', e:'💥', hint:'수소 + 산소 + 🔥', danger:SAFE,
    t:'펑! 수소와 산소가 불꽃을 만나 한꺼번에 합쳐지면서 터졌어요. 그리고 물이 생겼어요! 로켓도 이 힘으로 날아가요.',
    w:'수소 + 산소 → 물', f:'2H2 + O2 → 2H2O', eq:[[['h2', 2], ['o2', 1]], [['h2o', 2]]]},
  squeak:{ko:'수소 퐁 시험', e:'🎈', hint:'수소 + 🔥', danger:SAFE,
    t:'퐁! 수소가 공기 속 산소와 만나 작게 터졌어요. 과학자들은 이 "퐁" 소리로 수소인지 알아봐요.',
    w:'수소 + (공기 속) 산소 → 물', f:'2H2 + O2 → 2H2O', eq:[[['h2', 2], ['o2', 1]], [['h2o', 2]]]},
  volcano:{ko:'부글부글 화산', e:'🌋', hint:'식초 + ?',
    t:'부글부글! 식초와 베이킹소다가 만나 이산화탄소 기체가 생겼어요. 거품의 정체가 바로 이산화탄소예요.',
    w:'베이킹소다 + 식초 → 이산화탄소 + 물 + 아세트산나트륨', f:'NaHCO3 + CH3COOH → CO2 + H2O + CH3COONa', tip:'이제 비커 안에 이산화탄소가 있어요. 양초나 석회수를 넣어 봐요!'},
  candleOut:{ko:'촛불 끄기', e:'🕯️', hint:'이산화탄소 + 촛불',
    t:'촛불이 꺼졌어요! 이산화탄소는 공기보다 무거워서 촛불을 덮고, 불이 타는 데 필요한 산소를 막아요. 이산화탄소를 뿜는 소화기도 있어요.',
    w:'불이 타려면 산소가 꼭 필요해요'},
  milky:{ko:'뿌예진 석회수', e:'🥛', hint:'석회수 + 이산화탄소',
    t:'맑던 석회수가 우유처럼 뿌옇게 됐어요! 이산화탄소가 석회수 속 칼슘과 만나 탄산칼슘(조개껍데기·분필 성분)이 생겼어요. 이산화탄소가 있는지 알아보는 방법이에요.',
    w:'석회수 + 이산화탄소 → 탄산칼슘 + 물', f:'Ca(OH)2 + CO2 → CaCO3 + H2O'},
  foam:{ko:'코끼리 치약', e:'🐘', hint:'과산화수소 + ?',
    t:'와아, 거품이 넘쳐요! 효모가 과산화수소를 물과 산소로 아주 빠르게 나눴어요. 효모는 줄지 않고 그대로 남아요. 이렇게 반응을 도와주기만 하는 걸 "촉매"라고 해요.',
    w:'과산화수소 → 물 + 산소 (효모가 도와줘요)', f:'2H2O2 → 2H2O + O2', eq:[[['h2o2', 2]], [['h2o', 2], ['o2', 1]]], tip:'거품 속에 산소가 있어요. 🔥를 대 봐요!'},
  relight:{ko:'불씨 되살리기', e:'🔥', hint:'산소 + 🔥',
    t:'불씨가 활활! 산소가 많으면 불이 훨씬 세게 타요. 꺼져 가는 불씨가 확 살아나면 산소가 있다는 뜻이에요.',
    w:'불은 산소를 만나야 타요'},
  electro:{ko:'물 나누기', e:'⚡', hint:'물 + ⚡',
    t:'물에 전기를 흘렸더니 물이 수소와 산소로 나뉘었어요. 수소 쪽 거품이 산소 쪽보다 2배 많아요. 물 분자 속에 수소가 2개, 산소가 1개라서 그래요!',
    w:'물 → 수소 + 산소', f:'2H2O → 2H2 + O2', eq:[[['h2o', 2]], [['h2', 2], ['o2', 1]]], tip:'비커에 수소와 산소가 모였어요. 이제 🔥를 대면…? 😮'},
  zinc:{ko:'아연과 염산', e:'🫧', hint:'아연 + ?', danger:SAFE,
    t:'아연이 묽은 염산에 녹으면서 수소 거품이 보글보글 생겼어요. 교과서에서 수소를 만드는 방법이에요.',
    w:'아연 + 염산 → 염화아연 + 수소', f:'Zn + 2HCl → ZnCl2 + H2', tip:'수소가 생겼어요. 🔥를 대 보면?'},
  sodium:{ko:'달리는 나트륨', e:'💨', hint:'나트륨 + ?', danger:SAFE,
    t:'나트륨이 물 위를 지지직 달리다가 퐁! 나트륨이 물과 만나 수소를 만들고, 그 수소에 불이 붙었어요. 그래서 나트륨은 물이 닿지 않게 기름 속에 보관해요.',
    w:'나트륨 + 물 → 수산화나트륨 + 수소', f:'2Na + 2H2O → 2NaOH + H2'},
  rust:{ko:'녹슬기', e:'🔩', hint:'철솜 + 물 + ⏩',
    t:'시간이 흐르니 철솜이 빨갛게 녹슬었어요. 철이 물과 공기 속 산소를 만나 천천히 변한 거예요. 진짜로는 며칠이 걸려요.',
    w:'철 + 산소 (+ 물) → 녹', f:'4Fe + 3O2 → 2Fe2O3'},
  methane:{ko:'파란 가스 불꽃', e:'🔵', hint:'가스 + 🔥',
    t:'파란 불꽃! 가스(메탄)가 공기 속 산소와 만나 타면서 이산화탄소와 물이 생겼어요. 가스레인지 불꽃이 바로 이거예요.',
    w:'메탄 + 산소 → 이산화탄소 + 물', f:'CH4 + 2O2 → CO2 + 2H2O', eq:[[['ch4', 1], ['o2', 2]], [['co2', 1], ['h2o', 2]]]},
  dissolve:{ko:'소금 녹이기', e:'🧂', hint:'소금 + 물', phys:true,
    t:'소금이 물에 녹아 안 보여요. 하지만 없어진 게 아니라 아주 작게 흩어진 거예요. 새 물질이 생긴 게 아니라서 화학 반응은 아니에요. 물을 말리면 소금이 다시 나와요.',
    w:'모양만 바뀌었어요 (화학 반응 아님)'},
  boil:{ko:'물 끓이기', e:'♨️', hint:'물 + 🌡️', phys:true,
    t:'물이 부글부글 끓어서 수증기가 됐어요. 물 분자는 그대로이고 모양만 바뀌었어요. 이것도 화학 반응이 아니에요.',
    w:'물 → 수증기 (화학 반응 아님)'}
};
/* 📺 진짜 실험 영상 (대학·과학관·EBS 등, 아이용 과장 영상은 빼고 골랐어요) */
const VID = {
  boom:[['qOTgeeTB_kA','수소 폭발 슬로모션','노팅엄대 Periodic Videos'], ['nLuOM9aOWvk','수소 풍선 폭발','영국 왕립연구소']],
  squeak:[['0VonvhSzhR4','수소 퐁 시험','ChemJungle'], ['d49TzVF1gmY','터지는 수소 거품','노팅엄대 Periodic Videos']],
  volcano:[['E4ba9X9IY_s','식초+베이킹소다: 뜨거워질까 차가워질까?','Vernier'], ['v0SbfVnCcx0','식초와 베이킹소다 반응 설명','Chemistry NOW']],
  candleOut:[['gwo2n_TkYE0','이산화탄소를 부어서 촛불 끄기','위스콘신대 샤카시리 교수']],
  milky:[['bkiJ3xzYnY8','석회수로 이산화탄소 찾기','Wayne Breslyn']],
  foam:[['Kou7ur5xt_4','세상에서 가장 큰 코끼리 치약','Mark Rober (전 NASA 엔지니어)']],
  relight:[['eVPNtO1ojk8','불씨로 산소 찾기','ChemJungle'], ['WuG5WTId-IY','산소 이야기','노팅엄대 Periodic Videos']],
  electro:[['38ULHoKWZag','물을 전기로 나눠 수소 만들기','OMV'], ['Vbg787i7i0k','수소 만들기 (그리고 엉망진창)','노팅엄대 Periodic Videos']],
  zinc:[['Wj4_pe5E8Y8','아연과 염산 반응','Wayne Breslyn']],
  sodium:[['mzEOL-N2cbw','나트륨 vs 물 슬로모션','노팅엄대 Periodic Videos']],
  rust:[['8uaoCPxJa3Q','금속은 왜 녹슬까?','PBS Terra'], ['B_em0quwuSw','녹은 왜 생길까?','미국화학회 Reactions']],
  methane:[['J6Xn_ycdhEo','메탄 거품에 불 붙이기','FLIR'], ['Nl0bipxyuyk','완전 연소와 불완전 연소','FuseSchool']],
  dissolve:[['xdedxfhcpWo','물이 소금을 녹이는 모습','캐나다 자연사박물관']],
  boil:[['Py0GEByCke4','끓는다는 건 뭘까?','Wayne Breslyn']]
};
const DEEP = [
  ['rDpjPAEwsU0','주기율표의 쓸모','EBS 지식', true],
  ['dDte4j_lyww','원소, 주기율표를 알면 뭐가 좋아요? (48분)','EBS 취미는 과학', true],
  ['azhQOJ4zceg','원자들의 화학 결합 원리','EBS 클립뱅크', true],
  ['7-8wag_524g','원소의 탄생','EBS 클립뱅크', true],
  ['6rdmpx39PRk','수소 이야기','노팅엄대 Periodic Videos'],
  ['uswf_8Ch39s','폭발적인 화학 (강연, 1시간)','영국 왕립연구소'],
  ['1o8ktldjcog','빛을 빨아들이는 불꽃','Steve Mould']
];
const vidHTML = list => `<div class="vids">${list.map(([id, t, c, ko]) => `<a class="vid" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">
  <img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt=""><span class="vt"><b>${t}</b><small>${c} · ${ko ? '🇰🇷 한국어' : '🌏 영어 (화면만 봐도 OK)'}</small></span></a>`).join('')}</div>`;
const RX_IDS = Object.keys(RX).filter(k => !RX[k].phys), PHYS_IDS = Object.keys(RX).filter(k => RX[k].phys);
SAVE.lab = SAVE.lab || [];

/* ---- 비커 상태 ---- */
let LS = null;
const resetLab = () => { LS = {c:[], lit:false, milky:false, rusty:false, salted:false, busy:false}; };
const has = (...ids) => ids.every(i => LS.c.includes(i));
const wet = () => LS.c.some(i => WET.includes(i));
const add = i => { if (!LS.c.includes(i)) LS.c.push(i); };
const del = (...ids) => { LS.c = LS.c.filter(i => !ids.includes(i)); };

const hintSay = id => '힌트: ' + RX[id].hint.replace(/🔥|⏩|🌡️|⚡/gu, m => ({'🔥':'불', '⏩':'시간', '🌡️':'가열', '⚡':'전기'}[m])).replace('?', '무엇').replace(/ \+ /g, ' 더하기 ');   // 수소 더하기 불

function openLab(){
  resetLab();
  $('shelf').innerHTML = SHELF.map(i => { const it = LI[i];
    const icon = it.tank ? `<span class="tank" style="background:${it.tank}"><i></i></span>` : `<span class="se">${it.e}</span>`;
    return `<button class="sh" data-i="${i}">${icon}<span>${it.ko}</span></button>`; }).join('');
  $('tools').innerHTML = TOOLS.map(([t, e, k]) => `<button class="tl" data-t="${t}"><b>${e}</b>${k}</button>`).join('') + '<button class="tl wash" data-t="wash"><b>🧽</b>씻기</button>';
  labMsg('선반에서 재료를 골라 비커에 넣고, 아래 도구를 써 봐요');
  drawLab(); noteCount(); show('lab');
}
function noteCount(){ $('labNote').textContent = `📓 ${SAVE.lab.filter(i => RX_IDS.includes(i)).length} / ${RX_IDS.length}`; }
function labMsg(t){ $('labMsg').textContent = t; }

function drawLab(){
  const liqs = LS.c.filter(i => LI[i] && LI[i].liq), gases = LS.c.filter(i => LI[i] && LI[i].gas);
  const solids = LS.c.filter(i => LI[i] && LI[i].e && !LI[i].liq && i !== 'candle');
  const col = LS.milky ? 'rgba(244,244,238,.95)' : liqs.length ? LI[liqs[liqs.length - 1]].liq : 'transparent';
  $('liq').style.height = liqs.length ? (34 + Math.min(3, liqs.length) * 10) + '%' : '0';
  $('liq').style.background = col;
  $('solids').innerHTML = solids.map(i => `<span class="so${i === 'steel' && LS.rusty ? ' rusty' : ''}" data-s="${i}">${LI[i].e}</span>`).join('') + (LS.salted ? '<span class="so faint">✨</span>' : '');
  $('candle').style.display = has('candle') ? 'block' : 'none';
  $('candle').classList.toggle('lit', LS.lit);
  $('gasBox').innerHTML = gases.map(i => `<span class="gchip" style="background:${LI[i].gas}">${LI[i].short}</span>`).join('');
  $('contents').innerHTML = LS.c.length ? LS.c.map(i => `<span class="cchip">${LI[i].e || '💨'} ${LI[i].short || LI[i].ko}${i === 'salt' && LS.salted ? ' (녹음)' : ''}</span>`).join('') : '<span style="opacity:.6">비커가 비어 있어요</span>';
}

$('shelf').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b || LS.busy) return; ac();
  const i = b.dataset.i;
  if (has(i)) { labMsg(`${LI[i].short || LI[i].ko}은(는) 이미 들어 있어요`); sfx.tap(); return; }
  if (LS.c.length >= 7) { labMsg('비커가 꽉 찼어요. 🧽 씻기를 눌러요'); sfx.no(); return; }
  add(i); sfx.pop(); say(LI[i].short || LI[i].ko); drawLab();
  labMsg(`${LI[i].ko}을(를) 넣었어요`);
  autoReact();
};
$('tools').onclick = e => {
  const b = e.target.closest('[data-t]'); if (!b || LS.busy) return; ac();
  const t = b.dataset.t;
  if (t === 'wash') { resetLab(); sfx.tap(); drawLab(); labMsg('깨끗하게 씻었어요 ✨'); return; }
  ({fire:useFire, elec:useElec, heat:useHeat, time:useTime})[t]();
};
$('labNote').onclick = () => { ac(); sfx.tap(); openNotes(); };

/* ---- 넣자마자 일어나는 반응 ---- */
function autoReact(){
  if (has('vinegar', 'soda')) return run('volcano', () => { del('vinegar', 'soda'); add('water'); add('co2'); }, fxVolcano);
  if (has('h2o2', 'yeast')) return run('foam', () => { del('h2o2'); add('water'); add('o2'); }, fxFoam);
  if (has('zn', 'hcl')) return run('zinc', () => { del('hcl'); add('water'); add('h2'); }, fxZinc);
  if (has('na') && wet()) return run('sodium', () => { del('na'); }, fxSodium);
  if (has('lime', 'co2') && !LS.milky) return run('milky', () => { LS.milky = true; }, fxMilky);
  if (has('salt') && wet() && !LS.salted) return run('dissolve', () => { LS.salted = true; }, fxDissolve);
  if (LS.lit && has('co2')) return run('candleOut', () => { LS.lit = false; }, fxSmoke);
}
/* ---- 도구 ---- */
function useFire(){
  if (has('h2', 'o2')) return run('boom', () => { del('h2', 'o2'); add('water'); LS.lit = false; }, fxBoom);
  if (has('h2')) return run('squeak', () => { del('h2'); add('water'); }, fxSqueak);
  if (has('ch4')) return run('methane', () => { del('ch4'); add('co2'); add('water'); }, fxBlue);
  if (has('candle')) {
    if (has('co2')) return run('candleOut', () => { LS.lit = false; }, fxSmoke);
    if (has('o2')) return run('relight', () => { LS.lit = true; del('o2'); }, fxRelight);
    LS.lit = true; sfx.tap(); drawLab(); labMsg('촛불이 켜졌어요. 양초가 공기 속 산소를 먹으며 타요 🕯️'); say('촛불이 켜졌어요'); return;
  }
  if (has('o2')) return run('relight', () => { del('o2'); }, fxRelight);
  sfx.no(); labMsg('불을 붙일 게 없어요. 수소, 가스, 양초 같은 걸 넣어 봐요'); say('불을 붙일 게 없어요');
}
function useElec(){
  if (wet()) return run('electro', () => { add('h2'); add('o2'); }, fxElectro);
  sfx.no(); labMsg('전기가 흐를 물이 없어요 💧'); say('물이 있어야 해요');
}
function useHeat(){
  if (has('water') && LS.c.every(i => ['water', 'salt'].includes(i))) return run('boil', () => {}, fxBoil);
  sfx.tap(); labMsg('조금 따뜻해졌지만 별일은 없어요 🌡️'); say('별일은 없어요');
}
function useTime(){
  if (has('steel') && wet() && !LS.rusty) return run('rust', () => { LS.rusty = true; }, fxRust);
  if (has('steel') && !wet()) { sfx.tap(); labMsg('물이 없으니 철솜이 거의 그대로예요. 철은 물과 산소를 함께 만나야 녹슬어요'); say('물이 없으면 잘 안 녹슬어요'); return; }
  sfx.tap(); labMsg('시간이 흘렀지만 그대로예요 ⏳'); say('그대로예요');
}

/* ---- 반응 실행: 효과 → 결과 카드 ---- */
async function run(id, apply, fx){
  LS.busy = true; labMsg('');
  await fx();
  apply(); drawLab();
  const isNew = !SAVE.lab.includes(id);
  if (isNew) { SAVE.lab.push(id); save(); noteCount(); }
  LS.busy = false;
  await rxCard(id, isNew);
  if (RX[id].tip) labMsg('💡 ' + RX[id].tip);
  autoReact();
}
const atoms = side => { const c = {}; side.forEach(([m, n]) => MB[m].at.forEach(([s]) => c[s] = (c[s] || 0) + n)); return c; };
function eqHTML(eq){
  const part = side => side.map(([m, n]) => `<span class="eqm">${n > 1 ? `<b>${n}×</b>` : ''}${molSVG(MB[m], false)}<small>${MB[m].ko}</small></span>`).join('<span class="eqp">+</span>');
  const a = atoms(eq[0]);
  return `<div class="eq">${part(eq[0])}<span class="eqp">→</span>${part(eq[1])}</div>
    <div class="cons">원자 수는 그대로예요: ${Object.entries(a).map(([s, n]) => `${EL[s].ko} ${n}개`).join(', ')} → 짝만 바뀌었어요</div>`;
}
function rxCard(id, isNew){
  const r = RX[id];
  setTimeout(() => say(r.t), 300);
  $('popCard').innerHTML = `<div class="ce">${r.e}</div><h3>${r.ko}</h3>
    <div class="where">${r.t}</div>
    <div class="weq">${r.w}</div>${r.f ? `<div class="fm" style="font-size:18px;margin-top:4px">${r.f.replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>')}</div>` : ''}
    ${r.eq ? eqHTML(r.eq) : ''}
    ${r.danger ? `<div class="danger">${r.danger}</div>` : ''}
    ${VID[id] ? `<div class="vh">📺 진짜 실험 영상</div>${vidHTML(VID[id])}` : ''}
    ${isNew ? `<div style="font-weight:900;color:#e86b3f;margin:8px 0">🆕 실험 노트에 적었어요!</div>` : ''}
    <button class="big go" id="popBtn">확인 ▶</button>`;
  $('pop').classList.add('on');
  return new Promise(res => $('popBtn').onclick = () => { sfx.tap(); stopSay(); $('pop').classList.remove('on'); res(); });
}

/* ---- 실험 노트 ---- */
function openNotes(){
  const card = id => { const r = RX[id], got = SAVE.lab.includes(id);
    return `<button class="bk${got ? '' : ' lock'}" data-r="${id}"><div class="ce">${r.e}</div><b>${got ? r.ko : '???'}</b><span style="font-size:13px">${r.hint}</span></button>`; };
  $('noteBox').innerHTML = `<h3 class="nh">⚗️ 화학 반응 (새 물질이 생겨요)</h3><div class="book">${RX_IDS.map(card).join('')}</div>
    <h3 class="nh">💧 모양만 바뀌는 변화 (반응 아님)</h3><div class="book">${PHYS_IDS.map(card).join('')}</div>
    <h3 class="nh">📺 더 깊이 보기 (아빠·엄마랑 같이)</h3>${vidHTML(DEEP)}`;
  $('noteCount').textContent = `${SAVE.lab.filter(i => RX_IDS.includes(i)).length} / ${RX_IDS.length}`;
  show('notes');
}
$('noteBox').onclick = e => {
  const b = e.target.closest('[data-r]'); if (!b) return; ac();
  const id = b.dataset.r;
  if (!SAVE.lab.includes(id)) { sfx.no(); say(hintSay(id)); return; }
  sfx.tap(); rxCard(id, false);
};
$('notesBack').onclick = () => { sfx.tap(); show('lab'); };

/* ---- 소리 ---- */
function noise(d, f, v, type = 'lowpass'){
  const a = ac(), n = a.sampleRate * d, buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  s.buffer = buf; fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(fl).connect(g).connect(a.destination); s.start(t);
}
const snd = {
  boom: () => { noise(1.2, 700, 1); tone(55, .8, 'sine', .6); tone(90, .5, 'triangle', .4); },
  pop: () => { noise(.18, 2500, .6); tone(600, .08, 'square', .15); },
  fizz: d => noise(d, 3500, .18, 'bandpass'),
  whoosh: () => noise(.8, 1200, .35, 'bandpass'),
  hum: () => { tone(120, 1.4, 'sawtooth', .05); },
  hiss: () => noise(1.5, 5000, .12, 'highpass')
};

/* ---- 효과 ---- */
const wait = ms => new Promise(r => setTimeout(r, ms));
const FX = () => $('labFx');
function bubbles(n, dur, opt = {}){
  const box = $('beaker'), h = box.clientHeight;
  for (let k = 0; k < n; k++) setTimeout(() => {
    const b = document.createElement('span'); b.className = 'bub';
    const x = opt.x !== undefined ? opt.x + (Math.random() - .5) * (opt.spread || 20) : 10 + Math.random() * 80;
    b.style.left = x + '%'; b.style.width = b.style.height = (opt.size || 6 + Math.random() * 8) + 'px';
    if (opt.color) b.style.background = opt.color;
    b.style.animationDuration = (opt.speed || .9 + Math.random() * .8) + 's';
    b.style.setProperty('--h', -(h * (opt.high || .7)) + 'px');
    box.appendChild(b); setTimeout(() => b.remove(), 2000);
  }, Math.random() * dur);
}
function big(text, cls = ''){ const d = document.createElement('div'); d.className = 'bigfx ' + cls; d.textContent = text; FX().appendChild(d); setTimeout(() => d.remove(), 1600); }
async function fxBoom(){
  await wait(200);
  const f = document.createElement('div'); f.className = 'flash'; FX().appendChild(f); setTimeout(() => f.remove(), 700);
  const r = document.createElement('div'); r.className = 'ring'; FX().appendChild(r); setTimeout(() => r.remove(), 900);
  $('lstage').classList.add('quake'); setTimeout(() => $('lstage').classList.remove('quake'), 700);
  snd.boom(); big('펑!!', 'huge'); bubbles(12, 300, {color:'rgba(255,255,255,.8)', high:1.1});
  await wait(1300);
}
async function fxSqueak(){ await wait(200); snd.pop(); big('퐁!'); const f = document.createElement('div'); f.className = 'flash small'; FX().appendChild(f); setTimeout(() => f.remove(), 400); await wait(900); }
async function fxVolcano(){ snd.fizz(2.4); foam('#f3e2b8'); bubbles(60, 1800); big('부글부글', 'mid'); await wait(2300); }
async function fxFoam(){ snd.fizz(2.6); foam('#ffffff', true); bubbles(50, 2000, {color:'#fff'}); big('우와아!', 'mid'); await wait(2600); }
async function fxZinc(){ snd.fizz(2); bubbles(45, 1800, {x:50, spread:30, size:5}); big('보글보글', 'mid'); await wait(2000); }
async function fxSodium(){
  const n = document.createElement('span'); n.className = 'zip'; n.textContent = '🧈'; $('beaker').appendChild(n);
  snd.hiss(); bubbles(25, 1300, {size:4, high:.3});
  for (let k = 0; k < 6; k++) setTimeout(() => { const s = document.createElement('span'); s.className = 'spark'; s.textContent = '✨'; s.style.left = (15 + Math.random() * 70) + '%'; $('beaker').appendChild(s); setTimeout(() => s.remove(), 600); }, k * 220);
  await wait(1500); n.remove(); snd.pop(); big('퐁!'); await wait(800);
}
async function fxMilky(){ $('liq').style.transition = 'background 1.8s'; LS.milky = true; drawLab(); big('뿌옇게…', 'mid'); await wait(1900); $('liq').style.transition = ''; }
async function fxDissolve(){ const s = $('solids').querySelector('[data-s="salt"]'); if (s) s.classList.add('melt'); big('사르르…', 'mid'); await wait(1500); }
async function fxSmoke(){ snd.whoosh(); $('candle').classList.remove('lit'); const s = document.createElement('span'); s.className = 'smoke'; s.textContent = '💨'; $('beaker').appendChild(s); setTimeout(() => s.remove(), 1500); big('휙… 꺼졌다!', 'mid'); await wait(1500); }
async function fxRelight(){ snd.whoosh(); const f = document.createElement('span'); f.className = 'burst'; f.textContent = '🔥'; $('beaker').appendChild(f); setTimeout(() => f.remove(), 1600); big('활활!', 'mid'); await wait(1600); }
async function fxBlue(){ snd.whoosh(); const f = document.createElement('span'); f.className = 'blue'; $('beaker').appendChild(f); setTimeout(() => f.remove(), 2200); big('화르륵', 'mid'); await wait(2200); }
async function fxBoil(){ snd.fizz(2); bubbles(40, 1800, {size:10, high:.5}); for (let k = 0; k < 6; k++) setTimeout(() => { const s = document.createElement('span'); s.className = 'steam'; s.textContent = '♨️'; s.style.left = (20 + Math.random() * 60) + '%'; $('beaker').appendChild(s); setTimeout(() => s.remove(), 1600); }, k * 260); await wait(2000); }
async function fxRust(){ big('⏩ 며칠 뒤…', 'mid'); const s = $('solids').querySelector('[data-s="steel"]'); if (s) s.classList.add('rusting'); await wait(2200); }
async function fxElectro(){
  snd.hum();
  const rods = document.createElement('div'); rods.className = 'rods';
  rods.innerHTML = '<span class="rod" style="left:28%"><i>수소 −</i></span><span class="rod" style="left:68%"><i>산소 +</i></span><span class="bat">🔋</span>';
  $('beaker').appendChild(rods);
  bubbles(40, 2200, {x:30, spread:8, size:5});   // 수소 쪽 2배
  bubbles(20, 2200, {x:70, spread:8, size:5});
  big('수소 2 : 산소 1', 'mid');
  await wait(2400); rods.remove();
}
function foam(color, tall){
  const f = document.createElement('div'); f.className = 'foamx' + (tall ? ' tall' : ''); f.style.background = color; $('beaker').appendChild(f); setTimeout(() => f.remove(), 2800);
}
