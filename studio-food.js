/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the food itself
   Belgian waffle, ice-cream scoops, poured sauces and toppings.
   Everything is procedural, and everything shares one set of surface
   maths, so sauce, scoops and toppings rest on the shapes you see.
   Loaded after studio-textures.js, before studio-engine.js.
   ============================================================ */

/* ---------- waffle surface maths ----------
   4 x 4 deep pockets inside a rounded square. y is measured from the plate foot. */
const B3_W = { HALF:1.26, CR:0.24, P:0.54, FLOOR:0.300, TOP:0.535, RT:0.056, WALL:0.066, ROLL:0.13, BOT:0.133 };
function b3smooth01(a, b, t){ const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }
function b3waffleEdgeDist(x, z){
  const e = B3_W.HALF - B3_W.CR, qx = Math.max(Math.abs(x) - e, 0), qz = Math.max(Math.abs(z) - e, 0);
  return qx || qz ? B3_W.CR - Math.hypot(qx, qz) : B3_W.HALF - Math.max(Math.abs(x), Math.abs(z));
}
/* how far inside a pocket this point is, measured from the edge of the ridge top */
function b3pocketIn(x, z){
  const P = B3_W.P, L = P * 2; if (Math.abs(x) >= L || Math.abs(z) >= L) return -B3_W.RT;
  const h = P / 2 - B3_W.RT, r = 0.075;
  const qx = Math.abs(x - (Math.floor(x / P) + 0.5) * P) - (h - r), qz = Math.abs(z - (Math.floor(z / P) + 0.5) * P) - (h - r);
  return r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0);
}
function b3waffleTopY(x, z){
  const d = b3waffleEdgeDist(x, z), q = b3pocketIn(x, z);
  let y = B3_W.TOP - 0.012 * b3smooth01(-0.04, 0, q) - (B3_W.TOP - 0.012 - B3_W.FLOOR) * b3smooth01(0, B3_W.WALL, q);
  if (d < B3_W.ROLL){ const k = Math.min(1, 1 - d / B3_W.ROLL); y -= B3_W.ROLL * (1 - Math.sqrt(1 - k * k)); }
  return y;
}
/* the flavour spread fills every pocket to its own level */
function b3spreadLevel(ix, iz){ return B3_W.FLOOR + 0.052 + 0.040 * b3rand(ix * 7.3 + iz * 3.1 + 40); }
function b3waffleSurfY(x, z){
  const y = b3waffleTopY(x, z);
  return b3pocketIn(x, z) > 0 ? Math.max(y, b3spreadLevel(Math.floor(x / B3_W.P), Math.floor(z / B3_W.P))) : y;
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
function b3plateY(r){ return r < 1.62 ? 0.130 : 0.130 + 0.085 * b3smooth01(1.62, 2.0, r); }
function b3clampWaffleXZ(x, z, m){
  const h = B3_W.HALF - m, cr = Math.max(0.02, B3_W.CR - m), e = h - cr;
  let ax = Math.min(Math.abs(x), h), az = Math.min(Math.abs(z), h);
  if (ax > e && az > e){ const l = Math.hypot(ax - e, az - e); if (l > cr){ ax = e + (ax - e) / l * cr; az = e + (az - e) / l * cr; } }
  return [x < 0 ? -ax : ax, z < 0 ? -az : az];
}
/* top of the sundae's cream crown */
function b3crownY(x, z){ return 1.86 + 0.336 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 0.64)); }

/* ---------- baked waffle ---------- */
function b3rampColor(THREE, hexes){
  const c = hexes.map(h => new THREE.Color(h));
  return (t, out) => { const f = Math.max(0, Math.min(0.9999, t)) * (c.length - 1), i = Math.floor(f); return out.copy(c[i]).lerp(c[i + 1], f - i); };
}
let b3waffleGeoCache = null;
function b3waffleGeo(THREE){
  if (b3waffleGeoCache) return b3waffleGeoCache;
  const W = B3_W, half = [0, 0.028, 0.050, 0.062, 0.072, 0.082, 0.092, 0.102, 0.112, 0.126, 0.146, 0.172, 0.202, 0.236];
  /* one line of samples: dense on the pocket walls, light on the flat parts */
  const line = [];
  for (let k = -2; k < 2; k++){ half.forEach(h => line.push(k * W.P + h)); line.push(k * W.P + W.P / 2); half.slice(1).reverse().forEach(h => line.push((k + 1) * W.P - h)); }
  const rim = [1.08, 1.105, 1.130, 1.152, 1.172, 1.190, 1.206, 1.220, 1.232, 1.242, 1.250, 1.256, 1.260];
  const S = rim.slice(1).reverse().map(v => -v).concat(line, rim), N = S.length;
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
  const ramp = b3rampColor(THREE, [0xf8dc9c, 0xecbd6a, 0xd2923f, 0x9f5b1e, 0x57290c]);
  const n = (x, y, z, f, sd) => b3vnoise(x * f, y * f, z * f, sd);
  const paint = (t, ao) => { ramp(t, c); col.push(c.r * ao, c.g * ao * (0.94 + 0.06 * ao), c.b * ao * (0.86 + 0.14 * ao)); };
  const E = W.HALF - W.CR;
  const wob = (x, z) => 0.016 * n(x, 0.3, z, 2.6, 61) + 0.010 * n(x, 0.9, z, 7.5, 67);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){
    let x = S[i], z = S[j];
    if (Math.abs(x) > E && Math.abs(z) > E){   /* bend the square corner of the grid into an arc */
      const u = (Math.abs(x) - E) / W.CR, v = (Math.abs(z) - E) / W.CR;
      x = Math.sign(x) * (E + W.CR * u * Math.sqrt(1 - v * v / 2)); z = Math.sign(z) * (E + W.CR * v * Math.sqrt(1 - u * u / 2));
    }
    const d = b3waffleEdgeDist(x, z), q = b3pocketIn(x + 0.007 * n(x, 1, z, 4.2, 71), z + 0.007 * n(x, 2, z, 4.2, 73));
    const x2 = x + 0.007 * n(x, 1, z, 4.2, 71), z2 = z + 0.007 * n(x, 2, z, 4.2, 73);
    let y = b3waffleTopY(d < 0.02 ? x : x2, d < 0.02 ? z : z2);
    const h = Math.max(0, Math.min(1, (y - W.FLOOR) / (W.TOP - W.FLOOR)));
    const n1 = n(x, 0.4, z, 1.7, 17), n2 = n(x, 1.3, z, 5.2, 23), n3 = n(x, 2.2, z, 14, 31);
    y += 0.006 * n1 * h + 0.0040 * n2 + 0.0040 * n3 * (0.4 + 0.6 * h);
    y -= 0.012 * Math.max(0, n(x, 3.3, z, 19, 37) - 0.42) * 2;       /* burst air bubbles */
    const edge = 1 - b3smooth01(0, 0.16, d), w = wob(x, z) * edge, r = Math.hypot(x, z) || 1;
    pos.push(x + x / r * w, y, z + z / r * w); { const dn = (W.TOP - y) * 0.85; uv.push(x + dn, z + dn); }   /* the slant keeps the crumb from smearing down the pocket walls */
    /* the iron browns what it touches: ridge tops and pocket floors; steamed walls stay pale */
    const lip = Math.exp(-Math.pow((q + 0.004) / 0.018, 2));
    const top = h > 0.93 || d < 0.1 ? 1 : 0, wall = b3smooth01(0.02, 0.3, h) * (1 - b3smooth01(0.72, 0.95, h));
    let t = top ? 0.60 + 0.26 * n1 + 0.20 * n2 : 0.46 + 0.12 * n2;
    t = t * (1 - wall) + (0.17 + 0.07 * n2) * wall + 0.17 * lip * h + 0.09 * n3 + 0.17 * edge * (0.7 + 0.5 * n2);
    const ao = h > 0.95 ? 1 : 0.50 + 0.50 * Math.pow(h, 0.8) + 0.24 * b3smooth01(0.06, 0.2, q) * (1 - h);
    paint(t, Math.min(1, ao));
    if (i < N - 1 && j < N - 1){ const a = i * N + j, b = a + N; if ((i + j) % 2) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  /* the sides grow out of the same perimeter, so the crust is one continuous skin */
  const loop = [];
  for (let j = 0; j < N - 1; j++) loop.push(j);
  for (let i = 0; i < N - 1; i++) loop.push(i * N + N - 1);
  for (let j = N - 1; j > 0; j--) loop.push((N - 1) * N + j);
  for (let i = N - 1; i > 0; i--) loop.push(i * N);
  const M = loop.length, ROWS = 15, y0 = W.TOP - W.ROLL; let prev = loop;
  for (let k = 1; k <= ROWS; k++){
    const t = k / ROWS, row = [];
    for (let m = 0; m < M; m++){
      const s = loop[m] * 3, x = pos[s], z = pos[s + 2];
      const cx = Math.max(-E, Math.min(E, x)), cz = Math.max(-E, Math.min(E, z)), l = Math.hypot(x - cx, z - cz) || 1, nx = (x - cx) / l, nz = (z - cz) / l;
      const n1 = n(x, t * 0.5, z, 3.2, 81), n2 = n(x, t * 0.42, z, 9, 83), n3 = n(x, t * 0.42, z, 21, 87);
      const y = y0 + (W.BOT - y0) * t, seam = Math.exp(-Math.pow((t - 0.52 - 0.05 * n1) / 0.075, 2));
      const o = b3waffleSideOut(y) + seam * (0.010 + 0.020 * n2) + 0.007 * n2 + 0.006 * n3 - 0.016 * Math.max(0, n3 - 0.4) * 2;
      pos.push(x + nx * o, y, z + nz * o); uv.push(x + nx * t * 0.42, z + nz * t * 0.42);
      const tone = 0.50 + 0.20 * n1 + 0.14 * n2 + 0.06 * n3 - 0.30 * seam + 0.16 * Math.pow(Math.abs(t - 0.5) * 2, 2);
      paint(tone, (1 - 0.50 * b3smooth01(0.70, 1, t)) * (0.93 + 0.07 * n2));
      row.push(pos.length / 3 - 1);
    }
    for (let m = 0; m < M; m++){ const m2 = (m + 1) % M; idx.push(prev[m], row[m], prev[m2], prev[m2], row[m], row[m2]); }
    prev = row;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.b3cached = true;
  return b3waffleGeoCache = g;
}
/* skin of sauce or spread lying in pockets. list: {ix, iz, y, cover} */
function b3pocketFill(THREE, list, mat){
  const pos = [], idx = [], N = 14, H = 0.252, P = B3_W.P;
  list.forEach(o => {
    const cx = (o.ix + 0.5) * P, cz = (o.iz + 0.5) * P, s = o.ix * 5.1 + o.iz * 9.7 + (o.seed || 0), b = pos.length / 3;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      const x = cx + (i / N * 2 - 1) * H, z = cz + (j / N * 2 - 1) * H, q = b3pocketIn(x, z), a = Math.atan2(z - cz, x - cx), r = Math.hypot(x - cx, z - cz);
      let y = o.y + 0.010 * b3vnoise(x * 6, s, z * 6, 91) + 0.004 * Math.sin(r * 30 + a + s) + 0.016 * (1 - b3smooth01(0.035, 0.095, q));
      if (o.cover < 1){ const e = 0.30 * o.cover * (1 + 0.16 * Math.sin(a * 2 + s) + 0.10 * Math.sin(a * 3 - s)); y -= 0.09 * Math.pow(b3smooth01(e * 0.55, e * 1.25, r), 1.6); }
      pos.push(x, y, z);
      if (i < N && j < N){ const p = b + i * (N + 1) + j, c = p + N + 1; idx.push(p, p + 1, c, c, p + 1, c + 1); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function b3plateMat(THREE){
  return b3phys(THREE, 0xd8cfc0, 0.38, { clearcoat:0.55, clearcoatRoughness:0.16, envMapIntensity:0.55 });
}
function b3buildWaffleBase(THREE, root){
  const look = B3_BASE_LOOK[B.base] || B3_BASE_LOOK["Cream Waffle"];
  const prof = [[0, 0.010], [1.20, 0.006], [1.34, 0], [1.40, 0.030], [1.66, 0.052], [1.92, 0.130], [2.035, 0.196], [2.050, 0.214], [2.036, 0.226], [2.0, 0.215], [1.94, 0.200], [1.84, 0.172], [1.74, 0.143], [1.64, 0.130], [1.5, 0.128], [0, 0.128]];
  const plate = new THREE.Mesh(new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0], q[1])), 112), b3plateMat(THREE));
  plate.castShadow = plate.receiveShadow = true; root.add(plate);
  /* the plate darkens where the waffle sits on it */
  const sh = new THREE.Mesh(b3sharedGeo("waffle-ao", () => { const g = new THREE.PlaneGeometry(3.3, 3.3); g.rotateX(-Math.PI / 2); return g; }),
    new THREE.MeshBasicMaterial({ map:b3squareShadowTex(THREE), transparent:true, depthWrite:false, toneMapped:false }));
  sh.position.y = 0.1325; sh.renderOrder = 1; root.add(sh);

  const wt = b3waffleTex(THREE), batter = new THREE.Color(look.batter || 0xffffff);
  const mat = new THREE.MeshPhysicalMaterial({ color:batter, vertexColors:true, roughness:0.66, metalness:0, clearcoat:0.10, clearcoatRoughness:0.55,
    envMapIntensity:0.55, map:wt.map, bumpMap:wt.bump, bumpScale:2.6, sheen:0.12, sheenRoughness:0.6 });
  mat.sheenColor = new THREE.Color(0xffd9a0);
  const waffle = new THREE.Mesh(b3waffleGeo(THREE), mat); waffle.castShadow = waffle.receiveShadow = true; root.add(waffle);

  const spread = b3phys(THREE, look.spread, look.spreadRough == null ? 0.3 : look.spreadRough, { clearcoat:0.5, clearcoatRoughness:0.2, envMapIntensity:0.55 });
  const fill = [];
  for (let ix = -2; ix < 2; ix++) for (let iz = -2; iz < 2; iz++) fill.push({ ix, iz, y:b3spreadLevel(ix, iz) - 0.006, cover:1 });
  root.add(b3pocketFill(THREE, fill, spread));

  const cols = [0xd9a25c, 0xb87a38, 0x8f5524], list = [];
  for (let i = 0; i < 60 && list.length < 17; i++){
    const a = i * 2.399963 + 0.6, r = 1.36 + b3rand(i + 3) * 0.40, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (b3waffleEdgeDist(x, z) < -0.06) list.push({ p:new THREE.Vector3(x, b3plateY(r) - 0.003, z), n:new THREE.Vector3(0, 1, 0), yaw:i, tilt:0.3, s:0.35 + b3rand(i * 2.3) * 0.75 });
  }
  b3inst(THREE, root, b3foodGeo(THREE, "crumb"), new THREE.MeshStandardMaterial({ roughness:0.9 }), list, { cols });
  const mint = b3mintSprig(THREE, 0.92); mint.position.set(1.66, 0.145, 0.42); mint.rotation.y = 0.5; root.add(mint);
}
function b3squareShadowTex(THREE){
  if (b3squareShadowTex.t) return b3squareShadowTex.t;
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), im = x.createImageData(128, 128);
  for (let i = 0; i < 128; i++) for (let j = 0; j < 128; j++){
    const px = (i / 127 - 0.5) * 3.3, pz = (j / 127 - 0.5) * 3.3, k = (j * 128 + i) * 4, d = b3waffleEdgeDist(px, pz);
    im.data[k] = 46; im.data[k + 1] = 24; im.data[k + 2] = 8; im.data[k + 3] = 175 * (d > 0 ? 1 : Math.pow(1 - b3smooth01(0, 0.32, -d), 2));
  }
  x.putImageData(im, 0, 0); return b3squareShadowTex.t = new THREE.CanvasTexture(c);
}
/* neutral crumb that multiplies the baked browning: open pores, toasted specks, matte flour */
let b3waffleTexCache = null;
function b3waffleTex(THREE){
  if (b3waffleTexCache) return b3waffleTexCache;
  const N = 512, mk = f => { const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"); x.fillStyle = f; x.fillRect(0, 0, N, N); return x; };
  const a = mk("#e6e0d8"), b = mk("#8c8c8c");
  const dot = (x, px, py, r, rgb, al) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]){
    const cx = px + dx, cy = py + dy; if (cx + r < 0 || cx - r > N || cy + r < 0 || cy - r > N) continue;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, "rgba(" + rgb + "," + al + ")"); g.addColorStop(0.55, "rgba(" + rgb + "," + al * 0.8 + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)");
    x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); } };
  const R = b3rand;
  for (let i = 0; i < 130; i++){ const l = i % 2; dot(a, R(i * 3.17) * N, R(i * 5.71) * N, 18 + R(i * 7.3) * 46, l ? "255,250,238" : "176,128,78", l ? 0.30 : 0.20); }
  for (let i = 0; i < 520; i++){ const px = R(i * 1.9 + 9) * N, py = R(i * 2.6 + 4) * N, r = 3 + R(i * 4.7) * 9, l = i % 2; dot(b, px, py, r, l ? "190,190,190" : "96,96,96", 0.42); dot(a, px, py, r, l ? "255,246,226" : "150,100,56", 0.16); }
  for (let i = 0; i < 230; i++){   /* open pores: dark well, pale burst lip */
    const px = R(i * 1.37 + 40) * N, py = R(i * 2.11 + 50) * N, r = 1.6 + Math.pow(R(i * 3.3 + 7), 3) * 7;
    dot(b, px, py, r * 1.7, "200,200,200", 0.5); dot(b, px, py, r, "30,30,30", 0.8); dot(a, px, py, r, "140,88,44", 0.42);
  }
  for (let i = 0; i < 2600; i++){ const px = R(i * 1.21 + 3) * N, py = R(i * 2.71 + 8) * N, r = 0.6 + R(i * 3.9) * 1.5, l = i % 3; (l ? b : a).fillStyle = l === 1 ? "rgba(225,225,225,.34)" : l ? "rgba(40,40,40,.32)" : "rgba(120,72,34,.26)"; (l ? b : a).fillRect(px, py, r, r); }
  const T = (x, srgb) => { const t = new THREE.CanvasTexture(x.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.15, 1.15); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return b3waffleTexCache = { map:T(a, true), bump:T(b) };
}

/* ---------- ice cream ----------
   Every flavour has its own recipe: two colours that ripple through each other,
   how it tears and drags under the scoop, how wet it looks, and what is in it. */
const B3_FLAV = [
  [/malai/i,        { a:0xf5e2b8, b:0xdcbc7c, swirl:0.30, coarse:0.8, stria:1.2, skirt:0.9, lump:0.9, fold:0.9, rough:0.60, inc:[["speck", [0xb99a5a, 0xd8bf86], 26, 0.8], ["nut", [0x9fb457, 0xc9b06a], 7, 0.62]] }],
  [/kesar/i,        { a:0xf3c553, b:0xdb9420, swirl:0.55, coarse:1.0, stria:1.1, skirt:1.0, lump:1.0, fold:1.0, rough:0.56, inc:[["strand", [0xb43a12, 0xd2561a], 16, 1], ["nut", [0x86a63e, 0xa9bd62], 12, 0.8]] }],
  [/pista kulfi/i,  { a:0xd6dea4, b:0xb2c074, swirl:0.45, coarse:0.8, stria:1.2, skirt:0.9, lump:1.0, fold:0.9, rough:0.60, inc:[["nut", [0x7f9c3a, 0x9db355, 0x8a5a52], 15, 0.8], ["speck", [0x6d8436], 24, 0.8]] }],
  [/vanilla/i,      { a:0xfbe8b4, b:0xe6c078, swirl:0.45, coarse:0.8, stria:1.0, skirt:1.0, lump:0.7, fold:1.0, rough:0.54, inc:[["speck", [0x2b1a10, 0x4a3018], 70, 0.55]] }],
  [/strawberry/i,   { a:0xf6a5b0, b:0xda5870, swirl:0.75, coarse:1.0, stria:0.8, skirt:1.1, lump:1.3, fold:1.1, rough:0.52, inc:[["bit", [0xc3223f, 0xa81832, 0xd9455c], 17, 1.0], ["speck", [0xf2cf8a], 22, 0.7]] }],
  [/chocolate/i,    { a:0x70402a, b:0x3c1d10, swirl:0.50, coarse:1.4, stria:1.3, skirt:1.3, lump:0.9, fold:1.3, rough:0.48, inc:[["bit", [0x23100a, 0x32180e], 22, 0.85]] }],
  [/mango/i,        { a:0xfbb63c, b:0xec8410, swirl:0.65, coarse:0.6, stria:0.7, skirt:0.8, lump:1.2, fold:0.8, rough:0.40, inc:[["bit", [0xf59a12, 0xffc64a], 14, 1.05]] }],
  [/butterscotch/i, { a:0xf0c37c, b:0xc87c2a, swirl:0.85, coarse:1.0, stria:0.9, skirt:1.0, lump:0.8, fold:1.0, rough:0.52, inc:[["shard", [0xb9641a, 0xd88a2c, 0x8f4710], 28, 0.9]] }],
  [/currant/i,      { a:0x9a6bab, b:0x451c56, swirl:0.95, coarse:0.8, stria:0.8, skirt:1.0, lump:1.1, fold:1.0, rough:0.42, inc:[["berry", [0x26102f, 0x35163f], 15, 1.0]] }],
  [/pista/i,        { a:0xbcd18c, b:0x8ca858, swirl:0.45, coarse:1.0, stria:1.0, skirt:1.0, lump:1.0, fold:1.0, rough:0.55, inc:[["nut", [0x6f8f34, 0x9db355, 0x7c4a4e], 24, 0.95]] }],
  [/fig|honey/i,    { a:0xe3bd80, b:0xa9662a, swirl:0.80, coarse:1.0, stria:0.9, skirt:1.0, lump:1.1, fold:1.0, rough:0.48, inc:[["bit", [0x6e2b32, 0x8a4038], 11, 1.1], ["speck", [0xf0d08c, 0xc99a4c], 44, 0.7]] }],
  [/cookie|oreo/i,  { a:0xf1ece0, b:0xcfc6b8, swirl:0.40, coarse:0.9, stria:0.9, skirt:1.0, lump:1.2, fold:1.0, rough:0.54, inc:[["bit", [0x1f1a19, 0x2d2523], 30, 1.2], ["speck", [0x1f1a19], 60, 0.9]] }]
];
function b3flavour(name){ const f = B3_FLAV.find(x => x[0].test(String(name || ""))); return f ? f[1] : B3_FLAV[3][1]; }
const B3_SR = 0.52, B3_SC0 = 0.135;   /* scoop radius, and its centre above the mesh origin */
/* radius of the sculpted ball in a direction, plus what the colour needs to know */
function b3scoopField(seed, f){
  const sd = Math.round(seed * 977) + 13, be = seed * 1.9 + 0.7, ga = 0.30 + 0.22 * Math.sin(seed * 2.3);
  const A = [Math.cos(be) * Math.cos(ga), Math.sin(ga), Math.sin(be) * Math.cos(ga)], E1 = [-Math.sin(be), 0, Math.cos(be)];
  const E2 = [A[1] * E1[2] - A[2] * E1[1], A[2] * E1[0] - A[0] * E1[2], A[0] * E1[1] - A[1] * E1[0]];
  const ph0 = seed * 2.1, n = (x, y, z, k, s) => b3vnoise(x * k + seed, y * k - seed * 0.7, z * k + 2.1, sd + s);
  return (x, y, z, info) => {
    const l1 = n(x, y, z, 1.35, 5), l2 = n(x, y, z, 3.1, 9), l3 = n(x, y, z, 7.5, 21);
    const u = x * A[0] + y * A[1] + z * A[2], e1 = x * E1[0] + z * E1[2], e2 = x * E2[0] + y * E2[1] + z * E2[2], rho = Math.hypot(e1, e2) || 1e-4;
    const cp = e1 / rho, sp = e2 / rho, away = b3smooth01(0.12, 0.55, rho);
    /* the scoop drags long parallel furrows around the ball */
    const warp = u + 0.10 * l2 + 0.05 * l1;
    const s1 = b3vnoise(warp * 7 + seed, cp * 0.9, sp * 0.9, sd + 31), s2 = b3vnoise(warp * 17, cp * 1.7 + seed, sp * 1.7, sd + 37);
    /* and leaves a torn lip where the curl closed on itself */
    let e = Math.atan2(sp, cp) - ph0 - 0.45 * b3vnoise(u * 3 + 5, 1, seed, sd + 41) - 0.16 * b3vnoise(u * 11, 3, seed, sd + 43);
    e -= Math.PI * 2 * Math.floor(e / (Math.PI * 2));
    const fold = b3smooth01(0, 0.13, e) * (1 - b3smooth01(0.35, 2.7, e)) * away;
    const pit = Math.max(0, n(x, y, z, 10, 51) - 0.40) * 1.7;
    /* ragged skirt squeezed out around the bottom of the scoop */
    const sk = Math.exp(-Math.pow((y + 0.44 + 0.07 * l2) / 0.13, 2)), fr = 1 - Math.abs(n(x, y * 0.5, z, 6.2, 57)), fr2 = 1 - Math.abs(n(x, y * 0.6, z, 11, 59));
    const skirt = sk * (0.020 + 0.105 * fr * fr + 0.045 * fr2 * fr2 * fr2);
    const d = 0.034 * l1 + f.lump * (0.016 * l2 + 0.012 * l3) + away * (f.coarse * 0.030 * s1 + f.stria * 0.017 * s2) + f.fold * 0.066 * fold - 0.034 * pit + f.skirt * skirt;
    if (info){ info.cav = 0.5 * s1 * away + 0.35 * s2 * away + 0.30 * l3 - 1.1 * pit + 0.5 * fold - (e < 0.10 && away > 0.5 ? 0.55 * (1 - e / 0.10) : e > 6.12 ? 0.5 * (e - 6.12) / 0.16 : 0);
      info.sw = b3smooth01(0.02, 0.55, b3vnoise(warp * 3.2 + 9, cp * 0.8 + seed, sp * 0.8, sd + 63) + 0.25 * l2); info.sk = sk; }
    return B3_SR * (1 + d);
  };
}
const b3scoopCache = new Map();
function b3scoopGeo(THREE, seed, name){
  const key = seed + "|" + name; let g = b3scoopCache.get(key);
  if (g){ b3scoopCache.delete(key); b3scoopCache.set(key, g); return g; }
  const f = b3flavour(name), R = b3scoopField(seed, f), AZ = 128, RO = 66, PMAX = 2.45, FLAT = -0.292;
  const pos = [], uv = [], col = [], idx = [], info = {}, ca = new THREE.Color(f.a), cb = new THREE.Color(f.b), c = new THREE.Color();
  const put = (pol, az) => {
    const s = Math.sin(pol), x = s * Math.cos(az), y = Math.cos(pol), z = s * Math.sin(az), r = R(x, y, z, info);
    let py = y * r; if (py < FLAT) py = FLAT + (py - FLAT) * 0.04;
    pos.push(x * r, B3_SC0 + py, z * r); uv.push(pol * Math.cos(az), pol * Math.sin(az));
    const lv = Math.max(0, Math.min(1, 0.56 + 0.42 * info.cav));
    c.copy(ca).lerp(cb, Math.min(1, f.swirl * info.sw + 0.34 * (1 - lv)));
    const ao = (0.74 + 0.30 * lv) * (0.42 + 0.58 * b3smooth01(-0.62, -0.02, y));
    col.push(Math.min(1, c.r * ao), Math.min(1, c.g * ao), Math.min(1, c.b * ao));
  };
  put(0.0001, 0);
  for (let i = 1; i <= RO; i++){
    const pol = i / RO * PMAX;
    for (let j = 0; j < AZ; j++){
      put(pol, j / AZ * Math.PI * 2);
      const j2 = (j + 1) % AZ;
      if (i === 1) idx.push(0, 1 + j2, 1 + j);
      else { const a = 1 + (i - 2) * AZ, b = a + AZ; idx.push(a + j, a + j2, b + j, a + j2, b + j2, b + j); }
    }
  }
  g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  /* radius tables: the exact surface for toppings, and a relaxed one for poured sauce */
  const TA = 64, TP = 34, PM = 2.05, tbl = new Float32Array(TA * TP);
  for (let p = 0; p < TP; p++) for (let a = 0; a < TA; a++){ const pol = p / TP * PM, az = a / TA * Math.PI * 2, s = Math.sin(pol); tbl[p * TA + a] = R(s * Math.cos(az), Math.cos(pol), s * Math.sin(az)); }
  let soft = tbl.slice();
  for (let k = 0; k < 5; k++){ const nx = soft.slice(); for (let p = 0; p < TP; p++) for (let a = 0; a < TA; a++){ const q = p * TA; nx[q + a] = (soft[q + a] * 2 + soft[q + (a + 1) % TA] + soft[q + (a + TA - 1) % TA] + soft[Math.min(TP - 1, p + 1) * TA + a] + soft[Math.max(0, p - 1) * TA + (p ? a : (a + TA / 2) % TA)]) / 6; } soft = nx; }
  g.userData = { b3cached:true, surf:{ az:TA, pol:TP, polMax:PM, c0:B3_SC0, r:B3_SR, tbl, soft } };
  b3scoopCache.set(key, g);
  if (b3scoopCache.size > 14){ const k = b3scoopCache.keys().next().value; b3scoopCache.get(k).dispose(); b3scoopCache.delete(k); }
  return g;
}
/* distance from the scoop's centre to its surface in a local direction */
function b3scoopSurfR(geo, dx, dy, dz, soft){
  const S = geo && geo.userData && geo.userData.surf; if (!S) return 0.54;
  const L = Math.hypot(dx, dy, dz) || 1, pol = Math.acos(Math.max(-1, Math.min(1, dy / L))), T = soft ? S.soft : S.tbl;
  let az = Math.atan2(dz, dx); if (az < 0) az += Math.PI * 2;
  const fa = az / (Math.PI * 2) * S.az, fp = Math.min(S.pol - 1.001, pol / S.polMax * S.pol), ia = Math.floor(fa) % S.az, ip = Math.floor(fp), ta = fa - Math.floor(fa), tp = fp - ip, a1 = (ia + 1) % S.az, q = ip * S.az, w = q + S.az;
  return (T[q + ia] * (1 - ta) + T[q + a1] * ta) * (1 - tp) + (T[w + ia] * (1 - ta) + T[w + a1] * ta) * tp;
}
/* frosty micro-surface: ice crystals, air pores and short drag marks */
let b3scoopBumpCache = null;
function b3scoopBumpTex(THREE){
  if (b3scoopBumpCache) return b3scoopBumpCache;
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), R = b3rand;
  x.fillStyle = "#969696"; x.fillRect(0, 0, N, N);
  const dot = (px, py, r, g, al) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]){ const cx = px + dx, cy = py + dy; if (cx + r < 0 || cx - r > N || cy + r < 0 || cy - r > N) continue;
    const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, "rgba(" + g + "," + g + "," + g + "," + al + ")"); q.addColorStop(1, "rgba(" + g + "," + g + "," + g + ",0)"); x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2); } };
  for (let i = 0; i < 420; i++) dot(R(i * 2.1) * N, R(i * 3.3 + 1) * N, 6 + R(i * 1.7) * 18, i % 2 ? 210 : 110, 0.30);
  for (let i = 0; i < 1100; i++) dot(R(i * 1.41 + 5) * N, R(i * 2.63 + 7) * N, 1.5 + R(i * 3.7) * 3.5, i % 3 ? 225 : 70, 0.42);
  for (let i = 0; i < 260; i++){ const px = R(i * 1.9 + 3) * N, py = R(i * 2.9 + 2) * N, r = 1.5 + Math.pow(R(i * 4.1), 2) * 5; dot(px, py, r * 1.8, 220, 0.4); dot(px, py, r, 10, 0.85); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5); t.anisotropy = 4;
  return b3scoopBumpCache = t;
}
function b3scoopMat(THREE, name){
  const f = b3flavour(name), a = new THREE.Color(f.a), lum = a.r * 0.3 + a.g * 0.59 + a.b * 0.11;
  const m = new THREE.MeshPhysicalMaterial({ color:0xffffff, vertexColors:true, roughness:f.rough, metalness:0, envMapIntensity:0.50, bumpMap:b3scoopBumpTex(THREE), bumpScale:1.5,
    sheen:0.35, sheenRoughness:0.5, clearcoat:0.16, clearcoatRoughness:0.38, specularIntensity:0.55, ior:1.35 });
  m.sheenColor = a.clone().lerp(new THREE.Color(0xffffff), 0.25);
  /* light scatters inside ice cream, so its shadows glow with its own colour */
  m.emissive = a.clone(); m.emissiveIntensity = 0.05 + 0.07 * lum;
  return m;
}
/* the seeds, fruit, nuts and candy that belong to each flavour, half sunk in the surface */
function b3addChips(THREE, mesh, name, seed){
  const f = b3flavour(name), g = mesh.geometry;
  f.inc.forEach((q, k) => {
    const list = [];
    for (let i = 0; i < q[2]; i++){
      const y = 0.97 - (i + b3rand(i + seed)) / q[2] * 1.32, az = i * 2.399963 + seed + k * 1.3 + b3rand(i * 3.1 + k) * 0.7, s = Math.sqrt(Math.max(0, 1 - y * y));
      const n = new THREE.Vector3(s * Math.cos(az), y, s * Math.sin(az)), r = b3scoopSurfR(g, n.x, n.y, n.z);
      list.push({ p:n.clone().multiplyScalar(r).setY(n.y * r + B3_SC0), n, yaw:b3rand(i + k * 7) * 6.3, tilt:(b3rand(i * 2.7 + k) - 0.5) * 1.1, s:q[3] * (0.65 + 0.6 * b3rand(i * 1.9 + k)) });
    }
    const wet = q[0] === "berry" || q[0] === "bit", m = new THREE.MeshStandardMaterial({ roughness:q[0] === "speck" ? 0.8 : wet ? 0.35 : 0.55, envMapIntensity:0.6 });
    b3inst(THREE, mesh, b3foodGeo(THREE, "in-" + q[0]), m, list, { cols:q[1], shadow:false, embed:q[0] === "speck" ? 0 : q[0] === "strand" ? 0.002 : 0.016 });
  });
}

/* ---------- small shapes, built once and instanced ---------- */
function b3inst(THREE, parent, geo, mat, list, o){
  o = o || {}; if (!list.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), qt = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), c = new THREE.Color();
  list.forEach((L, i) => {
    q.setFromUnitVectors(Y, L.n).multiply(qy.setFromAxisAngle(Y, L.yaw || 0)).multiply(qt.setFromAxisAngle(X, L.tilt || 0));
    m.setMatrixAt(i, M.compose(P.copy(L.p).addScaledVector(L.n, -(o.embed || 0)), q, S.setScalar(L.s || 1)));
    if (o.cols) m.setColorAt(i, c.set(o.cols[(L.c == null ? i : L.c) % o.cols.length]));
  });
  m.castShadow = o.shadow !== false; m.receiveShadow = true; m.computeBoundingBox(); m.computeBoundingSphere(); parent.add(m); return m;
}
/* push a shape's vertices around with noise so no edge is ruler-straight */
function b3rough(g, amp, k, seed){
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + amp * b3vnoise(x * k, y * k, z * k, seed), y + amp * b3vnoise(x * k + 9, y * k, z * k, seed), z + amp * b3vnoise(x * k, y * k + 5, z * k, seed)); }
  g.computeVertexNormals(); return g;
}
function b3tint(THREE, g, fn){
  const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++){ fn(p.getX(i), p.getY(i), p.getZ(i), c); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
}
/* tube with its own radius at every step: cashews, saffron, stems */
function b3tubeGeo(THREE, pts, rad, ring){
  const pos = [], idx = [], n = pts.length, T = new THREE.Vector3(), S = new THREE.Vector3(0, 0, 1), U = new THREE.Vector3();
  pts.forEach((p, i) => {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); S.addScaledVector(T, -S.dot(T)).normalize(); U.crossVectors(T, S);
    for (let j = 0; j < ring; j++){ const a = j / ring * Math.PI * 2, r = rad(i / (n - 1)), c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(p.x + S.x * c + U.x * s, p.y + S.y * c + U.y * s, p.z + S.z * c + U.z * s);
      if (i < n - 1){ const a0 = i * ring + j, b0 = i * ring + (j + 1) % ring; idx.push(a0, b0, a0 + ring, b0, b0 + ring, a0 + ring); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function b3foodGeo(THREE, name){
  const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  return b3sharedGeo("food-" + name, () => {
    let g;
    switch (name){
      case "in-speck": g = new THREE.SphereGeometry(0.0085, 6, 5); g.scale(1, 0.7, 1.3); return g;
      case "in-berry": g = new THREE.SphereGeometry(0.032, 12, 9); return b3rough(g, 0.006, 30, 3);
      case "in-bit": g = new THREE.IcosahedronGeometry(0.030, 1); g.scale(1.1, 0.8, 0.9); return b3rough(g, 0.012, 34, 5);
      case "in-shard": g = b3rbox(THREE, 0.046, 0.026, 0.036, 0.006); return b3rough(g, 0.008, 30, 7);
      case "in-nut": g = new THREE.SphereGeometry(0.026, 10, 7); g.scale(0.62, 0.55, 1.5); return b3rough(g, 0.006, 34, 9);
      case "in-strand": return b3tubeGeo(THREE, [0, 1, 2, 3, 4, 5].map(i => V(i * 0.017 - 0.04, 0.004, 0.010 * Math.sin(i * 1.3))), u => 0.0045 * (1.2 - u * 0.7), 5);
      case "crumb": g = new THREE.IcosahedronGeometry(0.030, 1); g.scale(1, 0.7, 0.9); g.translate(0, 0.016, 0); return b3rough(g, 0.013, 36, 11);
      case "sprinkle": g = new THREE.CapsuleGeometry(0.0125, 0.056, 3, 8); g.rotateZ(Math.PI / 2); g.translate(0, 0.0125, 0); return g;
      case "chip": return new THREE.LatheGeometry([[0, 0], [0.036, 0.001], [0.044, 0.010], [0.043, 0.022], [0.034, 0.036], [0.020, 0.048], [0.009, 0.060], [0.004, 0.070], [0, 0.073]].map(q => new THREE.Vector2(q[0], q[1])), 18);
      case "almond": {   /* a shaved flake: ivory face inside a thin brown skin */
        const N = 26, T = 0.007, pos = [0, T, 0, 0, -T, 0], col = [], idx = [], iv = C(0xf5e3bd), sk = C(0x9c5a2a); [iv, iv].forEach(c => col.push(c.r, c.g, c.b));
        for (let i = 0; i < N; i++){ const a = i / N * Math.PI * 2, r = 0.040 * (1 - 0.42 * Math.max(0, Math.cos(a))), x = Math.cos(a) * 0.078, z = Math.sin(a) * r, y = 0.010 * Math.cos(a);
          [[0.86, T, iv], [1, 0, sk], [0.86, -T, iv]].forEach(q => { pos.push(x * q[0], y * q[0] * q[0] + q[1], z * q[0]); col.push(q[2].r, q[2].g, q[2].b); });
          const p = 2 + i * 3, n = 2 + (i + 1) % N * 3; idx.push(0, n, p, 1, p + 2, n + 2, p, n, p + 1, n, n + 1, p + 1, p + 1, n + 1, p + 2, n + 1, n + 2, p + 2); }
        g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.translate(0, 0.012, 0); return g; }
      case "cashew": g = b3tubeGeo(THREE, Array.from({ length:15 }, (_, i) => { const a = -1.75 + i / 14 * 3.5; return V(Math.sin(a) * 0.052, 0.030, Math.cos(a) * 0.052 - 0.02); }), u => 0.033 * Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, u))), 0.42) * (0.86 + 0.24 * u) + 0.001, 10);
        return b3tint(THREE, b3rough(g, 0.004, 22, 13), (x, y, z, c) => c.set(0xf0d7a4).lerp(C(0xd3a35f), Math.max(0, Math.min(1, 0.4 + 3 * b3vnoise(x * 20, y * 20, z * 20, 3) * 0.3))));
      case "pista": g = new THREE.SphereGeometry(0.036, 12, 9); g.scale(0.62, 0.55, 1.35); g.translate(0, 0.018, 0); return b3tint(THREE, b3rough(g, 0.006, 26, 15), (x, y, z, c) => c.set(0x9bb348).lerp(C(0x7a4550), b3vnoise(x * 24, y * 24, z * 24, 5) > 0.15 ? 0.65 : 0));
      case "brownie0": case "brownie1": case "brownie2": {
        const k = +name.slice(-1), s = 0.150 + k * 0.022; g = new THREE.BoxGeometry(s, s * 0.72, s * 0.88, 7, 5, 6); b3rough(g, 0.030, 9 + k, 17 + k); b3rough(g, 0.012, 32, 19); g.translate(0, s * 0.34, 0);
        return b3tint(THREE, g, (x, y, z, c) => c.set(y > s * 0.62 ? 0x7a4a30 : 0x3f2013).multiplyScalar(0.82 + 0.4 * Math.abs(b3vnoise(x * 34, y * 34, z * 34, 21)))); }
      case "mangocube": g = new THREE.BoxGeometry(0.105, 0.088, 0.098, 5, 4, 5); { const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const v = V(p.getX(i), p.getY(i), p.getZ(i)), l = v.length(); v.multiplyScalar(1 - 0.17 * b3smooth01(0.058, 0.088, l)); p.setXYZ(i, v.x, v.y, v.z); } } b3rough(g, 0.010, 14, 23); g.translate(0, 0.040, 0); return g;
      case "blueberry": {   /* bloom-dusted skin and a five-point crown pressed into the top */
        const cr = 0.022; g = new THREE.SphereGeometry(0.058, 30, 20); const p = g.attributes.position;
        for (let i = 0; i < p.count; i++){ let x = p.getX(i), y = p.getY(i) * 0.88, z = p.getZ(i); const r = Math.hypot(x, z), a = Math.atan2(z, x); if (y > 0.03 && r < 0.034){ const st = cr * (1 + 0.32 * Math.cos(a * 5)); y += 0.011 * Math.exp(-Math.pow((r - st) / 0.006, 2)) - 0.012 * (1 - b3smooth01(st * 0.4, st, r)); } p.setXYZ(i, x, y + 0.048, z); }
        g.computeVertexNormals();
        return b3tint(THREE, g, (x, y, z, c) => { const r = Math.hypot(x, z), up = y > 0.085 && r < 0.030; c.set(0x2a3566).lerp(C(0x8c9ac4), up ? 0 : Math.max(0, 0.28 + 0.5 * b3vnoise(x * 26, y * 26, z * 26, 27))); if (up && r < 0.017) c.set(0x141a38); }); }
      case "marsh": return new THREE.LatheGeometry([[0, 0], [0.050, 0.001], [0.060, 0.008], [0.0625, 0.020], [0.0615, 0.052], [0.056, 0.063], [0.046, 0.067], [0, 0.066]].map(q => new THREE.Vector2(q[0], q[1])), 22);
      case "pearl": g = new THREE.SphereGeometry(0.040, 18, 14); g.translate(0, 0.034, 0); return g;
      case "pecan": { g = new THREE.SphereGeometry(0.060, 28, 18); const p = g.attributes.position;
        for (let i = 0; i < p.count; i++){ const x = p.getX(i) / 0.06, y = p.getY(i) / 0.06, z = p.getZ(i) / 0.06, tp = 1 - 0.35 * x * x; const gr = 0.13 * Math.pow(Math.abs(Math.sin(z * 7 + 0.3 * Math.sin(x * 9))), 0.7) * (y > 0 ? 1 : 0.2), mid = 0.30 * Math.exp(-Math.pow(z / 0.10, 2)) * (y > 0 ? 1 : 0); p.setXYZ(i, x * 0.098, (y * 0.52 * (1 - gr - mid)) * 0.06 * tp + 0.030, z * 0.056 * tp); }
        g.computeVertexNormals(); return b3tint(THREE, g, (x, y, z, c) => c.set(0x9b5a28).lerp(C(0x4f2710), Math.max(0, Math.min(1, 1.25 - (y - 0.03) / 0.022)))); }
      case "biscuit": {   /* caramelised biscuit finger with a pinked edge and stamped border */
        const N = 72, L = 0.235, W = 0.105, pos = [], idx = [], H = [0, 0.012, 0.040, 0.046, 0.046, 0.040, 0.040], K = [0.95, 1, 1, 0.95, 0.80, 0.76, 0];
        for (let r = 0; r < K.length; r++) for (let i = 0; i < N; i++){ const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(c), 7) + Math.pow(Math.abs(s), 7), 1 / 7), e = r > 0 && r < 4 ? 1 + 0.030 * Math.cos(i / N * Math.PI * 2 * 18) : 1; pos.push(c * q * L * K[r] * e, H[r], s * q * W * K[r] * e);
          if (r < K.length - 1){ const a0 = r * N + i, b0 = r * N + (i + 1) % N; idx.push(a0, a0 + N, b0, b0, a0 + N, b0 + N); } }
        g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
      case "cookie": {   /* dark cocoa sandwich cookie, embossed, cream filled */
        const pr = [[0, -0.050], [0.150, -0.050], [0.170, -0.044], [0.172, -0.022], [0.166, -0.018], [0.158, -0.017], [0.158, 0.017], [0.166, 0.018], [0.172, 0.022], [0.170, 0.044], [0.152, 0.050], [0.140, 0.043], [0.128, 0.050], [0.085, 0.050], [0.075, 0.044], [0.062, 0.050], [0, 0.050]];
        g = new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(q[0], q[1])), 56); const p = g.attributes.position;
        for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > 0.163 && Math.abs(y) > 0.02){ const k = 1 + 0.022 * Math.cos(a * 28); p.setX(i, x * k); p.setZ(i, z * k); } }
        g.computeVertexNormals(); return b3tint(THREE, g, (x, y, z, c) => c.set(Math.abs(y) < 0.0175 && Math.hypot(x, z) > 0.1 ? 0xf6eee0 : 0x241815)); }
    }
  });
}
/* strawberry: seeded skin, or a cut half showing the pale heart */
function b3berryGeo(THREE, cut){
  return b3sharedGeo("food-strawberry" + (cut ? "-cut" : ""), () => {
    const C = h => new THREE.Color(h), prof = u => 0.128 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62) * 0.985 + 0.02), 0.72) * (0.42 + 0.72 * u), H = 0.31, NU = 26, NA = cut ? 26 : 48, pos = [], col = [], idx = [];
    const red = C(0xc4122c), pale = C(0xe8606a), white = C(0xf9d9cf), c = new THREE.Color(), span = cut ? Math.PI : Math.PI * 2;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++){
      const u = i / NU, a = j / NA * span, row = u * 11, sa = (a / (Math.PI * 2) * 13 + (Math.floor(row) % 2) * 0.5) % 1 - 0.5, sr = row % 1 - 0.5, seed = Math.exp(-(sa * sa * 34 + sr * sr * 20)) * b3smooth01(0.06, 0.16, u) * (1 - b3smooth01(0.90, 0.97, u));
      const r = prof(u) * (1 + 0.03 * Math.sin(a * 3)) * (1 - 0.055 * seed); pos.push(Math.cos(a) * r, u * H, Math.sin(a) * r);
      c.copy(red).lerp(pale, b3smooth01(0.80, 1, u) * 0.8); if (seed > 0.55) c.set(0xe9c46a); col.push(c.r, c.g, c.b);
      if (i < NU && j < NA){ const p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    }
    if (cut){ const b = pos.length / 3, M = 14;
      for (let i = 0; i <= NU; i++) for (let j = 0; j <= M; j++){ const u = i / NU, v = j / M * 2 - 1, r = prof(u) * (v > 0 ? 1 : 1), k = Math.max(Math.abs(v), Math.abs(u - 0.55) * 1.9); pos.push(v * r, u * H, -0.001); c.copy(white).lerp(pale, b3smooth01(0.18, 0.62, k)).lerp(red, b3smooth01(0.74, 0.98, k)); if (k < 0.24 && Math.abs(v) < 0.12) c.lerp(pale, 0.5); col.push(c.r, c.g, c.b);
        if (i < NU && j < M){ const p = b + i * (M + 1) + j, q = p + M + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (cut){ g.rotateX(Math.PI / 2); g.translate(0, 0.098, -H / 2); }   /* lies on its round side, cut face up */
    return g;
  });
}
function b3strawberry(THREE, scale, cut){
  const g = new THREE.Group(), body = new THREE.Mesh(b3berryGeo(THREE, cut), new THREE.MeshPhysicalMaterial({ vertexColors:true, side:THREE.DoubleSide, roughness:0.30, clearcoat:0.6, clearcoatRoughness:0.18, envMapIntensity:0.7 }));
  body.castShadow = body.receiveShadow = true; g.add(body);
  const leaf = b3sharedGeo("food-berryleaf", () => { const pos = [], idx = []; for (let i = 0; i <= 6; i++){ const u = i / 6, w = 0.024 * Math.sin(Math.PI * Math.pow(u, 0.6)); for (const v of [-1, 0, 1]) pos.push(u * 0.115, 0.030 * Math.sin(u * 2.6) - (v ? 0 : 0.006), v * w); if (i < 6){ const p = i * 3; idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3, p + 1, p + 2, p + 4, p + 2, p + 5, p + 4); } }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q; });
  const lm = new THREE.MeshStandardMaterial({ color:0x4c8a30, roughness:0.6, side:THREE.DoubleSide }), cap = new THREE.Group();
  for (let i = 0; i < 7; i++){ if (cut && (i / 7 > 0.55)) continue; const l = new THREE.Mesh(leaf, lm); l.rotation.y = i / 7 * Math.PI * 2; l.castShadow = true; cap.add(l); }
  const st = new THREE.Mesh(b3sharedGeo("food-berrystalk", () => { const q = new THREE.CylinderGeometry(0.008, 0.011, 0.06, 7); q.translate(0, 0.03, 0); return q; }), lm); cap.add(st);
  if (cut){ cap.position.set(0, 0.100, 0.150); cap.rotation.x = Math.PI / 2; cap.scale.setScalar(0.85); } else cap.position.y = 0.306;
  g.add(cap); g.scale.setScalar(scale || 1); return g;
}

/* ---------- where things land ----------
   One description of the finished dessert surface for every garnish and sauce. */
function b3scoopR(t){ return B3_SR * (t.s || 0.85); }
function b3scoopC(t){ return t.y - 0.335 * (t.s || 0.85); }
function b3baseY(kind, x, z, r){ return kind === "waffle" ? b3waffleRestY(x, z, r || 0) : kind === "sundae" ? b3crownY(x, z) + (B.sauce && (B.pour || "Classic") === "Classic" ? 0.020 : 0) : -9; }
/* the point on a scoop's real sculpted surface in a direction, sauce included */
function b3onScoop(THREE, t, i, dir, sink){
  const slot = b3 && b3hasScoops(B.kind) && b3.slots && b3.slots[i], sc = t.s || 0.85;
  if (slot && slot.mesh && slot.mesh.geometry.userData.surf){
    const g = slot.mesh.geometry, q = slot.mesh.quaternion, ld = dir.clone().applyQuaternion(q.clone().invert());
    const r = (b3scoopSurfR(g, ld.x, ld.y, ld.z) + (B.sauce && dir.y > 0.62 ? 0.016 : 0)) * sc;
    return new THREE.Vector3(slot.sp[0], slot.sp[1], slot.sp[2]).add(new THREE.Vector3(0, B3_SC0 * sc, 0).applyQuaternion(q)).addScaledVector(dir, r - (sink || 0));
  }
  return new THREE.Vector3(t.x, b3scoopC(t), t.z).addScaledVector(dir, 0.545 * sc - (sink || 0));
}
function b3blocked(tops, i, p, clear){
  return tops.some((t, k) => k !== i && Math.hypot(p.x - t.x, p.y - b3scoopC(t), p.z - t.z) < b3scoopR(t) * 1.03 + (clear || 0));
}
/* space already taken by garnishes that went on earlier */
function b3taken(p, r){ return (b3.occ || []).some(o => Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < (o.r + r) * 0.92); }
function b3claim(p, r){ (b3.occ = b3.occ || []).push({ x:p.x, y:p.y, z:p.z, r }); }
/* drop something straight down at x,z: it stops on a scoop or on the base */
function b3land(THREE, kind, x, z, tops, r){
  let best = -1, by = -9, q = 0;
  tops.forEach((t, i) => { const R = b3scoopR(t), dx = x - t.x, dz = z - t.z, k = R * R - dx * dx - dz * dz; if (k > 0){ const y = b3scoopC(t) + Math.sqrt(k); if (y > by){ by = y; best = i; q = k; } } });
  if (best >= 0){
    const t = tops[best], n = new THREE.Vector3(x - t.x, Math.sqrt(q), z - t.z).normalize(); if (n.y < 0.42) return null;
    const p = b3onScoop(THREE, t, best, n); return b3blocked(tops, best, p, r * 0.6) ? null : { p, n };
  }
  if (kind !== "waffle" && kind !== "sundae") return null;
  if (kind === "waffle" && b3waffleEdgeDist(x, z) < 0.07 + r * 0.8) return null;
  if (kind === "sundae" && Math.hypot(x, z) > 0.73) return null;
  const y = b3baseY(kind, x, z, r), p = new THREE.Vector3(x, y, z); if (b3blocked(tops, -1, p, r * 0.7)) return null;
  const e = 0.03, n = kind === "waffle" ? new THREE.Vector3((b3waffleSurfY(x - e, z) - b3waffleSurfY(x + e, z)) * (r < 0.03 ? 0.7 : 0.15), 2 * e, (b3waffleSurfY(x, z - e) - b3waffleSurfY(x, z + e)) * (r < 0.03 ? 0.7 : 0.15)).normalize()
    : new THREE.Vector3(b3crownY(x - e, z) - b3crownY(x + e, z), 2 * e, b3crownY(x, z - e) - b3crownY(x, z + e)).normalize();
  return { p, n };
}
/* sprinkle n small pieces from above, spread evenly and never through one another */
function b3sprinkle(THREE, cfg, ti, n, r, o){
  o = o || {}; const out = [], kind = cfg.kind, tops = cfg.scoopTops || [], at = cfg.anchor;
  for (let j = 0; j < n * 9 && out.length < n; j++){
    const a = (j * 0.7548776662 + ti * 0.3183 + 0.11) % 1, b = (j * 0.56984029 + ti * 0.6117 + 0.37) % 1; let h = null;
    if (kind === "shake" || kind === "kulfi"){ h = b3landCream(THREE, kind, a, b * Math.PI * 2); }
    else {
      let x, z; const w = b * Math.PI * 2;
      if (at){ const q = Math.sqrt(a) * (0.24 + 0.012 * Math.min(18, n)); x = at[0] + Math.cos(w) * q; z = at[1] + Math.sin(w) * q; }
      else if (kind === "waffle"){ x = (a - 0.5) * 2.3; z = (b - 0.5) * 2.3; }
      else { const q = Math.sqrt(a) * 0.74; x = Math.cos(w) * q; z = Math.sin(w) * q; }
      h = b3land(THREE, kind, x, z, tops, r);
    }
    if (!h || b3taken(h.p.clone().addScaledVector(h.n, r * 0.6), r * (o.loose ? 0.45 : 1))) continue;
    if (!o.loose) b3claim(h.p.clone().addScaledVector(h.n, r * 0.6), r);
    out.push(Object.assign(h, { yaw:b3rand(j * 1.71 + ti * 3.3) * 6.283, tilt:(b3rand(j * 2.53 + ti) - 0.5) * 2 * (o.tilt || 0), s:(o.s0 || 0.85) + b3rand(j * 1.3 + ti) * (o.s1 || 0.3), c:Math.floor(b3rand(j * 4.7 + ti) * 97) }));
  }
  return out;
}
/* the domed tops of shakes and kulfi */
function b3landCream(THREE, kind, a, w){
  const c = Math.cos(w), s = Math.sin(w), slope = (f, r) => { const e = 0.02; return (f(r + e) - f(Math.max(0, r - e))) / (r > e ? 2 * e : e); };
  if (kind === "kulfi" && B.serve !== "Matka"){ const RX = 0.385, RZ = 0.245, r = 0.02 + Math.sqrt(a) * RX * 0.86, h = RZ * Math.sqrt(Math.max(0, 1 - r * r / (RX * RX))); return { p:new THREE.Vector3(c * r, 1.537 + h, s * r), n:new THREE.Vector3(c * r / (RX * RX), h / (RZ * RZ) + 0.35, s * r / (RX * RX)).normalize() }; }
  const f = kind === "shake" ? b3shakeDomeY : b3matkaMoundY, r = 0.03 + Math.sqrt(a) * (kind === "shake" ? 0.50 : 0.52), d = slope(f, r);
  return { p:new THREE.Vector3(c * r, f(r) + (kind === "shake" ? 0.026 : 0.004), s * r), n:new THREE.Vector3(-c * d, 1, -s * d).normalize() };
}
/* resting places for whole garnishes: clear of scoops, of each other and of the rim */
function b3spots(THREE, cfg, ti, n, r, pol){
  const kind = cfg.kind, tops = cfg.scoopTops || [], out = [], at = cfg.anchor;
  const add = h => { const c = h && h.p.clone().addScaledVector(h.n, r * 0.7); if (!h || b3taken(c, r)) return false; b3claim(c, r); out.push(h); return true; };
  if (at) for (let k = 0; k < 40 && out.length < n; k++){ const q = k ? r * (0.9 + 0.12 * k) : 0, a = k * 2.399963; add(b3land(THREE, kind, at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q, tops, r)); }
  if (kind === "waffle"){
    const L = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++){ const x = i * 0.155, z = j * 0.155, near = tops.reduce((m, t) => Math.min(m, Math.hypot(x - t.x, z - t.z) - b3scoopR(t)), tops.length ? 9 : Math.hypot(x, z)); if (near > r * 0.55 || !tops.length) L.push([x, z, near + 0.55 * b3rand(i * 3.1 + j * 7.7 + ti * 5.3)]); }
    L.sort((a, b) => a[2] - b[2]); for (let k = 0; k < L.length && out.length < n; k++) add(b3land(THREE, kind, L[k][0], L[k][1], tops, r));
  }
  for (let k = 0; k < 36 && out.length < n && tops.length; k++){   /* shoulders of the scoops */
    const i = k % tops.length, a = 0.6 + ti + k * 1.9, p = (pol || 0.6) + 0.10 * Math.floor(k / 9), d = new THREE.Vector3(Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)), q = b3onScoop(THREE, tops[i], i, d);
    if (!b3blocked(tops, i, q.clone().addScaledVector(d, r), r * 0.7)) add({ p:q, n:d });
  }
  for (let k = 0; k < 24 && out.length < n && kind === "sundae"; k++){ const a = ti + k * 2.399963, q = 0.12 + 0.022 * k; add(b3land(THREE, kind, Math.cos(a) * q, Math.sin(a) * q, tops, r * 0.8)); }
  return out;
}

/* ---------- toppings ---------- */
const B3_TOP_ORDER = ["Whipped cream", "Cherry", "Wafer roll", "Choco sticks", "Fresh strawberry", "Biscoff crumb", "Brownie bits", "Mango cubes", "Blueberry", "Mini marshmallows", "Pecan praline", "Caramel pearls", "Crushed nuts", "Chocolate chips", "Honey drizzle", "Sprinkles"];
function b3addToppings(THREE, root, cfg){
  b3eachTopping((name, ti) => b3addTopping(THREE, root, name, ti, Object.assign({}, cfg, { anchor:(B.place && B.place.t && B.place.t[name]) || null })));
}
function b3addTopping(THREE, root, name, ti, cfg){
  const kind = cfg.kind, tops = cfg.scoopTops || [], cream = kind === "shake" || kind === "kulfi";
  const high = tops.length ? tops.reduce((a, b) => b.y > a.y ? b : a) : null, G = n => b3foodGeo(THREE, n);
  const phys = (rough, extra) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness:rough, clearcoat:0, envMapIntensity:0.6 }, extra));
  const rain = (geo, mat, n, r, o) => { const L = b3sprinkle(THREE, cfg, ti + (o && o.k || 0), cream ? Math.ceil(n * 0.42) : kind === "waffle" && !cfg.anchor ? n : Math.ceil(n * 0.72), r, o); b3inst(THREE, root, G(geo), mat, L, o); return L; };
  const seat = (obj, h, yaw, tilt, sink) => { b3seat(THREE, obj, h.p.clone().addScaledVector(h.n, -(sink || 0)), h.n, yaw, tilt); root.add(obj); };
  switch (name){
    case "Sprinkles": rain("sprinkle", phys(0.32, { clearcoat:0.4 }), 150, 0.024, { loose:true, tilt:0.25, s0:0.8, s1:0.25, cols:[0xf23d6e, 0x2aa7dc, 0xffc02b, 0x55b84f, 0xfffaf0, 0x8a5be0, 0xff7326] }); break;
    case "Chocolate chips": rain("chip", phys(0.34, { clearcoat:0.25 }), 46, 0.040, { tilt:0.35, s0:0.80, s1:0.35, embed:0.006, cols:[0x3a1c0f, 0x2c140a, 0x472413] }); break;
    case "Crushed nuts":
      rain("cashew", phys(0.5, { vertexColors:true }), 9, 0.056, { tilt:0.4, s0:0.85, s1:0.3, embed:0.006 });
      rain("almond", phys(0.55, { vertexColors:true, side:THREE.DoubleSide }), 26, 0.050, { k:3.3, tilt:0.5, s0:0.75, s1:0.4, embed:0.004 });
      rain("pista", phys(0.6, { vertexColors:true }), 20, 0.034, { k:6.1, tilt:0.4, s0:0.65, s1:0.45, embed:0.005 }); break;
    case "Brownie bits": [0, 1, 2].forEach(k => rain("brownie" + k, phys(0.62, { vertexColors:true, clearcoat:0.12, clearcoatRoughness:0.5 }), 5, 0.088, { k:k * 2.3, tilt:0.3, s0:0.72, s1:0.34, embed:0.012 })); break;
    case "Biscoff crumb": {
      const m = phys(0.78, { color:0xb8692c, bumpMap:b3waffleTex(THREE).bump, bumpScale:1.2 });
      if (!cream) b3spots(THREE, cfg, ti, kind === "waffle" ? 2 : 1, 0.17, 0.75).forEach((h, i) => { const b = new THREE.Mesh(G("biscuit"), m); b.castShadow = b.receiveShadow = true; b.scale.setScalar(kind === "waffle" ? 1.05 : 0.82); seat(b, h, i * 1.9 + 0.7, 0.16, 0.004); });
      rain("crumb", new THREE.MeshStandardMaterial({ roughness:0.9 }), 90, 0.026, { loose:true, tilt:0.8, s0:0.45, s1:0.85, cols:[0xb8692c, 0x9a5220, 0xcf8644] }); break; }
    case "Mango cubes": rain("mangocube", phys(0.24, { clearcoat:0.6, clearcoatRoughness:0.2, emissive:0x5a2a00, emissiveIntensity:0.25 }), 17, 0.066, { tilt:0.35, s0:0.85, s1:0.3, embed:0.008, cols:[0xf9a51a, 0xffb52e, 0xf08f0c] }); break;
    case "Blueberry": rain("blueberry", phys(0.42, { vertexColors:true, clearcoat:0.3, clearcoatRoughness:0.35 }), 19, 0.060, { tilt:0.8, s0:0.88, s1:0.3, embed:0.008 }); break;
    case "Mini marshmallows": rain("marsh", phys(0.72, { sheen:0.4, emissive:0x3a2a24, emissiveIntensity:0.25 }), 15, 0.066, { tilt:1.2, s0:0.85, s1:0.25, embed:0.004, cols:[0xfff6ec, 0xffc9d6, 0xfff6ec, 0xffe7b4] }); break;
    case "Caramel pearls": rain("pearl", phys(0.12, { clearcoat:1, clearcoatRoughness:0.06, envMapIntensity:0.9, emissive:0x4a1c00, emissiveIntensity:0.3 }), 26, 0.042, { s0:0.75, s1:0.3, embed:0.004, cols:[0xc06c18, 0xa9560f, 0xd4822a] }); break;
    case "Pecan praline": rain("pecan", phys(0.34, { vertexColors:true, clearcoat:0.55, clearcoatRoughness:0.25 }), 15, 0.078, { tilt:0.35, s0:0.92, s1:0.3, embed:0.008 }); break;
    case "Whipped cream": {
      b3.whips = [];
      const put = (h, s) => { const c = b3whippedCream(THREE, s); c.position.copy(h.p); c.position.y -= 0.02; root.add(c); b3claim(h.p.clone().setY(h.p.y + 0.16 * s), 0.19 * s); b3.whips.push({ p:h.p.clone().setY(h.p.y + 0.36 * s), n:new THREE.Vector3(0, 1, 0) }); };
      if (kind === "shake") put({ p:new THREE.Vector3(0, 2.605, 0) }, 1.06);
      else if (kind === "kulfi") put({ p:new THREE.Vector3(0, B.serve === "Matka" ? 0.97 : 1.73, 0) }, B.serve === "Matka" ? 0.86 : 0.80);
      else if (kind === "waffle"){ const L = b3spots(THREE, cfg, ti, tops.length ? 2 : 1, 0.22); b3.occ = (b3.occ || []).slice(0, -L.length || undefined); L.forEach((h, i) => put(h, tops.length ? 0.92 - i * 0.12 : 1.25)); }
      else { const h = cfg.anchor && b3land(THREE, kind, cfg.anchor[0], cfg.anchor[1], tops, 0.1); put(h || { p:high ? b3onScoop(THREE, high, tops.indexOf(high), new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(0, b3crownY(0, 0), 0) }, high ? 0.92 * (high.s / 0.82) : 1.15); }
      break; }
    case "Cherry": {
      let L = [];
      const whips = B.toppings.includes("Whipped cream") && b3.whips && b3.whips.length && !cfg.anchor ? b3.whips : null;
      if (whips) L = whips.map(h => ({ p:h.p.clone(), n:h.n })); 
      else if (cfg.anchor || !tops.length) L = b3spots(THREE, cfg, ti, 3, 0.13);
      else L = (cream ? [high] : tops.slice(0, 3)).map(t => { const i = tops.indexOf(t), a = 0.9 + i * 2.2, d = new THREE.Vector3(0.24 * Math.cos(a), 1, 0.24 * Math.sin(a)).normalize(); return { p:b3onScoop(THREE, t, i, d), n:d }; });
      L.forEach((h, i) => { b3claim(h.p.clone().addScaledVector(h.n, 0.11), 0.13); seat(b3cherry(THREE, 0.80), h, i * 1.9 + 0.5, 0.10, whips ? 0.01 : 0.026); });
      break; }
    case "Fresh strawberry":
      b3spots(THREE, cfg, ti, cream ? 2 : kind === "waffle" ? 5 : 3, 0.145, 0.72).forEach((h, i) => { const cut = i % 3 !== 0 || cream, s = b3strawberry(THREE, cut ? 0.95 : 0.88, cut);
        if (!cut){ const lie = new THREE.Group(); s.rotation.z = 1.25; s.position.set(0.13, 0.115, 0); lie.add(s); seat(lie, h, i * 2.3 + ti, 0, 0.01); } else seat(s, h, i * 2.1 + ti + 0.4, 0.16, 0.012); });
      break;
    case "Wafer roll": case "Choco sticks": {
      const roll = name === "Wafer roll", num = roll ? 2 : 3, r = roll ? 0.072 : 0.036;
      if (kind === "waffle" && !tops.length){   /* laid across the ridges */
        const a = cfg.anchor || (roll ? [0.12, -0.42] : [-0.36, 0.40]);
        for (let i = 0; i < num; i++){ const L = roll ? 0.92 : 0.96, yaw = (roll ? 0.35 : -0.5) + i * (roll ? 0.30 : 0.16), o = (i - (num - 1) / 2) * (roll ? 0.20 : 0.13), g = new THREE.Group(), m = roll ? b3waferRoll(THREE, L, r) : b3chocoStick(THREE, L, r);
          m.rotation.z = Math.PI / 2; if (!roll) m.position.x = L / 2; g.add(m); g.position.set(a[0] - Math.sin(yaw) * o, B3_W.TOP + r - 0.004, a[1] + Math.cos(yaw) * o); g.rotation.y = -yaw; b3claim(g.position, 0.2); root.add(g); }
        break;
      }
      /* otherwise planted: tried all the way round until a stick clears every scoop */
      const an = cfg.anchor, src = high || { x:0, y:b3crownY(0, 0) + 0.12, z:0, s:0.6 }; let ax = 0, az = 0;
      tops.forEach(t => { ax += src.x - t.x; az += src.z - t.z; }); const pref = an ? Math.atan2(an[1] - src.z, an[0] - src.x) : (Math.hypot(ax, az) > 0.05 ? Math.atan2(az, ax) : -2.3) + (roll ? 0 : 1.9);
      let best = pref, bs = -9;
      for (let k = 0; k < 16; k++){ const w = pref + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.39, d = new THREE.Vector3(Math.cos(w) * 0.55, 0.84, Math.sin(w) * 0.55); let m = 9; for (let q = 0.35; q < 0.9; q += 0.15) tops.forEach(t => { if (t !== src) m = Math.min(m, Math.hypot(src.x + d.x * q - t.x, b3scoopC(src) + d.y * q - b3scoopC(t), src.z + d.z * q - t.z) - b3scoopR(t)); }); const sc = Math.min(m, 0.15) - Math.abs(w - pref) * 0.02; if (sc > bs){ bs = sc; best = w; } }
      for (let i = 0; i < num; i++){
        const w = best + (i - (num - 1) / 2) * (roll ? 0.42 : 0.30), lean = 0.50 + i * 0.05, d = new THREE.Vector3(Math.cos(w) * lean, 1, Math.sin(w) * lean).normalize(), L = (roll ? 0.80 : 0.84) - i * 0.06, R = b3scoopR(src);
        const foot = new THREE.Vector3(src.x + Math.cos(w) * R * 0.30, b3scoopC(src) + R * 0.45, src.z + Math.sin(w) * R * 0.30), m = roll ? b3waferRoll(THREE, L, r) : b3chocoStick(THREE, L, r);
        m.position.copy(foot).addScaledVector(d, roll ? L / 2 : 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); root.add(m); b3claim(foot.clone().addScaledVector(d, R * 0.72), 0.10);
      }
      break; }
    case "Honey drizzle": {
      const mat = new THREE.MeshPhysicalMaterial({ color:0xd58210, roughness:0.08, clearcoat:1, clearcoatRoughness:0.04, envMapIntensity:0.8, transparent:true, opacity:0.90, emissive:0x6a2c00, emissiveIntensity:0.35 });
      const runs = [];
      if (kind === "waffle") b3drizzlePaths("Zigzag", 0.9).slice(0, 1).forEach(p => b3wafflePour(THREE, p, tops, 0.030).forEach(q => runs.push(q)));
      if (kind === "sundae" && !tops.length) runs.push(b3pathOnCrown(THREE, "Swirl"));
      tops.slice(0, 3).forEach((t, i) => runs.push({ p:b3capPath("Swirl", 1.3 + i).map(q => b3onScoop(THREE, t, i, new THREE.Vector3(q[0], Math.sqrt(Math.max(0.05, 1 - q[0] * q[0] - q[1] * q[1])), q[1]).normalize(), -0.010)), c:[t.x, b3scoopC(t), t.z] }));
      runs.forEach(q => { if (q.c) q.n = q.p.map(v => new THREE.Vector3(v.x - q.c[0], v.y - q.c[1], v.z - q.c[2]).normalize()); });
      root.add(b3strand(THREE, runs, mat, { w:0.021, h:0.017 }));
    }
  }
}

/* ---------- poured sauce ---------- */
const B3_POURS = ["Classic", "Zigzag", "Swirl", "Lattice"];
function b3sauceMaterial(THREE){
  if (!B.sauce) return null;
  const k = B3_SAUCE_LOOK[B.sauce] || { color:0x4a2412, rough:0.14 }, c = new THREE.Color(k.color);
  const m = new THREE.MeshPhysicalMaterial({ color:c, roughness:k.rough, metalness:0, clearcoat:0.85, clearcoatRoughness:0.09, envMapIntensity:0.58, specularIntensity:0.8, ior:1.45 });
  m.emissive = c.clone(); m.emissiveIntensity = k.glow || 0; return m;
}
/* A rope of sauce with a round, wet cross-section. runs: [{p:[points], n:[normals]?}].
   The triangles are laid down in pouring order, so it can be drawn on as it flows. */
function b3strand(THREE, runs, mat, o){
  const pos = [], idx = [], RING = o.ring || 9, T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(), pS = new THREE.Vector3();
  runs.forEach((run, ri) => {
    const P = run.p, n = P.length; if (n < 4) return; const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
    const tot = len[n - 1], b = pos.length / 3, tail = Math.min(0.10, tot * 0.3); pS.set(0, 0, 0);
    for (let i = 0; i < n; i++){
      T.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); if (run.n) U.copy(run.n[i]); else U.set(0, 1, 0);
      S.crossVectors(T, U); if (S.lengthSq() < 0.02) S.copy(pS.lengthSq() ? pS : S.set(1, 0, 0)); S.normalize(); if (pS.lengthSq()) S.lerp(pS, 0.55).normalize(); pS.copy(S); N.crossVectors(S, T).normalize();
      const e = Math.min(1, Math.min(len[i], tot - len[i]) / tail), cap = Math.sqrt(Math.max(0.0004, 1 - (1 - e) * (1 - e))), u = len[i] / (tot || 1);
      const k = (run.w ? run.w(u) : 1) * (1 + 0.16 * Math.sin(len[i] * 7.3 + ri * 2) + 0.09 * Math.sin(len[i] * 17 + ri)) * cap, w = o.w * k, h = o.h * k * (run.w ? 1 : 1);
      for (let j = 0; j < RING; j++){ const a = j / RING * Math.PI * 2, c = Math.cos(a) * w, s = Math.sin(a), v = s > 0 ? s * h : s * h * 0.45; pos.push(P[i].x + S.x * c + N.x * v, P[i].y + S.y * c + N.y * v, P[i].z + S.z * c + N.z * v);
        if (i < n - 1){ const j2 = (j + 1) % RING, a0 = b + i * RING; idx.push(a0 + j, a0 + RING + j, a0 + j2, a0 + j2, a0 + RING + j, a0 + RING + j2); } }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
/* hand movements over the plate, as x,z strokes */
function b3drizzlePaths(style, amp){
  const out = [], zig = (passes, turn, w, sd) => { const L = [], c = Math.cos(turn), s = Math.sin(turn); for (let i = 0; i <= 900; i++){ const t = i / 900, a = t * Math.PI * 2 * passes, x = -1.16 + 2.32 * t + 0.05 * Math.sin(a * 2 + sd), z = w * (0.90 + 0.10 * Math.sin(a * 0.37 + sd)) * Math.sin(a) * (1 - 0.12 * Math.cos(a) * Math.cos(a)); L.push([x * c - z * s, x * s + z * c]); } out.push(L); };
  if (style === "Swirl"){ const L = []; for (let i = 0; i <= 1100; i++){ const t = i / 1100, a = t * Math.PI * 2 * 4.6, r = 0.05 + 1.10 * t + 0.02 * Math.sin(a * 3); L.push([Math.cos(a) * r, Math.sin(a) * r]); } out.push(L); }
  else if (style === "Lattice"){ zig(5.5, 0.785, 1.05, 1); zig(5.5, -0.785, 1.05, 4); }
  else if (style === "Zigzag") zig(8.5, 0.42 * (amp || 1), 1.08, 2);
  else zig(4.5, -0.55, 1.02, 3);
  return out;
}
/* lay a stroke over the real waffle: over ridges, down walls, across the pockets, under no scoop */
function b3wafflePour(THREE, L, tops, taut){
  const runs = []; let cur = [];
  const end = () => { if (cur.length > 8) runs.push(cur); cur = []; };
  for (let i = 0; i < L.length; i++){
    const x = L[i][0], z = L[i][1], last = cur[cur.length - 1];
    if (b3waffleEdgeDist(x, z) < 0.045 || tops.some(t => Math.hypot(x - t.x, z - t.z) < b3scoopR(t) * 0.90)){ end(); continue; }
    if (last && Math.hypot(last.x - x, last.z - z) < 0.017) continue;
    cur.push(new THREE.Vector3(x, b3waffleSurfY(x, z), z));
  }
  end();
  return runs.map(p => { const g = p.map(v => v.y); let y = g.slice(); for (let k = 0; k < (taut ? 110 : 16); k++) y = y.map((v, i) => i && i < y.length - 1 ? Math.max(g[i], (y[i - 1] + y[i + 1]) / 2 - (taut ? 0.0003 : 0.0012)) : v); p.forEach((v, i) => { v.y = y[i] + 0.002; }); return { p }; });
}
/* the same movements over a round top; x,z as a fraction of its radius */
function b3capPath(style, seed){
  const L = [], N = 260;
  for (let i = 0; i <= N; i++){ const t = i / N; let x, z;
    if (style === "Swirl"){ const a = t * Math.PI * 2 * 3.1 + seed, r = 0.05 + 0.78 * t; x = Math.cos(a) * r; z = Math.sin(a) * r; }
    else { const a = t * Math.PI * 2 * 4.2, u = -0.84 + 1.68 * t, w = Math.sqrt(Math.max(0, 0.76 - u * u)) * 0.98 * Math.sin(a), c = Math.cos(seed), s = Math.sin(seed); x = u * c - w * s; z = u * s + w * c; }
    L.push([x, z]); }
  return L;
}
function b3pathOnCrown(THREE, style, seed){
  const p = b3capPath(style, seed || 0.6).map(q => { const x = q[0] * 0.78, z = q[1] * 0.78; return new THREE.Vector3(x, b3crownY(x, z) + 0.008, z); });
  return { p, n:p.map(v => new THREE.Vector3(v.x, (v.y - 1.86) / 0.176 + 0.05, v.z).normalize()) };
}
/* a coat of sauce that spreads from the top down, thick at its lip, running into tongues */
function b3pourCap(THREE, mat, pointAt, o){
  const AZ = o.az || 176, RI = 26, seed = o.seed || 1, T = o.tongues, pos = [], idx = [];
  const run = az => T.reduce((m, t) => { let d = az - t.az; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); return Math.max(m, t.len * Math.exp(-Math.pow(Math.abs(d) / t.w, 4))); }, 0);
  for (let i = 0; i <= RI + 1; i++) for (let j = 0; j < AZ; j++){
    const az = j / AZ * Math.PI * 2, k = run(az), pe = o.pol0 + 0.07 * Math.sin(az * 3 + seed * 1.7) + 0.04 * Math.sin(az * 5 - seed) + k, u = Math.min(1, i / RI);
    const lift = i > RI ? -0.02 : (0.016 + 0.014 * Math.exp(-Math.pow((u - 0.90) / 0.09, 2)) + 0.020 * b3smooth01(0.62, 0.93, u) * Math.min(1, k * 2.4)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.86) / 0.14, 2)));
    const p = pointAt(az, Math.max(0.0005, Math.pow(u, 0.95) * pe), lift); pos.push(p.x, p.y, p.z);
    if (i <= RI){ const j2 = (j + 1) % AZ, a = i * AZ, b = a + AZ; idx.push(a + j, a + j2, b + j, a + j2, b + j2, b + j); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
function b3tongues(seed, n, l0, l1, w){ const L = []; for (let k = 0; k < n; k++) L.push({ az:(k + 0.62 * b3rand(seed + k * 3.1)) / n * Math.PI * 2, len:l0 + l1 * Math.pow(b3rand(seed * 1.7 + k * 5.3), 1.4), w:w * (0.8 + 0.5 * b3rand(seed + k * 7.7)) }); return L; }
/* sauce for one scoop, in the scoop's own space so it moves with it */
function b3drizzleScoop(THREE, mat, geo, seed, style){
  const g = new THREE.Group(); g.userData.drizzle = true;
  if (!style || style === "Classic") g.add(b3pourCap(THREE, mat, (az, pol, lift) => { const s = Math.sin(pol), x = s * Math.cos(az), y = Math.cos(pol), z = s * Math.sin(az), r = b3scoopSurfR(geo, x, y, z, true) + lift; return new THREE.Vector3(x * r, B3_SC0 + y * r, z * r); }, { seed, pol0:0.74, tongues:b3tongues(seed, 8, 0.06, 0.66, 0.17) }));
  else {
    const mk = a => { const n = [], p = b3capPath(style, a).map(q => { const v = new THREE.Vector3(q[0], Math.sqrt(Math.max(0.04, 1 - q[0] * q[0] - q[1] * q[1])), q[1]).normalize(); n.push(v); const r = b3scoopSurfR(geo, v.x, v.y, v.z) + 0.004; return new THREE.Vector3(v.x * r, B3_SC0 + v.y * r, v.z * r); }); return { p, n }; };
    g.add(b3strand(THREE, style === "Lattice" ? [mk(0.5), mk(0.5 + Math.PI / 2)] : [mk(seed)], mat, { w:0.028, h:0.022 }));
  }
  return g;
}
/* a run over the rim, down the baked side, sometimes all the way onto the plate */
function b3edgeDrip(THREE, side, s, len){
  const E = B3_W.HALF, p = [], n = [], at = (o, y, k) => { const w = s + 0.012 * Math.sin(y * 21 + s * 9); p.push(new THREE.Vector3(side < 2 ? (side ? -o : o) : w, y, side < 2 ? w : (side > 2 ? -o : o))); n.push(new THREE.Vector3(side < 2 ? (side ? -k : k) : 0, 1 - k * 0.98, side < 2 ? 0 : (side > 2 ? -k : k)).normalize()); };
  for (let i = 0; i < 16; i++){ const o = E - 0.27 + i / 16 * 0.27, x = side < 2 ? o : s, z = side < 2 ? s : o; at(o, b3waffleTopY(x, z) + 0.004, b3smooth01(E - 0.13, E, o)); }
  const top = B3_W.TOP - B3_W.ROLL, N = Math.max(5, Math.round(len / 0.015)); for (let i = 0; i <= N; i++){ const y = top - len * i / N; at(E + b3waffleSideOut(y) + 0.010, y, 1); }
  return { p, n, w:u => 0.85 - 0.22 * b3smooth01(0.3, 0.8, u) + 0.62 * Math.exp(-Math.pow((u - 0.93) / 0.075, 2)) };
}
function b3buildWaffleSauce(THREE, root){
  const mat = b3.sauceMat, style = B.pour || "Classic", tops = b3scoopTopsFromLayout("waffle", (B.scoops || []).length), runs = [], wet = {};
  b3drizzlePaths(style).forEach(L => b3wafflePour(THREE, L, tops, style === "Lattice" || style === "Zigzag").forEach(r => runs.push(r)));
  runs.forEach(r => r.p.forEach(v => { if (b3pocketIn(v.x, v.z) > 0.05){ const k = Math.floor(v.x / B3_W.P) + "," + Math.floor(v.z / B3_W.P); wet[k] = (wet[k] || 0) + 1; } }));
  /* what runs into a pocket collects at the bottom of it */
  const pools = [];
  for (let ix = -2; ix < 2; ix++) for (let iz = -2; iz < 2; iz++){
    let c = wet[ix + "," + iz] || 0; const x = (ix + 0.5) * B3_W.P, z = (iz + 0.5) * B3_W.P; if (tops.some(t => Math.hypot(x - t.x, z - t.z) < b3scoopR(t) * 0.75)) continue;
    if (style === "Classic") c = c * 1.4 + 34 * b3rand(ix * 3.7 + iz * 8.9 + 2);
    if (c > 14) pools.push({ ix, iz, y:b3spreadLevel(ix, iz) + 0.010 + 0.0006 * Math.min(60, c), cover:Math.min(1, 0.46 + c * 0.012), seed:3 });
  }
  if (pools.length) root.add(b3pocketFill(THREE, pools, mat));
  if (B.drips !== false) [[2, -0.62, 0.17], [2, 0.42, 0.262], [0, 0.18, 0.13], [0, -0.80, 0.262], [1, 0.60, 0.20], [1, -0.32, 0.11], [3, -0.10, 0.19], [3, 0.78, 0.12]].forEach(d => {
    runs.push(b3edgeDrip(THREE, d[0], d[1], d[2]));
    if (d[2] > 0.25){ const o = B3_W.HALF + 0.055, m = new THREE.Mesh(b3sharedGeo("sauce-foot", () => { const g = new THREE.SphereGeometry(1, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++){ const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.13 * Math.sin(a * 2 + 1) + 0.08 * Math.sin(a * 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; }), mat);
      m.position.set(d[0] < 2 ? o : d[1], 0.129, d[0] < 2 ? d[1] : o); m.scale.set(0.105, 0.024, 0.085); m.castShadow = m.receiveShadow = true; root.add(m); }
  });
  root.add(b3strand(THREE, runs, mat, { w:style === "Classic" ? 0.034 : 0.027, h:style === "Classic" ? 0.026 : 0.021 }));
}

/* ---------- sundae: a footed glass, built layer by layer ---------- */
const B3_GLASS = [[0.10, 0.590], [0.29, 0.610], [0.46, 0.690], [0.59, 0.840], [0.68, 1.050], [0.765, 1.400], [0.835, 1.760], [0.885, 2.060], [0.925, 2.280]];
function b3glassRadiusAt(y){
  const P = B3_GLASS; if (y <= P[0][1]) return P[0][0];
  for (let i = 0; i < P.length - 1; i++) if (y <= P[i + 1][1]){ const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1]); return P[i][0] + (P[i + 1][0] - P[i][0]) * t; }
  return P[P.length - 1][0];
}
function b3buildSundaeBase(THREE, root){
  const look = B3_BASE_LOOK[B.base] || B3_BASE_LOOK["Cream Waffle Sundae"], V2 = q => new THREE.Vector2(q[0], q[1]);
  /* the bowl, softly fluted where it narrows */
  const curve = new THREE.CatmullRomCurve3(B3_GLASS.map(q => new THREE.Vector3(q[0], q[1], 0))).getPoints(48).map(p => new THREE.Vector2(p.x, p.y));
  const bowl = new THREE.LatheGeometry(curve, 120), bp = bowl.attributes.position;
  for (let i = 0; i < bp.count; i++){ const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), k = 1 + 0.030 * Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 7)), 0.8) * b3smooth01(0.62, 0.74, y) * (1 - b3smooth01(0.95, 1.30, y)); bp.setX(i, x * k); bp.setZ(i, z * k); }
  bowl.computeVertexNormals();
  const glass = new THREE.Mesh(bowl, b3glassMat(THREE, 0.035, 0.42)); glass.renderOrder = 3; glass.castShadow = true; root.add(glass);
  const stem = [[0, 0], [0.54, 0], [0.565, 0.014], [0.555, 0.034], [0.42, 0.062], [0.20, 0.100], [0.095, 0.170], [0.070, 0.260], [0.078, 0.330], [0.135, 0.385], [0.140, 0.425], [0.085, 0.475], [0.080, 0.530], [0.13, 0.585], [0.24, 0.612], [0, 0.620]];
  const foot = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(stem.map(V2)).getPoints(80).map(p => new THREE.Vector2(Math.max(0, p.x), Math.max(0, p.y))), 72), b3glassMat(THREE, 0.07, 0.62));
  foot.renderOrder = 2; foot.castShadow = true; root.add(foot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.016, 14, 104), b3glassMat(THREE, 0.30, 0.80)); rim.rotation.x = Math.PI / 2; rim.position.y = 2.283; rim.renderOrder = 4; root.add(rim);

  /* spooned layers: churned cream, glossy spread and crumble, none of them level */
  const wave = (k, a) => 0.034 * Math.sin(a * 2 + k * 2.1) + 0.018 * Math.sin(a * 5 - k * 1.3) + 0.010 * Math.sin(a * 11 + k);
  const layer = (k, y0, y1, hexA, hexB, m, bump) => {
    const AZ = 160, RW = 12, pos = [], col = [], uv = [], idx = [], ca = new THREE.Color(hexA), cb = new THREE.Color(hexB), c = new THREE.Color();
    for (let i = 0; i <= RW; i++) for (let j = 0; j <= AZ; j++){
      const a = j / AZ * Math.PI * 2, lo = y0 + (k ? wave(k, a) : 0), hi = y1 + wave(k + 1, a), y = lo + (hi - lo) * i / RW, cx = Math.cos(a), cz = Math.sin(a), n1 = b3vnoise(cx * 4, y * 7, cz * 4, 11 + k), n2 = b3vnoise(cx * 11, y * 16, cz * 11, 17 + k);
      const r = b3glassRadiusAt(y) - 0.030 - 0.016 * Math.pow(Math.abs(i / RW * 2 - 1), 6) + bump * (n1 * 0.6 + n2 * 0.5) - bump; pos.push(cx * r, y, cz * r); uv.push(j / AZ * 8, y * 1.6);
      c.copy(ca).lerp(cb, Math.max(0, Math.min(1, 0.45 + 0.6 * n1 + 0.35 * n2))); col.push(c.r, c.g, c.b);
      if (i < RW && j < AZ){ const p = i * (AZ + 1) + j, q = p + AZ + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const s = new THREE.Mesh(g, m); s.receiveShadow = true; root.add(s);
  };
  const mul = (h, k) => new THREE.Color(h).multiplyScalar(k).getHex();
  const creamM = new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.55, envMapIntensity:0.5, bumpMap:b3scoopBumpTex(THREE), bumpScale:1.2, clearcoat:0.12, clearcoatRoughness:0.4 }); creamM.emissive = new THREE.Color(look.cream); creamM.emissiveIntensity = 0.10;
  const spreadM = new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.22, envMapIntensity:0.55, clearcoat:0.7, clearcoatRoughness:0.12 });
  const crumbM = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.92, bumpMap:b3waffleTex(THREE).bump, bumpScale:4 });
  const cream = (k, a, b) => layer(k, a, b, look.cream, mul(look.cream, 0.84), creamM, 0.010), spread = (k, a, b) => layer(k, a, b, look.spread, mul(look.spread, 0.70), spreadM, 0.004);
  layer(0, 0.63, 0.90, look.crumb, mul(look.crumb, 0.5), crumbM, 0.016);
  cream(1, 0.90, 1.14); spread(2, 1.14, 1.27); layer(3, 1.27, 1.55, look.sundae, mul(look.sundae, 0.80), creamM, 0.010); spread(4, 1.55, 1.64); cream(5, 1.64, 1.85);

  /* what the board says is in it, pressed against the glass where you can see it */
  const press = (geo, m, n, y0, y1, s, sink, tilt) => { for (let i = 0; i < n; i++){ const a = (i + 0.35 * b3rand(i * 3 + y0 * 9)) / n * Math.PI * 2 + y0 * 5, y = y0 + (y1 - y0) * b3rand(i * 7.1 + 3), r = b3glassRadiusAt(y) - 0.036 - sink, b = new THREE.Mesh(geo, m), hold = new THREE.Group();
      b.rotation.set(tilt ? Math.PI / 2 : b3rand(i) * 6, tilt ? 0 : b3rand(i + 5) * 6, tilt ? 0 : b3rand(i + 9) * 6); b.scale.setScalar(s * (0.85 + 0.3 * b3rand(i * 2.2))); b.castShadow = b.receiveShadow = true; hold.add(b); hold.position.set(Math.cos(a) * r, y, Math.sin(a) * r); hold.rotation.set(0, Math.PI / 2 - a, 0); if (tilt) b.rotation.y = b3rand(i + 2) * 3; root.add(hold); } };
  const G = n => b3foodGeo(THREE, n), phys = (rough, extra) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness:rough, envMapIntensity:0.6 }, extra));
  const cube = b3sharedGeo("food-wafflecube", () => { const g = b3rough(new THREE.BoxGeometry(0.17, 0.12, 0.15, 5, 4, 5), 0.026, 13, 71); return b3tint(THREE, g, (x, y, z, c) => c.set(Math.abs(y) > 0.05 ? 0xb46f2c : 0xe9bd70).multiplyScalar(0.88 + 0.2 * b3vnoise(x * 30, y * 30, z * 30, 3))); });
  const wm = phys(0.8, { vertexColors:true }); press(cube, wm, 7, 0.80, 0.95, 0.95, 0.075); press(cube, wm, 4, 1.38, 1.46, 0.72, 0.070);
  if (/Oreo/.test(B.base)){ const m = phys(0.7, { vertexColors:true }); press(G("cookie"), m, 6, 0.98, 1.06, 0.80, 0.030, true); press(G("cookie"), m, 5, 1.40, 1.44, 0.72, 0.026, true); }
  else if (/Biscoff/.test(B.base)) press(G("biscuit"), phys(0.78, { color:0xb8692c }), 6, 1.01, 1.04, 0.72, 0.034, true);
  else if (/Nutella/.test(B.base)) press(G("brownie1"), phys(0.6, { vertexColors:true }), 7, 0.99, 1.08, 0.92, 0.060);
  else if (/Hazelnut/.test(B.base)) press(b3sharedGeo("food-hazelnut", () => { const g = new THREE.SphereGeometry(0.058, 16, 12); g.scale(1, 1.12, 1); return b3tint(THREE, b3rough(g, 0.005, 18, 5), (x, y, z, c) => c.set(y > 0.036 ? 0xe2c08a : 0x9c5a2a).multiplyScalar(0.9 + 0.16 * Math.sin(Math.atan2(z, x) * 14))); }), phys(0.55, { vertexColors:true }), 12, 0.97, 1.10, 1, 0.034);
  else if (/Caramel/.test(B.base)) press(b3sharedGeo("food-caramel", () => b3rbox(THREE, 0.12, 0.10, 0.12, 0.018)), phys(0.2, { color:0xb9641a, clearcoat:0.8, emissive:0x4a1c00, emissiveIntensity:0.3 }), 8, 0.98, 1.08, 1, 0.045);

  /* the cream is finished with a slow turn of the spoon */
  const pos = [], col = [], idx = [], AZ = 112, RI = 30, uv = [], cc = new THREE.Color(look.cream);
  for (let i = 0; i <= RI; i++) for (let j = 0; j < AZ; j++){ const r = i / RI * 0.815, a = j / AZ * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, sw = Math.sin(a * 2 - r * 13), k = b3smooth01(0, 0.18, r) * (1 - b3smooth01(0.66, 0.8, r)), tuck = 1 - 0.055 * b3smooth01(0.76, 0.815, r);
    pos.push(x * tuck, Math.max(1.80, b3crownY(x, z)) - 0.20 * b3smooth01(0.735, 0.815, r) + 0.016 * sw * k + 0.006 * b3vnoise(x * 9, 0, z * 9, 3) - 0.004, z * tuck); uv.push(x * 1.4, z * 1.4); const s = 0.90 + 0.08 * sw * k - 0.22 * b3smooth01(0.70, 0.815, r); col.push(cc.r * s, cc.g * s, cc.b * s);
    if (i < RI){ const j2 = (j + 1) % AZ, p = i * AZ, q = p + AZ; idx.push(p + j, p + j2, q + j, p + j2, q + j2, q + j); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); cg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); cg.setIndex(idx); cg.computeVertexNormals();
  const crown = new THREE.Mesh(cg, creamM); crown.castShadow = crown.receiveShadow = true; root.add(crown);
  const L = []; for (let i = 0; i < 46; i++){ const a = i * 2.399963 + 1, r = 0.14 + Math.sqrt(b3rand(i + 31)) * 0.60, x = Math.cos(a) * r, z = Math.sin(a) * r; L.push({ p:new THREE.Vector3(x, b3crownY(x, z) - 0.002, z), n:new THREE.Vector3(0, 1, 0), yaw:i, tilt:0.5, s:0.4 + b3rand(i + 9) * 0.8 }); }
  b3inst(THREE, root, G("crumb"), new THREE.MeshStandardMaterial({ roughness:0.9 }), L, { cols:[look.crumb, mul(look.crumb, 0.6), mul(look.crumb, 1.3)] });
}
function b3buildSundaeSauce(THREE, root){
  const mat = b3.sauceMat, style = B.pour || "Classic";
  if (style === "Classic") root.add(b3pourCap(THREE, mat, (az, pol, lift) => { const s = Math.sin(pol), r = s * (0.80 + lift); return new THREE.Vector3(Math.cos(az) * r, 1.86 + Math.cos(pol) * (0.336 + lift) + lift * 0.5, Math.sin(az) * r); }, { seed:2.9, pol0:1.10, tongues:b3tongues(2.9, 8, 0.08, 0.36, 0.19) }));
  else root.add(b3strand(THREE, style === "Lattice" ? [b3pathOnCrown(THREE, style, 0.5), b3pathOnCrown(THREE, style, 2.07)] : [b3pathOnCrown(THREE, style)], mat, { w:0.032, h:0.024 }));
  if (B.drips === false) return;
  /* streaks that slipped between the cream and the glass */
  const runs = [];
  for (let k = 0; k < 7; k++){
    const a = (k + 0.5 * b3rand(k * 3.3)) / 7 * Math.PI * 2 + 0.3, len = 0.24 + 0.46 * b3rand(k * 5.7 + 1), p = [], n = [], add = (r, y, w, up) => { p.push(new THREE.Vector3(Math.cos(w) * r, y, Math.sin(w) * r)); n.push(new THREE.Vector3(Math.cos(w) * (1 - up), up, Math.sin(w) * (1 - up)).normalize()); };
    const y1 = 1.74, r1 = b3glassRadiusAt(y1) - 0.028, y0 = b3crownY(0.62, 0) + 0.014;
    for (let i = 0; i < 26; i++){ const t = i / 26 * Math.PI / 2, s = Math.sin(t), c = Math.cos(t); p.push(new THREE.Vector3(Math.cos(a) * (0.62 + (r1 - 0.62) * s), y1 + (y0 - y1) * c, Math.sin(a) * (0.62 + (r1 - 0.62) * s))); n.push(new THREE.Vector3(Math.cos(a) * s, c, Math.sin(a) * s).normalize()); }
    for (let i = 0; i <= 34; i++){ const u = i / 34, y = y1 - len * u; add(b3glassRadiusAt(y) - 0.028, y, a + 0.05 * u * Math.sin(u * 3 + k), 0); }
    runs.push({ p, n, w:u => 1.05 - 0.35 * b3smooth01(0.25, 0.8, u) + 0.60 * Math.exp(-Math.pow((u - 0.94) / 0.06, 2)) });
  }
  root.add(b3strand(THREE, runs, mat, { w:0.040, h:0.014 }));
}
