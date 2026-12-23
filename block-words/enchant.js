/* ===== ✨ Enchant: 인챈트 이름을 보고 무슨 효과인지 알게 하기 =====
   그림은 Minecraft Wiki의 실제 그림, 움직임(효과 장면)은 그 그림들을 CSS로 움직여 만든 것. */

const SPR = {
  steve:'File:Steve_JE5.png', zombie:'Zombie', skeleton:'Skeleton', spider:'Spider', creeper:'Creeper', drowned:'File:Drowned_JE2.png',
  sword:'File:Enchanted_Diamond_Sword.gif', pick:'File:Enchanted_Diamond_Pickaxe.gif', bow:'File:Enchanted_Bow.gif', xbow:'File:Enchanted_Crossbow.gif',
  rod:'File:Enchanted_Fishing_Rod.gif', mace:'File:Enchanted_Mace.gif', boots:'File:Enchanted_Diamond_Boots.gif', chest:'File:Enchanted_Diamond_Chestplate.gif',
  helmet:'File:Enchanted_Diamond_Helmet.gif', trident:'File:Enchanted_Trident_(item).gif', arrow:'Arrow', tnt:'TNT', cactus:'Cactus', cod:'Cod', nametag:'Name Tag', saddle:'Saddle',
  ore:'File:Diamond_Ore_JE5_BE5.png', stone:'File:Stone_JE5_BE3.png', diamond:'Diamond', ice:'File:Ice_JE4_BE6.png', fire:'File:Fire_JE7.png',
  soul:'File:Soul_Sand_JE2_BE2.png', table:'File:Enchanting_Table_JE4_BE2.png', book:'File:Enchanted_Book.gif', xp:'File:Experience_Orb_Value_7-16.png',
  flesh:'File:Rotten_Flesh_JE3_BE2.png', grass:'File:Grass_Block_JE7_BE6.png', lava:'File:Lava_JE9.png', ironhelm:'File:Iron_Helmet_(item)_JE2_BE2.png'
};
let SIMG = {};
async function loadSprites(){
  const API = 'https://minecraft.wiki/api.php?format=json&origin=*&action=query&';
  const ts = Object.values(SPR), pages = ts.filter(t => !t.startsWith('File:')), files = ts.filter(t => t.startsWith('File:'));
  const got = {};
  try {
    for (const t of pages) if (IMG[t]) got[t] = IMG[t];
    const need = pages.filter(t => !got[t]);
    if (need.length) {
      const j = await (await fetch(API + 'prop=pageimages&piprop=thumbnail&pithumbsize=200&redirects=1&titles=' + encodeURIComponent(need.join('|')))).json();
      const back = {}; (j.query.redirects || []).forEach(r => back[r.to] = r.from);
      Object.values(j.query.pages).forEach(p => { if (p.thumbnail) got[back[p.title] || p.title] = p.thumbnail.source; });
    }
    const key = t => t.replace(/_/g, ' ');
    const j = await (await fetch(API + 'prop=imageinfo&iiprop=url&iiurlwidth=200&titles=' + encodeURIComponent(files.join('|')))).json();
    const byKey = {}; Object.values(j.query.pages).forEach(p => { const ii = p.imageinfo && p.imageinfo[0]; if (ii) byKey[key(p.title)] = ii.thumburl || ii.url; });
    files.forEach(t => { if (byKey[key(t)]) got[t] = byKey[key(t)]; });
  } catch(e) {}
  for (const [k, t] of Object.entries(SPR)) SIMG[k] = got[t];
}

/* 장면 조각: 위치·크기는 장면 너비(100)를 기준으로 한 숫자 */
const sp = (k, x, y, h, cls = '', st = '') => SIMG[k] ? `<img class="sp ${cls}" src="${SIMG[k]}" style="left:${x}cqw;top:${y}cqw;height:${h}cqw;${st}" alt="">` : '';
const fx = (t, x, y, s, cls = '', st = '') => `<span class="fx ${cls}" style="left:${x}cqw;top:${y}cqw;font-size:${s}cqw;${st}">${t}</span>`;
const box = (x, y, w, h, cls, st = '') => `<div class="bx ${cls}" style="left:${x}cqw;top:${y}cqw;width:${w}cqw;height:${h}cqw;${st}"></div>`;
const bar = (x, y, w, cls) => `<div class="dbar" style="left:${x}cqw;top:${y}cqw;width:${w}cqw"><div class="${cls}"></div></div>`;
const ground = (k = 'grass') => [0, 12.5, 25, 37.5, 50, 62.5, 75, 87.5].map(x => sp(k, x, 50, 12.5)).join('');
const water = (top = 8) => box(0, top, 100, 62.5 - top, 'water');
const STEVE = (x = 8, cls = '', st = '') => sp('steve', x, 16, 34, cls, st);
const ZOMB = (x = 62, cls = 'lunge') => sp('zombie', x, 16, 34, cls);

const ENCH = [
  // 🛡️ 갑옷
  {n:'Protection', g:'armor', ko:'갑옷에 붙여요. 좀비·화살·불·폭발… 거의 모든 피해를 조금씩 줄여 줘요.',
    s:() => ground() + STEVE() + box(2, 12, 28, 40, 'bub') + ZOMB(58) + sp('arrow', 84, 22, 8, 'boff', '--dx:-50cqw;transform-origin:center;rotate:-135deg') + sp('fire', 30, 40, 10, 'flick') + fx('💥', 26, 4, 9, 'flash')},
  {n:'Fire Protection', g:'armor', ko:'불이나 용암에 탈 때 받는 피해를 많이 줄여 줘요.',
    s:() => ground() + STEVE(20) + box(14, 12, 28, 40, 'bub orange') + sp('fire', 6, 38, 14, 'flick') + sp('fire', 36, 38, 14, 'flick', 'animation-delay:-.3s') + sp('fire', 20, 44, 10, 'flick', 'animation-delay:-.6s')},
  {n:'Blast Protection', g:'armor', ko:'크리퍼나 TNT가 터질 때 받는 피해를 줄여 주고, 덜 날아가요.',
    s:() => ground() + STEVE(10) + box(4, 12, 28, 40, 'bub') + sp('tnt', 50, 38, 12, 'blink') + fx('💥', 40, 14, 26, 'flash') + sp('creeper', 70, 18, 32)},
  {n:'Projectile Protection', g:'armor', ko:'화살처럼 날아오는 것에 맞을 때 피해를 줄여 줘요.',
    s:() => ground() + STEVE(8) + box(2, 12, 28, 40, 'bub') + sp('skeleton', 70, 16, 34) + sp('arrow', 64, 24, 8, 'boff', '--dx:-32cqw;rotate:-135deg') + sp('arrow', 64, 34, 8, 'boff', '--dx:-32cqw;rotate:-135deg;animation-delay:-1.3s')},
  {n:'Feather Falling', g:'armor', ko:'신발에 붙여요. 높은 곳에서 떨어져도 피해를 훨씬 덜 받아요.',
    s:() => ground() + sp('steve', 40, 16, 34, 'fallslow') + sp('boots', 43, 42, 8, 'fallslow') + fx('🪶', 30, 10, 7, 'feather') + fx('🪶', 58, 4, 6, 'feather', 'animation-delay:-1s') + fx('🪶', 22, 2, 5, 'feather', 'animation-delay:-1.8s')},
  {n:'Thorns', g:'armor', ko:'나를 때린 몹도 가시에 찔려서 같이 다쳐요.',
    s:() => ground() + STEVE(14) + sp('cactus', 24, 22, 14, 'spike') + ZOMB(48) + fx('💢', 64, 8, 9, 'spike')},
  {n:'Respiration', g:'armor', ko:'투구에 붙여요. 물속에서 숨을 훨씬 오래 참을 수 있어요.',
    s:() => water() + ground('stone') + STEVE(40) + sp('helmet', 41, 10, 10) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => fx('🫧', 6 + i * 7, 2, 5, '', 'position:absolute')).join('') + fx('🫧', 47, 10, 5, 'rise') + fx('🫧', 52, 12, 4, 'rise', 'animation-delay:-1s')},
  {n:'Aqua Affinity', g:'armor', ko:'투구에 붙여요. 물속에서도 땅 위처럼 빠르게 블록을 캐요.',
    s:() => water() + ground('stone') + STEVE(20) + sp('helmet', 21, 10, 10) + sp('pick', 40, 22, 14, 'swingfast') + sp('stone', 56, 30, 20, 'breakq') + fx('🫧', 30, 14, 5, 'rise')},
  {n:'Depth Strider', g:'armor', ko:'신발에 붙여요. 물속에서 빠르게 걸어 다녀요.',
    s:() => water() + ground('stone') + sp('steve', 0, 16, 34, 'run', '--dx:80cqw;animation-duration:1.3s') + fx('💨', 0, 30, 8, 'run', '--dx:76cqw;animation-duration:1.3s;animation-delay:.05s')},
  {n:'Frost Walker', g:'armor', ko:'신발에 붙여요. 물 위를 걸으면 발밑의 물이 얼음으로 바뀌어요.',
    s:() => box(0, 50, 100, 12.5, 'water') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => sp('ice', i * 12.5, 50, 12.5, 'icet', `animation-delay:${i * .32}s`)).join('') + sp('steve', 0, 16, 34, 'walk', '--dx:84cqw')},
  {n:'Soul Speed', g:'armor', ko:'신발에 붙여요. 영혼 모래 위에서 아주 빠르게 달려요.',
    s:() => ground('soul') + sp('steve', 0, 16, 34, 'run', '--dx:80cqw;animation-duration:1.2s') + fx('👻', 20, 38, 6, 'rise') + fx('👻', 60, 40, 5, 'rise', 'animation-delay:-.8s')},
  {n:'Swift Sneak', g:'armor', ko:'바지에 붙여요. 웅크리고(살금살금) 걸을 때도 빠르게 움직여요.',
    s:() => ground() + sp('steve', 0, 24, 26, 'run', '--dx:80cqw;animation-duration:1.4s') + fx('🤫', 70, 6, 9)},
  // ⚔️ 검
  {n:'Sharpness', g:'sword', ko:'검이나 도끼에 붙여요. 모든 몹에게 더 큰 피해를 줘요.',
    s:() => ground() + STEVE(14) + sp('sword', 28, 18, 16, 'swing') + sp('zombie', 50, 16, 34, 'hurt') + fx('-9', 64, 4, 10, 'dmg')},
  {n:'Smite', g:'sword', ko:'좀비·스켈레톤 같은 언데드(죽지 않는) 몹에게 훨씬 센 피해를 줘요.',
    s:() => ground() + STEVE(6) + sp('sword', 20, 18, 16, 'swing') + sp('zombie', 40, 16, 34, 'hurt') + sp('skeleton', 64, 16, 34, 'hurt') + fx('✨', 46, 4, 9, 'flash') + fx('✨', 70, 4, 9, 'flash')},
  {n:'Bane of Arthropods', g:'sword', ko:'거미·벌·좀벌레 같은 벌레 몹에게 센 피해를 주고 느리게 만들어요.',
    s:() => ground() + STEVE(10) + sp('sword', 24, 18, 16, 'swing') + sp('spider', 46, 34, 16, 'hurt slowed') + fx('🐢', 66, 12, 9, 'flash')},
  {n:'Knockback', g:'sword', ko:'때린 몹이 멀리 뒤로 밀려나요.',
    s:() => ground() + STEVE(10) + sp('sword', 24, 18, 16, 'swing') + sp('zombie', 40, 16, 34, 'kb')},
  {n:'Fire Aspect', g:'sword', ko:'때린 몹에게 불이 붙어요.',
    s:() => ground() + STEVE(10) + sp('sword', 24, 18, 16, 'swing') + sp('zombie', 46, 16, 34, 'hurt') + sp('fire', 44, 18, 30, 'burnon')},
  {n:'Looting', g:'sword', ko:'몹을 잡으면 떨어지는 물건(전리품)이 더 많아져요.',
    s:() => ground() + STEVE(10) + sp('sword', 24, 18, 16, 'swing') + sp('zombie', 50, 16, 34, 'die') + [-24, -14, -4, 6, 16, 26].map((dx, i) => sp('flesh', 58, 30, 12, 'loot', `--dx:${dx}cqw;--dy:-${14 + (i % 3) * 5}cqw;animation-delay:${i * .06}s`)).join('') + fx('× 6', 78, 4, 9, 'flash2')},
  {n:'Sweeping Edge', g:'sword', ko:'검을 휘두르면 옆에 있는 몹들까지 한꺼번에 맞아요.',
    s:() => ground() + STEVE(4) + sp('sword', 18, 18, 16, 'swing') + fx('〰️', 30, 18, 22, 'sweep') + sp('zombie', 38, 16, 34, 'hurt') + sp('zombie', 56, 16, 34, 'hurt') + sp('zombie', 74, 16, 34, 'hurt')},
  // ⛏️ 도구
  {n:'Efficiency', g:'tool', ko:'곡괭이·도끼·삽에 붙여요. 블록을 훨씬 빨리 캐요.',
    s:() => ground() + STEVE(4) + sp('pick', 22, 20, 14, 'swingfast') + [0, 1, 2].map(i => sp('stone', 38 + i * 18, 30, 20, 'breakseq', `animation-delay:${i * .35}s`)).join('')},
  {n:'Silk Touch', g:'tool', ko:'광석을 캐면 광물이 아니라 그 블록 그대로 얻어요.',
    s:() => ground() + STEVE(8) + sp('pick', 26, 20, 14, 'swing') + sp('ore', 46, 30, 20, 'breakq') + sp('ore', 50, 30, 12, 'loot', '--dx:6cqw;--dy:-16cqw')},
  {n:'Fortune', g:'tool', ko:'광석을 캐면 다이아몬드 같은 광물이 더 많이 나와요.',
    s:() => ground() + STEVE(8) + sp('pick', 26, 20, 14, 'swing') + sp('ore', 46, 30, 20, 'breakq') + [-20, -10, 2, 14, 24].map((dx, i) => sp('diamond', 52, 30, 11, 'loot', `--dx:${dx}cqw;--dy:-${14 + (i % 3) * 5}cqw;animation-delay:${i * .06}s`)).join('') + fx('× 5', 78, 4, 9, 'flash2')},
  {n:'Unbreaking', g:'tool', ko:'도구·무기·갑옷이 천천히 닳아서 오래 써요.',
    s:() => ground() + STEVE(8) + sp('pick', 26, 20, 14, 'swingfast') + sp('stone', 46, 30, 20, 'breakq') + bar(60, 8, 32, 'slowbar') + fx('🛡️', 70, 14, 8)},
  {n:'Mending', g:'tool', ko:'경험치 구슬을 먹으면 닳은 도구가 다시 고쳐져요.',
    s:() => ground() + sp('pick', 40, 14, 22, '') + bar(34, 40, 34, 'fillbar') + [[-30, 10], [30, 12], [-20, -10], [24, -8]].map(([dx, dy], i) => sp('xp', 48, 22, 7, 'toitem', `--dx:${dx}cqw;--dy:${dy}cqw;animation-delay:${i * .25}s`)).join('')},
  // 🏹 활
  {n:'Power', g:'bow', ko:'활에 붙여요. 화살이 더 큰 피해를 줘요.',
    s:() => ground() + STEVE(4) + sp('bow', 20, 20, 16) + sp('arrow', 30, 24, 8, 'shoot', '--dx:36cqw;rotate:45deg') + sp('zombie', 68, 16, 34, 'hurt') + fx('-10', 80, 4, 10, 'dmg')},
  {n:'Punch', g:'bow', ko:'화살에 맞은 몹이 멀리 뒤로 밀려나요.',
    s:() => ground() + STEVE(4) + sp('bow', 20, 20, 16) + sp('arrow', 30, 24, 8, 'shoot', '--dx:24cqw;rotate:45deg') + sp('zombie', 54, 16, 34, 'kb')},
  {n:'Flame', g:'bow', ko:'불붙은 화살을 쏴서 맞은 몹에게 불이 붙어요.',
    s:() => ground() + STEVE(4) + sp('bow', 20, 20, 16) + sp('arrow', 30, 24, 8, 'shoot', '--dx:34cqw;rotate:45deg') + sp('fire', 30, 18, 10, 'shoot', '--dx:34cqw') + sp('zombie', 66, 16, 34, 'hurt') + sp('fire', 64, 18, 30, 'burnon')},
  {n:'Infinity', g:'bow', ko:'화살이 1개만 있으면 줄어들지 않고 계속 쏠 수 있어요.',
    s:() => ground() + STEVE(4) + sp('bow', 20, 20, 16) + [0, 1, 2].map(i => sp('arrow', 30, 24, 8, 'shoot', `--dx:56cqw;rotate:45deg;animation-delay:${-i * .85}s`)).join('') + sp('arrow', 74, 6, 9) + fx('× 1', 84, 7, 7) + fx('∞', 82, 18, 12)},
  // 🎯 쇠뇌
  {n:'Multishot', g:'crossbow', ko:'쇠뇌에 붙여요. 화살이 한 번에 3개씩 나가요.',
    s:() => ground() + STEVE(4) + sp('xbow', 20, 22, 14) + [-12, 0, 12].map(dy => sp('arrow', 32, 26, 8, 'shoot3', `--dx:56cqw;--dy:${dy}cqw;rotate:45deg`)).join('')},
  {n:'Piercing', g:'crossbow', ko:'화살이 몹을 뚫고 지나가서 뒤에 있는 몹도 맞아요.',
    s:() => ground() + STEVE(4) + sp('xbow', 20, 22, 14) + sp('zombie', 44, 16, 34, 'hurt') + sp('zombie', 66, 16, 34, 'hurt2') + sp('arrow', 32, 26, 8, 'pierce', '--dx:62cqw;rotate:45deg')},
  {n:'Quick Charge', g:'crossbow', ko:'쇠뇌를 장전하는 시간이 짧아져서 빨리빨리 쏴요.',
    s:() => ground() + STEVE(4) + sp('xbow', 20, 22, 14) + bar(14, 8, 26, 'chargebar') + [0, 1].map(i => sp('arrow', 32, 26, 8, 'shootfast', `--dx:56cqw;rotate:45deg;animation-delay:${-i * .65}s`)).join('') + fx('⚡', 44, 4, 9)},
  // 🔱 삼지창
  {n:'Loyalty', g:'trident', ko:'던진 삼지창이 다시 내 손으로 돌아와요.',
    s:() => ground() + STEVE(4) + sp('trident', 20, 18, 18, 'boomer', 'rotate:45deg')},
  {n:'Riptide', g:'trident', ko:'물속이나 비 올 때 삼지창을 던지면 내가 같이 날아가요.',
    s:() => water(36) + fx('🌧️', 10, 0, 10) + fx('🌧️', 60, 0, 10) + sp('steve', 4, 16, 34, 'launch') + sp('trident', 16, 18, 18, 'launch', 'rotate:45deg')},
  {n:'Channeling', g:'trident', ko:'비 오는 날 삼지창을 맞히면 그 자리에 번개가 쳐요.',
    s:() => box(0, 0, 100, 62.5, 'storm') + ground() + STEVE(4) + sp('trident', 20, 18, 18, 'shoot', '--dx:38cqw;rotate:45deg') + sp('zombie', 64, 16, 34, 'hurt') + fx('⚡', 62, -4, 34, 'strike')},
  {n:'Impaling', g:'trident', ko:'물에 사는 몹(물고기·드라운드 등)에게 더 큰 피해를 줘요.',
    s:() => water() + ground('stone') + STEVE(4) + sp('trident', 20, 18, 18, 'shoot', '--dx:30cqw;rotate:45deg') + sp('drowned', 58, 16, 34, 'hurt') + sp('cod', 80, 30, 10, 'hurt') + fx('-8', 66, 4, 10, 'dmg')},
  // 🎣 낚싯대
  {n:'Luck of the Sea', g:'fishing', ko:'낚시할 때 이름표·안장·인챈트 책 같은 보물이 더 잘 걸려요.',
    s:() => box(0, 34, 100, 28.5, 'water') + sp('grass', 0, 34, 14) + sp('steve', 0, 0, 34) + sp('rod', 12, 6, 18) + [['book', 0], ['nametag', -.8], ['saddle', -1.6]].map(([k, d]) => sp(k, 60, 40, 10, 'reel', `--dx:-44cqw;--dy:-30cqw;animation-delay:${d}s`)).join('')},
  {n:'Lure', g:'fishing', ko:'물고기가 더 빨리 미끼를 물어요.',
    s:() => box(0, 34, 100, 28.5, 'water') + sp('grass', 0, 34, 14) + sp('steve', 0, 0, 34) + sp('rod', 12, 6, 18) + fx('🔴', 62, 32, 4, 'bob') + fx('❗', 60, 18, 9, 'flash') + sp('cod', 60, 40, 10, 'reel', '--dx:-44cqw;--dy:-30cqw')},
  // 🔨 철퇴
  {n:'Density', g:'mace', ko:'철퇴에 붙여요. 높은 곳에서 떨어지며 내려치면 피해가 아주 커져요.',
    s:() => ground() + sp('steve', 20, 16, 34, 'dropdown') + sp('mace', 34, 20, 14, 'dropdown') + sp('zombie', 50, 16, 34, 'hurt') + fx('💥', 40, 26, 20, 'flash') + fx('-20', 62, 4, 10, 'dmg')},
  {n:'Breach', g:'mace', ko:'철퇴로 때리면 몹이 입은 갑옷의 방어력이 잘 통하지 않아요.',
    s:() => ground() + STEVE(10) + sp('mace', 26, 20, 14, 'swing') + sp('zombie', 48, 16, 34, 'hurt') + sp('ironhelm', 52, 10, 10, 'shatter', '--dx:10cqw;--dy:-6cqw')},
  {n:'Wind Burst', g:'mace', ko:'철퇴로 내려치면 바람이 터지면서 내가 높이 튀어 올라요.',
    s:() => ground() + sp('steve', 30, 16, 34, 'jumphi') + sp('mace', 44, 20, 14, 'jumphi') + sp('zombie', 56, 16, 34, 'hurt') + fx('🌪️', 36, 38, 14, 'flash')},
  // 💀 저주
  {n:'Curse of Binding', g:'curse', ko:'저주예요. 한 번 입으면 죽기 전까지 그 갑옷을 벗을 수 없어요.',
    s:() => ground() + STEVE(40) + sp('helmet', 41, 10, 10, 'tug') + fx('🔒', 54, 6, 10, 'blink') + fx('✋', 30, 4, 10, 'tug')},
  {n:'Curse of Vanishing', g:'curse', ko:'저주예요. 내가 죽으면 이 물건은 떨어지지 않고 사라져 버려요.',
    s:() => ground() + sp('steve', 30, 16, 34, 'die') + sp('sword', 54, 30, 14, 'vanish') + fx('💀', 34, 4, 10, 'flash')}
];
const EGROUPS = {armor:'🛡️', sword:'⚔️', tool:'⛏️', bow:'🏹', crossbow:'🎯', trident:'🔱', fishing:'🎣', mace:'🔨', curse:'💀'};
/* 인챈트마다 붙일 수 있는 최대 레벨 (Java 에디션 기준) */
const EMAX = {
  'Protection':4, 'Fire Protection':4, 'Blast Protection':4, 'Projectile Protection':4, 'Feather Falling':4, 'Thorns':3,
  'Respiration':3, 'Aqua Affinity':1, 'Depth Strider':3, 'Frost Walker':2, 'Soul Speed':3, 'Swift Sneak':3,
  'Sharpness':5, 'Smite':5, 'Bane of Arthropods':5, 'Knockback':2, 'Fire Aspect':2, 'Looting':3, 'Sweeping Edge':3,
  'Efficiency':5, 'Silk Touch':1, 'Fortune':3, 'Unbreaking':3, 'Mending':1,
  'Power':5, 'Punch':2, 'Flame':1, 'Infinity':1, 'Multishot':1, 'Piercing':4, 'Quick Charge':3,
  'Loyalty':3, 'Riptide':3, 'Channeling':1, 'Impaling':5, 'Luck of the Sea':3, 'Lure':3,
  'Density':5, 'Breach':4, 'Wind Burst':3, 'Curse of Binding':1, 'Curse of Vanishing':1
};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
const emax = e => `<span class="emax" title="최대 ${EMAX[e.n]}레벨">max ${ROMAN[EMAX[e.n]] || '?'}</span>`;
const EID = n => 'e_' + n.toLowerCase().replace(/ /g, '_');
const stage = e => `<div class="stg">${e.s()}</div>`;
const qmark = e => `<span class="qm" tabindex="0" data-ko="${e.ko}">?</span>`;

/* ? 칸: 마우스를 올리거나 누르면 한글 설명 (이름은 말하지 않음) */
document.addEventListener('click', ev => {
  const q = ev.target.closest('.qm');
  document.querySelectorAll('.qm.open').forEach(x => { if (x !== q) x.classList.remove('open'); });
  if (q) { ev.stopPropagation(); ev.preventDefault(); q.classList.toggle('open'); }
}, true);

/* ---- 배우기 ---- */
let eGroup = 'armor';
async function enchLearn(){
  if (!Object.keys(SIMG).length) await loadSprites();
  learnStop();
  const list = ENCH.filter(e => e.g === eGroup);
  list.forEach(e => load(EID(e.n)));
  $('learnBox').innerHTML = `
    <div class="lhead"><b>✨ Enchant</b><button class="mc" id="allBtn">🔊 All</button><button class="mc green" id="eQuizBtn">▶ Quiz</button></div>
    <div class="lcats">${Object.entries(EGROUPS).map(([g, ic]) => `<button class="lcat${g === eGroup ? ' on' : ''}" data-g="${g}">${ic} ${g}</button>`).join('')}</div>
    <div class="egrid" id="lgrid">${list.map((e, i) => `<div class="ecard" data-i="${i}">${stage(e)}<div class="ename"><span>${e.n}</span>${qmark(e)}</div><div class="emaxrow">${emax(e)}</div></div>`).join('')}</div>`;
  const cards = [...$('lgrid').children];
  const hl = i => cards.forEach((c, j) => c.classList.toggle('on', j === i));
  $('lgrid').onclick = ev => { if (ev.target.closest('.qm')) return; const c = ev.target.closest('.ecard'); if (!c) return; learnTok = null; const i = +c.dataset.i; hl(i); play([EID(list[i].n)]); };
  $('allBtn').onclick = async () => {
    const tok = learnTok = {};
    for (let i = 0; i < list.length; i++) {
      if (learnTok !== tok) return;
      hl(i); cards[i].scrollIntoView({block:'nearest', behavior:'smooth'});
      await play([EID(list[i].n)]); await sleep(900);
    }
    if (learnTok === tok) hl(-1);
  };
  $('learnBox').querySelector('.lcats').onclick = ev => { const b = ev.target.closest('[data-g]'); if (b) { eGroup = b.dataset.g; sfx.tap(); enchLearn(); } };
  $('eQuizBtn').onclick = () => { sfx.tap(); enchStart(); };
  show('learn');
}

/* ---- 문제 ----
   Lv1 이름(글자+소리) → 장면 3개 중 고르기
   Lv2 이름(글자, 🔊는 누를 때만) → 장면 4개 중 고르기
   Lv3 장면 → 이름 4개(글자) 중 고르기
   Lv4 장면 → 같은 종류 이름 4개 중 고르기 */
const E_ST = [{pick:'scene', n:3, sound:true}, {pick:'scene', n:4, btn:true}, {pick:'name', n:4}, {pick:'name', n:4, same:true}];
STG.enchant = E_ST;
LV.enchant = LV.enchant || {max:1}; LV.enchant.max = Math.min(E_ST.length, LV.enchant.max || 1); LV.enchant.cur = LV.enchant.max;
let EQ = [], eqi = 0, eres = [], ecur = null;
async function enchStart(){
  if (!Object.keys(SIMG).length) await loadSprites();
  learnStop(); ctx();
  M = {id:'enchant', ic:'✨', name:'Enchant'}; S = E_ST[LV.enchant.cur - 1];
  EQ = shuffle(ENCH.slice()).slice(0, ROUND); eqi = 0; eres = [];
  EQ.forEach(e => load(EID(e.n)));
  Q = EQ; qi = 0; res = eres;
  show('play'); enchNext();
}
function enchNext(){
  clearLater();
  if (eqi >= EQ.length) { qi = Q.length; return finish(); }
  qi = eqi; const e = EQ[eqi];
  ecur = cur = {x:e, miss:0, done:false}; dots();
  const pool = ENCH.filter(o => o !== e && (!S.same || o.g === e.g));
  let others = shuffle(pool).slice(0, S.n - 1);
  if (others.length < S.n - 1) others = others.concat(shuffle(ENCH.filter(o => o !== e && !others.includes(o))).slice(0, S.n - 1 - others.length));
  ecur.opts = shuffle([e, ...others]);
  const lvTag = `<div class="stage">✨ Lv ${LV.enchant.cur}</div>`;
  if (S.pick === 'scene') {
    $('card').innerHTML = `${lvTag}<div class="prompt"><div class="ebig">${e.n}</div>${emax(e)}${S.sound || S.btn ? '<button class="say small" id="sayBtn">🔊</button>' : ''}</div>
      <div class="eopts n${S.n}">${ecur.opts.map((o, i) => `<button class="eopt" data-i="${i}">${stage(o)}</button>`).join('')}</div>`;
    if (S.sound || S.btn) $('sayBtn').onclick = () => play([EID(e.n)]);
    if (S.sound) play([EID(e.n)]);
  } else {
    $('card').innerHTML = `${lvTag}<div class="ewatch">${stage(e)}${qmark(e)}</div>
      <div class="enames">${ecur.opts.map((o, i) => `<button class="mc ename-btn" data-i="${i}">${o.n}</button>`).join('')}</div>`;
  }
  $('card').querySelectorAll('[data-i]').forEach(b => b.onclick = ev => { if (!ev.target.closest('.qm')) enchChoose(+b.dataset.i, b); });
}
async function enchChoose(i, b){
  if (ecur.done) return;
  const o = ecur.opts[i], e = ecur.x;
  if (o !== e) {
    ecur.miss++; b.classList.add('wrong', 'shake'); b.disabled = true; sfx.no();
    later(() => play(S.pick === 'name' ? [EID(o.n), 'try'] : ['try']), 200);
    return;
  }
  ecur.done = true; b.classList.add('right', 'pop'); eres[eqi] = ecur.miss ? .5 : 1; res = eres; dots(); sfx.ok();
  if (window.Players) Players.log('block-words', {kind:'quiz', mode:'enchant', q:ecur.x.n || ecur.x.name || ecur.x.w || '', ok:!ecur.miss});
  const my = ecur; await sleep(250);
  await play([pick(CHEER), EID(e.n)]);
  await sleep(500);
  if (ecur !== my || !$('play').classList.contains('on')) return;
  eqi++; enchNext();
}

loadSprites().then(() => { if ($('menu').classList.contains('on')) renderMenu(); });
renderMenu();
