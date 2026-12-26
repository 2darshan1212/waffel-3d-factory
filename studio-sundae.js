/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the sundae
   Its own dish with its own parts: an empty see-through cup, the sundae base spooned
   into it, scoops that drop in and roll to their place, sauce that runs down inside.
   B3_C always describes the cup on the table; scoops, sauce and toppings read
   their places from it, so nothing is modelled per recipe.
   Loaded after studio-models.js, before studio-engine.js.
   ============================================================ */

/* ---------- cups ----------
   R: inside of the wall as [radius, height], from the floor of the cup up to its rim.
   FILL: how high the sundae base comes. SEATS: [x, height of the middle, z, size] of every scoop.
   FOOT: outline of a stem, where there is one. */
const B3_CUPS = {
  Glass: { NAME:"Tall glass", NOTE:"Footed, layered to the rim", FILL:1.50, DOME:0.10, STAND:0.57, SHADE:0.60,
    R:[[0, 0.585], [0.19, 0.590], [0.36, 0.630], [0.480, 0.730], [0.560, 0.900], [0.625, 1.120], [0.690, 1.350], [0.770, 1.560], [0.870, 1.740]],
    FOOT:[[0, 0], [0.52, 0], [0.555, 0.010], [0.550, 0.034], [0.43, 0.058], [0.22, 0.092], [0.105, 0.155], [0.070, 0.250], [0.074, 0.330], [0.128, 0.382], [0.134, 0.424], [0.082, 0.468], [0.090, 0.520], [0.22, 0.556], [0.40, 0.592]],
    SEATS:{ 1:[[0, 1.86, 0, 1.18]], 2:[[-0.355, 1.80, 0.05, 0.90], [0.355, 1.82, -0.05, 0.90]], 3:[[-0.365, 1.80, 0.12, 0.88], [0.365, 1.80, 0.06, 0.88], [0.0, 2.36, -0.06, 0.90]] } },
  Bowl: { NAME:"Sundae bowl", NOTE:"Wide, scoops side by side", FILL:0.88, DOME:0.17, STAND:0.52, SHADE:0.86,
    R:[[0, 0.300], [0.32, 0.310], [0.60, 0.365], [0.80, 0.480], [0.935, 0.650], [1.025, 0.850], [1.085, 1.060]],
    FOOT:[[0, 0], [0.50, 0], [0.535, 0.012], [0.525, 0.036], [0.40, 0.062], [0.20, 0.100], [0.125, 0.160], [0.130, 0.215], [0.24, 0.262], [0.50, 0.310]],
    SEATS:{ 1:[[0, 1.36, 0, 1.30]], 2:[[-0.465, 1.22, 0.08, 1.06], [0.465, 1.22, -0.08, 1.06]], 3:[[-0.445, 1.20, 0.25, 0.99], [0.45, 1.20, 0.21, 0.99], [0.0, 1.36, -0.40, 1.02]] } },
  Cup: { NAME:"MANGO\u2019S cup", NOTE:"Clear cup with our name", FILL:1.24, DOME:0.10, STAND:0.60, SHADE:0.66,
    R:[[0, 0.050], [0.53, 0.050], [0.575, 0.075], [0.600, 0.130], [0.660, 0.420], [0.730, 0.800], [0.795, 1.130], [0.850, 1.420]],
    PRINT:[0.62, 1.10],
    SEATS:{ 1:[[0, 1.62, 0, 1.18]], 2:[[-0.365, 1.55, 0.05, 0.92], [0.365, 1.57, -0.05, 0.92]], 3:[[-0.365, 1.55, 0.12, 0.89], [0.365, 1.55, 0.06, 0.89], [0.0, 2.11, -0.06, 0.91]] } }
};
const B3_C = Object.assign({}, B3_CUPS.Glass);
function b3setCup(){
  Object.assign(B3_C, { FOOT:null, PRINT:null }, B3_CUPS[B.serve] || B3_CUPS.Glass);
  B3_C.Y0 = B3_C.R[0][1]; B3_C.RIM = B3_C.R[B3_C.R.length - 1][1]; B3_C.RF = b3glassRadiusAt(B3_C.FILL) - 0.035;
  B3_C.WIDE = Math.max(...B3_C.R.map(q => q[0])) - 0.16;   /* how far out toppings are strewn */
}
/* inside radius of the cup at a height */
function b3glassRadiusAt(y){
  const P = B3_C.R; if (y <= P[0][1]) return P[0][0];
  for (let i = 0; i < P.length - 1; i++) if (y <= P[i + 1][1]){ const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1] || 1); return P[i][0] + (P[i + 1][0] - P[i][0]) * t; }
  return P[P.length - 1][0];
}
/* top of the sundae base */
function b3crownY(x, z){ const q = (x * x + z * z) / (B3_C.RF * B3_C.RF); return B3_C.FILL + B3_C.DOME * Math.max(0, 1 - q) + 0.014 * b3vnoise(x * 5, 0, z * 5, 7); }
/* nothing may poke through the wall of the cup */
function b3inCup(p, n, r){ const x = p.x + n.x * r, z = p.z + n.z * r, y = p.y + n.y * r; return y > B3_C.RIM + r || Math.hypot(x, z) + r * 0.9 < b3glassRadiusAt(y) - 0.02; }
function b3cupSeats(count){ return (B3_C.SEATS[count] || []).map(q => [q[0], q[1] - B3_SC0 * q[3], q[2], q[3]]); }

b3setCup();

/* ---------- the empty cup ---------- */
function b3lathe(THREE, pts, steps, AZ, smooth){
  const v = pts.map(q => new THREE.Vector2(q[0], q[1])), c = smooth === false ? v : new THREE.SplineCurve(v).getPoints(steps).map(p => new THREE.Vector2(Math.max(0, p.x), Math.max(0, p.y)));
  return new THREE.LatheGeometry(c, AZ);
}
function b3buildSundaeCup(THREE, root){
  const C = B3_C, AZ = b3lite() ? 72 : 128, T = 0.030, part = (geo, mat, order, shadow) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.castShadow = !!shadow; root.add(m); return m; };
  const key = B.serve || "Glass", last = C.R.length - 1, pet = !!C.PRINT;
  /* soft flutes where the glass narrows; pressed ribs near the foot of the plastic cup */
  const flute = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
      const k = pet ? 1 + 0.010 * Math.pow(Math.abs(Math.cos(a * 16)), 0.7) * b3smooth01(0.08, 0.14, y) * (1 - b3smooth01(0.44, 0.52, y)) : 1 + 0.034 * Math.pow(Math.abs(Math.cos(a * 8)), 0.8) * b3smooth01(C.Y0 + 0.03, C.Y0 + 0.14, y) * (1 - b3smooth01(C.Y0 + (C.RIM - C.Y0) * 0.30, C.Y0 + (C.RIM - C.Y0) * 0.56, y)); p.setX(i, x * k); p.setZ(i, z * k); }
    g.computeVertexNormals(); return g; };
  const out = b3sharedGeo("cup-out-" + key, () => flute(b3lathe(THREE, C.R.map((q, i) => [q[0] + (i ? T : 0), q[1] - (i < 2 ? T : 0)]), 46, AZ)));
  const inn = b3sharedGeo("cup-in-" + key, () => b3lathe(THREE, C.R, 40, AZ));
  const far = b3glassMat(THREE, 0.05, 0.34); far.side = THREE.BackSide; part(inn, far, 1);   /* the far wall, seen through the near one */
  part(out, b3glassMat(THREE, pet ? 0.050 : 0.040, pet ? 0.46 : 0.52, pet ? 0.20 : 0.30), 5, true);
  if (C.FOOT) part(b3sharedGeo("cup-foot-" + key, () => b3lathe(THREE, C.FOOT, 80, b3lite() ? 48 : 80)), b3glassMat(THREE, 0.035, 0.60), 2, true);
  b3caustic(THREE, root, C.SHADE * (C.FOOT ? 1.5 : 1.25), C.FOOT ? 0.36 : 0.28);
  const R = C.R[last][0] + T * 0.5, rim = part(b3sharedGeo("cup-rim-" + key, () => { const g = new THREE.TorusGeometry(R, pet ? 0.030 : 0.019, b3lite() ? 8 : 14, AZ); g.rotateX(Math.PI / 2); return g; }), b3glassMat(THREE, 0.26, 0.80), 6); rim.position.y = C.RIM + 0.004;
  if (C.PRINT){
    const g = b3sharedGeo("cup-print", () => { const a = C.PRINT[0], b = C.PRINT[1], q = new THREE.CylinderGeometry(b3glassRadiusAt(b) + T + 0.006, b3glassRadiusAt(a) + T + 0.006, b - a, AZ, 1, true); q.translate(0, (a + b) / 2, 0); return q; });
    const near = new THREE.MeshPhysicalMaterial({ map:b3cupPrint(THREE), transparent:true, roughness:0.42, clearcoat:0.4, clearcoatRoughness:0.2, envMapIntensity:0.5, depthWrite:false }), back = near.clone(); back.side = THREE.BackSide; back.color.setHex(0xb9a894);
    part(g, back, 1); part(g, near, 7);
  }
}
/* Light that went through the glass: a soft bright patch inside its shadow. It stays on the lamp's far
   side while the dish turns, so it is placed as it is drawn. */
let b3causticTex = null;
function b3caustic(THREE, root, size, k){
  if (!b3causticTex){
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), R = b3rand;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(255,226,180,.62)"); g.addColorStop(0.45, "rgba(255,214,160,.26)"); g.addColorStop(0.70, "rgba(255,226,186,.34)"); g.addColorStop(1, "rgba(255,210,150,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.lineCap = "round"; for (let i = 0; i < 16; i++){ const a = R(i * 3.1) * 6.283, r = 10 + R(i * 5.3) * 36; x.strokeStyle = "rgba(255,244,214," + (0.10 + 0.16 * R(i)) + ")"; x.lineWidth = 1 + R(i * 2.2) * 3; x.beginPath(); x.arc(64, 64, r, a, a + 0.5 + R(i * 7) * 1.3); x.stroke(); }
    b3causticTex = new THREE.CanvasTexture(c); b3causticTex.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(b3sharedGeo("caustic", () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }), new THREE.MeshBasicMaterial({ map:b3causticTex, transparent:true, opacity:k, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false }));
  m.userData.outline = true; m.raycast = () => {}; m.renderOrder = -1; m.frustumCulled = false; const S = new THREE.Vector3(size * 1.35, 1, size), P = new THREE.Vector3(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.25);
  m.onBeforeRender = () => { const s = b3.root ? b3.root.scale.x : 1; m.matrixWorld.compose(P.set(size * 0.62 * s, 0.002, -size * 0.16 * s), Q, S); };
  root.add(m); return m;
}
/* the name on the cup, as it is printed: opaque letters on clear plastic */
let b3cupPrintTex = null;
function b3cupPrint(THREE){
  if (b3cupPrintTex) return b3cupPrintTex;
  const c = document.createElement("canvas"); c.width = 2048; c.height = 256; const x = c.getContext("2d"); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  x.fillStyle = "#f4b32c"; x.fillRect(0, 6, 2048, 12); x.fillRect(0, 238, 2048, 12); x.fillStyle = "#17867d"; x.fillRect(0, 24, 2048, 5); x.fillRect(0, 227, 2048, 5);
  for (let k = 0; k < 3; k++){ const cx = (k + 0.5) * 2048 / 3; x.font = "900 118px 'Baloo 2','Segoe UI',Arial,sans-serif"; x.lineWidth = 16; x.strokeStyle = "#fff6e2"; x.strokeText("MANGO\u2019S", cx, 134); x.fillStyle = "#ef8f14"; x.fillText("MANGO\u2019S", cx, 134); x.fillStyle = "#17867d"; x.beginPath(); x.arc(k * 2048 / 3 + (k ? 0 : 2), 130, 12, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return b3cupPrintTex = t;
}

/* ---------- the sundae base: warm waffle pieces, spread and cream ----------
   Independent of the cup, so the cup can stand there empty. */
function b3syncFill(THREE, instant, into){
  const g = into || b3.parts.layers; if (!into){ b3clearGroup(g); g.position.y = 0; g.visible = true; b3.pourIn = null; if (!b3.fillOn) return; }
  const C = B3_C, look = B3_BASE_LOOK[B.base] || B3_BASE_LOOK["Cream Waffle Sundae"], lite = b3lite(), H = C.FILL - C.Y0, mul = (h, k) => new THREE.Color(h).multiplyScalar(k).getHex(), walls = [];
  const amp = Math.min(H, 0.62), wave = (k, a) => amp * (0.050 * Math.sin(a * 2 + k * 2.1) + 0.028 * Math.sin(a * 5 - k * 1.3) + 0.015 * Math.sin(a * 11 + k));
  /* one spooned layer as it shows through the glass, listed from the bottom up so it can rise */
  const layer = (k, f0, f1, hexA, hexB, m, rough) => {
    const AZ = lite ? 80 : 150, RW = lite ? 7 : 12, pos = [], col = [], uv = [], idx = [], ca = new THREE.Color(hexA), cb = new THREE.Color(hexB), c = new THREE.Color(), y0 = C.Y0 + H * f0, y1 = C.Y0 + H * f1;
    for (let i = 0; i <= RW; i++) for (let j = 0; j <= AZ; j++){
      const a = j / AZ * Math.PI * 2, lo = y0 + (k ? wave(k, a) : 0.004), hi = f1 < 1 ? y1 + wave(k + 1, a) : y1, y = lo + (hi - lo) * i / RW, cx = Math.cos(a), cz = Math.sin(a), n1 = b3vnoise(cx * 4, y * 7, cz * 4, 11 + k), n2 = b3vnoise(cx * 11, y * 16, cz * 11, 17 + k);
      const r = Math.max(0.01, b3glassRadiusAt(y) - 0.012 - 0.016 * Math.pow(Math.abs(i / RW * 2 - 1), 6) + rough * (n1 * 0.6 + n2 * 0.5) - rough); pos.push(cx * r, y, cz * r); uv.push(j / AZ * 8, y * 1.6);
      c.copy(ca).lerp(cb, Math.max(0, Math.min(1, 0.45 + 0.6 * n1 + 0.35 * n2))); col.push(c.r, c.g, c.b);
      if (i < RW && j < AZ){ const p = i * (AZ + 1) + j, q = p + AZ + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const s = new THREE.Mesh(geo, m); s.receiveShadow = true; s.userData.noBatch = true; g.add(s); walls.push({ m:s, y0, y1, n:idx.length });
  };
  const creamM = b3surface(THREE, new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.50, envMapIntensity:0.5, clearcoat:0.15, clearcoatRoughness:0.4 }), "soft", { size:1.8, bump:0.7, shade:0.12, rough:0.2, glow:0.10 });
  const spreadM = new THREE.MeshPhysicalMaterial({ vertexColors:true, roughness:0.22, envMapIntensity:0.55, clearcoat:0.7, clearcoatRoughness:0.12 }), crumbM = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.92 });
  /* a tall glass is layered twice, the way a parfait is */
  const F = H > 0.75 ? [0.19, 0.27, 0.52, 0.66, 0.73] : [0.30, 0.42];
  layer(0, 0, F[0], look.crumb, mul(look.crumb, 0.5), crumbM, 0.016);
  layer(1, F[0], F[1], look.spread, mul(look.spread, 0.70), spreadM, 0.004);
  if (F.length > 2){
    layer(2, F[1], F[2], look.cream, mul(look.cream, 0.84), creamM, 0.009);
    layer(3, F[2], F[3], look.crumb, mul(look.crumb, 0.55), crumbM, 0.014);
    layer(4, F[3], F[4], look.spread, mul(look.spread, 0.70), spreadM, 0.004);
  }
  layer(5, F[F.length - 1], 1, look.cream, mul(look.cream, 0.84), creamM, 0.009);
  /* the top, finished with a slow turn of the spoon. The mesh turns with the swirl, so its edge stays clean */
  const RI = lite ? 30 : 44, AZ = lite ? 84 : 150, R1 = C.RF + 0.018, pos = [], col = [], idx = [], cc = new THREE.Color(look.cream), sp = new THREE.Color(look.spread);
  for (let i = 0; i <= RI; i++) for (let j = 0; j < AZ; j++){ const u = i / RI, r = u * R1, a = j / AZ * Math.PI * 2 + r * 6.5, x = Math.cos(a) * r, z = Math.sin(a) * r, sw = Math.sin(a * 2 - r * 13), k = b3smooth01(0, 0.2, u) * (1 - b3smooth01(0.80, 0.98, u));
    pos.push(x, b3crownY(x, z) + 0.013 * sw * k - 0.004 - 0.02 * b3smooth01(0.94, 1, u), z); const s = 0.93 + 0.07 * sw * k, m = 0.92 * b3smooth01(0.05, 0.90, sw + 0.22 * b3vnoise(x * 6, 1, z * 6, 9)) * k; col.push((cc.r * (1 - m) + sp.r * m) * s, (cc.g * (1 - m) + sp.g * m) * s, (cc.b * (1 - m) + sp.b * m) * s);
    if (i < RI){ const j2 = (j + 1) % AZ, p = i * AZ, q = p + AZ; idx.push(p + j, p + j2, q + j, p + j2, q + j2, q + j); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); cg.setIndex(idx); cg.computeVertexNormals();
  const lid = new THREE.Mesh(cg, creamM); lid.receiveShadow = true; lid.userData.noBatch = true; g.add(lid);

  /* what the board says is in it, pressed against the glass where you can see it, and a few pieces on top */
  const G = n => b3foodGeo(THREE, n), phys = (rough, extra) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness:rough, envMapIntensity:0.6 }, extra)), rand = b3rand;
  const press = (geo, m, n, f0, f1, s, sink, flat, at) => { const L = []; for (let i = 0; i < n; i++){ const a = (i + 0.35 * rand(i * 3 + f0 * 9)) / n * Math.PI * 2 + f0 * 5, y = C.Y0 + H * (f0 + (f1 - f0) * rand(i * 7.1 + 3)), r = Math.max(0.05, b3glassRadiusAt(Math.max(C.Y0 + 0.02, y - (flat ? 0.06 : 0.10) * s)) - 0.030 - sink), out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      L.push({ p:new THREE.Vector3(out.x * r, y, out.z * r), n:flat ? out : new THREE.Vector3(rand(i) - 0.5, rand(i + 5) - 0.5, rand(i + 9) - 0.5).normalize(), yaw:rand(i + 2) * 6, s:s * (0.85 + 0.3 * rand(i * 2.2)) }); } const q = b3inst(THREE, g, geo, m, L); if (q) q.userData.at = at; };
  const strew = (geo, m, n, s, cols, at, up) => { const L = []; for (let i = 0; i < n; i++){ const a = i * 2.399963 + n, r = Math.sqrt((i + 0.6) / n) * (C.RF - 0.10), x = Math.cos(a) * r, z = Math.sin(a) * r; L.push({ p:new THREE.Vector3(x, b3crownY(x, z) - 0.004 + (up || 0), z), n:new THREE.Vector3(0, 1, 0), yaw:i, tilt:0.5, s:s * (0.6 + rand(i + 9) * 0.7) }); } const q = b3inst(THREE, g, geo, m, L, { cols }); if (q) q.userData.at = at; };
  const cube = b3sharedGeo("food-wafflecube", () => { const q = b3rough(new THREE.BoxGeometry(0.17, 0.12, 0.15, 5, 4, 5), 0.026, 13, 71); return b3tint(THREE, q, (x, y, z, c) => c.set(Math.abs(y) > 0.05 ? 0xb46f2c : 0xe9bd70).multiplyScalar(0.88 + 0.2 * b3vnoise(x * 30, y * 30, z * 30, 3))); });
  const wm = phys(0.8, { vertexColors:true }); press(cube, wm, 9, F[0] * 0.55, F[1], 0.95, 0.055, false, 0); if (F.length > 2) press(cube, wm, 9, F[2] + 0.02, F[3], 0.90, 0.055, false, 0.24); strew(cube, wm, 5, 0.95, null, 0.46);
  const lo = F.length > 2 ? F[1] + 0.05 : 0.58, hi = F.length > 2 ? F[2] - 0.04 : 0.82;
  if (/Oreo/.test(B.base)){ const m = phys(0.7, { vertexColors:true }); press(G("cookie"), m, 6, lo + 0.03, hi - 0.03, 0.80, 0.030, true, 0.30); strew(G("oreo4"), m, 7, 0.95, null, 0.50, 0.075); }
  else if (/Biscoff/.test(B.base)) { const m = phys(0.78, { color:0xb8692c }); press(G("biscuit"), m, 6, lo + 0.03, hi - 0.03, 0.72, 0.034, true, 0.30); strew(G("biscuit"), m, 3, 0.72, null, 0.50); }
  else if (/Nutella/.test(B.base)) { const m = phys(0.6, { vertexColors:true }); press(G("brownie1"), m, 7, lo, hi, 0.92, 0.060, false, 0.30); strew(G("brownie1"), m, 6, 0.95, null, 0.50); }
  else if (/Hazelnut/.test(B.base)){ const nut = b3sharedGeo("food-hazelnut", () => { const q = new THREE.SphereGeometry(0.058, 16, 12); q.scale(1, 1.12, 1); return b3tint(THREE, b3rough(q, 0.005, 18, 5), (x, y, z, c) => c.set(y > 0.036 ? 0xe2c08a : 0x9c5a2a).multiplyScalar(0.9 + 0.16 * Math.sin(Math.atan2(z, x) * 14))); }), m = phys(0.55, { vertexColors:true }); press(nut, m, 14, lo, hi, 1, 0.034, false, 0.30); strew(nut, m, 10, 1.10, null, 0.50); }
  else if (/Caramel/.test(B.base)){ const bit = b3sharedGeo("food-caramel", () => b3rbox(THREE, 0.12, 0.10, 0.12, 0.018)), m = phys(0.2, { color:0xb9641a, clearcoat:0.8, emissive:0x4a1c00, emissiveIntensity:0.3 }); press(bit, m, 8, lo, hi, 1, 0.045, false, 0.30); strew(bit, m, 7, 0.95, null, 0.50); }
  strew(G("crumb"), new THREE.MeshStandardMaterial({ roughness:0.9 }), lite ? 24 : 40, 0.85, [look.crumb, mul(look.crumb, 0.6), mul(look.crumb, 1.3)], 0.52);

  /* spooned in while the customer watches, but never under scoops that are already sitting on it */
  if (instant || b3.quiet || b3stkCalm() || (b3.slots || []).some(s => s && s.mesh && !s.leaving)) return;
  const rain = []; g.children.forEach(m => { if (m.isInstancedMesh){ const n = m.count, late = new Float32Array(n); for (let i = 0; i < n; i++) late[i] = (m.userData.at || 0) + 0.24 * rand(i * 1.73 + n); m.userData.rest = m.instanceMatrix.array.slice(); rain.push({ m, late }); } });
  const jet = b3streamMesh(THREE, b3phys(THREE, look.cream, 0.45, { clearcoat:0.2, envMapIntensity:0.5 })); jet.userData.outline = true; g.add(jet);
  b3.pourIn = { t:0, end:1.12, walls, lid, rain, jet }; b3fillPose(b3.pourIn);
}
/* how long the first scoop has to wait until there is something to land on */
function b3fillWait(){ return b3.pourIn ? Math.max(0, 0.62 - b3.pourIn.t) : 0; }
function b3fillPose(q){
  const C = B3_C, t = q.t, M = q.M || (q.M = new window.THREE.Matrix4()), k = Math.max(0, Math.min(1, (t - 0.10) / 0.72)), h = C.Y0 + (C.FILL - C.Y0) * b3smooth01(0, 1, k);
  q.walls.forEach(w => { const u = Math.max(0, Math.min(1, (h - w.y0) / (w.y1 - w.y0))); w.m.visible = u > 0; w.m.geometry.setDrawRange(0, u >= 1 ? Infinity : Math.floor(w.n * u / 3) * 3); });
  const R = b3glassRadiusAt(h) / b3glassRadiusAt(C.FILL); q.lid.visible = k > 0.02; q.lid.scale.set(R, 0.6 + 0.4 * k, R); q.lid.position.y = h - C.FILL * q.lid.scale.y;
  const high = C.RIM + 1.2, low = h, a = t * 9; q.jet.visible = k > 0.01 && k < 0.97; q.jet.position.set(Math.cos(a) * 0.10, low, Math.sin(a) * 0.10); const top = low + (high - low) * (1 - b3smooth01(0.80, 1, k)); q.jet.scale.set(1.5, Math.max(0.01, top - low), 1.5);
  q.rain.forEach(o => { const rest = o.m.userData.rest, A = o.m.instanceMatrix.array; for (let i = 0; i < o.m.count; i++){ const x = (t - o.late[i]) / 0.34, f = x < 0 ? 1 : x < 1 ? 1 - x * x : 0; M.fromArray(rest, i * 16); if (f > 0.001){ M.elements[12] *= 1 - 0.75 * f; M.elements[14] *= 1 - 0.75 * f; M.elements[13] += 1.5 * f; if (x < 0){ M.elements[0] = M.elements[1] = M.elements[2] = M.elements[4] = M.elements[5] = M.elements[6] = M.elements[8] = M.elements[9] = M.elements[10] = 0; } } M.toArray(A, i * 16); } o.m.instanceMatrix.needsUpdate = true; });
}
function b3fillEnd(){
  const q = b3.pourIn; if (!q) return; b3.pourIn = null;
  q.walls.forEach(w => { w.m.visible = true; w.m.geometry.setDrawRange(0, Infinity); }); q.lid.visible = true; q.lid.scale.set(1, 1, 1); q.lid.position.y = 0; if (q.jet.parent) q.jet.parent.remove(q.jet);
  q.rain.forEach(o => { o.m.instanceMatrix.array.set(o.m.userData.rest); o.m.instanceMatrix.needsUpdate = true; delete o.m.userData.rest; });
}
function b3fillUpdate(dt){ const q = b3.pourIn; if (!q) return; b3touch(3); q.t += dt; if (q.t >= q.end) b3fillEnd(); else b3fillPose(q); }

/* ---------- sauce in a cup ----------
   Scoops carry their own coat. Here: what collects on the base, and what slips down inside the glass. */
function b3buildSundaeSauce(THREE, root){
  const mat = b3.sauceMat, style = B.pour || "Classic", tops = b3scoopTopsFromLayout("sundae", B.scoops.length), R = B3_C.RF;
  if (style === "Classic" || tops.length){ const pool = b3pourCap(THREE, mat, (az, pol, lift) => { const r = Math.min(R - 0.004, R * (Math.min(1, pol / 1.5) + lift * 0.6)), x = Math.cos(az) * r, z = Math.sin(az) * r; return new THREE.Vector3(x, b3crownY(x, z) + lift, z); }, { seed:2.9, pol0:tops.length ? 1.12 : 0.80, tongues:b3tongues(2.9, 7, 0.04, tops.length ? 0.24 : 0.40, 0.26) }); pool.userData.flow = { at:tops.length ? 0.70 : 0.15, dur:1.0, drop:!tops.length }; root.add(pool); }
  else { const runs = style === "Lattice" ? [b3pathOnCrown(THREE, style, 0.5), b3pathOnCrown(THREE, style, 2.07)] : [b3pathOnCrown(THREE, style)], m = b3strand(THREE, runs, mat, { w:0.032, h:0.024 }); m.userData.flow = { at:0.15, dur:1.2, path:[].concat(...runs.map(q => q.p)) }; root.add(m); }
  if (B.drips === false) return;
  /* where a scoop leans against the glass, its sauce slips over and runs down the wall */
  const runs = [], run = (a, y1, y2, from, k, lead) => {
    const p = [], n = [], N = 30, r1 = b3glassRadiusAt(y1) - 0.012, up = new THREE.Vector3(0, 1, 0);
    p.push(...lead.map(q => q.p)); n.push(...lead.map(q => q.d)); for (let i = 1; i < 6; i++){ const u = i / 6; p.push(new THREE.Vector3(from.x + (Math.cos(a) * r1 - from.x) * u, from.y + (y1 - from.y) * u * u, from.z + (Math.sin(a) * r1 - from.z) * u)); n.push(up.clone().lerp(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), u).normalize()); }
    for (let i = 0; i <= N; i++){ const u = i / N, y = y1 + (y2 - y1) * u, w = a + 0.05 * Math.sin(u * 4 + k * 2) * u, r = b3glassRadiusAt(y) - 0.012; p.push(new THREE.Vector3(Math.cos(w) * r, y, Math.sin(w) * r)); n.push(new THREE.Vector3(Math.cos(w), 0, Math.sin(w))); }
    runs.push({ p, n, w:u => 1.10 - 0.45 * b3smooth01(0.25, 0.75, u) + 0.60 * Math.exp(-Math.pow((u - 0.93) / 0.06, 2)) });
  };
  tops.forEach((t, i) => {
    const lone = Math.hypot(t.x, t.z) < 0.1, a0 = Math.atan2(t.z, t.x); if (lone) return;
    [-0.26, 0.20].forEach((da, j) => {
      const a = a0 + da + 0.2 * (b3rand(i * 3 + j) - 0.5), lead = [0.70, 0.78, 0.86, 0.94, 1.02, 1.10, 1.18, 1.26, 1.34].map(pol => { const d = new THREE.Vector3(Math.sin(pol) * Math.cos(a), Math.cos(pol), Math.sin(pol) * Math.sin(a)); return { d, p:b3onScoop(THREE, t, i, d, 0.002) }; }), from = lead[lead.length - 1].p, y1 = from.y - 0.03;
      if (y1 > B3_C.RIM - 0.06 || b3glassRadiusAt(y1) - Math.hypot(from.x, from.z) > 0.15) return; run(a, y1, Math.max(B3_C.FILL - 0.10, y1 - 0.22 - 0.50 * b3rand(i * 5.7 + j)), from, i + j, lead);
    });
  });
  if (!runs.length) return;
  const m = b3strand(THREE, runs, mat, { w:0.034, h:0.014, together:true }); m.userData.flow = { at:0.80, dur:1.3 }; root.add(m);
}
/* a cup of glass answers when a scoop lands in it: a quick, tiny rock on its foot */
function b3clinkUpdate(dt){
  const q = b3.clink; if (!q) return; q.t += dt; b3touch(); const k = q.t > 0.8 ? 0 : 0.016 * Math.exp(-6 * q.t);
  b3.root.rotation.set(k * Math.sin(31 * q.t) * 0.6, 0, k * Math.sin(27 * q.t)); if (!k) b3.clink = null;
}
