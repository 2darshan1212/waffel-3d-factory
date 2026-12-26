/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the prep table
   Sandwich, fries, shake and kulfi are made here in front of the customer. A dish file
   describes its pieces and how each one arrives; this file keeps the pieces on the table
   in line with the order, and plays only what changed.
   Loaded after studio-sundae.js, before studio-engine.js. The dish files themselves
   (studio-sandwich.js, studio-fries.js, studio-shake.js, studio-kulfi.js) are fetched
   when their dish is first opened.
   ============================================================ */

/* ---------- dish files, fetched on demand ----------
   A dish: { base(THREE, root), baseKey(), plan() -> pieces, update?(dt, P), rest?(P), cam?(out, P), busy?(P), wait?(P, kind) } */
const B3_DISH = {};
const B3_DISH_FILE = { sandwich:"studio-sandwich.js", fries:"studio-fries.js", shake:"studio-shake.js", kulfi:"studio-kulfi.js" };
const b3dishJobs = {};
function b3isPrep(kind){ return !!B3_DISH_FILE[kind === undefined ? B.kind : kind]; }
function b3dish(){ return b3isPrep() ? B3_DISH[B.kind] || null : null; }
function b3dishReady(kind){ return !B3_DISH_FILE[kind] || !!B3_DISH[kind]; }
function b3dishLoad(kind){
  if (b3dishReady(kind)) return Promise.resolve();
  return b3dishJobs[kind] || (b3dishJobs[kind] = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = B3_DISH_FILE[kind]; s.async = true;
    s.onload = () => B3_DISH[kind] ? ok() : no(new Error(kind)); s.onerror = () => { delete b3dishJobs[kind]; s.remove(); no(new Error(kind)); };
    document.head.appendChild(s);
  }));
}

/* ---------- height map ----------
   What toppings, seasoning and sauce rest on: the real surface of the food, seen from straight above. */
function b3heightMap(THREE, root, x0, x1, z0, z1, N, skip){
  const Y = new Float32Array(N * N).fill(-9), sx = (N - 1) / (x1 - x0), sz = (N - 1) / (z1 - z0), M = new THREE.Matrix4(), I = new THREE.Matrix4(), inv = new THREE.Matrix4(), v = new THREE.Vector3();
  root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert();
  const lay = (geo, m) => {
    const p = geo.attributes.position, n = p.count, P = new Float32Array(n * 3), ix = geo.index, c = ix ? ix.count : n;
    for (let i = 0; i < n; i++){ v.fromBufferAttribute(p, i).applyMatrix4(m); P[i * 3] = (v.x - x0) * sx; P[i * 3 + 1] = v.y; P[i * 3 + 2] = (v.z - z0) * sz; }
    for (let t = 0; t < c; t += 3){
      const a = (ix ? ix.getX(t) : t) * 3, b = (ix ? ix.getX(t + 1) : t + 1) * 3, d = (ix ? ix.getX(t + 2) : t + 2) * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[d], cz = P[d + 2], w = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(w) < 1e-9) continue;
      const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), i1 = Math.min(N - 1, Math.floor(Math.max(ax, bx, cx))), j0 = Math.max(0, Math.ceil(Math.min(az, bz, cz))), j1 = Math.min(N - 1, Math.floor(Math.max(az, bz, cz)));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){ const e1 = ((bx - i) * (cz - j) - (cx - i) * (bz - j)) / w, e2 = ((cx - i) * (az - j) - (ax - i) * (cz - j)) / w, e3 = 1 - e1 - e2; if (e1 < -1e-4 || e2 < -1e-4 || e3 < -1e-4) continue; const y = e1 * P[a + 1] + e2 * P[b + 1] + e3 * P[d + 1], q = j * N + i; if (y > Y[q]) Y[q] = y; }
    }
  };
  root.traverse(o => { if (!o.isMesh || o.userData.outline || o.userData.noMap || skip && skip(o)) return; M.multiplyMatrices(inv, o.matrixWorld);
    if (o.isInstancedMesh){ const R = o.userData.rest; for (let i = 0; i < o.count; i++){ if (R) I.fromArray(R, i * 16); else o.getMatrixAt(i, I); lay(o.geometry, I.premultiply(M)); } } else lay(o.geometry, M); });
  /* a second, relaxed map: sauce and slopes ignore the gaps between two fries */
  let S = Y.slice(); for (let k = 0; k < 3; k++){ const T = S.slice(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ let s = 0, c = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++){ const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue; const y = S[b * N + a]; if (y > -8){ s += y; c++; } } if (c > 3) T[j * N + i] = Math.max(s / c, k < 2 ? Y[j * N + i] * 0.5 + s / c * 0.5 : -9); } S = T; }
  const at = (F, x, z) => { const u = (x - x0) * sx, w = (z - z0) * sz, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return null; const a = F[j * N + i], b = F[j * N + i + 1], c = F[(j + 1) * N + i], d = F[(j + 1) * N + i + 1]; if (Math.min(a, b, c, d) < -8) return null; const p = u - i, q = w - j; return (a * (1 - p) + b * p) * (1 - q) + (c * (1 - p) + d * p) * q; };
  const map = { y:(x, z) => at(Y, x, z), soft:(x, z) => at(S, x, z), n(x, z, e){ e = e || 0.035; const a = at(S, x - e, z), b = at(S, x + e, z), c = at(S, x, z - e), d = at(S, x, z + e); return a === null || b === null || c === null || d === null ? null : new THREE.Vector3(a - b, 2 * e, c - d).normalize(); } };
  return map;
}
/* scatter n places over the map: spread evenly, each on the surface and leaning with it. o.pick(a, b) gives x, z */
function b3scatter(THREE, map, n, o){
  const L = [], k0 = o.seed || 0;
  for (let i = 0; i < n * 7 && L.length < n; i++){
    const a = (i * 0.7548776662 + k0 * 0.317 + 0.13) % 1, b = (i * 0.56984029 + k0 * 0.611 + 0.41) % 1, q = o.pick(a, b), y = map.y(q[0], q[1]); if (y === null || y < (o.min || -8)) continue;
    const m = map.n(q[0], q[1]); if (!m || m.y < (o.steep || 0.35)) continue; const p = new THREE.Vector3(q[0], y, q[1]);
    if (o.r && b3taken(p, o.r)) continue; if (o.r) b3claim(p, o.r);
    L.push({ p, n:m, yaw:b3rand(i * 1.71 + k0 * 3.3) * 6.283, tilt:(b3rand(i * 2.53 + k0) - 0.5) * 2 * (o.tilt || 0), s:(o.s0 || 0.85) + b3rand(i * 1.3 + k0) * (o.s1 == null ? 0.3 : o.s1), c:Math.floor(b3rand(i * 4.7 + k0) * 97) });
  }
  return L;
}

/* ---------- ways to arrive ----------
   Every one is a plain function of the time since the piece set out, and is exactly at rest at the end. */
const b3fall = (x, T) => x <= 0 ? 1 : x < T ? 1 - (x / T) * (x / T) : 0;
/* let go from above, one soft bounce */
function b3mvDrop(o, t, high, T, bounce){ const d = t - T; o.position.y = t < T ? high * b3fall(t, T) : (bounce || 0.04) * high * Math.exp(-9 * d) * Math.abs(Math.sin(15 * d)); }
/* small pieces rain down one after the other, turning as they fall */
function b3mvRain(THREE, g, t, o){
  const T = o.T || 0.40, M = b3mvRain.M || (b3mvRain.M = new THREE.Matrix4()), R = b3mvRain.R || (b3mvRain.R = new THREE.Matrix4());
  g.traverse(m => {
    if (!m.isInstancedMesh) return; const n = m.count, rest = m.userData.rest || (m.userData.rest = m.instanceMatrix.array.slice()), A = m.instanceMatrix.array;
    if (t >= o.end){ A.set(rest); m.instanceMatrix.needsUpdate = true; return; }
    for (let i = 0; i < n; i++){
      const late = (o.order ? i / n * (1 - 0.2) + 0.2 * b3rand(i * 1.73 + n) : b3rand(i * 1.73 + n)) * o.spread, x = t - late, f = b3fall(x, T), hop = x > T ? 0.05 * Math.exp(-10 * (x - T)) * Math.abs(Math.sin(17 * (x - T))) : 0; M.fromArray(rest, i * 16);
      if (x <= 0) for (let k = 0; k < 11; k++) M.elements[k] = 0;
      else { if (f > 0.04) M.multiply(R.makeRotationX(f * (1 + 5 * b3rand(i * 2.9)))); if (o.inward) { M.elements[12] *= 1 - o.inward * f; M.elements[14] *= 1 - o.inward * f; } M.elements[13] += (f + hop) * (o.high || 1.2); }
      M.toArray(A, i * 16);
    }
    m.instanceMatrix.needsUpdate = true;
  });
}
/* sauce drawn on in pouring order, with the thread falling to where the bottle is */
function b3mvFlow(g, t, dur, path){
  const k = Math.max(0, Math.min(1, t / dur)), e = 1 - Math.pow(1 - k, 1.7), s = g.userData.jet;
  g.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m !== s && m.geometry.index && !m.geometry.userData.b3cached) m.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.floor(m.geometry.index.count * e / 3) * 3); });
  if (!s || !path || !path.length) return; const H = 1.6, up = H * (1 - Math.pow(Math.max(0, (k - 0.86) / 0.14), 2)), q = path[Math.min(path.length - 1, Math.floor(e * path.length))]; s.visible = k < 1 && up > 0.01; s.position.set(q.x, q.y, q.z); s.scale.set(1, Math.max(0.01, up), 1);
}
function b3jet(THREE, g, mat){ const s = b3streamMesh(THREE, mat); s.visible = false; g.add(s); g.userData.jet = s; return s; }
/* the usual dessert toppings, falling the way they do on a waffle */
function b3mvTopping(g, t, name){
  let d = g.userData.d; if (!d){ d = g.userData.d = { obj:g, t:0, how:name === "Honey drizzle" ? "flow" : name === "Whipped cream" ? "pipe" : g.userData.axis ? "slide" : "set", rain:[], end:name === "Honey drizzle" ? 1.2 : 0.95 };
    g.traverse(o => { if (!o.isInstancedMesh) return; const n = o.count, rest = o.userData.rest = o.userData.rest || o.instanceMatrix.array.slice(), late = new Float32Array(n); for (let i = 0; i < n; i++) late[i] = 0.55 * b3rand(i * 1.73 + n); d.rain.push({ m:o, rest, late, spin:0.5 + 5 * b3rand(n) }); }); }
  if (t >= 1.2){ const rest = d.rain.map(q => q.rest); b3dropEnd(d); d.rain.forEach((q, i) => { q.m.userData.rest = rest[i]; }); g.userData.d = null; return; }
  d.t = Math.max(0.0001, t); b3dropPose(d);
}

/* Sauce squeezed over food in one quick zigzag. It follows the height map, bridges small gaps, and over a steep
   drop the thread tears and starts again. o: rx, rz (how far it reaches), turns, seed, w, h, floor */
function b3mapDrizzle(THREE, g, map, mat, o){
  const raw = [], N = Math.round(110 * o.turns), t0 = o.tilt === undefined ? 0.13 : o.tilt; for (let i = 0; i <= N; i++){ const u = i / N, a = u * Math.PI * 2 * o.turns + o.seed, x = o.rx * (-1 + 2 * u) + 0.05 * o.rx * Math.sin(a * 2), X = x + (o.x || 0), w = o.rz * Math.sqrt(Math.max(0.05, 1 - x * x / (o.rx * o.rx * 1.25))) * (0.92 + 0.08 * Math.sin(a * 0.37)), z = w * Math.sin(a) + t0 * x, y = map.soft(X, z); if (y !== null && y > (o.floor === undefined ? -8 : o.floor)) raw.push(new THREE.Vector3(X, y, z)); }
  const low = raw.map(p => p.y); let y = low.slice(); for (let k = 0; k < 26; k++) y = y.map((v, i) => i && i < y.length - 1 ? Math.max(low[i], (y[i - 1] + y[i + 1]) / 2 - 0.0009) : v); raw.forEach((p, i) => { p.y = y[i] + 0.008; });
  const runs = [[]]; raw.forEach((p, i) => { const q = raw[i - 1]; if (q && (Math.abs(p.y - q.y) > 1.5 * Math.hypot(p.x - q.x, p.z - q.z) + 0.004 || p.distanceTo(q) > 0.12)) runs.push([]); runs[runs.length - 1].push(p); });
  const m = b3strand(THREE, runs.filter(p => p.length > 7).map(p => ({ p })), mat, { w:o.w, h:o.h }); m.userData.noBatch = true; g.add(m); b3jet(THREE, g, mat); g.userData.path = raw; return m;
}
/* the dessert toppings on a dish that is not flat: laid by the usual builders over its height map */
function b3dessertTops(L, kind, y, key, mapOf, cfg){
  const rank = n => { const i = B3_TOP_ORDER.indexOf(n); return i < 0 ? 99 : i; }, all = b3toppingsFor(kind), done = L.map(w => w.topping);
  B.toppings.filter(n => !done.includes(n)).sort((a, b) => rank(a) - rank(b)).forEach(n => L.push({ id:n, key:n + key + (n === "Cherry" ? B.toppings.includes("Whipped cream") : ""), topping:n, y, dur:1.2, gap:0.45, move:(g, t, u) => b3mvTopping(g, u >= 1 ? 9 : t, n), make:(T, g) => {
    const M = mapOf(T); b3.land = M; try{ if (n === "Cherry" && B.toppings.includes("Whipped cream") && cfg.tip) b3.whips = [{ p:cfg.tip(T), n:new T.Vector3(0, 1, 0) }]; else if (n === "Cherry"){ const q = M.tops[0], c = [q.x, q.z], h = M.y(c[0], c[1]); b3.whips = kind === "shake" && B.toppings.includes("Whipped cream") ? [{ p:new T.Vector3(b3peak(M)[0], b3peak(M)[1] - 0.03, b3peak(M)[2]), n:new T.Vector3(0, 1, 0) }] : null; } b3addTopping(T, g, n, Math.max(0, all.indexOf(n)), Object.assign({ kind, map:M, scoopTops:M.tops }, cfg)); } finally { b3.land = null; } } }));
}
function b3peak(M){ if (M.peak) return M.peak; let b = [0, -9, 0]; for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++){ const x = i * 0.02, z = j * 0.02, y = M.y(x, z); if (y !== null && y > b[1]) b = [x, y, z]; } return M.peak = b; }

/* a food surface that is only there up to a level: userData.level = (height, how much the edge waves) */
function b3levelMat(m){
  const was = m.onBeforeCompile, lv = { value:new window.THREE.Vector2(99, 0) };
  m.onBeforeCompile = sh => { was(sh); sh.uniforms.b3lv = lv; sh.fragmentShader = "uniform vec2 b3lv;\n" + sh.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n  { float b3a = atan(b3vP.z, b3vP.x); if (b3vP.y > b3lv.x + b3lv.y * (sin(b3a * 3.0 + b3lv.x * 9.0) + 0.6 * sin(b3a * 7.0 - b3lv.x * 14.0))) discard; }"); };
  m.customProgramCacheKey = () => "b3level"; m.userData.level = lv; return m;
}

/* ---------- steam ---------- */
let b3steamTex = null;
function b3steam(THREE, root, o){
  if (b3stkCalm() || b3.quiet) return null;
  if (!b3steamTex){ const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), R = b3rand; for (let i = 0; i < 26; i++){ const a = R(i * 3.1) * 6.283, r = R(i * 1.7) * 34, px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, q = 10 + R(i * 5.3) * 20, g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, "rgba(255,250,242,.13)"); g.addColorStop(1, "rgba(255,250,242,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } b3steamTex = new THREE.CanvasTexture(c); }
  const g = new THREE.Group(), L = [], n = b3lite() ? 5 : 9; g.userData.outline = true;
  for (let i = 0; i < n; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:b3steamTex, transparent:true, depthWrite:false, opacity:0, rotation:b3rand(i) * 6 })); s.raycast = () => {}; s.userData.outline = true; s.renderOrder = 8; g.add(s); L.push({ s, p:i / n, x:(b3rand(i * 2.1) - 0.5) * o.w, z:(b3rand(i * 3.7) - 0.5) * o.w * 0.7, r:b3rand(i * 5.1) }); }
  root.add(g); const q = { g, t:0, dur:o.dur || 4, wait:o.wait || 0, step(dt){ q.t += dt; const t = q.t - q.wait, all = b3smooth01(0, 0.5, t) * (1 - b3smooth01(q.dur - 1.6, q.dur, t)); L.forEach(e => { const u = (e.p + Math.max(0, t) * (0.30 + 0.12 * e.r)) % 1, w = 0.22 + 0.62 * u; e.s.position.set(e.x + 0.10 * Math.sin(u * 5 + e.r * 6) * u, o.y + u * (o.h || 1.0), e.z); e.s.scale.set(w, w * 1.5, 1); e.s.material.opacity = (o.k || 0.8) * all * Math.sin(Math.PI * Math.min(1, u * 1.05)); }); if (t < q.dur) return true; b3steamEnd(q); return false; } }; return q;
}
function b3steamEnd(q){ if (q.g.parent) q.g.parent.remove(q.g); q.g.children.forEach(s => s.material.dispose()); }

/* ---------- the pieces on the table ----------
   A piece of a plan: { id, key, y, make(THREE, g), move(g, t, u), dur, gap, into?, topping?, out?(g, u) }
   Same id and key: it stays and only glides to its new height. Another key: the old one goes, the new one comes. */
function b3prepSync(THREE, how){
  const D = b3dish(); if (!D) return;
  const old = b3.prep, P = b3.prep = { list:[], fx:old && old.fx || [], busy:true, d:old ? old.d : {} }, plan = D.plan(), still = !how || b3.quiet || b3stkCalm(), have = new Map();
  (old ? old.list : []).forEach(p => { if (p.leave) P.list.push(p); else have.set(p.id, p); });
  const news = plan.filter(w => { const p = have.get(w.id); return !p || p.key !== w.key; }), gone = Array.from(have.values()).some(p => !plan.some(w => w.id === p.id && w.key === p.key));
  let clock = !still && D.wait && (news.length || gone) ? D.wait(P, how, news, gone) || 0 : 0; b3.occ = [];
  plan.forEach(w => { const p = have.get(w.id); if (p && p.key === w.key && p.occ) p.occ.forEach(o => b3.occ.push(o)); });
  const from = clock;
  plan.forEach((w, rank) => {
    let p = have.get(w.id);
    if (p && p.key === w.key){ have.delete(w.id); p.w = w; p.y = w.y || 0; p.rank = rank; P.list.push(p); if (w.topping) b3prepMark(THREE, p, w); return; }
    const g = new THREE.Group(), i = new THREE.Group(); g.add(i); const n0 = b3.occ.length; w.make(THREE, i); if (!w.solo) b3batch(THREE, i);
    (w.topping ? b3.parts.toppings : b3.parts[w.into || "layers"]).add(g); p = { id:w.id, key:w.key, w, g, i, y:w.y || 0, at:w.y || 0, v:0, t:null, rank, leave:false, occ:b3.occ.slice(n0) }; g.position.y = p.at; if (w.topping) b3prepMark(THREE, p, w);
    if (w.dur && !still){ p.t = -clock; clock += w.gap == null ? w.dur * 0.6 : w.gap; g.visible = false; } else if (w.move) w.move(i, w.dur || 0, 1);
    P.list.push(p);
  });
  have.forEach(p => { if (still){ b3prepDrop(p); return; } p.leave = true; p.g.userData.topping = null; p.t = p.t !== null && p.t < 0 ? 9 : 0; P.list.push(p); });
  P.end = clock; if (D.synced) D.synced(THREE, P, still ? null : how, from, clock, news, gone);
  if (still) b3prepRest(); else { b3prepStep(0); b3touch(3); }
}
/* what the tap-to-select menu needs to know about a topping */
function b3prepMark(THREE, p, w){ p.g.userData.topping = w.topping; if (!p.g.userData.c){ const b = new THREE.Box3().setFromObject(p.i), c = b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3()); b3.root.worldToLocal(c); p.g.userData.c = [c.x, c.z]; p.g.userData.h = c.y - p.at; } p.g.userData.y = p.g.userData.h + p.y; }
function b3prepDrop(p){ if (p.g.parent) p.g.parent.remove(p.g); b3disposeObject(p.g); }
function b3prepRest(){
  const P = b3 && b3.prep, D = b3dish(); if (!P || !D) return;
  P.list = P.list.filter(p => { if (p.leave){ b3prepDrop(p); return false; } p.t = null; p.v = 0; p.at = p.y; p.g.position.y = p.y; p.g.scale.setScalar(1); p.g.visible = true; if (p.w.move) p.w.move(p.i, p.w.dur || 0, 1); return true; });
  P.fx.forEach(b3steamEnd); P.fx = []; if (D.rest) D.rest(P); P.busy = false; b3touch(3);
}
function b3prepBusy(){ return !!(b3 && b3.prep && b3.prep.busy && b3isPrep()); }
/* what is still being made, seen from outside: seconds until the last piece has set out */
function b3prepStep(dt){
  const P = b3 && b3.prep, D = b3dish(); if (!P || !P.busy || !D) return; if (dt) b3touch(); let still = true; dt *= P.rate || 1;
  for (let k = P.list.length - 1; k >= 0; k--){
    const p = P.list[k];
    if (p.leave){ still = false; p.t += dt; const u = Math.min(1, p.t / (p.w.outDur || 0.32)); if (u >= 1){ b3prepDrop(p); P.list.splice(k, 1); continue; } if (p.w.out) p.w.out(p.i, u); else { const s = 1 - u * u * u; p.g.scale.setScalar(Math.max(0.01, s)); p.g.position.y = p.at + 0.5 * u * u + (p.g.userData.h || 0) * (1 - s); } continue; }
    /* the pile above settles as a layer goes in or out */
    if (Math.abs(p.y - p.at) > 0.0006 || Math.abs(p.v) > 0.004){ still = false; for (let i = 0, m = Math.max(1, Math.ceil(dt / 0.009)), h = dt / m; i < m; i++){ p.v += ((p.y - p.at) * 320 - p.v * 30) * h; p.at += p.v * h; } } else { p.at = p.y; p.v = 0; }
    p.g.position.y = p.at;
    if (p.t === null) continue; still = false; p.t += dt; p.g.visible = p.t >= 0; if (p.t < 0) continue;
    const u = Math.min(1, p.t / p.w.dur); p.w.move(p.i, u >= 1 ? p.w.dur : p.t, u); if (u >= 1) p.t = null;
  }
  P.fx = P.fx.filter(q => q.step(dt)); if (P.fx.length) still = false;
  if (D.update && D.update(dt, P)) still = false;
  if (still && dt){ P.busy = false; if (D.rest) D.rest(P); b3touch(3); }
}
/* the camera is set for the finished dish */
function b3prepPose(){
  const P = b3 && b3.prep, D = b3dish(); if (!P || !D || !P.busy) return () => {};
  const back = P.list.map(p => { const q = [p, p.g.position.y, p.g.scale.x, p.g.visible, p.t]; if (p.leave) p.g.visible = false; else { p.g.visible = true; p.g.position.y = p.y; p.g.scale.setScalar(1); if (p.t !== null && p.w.move) p.w.move(p.i, p.w.dur || 0, 1); } return q; });
  const keep = D.pose ? D.pose(P) : null;
  return () => { back.forEach(q => { const p = q[0]; p.g.position.y = q[1]; p.g.scale.setScalar(q[2]); p.g.visible = q[3]; if (!p.leave && q[4] !== null && p.w.move) p.w.move(p.i, Math.max(0, q[4]), Math.max(0, q[4]) / p.w.dur); }); if (keep) keep(); };
}
function b3prepCam(out){ const P = b3 && b3.prep, D = b3dish(); return P && D && D.cam ? D.cam(out, P) : out; }

/* ---------- shared table ware ---------- */
let b3boardTex = null;
/* oiled, close-grained wood */
function b3woodMat(THREE){
  if (!b3boardTex){
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d"), R = b3rand; x.fillStyle = "#a87042"; x.fillRect(0, 0, 1024, 512);
    for (let p = 0; p < 4; p++){ x.fillStyle = ["rgba(120,70,34,.22)", "rgba(214,160,104,.20)", "rgba(90,48,22,.18)", "rgba(190,130,78,.16)"][p]; x.fillRect(0, p * 128, 1024, 128); }
    for (let i = 0; i < 420; i++){ const y0 = R(i * 1.7) * 512, a = 2 + R(i * 3.1) * 7, f = 0.004 + R(i) * 0.006, ph = R(i * 7) * 6; x.strokeStyle = i % 3 ? "rgba(84,44,18," + (0.05 + 0.13 * R(i * 2.3)) + ")" : "rgba(232,184,128,.12)"; x.lineWidth = 0.6 + R(i * 5.9) * 2; x.beginPath(); for (let k = 0; k <= 32; k++){ const px = k * 32; x.lineTo(px, y0 + a * Math.sin(px * f + ph)); } x.stroke(); }
    for (let i = 0; i < 1500; i++){ x.fillStyle = "rgba(60,30,12,.16)"; x.fillRect(R(i * 1.3) * 1024, R(i * 2.9) * 512, 3 + R(i * 3) * 12, 0.8); }
    [128, 256, 384].forEach(y => { x.fillStyle = "rgba(52,26,10,.55)"; x.fillRect(0, y - 1, 1024, 2); x.fillStyle = "rgba(240,200,150,.18)"; x.fillRect(0, y + 1, 1024, 1.5); });
    b3boardTex = new THREE.CanvasTexture(c); b3boardTex.colorSpace = THREE.SRGBColorSpace; b3boardTex.wrapS = b3boardTex.wrapT = THREE.RepeatWrapping; b3boardTex.anisotropy = 8;
  }
  return b3bgMat("board", () => { const q = new THREE.MeshPhysicalMaterial({ map:b3boardTex, bumpMap:b3boardTex, bumpScale:0.6, roughness:0.62, clearcoat:0.12, clearcoatRoughness:0.5, envMapIntensity:0.45 }); q.userData.plate = true; return q; });
}
/* a board with a softened edge */
function b3woodBoard(THREE, root, w, d, h){
  const geo = b3sharedGeo("board-" + w + "-" + d, () => { const g = b3rbox(THREE, w, h, d, Math.min(0.045, h * 0.42)), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++){ uv[i * 2] = p.getX(i) / 3 + 0.5; uv[i * 2 + 1] = p.getZ(i) / 2 + 0.5 + p.getY(i) * 0.6; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; });
  const m = b3T(THREE, geo, b3woodMat(THREE), 0, -h / 2, 0);
  m.userData.noBatch = true; root.add(m); return m;
}
/* a small round of beaten steel or glazed clay */
function b3servePlate(THREE, root, R, kind){
  const steel = kind === "steel", geo = b3sharedGeo("serve-plate-" + R + kind, () => b3plateUV(b3latheFine(THREE, [[0.001, -0.075], [R * 0.62, -0.075], [R * 0.66, -0.070], [R * 0.90, -0.020], [R * 0.985, 0.040], [R, 0.052], [R * 0.985, 0.058], [R * 0.955, 0.044], [R * 0.88, 0.002], [R * 0.78, -0.012], [R * 0.72, -0.006], [R * 0.4, -0.002], [0.001, 0]], 60, b3lite() ? 72 : 120)));
  const mat = b3bgMat("plate-" + kind, () => { const q = steel ? new THREE.MeshPhysicalMaterial({ color:0xc9c2b8, metalness:0.92, roughness:0.30, envMapIntensity:0.75, clearcoat:0.2, bumpMap:b3beatenTex(THREE), bumpScale:1.1 }) : b3plateMat(THREE); q.userData.plate = true; return q; });
  const m = b3T(THREE, geo, mat); m.userData.noBatch = true; root.add(m); return m;
}
let b3beaten = null;
function b3beatenTex(THREE){
  if (b3beaten) return b3beaten; const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"); x.fillStyle = "#808080"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++){ const px = b3rand(i * 1.9) * N, py = b3rand(i * 3.7) * N, r = 8 + b3rand(i * 5.1) * 10; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]){ const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r); g.addColorStop(0, "rgba(70,70,70,.5)"); g.addColorStop(1, "rgba(128,128,128,0)"); x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return b3beaten = t;
}

/* ---------- small pieces that more than one dish uses ---------- */
/* one kernel, dented at the crown and pale at the tip */
function b3kernelGeo(THREE){ return b3sharedGeo("sw-kernel", () => { const s = new THREE.SphereGeometry(1, b3lite() ? 10 : 16, b3lite() ? 7 : 11), p = s.attributes.position; for (let i = 0; i < p.count; i++){ let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const w = 1 - 0.30 * Math.max(0, -z), q = 1 / Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(y), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2); p.setXYZ(i, x * q * 0.047 * w, y * q * 0.034 * w * (1 - 0.18 * Math.exp(-(x * x + (z - 0.4) * (z - 0.4)) * 5)), z * q * 0.054); } s.computeVertexNormals(); return b3tint(THREE, s, (x, y, z, c) => c.setRGB(1, 1, 1).lerp(new THREE.Color(0xfff0c0), b3smooth01(-0.02, -0.055, z))); }); }
const b3kernelMat = THREE => b3bgMat("sw-kernel", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.30, { vertexColors:true, clearcoat:0.55, clearcoatRoughness:0.18, envMapIntensity:0.6 }), "soft", { size:9, bump:0.2, shade:0.05, glow:0.14, thru:0.30 }));
const B3_CORN = [0xf4b81e, 0xf8c636, 0xeda915, 0xfbd257];
const b3dice = (THREE, key, w, h, d, bend) => b3sharedGeo("sw-dice-" + key, () => { const q = new THREE.BoxGeometry(w, h, d, 5, 3, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 - 0.14 * b3smooth01(0.75, 1.05, Math.hypot(x / w * 2, y / h * 2, z / d * 2) / 1.6); p.setXYZ(i, x * r, y * r + (bend || 0) * (x * x) / w, z * r); } return b3rough(q, 0.004, 30, 7); });
const b3vegMat = THREE => b3bgMat("sw-veg", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.30, { clearcoat:0.6, clearcoatRoughness:0.18, envMapIntensity:0.6 }), "soft", { size:6, bump:0.4, shade:0.10, glow:0.09, thru:0.25 }));
const b3wetMat = THREE => b3bgMat("sw-wet", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.24, { vertexColors:true, clearcoat:0.8, clearcoatRoughness:0.10, envMapIntensity:0.65 }), "soft", { size:3.2, bump:0.5, shade:0.10, rough:0.25, glow:0.10, thru:0.42 }));
/* thin irregular flakes: chilli, herbs, crumbs, dust */
const b3flakeGeo = (THREE, key, a, b, c) => b3sharedGeo("fr-" + key, () => { const q = new THREE.IcosahedronGeometry(1, 0), p = q.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.5 * b3vnoise(x * 2, y * 2, z * 2, 331); p.setXYZ(i, x * a * n, y * b + c * x * x, z * a * 0.72 * n); } q.computeVertexNormals(); return q; });
const b3dryMat = THREE => b3bgMat("fr-dry", () => new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.72, envMapIntensity:0.6, side:THREE.DoubleSide }));
