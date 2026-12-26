/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the modular waffle
   Shape + layers + filling + poured sauce, each its own part.
   B3_W always describes the waffle on the plate; every scoop, sauce and
   topping reads its height from here, so nothing is modelled per recipe.
   All heights are those of the TOP waffle; the stack underneath lifts it (b3.lift).
   Loaded after studio-food.js, before studio-engine.js.
   ============================================================ */

/* ---------- shapes ----------
   D(x,z) is the distance inside the outline (negative outside), P the pocket pitch,
   OX/OZ where a ridge crosses, BX/BZ the half size, SEATS where scoops like to sit. */
function b3rrect(hx, hz, cr){
  return (x, z) => { const qx = Math.abs(x) - hx + cr, qz = Math.abs(z) - hz + cr; return cr - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0); };
}
/* a biscuit-cutter edge: one shallow scallop for every pocket */
function b3fluted(D, P, deep){
  return (x, z) => { const d = D(x, z), t = Math.abs(x) > Math.abs(z) ? z : x; return d - deep * (0.5 - 0.5 * Math.cos(Math.PI * 2 * t / P)) * (1 - b3smooth01(0.02, 0.26, d)); };
}
const B3_SHAPES = {
  /* five by five, thin crisp ridges */
  Classic: { P:0.47, OX:0.235, OZ:0.235, BX:1.27, BZ:1.27, FLOOR:0.272, TOP:0.545, WALL:0.052, RIM:0.138, D:b3rrect(1.27, 1.27, 0.15) },
  /* a thick brick of a waffle with few, very deep pockets */
  Belgian: { P:0.64, OX:0, OZ:0.32, BX:1.42, BZ:1.10, FLOOR:0.300, TOP:0.730, WALL:0.078, RIM:0.140, RT:0.056, ROLL:0.105, D:b3rrect(1.42, 1.10, 0.13) },
  /* the full round iron, flatter, with part-pockets all along its rim */
  Round:   { P:0.45, OX:0.225, OZ:0.225, BX:1.41, BZ:1.41, FLOOR:0.272, TOP:0.505, WALL:0.050, RIM:0.120, fine:1, D:(x, z) => 1.41 - Math.hypot(x, z) },
  Heart:   { P:0.44, OX:0, OZ:0.06, BX:1.46, BZ:1.38, FLOOR:0.278, TOP:0.535, WALL:0.050, RIM:0.125, fine:1, D:b3heartDist,
    SEATS:{ 1:[[0, 0, -0.10, 1.10]], 2:[[-0.54, 0, -0.30, 0.98], [0.54, 0, -0.34, 0.98]], 3:[[-0.55, 0, -0.42, 0.92], [0.55, 0, -0.42, 0.92], [0, 0, 0.38, 0.92]] } },
  /* cocoa batter on a finer iron: six by six, a fluted edge and chocolate chips baked into the ridges */
  "Chocolate batter": { P:0.40, OX:0, OZ:0, BX:1.29, BZ:1.29, FLOOR:0.275, TOP:0.500, WALL:0.050, RIM:0.150, ROLL:0.075, chips:1, fine:1, D:b3fluted(b3rrect(1.29, 1.29, 0.20), 0.40, 0.050),
    RAMP:[0xa9744e, 0x7d4a2c, 0x59321c, 0x3b1d10, 0x230f08], KEEP:1 }
};
const B3_SHAPE_NAMES = Object.keys(B3_SHAPES), B3_MAX_LAYERS = 3, B3_MAX_QTY = 3;
const B3_W = Object.assign({ RT:0.044, ROLL:0.085, BOT:0.133, NAME:"Classic", N:1, GAP:0, STEP:0, UP:0 }, B3_SHAPES.Classic);
/* fruit and cream chosen as toppings also go between the layers, which then sit further apart */
function b3fillWith(){ const has = n => B.toppings.includes(n); return { cream:has("Whipped cream"), straw:has("Fresh strawberry"), blue:has("Blueberry") }; }
function b3setShape(){
  const n = B.kind === "waffle" && B3_SHAPES[B.shape] ? B.shape : "Classic", f = b3fillWith();
  Object.assign(B3_W, { SEATS:null, fine:0, chips:0, RAMP:null, KEEP:0, RT:0.044, ROLL:0.085 }, B3_SHAPES[n], { NAME:n, N:B.kind === "waffle" ? Math.max(1, Math.min(B3_MAX_LAYERS, B.layers || 1)) : 1 });
  B3_W.GAP = f.straw ? 0.200 : f.blue ? 0.110 : f.cream ? 0.095 : 0.062;
  B3_W.STEP = B3_W.TOP - B3_W.BOT + B3_W.GAP; B3_W.UP = (B3_W.N - 1) * B3_W.STEP;
  if (B.kind === "sundae") b3setCup();
}

/* the heart: a smoothed outline turned into a distance table */
let b3heartTab = null;
function b3heartOutline(){
  let L = []; const N = 260;
  for (let i = 0; i < 2000; i++){ const t = i / 2000 * Math.PI * 2; L.push([16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
  const cum = [0]; for (let i = 1; i <= L.length; i++){ const a = L[i - 1], b = L[i % L.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const out = []; let k = 0; for (let i = 0; i < N; i++){ const s = i / N * cum[L.length]; while (cum[k + 1] < s) k++; const u = (s - cum[k]) / (cum[k + 1] - cum[k] || 1), a = L[k], b = L[(k + 1) % L.length]; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
  /* dough never bakes to a point: round off the tip and the notch */
  let q = out; for (let r = 0; r < 34; r++) q = q.map((p, i) => { const a = q[(i + N - 1) % N], b = q[(i + 1) % N]; return [(a[0] + b[0]) * 0.25 + p[0] * 0.5, (a[1] + b[1]) * 0.25 + p[1] * 0.5]; });
  const xs = q.map(p => p[0]), zs = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return q.map(p => [((p[0] - x0) / (x1 - x0) * 2 - 1) * 1.46, ((p[1] - z0) / (z1 - z0) * 2 - 1) * 1.38]);
}
function b3heartDist(x, z){
  const N = 121, R = 1.9;
  if (!b3heartTab){
    const L = b3heartOutline(), T = b3heartTab = new Float32Array(N * N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){
      const px = (i / (N - 1) * 2 - 1) * R, pz = (j / (N - 1) * 2 - 1) * R; let m = 1e9, inside = false;
      for (let k = 0, h = L.length - 1; k < L.length; h = k++){ const a = L[h], b = L[k], ex = b[0] - a[0], ez = b[1] - a[1], u = Math.max(0, Math.min(1, ((px - a[0]) * ex + (pz - a[1]) * ez) / (ex * ex + ez * ez))), dx = px - a[0] - ex * u, dz = pz - a[1] - ez * u; m = Math.min(m, dx * dx + dz * dz);
        if ((a[1] > pz) !== (b[1] > pz) && px < ex * (pz - a[1]) / ez + a[0]) inside = !inside; }
      T[i * N + j] = Math.sqrt(m) * (inside ? 1 : -1);
    }
  }
  const T = b3heartTab, fx = Math.max(0, Math.min(N - 1.001, (x / R + 1) / 2 * (N - 1))), fz = Math.max(0, Math.min(N - 1.001, (z / R + 1) / 2 * (N - 1))), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = i * N + j;
  return (T[k] * (1 - v) + T[k + 1] * v) * (1 - u) + (T[k + N] * (1 - v) + T[k + N + 1] * v) * u;
}

/* ---------- surface maths of the waffle on the plate ---------- */
function b3waffleEdgeDist(x, z){ return B3_W.D(x, z); }
function b3cellOf(x, z){ return [Math.floor((x - B3_W.OX) / B3_W.P), Math.floor((z - B3_W.OZ) / B3_W.P)]; }
function b3cellMid(ix, iz){ return [B3_W.OX + (ix + 0.5) * B3_W.P, B3_W.OZ + (iz + 0.5) * B3_W.P]; }
/* how far inside a pocket this point is, measured from the edge of the ridge top.
   Pockets stop at the rim, so round and heart waffles get part-pockets along their edge. */
function b3pocketIn(x, z){
  const P = B3_W.P, c = b3cellOf(x, z), m = b3cellMid(c[0], c[1]), h = P / 2 - B3_W.RT, r = 0.055;
  const qx = Math.abs(x - m[0]) - (h - r), qz = Math.abs(z - m[1]) - (h - r);
  const a = r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0), b = B3_W.D(x, z) - B3_W.RIM, k = Math.max(0, 0.05 - Math.abs(a - b)) / 0.05;
  return Math.min(a, b) - k * k * 0.0125;
}
/* from the ridge down to the pocket floor: a small crisp shoulder, a straight steep wall, a small fillet */
function b3wallDrop(q){ const u = Math.max(0, Math.min(1, q / B3_W.WALL)), e = 0.17; return u < e ? u * u / (2 * e * (1 - e)) : u > 1 - e ? 1 - (1 - u) * (1 - u) / (2 * e * (1 - e)) : (u - e / 2) / (1 - e); }
/* the pockets that are deep enough to hold something */
function b3cells(){
  const S = B3_SHAPES[B3_W.NAME]; if (S.cells) return S.cells;
  const out = [], n = Math.ceil(1.6 / B3_W.P);
  for (let ix = -n - 1; ix <= n; ix++) for (let iz = -n - 1; iz <= n; iz++){ const m = b3cellMid(ix, iz); let q = -1; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) q = Math.max(q, b3pocketIn(m[0] + i * 0.06, m[1] + j * 0.06)); if (q > 0.058) out.push({ ix, iz }); }
  return S.cells = out;
}
function b3waffleTopY(x, z, edge){
  const d = edge === undefined ? b3waffleEdgeDist(x, z) : edge, q = b3pocketIn(x, z);
  let y = B3_W.TOP - 0.007 * b3smooth01(-0.03, 0, q) - (B3_W.TOP - 0.007 - B3_W.FLOOR) * b3wallDrop(q);
  if (d < B3_W.ROLL){ const k = Math.max(0, Math.min(1, 1 - d / B3_W.ROLL)); y -= B3_W.ROLL * (1 - Math.sqrt(1 - k * k)); }
  return y;
}
/* the flavour spread fills every pocket to its own level */
function b3spreadLevel(ix, iz){ return B3_W.FLOOR + 0.034 + 0.038 * b3rand(ix * 7.3 + iz * 3.1 + 40); }
function b3waffleSurfY(x, z){
  const y = b3waffleTopY(x, z); if (b3pocketIn(x, z) <= 0) return y;
  const c = b3cellOf(x, z); return Math.max(y, b3spreadLevel(c[0], c[1]));
}
/* where something with this footprint comes to rest: on the ridges if it spans them */
function b3waffleRestY(x, z, r){
  let y = b3waffleSurfY(x, z); if (r < 0.03) return y;
  for (let k = 0; k < 6; k++){ const a = k * Math.PI / 3; y = Math.max(y, b3waffleSurfY(x + Math.cos(a) * r, z + Math.sin(a) * r)); }
  return y;
}
function b3waffleSideOut(y){
  const t = Math.max(0, Math.min(1, (B3_W.TOP - B3_W.ROLL - y) / (B3_W.TOP - B3_W.ROLL - B3_W.BOT)));
  return 0.020 * Math.sin(Math.PI * t) + 0.020 * Math.exp(-Math.pow((t - 0.52) / 0.09, 2)) - 0.075 * b3smooth01(0.72, 1, t);
}
/* the same, all the way down a stack: over the filling and along the waffles below */
function b3stackOut(y){
  if (B3_W.N < 2) return b3waffleSideOut(y);
  while (y < B3_W.BOT - B3_W.GAP) y += B3_W.STEP;
  return Math.max(0.004, y > B3_W.TOP - B3_W.ROLL ? 0 : b3waffleSideOut(y), y < B3_W.BOT + 0.06 ? 0.022 : 0);
}
const B3_PLATE = 0.93;   /* a plate just big enough, so the waffle fills the picture */
function b3plateY(r){ r /= B3_PLATE; return r < 1.62 ? 0.130 : 0.130 + 0.085 * b3smooth01(1.62, 2.0, r); }
/* direction in which the edge comes closer */
function b3waffleOut(x, z){ const e = 0.03, D = B3_W.D, a = D(x - e, z) - D(x + e, z), b = D(x, z - e) - D(x, z + e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; }
/* keep a point at least m inside the outline, sliding it along the edge */
function b3clampWaffleXZ(x, z, m){
  for (let k = 0; k < 14; k++){ const d = B3_W.D(x, z); if (d >= m - 0.002) return [x, z]; const n = b3waffleOut(x, z), s = Math.min(0.5, m - d); x -= n[0] * s; z -= n[1] * s; }
  for (let k = 0; k < 24 && B3_W.D(x, z) < m; k++){ x *= 0.88; z *= 0.88; }
  return [x, z];
}
/* the point on the outline in a compass direction, and which way it faces */
function b3outlineAt(az){
  const c = Math.cos(az), s = Math.sin(az); let a = 0.2, b = 2.0;
  for (let i = 0; i < 18; i++){ const r = (a + b) / 2; if (B3_W.D(c * r, s * r) > 0) a = r; else b = r; }
  const n = b3waffleOut(c * a, s * a); return { x:c * a, z:s * a, nx:n[0], nz:n[1] };
}

/* ---------- baked waffle ---------- */
function b3rampColor(THREE, hexes){
  const c = hexes.map(h => new THREE.Color(h));
  return (t, out) => { const f = Math.max(0, Math.min(0.9999, t)) * (c.length - 1), i = Math.floor(f); return out.copy(c[i]).lerp(c[i + 1], f - i); };
}
/* One mesh per shape, shared by every layer. A grid that is dense on the pocket walls is
   cut along the outline; the rolled rim and the crusty side then grow out of that cut. */
const b3waffleGeoCache = {};
function b3waffleGeo(THREE){
  const W = B3_W; if (b3waffleGeoCache[W.NAME]) return b3waffleGeoCache[W.NAME];
  /* lines of the grid, measured from the middle of a ridge: close together where the wall drops */
  const lite = b3lite(), r0 = W.RT, w0 = W.WALL;
  let half = lite ? [0, r0 * 0.8].concat([0.08, 0.30, 0.62, 0.92, 1.10].map(k => r0 + w0 * k), [r0 + w0 + 0.05]) : [0, r0 * 0.6, r0 * 0.9].concat([0.03, 0.12, 0.25, 0.42, 0.60, 0.77, 0.90, 1.0, 1.12].map(k => r0 + w0 * k), [0.03, 0.065, 0.105, 0.15].map(k => r0 + w0 + k));
  if (W.fine){ half = half.filter(h => h < r0 + w0 * 1.05); const gap = lite ? 0.030 : 0.0175; for (let h = half[half.length - 1] + gap; h < 0.4; h += gap) half.push(h); }
  const line = (o, b) => {
    const L = [], n = Math.ceil((b + W.P) / W.P); half = half.filter(h => h < W.P / 2 - 0.008);
    for (let k = -n; k < n; k++){ half.forEach(h => L.push(o + k * W.P + h)); L.push(o + (k + 0.5) * W.P); half.slice(1).reverse().forEach(h => L.push(o + (k + 1) * W.P - h)); }
    const m = L.filter(v => Math.abs(v) <= b), lo = L.filter(v => v < -b).pop(), hi = L.find(v => v > b); return [lo].concat(m, [hi]);
  };
  const X = line(W.OX, W.BX - W.ROLL - 0.003), Z = line(W.OZ, W.BZ - W.ROLL - 0.003), NZ = Z.length;
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
  const ramp = b3rampColor(THREE, W.RAMP || [0xfae3ac, 0xf0c679, 0xd99d49, 0xb06b26, 0x6f3611]);
  const n = (x, y, z, f, sd) => b3vnoise(x * f, y * f, z * f, sd);
  const paint = (t, ao) => { ramp(t, c); col.push(c.r * ao, c.g * ao * (0.94 + 0.06 * ao), c.b * ao * (0.86 + 0.14 * ao)); };
  /* a point of the baked top: d inside the outline */
  const put = (x, z, d) => {
    const sx = 0.0065 * n(x, 1, z, 3.6, 71), sz = 0.0065 * n(x, 2, z, 3.6, 73), q = b3pocketIn(x + sx, z + sz);
    let y = d < 0.14 ? b3waffleTopY(x, z, d) : b3waffleTopY(x + sx, z + sz);
    const h = Math.max(0, Math.min(1, (y - W.FLOOR) / (W.TOP - W.FLOOR)));
    const n1 = n(x, 0.4, z, 1.7, 17), n2 = n(x, 1.3, z, 5.2, 23), n3 = n(x, 2.2, z, 14, 31);
    y += 0.006 * n1 * h + 0.0040 * n2 + 0.0040 * n3 * (0.4 + 0.6 * h);
    y -= 0.012 * Math.max(0, n(x, 3.3, z, 19, 37) - 0.42) * 2;       /* burst air bubbles */
    const edge = 1 - b3smooth01(0, 0.16, d), w = (0.016 * n(x, 0.3, z, 2.6, 61) + 0.010 * n(x, 0.9, z, 7.5, 67)) * edge, r = Math.hypot(x, z) || 1;
    pos.push(x + x / r * w, y, z + z / r * w); { const dn = (W.TOP - y) * 0.85; uv.push(x + dn, z + dn); }   /* the slant keeps the crumb from smearing down the pocket walls */
    /* the iron browns what it touches: ridge tops and pocket floors; steamed walls stay pale */
    const lip = Math.exp(-Math.pow((q + 0.004) / 0.018, 2));
    const top = h > 0.93 || d < 0.1 ? 1 : 0, wall = b3smooth01(0.02, 0.3, h) * (1 - b3smooth01(0.72, 0.95, h)) * (d < 0.1 ? 0 : 1);
    let t = top ? 0.56 + 0.27 * n1 + 0.19 * n2 : 0.53 + 0.10 * n1 + 0.12 * n2;
    t = t * (1 - wall) + (0.20 + 0.10 * (1 - h) + 0.07 * n2) * wall + 0.15 * lip * h + 0.08 * n3 + 0.12 * edge * (0.7 + 0.6 * n2);
    const ao = h > 0.95 || d < 0.1 ? 1 : 0.46 + 0.54 * Math.pow(h, 0.85) + 0.30 * b3smooth01(0.05, 0.16, q) * (1 - h);
    paint(t, Math.min(1, ao));
    return pos.length / 3 - 1;
  };
  const cut = W.ROLL + 0.004, dist = new Float32Array(X.length * NZ), vid = new Int32Array(X.length * NZ).fill(-1), edgeV = new Map(), segs = [];
  X.forEach((x, i) => Z.forEach((z, j) => { dist[i * NZ + j] = W.D(x, z) - cut; }));
  const V = k => vid[k] >= 0 ? vid[k] : (vid[k] = put(X[Math.floor(k / NZ)], Z[k % NZ], dist[k] + cut));
  const cross = (p, q) => {   /* where a grid edge meets the outline */
    const key = p < q ? p * 1e6 + q : q * 1e6 + p; if (edgeV.has(key)) return edgeV.get(key);
    const u = dist[p] / (dist[p] - dist[q]), xa = X[Math.floor(p / NZ)], za = Z[p % NZ], xb = X[Math.floor(q / NZ)], zb = Z[q % NZ], v = put(xa + (xb - xa) * u, za + (zb - za) * u, cut); edgeV.set(key, v); return v;
  };
  const tri = (a, b, d) => {
    const T = [a, b, d], poly = []; let from = -1, to = -1;
    T.forEach((p, i) => { const q = T[(i + 1) % 3], ip = dist[p] > 0, iq = dist[q] > 0; if (ip) poly.push(V(p)); if (ip !== iq){ const v = cross(p, q); poly.push(v); if (ip) from = v; else to = v; } });
    for (let i = 2; i < poly.length; i++) idx.push(poly[0], poly[i - 1], poly[i]);
    if (from >= 0 && from !== to) segs.push([from, to]);
  };
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < NZ - 1; j++){ const a = i * NZ + j, b = a + NZ; if ((i + j) % 2){ tri(a, a + 1, b); tri(b, a + 1, b + 1); } else { tri(a, a + 1, b + 1); tri(a, b + 1, b); } }
  const inner = idx.length;
  /* rim and side: one column of points for every point of the cut */
  const RIM = lite ? 4 : 8, ROWS = lite ? 9 : 16, y0 = W.TOP - W.ROLL, cols = new Map();
  const column = v => {
    if (cols.has(v)) return cols.get(v);
    const x0 = pos[v * 3], z0 = pos[v * 3 + 2], o = b3waffleOut(x0, z0), nx = o[0], nz = o[1], L = [v];
    for (let k = 1; k <= RIM; k++){ const a = k / RIM * Math.PI / 2, d = W.ROLL * (1 - Math.sin(a)), s = cut - d; L.push(put(x0 + nx * s, z0 + nz * s, d)); }
    const e = L[RIM] * 3, x = pos[e], z = pos[e + 2];
    for (let k = 1; k <= ROWS; k++){
      const t = k / ROWS, n1 = n(x, t * 0.5, z, 3.2, 81), n2 = n(x, t * 0.42, z, 9, 83), n3 = n(x, t * 0.42, z, 21, 87);
      const y = y0 + (W.BOT - y0) * t, seam = Math.exp(-Math.pow((t - 0.52 - 0.05 * n1) / 0.075, 2));
      const f = b3waffleSideOut(y) + seam * (0.010 + 0.020 * n2) + 0.007 * n2 + 0.006 * n3 - 0.016 * Math.max(0, n3 - 0.4) * 2;
      pos.push(x + nx * f, y, z + nz * f); uv.push(x + nx * t * 0.42, z + nz * t * 0.42);
      const tone = 0.42 + 0.17 * n1 + 0.13 * n2 + 0.06 * n3 - 0.26 * seam + 0.18 * Math.pow(Math.abs(t - 0.5) * 2, 2);
      paint(tone, (1 - 0.50 * b3smooth01(0.70, 1, t)) * (0.93 + 0.07 * n2)); L.push(pos.length / 3 - 1);
    }
    cols.set(v, L); return L;
  };
  segs.forEach(s => { const p = column(s[0]), q = column(s[1]); for (let k = 0; k < p.length - 1; k++) idx.push(q[k], p[k], p[k + 1], q[k], p[k + 1], q[k + 1]); });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.b3cached = true;
  /* under another waffle only the crust can be seen: same points, without the pockets */
  const crust = g.userData.crust = new THREE.BufferGeometry(); ["position", "normal", "uv", "color"].forEach(k => crust.setAttribute(k, g.attributes[k])); crust.setIndex(idx.slice(inner)); crust.userData.b3cached = true;
  return b3waffleGeoCache[W.NAME] = g;
}
/* skin of sauce or spread lying in pockets. list: {ix, iz, y, cover} */
function b3pocketFill(THREE, list, mat){
  const pos = [], idx = [], N = b3lite() ? 9 : 13, P = B3_W.P, H = P / 2 - 0.018;
  list.forEach(o => {
    const m = b3cellMid(o.ix, o.iz), cx = m[0], cz = m[1], s = o.ix * 5.1 + o.iz * 9.7 + (o.seed || 0), b = pos.length / 3, q = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      const x = cx + (i / N * 2 - 1) * H, z = cz + (j / N * 2 - 1) * H, a = Math.atan2(z - cz, x - cx), r = Math.hypot(x - cx, z - cz); q.push(b3pocketIn(x, z));
      let y = o.y + 0.010 * b3vnoise(x * 6, s, z * 6, 91) + 0.004 * Math.sin(r * 30 + a + s) + 0.016 * (1 - b3smooth01(0.035, 0.095, q[q.length - 1]));
      if (o.cover < 1){ const e = 1.22 * H * o.cover * (1 + 0.16 * Math.sin(a * 2 + s) + 0.10 * Math.sin(a * 3 - s)); y -= 0.09 * Math.pow(b3smooth01(e * 0.55, e * 1.25, r), 1.6); }
      pos.push(x, y, z);
    }
    /* nothing may stick out of the crust where the rim cuts a pocket short */
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){ const p = i * (N + 1) + j, c = p + N + 1; if (Math.max(q[p], q[p + 1], q[c], q[c + 1]) > -0.05) idx.push(b + p, b + p + 1, b + c, b + c, b + p + 1, b + c + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
/* hand-made stoneware: warm white glaze with iron flecks */
let b3plateTexCache = null;
function b3plateTex(THREE){
  if (b3plateTexCache) return b3plateTexCache;
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), R = b3rand; x.fillStyle = "#f6f0e8"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 60; i++){ const r = 30 + R(i * 7.7) * 60, px = r + R(i * 3.1) * (N - 2 * r), py = r + R(i * 5.3) * (N - 2 * r), g = x.createRadialGradient(px, py, 0, px, py, r), q = i % 2 ? "255,252,246" : "206,186,164"; g.addColorStop(0, "rgba(" + q + ",.22)"); g.addColorStop(1, "rgba(" + q + ",0)"); x.fillStyle = g; x.fillRect(0, 0, N, N); }
  for (let i = 0; i < 420; i++){ x.fillStyle = "rgba(" + (i % 4 ? "124,86,56," : "70,44,28,") + (0.16 + 0.34 * R(i * 2.3)) + ")"; x.beginPath(); x.arc(R(i * 1.37 + 4) * N, R(i * 2.11 + 9) * N, 0.5 + Math.pow(R(i * 3.3), 4) * 2.2, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return b3plateTexCache = t;
}
function b3plateMat(THREE){
  const m = b3phys(THREE, 0xe6dacb, 0.40, { map:b3plateTex(THREE), clearcoat:0.5, clearcoatRoughness:0.20, envMapIntensity:0.6 }); m.userData.plate = true; return m;
}
/* flecks lie on the plate as seen from above */
function b3plateUV(geo){ const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.62, p.getZ(i) * 0.62); return geo; }
/* the dark halo on the plate, in the shape of the waffle */
const b3haloTex = {};
function b3waffleShadowTex(THREE){
  const k0 = B3_W.NAME; if (b3haloTex[k0]) return b3haloTex[k0];
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), im = x.createImageData(128, 128);
  for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++){
    const px = (i / 127 - 0.5) * 3.5, pz = (j / 127 - 0.5) * 3.5, k = (j * 128 + i) * 4, d = b3waffleEdgeDist(px, pz);
    im.data[k] = 46; im.data[k + 1] = 24; im.data[k + 2] = 8; im.data[k + 3] = 175 * (1 - b3smooth01(1.36, 1.51, Math.hypot(px, pz))) * (d > 0 ? 1 : Math.pow(1 - b3smooth01(0, 0.32, -d), 2));
  }
  x.putImageData(im, 0, 0); return b3haloTex[k0] = new THREE.CanvasTexture(c);
}
/* what stays on the table: plate, shadow, crumbs and mint */
function b3buildWaffleBase(THREE, root){
  const prof = [[0, 0.010], [1.20, 0.006], [1.34, 0], [1.40, 0.030], [1.66, 0.052], [1.92, 0.130], [2.035, 0.196], [2.050, 0.214], [2.036, 0.226], [2.0, 0.215], [1.94, 0.200], [1.84, 0.172], [1.74, 0.143], [1.64, 0.130], [1.5, 0.128], [0, 0.128]];
  const plate = new THREE.Mesh(b3plateUV(new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0] * B3_PLATE, q[1])), 112)), b3plateMat(THREE));
  plate.castShadow = plate.receiveShadow = true; root.add(plate);
  const sh = new THREE.Mesh(b3sharedGeo("waffle-ao", () => { const g = new THREE.PlaneGeometry(3.5, 3.5); g.rotateX(-Math.PI / 2); return g; }),
    new THREE.MeshBasicMaterial({ map:b3waffleShadowTex(THREE), transparent:true, depthWrite:false, toneMapped:false }));
  sh.material.userData.trim = true; sh.position.y = 0.1325; sh.renderOrder = 1; root.add(sh);
  const cols = [0xd9a25c, 0xb87a38, 0x8f5524], list = [];
  for (let i = 0; i < 60 && list.length < 17; i++){
    const a = i * 2.399963 + 0.6, r = 1.32 + b3rand(i + 3) * 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (b3waffleEdgeDist(x, z) < -0.06) list.push({ p:new THREE.Vector3(x, b3plateY(r) - 0.003, z), n:new THREE.Vector3(0, 1, 0), yaw:i, tilt:0.3, s:0.35 + b3rand(i * 2.3) * 0.75 });
  }
  b3inst(THREE, root, b3foodGeo(THREE, "crumb"), new THREE.MeshStandardMaterial({ roughness:0.9 }), list, { cols });
  const mint = b3mintSprig(THREE, 0.92); mint.position.set(1.57, 0.145, 0.42); mint.rotation.y = 0.5; root.add(mint);
}

/* ---------- layers: one independent object per waffle ---------- */
/* spread, cream and fruit squeezed out between two waffles; heights are those of the upper one */
function b3buildFilling(THREE, g, k, spread){
  const f = b3fillWith(), lite = b3lite(), M = lite ? (f.cream ? 252 : 132) : f.cream ? 420 : 240, S = lite ? 8 : 14, C = S + 3, pos = [], idx = [], top = B3_W.BOT + 0.012, low = B3_W.BOT - B3_W.GAP - 0.034, yc = (top + low) / 2, hh = (top - low) / 2;
  for (let m = 0; m < M; m++){
    const az = m / M * Math.PI * 2, o = b3outlineAt(az), c = Math.cos(az), s = Math.sin(az), l1 = b3vnoise(c * 3.1 + k * 7, k * 3, s * 3.1, 91), l2 = b3vnoise(c * 8.5, k * 5 + 2, s * 8.5, 93);
    const fat = (f.straw ? -0.075 : f.cream ? 0.004 : 0.014) + 0.030 * l1 + 0.014 * l2, sag = 0.10 * Math.pow(Math.max(0, b3vnoise(c * 4 + 3, k * 9, s * 4, 95) - 0.05), 1.2);
    for (let i = 0; i < C; i++){
      const p = (0.5 - Math.max(0, Math.min(1, (i - 1) / S))) * Math.PI, sn = Math.sin(p), out = fat + (f.cream ? 0.052 * Math.pow(Math.abs(Math.sin(az * 21 + p * 0.8 + l1)), 0.8) : 0);   /* cream goes on with a star nozzle */
      const e = i === 0 || i === C - 1 ? -0.30 : -0.175 + (0.175 + out) * Math.pow(Math.max(0, Math.cos(p)), 0.55);
      pos.push(o.x + o.nx * e, yc + hh * sn - (!f.straw && sn < 0.2 && e > -0.05 ? sag * b3smooth01(0.2, -0.7, sn) : 0), o.z + o.nz * e);
      if (i < C - 1){ const a = m * C + i, b = (m + 1) % M * C + i; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const ring = new THREE.Mesh(geo, f.cream ? b3phys(THREE, 0xefdfc4, 0.55, { clearcoat:0.15, clearcoatRoughness:0.5, envMapIntensity:0.35 }) : spread); ring.castShadow = ring.receiveShadow = true; g.add(ring);
  /* halved strawberries stand along the edge with the cut face outwards, blueberries sit between them */
  const row = (n, off, make) => { const L = []; for (let i = 0; i < n; i++){ const az = (i + off + 0.22 * (b3rand(i * 3.7 + k * 5 + off) - 0.5)) / n * Math.PI * 2, o = b3outlineAt(az); L.push(make(o, i)); } return L; };
  if (f.straw){
    const s = (B3_W.GAP + 0.045) / 0.31;
    b3inst(THREE, g, b3berryGeo(THREE, true), b3berryMat(THREE), row(20, 0.2 + k * 0.5, (o, i) => { const z = s * (0.94 + 0.14 * b3rand(i * 5.3 + k)), q = 0.020 + 0.02 * b3rand(i * 2.1 + k) - 0.098 * z; return { p:new THREE.Vector3(o.x + o.nx * q, B3_W.BOT - B3_W.GAP / 2 - 0.004, o.z + o.nz * q), n:new THREE.Vector3(o.nx, 0.10 * (b3rand(i + 9) - 0.5), o.nz).normalize(), yaw:Math.atan2(o.nx, o.nz) + (b3rand(i * 1.9 + k) - 0.5) * 0.5, s:z }; }), { shadow:false });
  }
  if (f.blue) b3inst(THREE, g, b3foodGeo(THREE, "blueberry"), new THREE.MeshPhysicalMaterial({ roughness:0.42, vertexColors:true, clearcoat:0.3, clearcoatRoughness:0.35, envMapIntensity:0.6 }),
    row(20, 0.7 + k * 0.5, (o, i) => ({ p:new THREE.Vector3(o.x + o.nx * 0.012, B3_W.BOT - B3_W.GAP + (f.straw ? 0.03 * b3rand(i) : -0.012), o.z + o.nz * 0.012), n:new THREE.Vector3(o.nx * 0.8, 1, o.nz * 0.8).normalize(), yaw:i * 2.4, tilt:0.4, s:1.05 + 0.2 * b3rand(i * 3.1) })), { shadow:false });
}
/* the baked batter: a crisp, porous crust that catches the light on its ridges */
function b3waffleMat(THREE, look){
  const m = new THREE.MeshPhysicalMaterial({ color:new THREE.Color(B3_W.KEEP ? 0xffffff : look.batter || 0xffffff), vertexColors:true, roughness:0.60, metalness:0, clearcoat:0.10, clearcoatRoughness:0.5, envMapIntensity:0.55 });
  return b3surface(THREE, m, "waffle", { size:1.55, bump:1.15, shade:0.22, rough:0.30, tint:B3_W.KEEP ? 0xb79a8c : 0xdba268, tintK:0.55, glow:0.02 });
}
/* Reconcile the stack with B.layers. A new waffle is set down from above onto freshly piped filling;
   whatever already lies on the top one is lifted first and comes down with it. One that is taken off
   sinks away. swap: another shape was chosen, so the old waffle leaves the plate and the new one arrives. */
function b3syncLayers(THREE, instant, swap){
  const g = b3.parts && b3.parts.layers; if (!g) return;
  if (B.kind === "sundae"){ b3.lift = null; b3cargoAt(0); b3syncFill(THREE, instant); return; }
  const still = instant || b3.quiet || b3stkCalm(), had = instant || swap ? 0 : g.children.length, was = b3.lift ? b3.lift.y : 0;
  if (swap && !still && g.children.length){ const old = new THREE.Group(); while (g.children.length) old.add(g.children[0]); old.userData.c = [0, 0]; old.userData.y = 0.2; g.parent.add(old); b3.gone.push({ obj:old, t:0 }); }
  b3clearGroup(g); g.position.y = 0; g.rotation.z = 0; g.visible = true; b3.spread = null;
  if (B.kind !== "waffle"){ b3.lift = null; b3cargoAt(0); return; }
  const look = B3_BASE_LOOK[B.base] || B3_BASE_LOOK["Cream Waffle"], mat = b3waffleMat(THREE, look);
  const spread = b3phys(THREE, look.spread, look.spreadRough == null ? 0.3 : look.spreadRough, { clearcoat:0.35, clearcoatRoughness:0.24, envMapIntensity:0.38 });
  const n = B3_W.N, shown = Math.max(n, had), geo = b3waffleGeo(THREE), quarter = B3_W.NAME === "Classic" || B3_W.NAME === "Round" || B3_W.KEEP;
  for (let i = 0; i < shown; i++){
    const sub = new THREE.Group(), top = i >= n - 1; sub.userData.layer = i;
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; sub.add(m);
    /* no two waffles are alike, or land on the plate quite the same way */
    if (!top){ m.rotation.y = (B3_W.NAME === "Heart" ? 0 : quarter ? Math.PI / 2 * (i + 1) : Math.PI) + (i % 2 ? 0.030 : -0.024); m.position.set(0.018 * (i % 2 ? 1 : -1), 0, 0.012); }
    if (top && b3.fillOn){ const s = b3pocketFill(THREE, b3cells().map(q => ({ ix:q.ix, iz:q.iz, y:b3spreadLevel(q.ix, q.iz) - 0.006, cover:1 })), spread); sub.add(s); if (i === n - 1) b3.spread = s; }
    if (top && B3_W.chips) b3bakedChips(THREE, sub);
    if (i){ const fill = new THREE.Group(); fill.name = "filling"; b3buildFilling(THREE, fill, i, spread); sub.add(fill); }
    g.add(sub);
  }
  const cargo = !!(B.scoops.length || B.toppings.length || B.sauce);
  const q = b3.lift = { y:was, from:was, to:B3_W.UP, t:0, dur:0.55, mode:"glide", had, after:null };
  if (still) q.t = 1;
  else if (swap){ q.mode = "land"; q.dur = B3_LAND + 0.10; q.wait = 0.10; }
  else if (had && n > had){ q.mode = "stack"; q.lead = cargo ? 0.34 : 0.10; q.dur = q.lead + (n - had - 1) * 0.36 + 0.36 + 0.34; }
  else if (Math.abs(was - B3_W.UP) < 1e-4) q.t = 1;
  if (q.t >= 1) b3liftEnd(); else b3liftPose(q, 0);
}
/* chocolate chips that went into the iron with the batter, sitting in the ridges */
function b3bakedChips(THREE, g){
  const L = [], n = Math.ceil(1.4 / B3_W.P);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++){
    const r = b3rand(i * 5.1 + j * 9.7 + 3); if (r > 0.42) continue;
    const u = b3rand(i * 2.3 + j * 3.9) - 0.5, x = B3_W.OX + i * B3_W.P + (r > 0.2 ? u * B3_W.P : 0), z = B3_W.OZ + j * B3_W.P + (r > 0.2 ? 0 : u * B3_W.P); if (B3_W.D(x, z) < 0.09) continue;
    L.push({ p:new THREE.Vector3(x, B3_W.TOP - 0.004, z), n:new THREE.Vector3(0.3 * (b3rand(i + j * 3) - 0.5), 1, 0.3 * (b3rand(i * 3 + j) - 0.5)).normalize(), yaw:i + j, s:0.80 + 0.45 * b3rand(i * 7 + j) });
  }
  b3inst(THREE, g, b3foodGeo(THREE, "chip"), new THREE.MeshPhysicalMaterial({ roughness:0.30, clearcoat:0.3, clearcoatRoughness:0.25, envMapIntensity:0.6 }), L, { cols:[0x2c140a, 0x371a0e], embed:0.030 });
}
/* everything that rests on the waffle (or in the cup) travels together */
function b3cargoAt(y){ ["scoops", "sauce", "toppings"].forEach(n => { b3.parts[n].position.y = y; }); }
const B3_LAND = 0.62, B3_HIGH = 0.95;
/* set down by hand: a quick reach, slowing before it touches, then the smallest give */
function b3setDown(s){ const u = Math.max(0, Math.min(1, s / 0.46)), d = Math.max(0, s - 0.46); return 0.62 * Math.pow(1 - u, 2.2) - 0.010 * Math.exp(-16 * d) * Math.sin(26 * d); }
/* a waffle let go just above the stack: falls, presses into the cream, and is still */
function b3fallTo(s){ if (s >= 0.36){ const d = s - 0.36; return -0.024 * Math.exp(-9 * d) * Math.sin(20 * d); } const u = Math.max(0, s) / 0.36; return B3_HIGH * (1 - u * u); }
/* where every waffle is at moment t (0 to 1) of the current move */
function b3liftPose(q, t){
  const P = b3.parts, L = P.layers.children, last = L.length - 1, s = t * q.dur, end = t >= 1; q.y = q.to;
  P.layers.position.y = 0; P.layers.rotation.z = 0; P.layers.visible = true; if (B.kind === "sundae"){ P.base.position.y = 0; P.base.visible = true; }
  if (q.mode === "land"){
    const off = end ? 0 : b3setDown(s - (q.wait || 0)), here = end || s >= (q.wait || 0), alone = !(B.scoops.length || B.toppings.length || B.sauce);
    if (B.kind === "sundae"){ P.base.position.y = off * 0.7; P.base.visible = here; P.layers.position.y = off * 0.7; P.layers.visible = here; b3cargoAt(off * 0.7); q.y = 0; return; }
    L.forEach((o, i) => { o.position.y = i * B3_W.STEP; b3fillShow(o, 1); });
    P.layers.position.y = off; P.layers.visible = here; if (alone) P.layers.rotation.z = 0.16 * Math.max(0, off); b3cargoAt(q.to + off); q.y = q.to; return;
  }
  if (q.mode === "stack"){
    const start = i => q.lead + (i - q.had) * 0.36, hover = q.to + B3_HIGH; let top = q.to;
    L.forEach((o, i) => { const rest = i * B3_W.STEP, x = s - start(i), y = i < q.had || end ? rest : rest + b3fallTo(x); o.position.y = y; o.visible = end || i < q.had || x >= 0; if (i === last) top = y;
      if (i >= q.had){ const f = o.getObjectByName("filling"); if (f) f.position.y = rest - y; const k = end ? 1 : (x + 0.14) / 0.40; b3fillShow(o, k); if (k > 0 && !o.visible){ o.visible = true; o.children.forEach(c => { if (c !== f) c.visible = false; }); } else o.children.forEach(c => { if (c !== f) c.visible = true; }); } });
    const up = Math.min(1, s / Math.max(0.01, q.lead)); q.y = end ? q.to : s < start(last) ? q.from + (hover - q.from) * b3smooth01(0, 1, up) : top; b3cargoAt(q.y); return;
  }
  q.y = end ? q.to : q.from + (q.to - q.from) * B3_EASE.inOut(t);
  L.forEach((o, i) => { o.position.y = i === last ? q.y : Math.min(i * B3_W.STEP, q.y); const f = o.getObjectByName("filling"); if (f) f.visible = o.position.y > (i - 0.55) * B3_W.STEP; }); b3cargoAt(q.y);
}
/* the filling is piped round the edge, fruit and all */
function b3fillShow(o, k){
  const f = o.getObjectByName("filling"); if (!f) return; k = Math.max(0, Math.min(1, k)); f.visible = k > 0;
  f.children.forEach(m => { if (m.isInstancedMesh){ const n = m.userData.n || (m.userData.n = m.count); m.count = Math.floor(n * k); } else m.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.floor(m.geometry.index.count * k / 3) * 3); });
}
function b3liftEnd(){
  const q = b3.lift; if (!q) return; q.t = 1; const g = b3.parts.layers;
  if (B.kind === "waffle"){
    while (g.children.length > B3_W.N){ const o = g.children[g.children.length - 1]; g.remove(o); o.traverse(m => { if (m.geometry && !m.geometry.userData.b3cached) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); }
    g.children.forEach((o, i) => { if (i < g.children.length - 1) o.children[0].geometry = o.children[0].geometry.userData.crust || o.children[0].geometry; b3fillShow(o, 1); });
  }
  b3liftPose(q, 1); const f = q.after; q.after = null; if (f) f();
}
function b3liftUpdate(dt){
  const q = b3.lift; if (!q || q.t >= 1) return; b3touch(3);
  q.t = Math.min(1, q.t + dt / q.dur); if (q.t >= 1) b3liftEnd(); else b3liftPose(q, q.t);
}
/* the dish arrives: a finished waffle is set on its plate, an empty cup on the table */
function b3arrive(t){
  if (b3stkCalm() || !b3.parts) return;
  if (b3.lift && b3.lift.t < 1) b3liftEnd(); const y = b3.lift ? b3.lift.to : 0;
  b3.lift = { y, from:y, to:y, t:t || 0, dur:B3_LAND, mode:"land", had:b3.parts.layers.children.length, after:null }; b3liftPose(b3.lift, b3.lift.t); b3touch(3);
}

/* ---------- sauce over the waffle ---------- */
/* a run over the rim, down the baked side, sometimes all the way onto the plate */
function b3edgeDrip(THREE, az, len){
  const E = b3outlineAt(az), p = [], n = [], sd = az * 1.4, at = (o, y, k) => { const w = 0.012 * Math.sin(y * 21 + sd * 9); p.push(new THREE.Vector3(E.x + E.nx * o - E.nz * w, y, E.z + E.nz * o + E.nx * w)); n.push(new THREE.Vector3(E.nx * k, 1 - k * 0.98, E.nz * k).normalize()); };
  for (let i = 0; i < 16; i++){ const o = -0.27 + i / 16 * 0.27; at(o, b3waffleTopY(E.x + E.nx * o, E.z + E.nz * o) + 0.004, b3smooth01(-0.13, 0, o)); }
  const top = B3_W.TOP - B3_W.ROLL, N = Math.max(5, Math.round(len / 0.015)); let out = []; for (let i = 0; i <= N; i++) out.push(b3stackOut(top - len * i / N));
  if (B3_W.N > 1) for (let k = 0; k < 5; k++) out = out.map((v, i) => Math.max(v, (out[Math.max(0, i - 1)] + out[Math.min(N, i + 1)]) / 2));
  for (let i = 0; i <= N; i++) at(out[i] + 0.010, top - len * i / N, 1);
  return { p, n, w:u => 0.85 - 0.22 * b3smooth01(0.3, 0.8, u) + 0.62 * Math.exp(-Math.pow((1 - u) * (0.27 + len) / 0.035 - 1, 2)) };
}
function b3buildWaffleSauce(THREE, root){
  const mat = b3.sauceMat, style = B.pour || "Classic", tops = b3scoopTopsFromLayout("waffle", (B.scoops || []).length), runs = [], falls = [], wet = {};
  const wide = Math.max(B3_W.BX, B3_W.BZ) / 1.26;
  b3drizzlePaths(style).forEach(L => b3wafflePour(THREE, L.map(q => [q[0] * wide, q[1] * wide]), tops, style === "Lattice" || style === "Zigzag").forEach(r => runs.push(r)));
  runs.forEach(r => r.p.forEach(v => { if (b3pocketIn(v.x, v.z) > 0.05){ const k = b3cellOf(v.x, v.z).join(); wet[k] = (wet[k] || 0) + 1; } }));
  /* what runs into a pocket collects at the bottom of it */
  const pools = [];
  b3cells().forEach(q => {
    let c = wet[q.ix + "," + q.iz] || 0; const m = b3cellMid(q.ix, q.iz); if (tops.some(t => Math.hypot(m[0] - t.x, m[1] - t.z) < b3scoopR(t) * 0.75)) return;
    if (style === "Classic") c = c * 1.4 + 34 * b3rand(q.ix * 3.7 + q.iz * 8.9 + 2);
    if (c > 14) pools.push({ ix:q.ix, iz:q.iz, y:b3spreadLevel(q.ix, q.iz) + 0.010 + 0.0006 * Math.min(60, c), cover:Math.min(1, 0.46 + c * 0.012), seed:3 });
  });
  if (pools.length){ const pool = b3pocketFill(THREE, pools, mat); pool.userData.flow = { at:0.35, dur:1.25 }; root.add(pool); }
  /* a direction, and how much of the way down to the plate it gets */
  if (B.drips !== false){
    const all = B3_W.TOP - B3_W.ROLL - B3_W.BOT - 0.010 + B3_W.UP, list = [[2.03, 0.65], [1.25, 1], [0.14, 0.50], [-0.57, 1], [2.70, 0.76], [-2.89, 0.42], [-1.65, 0.72], [-1.02, 0.46]];
    if (B3_W.N > 1) list.push([1.66, 0.34], [0.66, 0.58], [-2.25, 0.88], [-0.12, 0.82], [2.38, 0.36], [3.05, 0.94]);
    list.forEach(d => {
      falls.push(b3edgeDrip(THREE, d[0], all * d[1]));
      if (d[1] === 1){ const o = b3outlineAt(d[0]), m = new THREE.Mesh(b3sharedGeo("sauce-foot", () => { const g = new THREE.SphereGeometry(1, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++){ const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.13 * Math.sin(a * 2 + 1) + 0.08 * Math.sin(a * 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; }), mat);
        m.position.set(o.x + o.nx * 0.055, 0.129 - B3_W.UP, o.z + o.nz * 0.055); m.scale.set(0.105, 0.024, 0.085); m.rotation.y = -d[0] + Math.PI / 2; m.castShadow = m.receiveShadow = true; m.userData.flow = { at:1.75, dur:0.45, grow:true }; root.add(m); }
    });
  }
  const size = { w:style === "Classic" ? 0.046 : 0.033, h:style === "Classic" ? 0.032 : 0.024 };
  if (runs.length){ const pour = b3strand(THREE, runs, mat, size); pour.userData.flow = { at:0.15, dur:1.25, path:[].concat(...runs.map(r => r.p)) }; root.add(pour); }
  /* once it reaches the rim it lets go everywhere at about the same time, each run at its own pace */
  if (falls.length){ const drip = b3strand(THREE, falls, mat, Object.assign({ together:true }, size)); drip.userData.flow = { at:0.80, dur:1.30 }; root.add(drip); }
}

/* ---------- popular combinations ----------
   Plain descriptions of a build. They go through the same state and the same engine as
   anything a customer puts together, so every one of them can be changed afterwards. */
const B3_COMBOS = [
  { name:"Classic Choco Waffle", note:"Chocolate all the way", base:"Nutella Waffle", scoops:["Chocolate","Vanilla"], sauce:"Chocolate", toppings:["Chocolate chips","Wafer roll"] },
  { name:"Double Layer Delight", note:"Two layers, caramel & cream", base:"Cream Waffle", layers:2, scoops:["Vanilla","Butterscotch"], sauce:"Caramel", toppings:["Whipped cream","Cherry","Crushed nuts"] },
  { name:"Berry Blast Waffle", note:"Round, loaded with berries", base:"Cream Waffle", shape:"Round", scoops:["Strawberry","Black Currant"], sauce:"Strawberry", toppings:["Fresh strawberry","Blueberry"], qty:{ "Blueberry":2 } },
  { name:"Oreo Chocolate Waffle", note:"Belgian with cookies", base:"Nutella Waffle", shape:"Belgian", scoops:["Vanilla","Chocolate"], sauce:"Chocolate", toppings:["Oreo pieces","Chocolate chunks"] },
  { name:"Triple Berry Waffle", note:"Three layers, cream & fruit", base:"Cream Waffle", layers:3, scoops:["Vanilla","Strawberry"], sauce:"Strawberry", toppings:["Fresh strawberry","Blueberry","Whipped cream"] },
  { name:"Mango Mania Waffle", note:"Mango twice over", base:"Cream Waffle", shape:"Heart", scoops:["Mango","Mango","Malai Kulfi"], sauce:"White chocolate", toppings:["Mango cubes","Crushed nuts"], qty:{ "Mango cubes":2 } }
];
/* a full build from a combination, without anything the shop has switched off */
function b3comboState(c){ return b3normalise(Object.assign({}, c, { kind:"waffle", toppings:c.toppings.filter(extraOn) })); }
