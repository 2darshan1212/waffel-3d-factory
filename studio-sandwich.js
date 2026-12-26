/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the sandwich
   Two slices on a board. A knife spreads the sauce, the filling goes on layer by layer,
   cheese softens over the edge, the top slice comes down, and it is grilled if asked.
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
const B3_KNIFE = { rows:7 };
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
  g.traverse(o => { o.userData.outline = true; o.raycast = () => {}; }); return g;
}

/* ---------- fillings ---------- */
/* a square slice that softens over the edge of the bread */
function b3swCheese(THREE, g, seed, turn){
  const geo = b3sharedGeo("sw-cheese" + seed, () => {
    const N = b3lite() ? 34 : 54, H = 0.875, TH = 0.016, S = (N + 1) * (N + 1), pos = new Float32Array(S * 6), flat = new Float32Array(S * 6), idx = [], wide = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5));
    for (let sd = 0; sd < 2; sd++) for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
      const u = wide(i / N * 2 - 1), v = wide(j / N * 2 - 1), m = Math.max(Math.abs(u), Math.abs(v)), d = Math.hypot(u, v), rn = 1 - 0.09 * Math.pow(Math.max(0, d - 1.02) / 0.394, 1.6), x0 = u * H * rn, z0 = v * H * rn, ca = Math.cos(turn), sa = Math.sin(turn), x = x0 * ca - z0 * sa, z = x0 * sa + z0 * ca, a = Math.atan2(z, x), r = Math.hypot(x, z), c = Math.cos(a), s = Math.sin(a), re = b3breadR(a) - 0.035;
      const e = Math.max(0, 1 - (1 - m) / 0.06), th = (sd ? -1 : 1) * TH * Math.sqrt(Math.max(0, 1 - e * e)) + TH, k = (sd * S + i * (N + 1) + j) * 3, BR = 0.06, q = Math.PI / 2 * BR; let over = Math.max(0, r - re), R, y, nr, ny;
      flat[k] = x; flat[k + 1] = th - 0.12 * over * over; flat[k + 2] = z; over *= 1.15 + 0.75 * b3vnoise(c * 3 + seed, 2, s * 3, 231) + 0.35 * b3vnoise(c * 8, 3 + seed, s * 8, 233); over += 0.02;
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
  return b3sharedGeo("sw-paneer" + k, () => { const W = 0.60, D = 0.46, H = 0.115, q = b3lite() ? new THREE.BoxGeometry(W, H, D, 16, 4, 12) : new THREE.BoxGeometry(W, H, D, 26, 6, 20), p = q.attributes.position, V = new THREE.Vector3();
    for (let i = 0; i < p.count; i++){ V.fromBufferAttribute(p, i); const ex = Math.abs(V.x) / W * 2, ey = Math.abs(V.y) / H * 2, ez = Math.abs(V.z) / D * 2, m = Math.pow(Math.pow(ex, 9) + Math.pow(ey, 5) + Math.pow(ez, 9), 0.12) || 1; V.multiplyScalar(1 / Math.max(1, m)); const n = b3vnoise(V.x * 9 + k, V.y * 9, V.z * 9, 251), c = b3cell3(V.x * 26 + k, V.y * 26, V.z * 26, 253); V.multiplyScalar(1 + 0.022 * n - 0.030 * Math.max(0, 0.32 - c)); p.setXYZ(i, V.x, V.y, V.z); }
    q.computeVertexNormals(); q.translate(0, H / 2, 0); const w = new THREE.Color(0xfdf3dc), b = new THREE.Color(0xc9822f), d = new THREE.Color(0x5e300f);
    return b3tint(THREE, q, (x, y, z, c) => { const n = b3vnoise(x * 7 + k, y * 7, z * 7, 255), bar = b3smooth01(0.62, 0.98, 0.5 + 0.5 * Math.sin((x * 0.8 + z * 0.6) * 27 + k) + 0.16 * n), up = y > H * 0.86 ? 1 : 0; c.copy(w).lerp(b, 0.22 + 0.30 * n + 0.28 * up).lerp(d, bar * up * 0.88); }); });
}

/* ---------- the plan ---------- */
const B3_SW_H = { sauce:0.012, leaf:0.050, hash:0.140, corn:0.135, veg:0.150, cheese:0.032, paneer:0.118, xcheese:0.032, xcorn:0.075, jala:0.046, tomato:0.062, cuke:0.040, pickle:0.044, onion:0.050, sweet:0.080 };
function b3swPlan(){
  const has = n => B.extras.includes(n), tp = n => B.toppings.includes(n), bread = B3_BREAD[B.serve] ? B.serve : "White", L = [], made = b3.fillOn; let y = B3_SL;
  const add = (id, make, o) => { const h = B3_SW_H[id.split(":")[0]] || 0; L.push(Object.assign({ id, key:id, y, make, dur:0.62, gap:0.30, move:b3swFall }, o)); y += h; };
  L.push({ id:"bottom", key:bread, y:0, make:(T, g) => b3breadSlice(T, g, bread), dur:0.55, gap:0.18, move:(g, t, u) => b3mvDrop(g, t, 0.8, 0.30, 0.03), out:b3swFade });
  if (made){
    if (B.sauce) add("sauce", (T, g) => { const m = b3bgMesh(T, b3spreadGeo(T).clone(), b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(T))); m.userData.noBatch = true; g.add(m); g.userData.sheet = m; g.userData.knife = b3butterKnife(T); g.add(g.userData.knife); }, { key:"sauce:" + B.sauce, dur:1.35, gap:1.15, move:b3swSpread, solo:true });
    if (tp("Extra lettuce")) add("leaf", (T, g) => { g.add(b3bgMesh(T, b3lettuceGeo(T, 31, 0.98), b3leafMat(T), 0.02, 0, 0.02)); const b = b3bgMesh(T, b3lettuceGeo(T, 36, 0.93), b3leafMat(T), -0.03, 0.014, -0.02); b.rotation.y = 1.9; g.add(b); }, { topping:"Extra lettuce" });
    if (has("Hash brown")) add("hash", (T, g) => { const m = b3bgMesh(T, b3pattyGeo(T, 6.4, true), b3pattyMat(T, true)); m.scale.set(0.94, 0.95, 0.94); g.add(m); });
    if (/Corn/.test(B.base)) add("corn", (T, g) => { b3swBinder(T, g, 0.105, 0xf6d98e, 1.7); b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), b3lite() ? 150 : 210, 0.075, 0.055, { seed:2, out:0.012, cols:B3_CORN, tilt:1.4 }); b3swStrew(T, g, b3dice(T, "cap", 0.075, 0.022, 0.060, 0.5), b3vegMat(T), 22, 0.105, 0.03, { seed:9, out:-0.02, cols:[0x4f8b2b, 0x6aa53a, 0xc23a22] }); }, { key:"corn", dur:1.05, gap:0.55, move:(g, t, u) => b3swMix(g, t) });
    else add("veg", (T, g) => { const no = B.prefs.includes("No onion"); b3swBinder(T, g, 0.095, 0xf4e6c2, 4.1); [["cap", 0.105, 0.026, 0.080, 0.6, 34, [0x3f8426, 0x5c9c33, 0x4c9030]], ["red", 0.095, 0.026, 0.075, 0.6, 16, [0xc7321f, 0xdd4a2a]], ["carrot", 0.070, 0.052, 0.058, 0, 26, [0xe9791c, 0xf08a2a]]].concat(no ? [] : [["on", 0.100, 0.020, 0.060, 0.9, 20, [0xeed9e6, 0xc58fc0, 0xf6ecf1]]]).forEach((q, k) => b3swStrew(T, g, b3dice(T, q[0], q[1], q[2], q[3], q[4]), b3vegMat(T), q[5], 0.075, 0.060, { seed:k * 3 + 1, out:0.010, cols:q[6], tilt:1.1 })); b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), 20, 0.09, 0.05, { seed:17, out:0, cols:B3_CORN }); }, { key:"veg" + B.prefs.includes("No onion"), dur:1.05, gap:0.55, move:(g, t, u) => b3swMix(g, t) });
    add("cheese", (T, g) => b3swCheese(T, g, 1.3, 0.10), { dur:1.25, gap:0.42, move:b3swMelt });
    if (has("Extra corn")) add("xcorn", (T, g) => { b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), b3lite() ? 95 : 130, 0.028, 0.045, { seed:21, out:-0.02, cols:B3_CORN, tilt:1.2 }); }, { dur:0.95, gap:0.45, move:b3swMix });
    if (has("Grilled paneer")) add("paneer", (T, g) => { [[-0.40, -0.30, 0.05, 0], [0.36, -0.33, -0.08, 1], [-0.37, 0.34, -0.04, 1], [0.41, 0.31, 0.10, 0]].forEach((q, i) => { const m = b3bgMesh(T, b3paneerGeo(T, q[3]), b3bgMat("sw-paneer", () => b3surface(T, b3phys(T, 0xffffff, 0.62, { vertexColors:true, clearcoat:0.12, envMapIntensity:0.5 }), "crumb", { size:3.6, bump:0.45, shade:0.12, glow:0.10, thru:0.14 })), q[0], 0, q[1]); m.rotation.y = q[2] + (i > 1 ? Math.PI : 0); g.add(m); }); });
    if (has("Extra cheese")) add("xcheese", (T, g) => b3swCheese(T, g, 5.2, 0.62), { dur:1.25, gap:0.42, move:b3swMelt });
    if (has("Jalape\u00f1os")) add("jala", (T, g) => b3laySlices(T, g, 0.020, b3ringSpots(9, 0.62, 0.2).concat(b3ringSpots(4, 0.30)), i => b3jalapenoRing(T, i), 0.08));
    if (tp("Extra tomato")) add("tomato", (T, g) => b3laySlices(T, g, 0.030, [[-0.37, -0.36], [0.38, -0.37], [-0.38, 0.38], [0.37, 0.39]], i => { const m = b3bgMesh(T, b3tomatoGeo(T), b3tomatoMat(T)); m.scale.set(0.425 - 0.015 * (i % 2), 0.9, 0.425); return m; }, 0.035), { topping:"Extra tomato" });
    if (tp("Cucumber")) add("cuke", (T, g) => { const geo = b3roundSlice(T, "cuke", 0.016, 0, 0x2f6a26, 0xd5e6a6, 0xe6efc6, 0xf6f0cf); b3laySlices(T, g, 0.018, [[-0.55, -0.55], [0, -0.60], [0.55, -0.54], [-0.60, 0.02], [0.02, -0.02], [0.60, 0.0], [-0.55, 0.57], [0.02, 0.60], [0.55, 0.56]], i => { const m = b3bgMesh(T, geo, b3wetMat(T)); m.scale.set(0.292, 1, 0.285); return m; }, 0.07); }, { topping:"Cucumber" });
    if (tp("Pickles")) add("pickle", (T, g) => { const geo = b3roundSlice(T, "pickle", 0.017, 0.022, 0x50692a, 0xa9b657, 0xc3c878, 0xe9e2a4); b3laySlices(T, g, 0.020, b3ringSpots(10, 0.66, 0.2).map(q => { const a = Math.atan2(q[1], q[0]), r = b3breadR(a) - 0.13; return [Math.cos(a) * r, Math.sin(a) * r]; }).concat(b3ringSpots(4, 0.28)), i => { const m = b3bgMesh(T, geo, b3wetMat(T)); m.scale.set(0.185, 1, 0.175); return m; }, 0.06); }, { topping:"Pickles" });
    if (tp("Extra onion")) add("onion", (T, g) => b3partOnion(T, g, [[-0.46, -0.44], [0.45, -0.46], [-0.44, 0.46], [0.47, 0.44], [0.02, 0.02]]), { topping:"Extra onion" });
    if (tp("Sweet corn")) add("sweet", (T, g) => { b3swStrew(T, g, b3kernelGeo(T), b3kernelMat(T), b3lite() ? 90 : 120, 0.030, 0.045, { seed:33, out:-0.03, cols:B3_CORN, tilt:1.2 }); }, { topping:"Sweet corn", dur:0.95, gap:0.45, move:b3swMix });
  }
  L.push({ id:"top", key:bread, y, make:(T, g) => b3breadSlice(T, g, bread, true), solo:true, dur:0.55, gap:0.1, move:(g, t, u) => { g.userData.in = 0.8 * b3fall(t, 0.30); }, out:b3swFade });
  return L;
}
function b3swFade(g, u){ g.scale.setScalar(Math.max(0.01, 1 - u * u)); g.position.y = 0.4 * u; }
/* a slice of something laid down by hand: falls the last bit, tips flat, gives a little */
function b3swFall(g, t){ const T = 0.36, f = b3fall(t, T), d = Math.max(0, t - T); g.position.y = 0.95 * f; g.rotation.set(0.35 * f, 0.5 * f, -0.22 * f); const q = t > T ? 0.16 * Math.exp(-11 * d) * Math.cos(22 * d) : 0; g.scale.set(1 + q * 0.12, t >= 0.62 ? 1 : 1 - q, 1 + q * 0.12); if (t >= 0.62){ g.rotation.set(0, 0, 0); g.position.y = 0; g.scale.setScalar(1); } }
/* a slice of cheese lands flat and then softens */
function b3swMelt(g, t, u){ b3swFall(g, Math.min(0.62, t)); g.userData.melt.morphTargetInfluences[0] = u >= 1 ? 0 : 1 - b3smooth01(0.34, 1.25, t); }
/* the mix is spooned on: the creamy part spreads, the pieces tumble after it */
function b3swMix(g, t){ const bind = g.children.find(m => !m.isInstancedMesh), k = b3smooth01(0, 0.45, t); if (bind){ bind.scale.set(0.35 + 0.65 * k, 0.2 + 0.8 * k, 0.35 + 0.65 * k); if (t >= 0.45) bind.scale.setScalar(1); } b3mvRain(window.THREE, g, t, { spread:0.50, T:0.34, high:0.95, end:0.95 }); }
function b3swSpread(g, t, u){
  const m = g.userData.sheet, kn = g.userData.knife, k = Math.max(0, Math.min(1, (t - 0.12) / 1.0)); m.geometry.setDrawRange(0, u >= 1 ? Infinity : Math.floor(m.geometry.index.count * k / 3) * 3); kn.visible = u < 1; if (u >= 1) return;
  const p = b3spreadPath(k), q = b3spreadPath(Math.min(1, k + 0.01)), side = Math.sign(q[0] - p[0]) || 1, away = b3smooth01(0.12, 0, t) + b3smooth01(1.12, 1.35, t); kn.position.set(p[0] + 0.10 + away * 0.7, 0.045 + away * 0.8, p[1] + 0.10); kn.rotation.set(0.30 * side, -2.55, 0.10);
}

/* ---------- the top slice, the grill, the steam ---------- */
/* lid: 0 closed, 1 held above. It waits up there while something goes in, then comes down gently. */
const B3_SW = { up:1.02 };
function b3swTop(P){ return P.list.find(p => p.id === "top" && !p.leave); }
function b3swPose(P){
  const p = b3swTop(P), S = P.d; if (!p) return; const i = p.i, l = S.lid || 0, a = S.aside || 0, e = l * l * (3 - 2 * l), drop = i.userData.in || 0;
  /* beside the first slice, leaning on its edge, until the filling is chosen */
  const ax = 0.86, ay = B3_SL * 0.5 - p.at, tilt = -0.205;
  i.position.set(0.16 * e * (1 - a) + ax * a, B3_SW.up * e * (1 - a) + (ay + 0.03) * a + drop + (S.press || 0) * -0.030, -0.10 * e * (1 - a) - 0.10 * a);
  i.rotation.set(0.10 * e * (1 - a), 0.16 * a, 0.20 * e * (1 - a) + tilt * a);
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
  wait(P, how, news, gone){ const S = P.d; const real = news.some(w => w.id !== "top" && w.id !== "bottom") || gone; if (how === "open"){ S.need = real; S.lid = real ? 1 : 0; S.aside = real ? 0 : 1; return 0.05; } if (!real) return 0; S.need = true; return (S.lid || 0) > 0.8 && !S.aside ? 0.02 : S.aside ? 0.42 : 0.30; },
  synced(THREE, P, how, from, clock){
    const S = P.d, grilled = B.prefs.includes("Grilled") && b3.fillOn; S.open = !b3.fillOn; S.want = S.t || 0;
    if (!how) return;
    S.t = 0; S.hold = S.need ? Math.max(clock - (P.list.length > 2 ? 0.05 : 0.2), 0.45) + 0.20 : 0; S.need = false;
    if (grilled !== !!S.grilled || grilled && S.hold){ S.grill = grilled ? 0 : null; S.cool = !grilled; if (grilled) S.char = 0; } S.grilled = grilled;
  },
  /* everything at rest */
  rest(P){ const S = P.d; S.open = !b3.fillOn; S.lid = 0; S.aside = S.open ? 1 : 0; S.hold = 0; S.t = 0; S.grill = null; S.press = 0; S.cool = false; S.grilled = B.prefs.includes("Grilled") && !S.open; S.char = S.grilled ? 1 : 0; if (S.plate){ S.plate.visible = false; } b3swPose(P); },
  pose(P){ const S = P.d, keep = Object.assign({}, S), p = b3swTop(P), into = p && p.i.userData.in; if (p) p.i.userData.in = 0; S.lid = 0; S.aside = b3.fillOn ? 0 : 1; S.press = 0; const at = p && p.at; if (p) p.at = p.y; b3swPose(P); return () => { Object.assign(S, keep); if (p){ p.i.userData.in = into; p.at = at; } b3swPose(P); }; },
  update(dt, P){
    const S = P.d, go = (k, to, sp) => { const v = S[k] || 0; S[k] = v < to ? Math.min(to, v + dt * sp) : Math.max(to, v - dt * sp); return S[k] !== to; }; let busy = false; S.t = (S.t || 0) + dt;
    const up = S.hold > 0 && S.t < S.hold; if (!S.open && S.aside){ S.lid = Math.max(S.lid || 0, 1); } busy = go("aside", S.open ? 1 : 0, 3.2) || busy; busy = go("lid", up ? 1 : 0, up ? 4.2 : 2.6) || busy || up;
    if (!up && S.hold > 0 && !S.lid){ S.hold = 0; b3.squash = Math.max(b3.squash, 0.30); }
    /* grilled once it is closed: the plate comes down, holds, lifts off the marks */
    if (S.grill !== null && S.grill !== undefined && !up && !S.lid && !S.aside){
      const THREE = window.THREE, top = b3swTop(P); if (!S.plate || !S.plate.parent){ S.plate = b3grillPlate(THREE); b3.parts.layers.add(S.plate); } const was = S.grill, t = S.grill += dt, down = b3smooth01(0, 0.45, t) * (1 - b3smooth01(1.55, 1.95, t)); S.plate.visible = t < 1.95; S.plate.position.set(0, top.at + B3_SL + 1.7 * (1 - down) - 0.030 * (S.press || 0), 0); S.press = b3smooth01(0.42, 0.55, t) * (1 - b3smooth01(1.5, 1.62, t)); S.char = b3smooth01(0.6, 1.5, t);
      if (was < 0.55 && t >= 0.55){ const s = b3steam(THREE, b3.parts.layers, { y:top.at + 0.05, w:1.7, h:0.9, dur:4.2, k:0.75 }); if (s) P.fx.push(s); } if (t >= 2.0){ S.grill = null; S.plate.visible = false; S.press = 0; S.char = 1; } busy = true;
    }
    if (S.cool){ busy = go("char", 0, 2.5) || busy; if (!S.char) S.cool = false; }
    b3swPose(P); return busy;
  },
  cam(out, P){ const S = P.d, l = S.open ? 0 : Math.max((S.lid || 0) * (1 - (S.aside || 0)), S.grill ? b3smooth01(0, 0.2, S.grill) * (1 - b3smooth01(1.6, 2.0, S.grill)) : 0); out.dist *= 1 + 0.30 * l; out.y += 0.30 * l; return out; },
  /* the camera comes down to look between the slices while the sandwich turns */
  show:{ dur:4.2, turn:u => 0.9 * Math.sin(Math.PI * 2 * u) * (1 - 0.3 * u), cam:(u, H, bell) => { const k = bell(0, 0.26, 0.60, 0.98); return { y:0.02 * k, dist:1 - 0.26 * k, rx:-0.24 * k }; } }
};
