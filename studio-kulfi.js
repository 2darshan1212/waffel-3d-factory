/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the kulfi
   On a stick: slipped out of its tin mould and laid on a steel plate. Sliced: cut on the
   plate, the rounds tip over and fan out. In a matka: the clay lid comes off the pot.
   Then coatings, sauce and nuts, each resting on the measured surface of the kulfi.
   Loaded by studio-prep.js when the kulfi is first opened.
   ============================================================ */

/* ---------- flavours ----------
   a, b: the frozen milk and what is churned through it; nuts and strands that show at the surface */
const B3_KF = [
  [/Pista/, { a:0xd3dca2, b:0x9db566, k:0.50, bits:[["nut", [0x8ea63c, 0x6f8a2c, 0xa7b858, 0x7a5148], 58], ["speck", [0x5d6e24, 0x8a9c48], 60]] }],
  [/Mango/, { a:0xf5a828, b:0xe5860e, k:0.60, bits:[["shard", [0xf09a16, 0xfbc65a], 26], ["speck", [0xd87a10], 26]] }],
  [/Chocolate/, { a:0x744428, b:0x44220f, k:0.60, bits:[["shard", [0x2e160b, 0x4a2514], 34], ["speck", [0x24110a], 40]] }],
  [/Kesar/, { a:0xf0ae3a, b:0xe08a18, k:0.60, bits:[["strand", [0xb8300c, 0xd2500f, 0x9c2408], 60], ["nut", [0x9bb04c, 0xeed9ac], 20]] }],
  [/./, { a:0xf6e6c6, b:0xe6cb98, k:0.45, bits:[["speck", [0x6a4a2a, 0x8a6a40], 54], ["nut", [0xeed9ac, 0xa7b858], 22]] }]
];
function b3kf(){ return B3_KF.find(q => q[0].test(B.base))[1]; }
function b3kfServe(){ return B.serve === "Sliced" || B.serve === "Matka" ? B.serve : "Stick"; }
function b3kfMat(THREE, look){ const c = new THREE.Color(look.a), lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return b3levelMat(b3surface(THREE, new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.50, envMapIntensity:0.50, clearcoat:0.22, clearcoatRoughness:0.30, sheen:0.35, sheenRoughness:0.5, sheenColor:new THREE.Color(0xffffff) }), "ice", { size:2.1, bump:0.42, shade:0.16, rough:0.55, glow:0.07 + 0.08 * lum, thru:0.14 + 0.16 * lum })); }
/* colour of the frozen milk at a point: churned streaks, rime where the frost caught it */
function b3kfTone(THREE, look){ const a = new THREE.Color(look.a), b = new THREE.Color(look.b), w = new THREE.Color(0xffffff), c = new THREE.Color(); return (x, y, z, dark, o, cut) => { const s = b3vnoise(x * 2.2, y * 5, z * 5, 501) + 0.5 * b3vnoise(x * 7, y * 11, z * 11, 503), f = cut ? 0 : b3smooth01(0.15, 0.7, b3vnoise(x * 3.3, y * 3.3, z * 3.3, 505) + 0.5 * b3vnoise(x * 15, y * 15, z * 15, 507)); c.copy(a).lerp(b, look.k * b3smooth01(-0.1, 0.7, s)).lerp(w, 0.18 * f); const d = 1 - dark; o.r = c.r * d; o.g = c.g * d; o.b = c.b * d; }; }

/* ---------- on a stick ----------
   Lies along x, its tip to the left; the flat side it lies on is at y = 0. */
const B3_KS = { L:1.50, X0:-0.98, H:0.262 };
function b3kfRound(s){ return 0.262 + 0.052 * s; }
function b3kfSkin(u, a, V, off){
  /* u: 0 tip .. 1 centre of the cut end */
  const L = B3_KS.L, dome = 0.20; let s, r; if (u < 0.24){ const t = u / 0.24 * Math.PI / 2; s = dome / L * (1 - Math.cos(t)); r = b3kfRound(0) * Math.pow(Math.sin(t), 0.92); } else if (u < 0.90){ s = dome / L + (1 - dome / L) * (u - 0.24) / 0.66; r = b3kfRound(s); } else { const t = (u - 0.90) / 0.10; s = 1 + 0.018 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2); r = b3kfRound(1) * (t < 0.3 ? 1 - 0.10 * t / 0.3 * t / 0.3 : 0.90 * (1 - (t - 0.3) / 0.7)); }
  const ca = Math.cos(a), sa = Math.sin(a), q = Math.pow(Math.pow(Math.abs(ca), 2.7) + Math.pow(Math.abs(sa), 2.7), -1 / 2.7) * 0.97, x = B3_KS.X0 + s * L;
  /* flutes of the mould, lumps, and little holes where air was trapped */
  const fl = 0.012 * Math.cos(a * 10) * b3smooth01(0.10, 0.3, u) * (1 - b3smooth01(0.86, 0.90, u)), n = b3vnoise(x * 3.4, ca * 1.6, sa * 1.6, 511), n2 = b3vnoise(x * 11, ca * 4, sa * 4, 513), pit = Math.max(0, 0.27 - b3cell3(x * 7, ca * 2.1, sa * 2.1, 515)) * 0.13; r = Math.max(0.0004, r * (1 + 0.030 * n + 0.012 * n2) + fl - pit * (u < 0.9 ? 1 : 0.4) + (off || 0));
  let y = sa * q * r, z = ca * q * r; const low = -B3_KS.H * 0.80; if (y < low) y = low + (y - low) * 0.10;   /* its own weight and a little melting */
  V.x = x; V.y = y - low * 1.02; V.z = z; V.pit = pit; V.n = n; return V;
}
function b3kfStickGeo(THREE, look){
  const tone = b3kfTone(THREE, look), P = {}; return b3windGeo(THREE, 88, 116, (u, a, o) => { b3kfSkin(u, -a, P); o.x = P.x; o.y = P.y; o.z = P.z; tone(P.x, P.y, P.z, 0.30 * b3smooth01(0.16, 0, P.y) + Math.min(0.3, P.pit * 8) + 0.05 * (1 - P.n), o, u > 0.92); });
}
const b3kfWood = THREE => b3bgMat("kf-stick", () => { const q = b3phys(THREE, 0xe3bd84, 0.68, { clearcoat:0.05, map:b3kfGrain(THREE) }); return q; });
let b3kfGrainTex = null;
function b3kfGrain(THREE){ if (b3kfGrainTex) return b3kfGrainTex; const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#f4e4c8"; x.fillRect(0, 0, 256, 64); for (let i = 0; i < 60; i++){ x.fillStyle = i % 2 ? "rgba(150,100,50,.14)" : "rgba(255,246,224,.3)"; x.fillRect(0, b3rand(i * 3) * 64, 256, 0.5 + b3rand(i) * 1.6); } b3kfGrainTex = new THREE.CanvasTexture(c); b3kfGrainTex.colorSpace = THREE.SRGBColorSpace; return b3kfGrainTex; }
function b3kfStick(THREE, g){ const L = 1.02, geo = b3sharedGeo("kf-stick", () => { const s = new THREE.Shape(), w = 0.082, h = L / 2; s.moveTo(-h + w, -w); s.lineTo(h - w, -w); s.absarc(h - w, 0, w, -Math.PI / 2, Math.PI / 2); s.lineTo(-h + w, w); s.absarc(-h + w, 0, w, Math.PI / 2, Math.PI * 1.5); const q = new THREE.ExtrudeGeometry(s, { depth:0.030, bevelEnabled:true, bevelSize:0.006, bevelThickness:0.006, bevelSegments:2, curveSegments:14 }); q.rotateX(-Math.PI / 2); q.translate(0, -0.015, 0); return q; }); g.add(b3bgMesh(THREE, geo, b3kfWood(THREE), B3_KS.X0 + B3_KS.L + 0.24, B3_KS.H * 0.80, 0)); }
/* the thin, wet edge that starts to melt where it touches the plate */
function b3kfMelt(THREE, look, rim, y0){
  const c = new THREE.Color(look.a).multiplyScalar(0.94), m = b3bgMesh(THREE, b3windGeo(THREE, 10, 90, (u, a, o) => { const p = rim(a), n = 1 + 0.10 * b3vnoise(Math.cos(a) * 2.6, 1, Math.sin(a) * 2.6, 521) + 0.05 * b3vnoise(Math.cos(a) * 7, 1, Math.sin(a) * 7, 523), k = u < 0.7 ? u / 0.7 : 1 + 0.045 * (u - 0.7) / 0.3; o.x = p[0] * n * k + (p[2] || 0); o.z = p[1] * n * k; o.y = y0 + (u < 0.7 ? 0.016 : 0.016 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.7) / 0.3, 2)))) - (u === 1 ? 0.004 : 0); o.r = c.r; o.g = c.g; o.b = c.b; }, true), new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.16, clearcoat:0.8, clearcoatRoughness:0.08, envMapIntensity:0.6 })); m.castShadow = false; m.userData.noMap = m.userData.noBatch = true; return m;
}

/* ---------- sliced ---------- */
const B3_KR = { N:5, T:0.185, TH:0.56, R:[0.330, 0.322, 0.314, 0.304, 0.294] };
/* where slice i lies once it has tipped over onto the one before it */
function b3kfRest(i){ const c = Math.cos(B3_KR.TH), s = Math.sin(B3_KR.TH), R = B3_KR.R[i], flat = i === 0; return flat ? { x:-0.74, y:B3_KR.T / 2 + 0.002, z:0.03, r:0, turn:0.4 } : { x:-0.74 + 0.23 + (i - 1) * 0.362 + 0.10, y:R * s + B3_KR.T / 2 * c, z:[0, -0.03, 0.035, -0.015, 0.03][i], r:B3_KR.TH, turn:i * 1.7 }; }
function b3kfSliceGeo(THREE, look, i){
  const tone = b3kfTone(THREE, look), T = B3_KR.T, R = B3_KR.R[i]; return b3windGeo(THREE, 40, 96, (u, a, o) => {
    const f = u * 40, top = f <= 14, bot = f >= 26, q = top ? f / 14 : bot ? (40 - f) / 14 : 1, t = top || bot ? 0 : (f - 14) / 12 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), side = 1 + 0.014 * Math.cos(a * 10) + 0.018 * b3vnoise(ca * 2 + i, 1, sa * 2, 531), n = b3vnoise(ca * q * 5 + i * 7, 2, sa * q * 5, 533);
    const r = Math.max(0.0005, (top || bot ? q * (R - 0.016) : R - 0.016 + 0.016 * Math.pow(Math.sin(t), 0.6)) * side), y0 = top ? 1 : bot ? -1 : Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.6), x = ca * r, z = sa * r, pit = Math.max(0, 0.28 - b3cell3(x * 10 + i * 5, y0 * 2, z * 10, 535)) * 0.09;
    /* the knife drags a few fine lines across the face */
    o.x = x; o.z = z; o.y = y0 * (T / 2 + 0.006 * n - pit * (top || bot ? 1 : 0.3)) + (top ? 0.0022 * Math.sin((x * 0.8 + z * 0.6) * 90 + 3 * n) : 0); tone(x + i, y0 * T / 2, z, Math.min(0.25, pit * 7) + (top || bot ? 0 : 0.06), o, top || bot);
  });
}

/* ---------- in a matka ---------- */
const B3_KP = { TOP:0.80, R:0.500 };
function b3kfMound(x, z){ const q = (x * x + z * z) / (B3_KP.R * B3_KP.R); return B3_KP.TOP + 0.115 * Math.max(0, 1 - q) + 0.012 * b3vnoise(x * 4, 1, z * 4, 541) - Math.max(0, 0.26 - b3cell3(x * 9, 1, z * 9, 543)) * 0.06; }
function b3kfClay(THREE){ return b3bgMat("kf-clay", () => { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), R = b3rand; x.fillStyle = "#b4643a"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 240; i++){ x.fillStyle = i % 2 ? "rgba(214,140,92,.10)" : "rgba(110,52,26,.10)"; const y = R(i * 1.3) * 512; x.fillRect(0, y, 512, 1 + R(i * 2.1) * 5); } for (let i = 0; i < 900; i++){ x.fillStyle = i % 3 ? "rgba(84,38,18,.28)" : "rgba(240,190,146,.30)"; x.fillRect(R(i * 1.7) * 512, R(i * 2.9) * 512, 1 + R(i) * 2, 1 + R(i * 3) * 1.5); }
  for (let i = 0; i < 22; i++){ const px = R(i * 3.3) * 512, py = R(i * 5.1) * 512, r = 30 + R(i) * 70, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(92,44,24,.22)"); g.addColorStop(1, "rgba(92,44,24,0)"); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.anisotropy = 4; return new THREE.MeshPhysicalMaterial({ map:t, bumpMap:t, bumpScale:1.2, roughness:0.86, envMapIntensity:0.45, side:THREE.DoubleSide }); }); }
function b3kfPot(THREE, g){
  g.add(b3T(THREE, b3sharedGeo("kf-pot", () => b3latheFine(THREE, [[0.001, 0], [0.34, 0], [0.38, 0.018], [0.47, 0.12], [0.585, 0.30], [0.615, 0.45], [0.585, 0.60], [0.535, 0.700], [0.525, 0.735], [0.555, 0.790], [0.590, 0.850], [0.598, 0.885], [0.585, 0.905], [0.560, 0.898], [0.530, 0.850], [0.505, 0.780], [0.500, 0.70], [0.001, 0.68]], 110, b3lite() ? 72 : 120)), b3kfClay(THREE)));
  /* a white band painted round the belly, the way matkas are sold */
  g.add(b3T(THREE, b3sharedGeo("kf-band", () => { const pos = [], idx = [], N = 180, r = y => 0.6175 - 1.9 * Math.pow(y - 0.45, 2) + 0.0035; for (let i = 0; i <= N; i++){ const a = i / N * Math.PI * 2, w = 0.020 * Math.sin(a * 16); [0.430, 0.462].forEach(y => { const q = y + w; pos.push(Math.cos(a) * r(q), q, Math.sin(a) * r(q)); }); if (i < N){ const p = i * 2; idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q; }), b3bgMat("kf-band", () => new THREE.MeshStandardMaterial({ color:0xf6e6cc, roughness:0.9, side:THREE.DoubleSide }))));
}
function b3kfPotFill(THREE, look){ const tone = b3kfTone(THREE, look); return b3windGeo(THREE, 40, 110, (u, a, o) => { const r = Math.max(0.0005, u * B3_KP.R * 1.012), x = Math.cos(a) * r, z = Math.sin(a) * r; o.x = x; o.z = z; o.y = b3kfMound(x, z) + 0.010 * Math.sin(a * 2 - r * 16) * b3smooth01(0, 0.2, u) * (1 - b3smooth01(0.8, 1, u)); tone(x, o.y, z, 0.20 * b3smooth01(0.85, 1, u), o); }); }

/* ---------- the kulfi, whichever way it is served ---------- */
/* n places on its skin: o.u the stretch of a stick, or the sides of the slices, or the rim of the pot */
function b3kfPlaces(THREE, n, seed, o){
  o = o || {}; const S = b3kfServe(), L = [], P = {}, Q = {}, W = {}, V = (p) => new THREE.Vector3(p.x, p.y, p.z), rest = (i, k) => ({ yaw:b3rand(i * 1.7 + seed) * 6.283, tilt:(b3rand(i * 2.9 + seed) - 0.5) * (o.tilt || 0.8), s:(o.s0 || 0.7) + (o.s1 || 0.6) * b3rand(i * 4.3 + seed), c:Math.floor(b3rand(i * 6.1 + seed) * 60) });
  for (let i = 0; i < n * 2 && L.length < n; i++){
    const a = (i * 0.7548776662 + seed * 0.317) % 1, b = (i * 0.56984029 + seed * 0.613) % 1;
    if (S === "Stick"){ const u = (o.u0 || 0.05) + ((o.u1 || 0.89) - (o.u0 || 0.05)) * a, w = b * Math.PI * 2; b3kfSkin(u, w, P); if (P.y < 0.05) continue; b3kfSkin(u + 0.006, w, Q); b3kfSkin(u, w + 0.05, W); const p = V(P), m = V(Q).sub(p).cross(V(W).sub(p)).normalize(); if (m.dot(new THREE.Vector3(0, p.y - 0.21, p.z)) < 0) m.negate(); L.push(Object.assign(rest(i), { p, n:m })); }
    else if (S === "Sliced"){ const k = i % B3_KR.N, r = b3kfRest(k), face = o.face && b3rand(i * 3.1 + seed) < o.face, w = b * Math.PI * 2, R = B3_KR.R[k], q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r.r), d = face ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(Math.cos(w), 0, Math.sin(w)), p = face ? new THREE.Vector3(Math.cos(w) * R * 0.92 * Math.sqrt(a), B3_KR.T / 2 + 0.002, Math.sin(w) * R * 0.92 * Math.sqrt(a)) : new THREE.Vector3(Math.cos(w) * R, (a - 0.5) * B3_KR.T * 0.86, Math.sin(w) * R); p.applyQuaternion(q).add(new THREE.Vector3(r.x, r.y, r.z)); d.applyQuaternion(q); if (p.y < 0.02) continue; L.push(Object.assign(rest(i), { p, n:d })); }
    else { const w = b * Math.PI * 2, r = B3_KP.R * (o.face ? Math.sqrt(a) * 0.95 : 0.62 + 0.34 * a), x = Math.cos(w) * r, z = Math.sin(w) * r; L.push(Object.assign(rest(i), { p:new THREE.Vector3(x, b3kfMound(x, z), z), n:new THREE.Vector3(x * 0.8, 1, z * 0.8).normalize() })); }
  }
  return L;
}
function b3kfBits(THREE, g, look){ look.bits.forEach((q, k) => { const m = b3inst(THREE, g, b3foodGeo(THREE, "in-" + q[0]), b3bgMat("kf-bit" + q[0], () => b3phys(THREE, 0xffffff, q[0] === "strand" ? 0.45 : 0.6, { clearcoat:0.1 })), b3kfPlaces(THREE, b3lite() ? Math.round(q[2] * 0.75) : q[2], 3 + k * 7, { face:0.75, tilt:1, s0:0.7, s1:0.7 }), { cols:q[1], shadow:false, embed:q[0] === "nut" ? 0.009 : q[0] === "shard" ? 0.010 : 0.001 }); if (m){ m.userData.rest = m.instanceMatrix.array.slice(); m.userData.noMap = true; } }); }
function b3kfBody(THREE, g){
  const look = b3kf(), S = b3kfServe(), mat = b3kfMat(THREE, look), D = g.userData; D.mode = "make"; D.mats = [mat]; D.serve = S;
  const put = (geo, to) => { const m = b3bgMesh(THREE, geo, mat); m.userData.noBatch = true; (to || g).add(m); return m; };
  if (S === "Stick"){
    const all = new THREE.Group(); g.add(all); put(b3kfStickGeo(THREE, look), all); b3kfStick(THREE, all); b3kfBits(THREE, all, look); D.all = all;
    D.melt = b3kfMelt(THREE, look, a => { const c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), -1 / 3); return [c * q * 0.70, s * q * 0.215, B3_KS.X0 + 0.78]; }, 0.001); g.add(D.melt);
    /* the tin mould */
    const mould = b3T(THREE, b3sharedGeo("kf-mould", () => { const q = b3windGeo(THREE, 40, 60, (u, a, o) => { const s = Math.min(1, u * 1.12) * 1.02, t = u < 0.12 ? Math.sin(u / 0.12 * Math.PI / 2) : 1, r = (b3kfRound(s) + 0.030) * t * (1 + 0.03 * Math.cos(a * 10) * b3smooth01(0.1, 0.2, u)) + (u > 0.95 ? 0.025 : 0); o.x = B3_KS.X0 - 0.035 + s * B3_KS.L; o.y = Math.sin(-a) * r + B3_KS.H * 0.80; o.z = Math.cos(-a) * r; o.r = o.g = o.b = 1; }, true); return q; }), b3bgMat("kf-tin", () => new THREE.MeshPhysicalMaterial({ color:0xc8c6c2, metalness:0.92, roughness:0.32, envMapIntensity:0.9, side:THREE.DoubleSide }))); mould.userData.outline = mould.userData.noBatch = true; mould.raycast = () => {}; all.add(mould); D.mould = mould;
  } else if (S === "Sliced"){
    D.sl = B3_KR.R.map((R, i) => { const s = new THREE.Group(), t = new THREE.Group(); t.rotation.y = 0; s.add(t); put(b3kfSliceGeo(THREE, look, i), t); g.add(s); return s; }); D.sl.forEach((s, i) => { const r = b3kfRest(i); s.position.set(r.x, r.y, r.z); s.rotation.z = r.r; }); b3kfBits(THREE, g, look);
    D.knife = b3kfKnife(THREE); g.add(D.knife);
  } else {
    b3kfPot(THREE, g); const f = put(b3kfPotFill(THREE, look)); f.castShadow = false; b3kfBits(THREE, g, look);
    const lid = new THREE.Group(), l = b3T(THREE, b3sharedGeo("kf-lid", () => b3latheFine(THREE, [[0.001, 0.200], [0.055, 0.195], [0.075, 0.165], [0.050, 0.125], [0.10, 0.100], [0.40, 0.055], [0.62, 0.010], [0.635, -0.012], [0.60, -0.020], [0.40, 0.020], [0.001, 0.060]], 60, b3lite() ? 60 : 100)), b3kfClay(THREE)); lid.add(l); l.userData.noBatch = l.userData.outline = true; l.raycast = () => {}; lid.position.y = 0.92; g.add(lid); D.lid = lid;
  }
}
function b3kfKnife(THREE){ const g = new THREE.Group(), b = b3T(THREE, b3sharedGeo("kf-blade", () => { const s = new THREE.Shape(); s.moveTo(-0.55, 0); s.lineTo(0.62, 0); s.quadraticCurveTo(0.95, 0.02, 1.10, 0.20); s.lineTo(1.08, 0.24); s.lineTo(-0.55, 0.26); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth:0.010, bevelEnabled:true, bevelSize:0.004, bevelThickness:0.003, bevelSegments:1, curveSegments:12 }); q.rotateY(Math.PI / 2); return q; }), b3bgMat("kf-steel", () => new THREE.MeshPhysicalMaterial({ color:0xd8d5ce, metalness:0.95, roughness:0.16, envMapIntensity:1 }))), h = b3T(THREE, b3sharedGeo("kf-grip", () => { const q = b3rbox(THREE, 0.07, 0.15, 0.62, 0.032); q.translate(0.005, 0.17, 0.84); return q; }), b3bgMat("kf-grip", () => b3phys(THREE, 0x3c2416, 0.45, { clearcoat:0.5 }))); g.add(b); g.add(h); g.traverse(o => { o.userData.outline = true; o.raycast = () => {}; }); g.visible = false; return g; }
/* each way of serving has its own entrance; another flavour simply freezes through from below */
function b3kfMake(g, t, u){
  const D = g.userData, S = D.serve, done = u >= 1, lv = D.mats[0].userData.level.value;
  if (D.mode === "tint"){ const k = done ? 99 : 1.05 * b3smooth01(0, 0.75, t); lv.set(k, done ? 0 : 0.03); g.scale.setScalar(done ? 1 : 1.004); g.traverse(m => { if (!m.isInstancedMesh || !m.userData.rest) return; const R = m.userData.rest, A = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) for (let q = 0; q < 11; q++) A[i * 16 + q] = R[i * 16 + 13] < k ? R[i * 16 + q] : 0; m.instanceMatrix.needsUpdate = true; }); [D.mould, D.lid, D.knife].forEach(m => { if (m) m.visible = false; }); return; }
  lv.set(99, 0);
  if (D.melt){ const k = done ? 1 : b3smooth01(S === "Stick" ? 1.15 : 0.5, 1.85, t); D.melt.visible = k > 0.02; D.melt.scale.set(1, 1, 0.80 + 0.20 * k); D.melt.position.y = -0.016 * (1 - k); }
  if (S === "Stick"){   /* the mould slides off its tip, then it is laid down */
    const off = b3smooth01(0.18, 0.72, t), lay = Math.max(0, Math.min(1, (t - 0.62) / 0.52)), f = 1 - lay * lay, d = Math.max(0, t - 1.14), hop = 0.030 * Math.exp(-9 * d) * Math.abs(Math.sin(14 * d)); D.mould.visible = !done && off < 0.995; D.mould.position.x = -1.9 * off; D.mould.rotation.x = 0.5 * off; if (D.mould.material) D.mould.position.y = -0.15 * off * off;
    const e = done ? 0 : t < 0.62 ? 1 : f; D.all.position.set(0.10 * e, 0.62 * e + (done || t < 1.14 ? 0 : hop), 0); D.all.rotation.set(0, 0, -0.42 * e); if (!done && t < 0.2) D.all.position.y += 0.9 * (1 - b3smooth01(0, 0.2, t));
  } else if (S === "Sliced"){   /* one piece on the plate, a cut, and the round tips over */
    const T = B3_KR.T, N = B3_KR.N, cut = i => 0.42 + (N - 1 - i) * 0.21; let near = null;
    D.sl.forEach((s, i) => { const r = b3kfRest(i), x0 = -0.52 + i * (T + 0.002), y0 = B3_KR.R[i], when = i ? cut(i) : cut(1) + 0.10, k = done ? 1 : Math.max(0, Math.min(1, (t - when - 0.06) / 0.34)), e = k * k * (1.6 - 0.6 * k), dn = done ? 0 : 0.9 * b3fall(t, 0.28); s.position.set(x0 + (r.x - x0) * b3smooth01(0, 1, k), y0 + (r.y - y0) * e + dn, r.z * k); s.rotation.z = Math.PI / 2 + (r.r - Math.PI / 2) * e + (done || k < 1 ? 0 : 0.05 * Math.exp(-12 * (t - when - 0.4)) * Math.sin(22 * (t - when - 0.4))); if (i && t > when - 0.13 && t < when + 0.10) near = [x0 - T / 2, t - when]; });
    D.knife.visible = !done && t > 0.2 && t < cut(1) + 0.35; if (D.knife.visible){ if (near) D.kx = near[0]; const w = near ? Math.abs(near[1]) : 0.13; D.knife.position.set(D.kx === undefined ? 0.13 : D.kx, 0.02 + (near ? 0.78 * Math.pow(Math.min(1, w / 0.12), 1.5) : 0.80) + 1.2 * b3smooth01(cut(1) + 0.10, cut(1) + 0.35, t), 0); }
    g.children.forEach(m => { if (m.isInstancedMesh) m.visible = done || t > cut(1) + 0.40; });
  } else {   /* the pot is set down, the lid is lifted away */
    const e = done ? 0 : b3fall(t, 0.32), d = Math.max(0, t - 0.32); g.position.y = 0.9 * e + (done || t < 0.32 ? 0 : 0.02 * Math.exp(-10 * d) * Math.abs(Math.sin(16 * d))); const k = b3smooth01(0.62, 1.45, t); D.lid.visible = !done && k < 0.99; D.lid.position.set(1.5 * k * k, 0.92 + 1.15 * Math.sin(Math.min(1, k * 1.15) * Math.PI / 2), 0); D.lid.rotation.z = -0.55 * k;
  }
}

/* ---------- the measured surface, for everything that lands on it ---------- */
const b3kfMaps = {};
function b3kfMap(THREE){
  const S = b3kfServe(); if (b3kfMaps[S]) return b3kfMaps[S]; const g = new THREE.Group(), look = B3_KF[4][1], m = new THREE.MeshBasicMaterial(), add = (geo, f) => { const o = new THREE.Mesh(geo, m); if (f) f(o); g.add(o); };
  if (S === "Stick") add(b3kfStickGeo(THREE, look)); else if (S === "Sliced") B3_KR.R.forEach((R, i) => add(b3kfSliceGeo(THREE, look, i), o => { const r = b3kfRest(i); o.position.set(r.x, r.y, r.z); o.rotation.z = r.r; })); else add(b3kfPotFill(THREE, look));
  const M = b3kfMaps[S] = b3heightMap(THREE, g, -1.12, 1.12, -0.62, 0.62, b3lite() ? 110 : 160); g.children.forEach(o => o.geometry.dispose());
  const ball = (x, y, R) => { const s = R / B3_SR; return { x, y:y + 0.335 * s, z:0, s }; };
  M.tops = S === "Stick" ? [ball(-0.30, 0.22, 0.29), ball(0.20, 0.22, 0.30), ball(-0.72, 0.21, 0.26)] : S === "Sliced" ? [ball(0.02, 0.22, 0.30), ball(-0.70, 0.02, 0.26), ball(0.55, 0.20, 0.27)] : [ball(0, 0.42, 0.47)];
  return M;
}
function b3kfPick(){ const S = b3kfServe(); return S === "Matka" ? (a, b) => { const w = b * 6.283, r = Math.sqrt(a) * 0.45; return [Math.cos(w) * r, Math.sin(w) * r]; } : S === "Stick" ? (a, b) => [B3_KS.X0 + 0.07 + (B3_KS.L - 0.14) * a, (b - 0.5) * 0.44] : (a, b) => [-0.98 + 1.86 * a, (b - 0.5) * 0.48]; }
function b3kfDrizzle(THREE, g, mat, seed, w){ const S = b3kfServe(); b3mapDrizzle(THREE, g, b3kfMap(THREE), mat, S === "Matka" ? { rx:0.42, rz:0.42, turns:4.5, seed, w, h:w * 0.85 } : { rx:S === "Stick" ? 0.72 : 0.90, rz:S === "Stick" ? 0.235 : 0.27, turns:7.5, seed, w, h:w * 0.85, tilt:0, x:S === "Stick" ? B3_KS.X0 + B3_KS.L / 2 : -0.05 }); }

/* ---------- coatings ---------- */
const b3kfNutMat = THREE => b3bgMat("kf-nuts", () => new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.58, envMapIntensity:0.6, side:THREE.DoubleSide }));
function b3kfChop(THREE, k){ return b3sharedGeo("kf-chop" + k, () => { const q = new THREE.IcosahedronGeometry(0.030, 1); q.scale(1.15, 0.62, 0.85); b3rough(q, 0.013, 40 + k * 9, 21 + k); return b3tint(THREE, q, (x, y, z, c) => c.setRGB(1, 1, 1).multiplyScalar(0.84 + 0.22 * b3vnoise(x * 40, y * 40, z * 40, 7))); }); }
const B3_KF_COAT = {
  "Chocolate shell":(T, g) => {
    const S = b3kfServe(), m = b3bgMat("kf-shell", () => b3surface(T, b3phys(T, 0x35190c, 0.20, { clearcoat:0.8, clearcoatRoughness:0.12, envMapIntensity:0.65 }), "soft", { size:1.6, bump:0.5, shade:0.10, rough:0.3, glow:0.03 })), P = {}, add = q => { const o = b3bgMesh(T, q, m); o.userData.noBatch = true; g.add(o); return o; };
    /* dipped from the tip: a thick, uneven edge where it set */
    if (S === "Stick") add(b3windGeo(T, 60, 110, (u, a, o) => { const e = 0.66 + 0.035 * Math.sin(a * 3 + 1) + 0.020 * Math.sin(a * 7), k = Math.min(1, u / 0.96) * e, lip = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.94) / 0.06, 2))); b3kfSkin(k, -a, P, (0.013 + 0.010 * Math.exp(-Math.pow((u - 0.92) / 0.03, 2))) * lip - (u === 1 ? 0.012 : 0)); o.x = P.x; o.y = Math.max(0.003, P.y); o.z = P.z; }));
    else if (S === "Sliced") B3_KR.R.forEach((R, i) => { const r = b3kfRest(i), o = add(b3windGeo(T, 22, 90, (u, a, q) => { const y = (0.5 - u) * (B3_KR.T + 0.012), e = Math.abs(u * 2 - 1), rr = (R + 0.016 * Math.pow(Math.max(0, 1 - Math.pow(e, 6)), 0.5) - (e > 0.99 ? 0.030 : 0)) * (1 + 0.014 * Math.cos(a * 10) + 0.018 * b3vnoise(Math.cos(a) * 2 + i, 1, Math.sin(a) * 2, 531)); q.x = Math.cos(a) * rr; q.z = Math.sin(a) * rr; q.y = y; }, true)); o.position.set(r.x, r.y, r.z); o.rotation.z = r.r; });
    else add(b3windGeo(T, 34, 100, (u, a, o) => { const e = 0.92 + 0.03 * Math.sin(a * 5) + 0.025 * Math.sin(a * 3 + 2), r = Math.max(0.0005, u * B3_KP.R * e), x = Math.cos(a) * r, z = Math.sin(a) * r; o.x = x; o.z = z; o.y = b3kfMound(x, z) + (u === 1 ? -0.01 : 0.020 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.9) / 0.1, 2)))); }));
  },
  "Pistachio crust":(T, g) => { const n = b3lite() ? 270 : 440; [0, 1].forEach(k => b3inst(T, g, b3kfChop(T, k), b3kfNutMat(T), b3kfPlaces(T, n / 2, 41 + k * 5, { u1:0.70, tilt:1, s0:0.80, s1:0.80 }), { cols:[0x93a93f, 0x748d2f, 0xb4c266, 0x8a9c4a, 0x7d5a4a], embed:0.004 })); b3inst(T, g, b3foodGeo(T, "pista"), b3kfNutMat(T), b3kfPlaces(T, 26, 53, { u1:0.70, tilt:0.6, s0:0.7, s1:0.4 }), { embed:0.012 }); },
  "Crushed nut crust":(T, g) => { const n = b3lite() ? 270 : 440; [0, 1].forEach(k => b3inst(T, g, b3kfChop(T, k), b3kfNutMat(T), b3kfPlaces(T, n / 2, 61 + k * 5, { u1:0.70, tilt:1, s0:0.80, s1:0.90 }), { cols:[0xd9a662, 0xb87a3c, 0xeed2a0, 0xc99250, 0x9a5c2a], embed:0.004 })); b3inst(T, g, b3foodGeo(T, "almond"), b3kfNutMat(T), b3kfPlaces(T, 22, 73, { u1:0.70, tilt:0.5, s0:0.6, s1:0.4 }), { embed:0.006 }); },
  "Rabri drizzle":(T, g) => { b3kfDrizzle(T, g, b3bgMat("kf-rabri", () => b3surface(T, b3phys(T, 0xf5e3ba, 0.30, { clearcoat:0.6, clearcoatRoughness:0.16, envMapIntensity:0.55 }), "soft", { size:6, bump:1.0, shade:0.12, glow:0.12, thru:0.2 })), 2.1, 0.040); },
  "Kesar strands":(T, g) => { const M = b3kfMap(T), geo = k => b3sharedGeo("kf-kesar" + k, () => { const P = []; for (let i = 0; i <= 9; i++){ const u = i / 9; P.push(new T.Vector3((u - 0.5) * 0.17, 0.008 + 0.022 * Math.sin(u * 3 + k), 0.024 * Math.sin(u * 5 + k * 2))); } return b3tubeGeo(T, P, u => 0.0042 + 0.0050 * b3smooth01(0.6, 1, u), 5); }), m = b3bgMat("kf-kesar", () => b3phys(T, 0xffffff, 0.42, { clearcoat:0.3, emissive:0x3a0800, emissiveIntensity:0.35 })); [0, 1, 2].forEach(k => b3inst(T, g, geo(k), m, b3scatter(T, M, 15, { pick:b3kfPick(), seed:81 + k * 3, tilt:0.25, r:0.018, s0:0.75, s1:0.5 }), { cols:[0xb8280a, 0xd4480c, 0x98200a] })); }
};

/* ---------- the plan ---------- */
function b3kulfiPlan(){
  const L = [], S = b3kfServe(), has = n => B.extras.includes(n), rain = (g, t) => b3mvRain(window.THREE, g, t, { spread:0.60, T:0.34, high:1.0, end:1.05 }), flow = (g, t, u) => b3mvFlow(g, u >= 1 ? 9 : t, 1.35, g.userData.path); let y = 0;
  L.push({ id:"kulfi", key:"kulfi:" + B.base + ":" + S, y:0, solo:true, dur:1.90, gap:S === "Sliced" ? 1.55 : 1.30, outDur:0.8, make:b3kfBody, move:b3kfMake, out:(g, u) => { if (!g.userData.stay){ const k = Math.min(1, u * 2.2); g.scale.setScalar(Math.max(0.01, 1 - k * k)); } } });
  if (has("Chocolate shell")){ L.push({ id:"shell", key:"shell:" + S, y:0, solo:true, dur:1.10, gap:0.75, make:B3_KF_COAT["Chocolate shell"], move:(g, t, u) => b3mvFlow(g, u >= 1 ? 9 : t, 1.05) }); if (S !== "Sliced") y = 0.014; }
  if (has("Rabri drizzle")){ L.push({ id:"rabri", key:"rabri:" + S, y, solo:true, dur:1.40, gap:0.90, make:B3_KF_COAT["Rabri drizzle"], move:flow }); }
  if (B.sauce) L.push({ id:"sauce", key:"sauce:" + B.sauce + S, y:y + (has("Rabri drizzle") ? 0.010 : 0), solo:true, dur:1.40, gap:0.90, make:(T, g) => b3kfDrizzle(T, g, b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(T)), 0.7, 0.026), move:flow });
  ["Pistachio crust", "Crushed nut crust", "Kesar strands"].filter(has).forEach(n => L.push({ id:n, key:n + S, y:n === "Kesar strands" ? y : 0, dur:1.05, gap:0.45, make:B3_KF_COAT[n], move:rain }));
  const w = S === "Matka" ? [0, 0, 0.80] : [S === "Stick" ? -0.22 : 0.02, 0, 0.58];
  b3dessertTops(L, "kulfi", y + (B.sauce ? 0.006 : 0), S, b3kfMap, { pick:b3kfPick(), whip:[w], tip:T => new T.Vector3(w[0] + 0.02, (b3kfMap(T).y(w[0], w[1]) || 0) + 0.40 * w[2], w[1]) });
  return L;
}
let b3kfTint = false;
B3_DISH.kulfi = {
  shade:() => b3kfServe() === "Matka" ? [0.90, 0.90] : [1.08, 1.08],
  baseKey:() => "plate:" + (b3kfServe() === "Matka" ? "s" : "l"),
  base(THREE, root){ b3servePlate(THREE, root, b3kfServe() === "Matka" ? 0.92 : 1.14, "steel"); },
  plan:b3kulfiPlan,
  warm(THREE, g){ const a = new THREE.Group(); b3servePlate(THREE, g, 1.14, "steel"); b3kfBody(THREE, a); g.add(a); B3_KF_COAT["Chocolate shell"](THREE, g); B3_KF_COAT["Pistachio crust"](THREE, g); },
  wait(P, how){ const S = P.d; b3kfTint = how === "change" && !!S.kulfi && S.kulfi === b3kfServe(); return 0; },
  synced(THREE, P, how){
    const S = P.d, k = P.list.find(p => p.id === "kulfi" && !p.leave), old = P.list.find(p => p.id === "kulfi" && p.leave); S.kulfi = b3kfServe();
    if (k && k.t !== null && old && b3kfTint){ k.i.userData.mode = "tint"; old.i.userData.stay = true; P.list.forEach(p => { if (p !== k && !p.leave && p.t !== null) p.t = Math.min(0, p.t + 0.8); }); }
    else if (old) old.t = Math.max(old.t || 0, 0);
    if (how && k && k.t !== null && !b3kfTint){ const s = b3steam(THREE, b3.parts.layers, { y:0.30, w:1.2, h:0.55, dur:4.2, wait:1.0, k:0.42 }); if (s) P.fx.push(s); } b3kfTint = false;
  },
  /* along its length, close enough to see the frost, then up over the toppings */
  show:{ dur:4.6, turn:u => -0.95 * Math.sin(Math.PI * 2 * u), cam:(u, H, bell) => { const a = bell(0, 0.24, 0.40, 0.64), b = bell(0.46, 0.68, 0.78, 1); return { y:0.03 * a + 0.06 * b, dist:1 - 0.36 * a - 0.30 * b, rx:-0.26 * a + 0.36 * b }; } }
};
