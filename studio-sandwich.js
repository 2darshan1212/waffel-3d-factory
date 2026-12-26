/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the sandwich
   Two slices on a board. A knife spreads the sauce on the bread, the vegetables are laid one by one,
   then cheese, then paneer, then the rest of the sauce, and the top slice comes down. Grilled if asked.
   Something that belongs lower down is never pushed through the layers above it: those are lifted
   aside as one pile, the new piece goes in on what is really underneath, and the pile is set back.
   Loaded by studio-prep.js when the sandwich is first opened.
   ============================================================ */

/* ---------- bread ---------- */
const B3_BREAD = {
  White:     { face:[[0, 0xfaeccb], [0.42, 0xf3d8a0], [0.72, 0xdba25a], [1, 0xa8662b]], crust:[[0, 0xe2aa5e], [0.45, 0xbf7a33], [1, 0x7c4316]] },
  Brown:     { face:[[0, 0xdfbd8c], [0.42, 0xcb9c62], [0.72, 0xa36a35], [1, 0x6f4119]], crust:[[0, 0xb0743a], [0.45, 0x844d20], [1, 0x4d290e]] },
  Multigrain:{ face:[[0, 0xe6cba0], [0.42, 0xd1aa72], [0.72, 0xa97540], [1, 0x74461e]], crust:[[0, 0xb67c40], [0.45, 0x8c5626], [1, 0x552f12]] }
};
const B3_SL = 0.175;   /* how thick a slice is */
/* the outline of a slice from a tin loaf: straight sides, a crown that rose over the edge */
function b3breadR(a){
  const c = Math.cos(a), s = Math.sin(a), top = b3smooth01(0.05, 0.75, -s), n = 9 - 5.4 * top, r = (0.80 + 0.035 * top) / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n);
  return r * (1 - 0.040 * Math.exp(-Math.pow((s + 0.42) / 0.10, 2)) * b3smooth01(0.6, 0.9, Math.abs(c)) + 0.006 * Math.sin(a * 5 + 1) + 0.004 * Math.sin(a * 11));
}
function b3breadGeo(THREE, kind, part){
  return b3sharedGeo("sw-bread-" + kind + part, () => {
    const L = B3_BREAD[kind], ramp = b3ramp(THREE, part === "side" ? L.crust : L.face), T = B3_SL, sd = part === "bottom" ? 7 : 0;
    if (part === "side") return b3windGeo(THREE, 16, 150, (u, a, o) => {
      const f = u * Math.PI, bulge = 0.030 * Math.pow(Math.sin(f), 0.6), R = b3breadR(a) - 0.022 + bulge, y = T * (0.5 + 0.5 * Math.cos(f)), x = Math.cos(a) * R, z = Math.sin(a) * R, n = b3vnoise(x * 3, y * 7, z * 3, 201);
      o.x = x; o.y = y + 0.002 * n; o.z = z; ramp(Math.max(0, Math.min(1, 0.40 + 0.34 * n + 0.30 * b3smooth01(-0.2, -0.8, z) + 0.20 * b3vnoise(x * 12, y * 12, z * 12, 203) - 0.35 * Math.pow(Math.abs(Math.cos(f)), 6))), o);
    });
    /* the cut face: open crumb, dished a little, toasted unevenly and darkest near the crust */
    const top = part === "top";
    return b3windGeo(THREE, 40, 150, (u, a, o) => {
      const v = top ? u : 1 - u, r = Math.max(0.0005, v * (b3breadR(a) - 0.020)), x = Math.cos(a) * r, z = Math.sin(a) * r, c1 = b3cell3(x * 13, sd, z * 13, 205), c2 = b3cell3(x * 27, sd, z * 27, 207), n = b3vnoise(x * 2.4 + sd, 1, z * 2.4, 209), pit = Math.max(0, 0.34 - c1) * 0.075 + Math.max(0, 0.30 - c2) * 0.035, flat = 1 - b3smooth01(0.90, 1, v);
      o.x = x; o.z = z; o.y = top ? T - pit * flat - 0.006 * (1 - v * v) * flat : pit * flat; ramp(Math.max(0, Math.min(1, 0.20 + 0.30 * n + 0.10 * b3vnoise(x * 9, sd, z * 9, 211) + 0.52 * b3smooth01(0.72, 1, v) + (c1 < 0.30 ? -0.16 : 0.03))), o);
    });
  });
}
function b3breadSlice(THREE, g, kind, lid){
  g.add(b3bgMesh(THREE, b3breadGeo(THREE, kind, "side"), b3crustMat(THREE))); ["top", "bottom"].forEach(p => g.add(b3bgMesh(THREE, b3breadGeo(THREE, kind, p), b3crumbMat(THREE))));
  if (kind === "Multigrain"){   /* oats and seeds pressed into the crust and the crumb */
    const L = [], S = []; for (let i = 0; i < 74; i++){ const a = b3rand(i * 1.7) * 6.283, R = b3breadR(a) + 0.006, y = B3_SL * (0.12 + 0.76 * b3rand(i * 3.3)), n = new THREE.Vector3(Math.cos(a), 0.1, Math.sin(a)).normalize(); (i % 3 ? L : S).push({ p:new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R), n, yaw:b3rand(i) * 6, tilt:0.1, s:0.8 + 0.5 * b3rand(i * 5) }); }
    for (let i = 0; i < 46; i++){ const a = b3rand(i * 2.3 + 1) * 6.283, r = Math.sqrt(b3rand(i * 4.1)) * 0.70; (i % 3 ? S : L).push({ p:new THREE.Vector3(Math.cos(a) * r, B3_SL - 0.004, Math.sin(a) * r), n:new THREE.Vector3(0, 1, 0), yaw:i, tilt:0.2, s:0.7 + 0.4 * b3rand(i) }); }
    b3inst(THREE, g, b3sharedGeo("sw-oat", () => { const s = new THREE.SphereGeometry(1, 8, 6); s.scale(0.020, 0.006, 0.034); return s; }), b3bgMat("oat", () => b3phys(THREE, 0xffffff, 0.7)), L, { cols:[0xe9cf9c, 0xd9b676, 0xf0dcb4], embed:0.002, shadow:false });
    b3inst(THREE, g, b3sharedGeo("sw-seed", () => { const s = new THREE.SphereGeometry(1, 7, 5); s.scale(0.011, 0.007, 0.019); return s; }), b3bgMat("oat", () => b3phys(THREE, 0xffffff, 0.7)), S, { cols:[0x5a3a1c, 0x3c2a1a, 0xc79a58, 0x6d5430], embed:0.001, shadow:false });
  }
  if (lid) b3grillMarks(THREE, g);
}
/* bars burnt in by the grill: dark at the middle, brown at the lip, broken where the bread is hollow */
let b3markTex = null;
function b3grillMarks(THREE, g){
  if (!b3markTex){
    const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const u = i / N, v = j / N, w = 0.012 * b3vnoise(u * 5, v * 5, 1, 213), q = ((u + v) * 0.7071 * 5.4 + w * 6) % 1, d = Math.abs(q - 0.5), n = b3vnoise(u * 34, v * 34, 2, 215), m = b3vnoise(u * 7, v * 7, 3, 217), al = b3smooth01(0.205, 0.10, d + 0.045 * n) * Math.max(0, 0.92 - 0.55 * Math.max(0, m) - 0.28 * Math.max(0, n)), k = (j * N + i) * 4, dk = b3smooth01(0.17, 0.03, d); im.data[k] = 104 - 58 * dk; im.data[k + 1] = 56 - 34 * dk; im.data[k + 2] = 24 - 14 * dk; im.data[k + 3] = 235 * al; }
    x.putImageData(im, 0, 0); b3markTex = new THREE.CanvasTexture(c); b3markTex.colorSpace = THREE.SRGBColorSpace; b3markTex.anisotropy = 8;
  }
  const geo = b3sharedGeo("sw-marks", () => { const q = b3breadGeo(THREE, "White", "top").clone(), p = q.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++){ uv[i * 2] = p.getX(i) / 1.76 + 0.5; uv[i * 2 + 1] = p.getZ(i) / 1.76 + 0.5; p.setY(i, p.getY(i) + 0.0022); } q.deleteAttribute("color"); q.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return q; });
  const m = b3bgMesh(THREE, geo, new THREE.MeshPhysicalMaterial({ map:b3markTex, transparent:true, opacity:0, roughness:0.7, envMapIntensity:0.3, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 })); m.castShadow = false; m.userData.noBatch = true; m.visible = false; g.add(m); g.userData.marks = m;
}

/* ---------- spread ----------
   One sheet of sauce, ridged by the knife. Its triangles follow the strokes, so it goes on as the knife moves. */
const B3_KNIFE = { rows:4 };
function b3spreadPath(k){ const n = B3_KNIFE.rows, r = Math.min(n - 1e-4, Math.max(0, k * n)), i = Math.floor(r), f = r - i, z = -0.70 + (i + 0.5 + 0.35 * (f - 0.5)) * 1.40 / n; return [(i % 2 ? 1 - 2 * f : 2 * f - 1) * 0.70, z]; }
function b3spreadGeo(THREE){
  return b3sharedGeo("sw-spread", () => {
    const NX = b3lite() ? 54 : 84, NZ = b3lite() ? 49 : 70, pos = [], idx = [], n = B3_KNIFE.rows;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++){
      let u = i / NX * 2 - 1, v = j / NZ * 2 - 1; const m = Math.max(Math.abs(u), Math.abs(v)), a = Math.atan2(v, u), c = Math.cos(a), s = Math.sin(a), R = b3breadR(a), wob = 0.012 + 0.030 * b3vnoise(c * 4, 2, s * 4, 221) + 0.016 * b3vnoise(c * 11, 2, s * 11, 223), r = m * (R + wob), x = c * r, z = s * r;
      const row = (z + 0.70) / 1.40 * n, ridge = 0.010 * Math.pow(Math.abs(Math.sin(row * Math.PI)), 0.5) + 0.005 * b3vnoise(x * 3, 1, z * 16, 225), lip = b3smooth01(0.88, 0.97, m), end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, m - 0.93) / 0.07, 2)));
      pos.push(x, (0.008 + ridge + 0.014 * lip) * end - (m > 0.985 ? 0.016 + 0.035 * Math.max(0, b3vnoise(c * 7, 4, s * 7, 227)) : 0), z);
    }
    for (let r = 0; r < n; r++){ const j0 = Math.floor(r / n * NZ), j1 = Math.floor((r + 1) / n * NZ); for (let q = 0; q < NX; q++){ const i = r % 2 ? NX - 1 - q : q; for (let j = j0; j < j1; j++){ const p = j * (NX + 1) + i; idx.push(p, p + NX + 1, p + 1, p + 1, p + NX + 1, p + NX + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
function b3butterKnife(THREE){
  const g = new THREE.Group(), steel = b3bgMat("knife", () => new THREE.MeshPhysicalMaterial({ color:0xd8d4cc, metalness:0.95, roughness:0.18, envMapIntensity:1 })), wood = b3bgMat("knife-wood", () => b3phys(THREE, 0x6b3a1c, 0.45, { clearcoat:0.4 }));
  const s = new THREE.Shape(); s.moveTo(0, -0.045); s.lineTo(0.50, -0.075); s.quadraticCurveTo(0.74, -0.06, 0.74, 0.03); s.quadraticCurveTo(0.60, 0.075, 0, 0.045); s.closePath();
  const b = b3T(THREE, b3sharedGeo("sw-blade", () => { const q = new THREE.ExtrudeGeometry(s, { depth:0.012, bevelEnabled:true, bevelSize:0.005, bevelThickness:0.004, bevelSegments:2, curveSegments:14 }); q.rotateX(Math.PI / 2); return q; }), steel); g.add(b);
  const h = b3T(THREE, b3sharedGeo("sw-handle", () => { const q = new THREE.CapsuleGeometry(0.045, 0.52, 6, 14); q.rotateZ(Math.PI / 2); q.scale(1, 0.62, 1); q.translate(-0.32, 0, 0); return q; }), wood); g.add(h);
  if (B.sauce){ const m = b3T(THREE, b3sharedGeo("sw-dollop", () => { const q = new THREE.SphereGeometry(1, 18, 12); q.scale(0.23, 0.040, 0.075); return b3rough(q, 0.012, 9, 7); }), b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(THREE)), 0.44, 0.020, 0.01); g.add(m); g.userData.load = m; }
  g.rotation.order = "YXZ"; g.scale.set(1.28, 1.28, 1.55); g.traverse(o => { o.userData.outline = true; o.raycast = () => {}; }); return g;
}
/* a soft bottle, held upside down, for the sauce on top of the filling */
function b3squeezeBottle(THREE){
  const g = new THREE.Group(), c = new THREE.Color((B3_SAUCE_LOOK[B.sauce] || { color:0xd9a441 }).color), body = new THREE.MeshPhysicalMaterial({ color:c, roughness:0.34, clearcoat:0.5, clearcoatRoughness:0.2, envMapIntensity:0.7 }), cap = b3bgMat("bottle-cap", () => new THREE.MeshPhysicalMaterial({ color:0xf3ece0, roughness:0.42, envMapIntensity:0.6 }));
  const L = (k, p) => b3sharedGeo(k, () => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), 34));
  g.add(b3T(THREE, L("bottle-cap", [[0.010, 0], [0.018, 0.002], [0.026, 0.10], [0.046, 0.20], [0.150, 0.225], [0.162, 0.24], [0.162, 0.30], [0.150, 0.306]]), cap)); g.add(b3T(THREE, L("bottle-body", [[0.145, 0.30], [0.158, 0.34], [0.150, 0.46], [0.142, 0.56], [0.152, 0.68], [0.158, 0.84], [0.140, 0.885], [0, 0.89]]), body));
  g.traverse(o => { o.userData.outline = true; o.raycast = () => {}; }); return g;
}

/* ---------- fillings ---------- */
/* a square slice that softens over the edge of the bread */
function b3swCheese(THREE, g, seed, turn){
  const geo = b3sharedGeo("sw-cheese" + seed, () => {
    const N = b3lite() ? 34 : 54, H = 0.850, TH = 0.016, S = (N + 1) * (N + 1), pos = new Float32Array(S * 6), flat = new Float32Array(S * 6), idx = [], wide = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5));
    for (let sd = 0; sd < 2; sd++) for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      const u = wide(i / N * 2 - 1), v = wide(j / N * 2 - 1), m = Math.max(Math.abs(u), Math.abs(v)), d = Math.hypot(u, v), rn = 1 - 0.09 * Math.pow(Math.max(0, d - 1.02) / 0.394, 1.6), x0 = u * H * rn, z0 = v * H * rn, ca = Math.cos(turn), sa = Math.sin(turn), x = x0 * ca - z0 * sa, z = x0 * sa + z0 * ca, a = Math.atan2(z, x), r = Math.hypot(x, z), c = Math.cos(a), s = Math.sin(a), re = b3breadR(a) - 0.035;
      const e = Math.max(0, 1 - (1 - m) / 0.06), th = (sd ? -1 : 1) * TH * Math.sqrt(Math.max(0, 1 - e * e)) + TH, k = (sd * S + i * (N + 1) + j) * 3, BR = 0.06, q = Math.PI / 2 * BR; let over = Math.max(0, r - re), R, y, nr, ny;
      flat[k] = x; flat[k + 1] = th - 0.12 * over * over; flat[k + 2] = z; over *= 0.62 + 0.62 * b3vnoise(c * 3 + seed, 2, s * 3, 231) + 0.30 * b3vnoise(c * 8, 3 + seed, s * 8, 233); over += 0.02;
      if (r < re){ R = r; y = 0.004 * b3vnoise(x * 6, seed, z * 6, 235); nr = 0; ny = 1; } else if (over < q){ const f = Math.max(0, over) / BR; R = re + BR * Math.sin(f); y = -BR * (1 - Math.cos(f)); nr = Math.sin(f); ny = Math.cos(f); } else { const h = over - q; R = re + BR + 0.02 * h; y = -BR - h; nr = 1; ny = 0.05; }
      pos[k] = c * (R + nr * th); pos[k + 1] = y + ny * th; pos[k + 2] = s * (R + nr * th);
      if (i < N && j < N){ const p = sd * S + i * (N + 1) + j, w = p + N + 1; if (sd) idx.push(p, w, p + 1, w, w + 1, p + 1); else idx.push(p, p + 1, w, w, p + 1, w + 1); }
    }
    const q = new THREE.BufferGeometry(); q.setIndex(idx); q.setAttribute("position", new THREE.BufferAttribute(flat, 3)); q.computeVertexNormals(); const fn = q.attributes.normal.clone(); q.setAttribute("position", new THREE.BufferAttribute(pos, 3)); q.deleteAttribute("normal"); q.computeVertexNormals(); q.morphAttributes.position = [new THREE.BufferAttribute(flat, 3)]; q.morphAttributes.normal = [fn]; return q;
  });
  const m = b3bgMesh(THREE, geo, b3bgMat("cheese", () => b3surface(THREE, b3phys(THREE, 0xf6980f, 0.40, { clearcoat:0.42, clearcoatRoughness:0.30, envMapIntensity:0.60, side:THREE.DoubleSide }), "soft", { size:1.3, bump:0.35, shade:0.10, rough:0.4, glow:0.10, thru:0.22 })));
  m.userData.noBatch = true; m.updateMorphTargets(); m.morphTargetInfluences[0] = 0; g.add(m); g.userData.melt = m;
}
/* anywhere on the slice, a little inside its edge or just peeping over it */
function b3swLoose(out){ return (a, b) => { const w = b * 6.283, r = Math.sqrt(a) * (b3breadR(w) + (out || 0)); return [Math.cos(w) * r, Math.sin(w) * r]; }; }
function b3swStrew(THREE, g, geo, mat, n, y, h, o){
  const L = [], pick = b3swLoose(o.out), R = b3rand; for (let i = 0; i < n; i++){ const p = pick((i * 0.7548776662 + o.seed * 0.31 + 0.1) % 1, (i * 0.56984029 + o.seed * 0.7) % 1); L.push({ p:new THREE.Vector3(p[0], y + h * Math.pow(R(i * 2.7 + o.seed), 1.2), p[1]), n:new THREE.Vector3(R(i) - 0.5, 0.6 + R(i * 3), R(i * 5) - 0.5).normalize(), yaw:R(i * 1.9) * 6.28, tilt:(R(i * 4.3) - 0.5) * (o.tilt || 1), s:(o.s || 1) * (0.8 + 0.4 * R(i * 7.7)), c:Math.floor(R(i * 6.1 + o.seed) * 60) }); }
  return b3inst(THREE, g, geo, mat, L, { cols:o.cols });
}
/* creamy cheese that holds the filling together; its rim bulges out between the slices */
function b3swBinder(THREE, g, H, color, seed){
  g.add(b3bgMesh(THREE, b3sharedGeo("sw-binder" + seed, () => b3windGeo(THREE, 30, 130, (u, a, o) => {
    const c = Math.cos(a), s = Math.sin(a), R = b3breadR(a) - 0.045 + 0.050 * b3vnoise(c * 4, seed, s * 4, 241) + 0.022 * b3vnoise(c * 10, seed, s * 10, 243), f = u < 0.6 ? 0 : (u - 0.6) / 0.4 * Math.PI, r = u < 0.6 ? Math.max(0.0005, u / 0.6 * (R - H * 0.5)) : R - H * 0.5 + H * 0.5 * Math.sin(f), x = c * r, z = s * r;
    o.x = x; o.z = z; o.y = u < 0.6 ? H + 0.020 * b3vnoise(x * 6, seed, z * 6, 245) + 0.010 * b3vnoise(x * 15, seed, z * 15, 247) : H * (0.5 + 0.5 * Math.cos(f)); const k = 0.92 + 0.10 * b3vnoise(x * 5, 1, z * 5, 249); o.r = o.g = o.b = k;
  })), b3bgMat("sw-binder" + color, () => b3surface(THREE, b3phys(THREE, color, 0.34, { vertexColors:true, clearcoat:0.5, clearcoatRoughness:0.22, envMapIntensity:0.6 }), "soft", { size:2.4, bump:0.8, shade:0.14, rough:0.3, glow:0.12, thru:0.18 }))));
}
/* cucumber and pickle: rind, flesh, a wet heart of seeds */
function b3roundSlice(THREE, key, T, crinkle, rind, flesh, heart, seed){
  return b3sharedGeo("sw-round-" + key, () => { const C = h => new THREE.Color(h), cr = C(rind), cf = C(flesh), ch = C(heart), cs = C(seed), c = new THREE.Color();
    return b3windGeo(THREE, 26, 84, (u, a, o) => {
      const f = u * 26, top = f <= 10, bot = f >= 16, q = top ? f / 10 : bot ? (26 - f) / 10 : 1, t = top || bot ? 0 : (f - 10) / 6 * Math.PI, wob = 1 + 0.014 * Math.sin(a * 3 + 1) + crinkle * Math.sin(a * 18), r = (top || bot ? Math.max(0.0005, q) * 0.965 : 0.965 + 0.035 * Math.sin(t)) * wob, w = crinkle ? 0.007 * Math.sin(Math.cos(a) * r * 26) : 0;
      const three = 0.10 * Math.cos(a * 3 + 0.5), lobe = b3smooth01(0.62 + three, 0.54 + three, q), sd = Math.exp(-Math.pow((q - 0.40 - three * 0.6) / 0.09, 2)) * Math.pow(Math.max(0, Math.sin(a * 10.5)), 3);
      o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = (top ? T : bot ? -T : T * Math.cos(t)) + w * (top || bot ? 1 : 0.6) - (top ? 1 : bot ? -1 : 0) * (0.004 * lobe - 0.006 * sd);
      c.copy(cf).lerp(ch, lobe * 0.8).lerp(cs, Math.min(1, sd)).lerp(cr, b3smooth01(0.93, 0.985, top || bot ? q * 0.965 : 1)); o.r = c.r; o.g = c.g; o.b = c.b;
    }, true); });
}
/* paneer: crumbly slabs seared on the griddle */
function b3paneerGeo(THREE, k){
  return b3sharedGeo("sw-paneer" + k, () => { const W = 0.70, D = 0.62, H = 0.115, q = b3lite() ? new THREE.BoxGeometry(W, H, D, 16, 4, 12) : new THREE.BoxGeometry(W, H, D, 26, 6, 20), p = q.attributes.position, V = new THREE.Vector3();
    for (let i = 0; i < p.count; i++){ V.fromBufferAttribute(p, i); const ex = Math.abs(V.x) / W * 2, ey = Math.abs(V.y) / H * 2, ez = Math.abs(V.z) / D * 2, m = Math.pow(Math.pow(ex, 9) + Math.pow(ey, 5) + Math.pow(ez, 9), 0.12) || 1; V.multiplyScalar(1 / Math.max(1, m)); const n = b3vnoise(V.x * 9 + k, V.y * 9, V.z * 9, 251), c = b3cell3(V.x * 26 + k, V.y * 26, V.z * 26, 253); V.multiplyScalar(1 + 0.022 * n - 0.030 * Math.max(0, 0.32 - c)); p.setXYZ(i, V.x, V.y, V.z); }
    q.computeVertexNormals(); q.translate(0, H / 2, 0); const w = new THREE.Color(0xfdf3dc), b = new THREE.Color(0xc9822f), d = new THREE.Color(0x5e300f);
    return b3tint(THREE, q, (x, y, z, c) => { const n = b3vnoise(x * 7 + k, y * 7, z * 7, 255), bar = b3smooth01(0.62, 0.98, 0.5 + 0.5 * Math.sin((x * 0.8 + z * 0.6) * 27 + k) + 0.16 * n), up = y > H * 0.86 ? 1 : 0; c.copy(w).lerp(b, 0.22 + 0.30 * n + 0.28 * up).lerp(d, bar * up * 0.88); }); });
}

/* the sauce on top of the filling: one zigzag right to the edges, and where it turns it runs over the side */
function b3swDrizzle(THREE, g, gapAt){
  const mat = b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(THREE)), P = [], V = (x, y, z) => new THREE.Vector3(x, y, z), runs = [], N = 150, T = 5.5;
  for (let i = 0; i <= N; i++){ const u = i / N, x = -0.62 + 1.24 * u, z = (0.745 + 0.02 * Math.sin(u * 9)) * Math.sin(u * Math.PI * T); P.push(V(x, 0.010 - gapAt(x, z), z)); }
  runs.push({ p:P });
  for (let k = 0; k < 6; k++){ const q = P[k < 5 ? Math.round((k + 0.5) / T * N) : N], a = Math.atan2(q.z, q.x), c = Math.cos(a), s = Math.sin(a), R = b3breadR(a), r0 = Math.hypot(q.x, q.z) - 0.02, y0 = q.y + 0.003, len = 0.09 + 0.13 * b3rand(k * 5.3 + 1), p = [], n = []; for (let i = 0; i <= 14; i++){ const u = i / 14, h = Math.max(0, u - 0.35) / 0.65, r = r0 + (R + 0.062 - r0) * b3smooth01(0, 0.42, u); p.push(V(c * r, y0 - (0.018 * b3smooth01(0.2, 0.45, u) + len * h), s * r)); n.push(V(c * b3smooth01(0.15, 0.5, u), 1 - b3smooth01(0.15, 0.5, u) * 0.96, s * b3smooth01(0.15, 0.5, u)).normalize()); } runs.push({ p, n, w:u => 0.72 + 0.5 * u }); }
  const m = b3strand(THREE, runs, mat, { w:0.036, h:0.017 }); m.userData.noBatch = true; g.add(m); g.userData.line = m; g.userData.path = P; g.userData.jet = b3jet(THREE, g, mat); g.userData.part = P.length / (P.length + 6 * 15); g.userData.bottle = b3squeezeBottle(THREE); g.add(g.userData.bottle);
}

/* ---------- the plan ----------
   One order for every sandwich, from the board up. A piece only says how thick it is; where it lies follows
   from what is under it, so any combination stacks without one layer in another. */
const B3_SW_H = { sauce:0.012, leaf:0.050, corn:0.135, veg:0.150, cuke:0.050, tomato:0.080, onion:0.082, pickle:0.044, jala:0.056, xcorn:0.075, sweet:0.080, cheese:0.034, xcheese:0.034, hash:0.140, paneer:0.118, driz:0.012 };
const B3_SW_SLABS = [[-0.40, -0.38, 0.04, 0], [0.38, -0.37, -0.05, 1], [-0.38, 0.47, -0.03, 1], [0.40, 0.455, 0.05, 0]];
function b3swPlan(){
  const has = n => B.extras.includes(n), tp = n => B.toppings.includes(n), bread = B3_BREAD[B.serve] ? B.serve : "White", L = [], made = b3.fillOn; let y = B3_SL;
  const add = (id, make, o) => { const h = B3_SW_H[id.split(":")[0]] || 0; L.push(Object.assign({ id, key:id, y, make, dur:0.62, gap:0.46, move:b3swFall, out:b3swAway, outDur:0.72 }, o)); y += h; };
  /* slices are laid down one at a time */
  const each = (n, step, o) => Object.assign({ solo:true, move:(g, t) => b3swEach(g, t, step), dur:0.62 + step * (n - 1), gap:0.46 + step * (n - 1) }, o);
  L.push({ id:"bottom", key:bread, y:0, make:(T, g) => b3breadSlice(T, g, bread), dur:0.55, gap:0.40, move:(g, t, u) => b3mvDrop(g, t, 0.8, 0.30, 0.03), out:b3swFade });
  if (made){
    /* the spread, on the bread itself */
    if (B.sauce) add("sauce", (T, g) => { const m = b3bgMesh(T, b3spreadGeo(T).clone(), b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(T))); m.userData.noBatch = true; g.add(m); g.userData.sheet = m; g.userData.knife = b3butterKnife(T); g.add(g.userData.knife); }, { key:"sauce:" + B.sauce, dur:2.35, gap:2.10, move:b3swSpread, out:b3swWipe, solo:true });
    /* vegetables */
    if (tp("Extra lettuce")) add("leaf", (T, g) => { g.add(b3bgMesh(T, b3lettuceGeo(T, 31, 0.98), b3leafMat(T), 0.02, 0, 0.02)); const b = b3bgMesh(T, b3lettuceGeo(T, 36, 0.93), b3leafMat(T), -0.03, 0.014, -0.02); b.rotation.y = 1.9; g.add(b); }, each(2, 0.28, { topping:"Extra lettuce" }));
    if (/Corn/.test(B.base)) add("corn", (T, g) => { b3swBinder(T, g, 0.105, 0xf6d98e, 1.7); b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), b3lite() ? 150 : 210, 0.075, 0.055, { seed:2, out:-0.010, cols:B3_CORN, tilt:1.4 }); b3swStrew(T, g, b3dice(T, "cap", 0.075, 0.022, 0.060, 0.5), b3vegMat(T), 22, 0.105, 0.03, { seed:9, out:-0.02, cols:[0x4f8b2b, 0x6aa53a, 0xc23a22] }); }, { key:"corn", dur:1.05, gap:0.95, move:b3swMix });
    else add("veg", (T, g) => { const no = B.prefs.includes("No onion"); b3swBinder(T, g, 0.095, 0xf4e6c2, 4.1); [["cap", 0.105, 0.026, 0.080, 0.6, 34, [0x3f8426, 0x5c9c33, 0x4c9030]], ["red", 0.095, 0.026, 0.075, 0.6, 16, [0xc7321f, 0xdd4a2a]], ["carrot", 0.070, 0.052, 0.058, 0, 26, [0xe9791c, 0xf08a2a]]].concat(no ? [] : [["on", 0.100, 0.020, 0.060, 0.9, 20, [0xeed9e6, 0xc58fc0, 0xf6ecf1]]]).forEach((q, k) => b3swStrew(T, g, b3dice(T, q[0], q[1], q[2], q[3], q[4]), b3vegMat(T), q[5], 0.075, 0.060, { seed:k * 3 + 1, out:-0.010, cols:q[6], tilt:1.1 })); b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), 20, 0.09, 0.05, { seed:17, out:0, cols:B3_CORN }); }, { key:"veg" + B.prefs.includes("No onion"), dur:1.05, gap:0.95, move:b3swMix });
    if (tp("Cucumber")) add("cuke", (T, g) => { const geo = b3roundSlice(T, "cuke", 0.016, 0, 0x2f6a26, 0xd5e6a6, 0xe6efc6, 0xf6f0cf); b3laySlices(T, g, 0.018, [[-0.55, -0.55], [0, -0.60], [0.55, -0.54], [-0.60, 0.02], [0.02, -0.02], [0.60, 0.0], [-0.55, 0.57], [0.02, 0.60], [0.55, 0.56]], i => { const m = b3bgMesh(T, geo, b3wetMat(T)); m.scale.set(0.292, 1, 0.285); return m; }, 0.07); }, each(9, 0.09, { topping:"Cucumber" }));
    if (tp("Extra tomato")) add("tomato", (T, g) => b3laySlices(T, g, 0.030, [[-0.37, -0.36], [0.38, -0.37], [-0.38, 0.38], [0.37, 0.39]], i => { const m = b3bgMesh(T, b3tomatoGeo(T), b3tomatoMat(T)); m.scale.set(0.425 - 0.015 * (i % 2), 0.9, 0.425); return m; }, 0.035), each(4, 0.20, { topping:"Extra tomato" }));
    if (tp("Extra onion")) add("onion", (T, g) => b3partOnion(T, g, [[-0.51, -0.48], [0.50, -0.50], [-0.49, 0.525], [0.52, 0.51], [0.02, 0.02]]), each(5, 0.15, { topping:"Extra onion" }));
    if (tp("Pickles")) add("pickle", (T, g) => { const geo = b3roundSlice(T, "pickle", 0.017, 0.022, 0x50692a, 0xa9b657, 0xc3c878, 0xe9e2a4); b3laySlices(T, g, 0.020, b3ringSpots(10, 0.66, 0.2).map(q => { const a = Math.atan2(q[1], q[0]), r = b3breadR(a) - 0.225; return [Math.cos(a) * r, Math.sin(a) * r]; }).concat(b3ringSpots(4, 0.28)), i => { const m = b3bgMesh(T, geo, b3wetMat(T)); m.scale.set(0.185, 1, 0.175); return m; }, 0.06); }, each(14, 0.06, { topping:"Pickles" }));
    if (has("Jalape\u00f1os")) add("jala", (T, g) => b3laySlices(T, g, 0.020, b3ringSpots(9, 0.62, 0.2).concat(b3ringSpots(4, 0.30)), i => b3jalapenoRing(T, i), 0.08), each(13, 0.06));
    if (has("Extra corn")) add("xcorn", (T, g) => { b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), b3lite() ? 95 : 130, 0.028, 0.045, { seed:21, out:-0.02, cols:B3_CORN, tilt:1.2 }); }, { dur:0.95, gap:0.85, move:b3swMix });
    if (tp("Sweet corn")) add("sweet", (T, g) => { b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), b3lite() ? 90 : 120, 0.030, 0.045, { seed:33, out:-0.03, cols:B3_CORN, tilt:1.2 }); }, { topping:"Sweet corn", dur:0.95, gap:0.85, move:b3swMix });
    /* cheese, always on the vegetables and never on the bread */
    add("cheese", (T, g) => b3swCheese(T, g, 1.3, 0.10), { dur:1.25, gap:0.55, move:b3swMelt });
    if (has("Extra cheese")) add("xcheese", (T, g) => b3swCheese(T, g, 5.2, 0.62), { dur:1.25, gap:0.55, move:b3swMelt });
    /* what is hot and heavy goes on the cheese */
    if (has("Hash brown")) add("hash", (T, g) => { const m = b3bgMesh(T, b3pattyGeo(T, 6.4, true), b3pattyMat(T, true)); m.scale.set(0.94, 0.95, 0.94); g.add(m); });
    if (has("Grilled paneer")) add("paneer", (T, g) => B3_SW_SLABS.forEach((q, i) => { const m = b3bgMesh(T, b3paneerGeo(T, q[3]), b3bgMat("sw-paneer", () => b3surface(T, b3phys(T, 0xffffff, 0.62, { vertexColors:true, clearcoat:0.12, envMapIntensity:0.5 }), "crumb", { size:3.6, bump:0.45, shade:0.12, glow:0.10, thru:0.14 })), q[0], 0, q[1]); m.rotation.y = q[2] + (i > 1 ? Math.PI : 0); g.add(m); }), each(4, 0.20));
    /* and the rest of the sauce on top of it all */
    if (B.sauce){ const slabs = has("Grilled paneer"); add("driz", (T, g) => b3swDrizzle(T, g, slabs ? (x, z) => 0.10 * b3smooth01(0, 0.09, B3_SW_SLABS.reduce((m, q) => Math.min(m, Math.max(Math.abs(x - q[0]) - 0.34, Math.abs(z - q[1]) - 0.30)), 9)) : () => 0), { key:"driz:" + B.sauce + slabs, dur:1.90, gap:1.75, move:b3swSqueeze, out:b3swWipe, solo:true }); }
  }
  L.push({ id:"top", key:bread, y, make:(T, g) => b3breadSlice(T, g, bread, true), solo:true, dur:0.55, gap:0.1, move:(g, t, u) => { g.userData.in = 0.8 * b3fall(t, 0.30); }, out:b3swFade });
  return L;
}

/* ---------- how the pieces move ---------- */
/* towards the customer and to the right, seen from the piece: where hands and tools come from */
function b3swSide(){ const S = b3.prep && b3.prep.d; return S && S.side || { fx:0, fz:1, rx:1, rz:0 }; }
function b3swFade(g, u){ g.scale.setScalar(Math.max(0.01, 1 - u * u)); g.position.y = 0.4 * u; }
/* a slice of something laid down by hand: it comes in from the front, tips flat, gives a little */
function b3swLay(o, t, x0, y0, z0){
  const T = 0.38, w = Math.max(0, Math.min(1, t / T)), f = 1 - w * w * (3 - 2 * w), h = b3fall(t, T), S = b3swSide(), d = Math.max(0, t - T), q = t > T && t < 0.62 ? 0.16 * Math.exp(-11 * d) * Math.cos(22 * d) : 0;
  o.position.set(x0 + (S.fx * 0.85 + S.rx * 0.45) * f, y0 + 0.62 * h, z0 + (S.fz * 0.85 + S.rz * 0.45) * f); return { f, q };
}
function b3swFall(g, t){ const r = b3swLay(g, t, 0, 0, 0); g.rotation.set(0.30 * r.f, 0.4 * r.f, -0.18 * r.f); g.scale.set(1 + r.q * 0.12, 1 - r.q, 1 + r.q * 0.12); }
function b3swEach(g, t, step){
  const H = g.userData.home || (g.userData.home = g.children.map(m => ({ m, p:m.position.clone(), r:m.quaternion.clone() }))), Q = b3swEach.Q || (b3swEach.Q = new window.THREE.Quaternion()), E = b3swEach.E || (b3swEach.E = new window.THREE.Euler());
  H.forEach((h, i) => { const x = t - i * step, r = b3swLay(h.m, x, h.p.x, h.p.y, h.p.z); h.m.visible = x > 0; h.m.quaternion.copy(h.r); if (r.f > 0) h.m.quaternion.premultiply(Q.setFromEuler(E.set(0.45 * r.f, 0, -0.35 * r.f))); });
}
/* a slice of cheese lands flat and then softens */
function b3swMelt(g, t, u){ b3swFall(g, Math.min(0.62, t)); g.userData.melt.morphTargetInfluences[0] = u >= 1 ? 0 : 1 - b3smooth01(0.34, 1.25, t); }
/* the mix is spooned on: the creamy part spreads, the pieces tumble after it */
function b3swMix(g, t){ const bind = g.children.find(m => !m.isInstancedMesh), k = b3smooth01(0, 0.45, t); if (bind){ bind.scale.set(0.35 + 0.65 * k, 0.2 + 0.8 * k, 0.35 + 0.65 * k); if (t >= 0.45) bind.scale.setScalar(1); } b3mvRain(window.THREE, g, t, { spread:0.50, T:0.34, high:0.72, end:0.95 }); }
/* taken out again: once the pile above is clear it slides off towards the customer */
function b3swAway(g, u){ const S = b3swSide(), k = b3smooth01(0.42, 1, u), s = 1 - b3smooth01(0.72, 1, u) * 0.99; g.position.set((S.fx * 1.1 + S.rx * 0.9) * k, 0.34 * Math.sin(Math.PI * Math.min(1, k * 0.8)), (S.fz * 1.1 + S.rz * 0.9) * k); g.rotation.set(0.25 * k, 0, -0.20 * k); g.scale.setScalar(s); }
/* sauce is wiped off from one side to the other */
function b3swWipe(g, u){ const m = g.userData.sheet || g.userData.line, k = b3smooth01(0.40, 1, u), n = m.geometry.index.count; ["knife", "bottle", "jet"].forEach(q => { if (g.userData[q]) g.userData[q].visible = false; }); m.geometry.setDrawRange(Math.floor(n * k / 3) * 3, Infinity); }
/* the knife comes in loaded, lays the sauce down in long strokes, and leaves with a clean blade */
function b3swSpread(g, t, u){
  const m = g.userData.sheet, kn = g.userData.knife, k = Math.max(0, Math.min(1, (t - 0.42) / 1.50)); m.geometry.setDrawRange(0, u >= 1 ? Infinity : Math.floor(m.geometry.index.count * k / 3) * 3); m.visible = k > 0; kn.visible = u < 1; if (u >= 1) return;
  const S = b3swSide(), p = b3spreadPath(k), row = Math.floor(Math.min(B3_KNIFE.rows - 1e-4, k * B3_KNIFE.rows)), dir = row % 2 ? -1 : 1, away = b3smooth01(0.42, 0.02, t) + b3smooth01(1.92, 2.33, t), hx = S.fx * 0.86 + S.rx * 0.50, hz = S.fz * 0.86 + S.rz * 0.50, ends = Math.abs(Math.sin(Math.min(1, k) * B3_KNIFE.rows * Math.PI));
  kn.position.set(p[0] + hx * (0.46 + 1.5 * away), 0.105 + 0.95 * away * (2 - away) * 0.62 + 0.02 * (1 - ends), p[1] + hz * (0.46 + 1.5 * away)); kn.rotation.set(-0.26 * dir * (0.35 + 0.65 * ends) * (1 - away), Math.atan2(hz, -hx) + 0.10 * dir * ends, -0.15 - 0.35 * away);
  if (g.userData.load){ const r = 1 - 0.92 * k; g.userData.load.scale.set(0.5 + 0.5 * r, Math.max(0.05, r), 0.6 + 0.4 * r); g.userData.load.visible = k < 0.97; }
}
/* the bottle follows the line it draws, then the last of it runs over the edge */
function b3swSqueeze(g, t, u){
  const m = g.userData.line, b = g.userData.bottle, j = g.userData.jet, P = g.userData.path, k = Math.max(0, Math.min(1, (t - 0.36) / 1.05)), run = b3smooth01(1.10, 1.90, t), part = g.userData.part, n = m.geometry.index.count; m.visible = k > 0; m.geometry.setDrawRange(0, u >= 1 ? Infinity : Math.floor(n * (part * k + (1 - part) * run) / 3) * 3); b.visible = u < 1 && t < 1.85; j.visible = k > 0.01 && k < 0.99; if (!b.visible) return;
  const S = b3swSide(), q = P[Math.min(P.length - 1, Math.round(k * (P.length - 1)))], away = b3smooth01(0.36, 0.02, t) + b3smooth01(1.44, 1.84, t), hx = S.fx * 0.75 + S.rx * 0.65, hz = S.fz * 0.75 + S.rz * 0.65;
  b.position.set(q.x + hx * 1.5 * away, q.y + 0.17 + 0.55 * away, q.z + hz * 1.5 * away); b.rotation.set(0.46 * hz, 0, -0.46 * hx); j.position.copy(q); j.scale.set(0.55, 0.19, 0.55);
}

/* ---------- the top slice, the grill, the steam ---------- */
/* lid: 0 closed, 1 lifted off. The same lift carries every layer that has to make room: up, back from the
   customer and tipped open a little, all of them as one pile. */
const B3_SW = { up:0.98, back:0.92, tip:0.30 };
function b3swTop(P){ return P.list.find(p => p.id === "top" && !p.leave); }
function b3swLift(P, k, y, o){
  const S = P.d.side || { fx:0, fz:1, rx:1, rz:0 }, e = k * k * (3 - 2 * k), h = y - (P.d.pivot || 0), a = -B3_SW.tip * e, s = Math.sin(a) * h;   /* turned about the axis that runs to the customer's right */
  o.x = -S.fx * B3_SW.back * e + S.fx * s; o.y = B3_SW.up * e + h * Math.cos(a) - h; o.z = -S.fz * B3_SW.back * e + S.fz * s; o.q = (o.q || new window.THREE.Quaternion()).setFromAxisAngle(b3swLift.v || (b3swLift.v = new window.THREE.Vector3()), 0); o.q.setFromAxisAngle(b3swLift.v.set(S.rx, 0, S.rz), a); return o;
}
function b3swPose(P){
  const p = b3swTop(P), S = P.d, o = b3swPose.o || (b3swPose.o = {});
  P.list.forEach(q => { if (q === p || q.leave) return; b3swLift(P, q.up || 0, q.at, o); q.g.position.set(o.x, q.at + o.y, o.z); q.g.quaternion.copy(o.q); });
  if (!p) return; const i = p.i, l = S.lid || 0, a = S.aside || 0, drop = i.userData.in || 0; b3swLift(P, l, p.at, o);
  /* beside the first slice, leaning on its edge, until the filling is chosen */
  const ax = 0.86, ay = B3_SL * 0.5 - p.at, tilt = -0.205;
  i.position.set(o.x * (1 - a) + ax * a, o.y * (1 - a) + (ay + 0.03) * a + drop + (S.press || 0) * -0.030, o.z * (1 - a) - 0.10 * a);
  i.rotation.set(0, 0.16 * a, tilt * a); if (a < 1) i.quaternion.slerp(o.q, a > 0 ? 1 - a : 1);
  if (i.userData.marks){ i.userData.marks.material.opacity = S.char || 0; i.userData.marks.visible = (S.char || 0) > 0.01; }
}
/* the ribbed plate of the sandwich grill */
function b3grillPlate(THREE){
  const g = new THREE.Group(), iron = b3bgMat("grill", () => new THREE.MeshPhysicalMaterial({ color:0x2b2827, metalness:0.55, roughness:0.46, envMapIntensity:0.7, clearcoat:0.3 })), W = 2.05;
  const b = b3T(THREE, b3sharedGeo("grill-body", () => { const q = b3rbox(THREE, W, 0.17, W, 0.06); q.translate(0, 0.135, 0); return q; }), iron); g.add(b);
  const L = []; for (let i = -5; i <= 5; i++) L.push({ p:new THREE.Vector3(i * 0.172, 0.036, 0), n:new THREE.Vector3(0, 1, 0), s:1 }); b3inst(THREE, g, b3sharedGeo("grill-rib", () => b3rbox(THREE, 0.062, 0.072, W * 0.93, 0.028)), iron, L); g.children[1].rotation.y = Math.PI / 4; g.children[1].scale.setScalar(0.80);
  const h = b3T(THREE, b3sharedGeo("grill-handle", () => { const q = new THREE.TorusGeometry(0.34, 0.042, 12, 36, Math.PI); q.scale(1, 0.72, 1); q.translate(0, 0.21, 0); return q; }), b3bgMat("grill-grip", () => b3phys(THREE, 0x8a5a30, 0.5, { clearcoat:0.3 }))); g.add(h);
  g.traverse(o => { o.userData.outline = true; o.raycast = () => {}; }); g.visible = false; return g;
}
B3_DISH.sandwich = {
  shade:[1.05, 1.05],
  baseKey:() => "board",
  base(THREE, root){ b3woodBoard(THREE, root, 2.75, 2.25, 0.13); },
  plan:b3swPlan,
  warm(THREE, g){ b3woodBoard(THREE, g, 2.75, 2.25, 0.13); b3breadSlice(THREE, g, "White", true); b3swCheese(THREE, g, 1.3, 0.10); b3swBinder(THREE, g, 0.105, 0xf6d98e, 1.7); b3swStrew(THREE, g, b3kernelGeo(THREE), b3kernelMat(THREE), 6, 0, 0.05, { seed:2, cols:B3_CORN }); g.add(b3butterKnife(THREE)); },
  wait(P, how, news, gone){ const S = P.d; S.need = gone || news.some(w => w.id !== "top"); if (how === "open"){ const real = news.length > 2; S.need = real; S.lid = real ? 1 : 0; S.aside = real ? 0 : 1; } return 0.05; },
  /* Who moves when. Everything above the lowest change is lifted first; then, from the board up, a new piece goes
     in, and a lifted one comes down as soon as what belongs under it is there. One thing at a time. */
  synced(THREE, P, how, from, clock, news, gone){
    const S = P.d, grilled = B.prefs.includes("Grilled") && b3.fillOn; S.open = !b3.fillOn; if (!how) return;
    const r = b3.group.rotation.y, c = Math.cos(r), s = Math.sin(r); S.side = { fx:-s, fz:c, rx:c, rz:s }; S.t = 0;
    const live = P.list.filter(p => !p.leave && p.id !== "top").sort((a, b) => a.rank - b.rank), top = b3swTop(P), fresh = p => news.includes(p.w), opened = how === "open";
    let low = 9; live.forEach(p => { if (fresh(p)) low = Math.min(low, p.y); }); P.list.forEach(p => { if (p.leave && p.t === 0 && p.id !== "top") low = Math.min(low, p.at); });
    const busyLid = !opened && !S.aside && (S.lid || 0) < 0.5, lifted = p => !opened && p.at > low - 1e-4; if (low < 9 && !live.some(p => p.up > 0.02) && (S.lid || 0) < 0.02) S.pivot = low;
    let at = opened ? 0.05 : S.aside ? 0.40 : low < 9 ? (busyLid ? 0.36 : 0.12) : 0, end = gone && low < 9 ? 0.62 : at;
    live.forEach(p => {
      if (fresh(p) || p.t !== null && p.t < 0){ p.t = -at; p.hold = 0; p.g.visible = false; end = Math.max(end, at + p.w.dur); at += p.w.gap; }
      else if (p.t !== null){ p.hold = lifted(p) ? end : 0; end = Math.max(end, p.w.dur - p.t); at = Math.max(at, end); }
      else if (lifted(p)){ p.hold = end; if (at < end + 0.30) at = end + 0.30; p.down = end + 0.42; }
      else p.hold = 0;
    });
    live.forEach(p => { if (p.hold) end = Math.max(end, p.down || p.hold); p.down = 0; });
    if (top && fresh(top) && !opened){ top.t = 0; top.g.visible = true; if (!S.open) S.lid = 1; }
    if (opened && top && top.t !== null){ top.t = 0; top.g.visible = true; }
    P.rate = Math.max(1, Math.min(1.7, end / 6));   /* a loaded sandwich is made by quicker hands */
    S.hold = S.need || low < 9 ? end + 0.05 : 0; S.need = false;
    if (grilled !== !!S.grilled || grilled && S.hold){ S.grill = grilled ? 0 : null; S.cool = !grilled; if (grilled) S.char = 0; } S.grilled = grilled;
  },
  /* everything at rest */
  rest(P){ const S = P.d, T = window.THREE; S.open = !b3.fillOn; S.lid = 0; S.aside = S.open ? 1 : 0; S.hold = 0; S.t = 0; S.grill = null; S.press = 0; S.cool = false; S.grilled = B.prefs.includes("Grilled") && !S.open; S.char = S.grilled ? 1 : 0; if (S.plate){ S.plate.visible = false; } P.list.forEach(p => { p.up = p.hold = 0; if (p.i.userData.home){ p.i.userData.home = null; p.w.move = null; b3batch(T, p.i); } }); b3swPose(P); },
  pose(P){ const S = P.d, keep = Object.assign({}, S), p = b3swTop(P), into = p && p.i.userData.in, ups = P.list.map(q => [q, q.up, q.at]); if (p) p.i.userData.in = 0; S.lid = 0; S.aside = b3.fillOn ? 0 : 1; S.press = 0; ups.forEach(q => { q[0].up = 0; q[0].at = q[0].y; }); b3swPose(P); return () => { Object.assign(S, keep); if (p) p.i.userData.in = into; ups.forEach(q => { q[0].up = q[1]; q[0].at = q[2]; }); b3swPose(P); }; },
  update(dt, P){
    const S = P.d, go = (k, to, sp) => { const v = S[k] || 0; S[k] = v < to ? Math.min(to, v + dt * sp) : Math.max(to, v - dt * sp); return S[k] !== to; }; let busy = false; S.t = (S.t || 0) + dt;
    const up = S.hold > 0 && S.t < S.hold; if (!S.open && S.aside){ S.lid = Math.max(S.lid || 0, 1); } busy = go("aside", S.open ? 1 : 0, 3.2) || busy; busy = go("lid", up ? 1 : 0, up ? 3.2 : 2.0) || busy || up;
    P.list.forEach(p => { if (p.leave || p.id === "top") return; const to = p.hold && S.t < p.hold ? 1 : 0, v = p.up || 0; p.up = v < to ? Math.min(to, v + dt * 3.2) : Math.max(to, v - dt * 2.4); if (p.up !== to || to) busy = true; });
    if (!up && S.hold > 0 && !S.lid){ S.hold = 0; b3.squash = Math.max(b3.squash, 0.30); }
    /* grilled once it is closed: the plate comes down, holds, lifts off the marks */
    if (S.grill !== null && S.grill !== undefined && !up && !S.lid && !S.aside){
      const THREE = window.THREE, top = b3swTop(P); if (!S.plate || !S.plate.parent){ S.plate = b3grillPlate(THREE); b3.parts.layers.add(S.plate); } const was = S.grill, t = S.grill += dt, down = b3smooth01(0, 0.45, t) * (1 - b3smooth01(1.55, 1.95, t)); S.plate.visible = t < 1.95; S.plate.position.set(0, top.at + B3_SL + 1.7 * (1 - down) - 0.030 * (S.press || 0), 0); S.press = b3smooth01(0.42, 0.55, t) * (1 - b3smooth01(1.5, 1.62, t)); S.char = b3smooth01(0.6, 1.5, t);
      if (was < 0.55 && t >= 0.55){ const s = b3steam(THREE, b3.parts.layers, { y:top.at + 0.05, w:1.7, h:0.9, dur:4.2, k:0.75 }); if (s) P.fx.push(s); } if (t >= 2.0){ S.grill = null; S.plate.visible = false; S.press = 0; S.char = 1; } busy = true;
    }
    if (S.cool){ busy = go("char", 0, 2.5) || busy; if (!S.char) S.cool = false; }
    b3swPose(P); return busy;
  },
  cam(out, P){ const S = P.d, l = S.open ? 0 : Math.max(b3smooth01(0, 1, S.lid || 0) * (1 - (S.aside || 0)), S.grill ? b3smooth01(0, 0.2, S.grill) * (1 - b3smooth01(1.6, 2.0, S.grill)) : 0); out.dist *= 1 + 0.30 * l; out.y += 0.30 * l; return out; },
  /* the camera comes down to look between the slices while the sandwich turns */
  show:{ dur:4.2, turn:u => 0.9 * Math.sin(Math.PI * 2 * u) * (1 - 0.3 * u), cam:(u, H, bell) => { const k = bell(0, 0.26, 0.60, 0.98); return { y:0.02 * k, dist:1 - 0.26 * k, rx:-0.24 * k }; } }
};
