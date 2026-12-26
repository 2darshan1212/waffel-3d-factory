/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the burger
   Every ingredient is its own model: bottom bun, patty, cheese, tomato,
   onion, lettuce, sauce, top bun and each extra. The stack below puts
   them together, opens to let a piece in or out, and can come apart for a look.
   Loaded after studio-models.js, before studio-engine.js.
   ============================================================ */

/* ---------- shape helpers ---------- */
/* a skin wound around the upright axis, from the top centre outwards and down. at(u, a, o) fills o with x,y,z and r,g,b */
function b3windGeo(THREE, RO, AZ, at, exact){
  if (b3lite() && !exact){ RO = Math.max(8, Math.round(RO * 0.6)); AZ = Math.round(AZ * 0.6); }
  const n = (RO + 1) * AZ, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], o = { x:0, y:0, z:0, r:1, g:1, b:1 };
  for (let i = 0; i <= RO; i++) for (let j = 0; j < AZ; j++){
    const q = (i * AZ + j) * 3; at(i / RO, j / AZ * Math.PI * 2, o);
    pos[q] = o.x; pos[q + 1] = o.y; pos[q + 2] = o.z; col[q] = o.r; col[q + 1] = o.g; col[q + 2] = o.b;
    if (i < RO){ const k = (j + 1) % AZ, a = i * AZ, b = a + AZ; idx.push(a + j, a + k, b + j, a + k, b + k, b + j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); g.userData.ro = RO; g.userData.az = AZ; return g;
}
/* distance to the nearest of scattered points: the grain of anything ground or crumbed */
function b3cell3(x, y, z, sd){
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let f = 9;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++){
    const a = ix + i, b = iy + j, c = iz + k, dx = a + 0.5 + 0.45 * b3vhash(a, b, c, sd) - x, dy = b + 0.5 + 0.45 * b3vhash(a, b, c, sd + 1) - y, dz = c + 0.5 + 0.45 * b3vhash(a, b, c, sd + 2) - z, d = dx * dx + dy * dy + dz * dz;
    if (d < f) f = d;
  }
  return Math.sqrt(f);
}
function b3profile(THREE, pts){ const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], 0)), false, "centripetal"), v = new THREE.Vector3(); return u => c.getPoint(Math.max(0, Math.min(1, u)), v); }
/* the burger's materials are made once and kept, so adding a piece never makes the phone build a shader again */
const B3_BGM = {};
function b3bgMat(key, make){ if (!B3_BGM[key]){ const m = make(); m.userData.b3cached = true; B3_BGM[key] = m; } return B3_BGM[key]; }
function b3bgMesh(THREE, geo, mat, x, y, z){ return b3T(THREE, geo, mat, x || 0, y || 0, z || 0); }
/* mix a list of colours by position 0..1 */
function b3ramp(THREE, stops){ const C = stops.map(s => [s[0], new THREE.Color(s[1])]); return (t, o) => { let i = 0; while (i < C.length - 2 && t > C[i + 1][0]) i++; const a = C[i], b = C[i + 1], k = b3smooth01(a[0], b[0], t); o.r = a[1].r + (b[1].r - a[1].r) * k; o.g = a[1].g + (b[1].g - a[1].g) * k; o.b = a[1].b + (b[1].b - a[1].b) * k; return o; }; }

/* ---------- buns ---------- */
function b3crustMat(THREE){ return b3bgMat("crust", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.42, { vertexColors:true, clearcoat:0.55, clearcoatRoughness:0.24, envMapIntensity:0.72 }), "crust", { size:1.5, bump:0.42, shade:0.16, rough:0.35, glow:0.07, tint:0xe0a468, tintK:0.35 })); }
function b3crumbMat(THREE){ return b3bgMat("crumb", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.88, { vertexColors:true, clearcoat:0.02, envMapIntensity:0.45 }), "crumb", { size:2.3, bump:1.0, shade:0.42, glow:0.07 })); }
let b3crownAt = null;
function b3crownFn(THREE){
  if (b3crownAt) return b3crownAt;
  const pr = b3profile(THREE, [[0.0005, 0.500], [0.20, 0.494], [0.40, 0.466], [0.575, 0.411], [0.715, 0.330], [0.815, 0.230], [0.866, 0.134], [0.868, 0.064], [0.838, 0.016], [0.795, 0]]);
  /* no bun is a perfect turned shape: it leans, bulges and dimples a little */
  return b3crownAt = (u, a, o) => { const p = pr(u), x = Math.cos(a) * p.x, z = Math.sin(a) * p.x, y = p.y, k = 1 + 0.020 * b3vnoise(x * 1.5 + 3, y * 1.5, z * 1.5, 83) + 0.007 * b3vnoise(x * 5, y * 5 + 2, z * 5, 85); o.x = x * k + 0.012 * y; o.y = y * (1 + 0.035 * b3vnoise(x * 1.7, 4, z * 1.7, 87)); o.z = z * k; return o; };
}
function b3seedSpots(THREE){
  /* sesame thrown on by hand: thick on the crown, thinning down the sides, never two on one spot */
  if (b3seedSpots.list) return b3seedSpots.list;
  const at = b3crownFn(THREE), L = [], P = {}, A = {}, C = {}, e = 0.004;
  for (let i = 0; i < 2600 && L.length < 190; i++){
    const u = Math.sqrt(b3rand(i * 1.37 + 0.2)) * 0.62, a = b3rand(i * 2.71 + 4) * Math.PI * 2; if (b3rand(i * 3.9 + 1) < b3smooth01(0.42, 0.66, u) * 0.92) continue;
    at(u, a, P); if (L.some(q => { const dx = q.p.x - P.x, dy = q.p.y - P.y, dz = q.p.z - P.z; return dx * dx + dy * dy + dz * dz < 0.0030; })) continue;
    at(u + e, a, A); at(u, a + e * 3, C);
    const n = new THREE.Vector3(C.x - P.x, C.y - P.y, C.z - P.z).cross(new THREE.Vector3(A.x - P.x, A.y - P.y, A.z - P.z)).normalize(); if (n.y < 0) n.negate(); if (u < 0.02) n.set(0, 1, 0);
    L.push({ p:new THREE.Vector3(P.x, P.y, P.z), n, yaw:b3rand(i * 5.3) * 6.283, tilt:(b3rand(i * 7.7) - 0.5) * 0.30, s:0.82 + 0.34 * b3rand(i * 1.9), c:Math.floor(b3rand(i * 4.4) * 7) });
  }
  return b3seedSpots.list = L;
}
function b3partTopBun(THREE, g){
  const at = b3crownFn(THREE);
  const crust = b3sharedGeo("bg-crown", () => { const ramp = b3ramp(THREE, [[0, 0xf4daa6], [0.16, 0xe6ae5c], [0.42, 0xca7c2a], [0.74, 0xa15818], [1, 0x7d4012]]);
    return b3windGeo(THREE, 56, 128, (u, a, o) => { at(u, a, o); const n = 0.55 * b3vnoise(o.x * 2.1 + 3, o.y * 2.1, o.z * 2.1, 73) + 0.30 * b3vnoise(o.x * 6, o.y * 6, o.z * 6 + 2, 79) + 0.12 * b3vnoise(o.x * 15, o.y * 15, o.z * 15, 81);
      ramp(Math.max(0, Math.min(1, b3smooth01(0.0, 0.50, o.y) * 0.86 + n * 0.24 + 0.02)), o); }); });
  g.add(b3bgMesh(THREE, crust, b3crustMat(THREE)));
  /* the cut side, toasted on the griddle */
  g.add(b3bgMesh(THREE, b3sharedGeo("bg-crown-cut", () => { const ramp = b3ramp(THREE, [[0, 0xf8e6bf], [0.45, 0xecc583], [0.75, 0xc98a3e], [1, 0x8f5220]]);
    return b3windGeo(THREE, 16, 96, (u, a, o) => { const r = (1 - u) * 0.800 + 0.0005, w = {}; at(1, a, w); const k = Math.hypot(w.x, w.z) / 0.795; o.x = Math.cos(a) * r * k; o.z = Math.sin(a) * r * k; o.y = w.y * (1 - u) + 0.012 * b3smooth01(0, 0.2, u);
      ramp(Math.max(0, Math.min(1, 0.42 + 0.35 * b3smooth01(0.62, 0.80, r) + 0.45 * b3vnoise(o.x * 3.2, 1, o.z * 3.2, 91) + 0.2 * b3vnoise(o.x * 11, 1, o.z * 11, 93))), o); }); }), b3crumbMat(THREE)));
  const seed = b3sharedGeo("bg-sesame", () => { const s = new THREE.SphereGeometry(1, b3lite() ? 6 : 8, b3lite() ? 4 : 6), p = s.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 - 0.34 * z; p.setXYZ(i, x * 0.0205 * w, y * 0.0115 * (0.9 + 0.1 * w), z * 0.0335); } s.computeVertexNormals(); return s; });
  b3inst(THREE, g, seed, b3bgMat("sesame", () => b3phys(THREE, 0xffffff, 0.46, { clearcoat:0.35, clearcoatRoughness:0.3, envMapIntensity:0.7 })), b3seedSpots(THREE), { cols:[0xf7e7c2, 0xf1dbac, 0xf9edd2, 0xe9cb93, 0xf3dfb4, 0xdcb273, 0xf6e4ba], embed:-0.003, shadow:false });
}
const B3_BUN_Y = 0.232;
function b3partBottomBun(THREE, g){
  g.add(b3bgMesh(THREE, b3sharedGeo("bg-heel", () => {
    const pr = b3profile(THREE, [[0.812, 0.232], [0.846, 0.212], [0.866, 0.160], [0.858, 0.090], [0.815, 0.030], [0.730, 0.004], [0.40, 0], [0.0005, 0]]), ramp = b3ramp(THREE, [[0, 0xf6dfae], [0.30, 0xe9bd78], [0.62, 0xd0893c], [1, 0x9c581f]]);
    return b3windGeo(THREE, 34, 120, (u, a, o) => { const p = pr(u), x = Math.cos(a) * p.x, z = Math.sin(a) * p.x, k = 1 + 0.016 * b3vnoise(x * 1.7 + 8, p.y * 2, z * 1.7, 95); o.x = x * k; o.y = p.y; o.z = z * k;
      ramp(Math.max(0, Math.min(1, 0.62 * b3smooth01(0.22, 0.02, p.y) + 0.12 + 0.24 * b3vnoise(x * 2.4, p.y * 3, z * 2.4, 97) + 0.10 * b3vnoise(x * 8, p.y * 8, z * 8, 99))), o); }); }), b3crustMat(THREE)));
  g.add(b3bgMesh(THREE, b3sharedGeo("bg-heel-cut", () => { const ramp = b3ramp(THREE, [[0, 0xf9e8c4], [0.42, 0xefca8a], [0.72, 0xcf9145], [1, 0x945624]]);
    return b3windGeo(THREE, 18, 110, (u, a, o) => { const r = u * 0.812 + 0.0005, x = Math.cos(a) * r, z = Math.sin(a) * r, k = 1 + u * 0.016 * b3vnoise(x * 1.7 + 8, 0.464, z * 1.7, 95); o.x = x * k; o.z = z * k; o.y = B3_BUN_Y + 0.006 * b3vnoise(x * 5, 1, z * 5, 101) * (1 - u * u);
      ramp(Math.max(0, Math.min(1, 0.40 + 0.34 * b3smooth01(0.62, 0.81, r) + 0.42 * b3vnoise(x * 3, 2, z * 3, 103) + 0.2 * b3vnoise(x * 10, 2, z * 10, 105))), o); }); }), b3crumbMat(THREE)));
}

/* ---------- patty ---------- */
const B3_PATTY_H = 0.225;
function b3pattyGeo(THREE, seed, hash){
  return b3sharedGeo("bg-patty" + seed + (hash ? "h" : ""), () => {
    const H = hash ? 0.145 : B3_PATTY_H, pr = b3profile(THREE, [[0.0005, H], [0.34, H], [0.66, H * 0.99], [0.800, H * 0.90], [0.865, H * 0.68], [0.880, H * 0.45], [0.858, H * 0.20], [0.775, 0.006], [0.40, 0], [0.0005, 0]]);
    const ramp = hash ? b3ramp(THREE, [[0, 0x7c4212], [0.35, 0xb8701f], [0.68, 0xdd9f3f], [1, 0xf3cd7c]]) : b3ramp(THREE, [[0, 0x2a130a], [0.30, 0x552a12], [0.62, 0x8a4a1f], [1, 0xc0803f]]);
    return b3windGeo(THREE, 50, 150, (u, a, o) => {
      const p = pr(u), r = p.x, y0 = p.y, q = 1 + 0.018 * Math.sin(a * 3 + seed) + 0.012 * Math.sin(a * 5 - seed * 2) + 0.022 * b3vnoise(Math.cos(a) * 2.4, seed, Math.sin(a) * 2.4, 107);
      const x = Math.cos(a) * r * q, z = Math.sin(a) * r * q, c1 = 1 - b3cell3(x * 9 + seed, y0 * (hash ? 16 : 10), z * 9, 109), c2 = 1 - b3cell3(x * 20, y0 * 20 + seed, z * 20, 111), n = b3vnoise(x * 3 + seed, y0 * 3, z * 3, 113);
      const d = (0.60 * c1 + 0.40 * c2 - 0.52) * (hash ? 0.062 : 0.072), side = b3smooth01(0.74, 0.85, r), v = 1 - side, up = y0 > H / 2 ? 1 : -1;
      o.x = x * (1 + d * side / 0.8); o.z = z * (1 + d * side / 0.8); o.y = y0 + d * v * up * (r < 0.01 ? 0 : 0.7);
      /* seared bars from the grill, across the flat sides */
      const bar = hash ? 0 : v * b3smooth01(0.55, 0.95, Math.sin((x * 0.86 + z * 0.5) * 21) * 0.5 + 0.5 + 0.18 * b3vnoise(x * 9, 1, z * 9, 115));
      ramp(Math.max(0, Math.min(1, 0.12 + 0.62 * c1 + 0.30 * c2 - 0.10 + 0.26 * n - 0.42 * bar)), o);
    });
  });
}
function b3pattyMat(THREE, hash){ return b3bgMat(hash ? "hash" : "patty", () => b3surface(THREE, b3phys(THREE, 0xffffff, hash ? 0.66 : 0.60, { vertexColors:true, clearcoat:hash ? 0.14 : 0.30, clearcoatRoughness:0.34, envMapIntensity:0.55 }), "patty", { size:hash ? 1.7 : 1.9, bump:1.25, shade:0.42, rough:0.55, glow:hash ? 0.05 : 0.03, tint:hash ? 0xffc36a : 0xc98a55, tintK:0.30 })); }
function b3partPatty(THREE, g, seed, hash){
  const geo = b3pattyGeo(THREE, seed, hash); g.add(b3bgMesh(THREE, geo, b3pattyMat(THREE, hash))); if (hash) return;
  /* the vegetables in the mix showing through the sear */
  const p = geo.attributes.position, nm = geo.attributes.normal, L = [];
  for (let i = 0; i < 46; i++){
    const AZ = geo.userData.az, row = Math.round((i < 34 ? 0.34 + 0.27 * b3rand(i * 1.7 + seed) : 0.08 + 0.18 * b3rand(i * 2.9 + seed)) * geo.userData.ro), k = row * AZ + Math.floor(b3rand(i * 3.3 + seed * 2) * AZ);
    L.push({ p:new THREE.Vector3().fromBufferAttribute(p, k), n:new THREE.Vector3().fromBufferAttribute(nm, k), yaw:b3rand(i) * 6.28, tilt:(b3rand(i * 5.1) - 0.5) * 0.7, s:0.65 + 0.7 * b3rand(i * 2.3 + seed) });
  }
  b3inst(THREE, g, b3sharedGeo("bg-fleck", () => { const s = new THREE.SphereGeometry(1, 8, 6); s.scale(0.021, 0.011, 0.027); return s; }), b3bgMat("fleck", () => b3phys(THREE, 0xffffff, 0.5, { clearcoat:0.3 })), L, { cols:[0xc7952c, 0x5d7b2c, 0xb35a1c, 0xd2a63c, 0x4b6424, 0x8f3b17], embed:0.004, shadow:false });
}

/* ---------- cheese ---------- */
/* a square slice, softened by the heat: flat over the patty, bending over its rim and running
   down the side in tongues. The unmelted slice is kept as a second shape, so it can melt as you watch. */
function b3cheeseGeo(THREE, seed){
  return b3sharedGeo("bg-cheese" + seed, () => {
    const N = b3lite() ? 34 : 58, HALF = 0.900, RE = 0.832, BR = 0.072, TH = 0.017, S = (N + 1) * (N + 1), pos = new Float32Array(S * 6), flat = new Float32Array(S * 6), idx = [];
    const wide = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5));
    const place = (x, z, off, melt, out) => {
      const a = Math.atan2(z, x), r = Math.hypot(x, z), c = Math.cos(a), s = Math.sin(a), re = RE + 0.012 * Math.sin(a * 3 + 1) + 0.010 * b3vnoise(c * 3, seed, s * 3, 121);
      let over = Math.max(0, r - re); if (!melt){ out[0] = x; out[1] = off - 0.10 * over * over; out[2] = z; return; }
      over *= 1 + 0.62 * b3vnoise(c * 2.6 + seed, 2, s * 2.6, 123) + 0.30 * b3vnoise(c * 7, 3 + seed, s * 7, 125);
      const sag = 0.006 * b3vnoise(x * 6, seed, z * 6, 127) - 0.006 * b3smooth01(0.2, 0.7, r), q = Math.PI / 2 * BR;
      let R, y, nr, ny;
      if (over <= 0){ R = r; y = sag; nr = 0; ny = 1; }
      else if (over < q){ const f = over / BR; R = re + BR * Math.sin(f); y = sag - BR * (1 - Math.cos(f)); nr = Math.sin(f); ny = Math.cos(f); }
      else { const h = over - q; R = re + BR + 0.012 * Math.sin(h * 14 + a * 5) + 0.02 * h; y = sag - BR - h; nr = 1; ny = 0.05; }
      out[0] = c * (R + nr * off); out[1] = y + ny * off; out[2] = s * (R + nr * off);
    };
    const o = [0, 0, 0];
    for (let sd = 0; sd < 2; sd++) for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      const u = wide(i / N * 2 - 1), v = wide(j / N * 2 - 1), m = Math.max(Math.abs(u), Math.abs(v)), d = Math.hypot(u, v), rn = 1 - 0.115 * Math.pow(Math.max(0, d - 0.98) / 0.434, 1.6) * (m > 0.5 ? 1 : 0);
      const x = u * HALF * rn, z = v * HALF * rn, e = Math.max(0, 1 - (1 - m) / 0.055), lip = Math.sqrt(Math.max(0, 1 - e * e)), bead = 1 + 0.75 * Math.exp(-Math.pow((m - 0.93) / 0.045, 2)), k = (sd * (N + 1) * (N + 1) + i * (N + 1) + j) * 3;
      place(x, z, (sd ? -1 : 1) * TH * lip * bead + TH, true, o); pos[k] = o[0]; pos[k + 1] = o[1]; pos[k + 2] = o[2];
      place(x, z, (sd ? -1 : 1) * TH * lip + TH, false, o); flat[k] = o[0]; flat[k + 1] = o[1]; flat[k + 2] = o[2];
      if (i < N && j < N){ const p = sd * S + i * (N + 1) + j, q = p + N + 1; if (sd) idx.push(p, q, p + 1, q, q + 1, p + 1); else idx.push(p, p + 1, q, q, p + 1, q + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx);
    g.setAttribute("position", new THREE.BufferAttribute(flat, 3)); g.computeVertexNormals(); const fn = g.attributes.normal.clone();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.deleteAttribute("normal"); g.computeVertexNormals();
    g.morphAttributes.position = [new THREE.BufferAttribute(flat, 3)]; g.morphAttributes.normal = [fn]; return g;
  });
}
function b3partCheese(THREE, g, seed, turn){
  const m = b3bgMesh(THREE, b3cheeseGeo(THREE, seed), b3bgMat("cheese", () => b3surface(THREE, b3phys(THREE, 0xf6980f, 0.40, { clearcoat:0.42, clearcoatRoughness:0.30, envMapIntensity:0.60, side:THREE.DoubleSide }), "soft", { size:1.3, bump:0.35, shade:0.10, rough:0.4, glow:0.10, thru:0.22 })));
  m.rotation.y = turn; m.userData.noBatch = true; m.updateMorphTargets(); m.morphTargetInfluences[0] = 0; g.add(m); g.userData.melt = m;
}

/* ---------- salad ---------- */
/* one frilly sheet of lettuce. The rim is longer than the leaf it grows on, so it has to fold back and forth */
function b3lettuceGeo(THREE, seed, reach){
  return b3sharedGeo("bg-leaf" + seed, () => {
    const ramp = b3ramp(THREE, [[0, 0xe3e8ae], [0.38, 0xb9d477], [0.72, 0x7fb23c], [1, 0x3f861f]]);
    return b3windGeo(THREE, 17, 290, (u, a, o) => {
      const c = Math.cos(a), s = Math.sin(a), n1 = b3vnoise(c * 1.6 + seed, 1, s * 1.6, 131), n2 = b3vnoise(c * 4 + seed, 2, s * 4, 133), n3 = b3vnoise(c * 9, seed, s * 9, 135);
      const rim = reach * (1 + 0.075 * n1 + 0.055 * n2 + 0.03 * n3), v = 0.005 + 0.995 * Math.pow(u, 0.62), e = b3smooth01(0.70, 1, v), f1 = a * 12 + 2.6 * n1 + seed, f2 = a * 27 + 3.1 * n2 + seed * 2, f3 = a * 58 + 2 * n3;
      const amp = 0.55 + 0.45 * n2 + 0.25, r = v * rim + e * (0.040 * Math.cos(f2) + 0.022 * Math.cos(f1 + 1) + 0.014 * Math.cos(f3)), w = a + e * (0.030 * Math.sin(f2 + 0.8) + 0.02 * Math.sin(f1));
      const y = 0.020 + 0.010 * b3vnoise(c * r * 3.4, seed, s * r * 3.4, 137) + e * amp * (0.046 * Math.sin(f1) + 0.048 * Math.sin(f2) + 0.018 * Math.sin(f3)) - 0.040 * e * e * (0.6 + 1.1 * n1);
      o.x = Math.cos(w) * r; o.y = r < 0.95 ? Math.max(y, 0.016 + 0.10 * Math.max(0, 0.90 - r)) : y; o.z = Math.sin(w) * r;   /* it lies on the layer below, never through it */
      ramp(Math.max(0, Math.min(1, b3smooth01(0.30, 1.0, v) * 0.92 + 0.14 * n2 + 0.10 * e * Math.sin(f2))), o);
    });
  });
}
function b3leafMat(THREE){ return b3bgMat("leaf", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.52, { vertexColors:true, clearcoat:0.18, clearcoatRoughness:0.32, envMapIntensity:0.50, side:THREE.DoubleSide }), "leaf", { size:2.0, bump:0.7, shade:0.20, rough:0.3, tint:0xe9f2b4, tintK:0.32, glow:0.05, thru:0.42 })); }
function b3partLettuce(THREE, g, seed, reach){
  g.add(b3bgMesh(THREE, b3lettuceGeo(THREE, seed, reach), b3leafMat(THREE)));
  const b = b3bgMesh(THREE, b3lettuceGeo(THREE, seed + 3, reach * 0.95), b3leafMat(THREE), 0, 0.014, 0); b.rotation.y = 1.3; g.add(b);
}
/* the cut face of a tomato: skin, wall, wet pockets of seeds, pale heart */
let b3tomFace = null;
function b3tomatoTex(THREE){
  if (b3tomFace) return b3tomFace;
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), R = b3rand, H = N / 2;
  const g = x.createRadialGradient(H, H, 0, H, H, H); g.addColorStop(0, "#f3a58a"); g.addColorStop(0.16, "#ea7a5e"); g.addColorStop(0.45, "#dd4a34"); g.addColorStop(0.80, "#d8392a"); g.addColorStop(0.94, "#c92318"); g.addColorStop(1, "#a81510"); x.fillStyle = g; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++){ const a = R(i * 1.3) * 6.283, r0 = 60 + R(i * 2.9) * 110; x.strokeStyle = "rgba(255,190,160," + (0.05 + R(i) * 0.08) + ")"; x.lineWidth = 1 + R(i * 3.1) * 2; x.beginPath(); x.moveTo(H + Math.cos(a) * r0, H + Math.sin(a) * r0); x.lineTo(H + Math.cos(a) * (r0 + 40), H + Math.sin(a) * (r0 + 40)); x.stroke(); }
  for (let k = 0; k < 5; k++){
    const a = k / 5 * 6.283 + 0.3 * R(k * 3.7), pts = [], sp = 0.44 + 0.08 * R(k * 9);
    for (let i = 0; i <= 26; i++){ const t = i / 26 * 6.283, rr = 0.555 + 0.195 * Math.cos(t) * (1 + 0.1 * R(i + k * 40)), aa = a + sp * Math.sin(t) * (0.72 + 0.28 * Math.cos(t)); pts.push([H + Math.cos(aa) * rr * H, H + Math.sin(aa) * rr * H]); }
    x.save(); x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = "#b8291a"; x.shadowColor = "rgba(120,12,6,.8)"; x.shadowBlur = 9; x.fill(); x.shadowBlur = 0; x.clip();
    const cx = H + Math.cos(a) * 0.56 * H, cy = H + Math.sin(a) * 0.56 * H, q = x.createRadialGradient(cx, cy, 4, cx, cy, 78); q.addColorStop(0, "rgba(226,120,50,.75)"); q.addColorStop(1, "rgba(170,30,16,0)"); x.fillStyle = q; x.fillRect(0, 0, N, N); x.restore();
    for (let i = 0; i < 9; i++){ const aa = a + (R(i * 2.3 + k) - 0.5) * 0.74, rr = (0.44 + 0.26 * R(i * 5.1 + k * 3)) * H, px = H + Math.cos(aa) * rr, py = H + Math.sin(aa) * rr; x.save(); x.translate(px, py); x.rotate(aa + (R(i + k) - 0.5)); x.fillStyle = "rgba(240,150,70,.55)"; x.beginPath(); x.ellipse(0, 0, 14, 10, 0, 0, 7); x.fill(); x.fillStyle = "#f3d690"; x.beginPath(); x.ellipse(0, 0, 9, 5, 0, 0, 7); x.fill(); x.fillStyle = "rgba(190,130,60,.5)"; x.beginPath(); x.ellipse(2, 1.4, 5, 2, 0, 0, 7); x.fill(); x.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return b3tomFace = t;
}
function b3tomatoGeo(THREE){
  return b3sharedGeo("bg-tomato", () => {
    const T = 0.030, g = b3windGeo(THREE, 18, 64, (u, a, o) => {
      const f = u * 18, top = f <= 6, bot = f >= 12, q = top ? f / 6 : bot ? (18 - f) / 6 : 1, t = top || bot ? 0 : (f - 6) / 6 * Math.PI, wob = 1 + 0.022 * Math.sin(a * 5 + 1) + 0.014 * Math.sin(a * 3), r = (top || bot ? Math.max(0.0005, q) * 0.965 : 0.965 + 0.035 * Math.sin(t)) * wob;
      o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = (top ? T : bot ? -T : T * Math.cos(t)) + (top || bot ? -Math.sign(T) * (top ? 1 : -1) * 0.004 * b3smooth01(0.3, 0.6, q) * (1 - b3smooth01(0.72, 0.86, q)) : 0); o.r = o.g = o.b = 1;
    }, true);
    const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), k = 0.495 / Math.max(1, Math.hypot(x, z)); uv[i * 2] = 0.5 + x * k; uv[i * 2 + 1] = 0.5 + z * k; }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.deleteAttribute("color"); return g;
  });
}
function b3tomatoMat(THREE){ return b3bgMat("tomato", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.26, { map:b3tomatoTex(THREE), clearcoat:0.85, clearcoatRoughness:0.10, envMapIntensity:0.70 }), "soft", { size:2.6, bump:0.6, shade:0.12, rough:0.3, glow:0.10, thru:0.38 })); }
function b3partTomato(THREE, g, n, R, ring, a0){
  b3laySlices(THREE, g, 0.032, b3ringSpots(n, ring, a0), i => { const m = b3bgMesh(THREE, b3tomatoGeo(THREE), b3tomatoMat(THREE)); m.scale.set(R * (1 - 0.04 * (i % 2)), 1, R); return m; }, 0.045);
}
/* red onion: each ring is a curved wall, purple outside, white and wet inside */
function b3onionGeo(THREE, k){
  return b3sharedGeo("bg-onion" + k, () => {
    const R = [0.315, 0.250, 0.188, 0.126][k], AZ = 40, C = 10, W = 0.0145, H = 0.021, pos = [], col = [], idx = [], out = new THREE.Color(0x7c2f72), mid = new THREE.Color(0xc58abf), wh = new THREE.Color(0xf6eef0), c = new THREE.Color();
    for (let i = 0; i < AZ; i++){ const a = i / AZ * Math.PI * 2, rr = R * (1 + 0.035 * Math.sin(a * 2 + k * 2) + 0.018 * Math.sin(a * 5 + k)), y0 = 0.006 * Math.sin(a * 3 + k * 1.7);
      for (let j = 0; j < C; j++){ const t = j / C * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t), x = Math.sign(ct) * Math.pow(Math.abs(ct), 0.55) * W, y = Math.sign(st) * Math.pow(Math.abs(st), 0.55) * H, r = rr + x;
        pos.push(Math.cos(a) * r, y + y0, Math.sin(a) * r); c.copy(wh).lerp(mid, 0.18 + 0.5 * b3smooth01(0.0, 0.8, ct)).lerp(out, (k ? 0.55 : 0.95) * b3smooth01(0.55, 0.95, ct)); col.push(c.r, c.g, c.b);
        const i2 = (i + 1) % AZ, j2 = (j + 1) % C; idx.push(i * C + j, i * C + j2, i2 * C + j, i * C + j2, i2 * C + j2, i2 * C + j); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
function b3partOnion(THREE, g, spots){
  const mat = b3bgMat("onion", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.24, { vertexColors:true, clearcoat:0.75, clearcoatRoughness:0.12, envMapIntensity:0.72 }), "soft", { size:3, bump:0.3, shade:0.06, rough:0.2, glow:0.10, thru:0.45 }));
  b3laySlices(THREE, g, 0.024, spots, i => { const o = new THREE.Group(); for (let k = 0; k < 4; k++){ const m = b3bgMesh(THREE, b3onionGeo(THREE, k), mat, 0.010 * Math.sin(i * 3 + k * 2), 0.004 * ((k + i) % 2), 0.010 * Math.cos(i * 2 + k)); m.rotation.y = k * 1.3 + i; o.add(m); } return o; }, 0.05);
}

/* ---------- sauce ---------- */
/* squeezed on under the crown: it pools over the leaf and runs off the edge in slow drops */
function b3partSauce(THREE, g, name){
  const mat = b3bgMat("sauce-" + name, () => b3sauceMaterial(THREE)), sd = 1.7 + name.length * 0.37, RE = 0.855, BR = 0.05;
  const at = (az, s, lift) => { const c = Math.cos(az), n = Math.sin(az), re = RE + 0.03 * Math.sin(az * 4 + sd) + 0.018 * Math.sin(az * 9), q = BR * Math.PI / 2; let R, y, nr, ny;
    if (s < re){ R = s; y = 0.012 * Math.sin(s * 9 + az * 2) * (s / re); nr = 0; ny = 1; } else if (s < re + q){ const f = (s - re) / BR; R = re + BR * Math.sin(f); y = -BR * (1 - Math.cos(f)); nr = Math.sin(f); ny = Math.cos(f); } else { const h = s - re - q; R = re + BR + 0.10 * h; y = -BR - h; nr = 1; ny = 0.1; }
    return new THREE.Vector3(c * (R + nr * lift), y + ny * lift, n * (R + nr * lift)); };
  const m = b3pourCap(THREE, mat, at, { seed:sd, pol0:0.80, az:220, tongues:b3tongues(sd, 9, 0.10, 0.26, 0.085) }); m.userData.noBatch = true; g.add(m); g.userData.flow = m;
}

/* ---------- the stack ---------- */
/* fixed order, bottom to top; what is not chosen is simply skipped */
const B3_STACK = ["bottom", "Extra lettuce", "patty", "Hash brown", "cheese", "Extra patty", "Extra cheese", "Jalapeños", "Extra pickles", "lettuce", "tomato", "Extra tomato", "onion", "Extra onion", "Coleslaw", "Sweet corn", "Crispy onion", "sauce", "top"];
const B3_STACK_H = { bottom:B3_BUN_Y, "Extra lettuce":0.040, patty:B3_PATTY_H, "Hash brown":0.145, cheese:0.030, "Extra patty":B3_PATTY_H, "Extra cheese":0.030, "Jalapeños":0.045, "Extra pickles":0.036, tomato:0.064, "Extra tomato":0.064, onion:0.044, "Extra onion":0.046, Coleslaw:0.085, "Sweet corn":0.070, "Crispy onion":0.072, lettuce:0.044, sauce:0.020 };
function b3burgerPlan(){
  const has = n => (B.extras || []).indexOf(n) >= 0, tp = n => (B.toppings || []).indexOf(n) >= 0, L = [], layers = {}; let y = 0;
  B3_STACK.forEach((id, rank) => {
    const on = id === "cheese" ? /Cheese/i.test(B.base) : id === "onion" ? (B.prefs || []).indexOf("No onion") < 0 : id === "sauce" ? !!B.sauce : /^[a-z]/.test(id) || has(id) || tp(id); if (!on) return;
    L.push({ id:id === "sauce" ? "sauce:" + B.sauce : id, rank, y, top:tp(id) }); layers[id] = y; y += B3_STACK_H[id] || 0;
  });
  return { list:L, layers, topY:layers.top };
}
function b3burgerPart(THREE, g, id){
  const loose = (a, k) => { const r = 0.26 + Math.sqrt(b3rand(k * 1.7 + 3)) * 0.54; return [Math.cos(a) * r, Math.sin(a) * r]; };
  if (id.indexOf("sauce:") === 0) return b3partSauce(THREE, g, id.slice(6));
  switch (id){
    case "bottom": return b3partBottomBun(THREE, g);
    case "patty": return b3partPatty(THREE, g, 1.3);
    case "Extra patty": return b3partPatty(THREE, g, 3.8);
    case "Hash brown": return b3partPatty(THREE, g, 6.4, true);
    case "cheese": return b3partCheese(THREE, g, 1.3, 0.35);
    case "Extra cheese": return b3partCheese(THREE, g, 3.1, 1.12);
    case "tomato": return b3partTomato(THREE, g, 3, 0.440, 0.465, 0.5);
    case "Extra tomato": return b3partTomato(THREE, g, 4, 0.385, 0.520, 1.2);
    case "onion": return b3partOnion(THREE, g, b3ringSpots(4, 0.560, 1.1));
    case "Extra onion": return b3partOnion(THREE, g, b3ringSpots(5, 0.570, 0.3));
    case "lettuce": return b3partLettuce(THREE, g, 1.7, 1.00);
    case "Extra lettuce": return b3partLettuce(THREE, g, 8.2, 0.98);
    case "Extra pickles": return b3laySlices(THREE, g, 0.016, b3ringSpots(9, 0.69, 0.35).concat(b3ringSpots(4, 0.32)), i => b3pickleSlice(THREE, 0.165 + (i % 3) * 0.01, 0.026), 0.06);
    case "Jalapeños": return b3laySlices(THREE, g, 0.020, b3ringSpots(9, 0.72, 0.2).concat(b3ringSpots(4, 0.36)), i => b3jalapenoRing(THREE, i), 0.10);
    case "Coleslaw": return b3heapSlaw(THREE, g, 0.018, loose);
    case "Sweet corn": return b3heapCorn(THREE, g, 0.026, 90, loose);
    case "Crispy onion": return b3heapCrispyOnion(THREE, g, 0.014, loose);
    case "top": return b3partTopBun(THREE, g);
  }
}

/* ---------- the stack in motion ----------
   One record per piece on the plate: its place at rest (y), where it is now (at) and, while it comes or
   goes, a clock. A piece on the move opens the stack above it; everything else follows on soft springs. */
const B3_STK = { gap:0.40, out:2.35, spring:430, damp:35, spread:0.235, most:1.75 };
function b3stkCalm(){ return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
/* what the piece does at t seconds: how far the stack is open, how far out it is, how much sauce has flowed */
function b3stkMove(p){
  const t = p.t, flow = p.id.indexOf("sauce:") === 0;
  if (flow) return p.leave ? { open:b3smooth01(0, 0.14, t) * (1 - b3smooth01(0.30, 0.50, t)), slide:0, flow:1 - b3smooth01(0.06, 0.34, t), end:0.5 } : { open:b3smooth01(0, 0.16, t) * (1 - b3smooth01(0.46, 0.70, t)), slide:0, flow:Math.max(0, Math.min(1, (t - 0.08) / 0.70)), end:0.80 };
  if (p.leave){ const k = Math.max(0, Math.min(1, (t - 0.06) / 0.34)); return { open:b3smooth01(0, 0.15, t) * (1 - b3smooth01(0.28, 0.48, t)), slide:k * k * k, flow:1, end:0.50 }; }
  const k = Math.max(0, Math.min(1, (t - 0.06) / 0.40)); return { open:b3smooth01(0, 0.17, t) * (1 - b3smooth01(0.38, 0.60, t)), slide:Math.pow(1 - k, 3), flow:1, end:p.g.userData.melt ? 1.15 : 0.62, melt:b3smooth01(0.46, 1.10, t) };
}
/* a piece taken off is kept, so putting it back (or the next burger) costs nothing */
const B3_BGPOOL = {};
function b3stkDrop(p){ if (p.g.parent) p.g.parent.remove(p.g); p.g.userData.topping = null; p.g.children.slice().forEach(o => { if (o.userData.outline) p.g.remove(o); }); B3_BGPOOL[p.id] = p.g; }
function b3stkPiece(THREE, id){
  let g = B3_BGPOOL[id];
  if (g){ delete B3_BGPOOL[id]; g.visible = true; g.scale.setScalar(1); g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); if (g.userData.flow) g.userData.flow.geometry.setDrawRange(0, Infinity); if (g.userData.melt) g.userData.melt.morphTargetInfluences[0] = 0; return g; }
  g = new THREE.Group(); b3burgerPart(THREE, g, id); b3batch(THREE, g); return g;
}
/* bring the pieces on the plate in line with the order. animate: only what changed moves */
function b3stkSync(THREE, animate){
  const old = b3.stk, S = b3.stk = { list:[], ex:old && old.ex || null, more:old ? old.more : 0 }, plan = b3burgerPlan(), calm = b3stkCalm(), move = animate && !calm, have = new Map(((old && old.list) || []).map(p => [p.id, p]));
  if (!animate && old) have.forEach(p => { if (p.g.parent) b3stkDrop(p); });
  let late = 0;
  plan.list.forEach((w, i) => {
    let p = animate ? have.get(w.id) : null;
    if (p){
      have.delete(w.id); if (w.y > p.y) p.rise = true; p.y = w.y;
      if (p.leave){ const s = b3stkMove(p).slide; p.leave = false; if (w.top) p.g.userData.topping = w.id; p.t = p.id.indexOf("sauce:") === 0 ? 0 : 0.06 + 0.40 * (1 - Math.cbrt(s)); }
    } else {
      const g = b3stkPiece(THREE, w.id);
      (w.top ? b3.parts.toppings : b3.parts.base).add(g); if (w.top) g.userData.topping = w.id;
      const was = !animate && have.get(w.id); p = { id:w.id, rank:w.rank, g, y:w.y, at:was ? was.at : w.y, v:0, t:null, leave:false, side:1, rise:false };
      if (move){ p.t = -0.07 * late++; p.at = null; g.visible = false; }
    }
    if (w.top){ p.g.userData.c = [0, 0]; p.g.userData.y = w.y + (B3_STACK_H[w.id] || 0) / 2; }
    p.i = i; S.list.push(p);
  });
  if (animate) have.forEach(p => {
    if (!move){ b3stkDrop(p); return; }
    if (!p.leave){ const m = p.t === null ? null : b3stkMove(p); p.leave = true; p.side = -1; p.g.userData.topping = null; if (m && m.slide > 0){ p.side = 1; p.t = 0.06 + 0.34 * Math.cbrt(m.slide); } else p.t = 0; }
    S.list.push(p);
  });
  S.list.sort((a, b) => a.rank - b.rank || (b.leave ? 1 : 0) - (a.leave ? 1 : 0));
  S.moving = S.list.filter(p => p.t !== null).length; S.busy = true;
  if (!move && !(S.ex && !calm)) b3stkRest(); else b3touch(3);
}
/* everything exactly in its place */
function b3stkRest(){
  const S = b3.stk; if (!S) return;
  S.list = S.list.filter(p => { if (p.leave) b3stkDrop(p); return !p.leave; }); S.ex = null; S.more = 0; S.busy = false;
  S.list.forEach(p => { p.t = null; p.v = 0; p.at = p.y; p.rise = false; p.g.visible = true; p.g.scale.setScalar(1); p.g.rotation.set(0, 0, 0); p.g.position.set(0, p.y, 0); if (p.g.userData.flow) p.g.userData.flow.geometry.setDrawRange(0, Infinity); if (p.g.userData.melt) p.g.userData.melt.morphTargetInfluences[0] = 0; });
  b3touch(3);
}
/* the camera is always set for the finished burger, whatever is in the air right now */
function b3stkPose(){
  const S = b3.stk; if (!S || B.kind !== "burger") return () => {};
  const keep = S.list.map(p => [p, p.g.position.clone(), p.g.rotation.clone(), p.g.scale.x, p.g.visible]);
  S.list.forEach(p => { p.g.position.set(0, p.y, 0); p.g.rotation.set(0, 0, 0); p.g.scale.setScalar(1); p.g.visible = !p.leave; });
  return () => keep.forEach(q => { q[0].g.position.copy(q[1]); q[0].g.rotation.copy(q[2]); q[0].g.scale.setScalar(q[3]); q[0].g.visible = q[4]; });
}
/* take the burger apart for a look: "look" lifts the layers, holds, and lets them down again; "build" starts apart and comes together */
function b3stkExplode(how){
  const S = b3.stk; if (!S || B.kind !== "burger" || b3stkCalm()) return false;
  if (S.ex && how === "look"){ if (S.ex.how === "look" && S.ex.t > 0.6 && S.ex.t < B3_HOLD) S.ex.t = B3_HOLD; return true; }
  S.ex = { how, t:0 }; S.busy = true;
  if (how === "build"){ const g = b3stkSpread(S); S.list.forEach((p, i) => { p.at = p.y + g * i; p.v = 0; p.g.position.y = p.at; }); S.more = g * (S.list.length - 1); b3applyCam(true); }
  b3touch(3); return true;
}
const B3_HOLD = 1.6;   /* seconds until a burger that was taken apart closes again */
function b3stkSpread(S){ return Math.min(B3_STK.spread, B3_STK.most / Math.max(1, S.list.length - 1)); }
function b3stkApart(ex, i, n){
  if (ex.how === "build") return 1 - b3smooth01(0.20 + 0.045 * i, 0.56 + 0.045 * i, ex.t);
  return b3smooth01(0.012 * (n - i), 0.36 + 0.012 * (n - i), ex.t) * (1 - b3smooth01(B3_HOLD + 0.03 * i, B3_HOLD + 0.34 + 0.03 * i, ex.t));
}
function b3stkBusy(){ return !!(b3 && b3.stk && B.kind === "burger" && b3.stk.busy); }
function b3stkUpdate(dt){
  const S = b3 && b3.stk; if (!S || !S.busy || B.kind !== "burger") return;
  b3touch();
  const L = S.list, n = L.length, ex = S.ex, movers = L.filter(p => p.t !== null), gap = B3_STK.gap / Math.max(1, movers.length * 0.5), spread = b3stkSpread(S), ca = Math.cos(b3.ry), sa = Math.sin(b3.ry);
  let lift = 0, fan = 0, still = true, more = 0, landed = false;
  if (ex){ ex.t += dt; still = false; }
  movers.forEach(p => { p.t += dt; p.m = b3stkMove(p); fan = Math.max(fan, p.m.open); });
  L.forEach((p, i) => {
    const m = p.t !== null ? p.m : null, e = ex ? b3stkApart(ex, i, n) : 0;
    const want = p.y + lift + fan * 0.020 * i + e * spread * i + (m && !p.g.userData.flow ? m.open * gap * 0.42 : 0);
    if (p.at === null) p.at = want; if (i === n - 1) more = Math.max(0, want - p.y);
    for (let k = 0, m2 = Math.ceil(dt / 0.009), h = dt / m2; k < m2; k++){ p.v += ((want - p.at) * B3_STK.spring - p.v * B3_STK.damp) * h; p.at += p.v * h; }
    /* a layer lands on the one below; it cannot sink into it (one that is still being lifted to a higher place comes from below) */
    if (p.rise && p.at >= p.y - 0.004) p.rise = false;
    if (!p.rise && p.at < p.y - 0.004){ p.at = p.y - 0.004; if (p.v < -0.5) landed = true; p.v *= -0.16; }
    if (Math.abs(want - p.at) > 0.0008 || Math.abs(p.v) > 0.006) still = false;
    let x = 0, z = 0, y = p.at, s = 1, roll = 0;
    if (m){
      still = false; const o = m.slide * B3_STK.out * p.side; x = ca * o; z = sa * o; y += 0.16 * Math.sin(Math.PI * Math.min(1, m.slide)) ; roll = -m.slide * 0.42 * p.side; s = 1 - 0.55 * b3smooth01(0.55, 1, m.slide);
      p.g.visible = p.t > 0 && m.slide < 0.995 && (m.flow > 0.001);
      if (p.g.userData.flow){ const q = p.g.userData.flow.geometry; q.setDrawRange(0, m.flow >= 1 ? Infinity : Math.floor(q.index.count * m.flow / 3) * 3); }
      if (p.g.userData.melt) p.g.userData.melt.morphTargetInfluences[0] = p.leave ? 0.35 * m.slide : 1 - m.melt;
      lift += m.open * gap;
      if (p.t >= m.end){ if (p.leave) p.gone = true; else { p.t = null; p.g.visible = true; } }
    }
    p.g.position.set(x, y, z); p.g.scale.setScalar(s); p.g.rotation.set(sa * -roll, 0, ca * roll);
  });
  if (landed && !b3.squash) b3.squash = 0.35;
  if (L.some(p => p.gone)) S.list = L.filter(p => { if (p.gone) b3stkDrop(p); return !p.gone; });
  if (ex && ex.t > (ex.how === "build" ? 0.60 : B3_HOLD + 0.38) + 0.045 * n){ S.ex = null; }
  S.more += (more - S.more) * (1 - Math.exp(-dt * 13)); if (!more && S.more < 0.002) S.more = 0; if (S.more) still = false;
  if (still) b3stkRest();
}
/* while the layers are apart the camera steps back just far enough to hold them all; S.more is how much taller the stack stands */
function b3stkCam(out){
  const S = b3 && b3.stk; if (!S || !S.more || B.kind !== "burger") return out;
  const H = (S.list.length ? S.list[S.list.length - 1].y : 0.8) + 0.62 + S.more, h = b3.renderer.domElement.clientHeight || 400, need = H / (1 - Math.min(0.3, 84 / h)) / (2 * Math.tan(b3.cam.fov * Math.PI / 360));
  out.dist = Math.max(out.dist, need); out.y += S.more * 0.5; return out;
}
/* the plate; the food on it is laid by the stack */
function b3buildBurgerBase(THREE, root){ b3sidePlate(THREE, root, 1.25); }
