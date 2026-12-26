/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: the fries
   A wire basket lined with paper. Every fry is let go on its own and lies on the ones
   below it, the seasoning is shaken over, cheese is poured and runs between them.
   Loaded by studio-prep.js when the fries are first opened.
   ============================================================ */

/* ---------- the basket ----------
   X, Z: half its width and depth inside, at the bottom and at the rim. */
const B3_BK = { X0:0.80, Z0:0.50, X1:0.98, Z1:0.68, H:0.46, Y0:0.05 };
/* outline of the basket: 1 on the wall, at height y */
function b3bkAt(a, y, grow){ const k = (y - B3_BK.Y0) / (B3_BK.H - B3_BK.Y0), X = B3_BK.X0 + (B3_BK.X1 - B3_BK.X0) * k + (grow || 0), Z = B3_BK.Z0 + (B3_BK.Z1 - B3_BK.Z0) * k + (grow || 0), c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 4.5) + Math.pow(Math.abs(s), 4.5), -1 / 4.5); return [c * q * X, s * q * Z]; }
/* how high the paper stands along the rim: corners up, sides pushed down by the fries */
function b3bkPaper(a){ const c = Math.abs(Math.sin(a * 2)); return B3_BK.H + 0.045 + 0.15 * Math.pow(c, 3) + 0.022 * b3vnoise(Math.cos(a) * 5, 1, Math.sin(a) * 5, 301); }
let b3paperTex = null;
function b3paperMap(THREE){
  if (b3paperTex) return b3paperTex; const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), R = b3rand;
  x.fillStyle = "#f3e7d0"; x.fillRect(0, 0, N, N); x.fillStyle = "rgba(233,140,24,.30)"; for (let i = 0; i < 8; i++){ x.fillRect(i * 64, 0, 32, N); x.fillRect(0, i * 64, N, 32); }
  for (let i = 0; i < 26; i++){ const px = R(i * 2.1) * N, py = R(i * 3.7) * N, r = 14 + R(i * 5) * 46, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(176,122,48,.16)"); g.addColorStop(0.8, "rgba(176,122,48,.12)"); g.addColorStop(1, "rgba(176,122,48,0)"); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  const t = b3paperTex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const b3bkSteel = THREE => b3bgMat("bk-wire", () => new THREE.MeshPhysicalMaterial({ color:0xb9b4ac, metalness:0.95, roughness:0.24, envMapIntensity:1.05 }));
function b3friesBasket(THREE, root){
  const K = B3_BK, steel = b3bkSteel(THREE), V = (x, y, z) => new THREE.Vector3(x, y, z), wires = [];
  const ring = (y, r, grow, n) => { const P = []; for (let i = 0; i <= n; i++){ const p = b3bkAt(i / n * Math.PI * 2, y, grow); P.push(V(p[0], y, p[1])); } wires.push([P, r, 7]); };
  root.add(b3T(THREE, b3sharedGeo("bk-wires", () => {
    ring(K.H, 0.024, 0.030, 72); ring(K.Y0 + 0.02, 0.014, 0.022, 60); [0.33, 0.66].forEach(k => ring(K.Y0 + (K.H - K.Y0) * k, 0.0085, 0.026, 60));
    for (let i = 0; i < 38; i++){ const a = i / 38 * Math.PI * 2, P = []; for (let k = 0; k <= 4; k++){ const y = K.Y0 + 0.02 + (K.H - K.Y0 - 0.02) * k / 4, p = b3bkAt(a, y, 0.030); P.push(V(p[0], y, p[1])); } wires.push([P, 0.0085, 5]); }
    /* two bent handles and four feet */
    [-1, 1].forEach(s => { const P = []; for (let i = 0; i <= 16; i++){ const u = i / 16 * Math.PI; P.push(V(s * (K.X1 + 0.030 + 0.20 * Math.sin(u)), K.H - 0.01 + 0.05 * Math.sin(u), Math.cos(u) * 0.22)); } wires.push([P, 0.019, 8]); });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(q => { const P = []; for (let i = 0; i <= 8; i++){ const u = i / 8 * Math.PI; P.push(V(q[0] * (0.52 + 0.09 * Math.cos(u)), K.Y0 + 0.01 - 0.045 * Math.sin(u), q[1] * (K.Z0 - 0.06))); } wires.push([P, 0.013, 6]); });
    const pos = [], nor = [], idx = []; wires.forEach(w => { const g = b3tubeGeo(THREE, w[0], () => w[1], w[2]), b = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.index.array.forEach(i => idx.push(i + b)); g.dispose(); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }), steel)).userData.noBatch = true;
  /* greaseproof paper pushed into the basket: creased where it had to fold, standing up at the corners */
  const paper = b3sharedGeo("bk-paper", () => { const uv = [], G = b3windGeo(THREE, 34, 168, (u, a, o) => {
    const fl = 0.42, top = b3bkPaper(a), fold = Math.pow(Math.abs(Math.sin(a * 2)), 2), cr = 0.020 * fold * Math.sin(a * 46 + 3 * Math.sin(a * 5)) + 0.007 * b3vnoise(Math.cos(a) * 9, u * 7, Math.sin(a) * 9, 303);
    let p, y; if (u < fl){ const k = Math.max(0.001, u / fl); p = b3bkAt(a, K.Y0, -0.01); p = [p[0] * k, p[1] * k]; y = K.Y0 + 0.012 + 0.010 * b3vnoise(p[0] * 6, 1, p[1] * 6, 305); }
    else { const k = (u - fl) / (1 - fl), out = b3smooth01(K.H, top, y = K.Y0 + 0.012 + (top - K.Y0) * k); p = b3bkAt(a, Math.min(y, K.H), 0.004 + cr * b3smooth01(0, 0.4, k) + out * (0.035 + 0.05 * fold)); if (k > 0.98) y += 0.010 * b3vnoise(Math.cos(a) * 24, 2, Math.sin(a) * 24, 307); }
    o.x = p[0]; o.y = y; o.z = p[1]; const len = u < fl ? 0 : (u - fl) / (1 - fl) * (top - K.Y0), l = Math.hypot(p[0], p[1]) || 1; o.r = o.g = o.b = 0.86 + 0.14 * b3smooth01(K.Y0, K.H, y) ; uv.push((p[0] + p[0] / l * len) * 0.62, (p[1] + p[1] / l * len) * 0.62);
  }, true); G.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return G; });
  const m = b3T(THREE, paper, b3bgMat("bk-paper", () => { const q = new THREE.MeshPhysicalMaterial({ map:b3paperMap(THREE), vertexColors:true, side:THREE.DoubleSide, roughness:0.62, envMapIntensity:0.45, sheen:0.2 }); return q; })); m.userData.noBatch = true; root.add(m);
}

/* ---------- one fry ----------
   Cut from a potato by hand and fried: four puffed faces, crisp darker edges, blunt torn ends, a slight bow. */
const B3_FRY = { KINDS:6, W:0.041 };
function b3fryGeo(THREE, k){
  return b3sharedGeo("fry-" + k, () => {
    const lite = b3lite(), NX = lite ? 15 : 26, RG = lite ? 12 : 16, R = b3rand, w = B3_FRY.W * (0.92 + 0.22 * R(k * 3.1)), h = B3_FRY.W * (0.92 + 0.22 * R(k * 5.3 + 1)), bow = (R(k * 7.7) - 0.35) * 0.10, side = (R(k * 2.9) - 0.5) * 0.09, tw = (R(k * 9.1) - 0.5) * 0.7, pos = [], col = [], idx = [], c = {}, ramp = b3ramp(THREE, [[0, 0xf9cd6c], [0.34, 0xf0ae38], [0.60, 0xdd8f22], [0.82, 0xbf6c18], [1, 0x8a4612]]);
    const ring = (x, sh, end) => { for (let j = 0; j < RG; j++){
      const a = (j + 0.5) / RG * Math.PI * 2 + tw * x, ca = Math.cos(a), sa = Math.sin(a), f = Math.pow(Math.pow(Math.abs(Math.cos(a - tw * x)), 5) + Math.pow(Math.abs(Math.sin(a - tw * x)), 5), -1 / 5), corner = b3smooth01(1.06, 1.17, f), n = b3vnoise(x * 5 + k * 9, ca * 1.4, sa * 1.4, 311), n2 = b3vnoise(x * 17 + k * 5, ca * 3, sa * 3, 313), bl = Math.max(0, 0.36 - b3cell3(x * 9 + k * 3, ca * 1.1 + k, sa * 1.1, 315));
      const r = f * sh * (1 + 0.10 * n + 0.05 * n2 + 0.22 * bl) * (1 - 0.10 * b3smooth01(0.34, 0.5, Math.abs(x)));
      pos.push(x + (end ? 0.10 * (ca * w * 1.4 + n2 * 0.02) : 0), sa * r * h + bow * (x * x * 4 - 0.4), ca * r * w + side * x * x * 4);
      ramp(Math.max(0, Math.min(1, 0.20 + 0.26 * n + 0.10 * n2 + 0.30 * corner + 0.40 * b3smooth01(0.40, 0.50, Math.abs(x)) + 0.35 * b3smooth01(0.30, 0.62, b3vnoise(x * 4 + k * 13, ca * 2, sa * 2, 317)))), c); col.push(c.r, c.g, c.b); } };
    const X = [-0.5, -0.5, -0.496, -0.486]; for (let i = 0; i <= NX; i++) X.push(-0.465 + 0.93 * i / NX); X.push(0.486, 0.496, 0.5, 0.5); const S = [0.02, 0.62, 0.84, 0.95], L = X.length;
    X.forEach((x, i) => { const q = Math.min(i, L - 1 - i); ring(x, q < 4 ? S[q] : 1, q < 4); if (i < L - 1) for (let j = 0; j < RG; j++){ const a = i * RG + j, b = i * RG + (j + 1) % RG; idx.push(a, a + RG, b, b, a + RG, b + RG); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.bow = bow; return g;
  });
}

/* ---------- how they lie ----------
   Fries are let go one after the other over a map of the heap. Each comes to rest on the two highest points
   under it, one on either side of its middle, the way a stick does, and is then part of the map. */
let b3fryHeap = null;
function b3frySettle(THREE){
  if (b3fryHeap) return b3fryHeap;
  const N = b3lite() ? 96 : 116, K = B3_BK, GX = 108, GZ = 84, X = 1.35, Z = 1.05, H = new Float32Array(GX * GZ), R = b3rand, out = [], at = (x, z) => { const i = Math.round((x + X) / (2 * X) * (GX - 1)), j = Math.round((z + Z) / (2 * Z) * (GZ - 1)); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : H[j * GX + i]; };
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++){ const x = i / (GX - 1) * 2 * X - X, z = j / (GZ - 1) * 2 * Z - Z, a = Math.atan2(z / K.Z1, x / K.X1), b0 = b3bkAt(a, K.Y0), b1 = b3bkAt(a, K.H), d = Math.hypot(x, z), r0 = Math.hypot(b0[0], b0[1]), r1 = Math.hypot(b1[0], b1[1]); H[j * GX + i] = d < r0 ? K.Y0 + 0.03 : d < r1 ? K.Y0 + 0.03 + (b3bkPaper(a) - K.Y0) * (d - r0) / (r1 - r0) : d < r1 + 0.07 ? b3bkPaper(a) : -1; }
  const S = 13, hs = new Float32Array(S);
  for (let n = 0; n < N; n++){
    const k = n % B3_FRY.KINDS, fill = n / N, len = 0.66 + 0.40 * R(n * 2.3 + 5), t = B3_FRY.W * 1.02; let best = null;
    for (let c = 0; c < 34; c++){
      const w = R(n * 3.7 + c * 11.3) * 6.283, q = Math.sqrt(R(n * 5.9 + c * 7.1)) * (0.96 - 0.30 * b3smooth01(0.55, 1, fill)), x = Math.cos(w) * q * 0.84, z = Math.sin(w) * q * 0.54, yaw = (R(n * 1.9 + c * 3.3) - 0.5) * Math.PI, cy = Math.cos(yaw), sy = -Math.sin(yaw);
      for (let i = 0; i < S; i++){ const s = (i / (S - 1) - 0.5) * len; let m = -9; for (const v of [-0.8, 0, 0.8]) m = Math.max(m, at(x + cy * s - sy * v * t, z + sy * s + cy * v * t)); hs[i] = m; }
      /* the line it rests on: the edge of the upper hull that spans its middle */
      let y = -9, sl = 0; for (let i = 0; i <= S >> 1; i++) for (let j = S >> 1; j < S; j++){ if (i === j){ if (hs[i] > y){ y = hs[i]; sl = 0; } continue; } const a = (i / (S - 1) - 0.5) * len, b = (j / (S - 1) - 0.5) * len, g = (hs[j] - hs[i]) / (b - a), y0 = hs[i] - g * a; if (y0 > y){ y = y0; sl = g; } }
      const lean = Math.abs(sl), ends = [-0.5, 0.5].reduce((m, e) => { const px = x + cy * e * len, pz = z + sy * e * len, b = b3bkAt(Math.atan2(pz / K.Z1, px / K.X1), K.H); return Math.max(m, Math.hypot(px, pz) - Math.hypot(b[0], b[1])); }, 0), score = y + 0.45 * Math.max(0, lean - 0.32) + 0.8 * Math.max(0, ends - 0.13) + 0.05 * R(n * 7 + c * 5) + (n > N * 0.6 ? 0.16 * Math.hypot(x / 0.84, z / 0.54) : 0);
      if (!best || score < best.score) best = { score, x, z, y, sl, yaw, cy, sy };
    }
    const b = best, pitch = Math.atan(b.sl), y = b.y + t * Math.sqrt(1 + b.sl * b.sl) * 0.80, flat = Math.cos(pitch); out.push({ k, x:b.x, y, z:b.z, yaw:b.yaw, pitch, len, roll:(R(n * 8.3) - 0.5) * 0.7, w:0.90 + 0.24 * R(n * 4.9), c:n });
    for (let i = -20; i <= 20; i++) for (const v of [-1, -0.4, 0.4, 1]){ const s = i / 40 * len * flat, px = b.x + b.cy * s - b.sy * v * t, pz = b.z + b.sy * s + b.cy * v * t, gi = Math.round((px + X) / (2 * X) * (GX - 1)), gj = Math.round((pz + Z) / (2 * Z) * (GZ - 1)); if (gi < 0 || gj < 0 || gi >= GX || gj >= GZ) continue; const q = gj * GX + gi, top = y + b.sl * s + t * 0.74; if (top > H[q]) H[q] = top; }
  }
  return b3fryHeap = out;
}
/* fried colour, and the dust that was tossed over them */
const B3_DUST = { "Peri Peri":[0xf0683a, 0.62], Masala:[0xe39a4c, 0.50], "Chilli garlic":[0xee7c46, 0.42], Herb:[0xcfc06a, 0.26], extra:[0xe8502a, 0.55] };
function b3fryDust(){ const L = []; if (/Peri Peri/.test(B.base)) L.push(B3_DUST["Peri Peri"]); if (B3_DUST[B.serve]) L.push(B3_DUST[B.serve]); if (B.extras.includes("Peri peri dust")) L.push(B3_DUST.extra); return L; }
function b3fryMat(THREE){ return b3bgMat("fry", () => b3surface(THREE, b3phys(THREE, 0xffffff, 0.47, { vertexColors:true, clearcoat:0.34, clearcoatRoughness:0.34, envMapIntensity:0.62 }), "crust", { size:3.4, bump:0.55, shade:0.22, rough:0.45, glow:0.07, thru:0.16, tint:0xffffff, tintK:0.001 })); }
function b3friesPile(THREE, g){
  const L = b3frySettle(THREE), mat = b3fryMat(THREE), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Zx = new THREE.Vector3(0, 0, 1), Xx = new THREE.Vector3(1, 0, 0), c = new THREE.Color(), tone = [0xffffff, 0xfff2dc, 0xffe9c4, 0xf6dfb8, 0xffffff, 0xf0d2a0];
  for (let k = 0; k < B3_FRY.KINDS; k++){
    const own = L.filter(f => f.k === k), m = new THREE.InstancedMesh(b3fryGeo(THREE, k), mat, own.length); own.forEach((f, i) => { q.setFromAxisAngle(Y, f.yaw).multiply(q2.setFromAxisAngle(Zx, f.pitch)).multiply(q2.setFromAxisAngle(Xx, f.roll)); m.setMatrixAt(i, M.compose(P.set(f.x, f.y, f.z), q, S.set(f.len, f.w, f.w))); m.setColorAt(i, c.set(tone[f.c * 7 % 6]).multiplyScalar(0.93 + 0.07 * b3rand(f.c))); });
    m.userData.late = own.map(f => f.c / L.length); m.userData.rest = m.instanceMatrix.array.slice(); m.castShadow = m.receiveShadow = true; m.computeBoundingBox(); m.computeBoundingSphere(); g.add(m);
  }
}
/* tipped out of the scoop: they tumble in, the last ones hop and slide to rest */
const B3_FRY_T = { spread:1.35, fall:0.34, end:2.05 };
function b3friesDrop(g, t, u){
  const THREE = window.THREE, Q = b3friesDrop, M = Q.M || (Q.M = new THREE.Matrix4()), R = Q.R || (Q.R = new THREE.Matrix4()), E = Q.E || (Q.E = new THREE.Euler()), T = B3_FRY_T;
  g.children.forEach((m, k) => { const rest = m.userData.rest, A = m.instanceMatrix.array, late = m.userData.late; if (u >= 1){ A.set(rest); m.instanceMatrix.needsUpdate = true; return; }
    for (let i = 0; i < m.count; i++){
      const r1 = b3rand(i * 3.3 + k), r2 = b3rand(i * 5.7 + k * 2), x = t - late[i] * T.spread - 0.06 * r1, f = b3fall(x, T.fall), d = Math.max(0, x - T.fall), hop = Math.exp(-9 * d) * Math.abs(Math.sin(15 * d)), turn = f + 0.22 * Math.exp(-7 * d) * Math.cos(18 * d) * (x > T.fall ? 1 : 0); M.fromArray(rest, i * 16);
      if (x <= 0) for (let n = 0; n < 11; n++) M.elements[n] = 0;
      else if (turn > 0.002 || hop > 0.002 || f > 0){ M.multiply(R.makeRotationFromEuler(E.set(turn * (r1 - 0.5) * 5, turn * (r2 - 0.5) * 1.6, turn * (r1 - r2) * 1.5))); M.elements[12] *= 1 - 0.55 * f; M.elements[14] *= 1 - 0.55 * f; M.elements[13] += 1.75 * f + 0.09 * hop; }
      M.toArray(A, i * 16);
    } m.instanceMatrix.needsUpdate = true; });
}
/* the real surface of the heap; it never changes, so it is measured once */
let b3fryMap = null;
function b3friesMap(THREE){ if (b3fryMap) return b3fryMap; const g = new THREE.Group(); b3friesPile(THREE, g); b3fryMap = b3heightMap(THREE, g, -1.3, 1.3, -1, 1, b3lite() ? 104 : 144); g.children.forEach(m => m.dispose()); return b3fryMap; }
const b3fryPick = (k, z) => (a, b) => { const w = b * 6.283, r = Math.sqrt(a) * k; return [Math.cos(w) * r * 0.86, Math.sin(w) * r * (z || 0.60)]; };
function b3fryScatter(THREE, n, o){ return b3scatter(THREE, b3friesMap(THREE), n, Object.assign({ min:B3_BK.H + 0.02, pick:b3fryPick(o.wide || 0.92), steep:0.30 }, o)); }

/* ---------- cheese and other sauces ---------- */
/* poured in the middle, it finds its own way: over the top fries, down between them, out in tongues */
function b3friesCheese(THREE, g, mat, o){
  const map = b3friesMap(THREE), AZ = b3lite() ? 120 : 190, RI = b3lite() ? 26 : 42, T = b3tongues(o.seed, 9, 0.02, 0.30, 0.20), Y = new Float32Array((RI + 1) * AZ), X = [], idx = [], E = new Float32Array(AZ), floor = B3_BK.H - 0.02;
  const run = az => T.reduce((m, t) => { let d = az - t.az; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); return Math.max(m, t.len * Math.exp(-Math.pow(Math.abs(d) / t.w, 4))); }, 0);
  for (let j = 0; j < AZ; j++){ const az = j / AZ * Math.PI * 2, c = Math.cos(az), s = Math.sin(az); let e = o.r * (0.82 + 0.07 * Math.sin(az * 3 + o.seed) + 0.05 * Math.sin(az * 5 + o.seed * 2) + 0.03 * b3vnoise(c * 5, o.seed, s * 5, 321)) + run(az);
    /* it stops where the heap falls away, and hangs over in drips there */
    let was = map.soft(0, 0) || 1, r = 0.04, over = 0; for (; r < e; r += 0.02){ const y = map.soft(c * r * 0.86, s * r * 0.60); if (y === null || y < floor) break; over = was - y > 0.034 ? over + (was - y) : Math.max(0, over - 0.02); if (over > 0.10 + 0.5 * run(az)) break; was = y; } E[j] = Math.max(0.16, r); }
  for (let k = 0; k < 3; k++){ const S = E.slice(); for (let j = 0; j < AZ; j++) E[j] = (S[j] * 2 + S[(j + 1) % AZ] + S[(j + AZ - 1) % AZ]) / 4; }
  for (let j = 0; j < AZ; j++){ const az = j / AZ * Math.PI * 2, c = Math.cos(az), s = Math.sin(az), e = E[j]; let last = 1;
    for (let i = 0; i <= RI; i++){ const r = Math.pow(i / RI, 0.95) * e, x = c * r * 0.86, z = s * r * 0.60, y = map.soft(x, z); last = y === null ? last : y; X[i * AZ + j] = [x, z]; Y[i * AZ + j] = last; } }
  /* thick sauce does not follow every gap: it hangs between the fries */
  for (let k = 0; k < 3; k++){ const S = Y.slice(); for (let i = 1; i < RI; i++) for (let j = 0; j < AZ; j++){ const q = i * AZ, m = (S[q + (j + 1) % AZ] + S[q + (j + AZ - 1) % AZ] + S[q + AZ + j] + S[q - AZ + j]) / 4; Y[q + j] = Math.max(m, S[q + j] - 0.004); } }
  const pos = []; for (let i = 0; i <= RI + 1; i++) for (let j = 0; j < AZ; j++){ const n = Math.min(i, RI), u = n / RI, q = n * AZ + j, lift = i > RI ? -0.030 : (0.014 + 0.020 * Math.exp(-Math.pow((u - 0.92) / 0.06, 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.90) / 0.10, 2))) + 0.006 * b3vnoise(X[q][0] * 5, o.seed, X[q][1] * 5, 323); pos.push(X[q][0], Y[q] + lift + (o.up || 0), X[q][1]); if (i <= RI){ const j2 = (j + 1) % AZ, a = i * AZ, b = a + AZ; idx.push(a + j, a + j2, b + j, a + j2, b + j2, b + j); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = b3bgMesh(THREE, geo, mat); m.userData.noBatch = true; g.add(m);
  const runs = []; T.forEach((t, k) => { const j = Math.round(t.az / (Math.PI * 2) * AZ) % AZ, q = RI * AZ + j, p = X[q], y0 = Y[q] + 0.012, len = 0.10 + 0.26 * b3rand(o.seed + k * 2.7), l = Math.hypot(p[0], p[1]) || 1, P = [], n = []; for (let i = 0; i <= 14; i++){ const u = i / 14, out = 0.05 * b3smooth01(0, 0.35, u) - 0.03; P.push(new THREE.Vector3(p[0] * (1 + out / l), Math.max(B3_BK.H - 0.02, y0 + 0.018 * (1 - u) - len * u * u), p[1] * (1 + out / l))); n.push(new THREE.Vector3(p[0] / l, 0.6 * (1 - u), p[1] / l).normalize()); } runs.push({ p:P, n, w:u => 1.25 - 0.55 * b3smooth01(0.1, 0.6, u) + 0.55 * Math.exp(-Math.pow((u - 0.93) / 0.07, 2)) }); });
  const d = b3strand(THREE, runs, mat, { w:0.034, h:0.026, together:true }); d.userData.noBatch = true; g.add(d); b3jet(THREE, g, mat);
  g.userData.path = Array.from({ length:80 }, (_, i) => { const a = i / 80 * 15, r = o.r * 0.62 * i / 80, x = Math.cos(a) * r * 0.86, z = Math.sin(a) * r * 0.6; return new THREE.Vector3(x, (map.soft(x, z) || 1) + 0.02, z); });
}
const b3frCheeseMat = THREE => b3bgMat("fr-cheese", () => b3surface(THREE, b3phys(THREE, 0xf09a18, 0.22, { clearcoat:0.75, clearcoatRoughness:0.12, envMapIntensity:0.62 }), "soft", { size:1.6, bump:0.45, shade:0.10, rough:0.3, glow:0.14, thru:0.16 }));

/* ---------- seasoning and toppings ---------- */
function b3flecks(THREE, g, n, key, a, b, cols, seed, o){ const L = b3fryScatter(THREE, b3lite() ? Math.round(n * 0.7) : n, Object.assign({ seed, tilt:0.6, s0:0.6, s1:0.8 }, o)); return b3inst(THREE, g, b3flakeGeo(THREE, key, a, b, 0.004), b3dryMat(THREE), L, { cols, embed:0.001, shadow:false }); }
const B3_SEASON = {
  House:(T, g, s) => { const L = b3fryScatter(T, 130, { seed:3 + s, tilt:1, s0:0.5, s1:0.7 }); b3inst(T, g, b3sharedGeo("fr-salt", () => new T.BoxGeometry(0.011, 0.009, 0.011)), b3bgMat("fr-salt", () => b3phys(T, 0xffffff, 0.2, { clearcoat:0.6, emissive:0x554f45, emissiveIntensity:0.35 })), L, { shadow:false }); },
  Masala:(T, g, s) => { b3flecks(T, g, 170, "dust", 0.0085, 0.004, [0x8a4a1c, 0xb8641e, 0x5e3014, 0xd08a2a], 5 + s); b3flecks(T, g, 46, "leafbit", 0.020, 0.0016, [0x4d7a2c, 0x68953a], 9 + s); },
  "Chilli garlic":(T, g, s) => { b3flecks(T, g, 74, "chillibit", 0.017, 0.0030, [0xb8200e, 0xd8391a, 0x8e160a], 13 + s); b3flecks(T, g, 74, "garlic", 0.014, 0.0090, [0xf6e3b4, 0xe9c987, 0xd9a95c], 15 + s); },
  Herb:(T, g, s) => { b3flecks(T, g, 120, "leafbit", 0.020, 0.0016, [0x4f7a2c, 0x3c6422, 0x75994a], 17 + s); b3flecks(T, g, 40, "dust", 0.0085, 0.004, [0x3a2c18, 0x5a4a24], 19 + s); },
  peri:(T, g, s) => { b3flecks(T, g, 190, "dust", 0.0085, 0.004, [0xb02a10, 0xd4461a, 0x7c1c0c, 0xe8741e], 23 + s); b3flecks(T, g, 40, "chillibit", 0.015, 0.0030, [0xb8200e, 0xd8391a], 27 + s); }
};
const b3shake = (g, t) => b3mvRain(window.THREE, g, t, { spread:0.95, T:0.30, high:1.05, end:1.30 }), b3rainOn = (g, t) => b3mvRain(window.THREE, g, t, { spread:0.55, T:0.36, high:1.15, end:1.05 });
const B3_FR_TOPS = {
  "Cheese shreds":(T, g) => { const geo = k => b3sharedGeo("fr-shred" + k, () => { const P = [], n = 9; for (let i = 0; i <= n; i++){ const u = i / n - 0.5; P.push(new T.Vector3(u * (0.15 + 0.035 * k), 0.012 - 0.20 * (0.4 + 0.6 * k) * u * u, 0.022 * Math.sin(u * 5 + k * 2))); } return b3tubeGeo(T, P, u => 0.0145 * (1 - 0.25 * Math.pow(Math.abs(u * 2 - 1), 4)), 5); }), m = b3bgMat("fr-shred", () => b3surface(T, b3phys(T, 0xffffff, 0.42, { clearcoat:0.3, envMapIntensity:0.6 }), "soft", { size:3, bump:0.4, shade:0.1, glow:0.12, thru:0.25 }));
    [0, 1, 2].forEach(k => b3inst(T, g, geo(k), m, b3fryScatter(T, b3lite() ? 46 : 64, { seed:31 + k * 3, tilt:0.35, r:0.024, s0:0.8, s1:0.45 }), { cols:[0xf5a51c, 0xf9bb3e, 0xec930f] })); },
  "Jalape\u00f1os":(T, g) => b3fryScatter(T, 11, { seed:41, tilt:0, r:0.125, wide:0.80, steep:0.55 }).forEach((h, i) => { const r = b3jalapenoRing(T, i); b3seat(T, r, h.p.clone().addScaledVector(h.n, 0.016), h.n, h.yaw, 0.1); r.scale.setScalar(1.12 + 0.2 * b3rand(i)); g.add(r); }),
  "Spring onion":(T, g) => { const geo = b3sharedGeo("fr-scallion", () => { const c = new T.Color(); return b3windGeo(T, 18, 22, (u, a, o) => { const f = u * Math.PI * 2, r = 0.040 + 0.0085 * Math.cos(f), y = 0.022 * Math.sin(f) / Math.max(0.55, Math.abs(Math.sin(f)) + Math.abs(Math.cos(f)) * 0.6); o.x = Math.cos(a) * r * 1.12; o.z = Math.sin(a) * r; o.y = y + 0.018; c.set(0x4f9a2c).lerp(new T.Color(0xdcefa6), b3smooth01(0.2, -0.7, Math.cos(f))); o.r = c.r; o.g = c.g; o.b = c.b; }, true); });
    b3inst(T, g, geo, b3wetMat(T), b3fryScatter(T, b3lite() ? 46 : 64, { seed:51, tilt:1.2, r:0.036, s0:0.75, s1:0.5 }), { cols:[0xffffff, 0xd8f0b8, 0xb8dc94] }); },
  "Chilli flakes":(T, g) => { b3flecks(T, g, 110, "chillibit", 0.020, 0.0030, [0xb8200e, 0xd8391a, 0x8e160a, 0xc9551c], 61); b3flecks(T, g, 40, "seedbit", 0.0095, 0.0045, [0xf0d28a, 0xe3bb66], 63); },
  "Oregano":(T, g) => b3flecks(T, g, 160, "oregano", 0.017, 0.0018, [0x55702c, 0x6d8438, 0x3f5a20, 0x889a52], 71),
  "Sweet corn":(T, g) => b3inst(T, g, b3kernelGeo(T), b3kernelMat(T), b3fryScatter(T, b3lite() ? 42 : 56, { seed:81, tilt:1.0, r:0.050, s0:0.78, s1:0.25 }), { cols:[0xf0a60c, 0xf5b622, 0xe79a08], embed:-0.014 })
};
/* a steel pot of dip beside the basket */
function b3friesDip(THREE, g){
  const pot = b3sharedGeo("fr-pot", () => b3latheFine(THREE, [[0.001, 0], [0.20, 0], [0.215, 0.010], [0.270, 0.205], [0.292, 0.212], [0.290, 0.224], [0.262, 0.218], [0.205, 0.030], [0.001, 0.026]], 44, b3lite() ? 48 : 80)), m = b3T(THREE, pot, b3bkSteel(THREE)); g.add(m);
  const mat = B.sauce ? b3sauceMaterial(THREE) : b3phys(THREE, 0xf1e6cf, 0.32, { clearcoat:0.6, clearcoatRoughness:0.15 });
  g.add(b3T(THREE, b3sharedGeo("fr-dip", () => b3windGeo(THREE, 24, 80, (u, a, o) => { const r = Math.max(0.0005, u * 0.252), sw = Math.sin(a * 2 - r * 34); o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = 0.176 + 0.010 * sw * b3smooth01(0, 0.25, u) * (1 - b3smooth01(0.7, 1, u)) + 0.022 * Math.exp(-u * u * 40) + 0.006 * b3smooth01(0.92, 1, u); })), mat));
  g.position.set(0.98, 0, 0.86);
}

/* ---------- the plan ---------- */
function b3friesPlan(){
  const L = []; if (!b3.fillOn) return L; const has = n => B.extras.includes(n), flow = (g, t, u, d) => b3mvFlow(g, u >= 1 ? 9 : t, d, g.userData.path), season = B3_SEASON[B.serve] ? B.serve : "House", cheesy = /Cheese/.test(B.base), poured = cheesy || B.sauce === "Cheese sauce" || has("Extra cheese sauce"), up = poured ? 0.022 : 0;
  L.push({ id:"fries", key:"fries", y:0, solo:true, dur:B3_FRY_T.end, gap:1.55, make:(T, g) => b3friesPile(T, g), move:b3friesDrop, out:(g, u) => { g.scale.setScalar(Math.max(0.01, 1 - u * u)); } });
  if (/Peri Peri/.test(B.base)) L.push({ id:"peri", key:"peri", y:0, dur:1.30, gap:0.55, make:(T, g) => B3_SEASON.peri(T, g, 0), move:b3shake });
  L.push({ id:"season", key:"s:" + season, y:0, dur:1.30, gap:0.70, make:(T, g) => B3_SEASON[season](T, g, 0), move:b3shake });
  if (cheesy) L.push({ id:"cheese", key:"cheese", y:0, dur:1.45, gap:1.05, solo:true, make:(T, g) => b3friesCheese(T, g, b3frCheeseMat(T), { seed:2.3, r:0.72 }), move:(g, t, u) => flow(g, t, u, 1.4) });
  if (/Chilli Cheese/.test(B.base)) L.push({ id:"chilli", key:"chilli", y:0.022, dur:1.05, gap:0.35, make:(T, g) => { b3inst(T, g, b3dice(T, "red", 0.095, 0.026, 0.075, 0.6), b3vegMat(T), b3fryScatter(T, 34, { seed:91, tilt:0.8, r:0.036, s0:0.55, s1:0.4 }), { cols:[0xc7321f, 0xdd4a2a, 0xa8200f] }); b3inst(T, g, b3dice(T, "cap", 0.105, 0.026, 0.080, 0.6), b3vegMat(T), b3fryScatter(T, 16, { seed:95, tilt:0.8, r:0.036, s0:0.5, s1:0.35 }), { cols:[0x3f8426, 0x5c9c33] }); }, move:b3rainOn });
  if (has("Extra cheese sauce")) L.push({ id:"cheese2", key:"cheese2", y:0.008, dur:1.45, gap:1.05, solo:true, make:(T, g) => b3friesCheese(T, g, b3frCheeseMat(T), { seed:5.9, r:0.90, up:0.004 }), move:(g, t, u) => flow(g, t, u, 1.4) });
  if (B.sauce && !has("Extra dip")) L.push({ id:"sauce", key:"sauce:" + B.sauce, y:poured && B.sauce !== "Cheese sauce" ? 0.020 : 0.004, dur:1.45, gap:1.0, solo:true, make:(T, g) => { const m = b3bgMat("sauce-" + B.sauce, () => b3sauceMaterial(T)); if (B.sauce === "Cheese sauce") b3friesCheese(T, g, b3frCheeseMat(T), { seed:8.1, r:0.80 }); else b3mapDrizzle(T, g, b3friesMap(T), m, { rx:0.76, rz:0.47, turns:5.5, seed:0.6, w:0.031, h:0.026, floor:B3_BK.H }); }, move:(g, t, u) => flow(g, t, u, 1.4) });
  if (has("Crispy onion")) L.push({ id:"onion", key:"onion", y:up, dur:1.05, gap:0.45, make:(T, g) => [0, 1].forEach(k => b3inst(T, g, b3sharedGeo("fr-onion" + k, () => { const P = []; for (let i = 0; i <= 12; i++){ const a = i / 12 * (2.6 + k * 1.4), r = 0.085 - 0.02 * k; P.push(new T.Vector3(Math.cos(a) * r, 0.020 + 0.022 * Math.sin(a * 2 + k), Math.sin(a) * r)); } return b3rough(b3tubeGeo(T, P, u => 0.017 * (1 - 0.3 * Math.abs(u * 2 - 1)), 6), 0.006, 34, 5); }), b3bgMat("fr-onion", () => b3surface(T, b3phys(T, 0xffffff, 0.55, { clearcoat:0.25, envMapIntensity:0.6 }), "crust", { size:4, bump:0.6, shade:0.3, glow:0.06 })), b3fryScatter(T, b3lite() ? 20 : 28, { seed:101 + k * 4, tilt:0.7, r:0.055, s0:0.75, s1:0.5 }), { cols:[0xc9812f, 0xa85f1e, 0xdb9c48, 0x8f4c17] })), move:b3rainOn });
  if (has("Peri peri dust")) L.push({ id:"dust", key:"dust", y:up, dur:1.30, gap:0.70, make:(T, g) => B3_SEASON.peri(T, g, 40), move:b3shake });
  if (has("Extra dip")) L.push({ id:"dip", key:"dip:" + B.sauce, y:0, into:"base", dur:0.6, gap:0.3, make:b3friesDipIn, move:(g, t, u) => b3mvDrop(g, u >= 1 ? 9 : t, 0.7, 0.30, 0.05) });
  b3toppingsFor("fries").filter(n => B.toppings.includes(n) && B3_FR_TOPS[n]).forEach(n => L.push({ id:n, key:n, topping:n, y:up, dur:1.05, gap:0.42, make:(T, g) => B3_FR_TOPS[n](T, g), move:n === "Jalape\u00f1os" ? b3friesSet : b3rainOn }));
  return L;
}
function b3friesDipIn(THREE, g){ const i = new THREE.Group(); b3friesDip(THREE, i); g.add(i); }
/* laid on one after the other */
function b3friesSet(g, t, u){ g.children.forEach((m, i) => { if (m.userData.y0 === undefined) m.userData.y0 = m.position.y; const x = t - i * 0.055, d = x - 0.32; m.visible = u >= 1 || x > 0; m.position.y = m.userData.y0 + (u >= 1 ? 0 : x < 0.32 ? 1.1 * b3fall(x, 0.32) : 0.05 * Math.exp(-10 * d) * Math.abs(Math.sin(16 * d))); }); }
/* the dust stains every fry a little and gathers where the crust is rough */
function b3fryTone(THREE, S){ const m = b3fryMat(THREE), u = m.userData.surf; m.color.setRGB(1, 1, 1); if (S.now) m.color.lerp(u.b3sC.value, S.now * 0.55); u.b3sB.value.x = S.now * 0.75; }
B3_DISH.fries = {
  shade:[0.98, 0.80],
  baseKey:() => "basket",
  base:b3friesBasket,
  plan:b3friesPlan,
  warm(THREE, g){ const a = new THREE.Group(), b = new THREE.Group(); b3friesBasket(THREE, g); b3friesPile(THREE, a); b3friesCheese(THREE, b, b3frCheeseMat(THREE), { seed:2.3, r:0.72 }); B3_SEASON.House(THREE, b, 0); B3_SEASON.peri(THREE, b, 0); g.add(a); g.add(b); },
  synced(THREE, P, how, from, clock, news){
    const S = P.d, L = b3fryDust(), mat = b3fryMat(THREE), B0 = mat.userData.surf; let k = 1; const c = new THREE.Color(0, 0, 0), q = new THREE.Color(); L.forEach(d => { c.lerp(q.set(d[0]), L.length > 1 && k < 1 ? 0.5 : 1); k *= 1 - d[1]; });
    S.dust = 1 - k; if (L.length) B0.b3sC.value.copy(c); const fresh = news && news.some(w => w.id === "fries"); if (!how){ S.now = S.dust; } else if (fresh) S.now = 0; if (S.now === undefined) S.now = 0; S.late = fresh ? 1.7 : 0.25; S.t = 0; b3fryTone(THREE, S);
    if (how && fresh){ const s = b3steam(THREE, b3.parts.layers, { y:0.75, w:1.3, h:1.0, dur:5.0, wait:1.5, k:0.62 }); if (s) P.fx.push(s); }
  },
  rest(P){ const S = P.d; S.now = S.dust || 0; if (window.THREE) b3fryTone(window.THREE, S); },
  update(dt, P){
    const S = P.d; S.t = (S.t || 0) + dt; if (S.now === S.dust || S.t < S.late) return S.now !== S.dust; S.now = S.now < S.dust ? Math.min(S.dust, S.now + dt * 0.7) : Math.max(S.dust, S.now - dt * 1.6); b3fryTone(window.THREE, S); return true;
  },
  pose:() => null,
  /* low along the basket, then up and over the heap */
  show:{ dur:4.4, turn:u => 0.75 * Math.sin(Math.PI * 2 * u), cam:(u, H, bell) => { const a = bell(0, 0.24, 0.40, 0.66), b = bell(0.44, 0.68, 0.76, 1); return { y:0.10 * a + 0.16 * b, dist:1 - 0.34 * a - 0.30 * b, rx:-0.22 * a + 0.34 * b }; } }
};
