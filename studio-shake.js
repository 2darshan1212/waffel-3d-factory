/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the shake
   An empty glass in three sizes. The shake is poured and its level climbs, cream is
   piped on top in one rope, sauce runs over it and down inside the glass.
   Everything on top is measured from the surface of the shake, so it rides along when
   another size is chosen.
   Loaded by studio-prep.js when a shake is first opened.
   ============================================================ */

/* ---------- the glass ----------
   H: height of the rim. All sizes narrow alike below it, so the top of every glass is the same. */
const B3_GL = { Small:{ H:1.52 }, Full:{ H:1.94 }, Large:{ H:2.36 } }, B3_GLR = 0.58, B3_GLF = 0.15, B3_GLD = 0.115;
function b3gl(){ return B3_GL[B.size] || B3_GL.Full; }
function b3glFill(){ return b3gl().H - B3_GLD; }
/* inside radius, by depth below the rim */
function b3glDeep(d){ return B3_GLR - 0.075 * d - 0.020 * d * d + 0.010 * Math.exp(-d * 9); }
function b3glR(y, H){ const r = b3glDeep(H - y), f = Math.max(0, Math.min(1, (y - B3_GLF) / 0.13)); return r * (0.55 + 0.45 * Math.sqrt(1 - (1 - f) * (1 - f))); }
function b3shakeGlass(THREE, root){
  const H = b3gl().H, key = "gl-" + H, AZ = b3lite() ? 72 : 128, add = (geo, mat, order, cast) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.castShadow = !!cast; m.userData.noBatch = true; root.add(m); return m; };
  const wall = n => Array.from({ length:n + 1 }, (_, i) => { const y = B3_GLF + (H - B3_GLF) * Math.pow(i / n, i < n * 0.2 ? 1.25 : 1); return [y, b3glR(y, H)]; }), rb = b3glDeep(H - B3_GLF);
  const inn = b3sharedGeo(key + "-in", () => b3lathe(THREE, [[0.001, B3_GLF]].concat(wall(26).map(q => [q[1], q[0]])), 60, AZ, false));
  /* soft panels pressed into the lower half, a heavy foot that gathers light */
  const out = b3sharedGeo(key + "-out", () => { const P = [[0.001, 0], [rb + 0.055, 0], [rb + 0.075, 0.012], [rb + 0.078, 0.034], [rb + 0.050, 0.070], [rb + 0.026, 0.110], [rb + 0.024, 0.150]]; for (let i = 1; i <= 26; i++){ const y = 0.15 + (H - 0.15) * i / 26; P.push([b3glDeep(H - y) + 0.030 - 0.008 * i / 26, y]); }
    const g = b3lathe(THREE, P, 90, AZ), p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.030 * Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 5)), 0.7) * b3smooth01(0.13, 0.24, y) * (1 - b3smooth01(H * 0.44, H * 0.58, y)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; });
  const far = b3glassMat(THREE, 0.05, 0.36); far.side = THREE.BackSide; add(inn, far, 1); add(out, b3glassMat(THREE, 0.045, 0.54, 0.36), 5, true);
  const rim = add(b3sharedGeo("gl-rim", () => { const g = new THREE.TorusGeometry(B3_GLR + 0.018, 0.019, b3lite() ? 8 : 14, AZ); g.rotateX(Math.PI / 2); return g; }), b3glassMat(THREE, 0.26, 0.80), 6); rim.position.y = H + 0.002;
  b3caustic(THREE, root, 0.98, 0.32);
  /* a turned coaster */
  const c = b3T(THREE, b3sharedGeo("gl-coaster", () => { const g = b3latheFine(THREE, [[0.001, -0.075], [0.66, -0.075], [0.695, -0.060], [0.700, -0.030], [0.685, -0.008], [0.655, 0], [0.62, -0.002], [0.60, -0.014], [0.001, -0.014]], 40, b3lite() ? 60 : 96), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++){ uv[i * 2] = p.getX(i) / 3 + 0.4; uv[i * 2 + 1] = p.getZ(i) / 2 + 0.44; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; }), b3woodMat(THREE)); c.position.y = 0; c.userData.noBatch = true; root.add(c);
}

/* ---------- flavours ----------
   a, b: the shake and what is swirled through it, k: how strongly; bits: [colours, how many, size, how flat] */
const B3_MILK = [
  [/Overload/, { a:0x5a2f1c, b:0x27110a, k:0.95, bits:[[0x24100a, 0x3a1c10], 60, 0.020, 0.6] }], [/Brownie/, { a:0x74452c, b:0x3a1d10, k:0.65, bits:[[0x2f170c, 0x4a2514], 46, 0.028, 0.8] }], [/Caramel Choc/, { a:0x9c6238, b:0xc47a22, k:0.75 }], [/Hazelnut/, { a:0xb08056, b:0x7a4a28, k:0.55, bits:[[0x8a5528, 0xc89a62], 44, 0.017, 0.8] }], [/Nutella/, { a:0x8d5a3a, b:0x4a2412, k:0.90 }],
  [/Banana Choc/, { a:0xc09268, b:0x6a3c22, k:0.60 }], [/Chocolate/, { a:0x865234, b:0x4c2715, k:0.70, bits:[[0x3a1c10, 0x54301c], 26, 0.012, 0.5] }],
  [/Oreo/, { a:0xcbbfb2, b:0x7d7068, k:0.55, bits:[[0x241a17, 0x322622, 0x16100e], 130, 0.018, 0.6] }], [/Strawberry/, { a:0xf2a0ae, b:0xd3405c, k:0.60, bits:[[0xc22a44, 0xd84a60, 0xe8c070], 58, 0.017, 0.5] }],
  [/Peanut/, { a:0xe0bb84, b:0xa8703a, k:0.55, bits:[[0xb07a40, 0xcf9c5c], 40, 0.014, 0.8] }], [/Mango Avo/, { a:0xdcc85a, b:0x93b04c, k:0.90 }], [/Mango/, { a:0xf8b437, b:0xe88a10, k:0.70, bits:[[0xef9414, 0xfac052], 26, 0.022, 0.6] }], [/Banana/, { a:0xf6e2a8, b:0xe6c469, k:0.45, bits:[[0x6a4a26, 0x8c683a], 26, 0.007, 0.8] }],
  [/Chickoo/, { a:0xbf9068, b:0x8a5a36, k:0.50, bits:[[0x7a4c2a, 0x9c6c44], 60, 0.008, 0.8] }], [/Custard/, { a:0xf0e7cd, b:0xd9cba2, k:0.45, bits:[[0xc9bb94, 0x94855e], 40, 0.010, 0.7] }], [/^Apple/, { a:0xe6e2b0, b:0xc6cc80, k:0.45, bits:[[0xb04a34, 0xcfd08a], 26, 0.011, 0.4] }], [/Avocado/, { a:0xc2d592, b:0x8bab58, k:0.50 }],
  [/Coconut/, { a:0xfaf5ea, b:0xe6e0d2, k:0.40, bits:[[0xffffff, 0xf0ece0], 50, 0.018, 0.35] }], [/Dry Fruits/, { a:0xd0a878, b:0x9a6a3c, k:0.45, bits:[[0x8fa84a, 0xe8cf9c, 0x7a4526, 0xc99a5c], 74, 0.018, 0.6] }], [/Protein/, { a:0xe5d0a8, b:0xc6a876, k:0.40, bits:[[0xb0905c, 0x8a6a3c], 60, 0.008, 0.8] }],
  [/Butterscotch/, { a:0xe6b064, b:0xb8701f, k:0.70, bits:[[0xc47a1c, 0xe09a34, 0xa65c12], 60, 0.018, 0.8] }], [/Vanilla/, { a:0xf9efd8, b:0xe9d6a6, k:0.40, bits:[[0x3a2618, 0x54381f], 46, 0.0055, 0.9] }]
];
function b3milk(){ const f = B3_MILK.find(q => q[0].test(B.base)); return f ? f[1] : B3_MILK[B3_MILK.length - 1][1]; }

/* ---------- the shake itself ----------
   Thick and creamy: ribbons of the flavour drawn through it, a band of froth with bubbles under the surface.
   Its body is cut off at the level it has reached, so filling costs nothing while it runs. */
function b3milkMat(THREE, lum){ return b3levelMat(b3surface(THREE, new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.46, envMapIntensity:0.45, clearcoat:0.25, clearcoatRoughness:0.3 }), "soft", { size:1.3, bump:0.16, shade:0.05, rough:0.25, glow:0.15 + 0.07 * lum, thru:0.16 + 0.14 * lum })); }
function b3shakeMilk(THREE, g){
  const H = b3gl().H, F = b3glFill(), look = b3milk(), lite = b3lite(), AZ = lite ? 84 : 150, RW = lite ? 44 : 76, a0 = new THREE.Color(look.a), b0 = new THREE.Color(look.b), foam = a0.clone().lerp(new THREE.Color(0xffffff), 0.34), c = new THREE.Color(), lum = a0.r * 0.3 + a0.g * 0.59 + a0.b * 0.11, sd = b3shakeSeed(B.base);
  /* ribbons: noise stretched along the way the shake was stirred */
  const tone = (x, y, z, a) => { const w = a + y * 2.1 + 0.5 * b3vnoise(x * 2, y * 1.5, z * 2, sd), s = b3vnoise(Math.cos(w) * 1.9, y * 3.4, Math.sin(w) * 1.9, sd + 1) + 0.45 * b3vnoise(Math.cos(w) * 5, y * 9, Math.sin(w) * 5, sd + 2); return b3smooth01(0.08, 0.60, s) * look.k; };
  const wall = b3windGeo(THREE, RW, AZ, (u, a, o) => {
    const y = u < 0.92 ? F + 0.014 - (F - B3_GLF + 0.002) * u / 0.92 : B3_GLF + 0.012, k = u < 0.92 ? 1 : 1 - (u - 0.92) / 0.08, r = Math.max(0.001, (b3glR(Math.max(y, B3_GLF + 0.012), H) - 0.012) * k), x = Math.cos(a) * r, z = Math.sin(a) * r; o.x = x; o.y = y; o.z = z;
    const f = b3smooth01(0.20, 0.0, F - y + 0.03 * Math.sin(a * 3 + sd) + 0.02 * Math.sin(a * 7)), bub = Math.max(0, 0.34 - b3cell3(x * 16, y * 16, z * 16, 401)) * 2.2 * b3smooth01(0.42, 0.0, F - y); c.copy(a0).lerp(b0, tone(x, y, z, a)).lerp(foam, f * 0.75 + Math.min(0.5, bub)); const sh = 0.90 + 0.10 * b3smooth01(B3_GLF, B3_GLF + 0.5, y); o.r = c.r * sh; o.g = c.g * sh; o.b = c.b * sh;
  }, true);
  const mat = b3milkMat(THREE, lum), body = b3bgMesh(THREE, wall, mat); body.castShadow = false; body.userData.noBatch = true; g.add(body);
  /* the surface: the last turn of the blender, froth and bubbles gathered at the glass */
  const R1 = b3glR(F, H) - 0.012, top = b3bgMesh(THREE, b3windGeo(THREE, lite ? 26 : 40, AZ, (u, a, o) => {
    const r = Math.max(0.0005, u * R1), x = Math.cos(a) * r, z = Math.sin(a) * r, sw = Math.sin(a * 2 - r * 15 + 0.6 * b3vnoise(x * 4, 1, z * 4, 405)), k = b3smooth01(0, 0.2, u) * (1 - b3smooth01(0.78, 0.98, u)), bub = Math.max(0, 0.36 - b3cell3(x * 15, 3, z * 15, 403)) * 2.4 * b3smooth01(0.35, 0.95, u);
    o.x = x; o.z = z; o.y = u === 1 ? -0.03 : b3shakeTopY(x, z) + 0.010 * sw * k + 0.008 * bub; c.copy(a0).lerp(b0, look.k * 0.9 * b3smooth01(0.1, 0.9, sw) * k).lerp(foam, 0.18 + 0.30 * b3smooth01(0.6, 1, u) + Math.min(0.35, bub * 0.6)); const e = 1 - 0.12 * b3smooth01(0.9, 1, u); o.r = c.r * e; o.g = c.g * e; o.b = c.b * e;
  }, true), b3milkMat(THREE, lum)); top.userData.noBatch = true; g.add(top);
  /* fruit, cookie, seeds: caught between the shake and the glass */
  if (look.bits){ const q = look.bits, L = [], n = lite ? Math.round(q[1] * 0.7) : q[1]; for (let i = 0; i < n; i++){ const a = i * 2.399963 + sd, y = B3_GLF + 0.08 + (F - B3_GLF - 0.12) * b3rand(i * 3.1 + sd), r = b3glR(y, H) - 0.013, d = new THREE.Vector3(Math.cos(a), 0.05, Math.sin(a)).normalize(); L.push({ p:new THREE.Vector3(d.x * r, y, d.z * r), n:d, yaw:b3rand(i) * 6, s:q[2] * (0.6 + 0.9 * b3rand(i * 5.3)) }); }
    for (let i = 0; i < n * 0.3; i++){ const a = i * 2.399963, r = Math.sqrt((i + 0.5) / (n * 0.3)) * R1 * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r; L.push({ p:new THREE.Vector3(x, F + b3shakeTopY(x, z) + 0.004, z), n:new THREE.Vector3(0, 1, 0), yaw:i, s:q[2] * (0.6 + 0.9 * b3rand(i * 7.3)) }); }
    const m = b3inst(THREE, g, b3sharedGeo("milk-bit" + q[3], () => { const s = new THREE.IcosahedronGeometry(1, 1); s.scale(1.1, q[3] * 0.45, 0.85); return b3rough(s, 0.22, 2.2, 7); }), b3bgMat("milk-bit", () => b3phys(THREE, 0xffffff, 0.5, { clearcoat:0.2 })), L, { cols:q[0], shadow:false }); m.userData.rest = m.instanceMatrix.array.slice(); g.userData.bits = m; }
  top.position.y = F; const jm = b3phys(THREE, look.a, 0.34, { clearcoat:0.5, clearcoatRoughness:0.2, envMapIntensity:0.6 }); b3jet(THREE, g, jm).renderOrder = 2;
  Object.assign(g.userData, { body, top, H, F, mode:b3shakeMode || "pour" });
}
function b3shakeSeed(n){ let s = 0; for (const c of String(n)) s = (s * 31 + c.charCodeAt(0)) % 997; return s + 410; }
/* the surface of the shake seen from its own level: slightly domed, climbing the glass at the edge */
function b3shakeTopY(x, z){ const q = (x * x + z * z) / 0.30; return 0.026 * Math.max(0, 1 - q) + 0.016 * b3smooth01(0.86, 1.08, q); }
/* pour: from the jug into the empty glass. rise: another flavour comes up from below. grow: another glass, the level goes with it */
let b3shakeMode = "pour", b3shakeFrom = 0;
function b3shakeFlow(g, t, u){
  const D = g.userData, lo = B3_GLF + 0.012, jet = D.jet, mode = D.mode; let y = D.F, wob = 0;
  if (u < 1){
    if (mode === "grow"){ const k = b3smooth01(0, 0.50, t); y = D.from + (D.F - D.from) * k; }
    else { const k = Math.max(0, Math.min(1, (t - (mode === "pour" ? 0.14 : 0)) / (mode === "pour" ? 1.32 : 0.95))), e = mode === "pour" ? k * (1.35 - 0.35 * k * k) / 1 : b3smooth01(0, 1, k); y = lo + (D.F - lo) * Math.min(1, e); wob = (mode === "pour" ? 0.012 : 0.040) * (1 - k * k); }
  }
  D.body.material.userData.level.value.set(u >= 1 ? 99 : y + 0.014, wob); if (mode === "rise" && u < 1) D.body.scale.set(1.006, 1, 1.006); else D.body.scale.set(1, 1, 1);
  const r = b3glR(Math.max(lo + 0.03, y), D.H) / b3glR(D.F, D.H), wave = u >= 1 ? 0 : Math.exp(-3 * Math.max(0, t - 1.4)); D.top.visible = y > lo + 0.02; D.top.position.y = y; D.top.scale.set(r, u >= 1 ? 1 : 1 + (mode === "grow" ? 0 : 0.45 * wave * Math.sin(t * 21)), r); D.top.rotation.y = u >= 1 ? 0 : mode === "grow" ? 0 : 3.2 * Math.pow(1 - u, 2);
  const m = D.bits; if (m){ const rest = m.userData.rest, A = m.instanceMatrix.array; if (u >= 1) A.set(rest); else for (let i = 0; i < m.count; i++){ const on = rest[i * 16 + 13] < y - 0.02; for (let k = 0; k < 16; k++) A[i * 16 + k] = on || k > 11 ? rest[i * 16 + k] : 0; } m.instanceMatrix.needsUpdate = true; }
  /* the stream: thick, a little uneven, drawing a slow circle where it lands */
  const pour = mode === "pour" && u < 1 && t < 1.50; jet.visible = pour; if (pour){ const top = D.H + 1.25, head = top - (top - y) * Math.min(1, t / 0.16), tail = top - (top - y) * b3smooth01(1.30, 1.50, t), a = t * 7; jet.position.set(Math.cos(a) * 0.09, head, Math.sin(a) * 0.09); const w = 2.3 + 0.3 * Math.sin(t * 31); jet.scale.set(w, Math.max(0.01, tail - head), w); }
}

/* ---------- whipped cream ----------
   One rope from a star nozzle, laid in rings that climb to a point. */
const B3_CR = { R:0.40, H:0.50, W:0.185, N:3.35 };
function b3creamAt(u, V, k){ const a = u * Math.PI * 2 * B3_CR.N + 0.4, q = Math.pow(1 - u, 0.82), r = B3_CR.R * q; return V.set(Math.cos(a) * r * k, (0.085 + B3_CR.H * Math.pow(u, 1.12)) * k, Math.sin(a) * r * k); }
function b3creamGeo(THREE){
  return b3sharedGeo("sk-cream", () => {
    const NU = b3lite() ? 170 : 300, RG = b3lite() ? 24 : 40, pos = [], col = [], idx = [], P = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= NU; i++){
      const u = i / NU, end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 0.035 - u) / 0.035, 2))), w = B3_CR.W * (1 - 0.62 * Math.pow(u, 1.5)) * end * (1 - Math.pow(Math.max(0, u - 0.90) / 0.10, 1.5) * 0.96) + 0.002; b3creamAt(u, P, 1); b3creamAt(Math.min(1, u + 0.004), A, 1); T.subVectors(A, P); if (T.lengthSq() < 1e-10) T.set(0.3, 1, 0.1); T.normalize().lerp(Y, b3smooth01(0.90, 1, u) * 0.7).normalize(); S.crossVectors(T, Y); if (S.lengthSq() < 0.001) S.set(1, 0, 0); S.normalize(); N.crossVectors(S, T);
      for (let j = 0; j < RG; j++){ const b = j / RG * Math.PI * 2, tw = b + u * 9, star = Math.pow(Math.abs(Math.cos(tw * 3)), 0.8), rr = w * (0.74 + 0.32 * star + 0.020 * b3vnoise(u * 60, Math.cos(b) * 2, Math.sin(b) * 2, 421)), c = Math.cos(b) * rr, s = Math.sin(b) * rr * 0.86; pos.push(P.x + S.x * c + N.x * s, P.y + S.y * c + N.y * s, P.z + S.z * c + N.z * s);
        const sh = (0.80 + 0.20 * star) * (0.86 + 0.14 * b3smooth01(-1, 0.3, Math.sin(b))); col.push(sh, sh * (0.955 + 0.045 * sh), sh * (0.88 + 0.12 * sh)); if (i < NU){ const j2 = (j + 1) % RG, p = i * RG; idx.push(p + j, p + j2, p + RG + j, p + j2, p + RG + j2, p + RG + j); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
const b3creamMat = THREE => b3bgMat("sk-cream", () => b3surface(THREE, new THREE.MeshPhysicalMaterial({ color:0xfffaf0, vertexColors:true, roughness:0.50, envMapIntensity:0.62, clearcoat:0.12, clearcoatRoughness:0.4 }), "soft", { size:3, bump:0.35, shade:0.05, glow:0.20, thru:0.34 }));
/* where the cream sits: on the shake, or smaller on a scoop */
function b3shakeCreamK(){ return B.extras.includes("Extra scoop") ? { k:0.74, y:0.50 } : { k:1.08, y:-0.015 }; }
function b3shakeCream(THREE, g){
  const q = b3shakeCreamK(), i = new THREE.Group(), m = b3bgMesh(THREE, b3creamGeo(THREE).clone(), b3creamMat(THREE)); m.userData.noBatch = true; i.add(m);
  i.add(b3bgMesh(THREE, b3sharedGeo("sk-core", () => { const c = new THREE.ConeGeometry(0.42, 0.50, 28, 3); c.translate(0, 0.27, 0); return b3tint(THREE, c, (x, y, z, o) => o.setRGB(0.80, 0.76, 0.70)); }), b3creamMat(THREE)));
  i.scale.setScalar(q.k); i.position.y = q.y; g.add(i);
  const nz = b3T(THREE, b3sharedGeo("sk-nozzle", () => b3lathe(THREE, [[0.055, 0], [0.075, 0.02], [0.13, 0.30], [0.15, 0.31], [0.15, 0.36], [0.12, 0.37]], 30, 40, false)), b3bgMat("sk-nozzle", () => new THREE.MeshPhysicalMaterial({ color:0xcfcac2, metalness:0.95, roughness:0.2, side:THREE.DoubleSide }))); nz.userData.outline = true; nz.userData.noBatch = true; nz.visible = false; i.add(nz); Object.assign(g.userData, { rope:m, nz, core:i.children[1] });
}
function b3shakePipe(g, t, u){
  const D = g.userData, k = Math.max(0, Math.min(1, t / 1.45)), e = 1 - Math.pow(1 - k, 1.25), V = b3shakePipe.V || (b3shakePipe.V = new window.THREE.Vector3()); D.rope.geometry.setDrawRange(0, u >= 1 ? Infinity : Math.floor(D.rope.geometry.index.count * e / 3) * 3); D.core.visible = u >= 1 || e > 0.55; D.nz.visible = u < 1; if (u >= 1) return;
  b3creamAt(e, V, 1); const up = b3smooth01(1.45, 1.7, t); D.nz.position.set(V.x, V.y + B3_CR.W * (1 - 0.6 * e) * 0.75 + 1.4 * up, V.z);
}

/* ---------- what is on top ---------- */
const b3shakeMaps = {};
/* measured once for each way the top can look: bare, cream, scoop, scoop with cream */
function b3shakeMap(THREE){
  const cr = B.toppings.includes("Whipped cream"), sc = B.extras.includes("Extra scoop"), key = (cr ? "c" : "") + (sc ? "s" : ""); if (b3shakeMaps[key]) return b3shakeMaps[key];
  const g = new THREE.Group(), R = B3_GLR - 0.03, disc = b3windGeo(THREE, 14, 40, (u, a, o) => { const r = Math.max(0.001, u * R); o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = b3shakeTopY(o.x, o.z); }, true); g.add(new THREE.Mesh(disc, b3creamMat(THREE)));
  if (sc) b3shakeScoop(THREE, g); if (cr){ const q = b3shakeCreamK(), m = new THREE.Mesh(b3creamGeo(THREE), b3creamMat(THREE)), core = new THREE.Mesh(b3sharedGeo("sk-core2", () => { const c = new THREE.ConeGeometry(0.42, 0.50, 28, 1); c.translate(0, 0.27, 0); return c; }), b3creamMat(THREE)); [m, core].forEach(o => { o.scale.setScalar(q.k); o.position.y = q.y; g.add(o); }); }
  const M = b3shakeMaps[key] = b3heightMap(THREE, g, -0.74, 0.74, -0.74, 0.74, b3lite() ? 84 : 120); disc.dispose(); M.tops = sc && !cr ? [{ x:0, y:0.26 + 0.335 * 0.92, z:0, s:0.92 }] : cr ? [{ x:0, y:(sc ? 0.62 : 0.10) + 0.335 * 0.72, z:0, s:0.72 }] : [{ x:0, y:-0.55 + 0.335 * 1.06, z:0, s:1.06 }]; M.r = 0.545; return M;
}
function b3shakeScoop(THREE, g){
  const geo = b3scoopGeo(THREE, 3.7, "Vanilla", true), m = new THREE.Mesh(geo, b3scoopMat(THREE, "Vanilla")); m.castShadow = m.receiveShadow = true; m.userData.noBatch = true; m.scale.setScalar(0.92); m.position.y = 0.26 - B3_SC0 * 0.92; g.add(m); b3addChips(THREE, m, "Vanilla", 3.7);
}
const b3shakePick = k => (a, b) => { const w = b * 6.283, r = Math.sqrt(a) * k; return [Math.cos(w) * r, Math.sin(w) * r]; };
function b3shakeStrew(THREE, n, o){ return b3scatter(THREE, b3shakeMap(THREE), b3lite() ? Math.round(n * 0.75) : n, Object.assign({ pick:b3shakePick(0.52), steep:0.34 }, o)); }
const B3_SK_EXTRA = {
  "Dry fruits":(T, g) => { const v = o => b3bgMat("sk-nut", () => new T.MeshPhysicalMaterial({ vertexColors:true, roughness:0.55, envMapIntensity:0.6, side:T.DoubleSide })); b3inst(T, g, b3foodGeo(T, "cashew"), v(), b3shakeStrew(T, 9, { seed:3, r:0.050, tilt:0.5, s0:0.75 }), {}); b3inst(T, g, b3foodGeo(T, "almond"), v(), b3shakeStrew(T, 18, { seed:7, r:0.040, tilt:0.6, s0:0.65 }), {}); b3inst(T, g, b3foodGeo(T, "pista"), v(), b3shakeStrew(T, 22, { seed:11, r:0.026, tilt:0.5, s0:0.6 }), {});
    b3inst(T, g, b3sharedGeo("sk-raisin", () => { const q = new T.SphereGeometry(0.034, 14, 10); q.scale(1.3, 0.7, 0.85); q.translate(0, 0.018, 0); return b3rough(q, 0.010, 42, 3); }), b3bgMat("sk-raisin", () => b3phys(T, 0x4a1f14, 0.36, { clearcoat:0.4 })), b3shakeStrew(T, 9, { seed:15, r:0.036, tilt:0.5 }), {}); },
  "Oreo crumble":(T, g) => { const v = b3bgMat("sk-oreo", () => new T.MeshPhysicalMaterial({ vertexColors:true, roughness:0.7, envMapIntensity:0.6 })); b3inst(T, g, b3foodGeo(T, "oreo4"), v, b3shakeStrew(T, 6, { seed:21, r:0.080, tilt:1.0, s0:0.6 }), {}); b3inst(T, g, b3foodGeo(T, "crumb"), b3dryMat(T), b3shakeStrew(T, 110, { seed:23, tilt:0.8, s0:0.35, s1:0.8 }), { cols:[0x2f241f, 0x3c2d26, 0x231b17, 0xefe4d0], shadow:false }); },
  "Protein boost":(T, g) => { b3inst(T, g, b3flakeGeo(T, "dust", 0.0085, 0.004, 0.004), b3dryMat(T), b3shakeStrew(T, 190, { seed:31, tilt:0.6, s0:0.7, s1:1 }), { cols:[0xd9bf8a, 0xc6a468, 0xeadab0], shadow:false }); b3inst(T, g, b3sharedGeo("sk-oat", () => { const s = new T.SphereGeometry(1, 10, 7); s.scale(0.026, 0.008, 0.040); s.translate(0, 0.008, 0); return b3rough(s, 0.004, 40, 5); }), b3dryMat(T), b3shakeStrew(T, 34, { seed:33, r:0.022, tilt:0.7 }), { cols:[0xe9cf9c, 0xd9b676, 0xc99f5c] }); },
  "Tender coconut bits":(T, g) => b3inst(T, g, b3sharedGeo("sk-coco", () => { const q = new T.BoxGeometry(0.17, 0.014, 0.052, 8, 2, 3), p = q.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i); p.setY(i, p.getY(i) + 0.030 - 2.2 * x * x); p.setZ(i, p.getZ(i) * (1 - 12 * x * x)); } return b3rough(q, 0.004, 26, 9); }), b3bgMat("sk-coco", () => b3surface(T, b3phys(T, 0xfffdf6, 0.28, { clearcoat:0.6, clearcoatRoughness:0.2 }), "soft", { size:4, bump:0.4, glow:0.14, thru:0.5 })), b3shakeStrew(T, 26, { seed:41, r:0.044, tilt:0.5, s0:0.75, s1:0.4 }), {})
};
/* sauce: over the cream in loops, and down between the shake and the glass in uneven runs */
function b3shakeSauce(THREE, g){
  const mat = b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(THREE)), map = b3shakeMap(THREE), runs = [], V = (x, y, z) => new THREE.Vector3(x, y, z), n = 9; b3mapDrizzle(THREE, g, map, mat, { rx:0.44, rz:0.44, turns:4.5, seed:0.8, w:0.024, h:0.022 });
  for (let k = 0; k < n; k++){ const a0 = (k + 0.5 * b3rand(k * 3.3)) / n * 6.283, len = 0.30 + 0.85 * Math.pow(b3rand(k * 5.1 + 2), 1.3), p = [], q = []; for (let i = 0; i <= 26; i++){ const u = i / 26, d = 0.035 + u * len, a = a0 + 0.10 * Math.sin(u * 3.1 + k) * u, r = b3glDeep(d) - 0.007; p.push(V(Math.cos(a) * r, B3_GLD - d, Math.sin(a) * r)); q.push(V(Math.cos(a), 0, Math.sin(a))); } runs.push({ p, n:q, w:u => 1.25 - 0.60 * b3smooth01(0.05, 0.7, u) + 0.65 * Math.exp(-Math.pow((u - 0.94) / 0.06, 2)) + 0.10 * Math.sin(u * 17 + k) }); }
  const m = b3strand(THREE, runs, mat, { w:0.040, h:0.010, together:true }); m.userData.noBatch = true; m.castShadow = false; g.add(m);
}
/* cold glass on a warm day */
function b3shakeDew(THREE, g){
  const H = b3gl().H, L = [], n = b3lite() ? 60 : 130; for (let i = 0; i < n; i++){ const y = 0.24 + (H - 0.62) * b3rand(i * 2.7 + 1), a = i * 2.399963, r = b3glDeep(H - y) + 0.030 - 0.006 * y / H, k = 1 + 0.030 * Math.pow(Math.abs(Math.cos(a * 5)), 0.7) * b3smooth01(0.13, 0.24, y) * (1 - b3smooth01(H * 0.44, H * 0.58, y)), d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); L.push({ p:new THREE.Vector3(d.x * r * k, y, d.z * r * k), n:d, s:0.35 + 1.1 * Math.pow(b3rand(i * 4.3), 2.6) }); }
  const m = b3inst(THREE, g, b3sharedGeo("sk-drop", () => { const q = new THREE.SphereGeometry(0.021, 10, 7); q.scale(1, 0.5, 1.18); return q; }), b3glassMat(THREE, 0.10, 0.62), L, { shadow:false }); m.renderOrder = 7; m.receiveShadow = false; m.userData.outline = true; m.userData.rest = m.instanceMatrix.array.slice();
}
function b3shakeStraw(THREE, g){
  const c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#fbf3e2"; x.fillRect(0, 0, 64, 256); x.fillStyle = "#ee8a16"; for (let i = -2; i < 9; i++){ x.beginPath(); x.moveTo(0, i * 32); x.lineTo(64, i * 32 + 32); x.lineTo(64, i * 32 + 48); x.lineTo(0, i * 32 + 16); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); t.anisotropy = 4;
  const L = 2.05, o = b3T(THREE, b3sharedGeo("sk-straw", () => { const q = new THREE.CylinderGeometry(0.052, 0.052, L, 26, 1, true); q.translate(0, L / 2, 0); return q; }), new THREE.MeshPhysicalMaterial({ map:t, roughness:0.62, side:THREE.DoubleSide, envMapIntensity:0.5 })), r = b3T(THREE, b3sharedGeo("sk-strawrim", () => { const q = new THREE.TorusGeometry(0.050, 0.006, 6, 26); q.rotateX(Math.PI / 2); q.translate(0, L, 0); return q; }), new THREE.MeshStandardMaterial({ color:0xf6ead2, roughness:0.8 }));
  g.add(o); g.add(r); g.position.set(0.20, -0.62, -0.22); g.rotation.set(-0.12, 0, -0.17);
}

/* ---------- the plan ---------- */
function b3shakePlan(){
  const L = []; if (!b3.fillOn) return L; const F = b3glFill(), has = n => B.extras.includes(n), cr = B.toppings.includes("Whipped cream"), on = (cr ? "c" : "") + (has("Extra scoop") ? "s" : ""), rain = (g, t) => b3mvRain(window.THREE, g, t, { spread:0.55, T:0.36, high:1.1, end:1.05 });
  L.push({ id:"milk", key:"milk:" + B.base + ":" + B.size, y:0, solo:true, dur:1.75, gap:1.30, outDur:1.0, make:b3shakeMilk, move:b3shakeFlow, out:() => {} });
  L.push({ id:"dew", key:"dew:" + B.size, y:0, solo:true, dur:1.6, gap:0.05, make:b3shakeDew, move:(g, t, u) => { const m = g.children[0], rest = m.userData.rest, A = m.instanceMatrix.array; for (let i = 0; i < m.count; i++){ const k = u >= 1 ? 1 : b3smooth01(0, 0.35, u - 0.65 * b3rand(i * 1.9)); for (let q = 0; q < 16; q++) A[i * 16 + q] = q < 11 ? rest[i * 16 + q] * k : rest[i * 16 + q]; } m.instanceMatrix.needsUpdate = true; } });
  if (has("Extra scoop")) L.push({ id:"scoop", key:"scoop", y:F, solo:true, dur:0.75, gap:0.50, make:b3shakeScoop, move:(g, t, u) => { b3mvDrop(g, u >= 1 ? 9 : t, 1.5, 0.34, 0); const d = t - 0.34, q = u >= 1 || d < 0 ? 0 : 0.14 * Math.exp(-8 * d) * Math.cos(17 * d); g.scale.set(1 + q * 0.4, 1 - q, 1 + q * 0.4); if (u < 1 && d > 0) g.position.y = -0.05 * Math.exp(-6 * d) * Math.cos(12 * d); } });
  if (cr) L.push({ id:"cream", key:"cream:" + has("Extra scoop"), topping:"Whipped cream", y:F, solo:true, dur:1.70, gap:1.30, make:b3shakeCream, move:b3shakePipe, out:(g, u) => { g.scale.setScalar(Math.max(0.01, 1 - u * u)); } });
  if (B.sauce) L.push({ id:"sauce", key:"sauce:" + B.sauce + on, y:F, solo:true, dur:1.45, gap:0.95, make:b3shakeSauce, move:(g, t, u) => b3mvFlow(g, u >= 1 ? 9 : t, 1.4, g.userData.path) });
  B3_EXTRAS.shake.filter(n => has(n) && B3_SK_EXTRA[n]).forEach(n => L.push({ id:n, key:n + on, y:F + (B.sauce ? 0.010 : 0), dur:1.05, gap:0.42, make:(T, g) => B3_SK_EXTRA[n](T, g), move:rain }));
  b3dessertTops(L, "shake", F + (B.sauce ? 0.010 : 0), on, b3shakeMap, { pick:b3shakePick(0.52) });
  if (B.prefs.includes("Paper straw")) L.push({ id:"straw", key:"straw", y:F, solo:true, dur:0.62, gap:0.3, make:(T, g) => { const i = new T.Group(); b3shakeStraw(T, i); g.add(i); }, move:(g, t, u) => { const k = u >= 1 ? 0 : 1 - B3_EASE.outBack(Math.min(1, t / 0.5)); g.position.set(0.17 * k * 1.3, 1.3 * k, -0.13 * k * 1.3); } });
  return L;
}
B3_DISH.shake = {
  shade:() => [0.70, 0.70],
  baseKey:() => "glass:" + (B3_GL[B.size] ? B.size : "Full"),
  base:b3shakeGlass,
  plan:b3shakePlan,
  warm(THREE, g){ const L = [0, 1, 2].map(() => { const q = new THREE.Group(); g.add(q); return q; }); b3shakeGlass(THREE, g); b3shakeMilk(THREE, L[0]); b3shakeCream(THREE, L[1]); b3shakeDew(THREE, L[2]); g.traverse(o => { o.visible = true; }); },
  wait(P){ const S = P.d, m = S.milk; b3shakeMode = !m ? "pour" : m.size !== B.size ? "grow" : "rise"; b3shakeFrom = m ? m.F : 0; return 0; },
  synced(THREE, P, how){
    const S = P.d, m = P.list.find(p => p.id === "milk" && !p.leave), same = m && S.milk && S.milk.size === B.size;
    if (m && m.t !== null){ m.i.userData.mode = b3shakeMode; m.i.userData.from = b3shakeFrom; }
    /* an old filling cannot stand in a glass of another size */
    P.list = P.list.filter(p => { if (p.leave && (p.id === "dew" || p.id === "milk" && !same)){ b3prepDrop(p); return false; } return true; });
    if (how && b3shakeMode !== "pour" && m && m.t !== null){ const cut = b3shakeMode === "grow" ? 1.1 : 0.7; P.list.forEach(p => { if (p !== m && !p.leave && p.t !== null) p.t = Math.min(0, p.t + cut); }); }
    S.milk = b3.fillOn ? { size:B.size, F:b3glFill() } : null; b3shakeMode = "pour";
  },
  /* from the foot of the glass, up past the runs of sauce, to look down on the cream */
  show:{ dur:4.8, turn:u => Math.PI * 2 * b3smooth01(0, 1, u), cam:(u, H, bell) => { const a = bell(0, 0.20, 0.28, 0.60), b = bell(0.42, 0.66, 0.76, 1); return { y:H * (-0.16 * a + 0.24 * b), dist:1 - 0.30 * a - 0.36 * b, rx:-0.20 * a + 0.26 * b }; } }
};
