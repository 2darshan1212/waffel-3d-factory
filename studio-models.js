/* ============================================================
   MANGO'S · 3D DESSERT STUDIO — Bites, Classic shakes, Kulfi & scoops
   Procedural model builders for burger, sandwich, fries, shake,
   kulfi (stick / matka) and scoop (cup / cone), plus their
   toppings and sauce layers. Loaded before studio-engine.js.
   ============================================================ */

function b3num(col){
  if (typeof col === "number") return col;
  return parseInt(String(col || "#d9a15b").replace("#", ""), 16) || 0xd9a15b;
}
function b3T(THREE, geo, mat, x, y, z, cast, recv){
  const m = new THREE.Mesh(geo, mat);
  if (x !== undefined) m.position.set(x, y || 0, z || 0);
  m.castShadow = cast !== false; m.receiveShadow = recv !== false;
  return m;
}
function b3addShadows(obj){
  obj.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

/* ---------- shared food components ---------- */

/* ruffled lettuce leaf ring: polar heightfield with a wavy scalloped edge */
function b3lettuceLeaf(THREE, R, seed, color, y0){
  const AZ = 84, RA = 9, sd = seed || 1;
  const rIn = R * 0.42, rOut = R * 1.02;
  const pos = [], idx = [];
  for (let i = 0; i <= RA; i++){
    const u = i / RA, r = rIn + (rOut - rIn) * u;
    for (let j = 0; j < AZ; j++){
      const a = j / AZ * Math.PI * 2;
      const edge = 1 + 0.085 * Math.sin(a * 5 + sd * 1.3) + 0.055 * Math.sin(a * 9 - sd * 2.1) + 0.03 * Math.sin(a * 14 + sd);
      const rr = r * (u > 0.75 ? 1 + (edge - 1) * (u - 0.75) * 4 : 1);
      const wave = Math.sin(a * 7 + sd * 0.7 + u * 3.2) * 0.030 + Math.sin(a * 11 - sd + u * 8) * 0.014;
      const lift = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.040;
      const droop = -0.075 * Math.pow(Math.max(0, u - 0.55) / 0.45, 2) * (0.65 + 0.35 * Math.sin(a * 4 + sd));
      const y = (y0 || 0) + lift + wave * u + droop;
      pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
    }
    if (i < RA){
      for (let j = 0; j < AZ; j++){
        const j2 = (j + 1) % AZ;
        const a0 = i * AZ + j, a1 = i * AZ + j2, b0 = (i + 1) * AZ + j, b1 = (i + 1) * AZ + j2;
        idx.push(a0, a1, b0, a1, b1, b0);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = b3phys(THREE, color, 0.46, { clearcoat: 0.38, clearcoatRoughness: 0.34, envMapIntensity: 0.55, side: THREE.DoubleSide, sheen: 0.2, sheenRoughness: 0.55 });
  mat.sheenColor = new THREE.Color(0xb4d98a);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/* fresh tomato slice: flesh disc, skin rim, seed pockets and seeds on top */
function b3tomatoSlice(THREE, R, thick){
  const g = new THREE.Group();
  const r = R || 0.60, th = thick || 0.052;
  const fleshMat = b3phys(THREE, 0xd63527, 0.30, { clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.8 });
  const skinMat = b3phys(THREE, 0xa91d17, 0.36, { clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const coreMat = new THREE.MeshPhysicalMaterial({ color: 0xe87562, roughness: 0.34, clearcoat: 0.45, clearcoatRoughness: 0.25 });
  const pocketMat = new THREE.MeshPhysicalMaterial({ color: 0x8f1c14, roughness: 0.36, clearcoat: 0.35 });
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xf3d68a, roughness: 0.5 });
  const body = b3T(THREE, new THREE.CylinderGeometry(r * 0.985, r, th, 48), fleshMat);
  g.add(body);
  const rim = b3T(THREE, new THREE.TorusGeometry(r * 0.985, th * 0.36, 10, 56), skinMat, 0, 0, 0);
  rim.rotation.x = Math.PI / 2; g.add(rim);
  const topY = th / 2;
  const pocketGeo = b3sharedGeo("tomato-pocket", () => new THREE.SphereGeometry(1, 18, 10));
  const seedGeo = b3sharedGeo("tomato-seed", () => { const s = new THREE.SphereGeometry(0.018, 8, 6); s.scale(1.0, 0.55, 1.7); return s; });
  for (let k = 0; k < 6; k++){
    const a = k / 6 * Math.PI * 2 + 0.24;
    const pr = r * 0.56, px = Math.cos(a) * pr, pz = Math.sin(a) * pr;
    const pk = b3T(THREE, pocketGeo, pocketMat, px, topY - 0.004, pz, false, false);
    pk.scale.set(r * 0.235, 0.014, r * 0.36);
    pk.rotation.y = -a + Math.PI / 2;
    g.add(pk);
    for (let s = 0; s < 2; s++){
      const sd = b3T(THREE, seedGeo, seedMat, px + Math.cos(a + (s ? 0.24 : -0.24)) * r * 0.16, topY + 0.008, pz + Math.sin(a + (s ? 0.24 : -0.24)) * r * 0.16, false, false);
      sd.rotation.y = -a + 0.4 + s * 0.6;
      g.add(sd);
    }
  }
  /* pale core */
  const core = b3T(THREE, pocketGeo, coreMat, 0, topY - 0.002, 0, false, false);
  core.scale.set(r * 0.34, 0.012, r * 0.34); g.add(core);
  return g;
}

/* purple onion rings: glossy purple loops with a pale inner edge */
function b3onionRing(THREE, R, tube){
  const g = new THREE.Group();
  const rr = R || 0.24, tb = tube || 0.042;
  const outerMat = b3phys(THREE, 0x9a4c88, 0.34, { clearcoat: 0.62, clearcoatRoughness: 0.24, envMapIntensity: 0.85 });
  const innerMat = new THREE.MeshPhysicalMaterial({ color: 0xe4c6de, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const main = b3T(THREE, new THREE.TorusGeometry(rr, tb, 12, 40), outerMat);
  main.rotation.x = Math.PI / 2; main.scale.y = 1; g.add(main);
  const edge = b3T(THREE, new THREE.TorusGeometry(rr * 0.99, tb * 0.42, 8, 36), innerMat, 0, tb * 0.62, 0);
  edge.rotation.x = Math.PI / 2; g.add(edge);
  g.scale.y = 0.72;
  return g;
}

/* crisp sesame seed geometry (teardrop-ish ellipsoid) */
const B3_SESAME_GEO = {};
function b3sesameGeo(THREE){
  if (!B3_SESAME_GEO.g) B3_SESAME_GEO.g = b3sharedGeo("sesame-seed", () => { const s = new THREE.SphereGeometry(0.03, 10, 7); s.scale(0.82, 0.42, 1.55); return s; });
  return B3_SESAME_GEO.g;
}

/* ---------- BURGER ---------- */
function b3burgerPlan(){
  const ex = B.extras || [];
  const has = n => ex.indexOf(n) >= 0;
  const cheeseN = (/Cheese/i.test(B.base) ? 1 : 0) + (has("Extra cheese") ? 1 : 0);
  const p = { lettuceY: 0.310, tomatoY: 0.380, onionY: 0.456, patty1Y: 0.502 };
  let y = p.patty1Y + 0.22;
  p.patty2Y = null; p.hashY = null; p.cheeseYs = [];
  if (has("Extra patty")){ p.patty2Y = y; y += 0.215; }
  if (has("Hash brown")){ p.hashY = y; y += 0.155; }
  for (let i = 0; i < cheeseN; i++){ p.cheeseYs.push(y); y += 0.034; }
  p.topY = y + 0.012;
  return p;
}
function b3bunDomeY(r){
  /* top bun dome profile: radius (0..0.83) -> height (0..0.60) */
  const x = Math.max(0, Math.min(1, r / 0.83));
  return 0.60 * Math.pow(Math.max(0, 1 - x * x), 0.56) + 0.012;
}
function b3buildBurgerBase(THREE, root){
  const plan = b3burgerPlan();
  const ripple = b3waffleRipple(THREE);
  const crustMat = () => {
    const m = b3phys(THREE, 0xcf8a3f, 0.52, { clearcoat: 0.4, clearcoatRoughness: 0.36, envMapIntensity: 0.72, sheen: 0.4, sheenRoughness: 0.5 });
    m.sheenColor = new THREE.Color(0xffd89a);
    if (ripple){ m.bumpMap = ripple; m.bumpScale = 0.016; }
    return m;
  };
  const crumbMat = () => {
    const m = b3phys(THREE, 0xf1d3a0, 0.72, { clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.5 });
    if (ripple){ m.bumpMap = ripple; m.bumpScale = 0.02; }
    return m;
  };
  const crust = crustMat(), crumb = crumbMat();

  /* bottom bun */
  const botProf = [[0.001, 0], [0.56, 0.006], [0.71, 0.045], [0.79, 0.11], [0.80, 0.19], [0.775, 0.255], [0.74, 0.28], [0.001, 0.28]].map(q => new THREE.Vector2(q[0], q[1]));
  const bot = b3T(THREE, new THREE.LatheGeometry(botProf, 56), crust);
  root.add(bot);
  const botFace = b3T(THREE, new THREE.CircleGeometry(0.735, 56), crumb, 0, 0.282, 0);
  botFace.rotation.x = -Math.PI / 2; root.add(botFace);
  /* toasted ring on the cut face */
  const toastRing = b3T(THREE, new THREE.TorusGeometry(0.70, 0.016, 8, 56), b3phys(THREE, 0xe3b877, 0.8, { envMapIntensity: 0.4 }), 0, 0.284, 0);
  toastRing.rotation.x = Math.PI / 2; root.add(toastRing);

  /* lettuce ruffle */
  const let1 = b3lettuceLeaf(THREE, 0.85, 1.7, 0x4e8a31, plan.lettuceY);
  root.add(let1);
  const let2 = b3lettuceLeaf(THREE, 0.79, 4.1, 0x66a03e, plan.lettuceY + 0.042);
  let2.rotation.y = 1.1; root.add(let2);

  /* tomato slice */
  const tom = b3tomatoSlice(THREE, 0.70, 0.06);
  tom.position.y = plan.tomatoY + 0.03; root.add(tom);

  /* onion rings */
  const o1 = b3onionRing(THREE, 0.30, 0.040); o1.position.set(-0.18, plan.onionY + 0.015, 0.10); o1.rotation.z = 0.10; root.add(o1);
  const o2 = b3onionRing(THREE, 0.25, 0.034); o2.position.set(0.22, plan.onionY + 0.030, -0.12); o2.rotation.z = -0.14; o2.rotation.x = 0.08; root.add(o2);
  const o3 = b3onionRing(THREE, 0.20, 0.030); o3.position.set(0.02, plan.onionY + 0.046, 0.24); o3.rotation.x = -0.10; root.add(o3);

  /* vegetable patty builder */
  const addPatty = (y, seed) => {
    const g = new THREE.Group(); g.position.y = y;
    const mat = b3phys(THREE, 0x975c2c, 0.80, { clearcoat: 0.12, clearcoatRoughness: 0.55, envMapIntensity: 0.45, sheen: 0.3, sheenRoughness: 0.6 });
    if (ripple){ mat.bumpMap = ripple; mat.bumpScale = 0.035; }
    const prof = [[0.001, 0], [0.60, 0.005], [0.70, 0.035], [0.735, 0.10], [0.725, 0.165], [0.68, 0.208], [0.60, 0.225], [0.001, 0.228]].map(q => new THREE.Vector2(q[0], q[1]));
    const geo = new THREE.LatheGeometry(prof, 52);
    { /* hand-formed lumpiness */
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++){
        const x = p.getX(i), yy = p.getY(i), z = p.getZ(i);
        const a = Math.atan2(z, x), rr = Math.hypot(x, z);
        const k = 1 + 0.022 * Math.sin(a * 5 + seed) + 0.014 * Math.sin(a * 9 + seed * 2.1 + yy * 8);
        p.setXYZ(i, x * k, yy + 0.006 * Math.sin(a * 6 + seed), z * k);
      }
      geo.computeVertexNormals();
    }
    g.add(b3T(THREE, geo, mat));
    /* visible veg flecks: peas, corn, carrot, herbs, caramelised onion */
    const cols = [0x6f9c3f, 0x6f9c3f, 0xeac04a, 0xdd7a30, 0x4d6b30, 0xb77a3c, 0xe8d7a2];
    const fleckGeo = b3sharedGeo("patty-fleck", () => new THREE.SphereGeometry(1, 8, 6));
    for (let i = 0; i < 64; i++){
      const a = i * 2.399963 + seed, rad = 0.05 + b3rand(i * 1.7 + seed) * 0.66;
      const side = i % 3 === 0;
      const fr = 0.020 + b3rand(i * 2.3 + seed) * 0.020;
      const m = new THREE.Mesh(fleckGeo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.62 }));
      if (side){
        m.position.set(Math.cos(a) * (0.724 + 0.004), 0.04 + b3rand(i + seed) * 0.15, Math.sin(a) * 0.724);
        m.scale.set(fr * 0.55, fr, fr * 1.2);
        m.rotation.y = -a;
      } else {
        const h = 0.225 - 0.624 * Math.pow(rad / 0.70, 2.4) * 0.28;
        m.position.set(Math.cos(a) * rad, Math.max(0.12, h) + 0.004, Math.sin(a) * rad);
        m.scale.set(fr, fr * 0.5, fr * 1.15);
        m.rotation.y = a * 1.7;
      }
      m.castShadow = false; g.add(m);
    }
    root.add(g);
    return g;
  };
  addPatty(plan.patty1Y, 1.3);
  if (plan.patty2Y !== null) addPatty(plan.patty2Y, 3.8);

  /* hash brown */
  if (plan.hashY !== null){
    const hg = new THREE.Group(); hg.position.y = plan.hashY;
    const hm = b3phys(THREE, 0xcc8f42, 0.82, { clearcoat: 0.1, envMapIntensity: 0.45 });
    if (ripple){ hm.bumpMap = ripple; hm.bumpScale = 0.04; }
    const prof = [[0.001, 0], [0.60, 0.006], [0.69, 0.03], [0.71, 0.075], [0.69, 0.13], [0.60, 0.155], [0.001, 0.16]].map(q => new THREE.Vector2(q[0], q[1]));
    hg.add(b3T(THREE, new THREE.LatheGeometry(prof, 44), hm));
    /* shredded potato caught on the crust */
    const shredGeo = b3sharedGeo("hash-shred", () => { const s = b3rbox(THREE, 0.11, 0.022, 0.026, 0.010); return s; });
    const sm = [0xd9a04f, 0xbc7c32, 0xe9bd72].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
    for (let i = 0; i < 30; i++){
      const sh = b3T(THREE, shredGeo, sm[i % 3], (b3rand(i * 1.3) - 0.5) * 1.2, 0.145 + b3rand(i * 2.1) * 0.03, (b3rand(i * 3.1) - 0.5) * 1.2, false, false);
      const rr = Math.hypot(sh.position.x, sh.position.z); if (rr > 0.68){ sh.position.x *= 0.68 / rr; sh.position.z *= 0.68 / rr; }
      sh.rotation.set(b3rand(i + 3) * 0.9, b3rand(i + 4) * 6.28, b3rand(i + 5) * 0.6);
      hg.add(sh);
    }
    root.add(hg);
  }

  /* cheese slice: draped square that melts over the edge */
  const addCheese = (y, rot, droop) => {
    const SZ = 1.40, N = 22, half = SZ / 2;
    const mk = (lift, mat) => {
      const pos = [], idx = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){
        const u = i / N * 2 - 1, v = j / N * 2 - 1;
        const edge = Math.max(Math.abs(u), Math.abs(v));
        const dr = droop * Math.pow(Math.max(0, (edge - 0.68) / 0.32), 1.7) + 0.040 * Math.pow(Math.max(0, (edge - 0.8) / 0.2), 2) * (0.6 + 0.4 * Math.sin(Math.atan2(v, u) * 5 + 1.3));
        const r = Math.hypot(u, v);
        const sag = -0.03 * Math.pow(Math.max(0, r - 0.7) / 0.7, 1.6);
        pos.push(u * half * 0.985, lift + dr + sag + 0.012 * Math.sin(u * 5 + y * 9) * Math.sin(v * 4), v * half * 0.985);
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){
        const a = i * (N + 1) + j, b = a + 1, c = a + (N + 1), d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    };
    const g = new THREE.Group(); g.position.y = y;
    const topMat = b3phys(THREE, 0xf4a927, 0.26, { clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 1.0, side: THREE.DoubleSide });
    const top = b3T(THREE, mk(0.030, topMat), topMat); g.add(top);
    const botMat = b3phys(THREE, 0xe08c16, 0.34, { clearcoat: 0.4, side: THREE.DoubleSide });
    const bot = b3T(THREE, mk(0.004, botMat), botMat); g.add(bot);
    g.rotation.y = rot; root.add(g);
    return g;
  };
  plan.cheeseYs.forEach((y, i) => addCheese(y, 0.62 + i * 0.52, 0.24 + i * 0.02));

  /* crispy onion (extra) */
  if ((B.extras || []).includes("Crispy onion")){
    const om = [0xc98b46, 0xb27431, 0xdaa25c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }));
    for (let i = 0; i < 16; i++){
      const rr = 0.11 + (i % 4) * 0.025, arc = 1.5 + b3rand(i * 1.4) * 1.3;
      const geo = new THREE.TorusGeometry(rr, 0.023, 6, 16, arc);
      const a = i * 2.399963;
      const ring = b3T(THREE, geo, om[i % 3], Math.cos(a) * 0.36, plan.topY - 0.01 + b3rand(i * 2.2) * 0.045, Math.sin(a) * 0.36, true, true);
      ring.rotation.set(Math.PI / 2 + (b3rand(i + 1) - 0.5) * 0.9, b3rand(i + 5) * 6.28, (b3rand(i + 6) - 0.5) * 0.8);
      root.add(ring);
    }
  }
  /* jalapeños (extra) */
  if ((B.extras || []).includes("Jalapeños")){
    const jm = [0x4c8b36, 0x63a145].map(c => b3phys(THREE, c, 0.38, { clearcoat: 0.55, clearcoatRoughness: 0.25 }));
    for (let i = 0; i < 9; i++){
      const a = i * 2.399963 + 0.5, rr = 0.22 + (i % 3) * 0.17;
      const ring = b3T(THREE, b3sharedGeo("jalapeno-ring", () => new THREE.TorusGeometry(0.062, 0.023, 8, 22)), jm[i % 2],
        Math.cos(a) * rr, plan.topY + 0.012 + (i % 2) * 0.018, Math.sin(a) * rr, true, true);
      ring.rotation.set(Math.PI / 2 + (b3rand(i) - 0.5) * 0.5, 0, (b3rand(i + 3) - 0.5) * 0.5);
      ring.scale.z = 0.72;
      root.add(ring);
    }
  }

  /* top bun: domed sesame crown sitting on the stack */
  const topG = new THREE.Group(); topG.position.y = plan.topY;
  const topMat = b3phys(THREE, 0xd4863c, 0.44, { clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.85, sheen: 0.45, sheenRoughness: 0.45 });
  topMat.sheenColor = new THREE.Color(0xffd094);
  if (ripple){ topMat.bumpMap = ripple; topMat.bumpScale = 0.02; }
  const topProf = [[0.001, 0], [0.76, 0], [0.82, 0.03], [0.83, 0.10], [0.79, 0.20], [0.70, 0.32], [0.56, 0.44], [0.38, 0.53], [0.20, 0.58], [0.001, 0.605]].map(q => new THREE.Vector2(q[0], q[1]));
  const topBun = b3T(THREE, new THREE.LatheGeometry(topProf, 60), topMat); topG.add(topBun);
  const topFace = b3T(THREE, new THREE.CircleGeometry(0.755, 56), crumb, 0, -0.004, 0); topFace.rotation.x = Math.PI / 2; topG.add(topFace);
  /* sesame seeds following the dome normal */
  const seedMat = b3phys(THREE, 0xf0d9a4, 0.52, { clearcoat: 0.25, envMapIntensity: 0.6 });
  const seedGeo = b3sesameGeo(THREE);
  for (let i = 0; i < 64; i++){
    const a = i * 2.399963 + 0.7, t = Math.sqrt((i + 0.5) / 64) * 0.80;
    const rr = t * 0.83, y = b3bunDomeY(rr) + 0.004;
    const e = 0.02;
    const dy = (b3bunDomeY(rr + e) - b3bunDomeY(Math.max(0, rr - e))) / (rr > e ? 2 * e : e);
    const nx = Math.cos(a) * -dy, nz = Math.sin(a) * -dy, nn = Math.hypot(nx, 1, nz);
    const n = new THREE.Vector3(nx / nn, 1 / nn, nz / nn);
    const seed = new THREE.Mesh(seedGeo, seedMat);
    const sc = 0.82 + b3rand(i * 1.9) * 0.42;
    seed.scale.setScalar(sc);
    b3seat(THREE, seed, new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), n, a + 1.2 + b3rand(i) * 0.8, 0.1);
    seed.castShadow = false; seed.receiveShadow = true;
    topG.add(seed);
  }
  root.add(topG);
}

/* ---------- SANDWICH ---------- */
function b3sandwichPlan(){
  const ex = B.extras || [];
  const has = n => ex.indexOf(n) >= 0;
  const p = { baseY: 0.20 };
  let y = 0.20;
  p.cornY = null; p.cheeseY = null; p.paneerY = null; p.hashY = null; p.extraCornY = null;
  if (/Corn/i.test(B.base)){ p.cornY = y; y += 0.175; }
  else { p.vegY = y; y += 0.165; }
  if (has("Grilled paneer")){ p.paneerY = y; y += 0.155; }
  if (has("Hash brown")){ p.hashY = y; y += 0.145; }
  if (has("Extra cheese")){ p.cheeseY = y; y += 0.10; }
  if (has("Extra corn")){ p.extraCornY = y; y += 0.085; }
  p.topY = y + 0.01;
  return p;
}
function b3buildSandwichBase(THREE, root){
  const plan = b3sandwichPlan();
  const ripple = b3waffleRipple(THREE);
  const crustMat = new THREE.MeshPhysicalMaterial({
    color: 0xb87a3c, roughness: 0.62, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.45, envMapIntensity: 0.55
  });
  if (ripple){ crustMat.bumpMap = ripple; crustMat.bumpScale = 0.028; }
  crustMat.bumpMap = ripple || null;
  const crumbMat = new THREE.MeshPhysicalMaterial({
    color: 0xeed1a0, roughness: 0.78, metalness: 0, clearcoat: 0.08, envMapIntensity: 0.4
  });
  if (ripple){ crumbMat.bumpMap = ripple; crumbMat.bumpScale = 0.03; }
  const crustDark = new THREE.MeshStandardMaterial({ color: 0x6b3c1a, roughness: 0.78 });
  const toastMat = new THREE.MeshStandardMaterial({ color: 0xc9964f, roughness: 0.75, transparent: true, opacity: 0.75 });

  /* a toast slice = crust frame + crumb face on top & bottom + toasted mottling */
  const toastSlice = (topFace, seed) => {
    const g = new THREE.Group();
    const W = 1.50, H = 0.20, D = 1.50, R = 0.16;
    const crust = b3T(THREE, b3rbox(THREE, W, H, D, R), crustMat); g.add(crust);
    /* domed top of a real loaf slice: slightly higher in the middle */
    const crumbGeo = b3rbox(THREE, W - 0.20, 0.05, D - 0.20, 0.10);
    const c1 = b3T(THREE, crumbGeo, crumbMat, 0, H / 2 - 0.004, 0, false, true); g.add(c1);
    const c2 = b3T(THREE, crumbGeo, crumbMat, 0, -H / 2 + 0.004, 0, false, true); g.add(c2);
    /* golden toasted patches */
    const mottGeo = b3sharedGeo("toast-mott", () => new THREE.CircleGeometry(1, 14));
    for (let i = 0; i < 16; i++){
      const a = i * 2.399963 + seed, rr = 0.12 + b3rand(i * 1.7 + seed) * 0.5;
      const m = b3T(THREE, mottGeo, toastMat, Math.cos(a) * rr, H / 2 + 0.023, Math.sin(a) * rr, false, false);
      m.rotation.x = -Math.PI / 2; m.rotation.z = b3rand(i + seed) * 6;
      m.scale.set(0.10 + b3rand(i * 2.1) * 0.12, 0.06 + b3rand(i * 2.9) * 0.08, 1);
      g.add(m);
    }
    if (topFace){
      /* pan-toasted diagonal grill marks pressed flush into the top crumb:
         each bar is clipped to the chord of the crumb square so nothing
         overhangs the crust or stands proud of the toast */
      const half = 0.55, nrm = Math.SQRT1_2;
      for (let k = -2; k <= 2; k++){
        const d = k * 0.21;
        const len = Math.max(0.14, 2 * (half * Math.SQRT2 - Math.abs(d)) - 0.04);
        const bar = b3T(THREE, b3rbox(THREE, len, 0.010, 0.050, 0.020), crustDark,
          -d * nrm, H / 2 + 0.018, d * nrm, false, false);
        bar.rotation.y = -Math.PI / 4;
        g.add(bar);
      }
    }
    return g;
  };

  /* bottom slice */
  root.add(toastSlice(false, 1.1));

  /* filling slabs */
  const cornCols = [0xf3c63c, 0xf6d35a, 0xe9b52d];
  const vegCols = { pea: 0x6f9f3e, carrot: 0xe0782a, bean: 0x527f35, potato: 0xe9d08e, corn: 0xf2c33c };
  const cheeseMat = (col, rough) => {
    const m = b3phys(THREE, col, rough == null ? 0.30 : rough, { clearcoat: 0.6, clearcoatRoughness: 0.22, envMapIntensity: 0.85, sheen: 0.35, sheenRoughness: 0.5 });
    m.sheenColor = new THREE.Color(0xffe3a0);
    return m;
  };
  const cornKernelGeo = b3sharedGeo("corn-kernel", () => { const s = new THREE.SphereGeometry(0.052, 14, 10); s.scale(1.0, 0.78, 1.18); return s; });
  const creamMat = cheeseMat(0xf4c23f, 0.34);
  const fillSlab = (y, h, col, seed, kind) => {
    const g = new THREE.Group(); g.position.y = y;
    const m = cheeseMat(col, 0.30);
    if (ripple){ m.bumpMap = ripple; m.bumpScale = 0.02; }
    /* melted filling slab slightly wider than the crumb so it oozes out of the toast */
    const slab = b3T(THREE, b3rbox(THREE, 1.40, h, 1.40, 0.075), m, 0, h / 2, 0);
    { /* ooze wobble */
      const p = slab.geometry.attributes.position;
      for (let i = 0; i < p.count; i++){
        const x = p.getX(i), yy = p.getY(i), z = p.getZ(i);
        const a = Math.atan2(z, x), rr = Math.hypot(x, z);
        const k = 1 + 0.035 * Math.sin(a * 4 + seed) * Math.min(1, rr / 0.62) + 0.02 * Math.sin(a * 7 + seed * 2);
        p.setXYZ(i, x * k, yy + 0.012 * Math.sin(a * 5 + seed) * Math.max(0, rr - 0.5), z * k);
      }
      slab.geometry.computeVertexNormals();
    }
    g.add(slab);
    /* rounded melted corners peeking past the toast edges */
    for (let k = 0; k < 4; k++){
      const a = k * Math.PI / 2 + Math.PI / 4;
      const drip = b3T(THREE, b3sharedGeo("cheese-ooze", () => { const s = new THREE.SphereGeometry(0.16, 18, 12); s.scale(1.0, 0.55, 0.85); return s; }),
        m, Math.cos(a) * 0.69, h * 0.34 - 0.035 * (k % 2), Math.sin(a) * 0.69);
      drip.rotation.y = -a + Math.PI / 2;
      g.add(drip);
    }
    return { g, m };
  };
  const scatterBits = (g, y, kind, seed) => {
    /* kernels / diced veg pressed into and heaped on the filling layer */
    const cols = kind === "corn" ? cornCols : [vegCols.pea, vegCols.carrot, vegCols.potato, vegCols.corn, vegCols.bean];
    const gm = cols.map(c => b3phys(THREE, c, 0.36, { clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.8 }));
    for (let i = 0; i < 46; i++){
      const a = i * 2.399963 + seed, rad = 0.08 + b3rand(i * 1.9 + seed) * 0.70;
      const edge = i % 4 === 0;
      const m = new THREE.Mesh(cornKernelGeo, gm[i % gm.length]);
      if (edge){ m.position.set(Math.cos(a) * 0.70, 0.02 + b3rand(i + seed) * 0.03, Math.sin(a) * 0.70); m.rotation.y = -a; }
      else { m.position.set(Math.cos(a) * rad, y + 0.014, Math.sin(a) * rad); m.rotation.y = a * 1.5; m.rotation.z = (b3rand(i + 2) - 0.5) * 0.5; }
      const sc = 0.78 + b3rand(i * 2.6 + seed) * 0.35;
      m.scale.setScalar(sc);
      m.castShadow = false; g.add(m);
    }
  };
  /* primary filling from the base */
  if (plan.cornY !== null){
    const f = fillSlab(plan.cornY, 0.175, 0xf0b83a, 1.4, "corn");
    scatterBits(f.g, 0.155, "corn", 1.4);
    root.add(f.g);
  } else {
    const f = fillSlab(plan.vegY, 0.165, 0xe8a434, 2.3, "veg");
    scatterBits(f.g, 0.150, "veg", 2.3);
    root.add(f.g);
  }
  /* extras, in stack order */
  if (plan.paneerY !== null){
    const g = new THREE.Group(); g.position.y = plan.paneerY;
    const pm = b3phys(THREE, 0xf2e4c6, 0.58, { clearcoat: 0.22, clearcoatRoughness: 0.4, envMapIntensity: 0.6 });
    if (ripple){ pm.bumpMap = ripple; pm.bumpScale = 0.02; }
    const slab = b3T(THREE, b3rbox(THREE, 1.34, 0.145, 1.34, 0.05), pm, 0, 0.0725, 0); g.add(slab);
    /* golden griddle sear on the paneer */
    const searMat = new THREE.MeshStandardMaterial({ color: 0x995e25, roughness: 0.72 });
    const nrm = Math.SQRT1_2;
    for (let k = -2; k <= 2; k++){
      const d = k * 0.19;
      const len = Math.max(0.14, 2 * (0.53 * Math.SQRT2 - Math.abs(d)) - 0.04);
      const bar = b3T(THREE, b3rbox(THREE, len, 0.010, 0.050, 0.018), searMat, -d * nrm, 0.142, d * nrm, false, false);
      bar.rotation.y = -Math.PI / 4; g.add(bar);
    }
    root.add(g);
  }
  if (plan.hashY !== null){
    const g = new THREE.Group(); g.position.y = plan.hashY;
    const hm = b3phys(THREE, 0xcc8f42, 0.82, { envMapIntensity: 0.45 });
    if (ripple){ hm.bumpMap = ripple; hm.bumpScale = 0.04; }
    g.add(b3T(THREE, b3rbox(THREE, 1.38, 0.135, 1.38, 0.05), hm, 0, 0.0675, 0));
    root.add(g);
  }
  if (plan.cheeseY !== null){
    const f = fillSlab(plan.cheeseY, 0.07, 0xf3a82c, 4.6, "cheese");
    root.add(f.g);
  }
  if (plan.extraCornY !== null){
    const g = new THREE.Group(); g.position.y = plan.extraCornY;
    const cm = cheeseMat(0xf2be42, 0.36);
    g.add(b3T(THREE, b3rbox(THREE, 1.32, 0.07, 1.32, 0.035), cm, 0, 0.035, 0));
    scatterBits(g, 0.055, "corn", 5.2);
    root.add(g);
  }
  if ((B.extras || []).includes("Jalapeños")){
    const jm = [0x4c8b36, 0x63a145].map(c => b3phys(THREE, c, 0.38, { clearcoat: 0.55, clearcoatRoughness: 0.25 }));
    const jg = b3sharedGeo("jalapeno-ring", () => new THREE.TorusGeometry(0.062, 0.023, 8, 22));
    for (let i = 0; i < 8; i++){
      const edge = i < 3;
      const x = edge ? (i === 0 ? 0.66 : i === 1 ? -0.66 : 0.1) : (b3rand(i * 1.3) - 0.5) * 1.1;
      const z = edge ? (i === 2 ? 0.68 : (b3rand(i + 2) - 0.5) * 0.9) : (b3rand(i * 2.1) - 0.5) * 1.1;
      const ring = b3T(THREE, jg, jm[i % 2], x, plan.topY - 0.005 + (edge ? -0.03 : 0.012), z, true, true);
      ring.rotation.set(Math.PI / 2 + (edge ? 0.9 : (b3rand(i) - 0.5) * 0.5), edge ? 0 : b3rand(i + 3) * 3, (b3rand(i + 4) - 0.5) * 0.5);
      ring.scale.z = 0.72;
      root.add(ring);
    }
  }

  /* top slice, nudged back & slightly askew so the filling shows */
  const top = toastSlice(true, 2.6);
  top.position.set(0.015, plan.topY + 0.10, -0.13);
  top.rotation.y = 0.055;
  root.add(top);
}

/* ---------- FRIES ---------- */
const B3_FRIES = { W:1.56, D:1.08, FH:0.56, BH:0.98, T:0.05 };
function b3friesMoundY(x, z){
  const q = Math.min(1, Math.hypot(x / 0.66, (z + 0.02) / 0.50));
  return 0.84 + 0.27 * Math.pow(Math.max(0, 1 - q * q), 0.8) + 0.035 * Math.sin(x * 7 + z * 5 + 1.3);
}
function b3friesBandTex(THREE){
  if (b3friesBandTex.t) return b3friesBandTex.t;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 176;
  const x = c.getContext("2d");
  x.fillStyle = "#17867d"; x.fillRect(0, 0, 1024, 176);
  x.fillStyle = "#f5b52e"; x.fillRect(0, 0, 1024, 12); x.fillRect(0, 164, 1024, 12);
  x.fillStyle = "#fff6e2"; x.font = "900 100px 'Segoe UI', Arial, sans-serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText("MANGO'S  \u00b7  FRIES", 512, 92);
  const t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; b3friesBandTex.t = t; return t;
}
function b3fryGeos(THREE){
  const key = "fry-geos";
  if (B3_SHARED_GEO[key]) return B3_SHARED_GEO[key].userData.list;
  const list = [0.62, 0.72, 0.82, 0.92].map(L => b3rbox(THREE, 0.064, L, 0.060, 0.012));
  const holder = { userData:{ list: list } };
  list.forEach(g => { g.userData.b3cached = true; });
  B3_SHARED_GEO[key] = holder;
  return list;
}
function b3friesCheeseDrape(THREE, mat, seed, ext, lift){
  const AZ = 72, RA = 14, pos = [], idx = [];
  const sd = seed || 1, e = ext || 1, lf = lift || 0.05;
  for (let i = 0; i <= RA; i++){
    const r = i / RA;
    for (let j = 0; j < AZ; j++){
      const a = j / AZ * Math.PI * 2;
      const R = 1 + 0.11 * Math.sin(a * 3 + sd) + 0.07 * Math.sin(a * 5 - sd * 1.7) + 0.035 * Math.sin(a * 9 + sd * 0.6);
      const x = Math.cos(a) * r * R * 0.63 * e, z = Math.sin(a) * r * R * 0.46 * e;
      const y = b3friesMoundY(x * 0.92, z * 0.92) + lf + 0.035 * (1 - Math.pow(r, 1.6)) +
        0.010 * Math.sin(x * 11 + sd) * Math.sin(z * 9 - sd) - 0.055 * Math.pow(r, 3);
      pos.push(x, y, z);
    }
    if (i < RA){
      for (let j = 0; j < AZ; j++){
        const j2 = (j + 1) % AZ;
        const a0 = i * AZ + j, a1 = i * AZ + j2, b0 = (i + 1) * AZ + j, b1 = (i + 1) * AZ + j2;
        idx.push(a0, a1, b0, a1, b1, b0);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = b3T(THREE, geo, mat); return m;
}
function b3buildFriesBase(THREE, root){
  const F = B3_FRIES, t = F.T;
  const ripple = b3waffleRipple(THREE);
  const paperMat = b3phys(THREE, 0xc8442b, 0.66, { clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.5 });
  if (ripple){ paperMat.bumpMap = ripple; paperMat.bumpScale = 0.02; }
  const linerMat = b3phys(THREE, 0xf4e6c6, 0.78, { clearcoat: 0.06, envMapIntensity: 0.4 });
  if (ripple){ linerMat.bumpMap = ripple; linerMat.bumpScale = 0.03; }
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-F.D / 2, 0); sideShape.lineTo(F.D / 2, 0);
  sideShape.lineTo(F.D / 2, F.FH); sideShape.lineTo(-F.D / 2, F.BH); sideShape.closePath();
  for (const sx of [-1, 1]){
    const geo = new THREE.ExtrudeGeometry(sideShape, { depth: t, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 4 });
    geo.rotateY(Math.PI / 2);
    const m = b3T(THREE, geo, paperMat, sx * (F.W / 2 - t / 2) - t / 2, 0, 0);
    root.add(m);
    const lin = new THREE.Shape();
    lin.moveTo(-F.D / 2 + 0.09, 0.05); lin.lineTo(F.D / 2 - 0.09, 0.05);
    lin.lineTo(F.D / 2 - 0.09, F.FH - 0.07); lin.lineTo(-F.D / 2 + 0.09, F.BH - 0.09); lin.closePath();
    const lg = new THREE.ExtrudeGeometry(lin, { depth: 0.016, bevelEnabled: false });
    lg.rotateY(Math.PI / 2);
    const lm = b3T(THREE, lg, linerMat, sx * (F.W / 2 - t - 0.012) - 0.008, 0, 0, false, true);
    root.add(lm);
  }
  root.add(b3T(THREE, b3rbox(THREE, F.W, F.FH, t, 0.02), paperMat, 0, F.FH / 2, F.D / 2 - t / 2));
  root.add(b3T(THREE, b3rbox(THREE, F.W, F.BH, t, 0.02), paperMat, 0, F.BH / 2, -F.D / 2 + t / 2));
  root.add(b3T(THREE, b3rbox(THREE, F.W, t, F.D, 0.02), paperMat, 0, t / 2, 0));
  /* inner paper lining: bottom + inside walls */
  root.add(b3T(THREE, b3rbox(THREE, F.W - 0.12, 0.018, F.D - 0.12, 0.008), linerMat, 0, t + 0.01, 0, false, true));
  root.add(b3T(THREE, b3rbox(THREE, F.W - 0.12, F.FH - 0.10, 0.018, 0.008), linerMat, 0, (F.FH - 0.10) / 2 + 0.05, F.D / 2 - t - 0.012, false, true));
  root.add(b3T(THREE, b3rbox(THREE, F.W - 0.12, F.BH - 0.12, 0.018, 0.008), linerMat, 0, (F.BH - 0.12) / 2 + 0.06, -F.D / 2 + t + 0.012, false, true));
  /* printed band across the front */
  const bandMat = new THREE.MeshStandardMaterial({ map: b3friesBandTex(THREE), roughness: 0.62, metalness: 0 });
  const band = b3T(THREE, new THREE.PlaneGeometry(F.W - 0.14, 0.205), bandMat, 0, F.FH * 0.56, F.D / 2 + 0.004, false, false);
  root.add(band);

  /* fries: three heaped tiers of slim golden fries leaning out of the carton */
  const fryKinds = /Chilli/i.test(B.base) ? [0xe09420, 0xd18416, 0xe8a42c, 0xc27412]
    : /Peri Peri/i.test(B.base) ? [0xd9861c, 0xcb7814, 0xe09226, 0xbe6c10]
    : [0xe6a42a, 0xda941e, 0xecb23e, 0xcc8416];
  const fryMats = fryKinds.map(c => {
    const m = b3phys(THREE, c, 0.58, { clearcoat: 0.10, clearcoatRoughness: 0.42, envMapIntensity: 0.5, sheen: 0.18, sheenRoughness: 0.55 });
    m.sheenColor = new THREE.Color(0xffd68a);
    if (ripple){ m.bumpMap = ripple; m.bumpScale = 0.020; }
    return m;
  });
  const geos = b3fryGeos(THREE);
  const FRY_L = [0.62, 0.72, 0.82, 0.92];
  const up = new THREE.Vector3(0, 1, 0);
  const addFry = (i, base, dir, gi, mi) => {
    const m = new THREE.Mesh(geos[gi % 4], fryMats[mi % 4]);
    const L = FRY_L[gi % 4];
    m.position.copy(base).addScaledVector(dir, L / 2);
    m.quaternion.setFromUnitVectors(up, dir);
    m.rotateY(b3rand(i * 7.1 + 2) * 6.28);
    m.scale.set(0.90 + b3rand(i * 1.3) * 0.20, 1, 0.90 + b3rand(i * 2.7) * 0.20);
    m.castShadow = true; m.receiveShadow = true;
    root.add(m);
  };
  /* tier 1: standing in the carton, fanning outward */
  for (let i = 0; i < 64; i++){
    const x = (b3rand(i * 1.71 + 1.1) - 0.5) * 1.12, z = (b3rand(i * 2.31 + 2.7) - 0.5) * 0.68 - 0.03;
    const yaw = Math.atan2(z, x) + (b3rand(i * 3.3 + 0.4) - 0.5) * 1.6;
    const lean = 0.03 + b3rand(i * 4.7 + 5.2) * 0.22;
    const dir = new THREE.Vector3(Math.sin(lean) * Math.cos(yaw), Math.cos(lean), Math.sin(lean) * Math.sin(yaw)).normalize();
    addFry(i, new THREE.Vector3(x * 0.82, 0.12 + b3rand(i * 5.9 + 0.8) * 0.30, z * 0.82), dir, Math.floor(b3rand(i * 6.1 + 3) * 4), i);
  }
  /* tier 2: leaning crisscross over the middle of the heap */
  for (let i = 0; i < 44; i++){
    const x = (b3rand(i * 1.31 + 8.2) - 0.5) * 0.98, z = (b3rand(i * 2.71 + 4.4) - 0.5) * 0.60 - 0.03;
    const yaw = b3rand(i * 3.9 + 1.7) * Math.PI * 2;
    const lean = 0.24 + b3rand(i * 4.4 + 6.1) * 0.38;
    const dir = new THREE.Vector3(Math.sin(lean) * Math.cos(yaw), Math.cos(lean), Math.sin(lean) * Math.sin(yaw)).normalize();
    addFry(i + 70, new THREE.Vector3(x * 0.78, 0.40 + b3rand(i * 5.1 + 2.2) * 0.24, z * 0.76), dir, Math.floor(b3rand(i * 6.7 + 1) * 4), i + 1);
  }
  /* tier 3: top sprawl resting on the mound */
  for (let i = 0; i < 24; i++){
    const x = (b3rand(i * 1.91 + 3.3) - 0.5) * 0.84, z = (b3rand(i * 2.93 + 5.5) - 0.5) * 0.52 - 0.02;
    const yaw = b3rand(i * 3.7 + 2.9) * Math.PI * 2;
    const lean = 0.48 + b3rand(i * 4.9 + 7.3) * 0.36;
    const dir = new THREE.Vector3(Math.sin(lean) * Math.cos(yaw), Math.cos(lean), Math.sin(lean) * Math.sin(yaw)).normalize();
    addFry(i + 120, new THREE.Vector3(x * 0.72, 0.64 + b3rand(i * 5.3 + 1.9) * 0.16, z * 0.72), dir, Math.floor(b3rand(i * 6.3 + 4) * 4), i + 2);
  }
  /* the cheese blanket, if any, sits over the fries; these helpers put
     seasoning and toppings on top of the blanket instead of under it */
  const cheeseBase = /Cheese/i.test(B.base);
  const hasDrape = cheeseBase || (B.extras || []).includes("Chilli Cheese");
  const drapeY = (x, z) => {
    const q = Math.min(1, Math.hypot(x / 0.60, z / 0.44));
    return b3friesMoundY(x * 0.92, z * 0.92) + 0.055 + 0.035 * (1 - Math.pow(q, 1.6)) - 0.055 * q * q * q;
  };
  const topYAt = (x, z) => hasDrape ? drapeY(x, z) + 0.016 : b3friesMoundY(x, z) + 0.080;
  /* seasoning specks */
  const specMatPeri = [0xd94d1e, 0xb93517, 0xf08a2a, 0x4f7a2e].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  const specMatSalt = new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.5 });
  const speckGeo = b3sharedGeo("fry-speck", () => new THREE.SphereGeometry(0.016, 6, 5));
  const peri = /Peri Peri/i.test(B.base) || (B.extras || []).includes("Peri peri dust");
  const chilli = /Chilli/i.test(B.base);
  const saltN = (peri || chilli) ? 40 : 80;
  for (let i = 0; i < saltN; i++){
    const x = (b3rand(i * 1.13 + 0.7) - 0.5) * 0.92, z = (b3rand(i * 2.17 + 3.1) - 0.5) * 0.58 - 0.02;
    const m = new THREE.Mesh(speckGeo, specMatSalt);
    const yy = hasDrape ? topYAt(x, z) + 0.004 + b3rand(i * 3.1) * (1 - Math.min(1, Math.hypot(x / 0.6, z / 0.44))) * 0.03
      : b3friesMoundY(x, z) + 0.015 + b3rand(i * 3.1) * 0.06;
    m.position.set(x, yy, z);
    m.scale.setScalar(0.55 + b3rand(i * 4.2) * 0.5);
    m.castShadow = false; root.add(m);
  }
  if (peri){
    const extra = (B.extras || []).includes("Peri peri dust") ? 150 : 110;
    for (let i = 0; i < extra; i++){
      const x = (b3rand(i * 1.37 + 4.4) - 0.5) * 0.98, z = (b3rand(i * 2.47 + 1.9) - 0.5) * 0.62 - 0.02;
      const m = new THREE.Mesh(speckGeo, specMatPeri[i % 4]);
      const yy = hasDrape ? topYAt(x, z) + 0.004 + b3rand(i * 3.3 + 1.1) * (1 - Math.min(1, Math.hypot(x / 0.6, z / 0.44))) * 0.028
        : b3friesMoundY(x, z) + 0.012 + b3rand(i * 3.3 + 1.1) * 0.07;
      m.position.set(x, yy, z);
      m.scale.setScalar(0.65 + b3rand(i * 4.1 + 2) * 0.65);
      m.castShadow = false; root.add(m);
    }
  }

  /* cheese blanket included with the cheese fries */
  const chMat = () => {
    const m = b3phys(THREE, 0xf0a21c, 0.22, { clearcoat: 0.85, clearcoatRoughness: 0.14, envMapIntensity: 0.9, side: THREE.DoubleSide, sheen: 0.3, sheenRoughness: 0.4 });
    m.sheenColor = new THREE.Color(0xffd98a);
    const n = b3t("sauce-n", { rep: 2.5 });
    if (n){ m.normalMap = n; m.normalScale = new THREE.Vector2(0.5, 0.5); }
    return m;
  };
  if (hasDrape){
    root.add(b3friesCheeseDrape(THREE, chMat(), 2.2, 0.95, 0.055));
  }
  if ((B.extras || []).includes("Extra cheese sauce")){
    root.add(b3friesCheeseDrape(THREE, chMat(), 4.9, 0.86, 0.085));
    /* a thick second pour swirled loosely over the middle */
    const pm = b3phys(THREE, 0xf3a922, 0.16, { clearcoat: 0.92, clearcoatRoughness: 0.1, envMapIntensity: 0.95 });
    const ctrl = [];
    for (let j = 0; j <= 40; j++){
      const u = j / 40, a = u * Math.PI * 2 * 1.55 + 0.5, rr = 0.32 * (1 - u * 0.84);
      const x = 0.05 + Math.cos(a) * rr, z = 0.02 + Math.sin(a) * rr * 0.78;
      ctrl.push(new THREE.Vector3(x, b3friesMoundY(x * 0.9, z * 0.9) + 0.130, z));
    }
    root.add(b3sauceRibbon(THREE, ctrl, {
      material: pm, segs: 90, ring: 10, width: 0.078, thick: 0.052, flat: 0.45, endPow: 0.30, thickPow: 0.45, uvLen: 8, up: up,
      widthFn: u => 0.72 + 0.34 * Math.sin(Math.PI * u)
    }));
  }
  if (chilli){
    const jm = [0x4c8b36, 0x6aa848].map(c => b3phys(THREE, c, 0.36, { clearcoat: 0.55, clearcoatRoughness: 0.24 }));
    const jg = b3sharedGeo("jalapeno-ring", () => new THREE.TorusGeometry(0.062, 0.023, 8, 22));
    for (let i = 0; i < 9; i++){
      const x = (b3rand(i * 1.7 + 2.4) - 0.5) * 0.84, z = (b3rand(i * 2.3 + 5.1) - 0.5) * 0.52;
      const ring = b3T(THREE, jg, jm[i % 2], x, topYAt(x, z) + 0.012 + b3rand(i * 3.7) * 0.018, z);
      ring.rotation.set(Math.PI / 2 + (b3rand(i) - 0.5) * 0.5, b3rand(i + 3) * 3, (b3rand(i + 4) - 0.5) * 0.5);
      ring.scale.z = 0.72; root.add(ring);
    }
    const flakeGeo = b3sharedGeo("chilli-flake", () => { const s = b3rbox(THREE, 0.05, 0.012, 0.03, 0.006); return s; });
    const flakeMat = new THREE.MeshStandardMaterial({ color: 0xb22a1b, roughness: 0.6 });
    for (let i = 0; i < 30; i++){
      const x = (b3rand(i * 1.3 + 6.6) - 0.5) * 0.88, z = (b3rand(i * 2.9 + 3.2) - 0.5) * 0.56;
      const f = b3T(THREE, flakeGeo, flakeMat, x, topYAt(x, z) + 0.008 + b3rand(i * 4.1) * 0.012, z, false, false);
      f.rotation.set(b3rand(i) * 0.8, b3rand(i + 1) * 6.28, b3rand(i + 2) * 0.8);
      f.scale.setScalar(0.75 + b3rand(i + 3) * 0.6); root.add(f);
    }
  }
  /* crispy onion (extra) */
  if ((B.extras || []).includes("Crispy onion")){
    const om = [0xc98b46, 0xb27431, 0xdaa25c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }));
    for (let i = 0; i < 16; i++){
      const rr = 0.10 + (i % 4) * 0.025, arc = 1.5 + b3rand(i * 1.4 + 9) * 1.3;
      const x = (b3rand(i * 1.9 + 3.5) - 0.5) * 0.72, z = (b3rand(i * 2.7 + 1.2) - 0.5) * 0.46 - 0.02;
      const ring = b3T(THREE, new THREE.TorusGeometry(rr, 0.024, 6, 16, arc), om[i % 3], x, topYAt(x, z) + 0.020 + b3rand(i * 2.2) * 0.030, z);
      ring.rotation.set(Math.PI / 2 + (b3rand(i + 1) - 0.5) * 0.9, b3rand(i + 5) * 6.28, (b3rand(i + 6) - 0.5) * 0.8);
      root.add(ring);
    }
  }
  /* extra dip: a little ceramic ramekin of ketchup beside the carton */
  if ((B.extras || []).includes("Extra dip")){
    const rg = new THREE.Group(); rg.position.set(-1.02, 0, 0.44);
    const cer = b3phys(THREE, 0xf7f1e6, 0.28, { clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 0.9 });
    const prof = [[0.001, 0.0], [0.165, 0.0], [0.175, 0.02], [0.225, 0.10], [0.245, 0.165], [0.235, 0.172], [0.215, 0.168], [0.195, 0.10], [0.145, 0.045], [0.001, 0.042]].map(q => new THREE.Vector2(q[0], q[1]));
    rg.add(b3T(THREE, new THREE.LatheGeometry(prof, 44), cer));
    const dipMat = b3phys(THREE, 0xa81c12, 0.20, { clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 0.95 });
    const dip = b3T(THREE, new THREE.CircleGeometry(0.205, 36), dipMat, 0, 0.132, 0); dip.rotation.x = -Math.PI / 2; rg.add(dip);
    const swirl = b3T(THREE, new THREE.TorusGeometry(0.10, 0.018, 8, 28), dipMat, 0.02, 0.138, -0.01); swirl.rotation.x = Math.PI / 2; rg.add(swirl);
    root.add(rg);
  }
}

/* ---------- SHAKE ---------- */
const B3_SHAKE_R = [[0.26, 0.22], [0.28, 0.32], [0.36, 0.44], [0.45, 0.72], [0.53, 1.20], [0.59, 1.75], [0.625, 2.20], [0.64, 2.34], [0.645, 2.39]];
function b3shakeInnerR(y){
  const P = B3_SHAKE_R;
  if (y <= P[0][1]) return P[0][0];
  for (let i = 0; i < P.length - 1; i++){
    if (y <= P[i + 1][1]){
      const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1]);
      return P[i][0] + (P[i + 1][0] - P[i][0]) * t;
    }
  }
  return P[P.length - 1][0];
}
function b3shakeTops(){
  const tops = [{ x:0, y:2.578, z:0, s:0.82 }];
  if ((B.extras || []).includes("Extra scoop")) tops.push({ x:-0.36, y:2.74, z:-0.14, s:0.46 });
  return tops;
}
function b3buildShakeBase(THREE, root){
  const baseCol = b3num(b3shakeColor(B.base));
  const col = new THREE.Color(baseCol);
  /* real refractive soda-fountain glass */
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2fbff, roughness: 0.04, metalness: 0, ior: 1.46,
    transmission: 0.93, thickness: 0.20, envMapIntensity: 1.65,
    clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1,
    attenuationColor: new THREE.Color(0xd7eff5), attenuationDistance: 2.6
  });
  const glassProf = [
    [0.46, 0.0], [0.52, 0.02], [0.53, 0.06], [0.49, 0.11], [0.35, 0.17], [0.28, 0.24], [0.275, 0.31],
    [0.35, 0.41], [0.46, 0.66], [0.545, 1.05], [0.605, 1.50], [0.648, 1.95], [0.675, 2.25], [0.688, 2.37], [0.69, 2.385]
  ].map(q => new THREE.Vector2(q[0], q[1]));
  const glass = b3T(THREE, new THREE.LatheGeometry(glassProf, 76), glassMat); root.add(glass);
  const ringMat = b3phys(THREE, 0xffffff, 0.05, { clearcoat: 1, envMapIntensity: 1.8 });
  const rim = b3T(THREE, new THREE.TorusGeometry(0.688, 0.026, 14, 88), ringMat, 0, 2.384, 0);
  rim.rotation.x = Math.PI / 2; root.add(rim);
  const footRing = b3T(THREE, new THREE.TorusGeometry(0.505, 0.03, 12, 72), b3phys(THREE, 0xffffff, 0.06, { transparent: true, opacity: 0.85, clearcoat: 1, envMapIntensity: 1.5 }), 0, 0.035, 0);
  footRing.rotation.x = Math.PI / 2; root.add(footRing);
  /* soft reflection streaks on the glass wall */
  const streakProf = [];
  for (let i = 0; i <= 10; i++){
    const y = 0.68 + (1.98 - 0.68) * (i / 10);
    const r = 0.46 + (0.648 - 0.46) * Math.pow(Math.max(0, (y - 0.66) / (1.95 - 0.66)), 0.86) + 0.036;
    streakProf.push(new THREE.Vector2(r, y));
  }
  const streakMat = op => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  root.add(new THREE.Mesh(new THREE.LatheGeometry(streakProf, 10, -1.12, 0.22), streakMat(0.25)));
  root.add(new THREE.Mesh(new THREE.LatheGeometry(streakProf, 7, 0.78, 0.12), streakMat(0.15)));

  /* thick shake body up to the rim */
  const shakeMat = new THREE.MeshPhysicalMaterial({
    color: col, roughness: 0.52, metalness: 0, clearcoat: 0.30, clearcoatRoughness: 0.34,
    envMapIntensity: 0.62, sheen: 0.65, sheenRoughness: 0.48
  });
  shakeMat.sheenColor = col.clone().lerp(new THREE.Color(0xfff4e2), 0.42);
  const nrm = b3t("scoop-n", { rep: 2.2 });
  if (nrm){ shakeMat.normalMap = nrm; shakeMat.normalScale = new THREE.Vector2(0.55, 0.55); }
  if (typeof b3scoopBumpTex === "function"){ shakeMat.bumpMap = b3scoopBumpTex(THREE); shakeMat.bumpScale = 0.55; }
  const fillProf = [[0.001, 0.215], [0.25, 0.215]].concat(B3_SHAKE_R.slice(1).map(q => [q[0] - 0.036, q[1]])).map(q => new THREE.Vector2(q[0], q[1]));
  root.add(b3T(THREE, new THREE.LatheGeometry(fillProf, 64), shakeMat));
  /* swirled crown of thick shake rising above the rim */
  const domeProf = [[0.001, 2.30], [0.60, 2.30], [0.642, 2.385], [0.632, 2.44], [0.575, 2.505], [0.47, 2.565], [0.32, 2.615], [0.16, 2.645], [0.001, 2.652]].map(q => new THREE.Vector2(q[0], q[1]));
  root.add(b3T(THREE, new THREE.LatheGeometry(domeProf, 64), shakeMat));
  /* piped swirl ridge: a fat spiral of shake curling to the peak */
  const pts = [];
  for (let i = 0; i <= 46; i++){
    const u = i / 46, a = u * Math.PI * 2 * 2.15 + 0.5;
    const rr = 0.545 * Math.pow(1 - u, 0.84) + 0.03;
    pts.push(new THREE.Vector3(Math.cos(a) * rr, 2.45 + 0.235 * Math.pow(u, 0.92), Math.sin(a) * rr * 0.94));
  }
  const swirlCurve = new THREE.CatmullRomCurve3(pts);
  const swirl = b3T(THREE, new THREE.TubeGeometry(swirlCurve, 90, 0.086, 12, false), shakeMat);
  root.add(swirl);
  /* little peak curl on top */
  const peak = b3T(THREE, new THREE.SphereGeometry(0.075, 18, 14), shakeMat, pts[46].x, pts[46].y + 0.045, pts[46].z);
  peak.scale.set(0.92, 1.25, 0.92); root.add(peak);

  /* striped paper straw leaning out of the shake */
  const straw = new THREE.Group();
  const SEG = 18, SL = 1.30, sr = 0.050;
  const cA = new THREE.MeshPhysicalMaterial({ color: 0xf7b52c, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
  const cB = new THREE.MeshPhysicalMaterial({ color: 0xfff6e6, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
  const segGeo = new THREE.CylinderGeometry(sr, sr, SL / SEG + 0.002, 22, 1, true);
  for (let i = 0; i < SEG; i++){
    const seg = b3T(THREE, segGeo, i % 2 ? cB : cA, 0, -SL / 2 + (i + 0.5) * SL / SEG, 0);
    straw.add(seg);
  }
  const mouth = b3T(THREE, new THREE.CircleGeometry(sr - 0.008, 22), new THREE.MeshStandardMaterial({ color: 0x6e3d22, roughness: 0.8, side: THREE.DoubleSide }), 0, SL / 2 + 0.001, 0, false, false);
  mouth.rotation.x = -Math.PI / 2; straw.add(mouth);
  const strawTop = new THREE.Vector3(0.40, 3.26, 0.20), strawBot = new THREE.Vector3(0.16, 1.95, 0.06);
  straw.position.copy(strawTop).add(strawBot).multiplyScalar(0.5);
  straw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), strawTop.clone().sub(strawBot).normalize());
  root.add(straw);

  /* blend extras */
  const extras = B.extras || [];
  if (extras.includes("Extra scoop")){
    const scMat = b3scoopMat(THREE, 0xf6e7c8, "Vanilla");
    const scGeo = b3scoopGeo(THREE, 2.6, false);
    scGeo.userData.b3cached = true;
    const sc = b3T(THREE, scGeo, scMat, -0.36, 2.74, -0.14);
    sc.scale.setScalar(0.46); sc.rotation.set(0.12, 0.9, 0.06);
    if (typeof b3addChips === "function") b3addChips(THREE, sc, "Vanilla", 2.6);
    root.add(sc);
  }
  const topY = 2.64;
  if (extras.includes("Oreo crumble")){
    const mats = [0x2f241f, 0x3c2d26, 0x231b17, 0xefe4d0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true }));
    const cg = b3sharedGeo("shake-crumb", () => { const s = new THREE.DodecahedronGeometry(0.036, 0); return s; });
    for (let i = 0; i < 42; i++){
      const a = i * 2.399963, rr = 0.05 + Math.sqrt((i + 0.5) / 42) * 0.50;
      const y = 2.50 + 0.21 * Math.max(0, 1 - Math.pow(rr / 0.56, 1.9)) + b3rand(i * 1.7) * 0.03;
      const m = b3T(THREE, cg, mats[i % 4], Math.cos(a) * rr, y, Math.sin(a) * rr, false, true);
      m.scale.setScalar(0.6 + b3rand(i * 2.3) * 0.7); m.rotation.set(b3rand(i) * 3, b3rand(i + 1) * 3, b3rand(i + 2) * 3);
      root.add(m);
    }
  }
  if (extras.includes("Dry fruits")){
    const almondMat = b3phys(THREE, 0xe7d1a6, 0.55, { clearcoat: 0.2 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9c6332, roughness: 0.7 });
    const almondGeo = b3sharedGeo("almond-sliver", () => { const s = new THREE.SphereGeometry(1, 14, 8); s.scale(0.045, 0.016, 0.085); return s; });
    const cashewGeo = b3sharedGeo("cashew", () => { const s = new THREE.TorusGeometry(0.052, 0.026, 8, 16, 2.4); s.scale(1, 1, 0.7); return s; });
    const pistaMat = b3phys(THREE, 0x9fc063, 0.5, { clearcoat: 0.3 });
    const raisonMat = b3phys(THREE, 0x4c2a26, 0.38, { clearcoat: 0.4 });
    for (let i = 0; i < 16; i++){
      const a = i * 2.399963 + 0.4, rr = 0.05 + Math.sqrt((i + 0.5) / 16) * 0.46;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const y = 2.50 + 0.21 * Math.max(0, 1 - Math.pow(rr / 0.56, 1.9)) + 0.03;
      if (i % 4 === 0){
        const c = b3T(THREE, cashewGeo, b3phys(THREE, 0xecd6a8, 0.5, { clearcoat: 0.25 }), x, y, z);
        c.rotation.set(b3rand(i) * 1.6 - 0.8, b3rand(i + 1) * 6.28, b3rand(i + 2) * 0.8); root.add(c);
      } else if (i % 4 === 1){
        const ra = b3T(THREE, b3sharedGeo("raisin", () => { const s = new THREE.SphereGeometry(0.045, 12, 9); s.scale(1.25, 0.8, 0.9); return s; }), raisonMat, x, y, z);
        ra.rotation.set(b3rand(i) * 2, b3rand(i + 1) * 6, b3rand(i + 2) * 2); root.add(ra);
      } else if (i % 4 === 2){
        const ps = b3T(THREE, b3sharedGeo("pista-bit", () => { const s = new THREE.SphereGeometry(0.04, 10, 8); s.scale(1.0, 0.6, 1.3); return s; }), pistaMat, x, y, z);
        ps.rotation.set(b3rand(i) * 2, b3rand(i + 1) * 6, 0); root.add(ps);
      } else {
        const al = b3T(THREE, almondGeo, almondMat, x, y, z);
        al.rotation.set(b3rand(i) * 1.4 - 0.7, b3rand(i + 1) * 6.28, b3rand(i + 2) - 0.5); root.add(al);
        const sk = b3T(THREE, almondGeo, skinMat, x, y, z, false, false);
        sk.scale.setScalar(0.96); sk.rotation.copy(al.rotation); sk.position.y += 0.006; root.add(sk);
      }
    }
  }
  if (extras.includes("Protein boost")){
    const pm = new THREE.MeshStandardMaterial({ color: 0xe8d5aa, roughness: 0.85 });
    const gm = b3sharedGeo("protein-bit", () => new THREE.SphereGeometry(0.024, 6, 5));
    for (let i = 0; i < 64; i++){
      const a = i * 2.399963 + 1.1, rr = 0.04 + Math.sqrt((i + 0.5) / 64) * 0.50;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const y = 2.50 + 0.21 * Math.max(0, 1 - Math.pow(rr / 0.56, 1.9)) + 0.02;
      const m = b3T(THREE, gm, pm, x, y, z, false, false);
      m.scale.setScalar(0.6 + b3rand(i * 1.9) * 0.9); root.add(m);
    }
  }
  if (extras.includes("Tender coconut bits")){
    const cm = b3phys(THREE, 0xfbf4e4, 0.42, { clearcoat: 0.35, envMapIntensity: 0.7 });
    const cg = b3sharedGeo("coconut-bit", () => { const s = b3rbox(THREE, 0.09, 0.035, 0.06, 0.022); return s; });
    for (let i = 0; i < 14; i++){
      const a = i * 2.399963 + 2.2, rr = 0.06 + Math.sqrt((i + 0.5) / 14) * 0.48;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const y = 2.50 + 0.21 * Math.max(0, 1 - Math.pow(rr / 0.56, 1.9)) + 0.025;
      const m = b3T(THREE, cg, cm, x, y, z);
      m.rotation.set((b3rand(i * 1.4) - 0.5) * 0.7, b3rand(i * 2.1) * 6.28, (b3rand(i * 2.9) - 0.5) * 0.6);
      root.add(m);
    }
  }
}

/* ---------- KULFI ---------- */
function b3kulfiPlan(){
  const matka = B.serve === "Matka";
  if (matka) return { matka:true, cy:0.56, rx:0.655, ry:0.465, pol:1.02 };
  return { matka:false, cy:1.26, rx:0.44, ry:0.535, pol:1.22 };
}
function b3kulfiTops(){
  if (B.serve === "Matka") return [{ x:0, y:0.781, z:0, s:1.138 }];
  return [{ x:0, y:1.587, z:0, s:0.917 }];
}
function b3kulfiDomePt(d, az, pol, lift){
  const sp = Math.sin(pol), cp = Math.cos(pol), l = lift || 0;
  return new THREE.Vector3((d.cx || 0) + sp * Math.cos(az) * (d.rx + l), d.cy + cp * (d.ry + l * 0.6), (d.cz || 0) + sp * Math.sin(az) * (d.rx + l));
}
function b3kulfiDomeN(d, az, pol){
  const sp = Math.sin(pol), cp = Math.cos(pol);
  return new THREE.Vector3(sp * Math.cos(az) / d.rx, cp / d.ry, sp * Math.sin(az) / d.rx).normalize();
}
function b3kulfiR(y){
  const P = [[0.34, 0.30], [0.40, 0.38], [0.60, 0.415], [0.95, 0.43], [1.20, 0.42], [1.38, 0.39], [1.50, 0.32], [1.585, 0.20], [1.612, 0.10], [1.62, 0.012]];
  if (y <= P[0][0]) return P[0][1];
  for (let i = 0; i < P.length - 1; i++){
    if (y <= P[i + 1][0]){
      const t = (y - P[i][0]) / (P[i + 1][0] - P[i][0]);
      return P[i][1] + (P[i + 1][1] - P[i][1]) * t;
    }
  }
  return 0.02;
}
function b3matkaMoundY(rr){
  const q = Math.min(1, rr / 0.635);
  return 1.012 - 0.60 * Math.pow(q, 2.5) + 0.012 * Math.sin(rr * 16);
}
function b3kulfiMat(THREE){
  const pista = /Pista/i.test(B.base);
  const col = pista ? 0xc4d992 : 0xf3e5c5;
  const m = new THREE.MeshPhysicalMaterial({
    color: col, roughness: 0.62, metalness: 0, clearcoat: 0.16, clearcoatRoughness: 0.42,
    envMapIntensity: 0.55, sheen: 0.55, sheenRoughness: 0.5
  });
  m.sheenColor = new THREE.Color(pista ? 0xeaf5c8 : 0xfff6e0);
  const n = b3t("scoop-n", { rep: 1.6 });
  if (n){ m.normalMap = n; m.normalScale = new THREE.Vector2(0.55, 0.55); }
  if (typeof b3scoopBumpTex === "function"){ m.bumpMap = b3scoopBumpTex(THREE); m.bumpScale = 0.5; }
  return m;
}
function b3addKulfiFlecks(THREE, root, matka){
  const pista = /Pista/i.test(B.base);
  const cols = pista ? [0x86ac4c, 0x9fc063, 0x6f933f, 0xd6e3ac, 0xb2cd7a] : [0x6d7a45, 0x8a6b3a, 0xc7d98e, 0xe8d0a0, 0xb59a63];
  const mats = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 }));
  const geo = b3sharedGeo("kulfi-fleck", () => { const s = new THREE.SphereGeometry(1, 10, 7); return s; });
  const N = pista ? 120 : 90;
  for (let i = 0; i < N; i++){
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    const big = i % 5 === 0;
    const fr = (big ? 0.030 : 0.016) + b3rand(i * 1.7 + 3) * (big ? 0.014 : 0.008);
    if (matka){
      const a = i * 2.399963 + 0.6, rr = Math.sqrt((i + 0.5) / N) * 0.60;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      m.position.set(x, b3matkaMoundY(rr) + 0.003 + (i % 3) * 0.002, z);
      m.scale.set(fr, fr * 0.55, fr * 1.15); m.rotation.y = a * 1.7;
    } else {
      const y = 0.60 + Math.pow((i + 0.5) / N, 0.85) * 1.12, a = i * 2.399963;
      const rr = b3kulfiR(y - 0.16) + 0.003;
      m.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      m.scale.set(fr * 0.5, fr, fr * 1.15); m.rotation.y = Math.PI / 2 - a;
    }
    m.castShadow = false; m.receiveShadow = true;
    root.add(m);
  }
}
function b3ellipsoidCap(THREE, mat, d, o){
  const opt = o || {};
  const pointAt = (az, pol, liftK) => b3kulfiDomePt(d, az, pol, (opt.lift == null ? 0.03 : opt.lift) * (liftK == null ? 1 : liftK));
  return b3pourCap(THREE, mat, pointAt, {
    az: 80, rings: 16, seed: opt.seed || 1.3, pol0: opt.pol0 == null ? d.pol : opt.pol0,
    tongues: opt.tongues || [0.6, 2.6, 4.5].map((a, k) => ({ az: a + (opt.seed || 0) * 0.4, len: 0.22 + 0.10 * b3rand((opt.seed || 1) + k * 3.1), w: 0.16 }))
  });
}
function b3kulfiCrust(THREE, root, d, cols, N, seed, sizeK){
  const mats = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, flatShading: true }));
  const geo = b3sharedGeo("kulfi-crust-bit", () => { const s = new THREE.DodecahedronGeometry(0.042, 0); s.scale(1, 0.55, 0.9); return s; });
  for (let i = 0; i < N; i++){
    const az = i * 2.399963 + seed, t = Math.sqrt((i + 0.5) / N), pol = t * (d.pol * 0.94);
    const n = b3kulfiDomeN(d, az, pol), pos = b3kulfiDomePt(d, az, pol, 0.012);
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    const sc = ((sizeK || 1) * 0.72 + b3rand(i * 1.7 + seed) * 0.55);
    m.scale.setScalar(sc);
    m.position.copy(pos);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    m.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(n, b3rand(i * 3.1 + seed) * 6.28));
    m.castShadow = i % 3 === 0; m.receiveShadow = true;
    root.add(m);
  }
}
function b3buildKulfiBase(THREE, root){
  const plan = b3kulfiPlan(), matka = plan.matka;
  const ripple = b3waffleRipple(THREE);
  const ex = B.extras || [];
  const kulfiMat = b3kulfiMat(THREE);
  const kulfiMat2 = b3kulfiMat(THREE);
  if (ripple){ kulfiMat2.bumpMap = ripple; kulfiMat2.bumpScale = 0.025; }

  if (!matka){
    /* wooden stick */
    const stickMat = b3phys(THREE, 0xd9b47c, 0.72, { clearcoat: 0.1, envMapIntensity: 0.45 });
    if (ripple){ stickMat.bumpMap = ripple; stickMat.bumpScale = 0.018; }
    const stick = b3T(THREE, b3rbox(THREE, 0.135, 0.86, 0.042, 0.02), stickMat, 0, 0.43, 0);
    root.add(stick);
    /* moulded kulfi body: lathe with soft sancha ridges, lifted so the
       wooden stick is clearly in hand below it */
    const pts = [new THREE.Vector2(0.001, 0.505), new THREE.Vector2(0.295, 0.505)];
    for (let i = 0; i <= 44; i++){
      const y = 0.51 + (1.775 - 0.51) * (i / 44);
      const r = Math.max(0.004, b3kulfiR(y - 0.16) + (y > 0.59 && y < 1.72 ? 0.0045 * Math.sin((y - 0.16) * 62) : 0));
      pts.push(new THREE.Vector2(r, y));
    }
    const body = b3T(THREE, new THREE.LatheGeometry(pts, 64), kulfiMat); root.add(body);
    /* slightly translucent frosty edge highlights: a thin milk-skin seam near the base */
    const seam = b3T(THREE, new THREE.TorusGeometry(0.315, 0.016, 8, 40), kulfiMat2, 0, 0.53, 0);
    seam.rotation.x = Math.PI / 2; root.add(seam);
    b3addKulfiFlecks(THREE, root, false);
  } else {
    /* clay matka pot */
    const clay = b3phys(THREE, 0xa9593a, 0.82, { clearcoat: 0.06, clearcoatRoughness: 0.7, envMapIntensity: 0.45 });
    if (ripple){ clay.bumpMap = ripple; clay.bumpScale = 0.035; }
    const clayDark = b3phys(THREE, 0x8a452b, 0.86, { envMapIntensity: 0.4 });
    if (ripple){ clayDark.bumpMap = ripple; clayDark.bumpScale = 0.04; }
    const potProf = [[0.001, 0.0], [0.42, 0.0], [0.52, 0.03], [0.70, 0.20], [0.795, 0.40], [0.79, 0.53], [0.72, 0.615],
      [0.66, 0.628], [0.62, 0.61], [0.635, 0.53], [0.66, 0.44], [0.61, 0.37], [0.001, 0.36]].map(q => new THREE.Vector2(q[0], q[1]));
    root.add(b3T(THREE, new THREE.LatheGeometry(potProf, 64), clay));
    /* fired rim lip and a pale band round the belly */
    const lip = b3T(THREE, new THREE.TorusGeometry(0.662, 0.036, 12, 64), clayDark, 0, 0.612, 0);
    lip.rotation.x = Math.PI / 2; root.add(lip);
    const band = b3T(THREE, new THREE.TorusGeometry(0.782, 0.028, 10, 64), b3phys(THREE, 0xc4865c, 0.8, { envMapIntensity: 0.5 }), 0, 0.47, 0);
    band.rotation.x = Math.PI / 2; band.scale.z = 0.72; root.add(band);
    /* kulfi set inside the pot, mounded above the rim */
    const mProf = [];
    for (let i = 0; i <= 26; i++){
      const rr = 0.636 * (i / 26);
      mProf.push(new THREE.Vector2(Math.max(0.001, rr), i === 26 ? 0.40 : b3matkaMoundY(rr) + (i > 4 && i < 24 ? 0.012 * Math.sin(rr * 23 + 1) : 0)));
    }
    const mound = b3T(THREE, new THREE.LatheGeometry(mProf.reverse(), 64), kulfiMat); root.add(mound);
    b3addKulfiFlecks(THREE, root, true);
  }

  const dome = plan;
  /* coatings */
  if (ex.includes("Chocolate shell")){
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x3a1c0e, roughness: 0.20, metalness: 0, clearcoat: 0.95, clearcoatRoughness: 0.10,
      envMapIntensity: 0.95, sheen: 0.15, sheenRoughness: 0.4
    });
    shellMat.sheenColor = new THREE.Color(0x8a4a2a);
    const n = b3t("sauce-n", { rep: 3 });
    if (n){ shellMat.normalMap = n; shellMat.normalScale = new THREE.Vector2(0.4, 0.4); }
    const cap = b3ellipsoidCap(THREE, shellMat, dome, {
      pol0: matka ? 0.96 : 1.20, lift: 0.032, seed: 2.4,
      tongues: (matka ? [0.5, 2.7, 4.4] : [0.6, 2.5, 4.4]).map((a, k) => ({ az: a, len: matka ? 0.16 : 0.30 + 0.07 * k, w: 0.15 }))
    });
    root.add(cap);
    const capEdge = (cap.userData.polEdge || (() => (matka ? 0.96 : 1.2)));
    [0.5, 2.7, 4.4].forEach((a, k) => {
      const pe = capEdge(a), p = b3kulfiDomePt(dome, a, pe, 0.022), nrm = b3kulfiDomeN(dome, a, pe);
      b3addBead(THREE, root, shellMat, p, nrm, 0.036, 1.3, 0.62);
    });
  }
  if (ex.includes("Pistachio crust")){
    b3kulfiCrust(THREE, root, dome, [0x86ac4c, 0x9fc063, 0x6f933f, 0xc9dc9b, 0xb2cd7a], 150, 1.7, 1.0);
  }
  if (ex.includes("Crushed nut crust")){
    b3kulfiCrust(THREE, root, dome, [0xd9b47c, 0xc89a5e, 0xe6c795, 0xa87c46, 0x8a5a34], 140, 3.3, 0.95);
  }
  if (ex.includes("Rabri drizzle")){
    const rabriMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6e7c6, roughness: 0.26, metalness: 0, clearcoat: 0.72, clearcoatRoughness: 0.16,
      envMapIntensity: 0.7, sheen: 0.5, sheenRoughness: 0.42
    });
    rabriMat.sheenColor = new THREE.Color(0xfff6e2);
    const rn = b3t("sauce-n", { rep: 3 });
    if (rn){ rabriMat.normalMap = rn; rabriMat.normalScale = new THREE.Vector2(0.3, 0.3); }
    for (let k = 0; k < 3; k++){
      const ctrl = [], a0 = k * 2.1 + 0.4, sweep = 2.3, p0 = 0.14, p1 = (matka ? 0.86 : 1.06) - k * 0.05;
      for (let j = 0; j <= 24; j++){
        const u = j / 24, pol = p0 + (p1 - p0) * u, az = a0 + u * sweep;
        ctrl.push(b3kulfiDomePt(dome, az, pol, 0.05));
      }
      const rib = b3sauceRibbon(THREE, ctrl, {
        material: rabriMat, segs: 72, ring: 10, width: 0.078, thick: 0.030, flat: 0.55, endPow: 0.3, thickPow: 0.45, uvLen: 9,
        normalAt: (u, P, T, U) => {
          /* radial outward from the dome centre */
          const dx = P.x, dz = P.z, dy = (P.y - dome.cy) * (dome.rx / dome.ry);
          U.set(dx, dy, dz).normalize();
        },
        widthFn: u => 0.72 + 0.30 * Math.sin(Math.PI * u) + 0.08 * Math.sin(u * 19 + k * 1.4)
      });
      root.add(rib);
    }
    /* chopped pistachio & saffron on the rabri */
    b3kulfiCrust(THREE, root, dome, [0x8fb154, 0xa9c76a, 0xd8e3a8], 22, 5.1, 0.72);
  }
  if (ex.includes("Kesar strands")){
    const sm = [0xe0821c, 0xd4501c, 0xf0a02c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
    const sg = b3sharedGeo("kesar-strand", () => { const s = b3rbox(THREE, 0.024, 0.02, 0.15, 0.009); return s; });
    for (let i = 0; i < 30; i++){
      const az = i * 2.399963 + 0.9, pol = 0.10 + Math.sqrt((i + 0.5) / 30) * (dome.pol * 0.72);
      const n = b3kulfiDomeN(dome, az, pol), p = b3kulfiDomePt(dome, az, pol, 0.052);
      const m = b3T(THREE, sg, sm[i % 3], p.x, p.y, p.z, false, false);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      m.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(n, az * 2.3 + b3rand(i * 1.9) * 2));
      m.scale.setScalar(0.8 + b3rand(i * 2.7) * 0.5);
      root.add(m);
    }
  }
}

/* ---------- SCOOP VESSEL (cup / cone) ---------- */
function b3cupWrapTex(THREE){
  if (b3cupWrapTex.t) return b3cupWrapTex.t;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#f8eed8"; x.fillRect(0, 0, 1024, 512);
  /* warm paper grain */
  for (let i = 0; i < 900; i++){
    x.fillStyle = "rgba(" + (150 + Math.random() * 70 | 0) + "," + (110 + Math.random() * 60 | 0) + ",70," + (0.03 + Math.random() * 0.05).toFixed(3) + ")";
    x.fillRect(Math.random() * 1024, Math.random() * 512, 2 + Math.random() * 5, 2 + Math.random() * 5);
  }
  /* top & bottom bands */
  x.fillStyle = "#f4b32c"; x.fillRect(0, 0, 1024, 46); x.fillRect(0, 466, 1024, 46);
  /* teal belly band with repeated brand */
  x.fillStyle = "#17867d"; x.fillRect(0, 150, 1024, 190);
  x.fillStyle = "#f5b52e"; x.fillRect(0, 150, 1024, 12); x.fillRect(0, 328, 1024, 12);
  x.fillStyle = "#fff6e2"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 86px 'Segoe UI', Arial, sans-serif";
  for (let k = 0; k < 2; k++){
    const cx = 256 + k * 512;
    x.fillText("MANGO'S", cx, 232);
    x.font = "700 34px 'Segoe UI', Arial, sans-serif";
    x.fillText("\u25cf  SCOOPS  \u25cf", cx, 296);
    x.font = "900 86px 'Segoe UI', Arial, sans-serif";
  }
  /* scattered fruit dots */
  for (let i = 0; i < 22; i++){
    const cx = Math.random() * 1024, cy = 70 + Math.random() * 60;
    x.fillStyle = ["#f2a12a", "#e2574c", "#7fb84e"][i % 3];
    x.beginPath(); x.arc(cx, cy, 5 + Math.random() * 5, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  t.offset.x = 0.25; /* centre a printed logo on the front of the cup */
  b3cupWrapTex.t = t; return t;
}
function b3coneTex(THREE){
  if (b3coneTex.t) return b3coneTex.t;
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#d9974c"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++){
    x.fillStyle = "rgba(" + (150 + Math.random() * 70 | 0) + "," + (95 + Math.random() * 50 | 0) + ",40," + (0.05 + Math.random() * 0.08).toFixed(3) + ")";
    x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  /* raised diamond waffle lattice */
  x.lineCap = "round";
  for (const [off, col, lw] of [[-3, "#a6642a", 12], [0, "#edb66f", 7], [2, "#f7cd8e", 3]]){
    x.strokeStyle = col; x.lineWidth = lw;
    const d = 64, o = off;
    for (let k = -8; k <= 8; k++){
      x.beginPath(); x.moveTo(k * d + o, -4); x.lineTo(k * d + 260 + o, 260); x.stroke();
      x.beginPath(); x.moveTo(k * d + 260 + o, -4); x.lineTo(k * d + o, 260); x.stroke();
    }
  }
  /* toasty dark pockets between the ridges */
  x.fillStyle = "rgba(120,64,20,.16)";
  for (let i = 0; i < 32; i++) x.fillRect(i * 32 + 6, i * 32 + 6, 8, 8);
  const t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  b3coneTex.t = t; return t;
}
function b3buildScoopVessel(THREE, root){
  const ripple = b3waffleRipple(THREE);
  /* vessel sits in its own holder so it can be scaled to a natural
     vessel-to-scoop proportion without touching shared parent transforms */
  const holder = new THREE.Group(); root.add(holder);
  if (B.base === "Cone"){
    /* a taller, sturdier cone keeps the stack visually supported */
    holder.scale.set(1.10, 1.22, 1.10);
    const tex = b3coneTex(THREE);
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex, bumpMap: tex, bumpScale: 0.03, roughness: 0.70, metalness: 0,
      clearcoat: 0.14, clearcoatRoughness: 0.4, envMapIntensity: 0.55
    });
    const AZ = 72, RINGS = 46, H = 1.04;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= RINGS; i++){
      const t = i / RINGS, y = 0.02 + t * (H - 0.02);
      for (let j = 0; j < AZ; j++){
        const a = j / AZ * Math.PI * 2;
        const g1 = Math.abs(Math.sin(a * 6 + t * 10.5)), g2 = Math.abs(Math.sin(a * 6 - t * 10.5));
        const d = Math.min(g1, g2);
        const lift = 1 - b3smooth01(0, 0.42, d);
        const r = 0.026 + 0.418 * Math.pow(t, 0.93) + 0.014 * lift * (0.3 + 0.7 * t);
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
        uv.push(j / AZ * 4, t * 3.4);
      }
      if (i < RINGS){
        for (let j = 0; j < AZ; j++){
          const j2 = (j + 1) % AZ;
          const a0 = i * AZ + j, a1 = i * AZ + j2, b0 = (i + 1) * AZ + j, b1 = (i + 1) * AZ + j2;
          idx.push(a0, b0, a1, a1, b0, b1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const outer = b3T(THREE, geo, mat); outer.material.side = THREE.DoubleSide; holder.add(outer);
    /* rolled rim */
    const rimMat = b3phys(THREE, 0xdca45c, 0.68, { clearcoat: 0.15, envMapIntensity: 0.5 });
    if (ripple){ rimMat.bumpMap = ripple; rimMat.bumpScale = 0.02; }
    const rim = b3T(THREE, new THREE.TorusGeometry(0.448, 0.034, 14, 72), rimMat, 0, 1.04, 0);
    rim.rotation.x = Math.PI / 2; holder.add(rim);
    /* inner toasted wall + tip cap so the cone reads hollow and crisp */
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x8a5326, roughness: 0.82, side: THREE.BackSide });
    const inner = b3T(THREE, new THREE.ConeGeometry(0.435, 1.0, 48, 1, true), innerMat, 0, 0.52, 0, false, true);
    holder.add(inner);
    const tip = b3T(THREE, new THREE.SphereGeometry(0.03, 14, 10), rimMat, 0, 0.022, 0); holder.add(tip);
    /* a little paper collar is not needed — the waffle rim is the hero */
  } else {
    /* paper cup with a printed wrap */
    const wrap = b3cupWrapTex(THREE);
    const cupMat = new THREE.MeshPhysicalMaterial({
      map: wrap, roughness: 0.62, metalness: 0, clearcoat: 0.14, clearcoatRoughness: 0.45, envMapIntensity: 0.5, side: THREE.DoubleSide
    });
    if (ripple){ cupMat.bumpMap = ripple; cupMat.bumpScale = 0.012; }
    const cup = b3T(THREE, new THREE.CylinderGeometry(0.625, 0.43, 0.70, 72, 1, true), cupMat, 0, 0.37, 0);
    holder.add(cup);
    /* rolled rim and base */
    const rimMat = b3phys(THREE, 0xf8eed8, 0.5, { clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
    const rim = b3T(THREE, new THREE.TorusGeometry(0.622, 0.032, 14, 80), rimMat, 0, 0.722, 0);
    rim.rotation.x = Math.PI / 2; holder.add(rim);
    const base = b3T(THREE, new THREE.CylinderGeometry(0.43, 0.415, 0.035, 56), b3phys(THREE, 0xf3e6cc, 0.62, { envMapIntensity: 0.45 }), 0, 0.02, 0);
    holder.add(base);
    /* matte cream interior so the scoops sit in a real cup */
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d0, roughness: 0.86, side: THREE.BackSide });
    const inner = b3T(THREE, new THREE.CylinderGeometry(0.60, 0.41, 0.69, 56, 1, true), innerMat, 0, 0.375, 0, false, true);
    holder.add(inner);
    const floor = b3T(THREE, new THREE.CircleGeometry(0.41, 48), new THREE.MeshStandardMaterial({ color: 0xeee0c4, roughness: 0.9 }), 0, 0.075, 0, false, true);
    floor.rotation.x = -Math.PI / 2; holder.add(floor);
  }
}

/* ---------- toppings for the new kinds ---------- */
function b3buildKindToppings(THREE, root){
  const kind = B.kind;
  if (!B.toppings.length) return;
  if (kind === "burger" || kind === "sandwich" || kind === "fries"){
    b3addBiteToppings(THREE, root, kind);
    return;
  }
  if (kind === "shake"){
    b3addToppings(THREE, root, { kind:"shake", topY:2.50, maxR:0.48, minR:0.05, scoopTops:b3shakeTops() });
    return;
  }
  if (kind === "kulfi"){
    b3addToppings(THREE, root, { kind:"kulfi", topY:1.56, maxR:0.40, minR:0.05, scoopTops:b3kulfiTops() });
    return;
  }
  if (kind === "scoop"){
    if (!B.scoops.length) return;
    const tops = b3scoopTopsFromLayout("scoop", B.scoops.length);
    b3addToppings(THREE, root, { kind:"sundae", topY:1.1, maxR:0.55, minR:0.05, scoopTops:tops });
  }
}

function b3pickleSlice(THREE, R, thick){
  const r = R || 0.125, th = thick || 0.03;
  const g = new THREE.Group();
  const outerMat = b3phys(THREE, 0x6d8a36, 0.36, { clearcoat: 0.55, clearcoatRoughness: 0.24, envMapIntensity: 0.8 });
  const flesh = new THREE.MeshPhysicalMaterial({ color: 0xb7c76a, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xe6dd9a, roughness: 0.6 });
  const body = b3T(THREE, new THREE.CylinderGeometry(r, r, th, 22, 1), outerMat);
  { /* crinkled pickle edge */
    const p = body.geometry.attributes.position;
    for (let i = 0; i < p.count; i++){
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z);
      if (rr > r * 0.5){ const k = 1 + 0.09 * Math.sin(a * 7); p.setX(i, x * k); p.setZ(i, z * k); }
    }
    body.geometry.computeVertexNormals();
  }
  g.add(body);
  const inner = b3T(THREE, new THREE.CylinderGeometry(r * 0.80, r * 0.80, th + 0.008, 22), flesh); g.add(inner);
  const seedGeo = b3sharedGeo("pickle-seed", () => { const s = new THREE.SphereGeometry(0.014, 8, 6); s.scale(1, 0.5, 1.5); return s; });
  for (let k = 0; k < 5; k++){
    const a = k / 5 * Math.PI * 2 + 0.3;
    g.add(b3T(THREE, seedGeo, seedMat, Math.cos(a) * r * 0.4, th / 2 + 0.006, Math.sin(a) * r * 0.4, false, false));
  }
  return g;
}

function b3addBiteToppings(THREE, root, kind){
  const ripple = b3waffleRipple(THREE);
  const cornGeo = b3sharedGeo("corn-kernel", () => { const s = new THREE.SphereGeometry(0.052, 14, 10); s.scale(1.0, 0.78, 1.18); return s; });
  const cornMats = [0xf3c63c, 0xf6d35a, 0xe9b52d].map(c => b3phys(THREE, c, 0.34, { clearcoat: 0.55, clearcoatRoughness: 0.24, envMapIntensity: 0.8 }));
  const addCorn = (x, y, z, i, sc) => {
    const m = b3T(THREE, cornGeo, cornMats[i % 3], x, y, z);
    m.rotation.set(b3rand(i * 1.3 + 2) * 0.8, b3rand(i * 2.1 + 1) * 6.28, b3rand(i * 3.3 + 4) * 0.8);
    m.scale.setScalar((sc || 1) * (0.82 + b3rand(i * 4.1) * 0.35));
    root.add(m);
  };

  if (kind === "burger"){
    const st = b3burgerPlan(), topY = st.topY;
    /* lean a flat slice on its edge against the crown of the top bun, facing outward */
    const lean = (obj, a, tilt, rr, y) => {
      obj.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      obj.rotation.order = "YXZ";
      obj.rotation.set(tilt, Math.PI / 2 - a, 0);
      root.add(obj);
    };
    B.toppings.forEach((name, ti) => {
      if (name === "Extra lettuce"){
        for (let k = 0; k < 2; k++){
          const leaf = b3lettuceLeaf(THREE, 0.94 - k * 0.06, 2.3 + k * 1.9 + ti, k ? 0x5d9a37 : 0x45822a, topY + 0.024 + k * 0.05);
          leaf.position.x = (k ? -0.04 : 0.03); leaf.position.z = (k ? 0.05 : -0.03);
          root.add(leaf);
        }
      } else if (name === "Extra tomato"){
        [0.72, 2.05, 3.35].forEach((a, k) => {
          const tom = b3tomatoSlice(THREE, 0.30 - k * 0.015, 0.05);
          lean(tom, a + ti * 0.12, 0.52, 0.88, topY + 0.112 + (k % 2) * 0.012);
        });
      } else if (name === "Extra onion"){
        [0.28, 1.35, 2.55, 3.7].forEach((a, k) => {
          const ring = b3onionRing(THREE, 0.20 - (k % 2) * 0.03, 0.036);
          const az = a + ti * 0.2;
          ring.position.set(Math.cos(az) * 0.895, topY + 0.072 + (k % 2) * 0.032, Math.sin(az) * 0.895);
          ring.rotation.set(0.42 * Math.sin(az), az, -0.38 * Math.cos(az));
          root.add(ring);
        });
      } else if (name === "Extra pickles"){
        [0.42, 0.95, 1.5, 2.2, 2.85, 3.6, 5.2].forEach((a, k) => {
          const sl = b3pickleSlice(THREE, 0.125 + (k % 3) * 0.012, 0.03);
          lean(sl, a + ti * 0.15, 0.38 + (k % 3) * 0.06, 0.88 + (k % 2) * 0.035, topY + 0.082 + (k % 3) * 0.014);
        });
      } else if (name === "Sweet corn"){
        for (let k = 0; k < 36; k++){
          const a = 0.15 + k * 2.399963 + ti * 0.8, rr = 0.80 + b3rand(k * 1.9 + 1) * 0.17;
          addCorn(Math.cos(a) * rr, topY + 0.058 + b3rand(k * 2.7) * 0.045 + (rr - 0.80) * 0.2, Math.sin(a) * rr, k, 1.0);
        }
      } else if (name === "Coleslaw"){
        const cols = [0xf4ecd6, 0xefe2c4, 0xe9d9b4, 0xe8862e, 0x6f9f48, 0xf7f1e0];
        const mats = cols.map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.5, clearcoat: 0.28, clearcoatRoughness: 0.35, envMapIntensity: 0.55 }));
        const shGeo = b3sharedGeo("slaw-shred", () => new THREE.CapsuleGeometry(0.016, 0.085, 2, 6));
        const cx = 0.74, cz = 0.50, cy = topY + 0.042, pr = 0.22;
        /* creamy dressing dollop holding the slaw together as a side heap */
        const dress = b3T(THREE, b3sharedGeo("slaw-dollop", () => new THREE.SphereGeometry(1, 18, 12)), mats[0], cx, cy + 0.008, cz, false, false);
        dress.scale.set(pr * 1.05, 0.055, pr * 0.95); dress.rotation.y = 0.5; root.add(dress);
        for (let k = 0; k < 40; k++){
          const a = k * 2.399963, rr = Math.sqrt((k + 0.4) / 40) * pr;
          const m = b3T(THREE, shGeo, mats[k % mats.length], cx + Math.cos(a) * rr, cy + 0.048 + (1 - rr / pr) * 0.075 + b3rand(k * 1.3) * 0.024, cz + Math.sin(a) * rr);
          m.rotation.set(b3rand(k * 2.1) * 1.5 - 0.75, b3rand(k * 3.3) * 6.28, b3rand(k * 4.7) * 1.6 - 0.8);
          root.add(m);
        }
      }
    });
    return;
  }

  if (kind === "sandwich"){
    const pl = b3sandwichPlan(), topY = pl.topY;
    /* lean a slice/round on its edge so it peeks out from under the top toast */
    const lean = (obj, a, tilt, rr, y) => {
      obj.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      obj.rotation.order = "YXZ";
      obj.rotation.set(tilt, Math.PI / 2 - a, 0);
      root.add(obj);
    };
    B.toppings.forEach((name, ti) => {
      if (name === "Extra lettuce"){
        for (let k = 0; k < 2; k++){
          const leaf = b3lettuceLeaf(THREE, 0.86 - k * 0.06, 3.1 + k * 2.3 + ti, k ? 0x5d9a37 : 0x45822a, topY + 0.012 + k * 0.052);
          leaf.position.z = 0.05 - k * 0.02;
          root.add(leaf);
        }
      } else if (name === "Extra tomato"){
        [0.26, 1.22, 2.02].forEach((a, k) => {
          const tom = b3tomatoSlice(THREE, 0.31 - k * 0.01, 0.05);
          lean(tom, a + ti * 0.08, 1.12, 0.71, topY - 0.020);
        });
      } else if (name === "Extra onion"){
        [0.42, 1.28, 2.08, 3.02].forEach((a, k) => {
          const ring = b3onionRing(THREE, 0.20 - (k % 2) * 0.025, 0.036);
          ring.position.set(Math.cos(a) * 0.73, topY - 0.045 + (k % 2) * 0.02, Math.sin(a) * 0.73);
          ring.rotation.set(0.35 * Math.sin(a), a, -0.35 * Math.cos(a));
          root.add(ring);
        });
      } else if (name === "Cucumber"){
        const skin = b3phys(THREE, 0x3f7f37, 0.36, { clearcoat: 0.5, clearcoatRoughness: 0.24, envMapIntensity: 0.8 });
        const flesh = new THREE.MeshPhysicalMaterial({ color: 0xd6e7ad, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 });
        const core = new THREE.MeshStandardMaterial({ color: 0xeef4d2, roughness: 0.5 });
        [0.16, 0.66, 1.16, 1.64, 2.12].forEach((a, k) => {
          const cg = new THREE.Group();
          cg.add(b3T(THREE, new THREE.CylinderGeometry(0.15, 0.15, 0.038, 26), skin));
          cg.add(b3T(THREE, new THREE.CylinderGeometry(0.138, 0.138, 0.042, 26), flesh));
          cg.add(b3T(THREE, new THREE.CylinderGeometry(0.060, 0.060, 0.046, 16), core));
          for (let s = 0; s < 6; s++){
            const sa = s / 6 * Math.PI * 2;
            const sd = b3T(THREE, b3sharedGeo("cuke-seed", () => { const g = new THREE.SphereGeometry(0.014, 8, 6); g.scale(1, 0.5, 1.8); return g; }), core,
              Math.cos(sa) * 0.095, 0.023, Math.sin(sa) * 0.095, false, false);
            sd.rotation.y = -sa; cg.add(sd);
          }
          lean(cg, a + ti * 0.05, 1.24 + (k % 2) * 0.08, 0.705, topY - 0.035);
        });
      } else if (name === "Pickles"){
        [0.48, 0.94, 1.40, 1.86, 2.32, 2.85].forEach((a, k) => {
          const sl = b3pickleSlice(THREE, 0.135, 0.032);
          lean(sl, a + ti * 0.05, 1.02 + (k % 2) * 0.10, 0.705, topY + 0.005);
        });
      } else if (name === "Sweet corn"){
        for (let k = 0; k < 34; k++){
          let x, z;
          if (k % 5 < 3){
            x = (b3rand(k * 1.7 + ti) - 0.5) * 1.34;
            z = 0.56 + b3rand(k * 2.3 + 1) * 0.26;
          } else {
            x = (k % 2 ? 1 : -1) * (0.66 + b3rand(k * 2.9 + 2) * 0.20);
            z = (b3rand(k * 3.3 + 4) - 0.5) * 1.0;
          }
          const y = topY - 0.040 + b3rand(k * 3.1) * 0.095;
          addCorn(x, y, (k % 5 < 3 ? z : z - 0.06), k, 1.05);
        }
      }
    });
    return;
  }

  /* fries toppings */
  const spots = (i) => {
    const a = i * 2.399963 + 0.7, rr = Math.sqrt(((i * 0.6180339 + 0.19) % 1));
    const x = Math.cos(a) * rr * 0.60, z = Math.sin(a) * rr * 0.40 - 0.02;
    let y;
    if (/Cheese/i.test(B.base) || (B.extras || []).includes("Chilli Cheese")){
      const q = Math.min(1, Math.hypot(x / 0.60, z / 0.44));
      y = b3friesMoundY(x * 0.92, z * 0.92) + 0.055 + 0.035 * (1 - Math.pow(q, 1.6)) - 0.055 * q * q * q + 0.012
        + ((B.extras || []).includes("Extra cheese sauce") ? 0.032 : 0);
    } else {
      y = b3friesMoundY(x, z) + 0.085;
    }
    return { x, z, y };
  };
  B.toppings.forEach((name, ti) => {
    if (name === "Cheese shreds"){
      const mats = [0xf6c84c, 0xf0b02e, 0xffe08a, 0xf9d35f].map(c => b3phys(THREE, c, 0.34, { clearcoat: 0.45, clearcoatRoughness: 0.3, envMapIntensity: 0.8 }));
      const sg = b3sharedGeo("cheese-shred", () => new THREE.CapsuleGeometry(0.015, 0.095, 2, 6));
      for (let k = 0; k < 64; k++){
        const sp = spots(k + ti * 13);
        const m = b3T(THREE, sg, mats[k % mats.length], sp.x, sp.y + b3rand(k * 1.3) * 0.03, sp.z);
        m.rotation.set(b3rand(k * 2.1 + 1) * 0.7 - 0.35, b3rand(k * 3.7 + 2) * 6.28, b3rand(k * 4.3 + 5) * 0.9 - 0.45);
        root.add(m);
      }
    } else if (name === "Jalapeños"){
      const jm = [0x4c8b36, 0x63a145].map(c => b3phys(THREE, c, 0.38, { clearcoat: 0.55, clearcoatRoughness: 0.25 }));
      const jg = b3sharedGeo("jalapeno-ring", () => new THREE.TorusGeometry(0.062, 0.023, 8, 22));
      for (let k = 0; k < 9; k++){
        const sp = spots(k * 2 + ti * 5);
        const ring = b3T(THREE, jg, jm[k % 2], sp.x, sp.y + 0.012, sp.z);
        ring.rotation.set(Math.PI / 2 + (b3rand(k * 1.7) - 0.5) * 0.5, b3rand(k * 2.3) * 3, (b3rand(k * 3.1) - 0.5) * 0.5);
        ring.scale.z = 0.72; root.add(ring);
      }
    } else if (name === "Spring onion"){
      const mats = [0x6faa4a, 0x8fc45f, 0xe9f0cf, 0x5a933d].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      const ringGeo = b3sharedGeo("spring-onion-ring", () => new THREE.TorusGeometry(0.042, 0.017, 8, 18));
      const slivGeo = b3sharedGeo("spring-onion-sliv", () => { const s = b3rbox(THREE, 0.032, 0.018, 0.14, 0.008); return s; });
      for (let k = 0; k < 34; k++){
        const sp = spots(k * 1.7 + ti * 7);
        const m = b3T(THREE, k % 3 === 0 ? slivGeo : ringGeo, mats[k % mats.length], sp.x, sp.y + 0.014, sp.z);
        m.rotation.set(k % 3 === 0 ? (b3rand(k) - 0.5) * 0.9 : Math.PI / 2 + (b3rand(k) - 0.5) * 0.6, b3rand(k * 2.7) * 6.28, (b3rand(k * 3.9) - 0.5) * 0.9);
        m.scale.setScalar(0.8 + b3rand(k * 4.7) * 0.5); root.add(m);
      }
    } else if (name === "Chilli flakes"){
      const mats = [0xb62a1b, 0xd8432a, 0x8f1c12, 0xe0652e].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
      const fg = b3sharedGeo("chilli-flake", () => { const s = b3rbox(THREE, 0.05, 0.012, 0.03, 0.006); return s; });
      for (let k = 0; k < 40; k++){
        const sp = spots(k * 1.9 + ti * 11);
        const m = b3T(THREE, fg, mats[k % mats.length], sp.x, sp.y + 0.012, sp.z, false, false);
        m.rotation.set(b3rand(k * 1.3) * 0.8, b3rand(k * 2.3) * 6.28, b3rand(k * 3.7) * 0.8);
        m.scale.setScalar(0.75 + b3rand(k * 4.9) * 0.65); root.add(m);
      }
    } else if (name === "Oregano"){
      const mats = [0x4f6b2f, 0x6b7f3a, 0x3f5526, 0x7f8f4a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
      const og = b3sharedGeo("oregano-bit", () => { const s = new THREE.SphereGeometry(0.024, 6, 5); s.scale(1, 0.45, 1.25); return s; });
      for (let k = 0; k < 52; k++){
        const sp = spots(k * 1.3 + ti * 17);
        const m = b3T(THREE, og, mats[k % mats.length], sp.x, sp.y + 0.008, sp.z, false, false);
        m.rotation.set(b3rand(k) * 0.8, b3rand(k * 2.1) * 6.28, 0);
        m.scale.setScalar(0.7 + b3rand(k * 3.3) * 0.7); root.add(m);
      }
    } else if (name === "Sweet corn"){
      for (let k = 0; k < 30; k++){
        const sp = spots(k * 1.7 + ti * 19);
        addCorn(sp.x, sp.y + 0.022, sp.z, k, 1.0);
      }
    }
  });
}

/* ---------- sauces / drizzles for the new kinds ---------- */
function b3shakeOuterR(y){
  const P = B3_SHAKE_R;
  if (y <= P[0][1]) return P[0][0];
  for (let i = 0; i < P.length - 1; i++){
    if (y <= P[i + 1][1]){
      const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1]);
      return P[i][0] + (P[i + 1][0] - P[i][0]) * t;
    }
  }
  return P[P.length - 1][0];
}
function b3shakeDomeY(rr){
  const P = [[0, 2.652], [0.16, 2.645], [0.32, 2.615], [0.47, 2.565], [0.575, 2.505], [0.632, 2.44], [0.642, 2.385]];
  if (rr <= 0) return P[0][1];
  for (let i = 0; i < P.length - 1; i++){
    if (rr <= P[i + 1][0]){
      const t = (rr - P[i][0]) / (P[i + 1][0] - P[i][0]);
      return P[i][1] + (P[i + 1][1] - P[i][1]) * t;
    }
  }
  return P[P.length - 1][1];
}
function b3ramekin(THREE, root, x, z, mat, R){
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const r = R || 0.215;
  const cer = b3phys(THREE, 0xf7f1e6, 0.28, { clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 0.9 });
  const prof = [[0.001, 0.0], [r * 0.70, 0.0], [r * 0.74, 0.02], [r * 0.95, r * 0.48], [r * 1.04, r * 0.84], [r, r * 0.88], [r * 0.92, r * 0.86], [r * 0.83, r * 0.48], [r * 0.62, r * 0.22], [0.001, r * 0.20]].map(q => new THREE.Vector2(q[0], q[1]));
  g.add(b3T(THREE, new THREE.LatheGeometry(prof, 44), cer));
  const top = b3T(THREE, new THREE.CircleGeometry(r * 0.84, 36), mat, 0, r * 0.68, 0); top.rotation.x = -Math.PI / 2; g.add(top);
  /* glossy swirl sitting in the dip */
  const pts = [];
  for (let i = 0; i <= 36; i++){
    const u = i / 36, a = u * Math.PI * 2 * 1.7 + 0.4, rr = r * 0.72 * (1 - u * 0.86);
    pts.push(new THREE.Vector3(Math.cos(a) * rr, r * 0.70 + 0.018 * Math.sin(Math.PI * u) + (i > 28 ? 0.018 : 0), Math.sin(a) * rr));
  }
  g.add(b3T(THREE, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, r * 0.075, 8, false), mat));
  root.add(g);
}
function b3buildKindSauce(THREE, kind, root){
  const mat = b3.sauceMat;
  if (!mat) return;
  const UP = new THREE.Vector3(0, 1, 0);

  if (kind === "fries"){
    /* dip ramekin on the right, then a zigzag drizzle over the hot fries */
    b3ramekin(THREE, root, 1.04, 0.44, mat, 0.22);
    const chLift = (B.extras || []).includes("Extra cheese sauce") ? 0.034 : 0;
    for (let k = 0; k < 4; k++){
      const ctrl = [], z0 = -0.34 + k * 0.21;
      for (let j = 0; j <= 26; j++){
        const u = j / 26, x = -0.60 + u * 1.20;
        const z = z0 + 0.11 * Math.sin(u * Math.PI * 2.6 + k * 1.5 + 0.4);
        ctrl.push(new THREE.Vector3(x, b3friesMoundY(x * 0.82, z * 0.82) + 0.105 + chLift, z));
      }
      root.add(b3sauceRibbon(THREE, ctrl, {
        material:mat, segs:60, ring:8, width:0.046, thick:0.030, flat:0.5, endPow:0.30, thickPow:0.44,
        uvLen:8, up:UP, widthFn:u => 0.70 + 0.36 * Math.sin(Math.PI * u) + 0.06 * Math.sin(u * 19 + k)
      }));
    }
    const blob = b3T(THREE, b3sharedGeo("fry-sauce-dollop", () => { const s = new THREE.SphereGeometry(1, 22, 14); s.scale(1, 0.28, 0.85); return s; }),
      mat, 0.08, b3friesMoundY(0.08, 0.02) + 0.115 + chLift, 0.02);
    blob.scale.set(0.24, 0.20, 0.18); blob.rotation.y = 0.6; root.add(blob);
    return;
  }

  if (kind === "burger"){
    const plan = b3burgerPlan();
    /* wavy ooze squeezing out between the top bun and the stack */
    const ctrl = [];
    for (let j = 0; j <= 46; j++){
      const a = -0.55 + (j / 46) * (Math.PI * 2 + 1.1);
      const rr = 0.80 + 0.03 * Math.sin(a * 5 + 1.2) + 0.018 * Math.sin(a * 9 + 0.4);
      ctrl.push(new THREE.Vector3(Math.cos(a) * rr, plan.topY - 0.030 + 0.026 * Math.sin(a * 3 + 0.7), Math.sin(a) * rr));
    }
    root.add(b3sauceRibbon(THREE, ctrl, {
      material:mat, segs:150, ring:10, width:0.060, thick:0.046, flat:0.32, endPow:0.16, thickPow:0.30, uvLen:11,
      normalAt:(u, P, T, U) => U.set(P.x, 0, P.z).normalize(),
      widthFn:u => 0.86 + 0.20 * Math.sin(u * 17 + 0.5)
    }));
    /* three tasty drips running down the bun */
    [[0.42, 0.30, 0.060], [2.15, 0.24, 0.052], [4.10, 0.34, 0.056]].forEach((d, k) => {
      const a = d[0], len = d[1], c2 = [];
      for (let j = 0; j <= 14; j++){
        const u = j / 14, y = plan.topY - 0.030 - len * u;
        const rr = 0.822 + 0.018 * Math.sin(u * 5 + k) + 0.012 * (1 - u);
        c2.push(new THREE.Vector3(Math.cos(a + 0.03 * Math.sin(u * 4)) * rr, y, Math.sin(a + 0.03 * Math.sin(u * 4)) * rr));
      }
      root.add(b3sauceRibbon(THREE, c2, {
        material:mat, segs:40, ring:8, width:d[2], thick:0.032, flat:0.35, endPow:0.16, thickPow:0.34, uvLen:6,
        normalAt:(u, P, T, U) => U.set(P.x, 0, P.z).normalize(), widthFn:u => 1 - 0.42 * u
      }));
    });
    return;
  }

  if (kind === "sandwich"){
    const pl = b3sandwichPlan(), ty = pl.topY;
    /* chutney/sauce spread peeking out beneath the top slice */
    const slabGeo = b3rbox(THREE, 1.44, 0.052, 1.44, 0.07);
    {
      const p = slabGeo.attributes.position;
      for (let i = 0; i < p.count; i++){
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const a = Math.atan2(z, x), rr = Math.hypot(x, z);
        const kk = 1 + 0.025 * Math.sin(a * 5 + 0.8) + 0.018 * Math.sin(a * 8 + 2.1);
        p.setXYZ(i, x * (rr > 0.5 ? kk : 1), y + 0.010 * Math.sin(a * 4 + rr * 9), z * (rr > 0.5 ? kk : 1));
      }
      slabGeo.computeVertexNormals();
    }
    const slab = b3T(THREE, slabGeo, mat, 0.01, ty - 0.036, 0.02); root.add(slab);
    /* drips over the front edge of the filling */
    [[-0.44, 0.11], [0.10, 0.15], [0.56, 0.10]].forEach((d, k) => {
      const c2 = [];
      for (let j = 0; j <= 12; j++){
        const u = j / 12;
        c2.push(new THREE.Vector3(d[0] + 0.03 * Math.sin(u * 5 + k), ty - 0.045 - d[1] * u, 0.752 + 0.012 * Math.sin(u * 7 + k)));
      }
      root.add(b3sauceRibbon(THREE, c2, {
        material:mat, segs:30, ring:8, width:0.052, thick:0.030, flat:0.35, endPow:0.18, thickPow:0.34, uvLen:5,
        normalAt:(u, P, T, U) => U.set(0, 0, 1), widthFn:u => 1 - 0.42 * u
      }));
    });
    return;
  }

  if (kind === "shake"){
    /* ribbons over the swirled crown */
    for (let band = 0; band < 3; band++){
      const ctrl = [], a0 = band * 2.1 + 0.3, turns = 1.55;
      for (let j = 0; j <= 46; j++){
        const u = j / 46, rr = 0.035 + u * (0.585 - band * 0.018), a = a0 + u * Math.PI * 2 * turns;
        ctrl.push(new THREE.Vector3(Math.cos(a) * rr, b3shakeDomeY(rr) + 0.050 + 0.010 * Math.sin(a * 3 + band), Math.sin(a) * rr));
      }
      root.add(b3sauceRibbon(THREE, ctrl, {
        material:mat, segs:110, ring:8, width:0.036, thick:0.024, endPow:0.30, thickPow:0.40, uvLen:12,
        normalAt:(u, P, T, U) => {
          const rr = Math.hypot(P.x, P.z) || 0.001, e = 0.02;
          const dy = (b3shakeDomeY(rr + e) - b3shakeDomeY(Math.max(0, rr - e))) / (rr > e ? 2 * e : e);
          const m = Math.hypot(1, dy) || 1;
          U.set(-P.x / rr * dy / m, 1 / m, -P.z / rr * dy / m);
        },
        widthFn:u => 0.72 + 0.32 * Math.sin(Math.PI * u)
      }));
    }
    /* streaks running down the thick shake inside the glass */
    for (let k = 0; k < 5; k++){
      const a = 0.35 + k * 1.24, ctrl = [];
      for (let j = 0; j <= 24; j++){
        const u = j / 24, y = 2.43 - u * (1.00 + (k % 2) * 0.36);
        const rr = b3shakeInnerR(y) - 0.022 + 0.008 * Math.sin(u * 6 + k);
        const az = a + 0.16 * Math.sin(u * 4 + k * 1.3);
        ctrl.push(new THREE.Vector3(Math.cos(az) * rr, y, Math.sin(az) * rr));
      }
      root.add(b3sauceRibbon(THREE, ctrl, {
        material:mat, segs:54, ring:8, width:0.046, thick:0.020, flat:0.3, endPow:0.20, thickPow:0.40, uvLen:7,
        normalAt:(u, P, T, U) => U.set(P.x, 0, P.z).normalize(),
        widthFn:u => 0.72 + 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.12 + 0.05))
      }));
    }
    return;
  }

  if (kind === "kulfi"){
    const plan = b3kulfiPlan();
    if (!plan.matka){
      /* three ribbons drizzled diagonally down the moulded kulfi, laid flush
         along the real profile normal so they read as sauce, not hoops */
      for (let band = 0; band < 3; band++){
        const ctrl = [], a0 = band * 2.1 + 0.35, y0 = 1.69, y1 = 0.87;
        for (let j = 0; j <= 48; j++){
          const u = j / 48, y = y0 + (y1 - y0) * u, a = a0 + u * Math.PI * 2 * 1.42 + 0.16 * Math.sin(u * 6 + band);
          const t = y - 0.16;
          const ridge = (y > 0.59 && y < 1.72) ? 0.0045 * Math.sin(t * 62) : 0;
          const rr = b3kulfiR(t) + ridge + 0.0065;
          ctrl.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
        }
        root.add(b3sauceRibbon(THREE, ctrl, {
          material:mat, segs:112, ring:8, width:0.064, thick:0.020, flat:0.28, endPow:0.28, thickPow:0.40, uvLen:11,
          normalAt:(u, P, T, U) => {
            const dr = (b3kulfiR(P.y - 0.16 + 0.03) - b3kulfiR(P.y - 0.16 - 0.03)) / 0.06;
            const rr = Math.hypot(P.x, P.z) || 0.001;
            U.set(P.x / rr, -dr, P.z / rr).normalize();
          },
          widthFn:u => 0.70 + 0.36 * Math.sin(Math.PI * u) + 0.05 * Math.sin(u * 21 + band)
        }));
      }
    } else {
      /* spirals drawn across the kulfi mound in the matka */
      for (let band = 0; band < 3; band++){
        const ctrl = [], a0 = band * 2.2 + 0.2, turns = 1.5;
        for (let j = 0; j <= 44; j++){
          const u = j / 44, rr = 0.035 + u * 0.565, a = a0 + u * Math.PI * 2 * turns;
          ctrl.push(new THREE.Vector3(Math.cos(a) * rr, b3matkaMoundY(rr) + 0.014, Math.sin(a) * rr));
        }
        root.add(b3sauceRibbon(THREE, ctrl, {
          material:mat, segs:100, ring:8, width:0.052, thick:0.022, flat:0.42, endPow:0.28, thickPow:0.40, uvLen:11,
          normalAt:(u, P, T, U) => {
            const rr = Math.hypot(P.x, P.z) || 0.001, e = 0.02;
            const dy = (b3matkaMoundY(rr + e) - b3matkaMoundY(Math.max(0, rr - e))) / (rr > e ? 2 * e : e);
            const m = Math.hypot(1, dy) || 1;
            U.set(-P.x / rr * dy / m, 1 / m, -P.z / rr * dy / m);
          },
          widthFn:u => 0.70 + 0.36 * Math.sin(Math.PI * u)
        }));
      }
    }
    return;
  }
}

/* ---------- dispatch ---------- */
function b3buildKindBase(THREE, kind, root){
  if (kind === "burger") return b3buildBurgerBase(THREE, root);
  if (kind === "sandwich") return b3buildSandwichBase(THREE, root);
  if (kind === "fries") return b3buildFriesBase(THREE, root);
  if (kind === "shake") return b3buildShakeBase(THREE, root);
  if (kind === "kulfi") return b3buildKulfiBase(THREE, root);
  if (kind === "scoop") return b3buildScoopVessel(THREE, root);
}
