// 3D 교회 모형. 방과 벽의 위치는 clean.json의 places, walls(미터 단위)를 고치면 바뀐다.
const House = (() => {
  const box = document.querySelector('#stage'), none = { show() {} };
  const fail = () => { box.className = 'off'; document.querySelector('#wrap').classList.add('no3d'); return none; };
  if (!window.THREE) return fail();
  let R; try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return fail(); }
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  box.prepend(R.domElement);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcdbfa8, .75));
  const sun = new THREE.DirectionalLight(0xfff3dd, .7); sun.position.set(0, 14, 9); sun.target.position.set(8, 0, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 30 }); scene.add(sun, sun.target);

  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const M = (h, o = {}) => new THREE.MeshLambertMaterial({ color: C(h), ...o });
  const m = { wall: M('#F4EFE4'), wood: M('#B98A5E'), dark: M('#6B4A32'), seat: M('#8A9A86'), white: M('#FFFFFF'), metal: M('#8C9196'), red: M('#C4553F'), blue: M('#3F7FA6'), green: M('#1F6B5C'), yellow: M('#E8B93E'), bag: M('#DDE3E6'),
    glass: M('#8CC4D6', { transparent: true, opacity: .42, depthWrite: false }) };
  const mesh = (g, mat, x, y, z, p = scene) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = mat !== m.glass; o.receiveShadow = true; p.add(o); return o; };
  const bx = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
  const cy = (a, b, h, mat, x, y, z, p) => mesh(new THREE.CylinderGeometry(a, b, h, 20), mat, x, y, z, p);

  const P = Object.fromEntries(D.places.map(p => [p.id, p])), floors = {}, pads = [], chairs = {}, tables = {};
  const seg = ([a, b, c, d], h, t, mat) => bx(Math.abs(c - a) + t, h, Math.abs(d - b) + t, mat, (a + c) / 2, h / 2, (b + d) / 2);
  D.walls.forEach(w => seg(w, .95, .12, m.wall));
  D.places.forEach(p => {
    if (p.w) { const f = bx(p.w, .1, p.d, M('#E2CFAE'), p.x + p.w / 2, -.05, p.z + p.d / 2); f.userData.id = p.id; floors[p.id] = f;
      (p.extra || []).forEach(([x, z, w, d]) => { const e = bx(w, .1, d, f.material, x + w / 2, -.05, z + d / 2); e.userData.id = p.id; pads.push(e); }); } // ㄱ자 방의 나머지 바닥
    if (p.glass) { seg(p.glass, 1.5, .05, m.glass); const [a, b, c, d] = p.glass; [[a, b], [c, d]].forEach(q => bx(.09, 1.54, .09, m.metal, q[0], .77, q[1])); bx(Math.abs(c - a) + .09, .07, Math.abs(d - b) + .09, m.metal, (a + c) / 2, 1.52, (b + d) / 2); }
  });

  function chair(id, x, z, ry) {
    const g = new THREE.Group(); bx(.42, .07, .42, m.seat, 0, .4, 0, g); bx(.42, .42, .06, m.seat, 0, .66, .2, g);
    [-.17, .17].forEach(a => [-.17, .17].forEach(b => bx(.04, .38, .04, m.metal, a, .19, b, g)));
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    (chairs[id] ||= []).push({ g, x, z, ry, dx: Math.sin(x * 9 + z * 5) * .2, dz: Math.cos(x * 7 + z * 11) * .17, dr: Math.sin(x * 13 + z * 3) * .6 });
  }
  const table = (id, x, z, w, d, top = m.wood) => { bx(w, .07, d, top, x, .68, z); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(.06, .65, .06, m.dark, x + a * (w / 2 - .1), .32, z + b * (d / 2 - .1)))); (tables[id] ||= []).push({ x, z, w, d }); };
  const PI = Math.PI, ways = {}, mids = {}; // ways: 바닥을 안쪽에서 문 쪽으로 닦는 길, mids: 가운데만 닦는 나쁜 예
  const zig = (rows, a, b, f) => rows.flatMap((r, i) => i % 2 ? [f(b, r), f(a, r)] : [f(a, r), f(b, r)]), xz = (a, b) => [a, b];
  { // 예배실: 강단이 카메라 쪽(z가 큰 쪽)에 있고, 의자도 그쪽을 본다
    bx(4, .16, .75, m.wood, 2.9, .08, 5.95); bx(.6, .8, .35, m.dark, 2.9, .56, 5.9);
    bx(.09, 1, .07, m.dark, 2.9, 1.25, 6.38); bx(.55, .09, .07, m.dark, 2.9, 1.45, 6.38);
    [2.2, 3.1, 4, 4.9].forEach(z => [.9, 1.5, 2.1, 3.3, 3.9, 4.5].forEach(x => chair('worship', x, z, PI)));
    bx(.45, .07, 2.9, m.wood, 6.1, .68, 4.3); [2.95, 5.65].forEach(z => bx(.4, .65, .06, m.dark, 6.1, .32, z)); // 벽 쪽 긴 책상
    bx(3.2, .07, .4, m.wood, 7.1, .95, .35); [5.6, 8.6].forEach(x => bx(.06, .92, .35, m.dark, x, .46, .35)); [6.1, 7.1, 8.1].forEach(x => { cy(.17, .17, .06, m.wood, x, .62, .78); cy(.05, .12, .6, m.dark, x, .3, .78); }); // 창가 높은 책상
    [.25, .65].forEach(x => bx(.3, 1.35, .07, M('#D8CBB8'), x, .68, 1.5)); // 청소기가 있는 커튼 자리
    ways.worship = zig([5.3, 4.45, 3.55, 2.65, 1.75], .45, 5.55, xz).concat([[5.2, 1.2], [9.1, 1.2], [9.1, 2.1], [6.8, 2.1]]); mids.worship = zig([4.45, 3.55, 2.65], 1.6, 3.8, xz);
  }
  { // 소그룹실: 흰 긴 책상
    const x = 12.3, z = 1.3; table('small', x, z, 3.4, .8, m.white); [-1.2, -.4, .4, 1.2].forEach(a => { chair('small', x + a, z - .66, PI); chair('small', x + a, z + .66, 0); });
    bx(.28, .1, .3, m.dark, 14.7, .05, .35); cy(.04, .05, .9, m.dark, 14.7, .5, .35); // 검은 바닥 청소기
    ways.small = zig([.35, 2.25], 9.9, 14.6, xz); mids.small = [[10.9, 2.25], [13.4, 2.25]];
  }
  { // 카페와 주방
    table('cafe', 7.7, 4.5, .8, 2.4); [3.7, 4.5, 5.3].forEach(z => { chair('cafe', 7.08, z, -PI / 2); chair('cafe', 8.32, z, PI / 2); });
    table('cafe', 10.3, 4.8, .8, .8, m.white); chair('cafe', 10.3, 4.18, PI); chair('cafe', 10.3, 5.42, 0);
    table('cafe', 13, 3.4, .8, .6, m.white); chair('cafe', 12.38, 3.4, -PI / 2); chair('cafe', 13.62, 3.4, PI / 2);
    bx(.5, .85, 2, m.white, 11.85, .42, 5.35); bx(2.4, .85, .5, m.white, 12.8, .42, 4.6); bx(.4, .42, .7, m.metal, 11.85, 1.06, 5.5); bx(.26, .05, .3, m.yellow, 11.85, 1.3, 5.5);
    ways.cafe = [[11.2, 5.9], [11.2, 3.95], [14.5, 3.95], [14.5, 2.9], [6.8, 2.9], [9.1, 2.9], [9.1, 6], [6.8, 6], [9.95, 6]]; mids.cafe = [[9.1, 3.2], [9.1, 5.6], [11.2, 5.6], [11.2, 3.95]];
  }
  { // 베란다: 뒷문(열린 모습)과 청소 도구
    const door = bx(.05, 1.3, .85, m.glass, 15.38, .65, 6.14); door.rotation.y = PI / 2.3; bx(.08, 1.34, .06, m.dark, 15, .67, 5.2); bx(.08, 1.34, .06, m.dark, 15, .67, 6.1); bx(.08, .06, .96, m.dark, 15, 1.34, 5.65);
    bx(.5, 1, .45, M('#3F8C92'), 15.35, .5, 2.95); cy(.17, .13, .28, m.blue, 15.35, .14, 3.6); cy(.17, .13, .28, m.yellow, 15.35, .14, 4.05);
    bx(.04, 1.1, .04, m.white, 16.1, .55, 3.1); bx(.04, 1.1, .04, m.white, 16.1, .55, 3.8); bx(.04, .04, .74, m.white, 16.1, 1.1, 3.45); [3.3, 3.55].forEach(z => bx(.05, .34, .16, M('#E58FB5'), 16.1, .92, z));
    bx(.2, .06, .4, m.blue, 15.25, .03, 4.7); cy(.025, .025, 1.25, m.wood, 15.17, .66, 4.7).rotation.z = .09;
  }
  { // 자모실: 창가 긴 의자와 매트
    bx(3.6, .3, .35, m.seat, 2.6, .15, .25); bx(1.7, .04, .7, m.yellow, 2.2, .02, .9); [['red', 1.8, .8], ['blue', 2.2, 1.05], ['green', 2.6, .75]].forEach(([c, x, z]) => bx(.2, .2, .2, m[c], x, .14, z));
  }
  [7.45, 8.3].forEach(x => { [.12, .36, .6].forEach(y => bx(.75, .03, .28, m.wood, x, y, 8)); [-.38, .38].forEach(a => bx(.03, .66, .28, m.wood, x + a, .33, 8)); }); // 신발장
  const wc = P.wc, bowl = [], bins = [];
  [0, 1].forEach(i => { // 화장실 두 칸
    const x = wc.x + wc.w / 2 * (i + 1) - .75, Z = wc.z + 1.1; bx(.22, .5, .5, m.white, x + .5, .55, Z); cy(.25, .16, .4, m.white, x + .12, .2, Z);
    const ring = mesh(new THREE.TorusGeometry(.21, .05, 10, 28), m.white, x + .12, .42, Z); ring.rotation.x = PI / 2; const w = cy(.17, .17, .02, m.blue, x + .12, .41, Z); w.castShadow = false; bowl.push([x + .12, Z]);
    cy(.14, .11, .32, m.green, x + .35, .16, Z - .52); bins.push([x + .35, Z - .52]);
  });
  { const A = [[4.9, 9.95], [3.05, 9.95], [3.05, 9.3], [4.2, 9.3], [3.05, 8.6], [4.6, 8.6], [3.95, 8.6], [3.95, 7.8]]; ways.wc = A.concat([[6.7, 7.8], [6.7, 8.6]], A.map(([x, z]) => [x + wc.w / 2, z])); }

  // 도구
  const tool = {}, T = (k, f) => { const g = new THREE.Group(); f(g); g.visible = false; if (k === 'vacuum' || k === 'mop') g.scale.setScalar(1.35); scene.add(g); tool[k] = g; };
  const stick = (g, mat, l) => { const s = cy(.03, .03, l, mat, 0, l / 2 * .86, l / 2 * .5, g); s.rotation.x = PI / 6; };
  T('vacuum', g => { bx(.5, .1, .24, m.red, 0, .06, 0, g); stick(g, m.metal, 1.4); cy(.1, .1, .4, m.red, 0, .72, .42, g).rotation.x = PI / 6; });
  T('mop', g => { bx(.56, .07, .22, m.blue, 0, .04, 0, g); stick(g, m.wood, 1.4); });
  T('cloth', g => bx(.3, .05, .22, m.yellow, 0, 0, 0, g));
  T('brush', g => { mesh(new THREE.SphereGeometry(.08, 14, 10), m.blue, 0, 0, 0, g); cy(.022, .022, .75, m.blue, 0, .38, 0, g); });
  T('bag', g => { mesh(new THREE.SphereGeometry(.15, 16, 12), m.bag, 0, 0, 0, g).scale.y = 1.2; cy(.07, .02, .1, m.bag, 0, .2, 0, g); });

  // 걸레 빨기와 도구 정리에만 나오는 물건
  const X = {}, hx = P.hall.x + P.hall.w / 2, hz = P.hall.z + 1.6, U = new THREE.BoxGeometry(1, 1, 1);
  const XT = (k, f) => { const g = new THREE.Group(); f(g); g.visible = false; scene.add(g); X[k] = g; };
  XT('bucket', g => { const o = mesh(new THREE.CylinderGeometry(.27, .2, .36, 28, 1, true), M('#3F7FA6', { side: THREE.DoubleSide }), 0, .18, 0, g); o.receiveShadow = false; cy(.23, .2, .2, M('#A9D6E5'), 0, .11, 0, g); g.position.set(hx, 0, hz); });
  XT('rack', g => { [-.7, .7].forEach(x => bx(.05, 1.15, .05, m.wood, x, .57, 0, g)); bx(1.45, .05, .05, m.wood, 0, 1.13, 0, g); g.position.set(hx, 0, hz - .75); });
  XT('rope', g => { for (let i = 0; i < 9; i++) bx(.085, .1, .055, m.yellow, (i - 4) * .08, 0, 0, g); });
  XT('drops', g => { for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(.022, 8, 6), m.blue, 0, 0, 0, g); });
  XT('puddle', g => { cy(1, 1, .012, M('#7FBAD0'), 0, .012, 0, g).castShadow = false; });
  XT('towels', g => { for (let i = 0; i < 3; i++) mesh(U, [m.yellow, m.white, m.green][i], 0, 0, 0, g); });
  XT('bottles', g => { [m.red, m.green].forEach((c, i) => { const b = new THREE.Group(); cy(.07, .08, .26, c, 0, 0, 0, b); cy(.03, .04, .08, m.white, 0, .17, 0, b); b.rotation.x = i ? -2 : 2; g.add(b); }); });
  XT('gas', g => { for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(.1, 12, 8), M('#B7B83A', { transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0, g).castShadow = false; });
  XT('scraps', g => { for (let i = 0; i < 9; i++) bx(.07, .02, .05, m.white, 0, .02, 0, g).rotation.y = i * 1.7; });
  const on = (...k) => k.forEach(q => X[q].visible = true), part = (u, a, b) => { const v = Math.min(1, Math.max(0, (u - a) / (b - a))); return v * v * (3 - 2 * v); };
  const drip = (n, x, y, z, w, u) => X.drops.children.forEach((o, i) => { const v = (u * 9 + i * .37) % 1; o.visible = i < n; o.position.set(x + (i / 7 - .5) * w, y - v * v * (y - .03), z); });

  // 지나간 자리
  const N = 220, trail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: C('#7CC7B2'), transparent: true, opacity: .5, depthWrite: false }), N);
  trail.count = 0; trail.frustumCulled = false; scene.add(trail);
  let act = null, focus = null, t0 = 0;
  const pathOf = pts => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]))); return { pts, L, len: L[L.length - 1] }; };
  const at = (p, u) => { const s = u * p.len; let i = 1; while (i < p.L.length - 1 && p.L[i] < s) i++; const f = (s - p.L[i - 1]) / (p.L[i] - p.L[i - 1] || 1); return p.pts[i].map((v, k) => p.pts[i - 1][k] + (v - p.pts[i - 1][k]) * f); };
  function lay(path, size) { const k = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const [x, y, z] = at(path, i / (N - 1)); k.makeScale(...size).setPosition(x, y, z); trail.setMatrixAt(i, k); } trail.instanceMatrix.needsUpdate = true; }
  const sweep = (kind, path, size, sec, y = 0, turn) => { lay(path, size); const g = tool[kind]; g.visible = true; g.rotation.set(0, 0, 0); turn?.(g); return { sec, run(u) { const q = at(path, u); g.position.set(q[0], q[1] + y, q[2]); trail.count = Math.max(1, Math.ceil(u * N)); } }; };

  const motions = {
    floor(id, kind, bad) { let w = ways[id]; if (!w) return null; if (bad && kind === 'mop') w = [...w].reverse(); if (bad && kind === 'vacuum') w = mids[id] || w;
      const path = pathOf(w.map(([x, z]) => [x, .012, z])); return sweep(kind, path, [.4, .012, .4], path.len / 3.5 + 1); },
    vacuum(id, b) { return this.floor(id, 'vacuum', b); }, mop(id, b) { return this.floor(id, 'mop', b); },
    chairs(id, bad) { const L = chairs[id]; if (L && bad) return { sec: 4.5, run(u) { L.forEach((c, i) => { const k = 1 - part(u, i / L.length * .6, i / L.length * .6 + .4) * 1.9; c.g.position.set(c.x + c.dx * k, 0, c.z + c.dz * k); c.g.rotation.y = c.ry + c.dr * k; }); } }; return L && { sec: 4.5, run(u) { L.forEach((c, i) => { const s = i / L.length * .7, v = Math.min(1, Math.max(0, (u - s) / .22)), k = 1 - v * v * (3 - 2 * v); c.g.position.set(c.x + c.dx * k, Math.sin(v * PI) * .12, c.z + c.dz * k); c.g.rotation.y = c.ry + c.dr * k; }); } }; },
    glass(id, bad) { const g = P[id].glass; if (!g) return null; const [a, b, c, d] = g, side = a === c, o = .06 * (P[id].side || 1), lo = (side ? b : a) + .22, hi = (side ? d : c) - .22;
      const path = pathOf(zig(bad ? [.28, .8, 1.32] : [1.32, 1.06, .8, .54, .28], lo, hi, (v, y) => side ? [a + o, y, v] : [v, y, b + o])); return sweep('cloth', path, side ? [.01, .24, .28] : [.28, .24, .01], 7, 0, t => { t.rotation.x = PI / 2; if (side) t.rotation.z = PI / 2; }); },
    desk(id, bad) { const L = tables[id]; if (!L) return null; const rows = b => { const n = Math.max(1, Math.round((2 * b - .3) / .22)); return Array.from({ length: n }, (_, i) => n > 1 ? -b + .2 + i * (2 * b - .4) / (n - 1) : 0); }; // 테두리를 한 바퀴 돈 다음 가운데를 닦는다
      const path = pathOf(L.flatMap(t => { const a = t.w / 2 - .12, b = t.d / 2 - .12, q = (x, z) => [t.x + x, .725, t.z + z];
        return bad ? Array.from({ length: 22 }, (_, i) => q(Math.cos(i * .6) * .13, Math.sin(i * .6) * .1)) : [q(-a, -b), q(a, -b), q(a, b), q(-a, b), q(-a, -b), ...zig(rows(b), -a + .18, a - .18, q)]; })); return sweep('cloth', path, [.24, .008, .24], 3 + L.length * 2.2, .03); },
    seat(id, bad) { let L = chairs[id]; if (!L) return null; if (bad) L = L.slice(0, 1); const ox = c => c.x + Math.sin(c.ry) * .36, out = c => c.z + Math.cos(c.ry) * .36; L.forEach(c => c.g.position.set(ox(c), 0, out(c))); // 의자를 책상 밖으로 빼서 보여 준다
      const path = pathOf(L.flatMap(c => [[-.1, -.08], [.1, -.08], [.1, .08], [-.1, .08]].map(([a, b]) => [ox(c) + a, .445, out(c) + b])).concat(bad ? [0].flatMap(() => { const t = tables[id]?.[0]; return t ? zig([-.2, 0, .2].map(v => t.z + v), t.x - t.w / 2 + .15, t.x + t.w / 2 - .15, (x, z) => [x, .725, z]) : []; }) : [])); const r = sweep('cloth', path, [.1, .006, .1], bad ? 6 : L.length * 1.2, .03); return r; },
    wring(id, bad) { on('bucket', 'drops'); const c = X.towels, t = c.children[0]; c.visible = true; c.children[1].visible = c.children[2].visible = false; t.visible = true; if (bad) on('puddle');
      const S = [[.8, .8], [.4, .8], [.4, .4], [.2, .4]];
      return { sec: bad ? 6 : 10, run(u) {
        if (bad) { const v = part(u, .25, .6), x = hx + v * .62; t.scale.set(.36, .1, .3); t.position.set(x, .3 + part(u, 0, .22) * .6, hz + .1); drip(u > .12 ? 8 : 0, x, .85, hz + .1, .3, u); X.puddle.position.set(hx + .62, 0, hz + .1); const r = .01 + part(u, .55, 1) * .3; X.puddle.scale.set(r, 1, r); return; }
        const w = part(u, .22, .52); X.rope.visible = u > .22 && u < .56; t.visible = !X.rope.visible;
        if (u <= .22) { t.scale.set(.34, .12, .28); t.position.set(hx, .9 - Math.sin(u / .22 * PI) * .65, hz); drip(u > .15 ? 8 : 0, hx, .7, hz, .25, u); }
        else if (u < .56) { X.rope.position.set(hx, .85, hz); X.rope.children.forEach((o, i) => o.rotation.x = (i - 4) * w * .75); drip(Math.round(8 * (1 - w)), hx, .8, hz, .5, u); }
        else { drip(0, 0, 0, 0, 0, 0); const f = (u - .58) / .36 * 3, i = Math.min(2, Math.max(0, Math.floor(f))), k = part(f - i, .25, .9), a = S[i], b = S[i + 1]; t.scale.set(a[0] + (b[0] - a[0]) * k, .02 + (i + k) * .02, a[1] + (b[1] - a[1]) * k); t.position.set(hx, .8, hz); }
      } }; },
    tidy(id, bad) { on('bucket', 'rack', 'towels'); const g = tool.mop; g.visible = true; X.towels.children.forEach(o => o.visible = true);
      return { sec: 7, run(u) {
        X.towels.children.forEach((o, i) => { const v = part(u, i * .2, i * .2 + .2); if (bad) { o.scale.set(.2, .1, .17); o.position.set(hx + (i - 1) * .06, 1.1 - v * (.82 - i * .07), hz); } else { o.scale.set(.2 + v * .14, .1 + v * .32, .17 - v * .14); o.position.set(hx + (i - 1) * .42 * v, .32 + v * .6 + Math.sin(v * PI) * .3, hz - .72 * v); } });
        const v = part(u, .62, .9); if (bad) { g.position.set(hx - .75, .06, hz + .1); g.rotation.set(v * .98, .5, 0); } else { g.position.set(hx + .75, 0, hz + .5 - v * 1.05); g.rotation.set(-.5 * v, PI * v, 0); }
      } }; },
    toilet(id, bad) { if (bad) { on('bottles', 'gas'); const [x, z] = bowl[0]; return { sec: 5, run(u) { const v = part(u, 0, .3); X.bottles.children.forEach((b, i) => b.position.set(x, 1.25 - v * .3, z + (i ? .2 : -.2))); X.gas.children.forEach((o, i) => { const q = Math.max(0, u - .3) * 1.6 - i * .1, k = Math.max(.001, Math.min(1, q * 2)); o.scale.setScalar(k * (1 + i * .08)); o.position.set(x + Math.sin(i * 2.4) * .22 * k, .5 + Math.max(0, q) * .8, z + Math.cos(i * 1.9) * .24 * k); }); } }; }
       const g = tool.brush; g.visible = true; return { sec: 7, run(u) { const i = Math.min(bowl.length - 1, Math.floor(u * bowl.length)), v = u * bowl.length - i, a = v * PI * 10, r = .13 - v * .06; g.position.set(bowl[i][0] + Math.cos(a) * r, .47 - v * .05, bowl[i][1] + Math.sin(a) * r); g.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25 + .2); } }; },
    bin(id, bad) { const g = tool.bag; g.visible = true; if (bad) on('scraps'); return { sec: 7, run(u) { const i = Math.min(bins.length - 1, Math.floor(u * bins.length)), v = u * bins.length - i, up = Math.min(1, v / .4), out = Math.min(1, Math.max(0, (v - .4) / .5)); g.position.set(bins[i][0] - out * 2, .25 + up * .75 - out * .8, bins[i][1] + out * (wc.z - .7 - bins[i][1]));
      if (bad) X.scraps.children.forEach((o, k) => { const f = (k + 1) / 10, b = bins[i]; o.visible = out > f; o.position.set(b[0] - f * 2 + Math.sin(k * 3) * .08, .02, b[1] + f * (wc.z - .7 - b[1]) + Math.cos(k * 5) * .08); }); } }; }
  };

  // 카메라
  const V = (t, r, az, pol) => ({ t, r, az, pol }), view = V([8.2, 0, 4.9], 9, .06, .6), aim = V([8.2, 0, 4.9], 9, .06, .6); let spin = 0;
  const center = p => p.w ? [p.x + p.w / 2, .2, p.z + p.d / 2] : [(p.glass[0] + p.glass[2]) / 2, .7, (p.glass[1] + p.glass[3]) / 2];
  function show(id, motion, bad) {
    Object.values(tool).concat(Object.values(X)).forEach(g => g.visible = false); tool.mop.rotation.set(0, 0, 0); trail.material.color.copy(C(bad ? '#D9634E' : '#7CC7B2')); trail.count = 0;
    Object.values(chairs).flat().forEach(c => { c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.ry; });
    const p = P[id]; focus = p ? id : null; act = p && motions[motion] ? motions[motion](id, bad) : null; t0 = performance.now(); spin = 0;
    if (!p) Object.assign(aim, V([8.2, 0, 4.9], 9, .06, .6));
    else { let c = center(p), r = p.w ? Math.max(p.w, p.d) * .62 + .5 : 1.9, az = .35, pol = .75;
      if (motion === 'glass' && p.glass) { const g = p.glass; c = [(g[0] + g[2]) / 2, .7, (g[1] + g[3]) / 2]; r = 1.9; az = (g[0] === g[2] ? 1.05 : .3) * (p.side || 1); pol = p.side ? .8 : 1.05; }
      if (id === 'small' && motion !== 'glass') { az = .1; pol = .42; }
      if (id === 'wc' && (motion === 'toilet' || motion === 'bin')) { c = [wc.x + wc.w / 2 + .5, .3, wc.z + .8]; r = 2.6; az = -.3; pol = .7; if (bad && motion === 'toilet') { c = [bowl[0][0], .75, bowl[0][1]]; r = 1.15; pol = .95; } }
      if (id === 'hall' && (motion === 'wring' || motion === 'tidy')) { c = [hx, .55, hz - .1]; r = 1.15; az = .3; pol = .95; }
      Object.assign(aim, V(c, r, az, pol)); }
    for (const k in floors) floors[k].material.color.copy(C(!focus || k === focus ? '#E2CFAE' : '#D3CDC1'));
    labels.hidden = !!motion; document.querySelector('#hint').hidden = !!motion;
    if (still) Object.assign(view, { ...aim, t: [...aim.t] });
  }

  const labels = document.querySelector('#labels'), tags = D.places.filter(p => p.w && p.id !== 'hall' && (p.id === 'veranda' || D.steps.some(s => s.places.includes(p.id)))).concat(D.places.filter(p => p.id === 'entrance')).map(p => { const b = document.createElement('button'); b.textContent = p.name; b.dataset.room = p.id; labels.append(b); return { b, v: (p.label ? new THREE.Vector3(p.label[0], .9, p.label[1]) : new THREE.Vector3(...center(p)).setY(p.w ? .9 : 1.2)) }; });
  let W = 0, H = 0; const fit = () => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; R.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  new ResizeObserver(fit).observe(box); fit();

  let down = null, moved = 0;
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = e.clientX; moved = 0; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (down === null) return; const d = e.clientX - down; down = e.clientX; moved += Math.abs(d); spin -= d * .008; });
  box.addEventListener('pointercancel', () => down = null);
  box.addEventListener('pointerup', e => {
    if (down === null) return; down = null; if (moved > 6 || act) return;
    const b = box.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera({ x: (e.clientX - b.left) / W * 2 - 1, y: 1 - (e.clientY - b.top) / H * 2 }, cam);
    const hit = r.intersectObjects(Object.values(floors).concat(pads))[0]; if (hit) location.hash = 'room=' + hit.object.userData.id;
  });

  const v = new THREE.Vector3(); let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); if (!W || !H) return;
    const k = 1 - Math.exp(-Math.min(.1, (now - last) / 1000) * 5); last = now;
    view.t = view.t.map((a, i) => a + (aim.t[i] - a) * k); for (const q of ['r', 'pol']) view[q] += (aim[q] - view[q]) * k; view.az += (aim.az + spin - view.az) * k;
    const dist = view.r / Math.tan(16 * PI / 180) / Math.min(1, cam.aspect / 1.15) * .86;
    cam.position.set(view.t[0] + dist * Math.sin(view.pol) * Math.sin(view.az), view.t[1] + dist * Math.cos(view.pol), view.t[2] + dist * Math.sin(view.pol) * Math.cos(view.az)); cam.lookAt(...view.t);
    if (act) act.run(still ? .6 : Math.min(1, ((now - t0) / 1000 % (act.sec + 1.5)) / act.sec));
    R.render(scene, cam);
    if (!labels.hidden) tags.forEach(({ b, v: p }) => { v.copy(p).project(cam); b.style.transform = `translate(${(v.x + 1) / 2 * W}px,${(1 - v.y) / 2 * H}px) translate(-50%,-50%)`; });
  }
  requestAnimationFrame(frame);
  return { show };
})();
