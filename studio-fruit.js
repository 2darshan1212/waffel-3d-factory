/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: strawberries and blueberries
   The fruit itself (whole, halved and sliced berries, seeds, crowns, bloom) and how it is
   arranged. Used by the waffle, its fillings, the sundae, the shake, the kulfi and the scoops.
   Loaded after studio-food.js, before studio-waffle.js.
   ============================================================ */

/* several shapes with painted vertices as one, so a berry with its seeds and leaves is a single piece */
function b3joinGeo(THREE, parts){
  let nv = 0, ni = 0; parts.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3).fill(1), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
  parts.forEach(g => { P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); if (g.attributes.color) C.set(g.attributes.color.array, a * 3); for (let i = 0; i < g.index.count; i++) I[b + i] = a + g.index.getX(i); a += g.attributes.position.count; b += g.index.count; });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
function b3gridGeo(THREE, pos, col, idx){ const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

/* ---------- strawberry ----------
   Tip at y = 0, shoulder at y = 0.31. k: which berry, no two grow alike. */
const B3_BY = { H:0.31, R:0.128 };
/* the skin at angle q from the crown (0) to the tip (pi), without its seeds */
function b3berryAt(k, q, a, out){
  const c = Math.cos(q), s = Math.sin(q), sx = Math.cos(a), sz = Math.sin(a), wide = k === 1 ? 0.24 : k === 2 ? 0.44 : 0.34;
  const lump = 1 + 0.055 * b3vnoise(sx * 1.5 + k * 7, c * 1.7, sz * 1.5, 301) + 0.022 * b3vnoise(sx * 4 + k * 3, c * 4, sz * 4, 303) + 0.020 * Math.sin(a * 2 + k * 2);
  const r = B3_BY.R * Math.pow(s, 0.88) * (1 + wide * c) / (1 + wide * 0.32) * lump, y = B3_BY.H * (0.5 + 0.5 * c) - 0.024 * Math.exp(-Math.pow(r / 0.045, 2)) * (c > 0 ? 1 : 0), bend = 0.05 * Math.pow(1 - y / B3_BY.H, 2) * (k === 1 ? 1 : k === 2 ? -0.6 : 0.4);
  out.x = sx * r + bend; out.y = y; out.z = sz * r; return out;
}
/* seeds sit in a spiral, further apart round the shoulder */
function b3berrySeeds(k){
  const L = [], n = 92, o = {}; for (let i = 0; i < n; i++){ const c = 0.86 - 1.76 * (i + 0.5) / n, q = Math.acos(Math.max(-0.985, c)), a = (i * 2.399963 + k) % (Math.PI * 2); b3berryAt(k, q, a, o); L.push({ x:o.x, y:o.y, z:o.z, q, a }); } return L;
}
function b3berrySkin(THREE, k, half, small){
  const lite = b3lite(), NU = small ? 20 : lite ? 34 : 50, NA = Math.round((small ? 36 : lite ? 54 : 84) * (half ? 0.5 : 1)), S = b3berrySeeds(k), pos = [], col = [], idx = [], o = {}, c = new THREE.Color();
  const deep = new THREE.Color(0x8d0716), red = new THREE.Color(0xc4121f), warm = new THREE.Color(0xdc3127), pale = new THREE.Color(0xf0a184), pit = new THREE.Color(0x7c0a12);
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++){
    const q = Math.max(0.002, Math.min(Math.PI - 0.002, i / NU * Math.PI)), a = j / NA * Math.PI * (half ? 1 : 2); b3berryAt(k, q, a, o); let d = 1;
    for (const s of S){ const dx = s.x - o.x, dy = s.y - o.y, dz = s.z - o.z, w = dx * dx + dy * dy + dz * dz; if (w < d) d = w; }
    const dent = Math.exp(-d / 0.00020), nx = Math.cos(a) * Math.sin(q), ny = Math.cos(q), nz = Math.sin(a) * Math.sin(q); pos.push(o.x - nx * 0.0062 * dent, o.y - ny * 0.0062 * dent, half && (j === 0 || j === NA) ? 0 : o.z - nz * 0.0062 * dent);
    const n1 = b3vnoise(nx * 2.4 + k * 5, ny * 2.4, nz * 2.4, 305), n2 = b3vnoise(nx * 11, ny * 11 + k, nz * 11, 307);
    c.copy(red).lerp(n1 > 0 ? deep : warm, Math.min(1, Math.abs(n1) * 1.3 + 0.12 * n2 + 0.1)).lerp(pale, 0.85 * b3smooth01(0.62 + 0.10 * n2, 0.22, q)).lerp(pit, 0.55 * dent); col.push(c.r, c.g, c.b);
    if (i < NU && j < NA){ const p = i * (NA + 1) + j, w = p + NA + 1; idx.push(p, p + 1, w, p + 1, w + 1, w); }
  }
  const skin = b3gridGeo(THREE, pos, col, idx);
  if (!half){ const N = skin.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i <= NU; i++){ const a = i * (NA + 1), b = a + NA; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  /* the seeds are little solid grains, each lying in its own pit */
  const g0 = small ? new THREE.SphereGeometry(1, 4, 2) : new THREE.SphereGeometry(1, 6, 4), n0 = g0.attributes.position.count, sp = [], sc = [], si = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), v = new THREE.Vector3();
  S.forEach((s, i) => { if (half && (s.z < 0.012)) return; const b = sp.length / 3; Z.set(Math.cos(s.a) * Math.sin(s.q), Math.cos(s.q) * 0.75, Math.sin(s.a) * Math.sin(s.q)).normalize(); Y.set(0, 1, 0).addScaledVector(Z, -Z.y).normalize(); X.crossVectors(Y, Z);
    c.set([0xe7b850, 0xd99f3a, 0xf0cd74, 0xc98a34][i % 4]); for (let m = 0; m < n0; m++){ v.set(s.x, s.y, s.z).addScaledVector(Z, -0.0040 + g0.attributes.position.getZ(m) * 0.0042).addScaledVector(X, g0.attributes.position.getX(m) * 0.0050).addScaledVector(Y, g0.attributes.position.getY(m) * 0.0082); sp.push(v.x, v.y, v.z); sc.push(c.r, c.g, c.b); }
    for (let m = 0; m < g0.index.count; m++) si.push(b + g0.index.getX(m)); });
  return [skin, b3gridGeo(THREE, sp, sc, si)];
}
/* where it was cut: a red rim, paler flesh with threads running out to the seeds, and a soft hollow heart */
function b3berryFace(THREE, k, z, up, small){
  const NU = small ? 20 : b3lite() ? 34 : 50, NV = small ? 18 : b3lite() ? 30 : 44, pos = [], col = [], idx = [], l = {}, r = {}, c = new THREE.Color(), C = h => new THREE.Color(h), rim = C(0xb80f1d), flesh = C(0xe2473f), pink = C(0xf39a86), cream = C(0xfde3d0), heart = C(0xf7c0a9);
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++){
    const q = Math.max(0.002, Math.min(Math.PI - 0.002, i / NU * Math.PI)); b3berryAt(k, q, 0, r); b3berryAt(k, q, Math.PI, l); const t = j / NV, v = t * 2 - 1, x = l.x + (r.x - l.x) * t, y = l.y + (r.y - l.y) * t, u = y / B3_BY.H, m = (l.x + r.x) / 2;
    const e = Math.max(Math.abs(v), b3smooth01(0.20, 0, u), b3smooth01(0.86, 1.0, u)), w = Math.atan2(u - 0.56, (x - m) / B3_BY.H), hx = (x - m) / 0.020, hy = (u - 0.60) / 0.21, core = hx * hx + hy * hy, thread = Math.pow(0.5 + 0.5 * Math.sin(w * 17 + 1.4 * b3vnoise(x * 30, y * 30, k, 311)), 5) * b3smooth01(0.22, 0.46, e) * b3smooth01(0.93, 0.74, e), n = b3vnoise(x * 42, y * 24, k * 3, 313);
    const hollow = b3smooth01(1.15, 0.55, core); pos.push(x, y, z - up * (0.0075 * hollow - 0.0035 * b3smooth01(1, 0.86, e)));
    c.copy(cream).lerp(pink, b3smooth01(0.0, 0.34, e + 0.05 * n)).lerp(flesh, b3smooth01(0.30, 0.76, e + 0.06 * n)).lerp(rim, b3smooth01(0.86, 0.985, e)).lerp(cream, 0.50 * thread).lerp(heart, 0.85 * b3smooth01(1.7, 1.05, core) * b3smooth01(0.5, 1.0, core)).lerp(cream, 0.6 * hollow); col.push(c.r, c.g, c.b);
    if (i < NU && j < NV){ const p = i * (NV + 1) + j, o = p + NV + 1; if (up > 0) idx.push(p, o, p + 1, p + 1, o, o + 1); else idx.push(p, p + 1, o, p + 1, o + 1, o); }
  }
  return b3gridGeo(THREE, pos, col, idx);
}
/* the green crown: two rings of narrow leaves that lift at the tip, and a short bent stalk */
function b3berryCrown(THREE, k, half){
  const pos = [], col = [], idx = [], c = new THREE.Color(), dark = new THREE.Color(0x356a20), light = new THREE.Color(0x86b653), y0 = B3_BY.H - 0.022;
  for (let i = 0; i < 15; i++){
    const inner = i > 8, a = (inner ? (i - 9) / 6 + 0.06 : i / 9) * Math.PI * 2 + 0.22 * b3rand(i * 3.1 + k), L = (inner ? 0.070 : 0.108) * (0.82 + 0.36 * b3rand(i * 5.7 + k)), W = 0.019 * (0.85 + 0.3 * b3rand(i * 2.3)), lift = (inner ? 0.055 : 0.004) + 0.040 * b3rand(i * 7.1 + k), ca = Math.cos(a), sa = Math.sin(a); if (half && sa < 0.12) continue;
    const b = pos.length / 3; for (let j = 0; j <= 7; j++) for (let m = 0; m < 5; m++){ const u = j / 7, v = m / 2 - 1, w = W * Math.pow(Math.sin(Math.PI * Math.pow(u * 0.985 + 0.012, 0.62)), 0.9), d = 0.006 + u * L, y = y0 + 0.012 + 0.020 * Math.sin(u * 2.2) - 0.030 * u * u * (inner ? 0 : 1) + lift * Math.pow(u, 2.4) + 0.007 * Math.abs(v) * Math.sin(u * 3.1), sd = v * w + 0.010 * Math.sin(u * 3 + i) * u;
      pos.push(ca * d - sa * sd, y, sa * d + ca * sd); c.copy(dark).lerp(light, Math.min(1, 0.18 + 0.55 * u + 0.25 * Math.abs(v) + 0.25 * b3rand(i))); if (m === 2) c.lerp(light, 0.45); col.push(c.r, c.g, c.b); if (j < 7 && m < 4){ const p = b + j * 5 + m; idx.push(p, p + 5, p + 1, p + 1, p + 5, p + 6); } }
  }
  const leaf = b3gridGeo(THREE, pos, col, idx), st = b3tubeGeo(THREE, [0, 1, 2, 3, 4].map(i => new THREE.Vector3(0.012 * i * i * 0.35, y0 + i * 0.016, 0.004 * i)), u => 0.0085 - 0.0025 * u + (u > 0.95 ? -0.002 : 0), 7);
  return [leaf, b3tint(THREE, st, (x, y, z, q) => q.copy(light).lerp(dark, 0.35))];
}
/* every berry lies the way it will rest, its lowest point at y = 0:
   "whole" on its side, "up" on its shoulder's edge for a swirl of cream, "half" on its round side with the cut up,
   "face" on the cut with the seeds up, "slice" flat, "fill" a lighter half for between the layers */
function b3fruitGeo(THREE, name){
  return b3sharedGeo("fruit-" + name, () => {
    const k = +name.slice(-1) || 0, kind = name.replace(/\d$/, ""); let g;
    if (kind === "whole" || kind === "up"){ g = b3joinGeo(THREE, b3berrySkin(THREE, k).concat(b3berryCrown(THREE, k))); if (kind === "whole") g.rotateZ(1.42 + 0.06 * k); }
    else if (kind === "slice"){   /* cut lengthways, a little skin left on its edge */
      const T = 0.021, N = 60, pos = [], col = [], idx = [], o = {}, c = new THREE.Color(); for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++){ const w = i / N * Math.PI * 2, q = w < Math.PI ? w : Math.PI * 2 - w, a = w < Math.PI ? 0 : Math.PI, f = j / 4 * Math.PI, b = 0.006 * Math.sin(f); b3berryAt(k, Math.max(0.002, Math.min(Math.PI - 0.002, q)), a, o); pos.push(o.x + (a ? -1 : 1) * b * Math.sin(q), o.y + b * Math.cos(q), T * Math.cos(f)); c.set(0xb5101d).lerp(new THREE.Color(0xe04438), 0.35 * b3rand(i)); if (i % 7 === 3 && j === 2) c.set(0xe2ae48); col.push(c.r, c.g, c.b); const p = i * 5 + j, n = (i + 1) % N * 5 + j; if (j < 4) idx.push(p, p + 1, n, n, p + 1, n + 1); }
      g = b3joinGeo(THREE, [b3berryFace(THREE, k, T, 1), b3berryFace(THREE, k, -T, -1), b3gridGeo(THREE, pos, col, idx)]); g.rotateX(-Math.PI / 2); }
    else { const small = kind === "fill", parts = b3berrySkin(THREE, k, true, small).concat([b3berryFace(THREE, k, 0, -1, small)]); if (/leaf/.test(kind)) parts.push(...b3berryCrown(THREE, k, true)); g = b3joinGeo(THREE, parts); g.rotateX(/face/.test(kind) ? -Math.PI / 2 : Math.PI / 2); }
    g.computeBoundingBox(); const b = g.boundingBox; if (kind !== "up"){ const low = kind === "whole" ? -b3berryLow(g) : -b.min.y; g.translate(kind === "whole" ? -(b.min.x + b.max.x) / 2 : 0, low, kind === "whole" ? 0 : (/half|fill/.test(kind) ? -1 : 1) * B3_BY.H / 2); } g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  });
}
/* a berry on its side rests on its belly, not on the tips of its leaves */
function b3berryLow(g){ const p = g.attributes.position, c = g.attributes.color; let y = 9; for (let i = 0; i < p.count; i++) if (c.getX(i) > c.getY(i) * 1.6 && p.getY(i) < y) y = p.getY(i); return y; }
function b3berryMat(THREE){ return b3surface(THREE, new THREE.MeshPhysicalMaterial({ color:0xffffff, vertexColors:true, side:THREE.DoubleSide, roughness:0.40, clearcoat:0.38, clearcoatRoughness:0.26, envMapIntensity:0.55, specularIntensity:0.7 }), "soft", { size:5.5, bump:0.30, shade:0.10, rough:0.5, glow:0.05, thru:0.22 }); }
/* one berry on its own, for a card picture */
function b3strawberry(THREE, scale, cut){ const m = new THREE.Mesh(b3fruitGeo(THREE, cut ? "halfleaf0" : "up0"), b3berryMat(THREE)); m.castShadow = m.receiveShadow = true; m.scale.setScalar(scale || 1); return m; }

/* ---------- blueberry ----------
   Not quite round, dark under a powdery bloom that has been rubbed off in places, with the frilled little crown. */
function b3blueberryGeo(THREE, k){
  return b3sharedGeo("fruit-blue" + k, () => {
    const R = 0.058, SQ = 0.85 + 0.04 * k, c = new THREE.Color(), C = h => new THREE.Color(h), navy = C(0x171c3d), plum = C(0x38234f), blue = C(0x2f4379), bloom = C(0x8d9cc6), dark = C(0x0f1024), brown = C(0x43353f), RC = 0.0205;
    const g = b3windGeo(THREE, b3lite() ? 28 : 34, b3lite() ? 34 : 46, (u, a, o) => {
      const near = u < 0.46, r0 = near ? Math.pow(u / 0.46, 0.9) * 0.034 : 0, q = near ? Math.asin(r0 / R) : Math.asin(0.034 / R) + (u - 0.46) / 0.54 * (Math.PI - Math.asin(0.034 / R) - 0.002), nx = Math.cos(a) * Math.sin(q), nz = Math.sin(a) * Math.sin(q), ny = Math.cos(q);
      const lump = 1 + 0.045 * b3vnoise(nx * 1.6 + k * 9, ny * 1.6, nz * 1.6, 321) + 0.012 * Math.sin(a * 2 + k); let x = nx * R * lump, y = ny * R * SQ * lump, z = nz * R * lump, dish = 0, lip = 0;
      if (near){ const star = RC * (1 + 0.24 * Math.cos(a * 5 + k) + 0.05 * Math.sin(a * 11 + k * 3)), r = r0; dish = b3smooth01(star, star * 0.55, r); lip = Math.exp(-Math.pow((r - star) / 0.0042, 2)); const flare = 1 + 0.16 * lip; x *= flare; z *= flare; y += 0.0105 * lip * (0.8 + 0.35 * Math.cos(a * 5 + k)) - 0.0100 * dish + 0.004 * Math.exp(-r * r / 0.00002); }
      o.x = x; o.y = y + R * SQ; o.z = z;
      const n1 = b3vnoise(nx * 1.7 + k * 4, ny * 1.7, nz * 1.7 + 3, 323), n2 = b3vnoise(nx * 5 + k, ny * 5, nz * 5, 325), n3 = b3vnoise(nx * 17, ny * 17, nz * 17 + k, 327);
      c.copy(navy).lerp(n1 > 0 ? plum : blue, Math.min(1, 0.25 + 1.1 * Math.abs(n1))).lerp(bloom, Math.max(0, Math.min(0.80, 0.30 + 0.55 * n2 + 0.16 * n3 + 0.12 * ny)) * (1 - dish)).lerp(dark, 0.85 * dish).lerp(brown, 0.55 * lip * (0.5 + 0.5 * n3)); o.r = c.r; o.g = c.g; o.b = c.b;
    }, true); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  });
}
function b3blueberryMat(THREE){ return b3surface(THREE, new THREE.MeshPhysicalMaterial({ color:0xffffff, vertexColors:true, roughness:0.60, clearcoat:0.10, clearcoatRoughness:0.45, envMapIntensity:0.50, sheen:0.35, sheenRoughness:0.6, sheenColor:new THREE.Color(0x7f92c4) }), "soft", { size:7, bump:0.22, shade:0.14, rough:0.35, glow:0.05 }); }

/* ---------- putting fruit on the dish ---------- */
/* a berry let go on the waffle: it touches the ridges, never sinks into them, and rolls into the nearest hollow */
function b3ballRest(x, z, r){
  let y = b3waffleSurfY(x, z) + r; for (let k = 0; k < 14; k++){ const q = k < 6 ? 0.55 : 0.92, a = k * (k < 6 ? Math.PI / 3 : Math.PI / 4); y = Math.max(y, b3waffleSurfY(x + Math.cos(a) * r * q, z + Math.sin(a) * r * q) + r * Math.sqrt(1 - q * q)); } return y;
}
function b3ballRoll(x, z, r, free, keep){
  let y = b3ballRest(x, z, r); if (!free(x, y, z)) return null;
  for (let n = 0; n < 22; n++){ let bx = x, bz = z, by = y - 0.0008; for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, X = x + Math.cos(a) * 0.016, Z = z + Math.sin(a) * 0.016; if (b3waffleEdgeDist(X, Z) < keep) continue; const Y = b3ballRest(X, Z, r); if (Y < by && free(X, Y, Z)){ bx = X; bz = Z; by = Y; } } if (bx === x && bz === z) break; x = bx; z = bz; y = by; }
  return [x, y, z];
}
/* Places for the big pieces: together in one group on the near side, the way a dessert is plated,
   touching but not through one another. With scoops or cream on the waffle they gather against those. */
function b3fruitGroup(THREE, cfg, ti, n, rad){
  const tops = cfg.scoopTops || [], big = tops.map(t => [t.x, t.z, b3scoopR(t)]).concat((b3.whips || []).map(w => [w.p.x, w.p.z, 0.26])), at = cfg.anchor || (big.length ? null : [-0.10, 0.10]), cand = [], out = [];
  for (let x = -1.1; x <= 1.1; x += 0.055) for (let z = -1.1; z <= 1.1; z += 0.055){ const edge = b3waffleEdgeDist(x, z); if (edge < 0.20) continue; const near = at ? Math.hypot(x - at[0], z - at[1]) : big.reduce((m, q) => Math.min(m, Math.max(0, Math.hypot(x - q[0], z - q[1]) - q[2])), 9); cand.push([x, z, near + (at ? 0 : 0.42 * Math.hypot(x - 0.30, z - 0.62)) + 0.05 * b3rand(x * 31 + z * 17 + ti)]); }
  cand.sort((a, b) => a[2] - b[2]);
  for (let i = 0; i < n; i++){ const r = rad(i); for (const q of cand){ if (b3waffleEdgeDist(q[0], q[1]) < 0.07 + r * 0.85) continue; const h = b3land(THREE, "waffle", q[0], q[1], tops, r); if (!h) continue; const c = h.p.clone().addScaledVector(h.n, r * 0.7); if (b3taken(c, r)) continue; b3claim(c, r); h.i = i; out.push(h); break; } }
  return out;
}
/* sort places by the kind of piece and put each kind on as one set, so every berry falls on its own */
function b3fruitSet(THREE, root, L, mat){ const by = {}; L.forEach(q => (by[q.g] = by[q.g] || []).push(q)); Object.keys(by).forEach(n => b3inst(THREE, root, n.startsWith("blue") ? b3blueberryGeo(THREE, +n.slice(-1)) : b3fruitGeo(THREE, n), mat, by[n])); }
function b3layStrawberries(THREE, root, cfg, ti, qty){
  const kind = cfg.kind, waffle = kind === "waffle", cream = kind === "shake" || kind === "kulfi", tops = cfg.scoopTops || [], mat = b3berryMat(THREE), L = [], up = new THREE.Vector3(0, 1, 0), j = i => b3rand(i * 4.3 + ti * 1.7);
  /* on a waffle with one big swirl of cream and nothing else up there, the best berry goes on top */
  if (waffle && !tops.length && !cfg.anchor && qty < 3 && b3.whips && b3.whips.length === 1 && !B.toppings.includes("Cherry")){ const h = b3.whips[0]; L.push({ g:"up2", p:h.p.clone().setY(h.p.y - 0.13), n:new THREE.Vector3(0.30, 1, 0.24).normalize(), yaw:0.6, s:1.55 }); b3claim(h.p, 0.22); }
  if (waffle){
    /* a whole berry, halves leaning on it, and a fan of slices */
    const plan = ["whole0", "fan1", "halfleaf1", "half2", "face0", "whole2", "half0", "fan0", "halfleaf0", "face2", "half1"].slice(0, 2 + 3 * qty), s = i => 1.22 + 0.20 * j(i);
    b3fruitGroup(THREE, cfg, ti, plan.length, i => /fan/.test(plan[i]) ? 0.215 : /whole/.test(plan[i]) ? 0.195 : 0.170).forEach(h => { const i = h.i, g = plan[i], yaw = (i * 2.399 + ti * 0.7) % 6.283;
      if (/fan/.test(g)){ const d = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); for (let q = 0; q < 4; q++) L.push({ g:"slice" + (q % 2 ? g.slice(-1) : 2), p:h.p.clone().addScaledVector(d, (q - 1.5) * 0.068).setY(h.p.y + 0.004 + q * 0.021), n:new THREE.Vector3(-d.x * 0.24, 1, -d.z * 0.24).normalize(), yaw:yaw + (q - 1.5) * 0.17, s:s(i) * 0.93 }); return; }
      L.push({ g, p:h.p.clone().addScaledVector(h.n, -0.008), n:h.n.clone().add(new THREE.Vector3(j(i + 3) - 0.5, 0, j(i + 7) - 0.5).multiplyScalar(0.22)).normalize(), yaw, tilt:/half/.test(g) ? 0.14 * (j(i + 5) - 0.5) : 0, s:s(i) }); });
  } else b3spots(THREE, cfg, ti, cream ? 2 : 3, 0.145, 0.72).forEach((h, i) => { const g = cream ? ["halfleaf0", "face1"][i] : ["whole0", "halfleaf1", "face2"][i]; L.push({ g, p:h.p.clone().addScaledVector(h.n, -0.014), n:h.n, yaw:i * 2.1 + ti + 0.4, tilt:0.08 * (i - 1), s:0.90 + 0.12 * j(i) }); });
  b3fruitSet(THREE, root, L, mat);
}
function b3layBlueberries(THREE, root, cfg, ti, qty, more){
  const mat = b3blueberryMat(THREE), L = [], R = 0.058;
  if (cfg.kind !== "waffle"){ const cream = cfg.kind === "shake" || cfg.kind === "kulfi"; b3sprinkle(THREE, cfg, ti, Math.ceil(more * (cream ? 7 : 12)), 0.064, { tilt:0.9, s0:0.92, s1:0.32 }).forEach((h, i) => L.push(Object.assign(h, { g:"blue" + i % 3, p:h.p.clone().addScaledVector(h.n, -0.008) }))); b3fruitSet(THREE, root, L, mat); return; }
  const tops = cfg.scoopTops || [], occ = (b3.occ || []).slice(), n = [0, 13, 21, 29][qty], done = [], hubs = cfg.anchor ? [[cfg.anchor[0], cfg.anchor[1], 0.10]] : occ.filter(o => o.r > 0.12).map(o => [o.x, o.z, o.r]).concat(tops.map(t => [t.x, t.z, b3scoopR(t)])); if (!hubs.length) hubs.push([0.05, 0.12, 0.05]);
  for (let i = 0; i < n * 14 && done.length < n; i++){
    const s = 1.18 + 0.42 * b3rand(i * 1.9 + ti), r = R * s, stray = !cfg.anchor && done.length % 5 === 4, h = hubs[i % hubs.length], a = i * 2.399963 + ti, d = stray ? 0.45 + 0.65 * b3rand(i * 5.1) : h[2] + r + 0.012 * Math.floor(i / 5) + 0.05 * b3rand(i * 2.7), x = (stray ? 0 : h[0]) + Math.cos(a) * d, z = (stray ? 0 : h[1]) + Math.sin(a) * d, keep = r + 0.075; if (b3waffleEdgeDist(x, z) < keep) continue;
    const free = (X, Y, Z) => !done.some(q => Math.hypot(q[0] - X, q[1] - Y, q[2] - Z) < (q[3] + r) * 0.985) && !occ.some(o => Math.hypot(o.x - X, o.y - Y, o.z - Z) < o.r + r * 0.86) && !b3blocked(tops, -1, { x:X, y:Y, z:Z }, r), p = b3ballRoll(x, z, r, free, keep); if (!p) continue;
    done.push([p[0], p[1], p[2], r]); b3claim(new THREE.Vector3(p[0], p[1], p[2]), r); const w = b3rand(i * 3.3 + ti) * 6.283, t = Math.pow(b3rand(i * 6.1), 0.8) * 1.05, v = new THREE.Vector3(Math.sin(t) * Math.cos(w), Math.cos(t), Math.sin(t) * Math.sin(w)), k = done.length % 3;
    L.push({ g:"blue" + k, p:new THREE.Vector3(p[0], p[1], p[2]).addScaledVector(v, -R * (0.85 + 0.04 * k) * s), n:v, yaw:i * 1.3, s });
  }
  b3fruitSet(THREE, root, L, mat);
}
