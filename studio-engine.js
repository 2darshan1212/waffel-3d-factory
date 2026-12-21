/* ============================================================
   MANGO'S · 3D DESSERT STUDIO — procedural model engine
   Upgraded waffle + sundae builders with conditional sauces,
   ingredient-specific toppings, camera, gestures and tools.
   Loaded after studio.js and studio-textures.js.
   ============================================================ */

const B3_BASE_LOOK = {
  "Cream Waffle":          { body:0xe7b265, ridge:0xf3c982, crust:0xb8742e, sundae:0xf2dfbd, crumb:0xc18b50 },
  "Hazelnut Waffle":       { body:0xcf8f4f, ridge:0xe2ab6c, crust:0x9c5d26, sundae:0xc49362, crumb:0xb27c47 },
  "Biscoff Waffle":        { body:0xb96f37, ridge:0xd08b50, crust:0x86481d, sundae:0xc58a51, crumb:0xa96a35 },
  "Nutella Waffle":        { body:0x8f5832, ridge:0xaa6e42, crust:0x60351d, sundae:0x70402c, crumb:0x5e3a25 },
  "Pistachio Waffle":      { body:0xb7b06f, ridge:0xcbc685, crust:0x858247, sundae:0xcdc58b, crumb:0x9ca56b },
  "Cream Waffle Sundae":   { body:0xe7b265, ridge:0xf3c982, crust:0xb8742e, sundae:0xf2dfbd, crumb:0xc18b50 },
  "Oreo Waffle Sundae":    { body:0x8f6a48, ridge:0xa9835f, crust:0x5c3d29, sundae:0x4c3831, crumb:0x2f231e },
  "Caramel Waffle Sundae": { body:0xd39a55, ridge:0xe5b277, crust:0x9c6327, sundae:0xc58a45, crumb:0xa97138 },
  "Hazelnut Waffle Sundae":{ body:0xc98d59, ridge:0xdfa977, crust:0x8f5a2d, sundae:0xb98759, crumb:0x9c6b3e },
  "Biscoff Waffle Sundae": { body:0xb8723b, ridge:0xd08e57, crust:0x82491e, sundae:0xc58a51, crumb:0xa46735 },
  "Nutella Waffle Sundae": { body:0x7f5034, ridge:0x9a6846, crust:0x54301d, sundae:0x70402c, crumb:0x4a2c1c }
};
const B3_SAUCE_LOOK = {
  "Chocolate":      { color:0x4b2617, rough:0.16 },
  "White chocolate":{ color:0xf3e6cf, rough:0.22 },
  "Caramel":        { color:0xb5711f, rough:0.14 },
  "Strawberry":     { color:0xd23a5a, rough:0.15 }
};
function b3rand(seed){
  const v = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
  return v - Math.floor(v);
}
function b3rbox(THREE, w, h, d, r){
  if (THREE.RoundedBoxGeometry) return new THREE.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
  return new THREE.BoxGeometry(w, h, d);
}
function b3ripple(THREE, amount){
  const N = 96, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d");
  x.fillStyle = "#808080"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < amount; i++){
    const g = Math.round(90 + Math.random() * 78);
    x.fillStyle = "rgba(" + g + "," + g + "," + g + ",.35)";
    x.beginPath(); x.arc(Math.random() * N, Math.random() * N, 1 + Math.random() * 5, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  return t;
}
let b3rippleCache = null;
function b3waffleRipple(THREE){ if (!b3rippleCache) b3rippleCache = b3ripple(THREE, 900); return b3rippleCache; }

function b3phys(THREE, color, rough, extra){
  return new THREE.MeshPhysicalMaterial(Object.assign({
    color, roughness:rough == null ? 0.5 : rough, metalness:0, clearcoat:0.25,
    clearcoatRoughness:0.5, envMapIntensity:0.62
  }, extra || {}));
}

/* ---------- reusable garnish builders ---------- */
function b3waferRoll(THREE, len, r){
  const g = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 0.96, len, 20, 5, true),
    new THREE.MeshStandardMaterial({ color:0xc58a52, roughness:0.72, side:THREE.DoubleSide })
  );
  shell.castShadow = true; g.add(shell);
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.82, r * 0.82, len * 0.96, 18, 1, true),
    new THREE.MeshStandardMaterial({ color:0x6e4222, roughness:0.86, side:THREE.DoubleSide })
  );
  g.add(inner);
  const cream = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.78, r * 0.78, len * 0.93, 18),
    new THREE.MeshStandardMaterial({ color:0xf1d8a9, roughness:0.8 })
  );
  g.add(cream);
  for (const end of [-1, 1]){
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, r * 0.13, 8, 22),
      new THREE.MeshStandardMaterial({ color:0xa96b36, roughness:0.72 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = end * len / 2; g.add(rim);
  }
  for (let i = 0; i < 3; i++){
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.012, r * 0.065, 6, 22),
      new THREE.MeshStandardMaterial({ color:0xb5763f, roughness:0.75 }));
    band.rotation.x = Math.PI / 2; band.position.y = (-0.32 + i * 0.32) * len; g.add(band);
  }
  return g;
}
function b3whippedCream(THREE, scale){
  const s = scale || 1, g = new THREE.Group();
  const mat = b3phys(THREE, 0xfff8ec, 0.36, { clearcoat:0.42, clearcoatRoughness:0.35, sheen:0.5, envMapIntensity:0.7 });
  const layers = [
    { y:0.00, r:0.27, h:0.16 }, { y:0.12, r:0.215, h:0.16 },
    { y:0.235, r:0.16, h:0.15 }, { y:0.335, r:0.105, h:0.14 }
  ];
  layers.forEach((l, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(l.r, 22, 14), mat);
    m.scale.set(1, l.h / l.r * 0.92, 1);
    m.position.y = l.y; m.rotation.y = i * 0.5; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(l.r * 0.86, 0.022, 8, 26), mat);
    ring.rotation.x = Math.PI / 2; ring.position.y = l.y - 0.025; g.add(ring);
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.16, 16, 1, true), mat);
  tip.position.y = 0.475; tip.rotation.z = 0.22; tip.castShadow = true; g.add(tip);
  g.scale.setScalar(s);
  return g;
}
function b3cherry(THREE, scale){
  const s = scale || 1, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 16),
    b3phys(THREE, 0xc21e38, 0.2, { clearcoat:0.95, clearcoatRoughness:0.1, envMapIntensity:1.1 }));
  body.scale.set(1, 0.92, 1); body.position.y = 0.14; body.castShadow = true; g.add(body);
  const dent = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), new THREE.MeshStandardMaterial({ color:0x7a0f22, roughness:0.6 }));
  dent.scale.set(1, 0.35, 1); dent.position.y = 0.285; g.add(dent);
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.28, 0), new THREE.Vector3(0.035, 0.45, 0.01), new THREE.Vector3(0.14, 0.58, 0.035)
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 14, 0.015, 6, false),
    new THREE.MeshStandardMaterial({ color:0x4d6d31, roughness:0.7 }));
  stem.castShadow = true; g.add(stem);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 6),
    new THREE.MeshStandardMaterial({ color:0x5a8b3a, roughness:0.68 }));
  leaf.scale.set(1.5, 0.2, 0.7); leaf.position.set(0.16, 0.59, 0.04); leaf.rotation.z = -0.45; g.add(leaf);
  g.scale.setScalar(s);
  return g;
}
function b3strawberry(THREE, scale){
  const s = scale || 1, g = new THREE.Group();
  const mat = b3phys(THREE, 0xe2364f, 0.3, { clearcoat:0.6, clearcoatRoughness:0.25 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), mat);
  body.scale.set(0.92, 1.28, 0.92); body.position.y = 0.16; body.castShadow = true; g.add(body);
  const leafMat = new THREE.MeshStandardMaterial({ color:0x4f903b, roughness:0.66, side:THREE.DoubleSide });
  for (let i = 0; i < 5; i++){
    const a = i / 5 * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), leafMat);
    leaf.scale.set(1, 1, 0.22);
    leaf.position.set(Math.cos(a) * 0.075, 0.31, Math.sin(a) * 0.075);
    leaf.rotation.z = Math.PI / 2 - 0.55; leaf.rotation.y = -a; g.add(leaf);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.13, 8), leafMat);
  stem.position.y = 0.39; g.add(stem);
  for (let i = 0; i < 12; i++){
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4),
      new THREE.MeshStandardMaterial({ color:0xffe0a4, roughness:0.7 }));
    const a = i * 2.4, y = 0.1 + (i % 4) * 0.055;
    const rad = 0.108 - Math.abs(y - 0.14) * 0.18;
    seed.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(seed);
  }
  g.scale.setScalar(s);
  return g;
}
function b3chocoStick(THREE, len, r){
  const g = new THREE.Group();
  const mat = b3phys(THREE, 0x3b2319, 0.34, { clearcoat:0.55, clearcoatRoughness:0.3 });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, len, 12), mat);
  stick.castShadow = true; g.add(stick);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mat);
  tip.position.y = len / 2; g.add(tip);
  return g;
}
function b3addToppingScatter(THREE, root, name, ti, opts){
  const o = opts || {};
  const topY = o.topY, maxR = o.maxR, minR = o.minR || 0.15, surface = o.surface || "flat";
  const zSquash = o.zSquash || 0.86;
  const low = name.toLowerCase();
  const group = new THREE.Group(); root.add(group);
  /* With scoops on the dessert, scatter toppings ride the surface of the scoop
     cluster: each piece sits on a spherical cap around one scoop, so it is on the
     ice cream instead of on the waffle underneath it. */
  const tops = (o.scoopTops || []).filter(t => t && typeof t.y === "number");
  const place = (j, rad, extraY) => {
    if (tops.length){
      const c = tops[j % tops.length];
      const sc = c.s || 0.85;
      const a = j * 2.399963 + ti * 1.37 + (j % tops.length) * 1.1;
      const R = 0.555 * sc;                      /* scoop surface radius */
      const pol = 0.10 + rad * 0.86;             /* angle from the scoop's top */
      const sp2 = Math.sin(pol), cp = Math.cos(pol);
      const cy = c.y - 0.47 * sc;                /* scoop centre, down from its top */
      return new THREE.Vector3(
        c.x + Math.cos(a) * R * sp2,
        cy + R * cp + (extraY || 0) * 0.35,
        c.z + Math.sin(a) * R * sp2
      );
    }
    const a = j * 2.399963 + ti * 1.37;
    const rr = minR + rad * (maxR - minR);
    return new THREE.Vector3(Math.cos(a) * rr, topY + (extraY || 0), Math.sin(a) * rr * zSquash);
  };
  if (/^sprinkles$/.test(low)){
    const palette = [0xff6f91, 0x4bc0e0, 0xffd04d, 0x7ac074, 0xffffff, 0xb88be8, 0xff9a4d];
    for (let j = 0; j < 34; j++){
      const p = place(j, 0.15 + b3rand(j * 3.1 + ti) * 0.85, 0.035);
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.068, 2, 6),
        new THREE.MeshStandardMaterial({ color:palette[j % palette.length], roughness:0.42 }));
      m.position.copy(p); m.rotation.set(b3rand(j) * 2, b3rand(j + 4) * 6, b3rand(j + 8) * 2);
      m.castShadow = true; group.add(m);
    }
  } else if (/chocolate chips/.test(low)){
    const mat = b3phys(THREE, 0x3a2116, 0.42, { clearcoat:0.35 });
    for (let j = 0; j < 18; j++){
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mat);
      m.scale.set(1, 0.58, 1); m.position.copy(place(j, 0.1 + b3rand(j * 2.3 + ti) * 0.9, 0.045));
      m.rotation.set(b3rand(j) * 0.7, b3rand(j + 2) * 6, b3rand(j + 5) * 0.7);
      m.castShadow = true; group.add(m);
    }
  } else if (/crushed nuts/.test(low)){
    const cols = [0xd9b47c, 0xc89a5e, 0xe6c795, 0xb88750];
    for (let j = 0; j < 20; j++){
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.038 + b3rand(j) * 0.03, 0),
        new THREE.MeshStandardMaterial({ color:cols[j % cols.length], roughness:0.82 }));
      m.position.copy(place(j, 0.1 + b3rand(j * 3.7 + ti) * 0.9, 0.04));
      m.rotation.set(b3rand(j) * 3, b3rand(j + 3) * 4, b3rand(j + 7) * 3);
      m.castShadow = true; group.add(m);
    }
  } else if (/brownie bits/.test(low)){
    for (let j = 0; j < 12; j++){
      const sz = 0.09 + b3rand(j + ti) * 0.055;
      const m = new THREE.Mesh(b3rbox(THREE, sz, sz * 0.8, sz * 0.92, 0.02),
        new THREE.MeshStandardMaterial({ color:j % 3 ? 0x40271d : 0x583625, roughness:0.86 }));
      m.position.copy(place(j, 0.1 + b3rand(j * 2.9 + ti) * 0.88, 0.055));
      m.rotation.set(b3rand(j) * 1.4, b3rand(j + 4) * 6, b3rand(j + 6) * 1.4);
      m.castShadow = true; group.add(m);
    }
  } else if (/biscoff crumb/.test(low)){
    for (let j = 0; j < 28; j++){
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.032 + b3rand(j) * 0.026, 0),
        new THREE.MeshStandardMaterial({ color:j % 2 ? 0xc4864a : 0xa96b37, roughness:0.86 }));
      m.position.copy(place(j, 0.1 + b3rand(j * 4.1 + ti) * 0.92, 0.03));
      m.rotation.set(b3rand(j) * 3, b3rand(j + 2) * 5, b3rand(j + 5) * 3);
      m.castShadow = true; group.add(m);
    }
  } else if (/mango cubes/.test(low)){
    for (let j = 0; j < 12; j++){
      const sz = 0.1 + b3rand(j + ti) * 0.04;
      const m = new THREE.Mesh(b3rbox(THREE, sz, sz, sz, 0.02),
        b3phys(THREE, j % 3 ? 0xf7b122 : 0xffc64a, 0.38, { clearcoat:0.5 }));
      m.position.copy(place(j, 0.1 + b3rand(j * 2.7 + ti) * 0.86, 0.05));
      m.rotation.set(b3rand(j) * 0.8, b3rand(j + 4) * 6, b3rand(j + 7) * 0.8);
      m.castShadow = true; group.add(m);
    }
  } else if (/blueberry/.test(low)){
    const mat = b3phys(THREE, 0x384a8c, 0.32, { clearcoat:0.55 });
    for (let j = 0; j < 14; j++){
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 + b3rand(j + ti) * 0.015, 12, 10), mat);
      m.scale.set(1, 0.86, 1); m.position.copy(place(j, 0.08 + b3rand(j * 3.3 + ti) * 0.88, 0.045));
      m.castShadow = true; group.add(m);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.022, 6),
        new THREE.MeshStandardMaterial({ color:0x232c52, roughness:0.8 }));
      crown.position.copy(m.position); crown.position.y += 0.05; group.add(crown);
    }
  } else if (/mini marshmallows/.test(low)){
    const cols = [0xfff3e4, 0xffd7e1, 0xfff0c2, 0xf6cfe2];
    for (let j = 0; j < 13; j++){
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.088, 14),
        b3phys(THREE, cols[j % cols.length], 0.5, { clearcoat:0.25 }));
      m.position.copy(place(j, 0.08 + b3rand(j * 3.1 + ti) * 0.88, 0.055));
      m.rotation.set(b3rand(j) * 0.55, b3rand(j + 2) * 6, b3rand(j + 5) * 0.55);
      m.castShadow = true; group.add(m);
    }
  } else if (/caramel pearls/.test(low)){
    const mat = b3phys(THREE, 0xc17a27, 0.16, { clearcoat:1, clearcoatRoughness:0.08, envMapIntensity:1.2 });
    for (let j = 0; j < 12; j++){
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), mat);
      m.position.copy(place(j, 0.08 + b3rand(j * 2.2 + ti) * 0.88, 0.045));
      m.castShadow = true; group.add(m);
    }
  } else if (/pecan praline/.test(low)){
    for (let j = 0; j < 14; j++){
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8),
        new THREE.MeshStandardMaterial({ color:j % 2 ? 0xb57a49 : 0xcf925d, roughness:0.72 }));
      m.scale.set(1.8, 0.62, 0.85); m.position.copy(place(j, 0.1 + b3rand(j * 3.4 + ti) * 0.88, 0.04));
      m.rotation.set(b3rand(j) * 0.6, b3rand(j + 2) * 6, b3rand(j + 5) * 0.5);
      m.castShadow = true; group.add(m);
    }
  }
  return group;
}

function b3addToppings(THREE, root, cfg){
  const topY = cfg.topY, maxR = cfg.maxR, label = cfg.kind;
  const scoopTops = cfg.scoopTops || [];
  const tops = scoopTops;
  const highTop = tops.length ? tops.reduce((a, b) => (b.y > a.y ? b : a), tops[0]) : null;
  const lowTop = tops.length ? tops.reduce((a, b) => (b.y < a.y ? b : a), tops[0]) : null;
  B.toppings.forEach((name, ti) => {
    const low = name.toLowerCase();
    if (low === "whipped cream"){
      if (tops.length && highTop){
        /* perched on the crown of the highest scoop, not sunk into its side */
        const sc = highTop.s || 0.85;
        const cream = b3whippedCream(THREE, 0.90 * (sc / 0.82));
        cream.position.set(highTop.x, highTop.y + 0.01, highTop.z);
        root.add(cream);
      } else {
        const anchor = scoopTops[0] || { x:0, y:topY, z:0 };
        const cream = b3whippedCream(THREE, label === "sundae" ? 1.0 : 0.96);
        cream.position.set(anchor.x * 0.75, anchor.y - 0.03 + (label === "waffle" && !scoopTops.length ? 0.02 : 0), anchor.z * 0.75);
        root.add(cream);
      }
      return;
    }
    if (low === "cherry"){
      let positions;
      if (tops.length){
        positions = tops.slice(0, 3).map((t, i) => [
          t.x + (i === 0 ? 0.10 : (i === 1 ? -0.16 : 0.15)),
          t.y - 0.055,
          t.z + (i === 1 ? 0.14 : -0.02)
        ]);
      } else if (label === "sundae"){
        positions = [[0.18, topY + 0.0, 0.24], [-0.34, topY - 0.02, 0.08], [0.04, topY - 0.02, -0.32]];
      } else if (scoopTops.length){
        positions = [[scoopTops[0].x + 0.12, scoopTops[0].y + 0.04, scoopTops[0].z + 0.1]];
      } else {
        positions = [[0.32, topY + 0.02, 0.26], [-0.28, topY + 0.01, -0.32]];
      }
      positions.forEach((p, i) => {
        const c = b3cherry(THREE, 0.94 + (i === 0 ? 0.1 : 0));
        c.position.set(p[0], p[1], p[2]);
        c.rotation.set(0.14 * i, i * 0.65, -0.24 + i * 0.16);
        root.add(c);
      });
      return;
    }
    if (low === "wafer roll"){
      let spots;
      if (tops.length){
        /* each roll leans outward from the centre of the scoop cluster */
        let cx = 0, cz = 0;
        tops.forEach(t => { cx += t.x; cz += t.z; });
        cx /= tops.length; cz /= tops.length;
        const picks = tops.length > 1 ? [highTop || tops[0], tops[1]] : [tops[0], tops[0]];
        const tilt = 0.85, ct = Math.cos(tilt), st = Math.sin(tilt);
        spots = [];
        for (let i = 0; i < 2; i++){
          const an = picks[i];
          let dx = an.x - cx, dz = an.z - cz, m = Math.hypot(dx, dz);
          if (m < 0.06){ dx = i ? 1 : -1; dz = 0; m = 1; }   /* one scoop: opposite sides */
          dx /= m; dz /= m;
          const L = 0.80 - i * 0.06, half = L / 2;
          const ax = an.x + dx * 0.10, ay = an.y - 0.26, az = an.z + dz * 0.10;
          spots.push([ax + dx * half * st, ay + half * ct, az + dz * half * st, dx, dz, L]);
        }
      } else {
        /* no scoops: the rolls rest on the base itself, leaning outward, never floating */
        const tilt = 0.85, ct = Math.cos(tilt), st = Math.sin(tilt);
        spots = [];
        for (let i = 0; i < 2; i++){
          const dir = i ? 1 : -1, L = 0.74 - i * 0.05, half = L / 2;
          const bx = dir * 0.34, bz = i ? 0.10 : -0.10;
          spots.push([bx + dir * half * st, topY + half * ct, bz, dir, 0, L]);
        }
      }
      spots.forEach((sp, i) => {
        const roll = b3waferRoll(THREE, sp[5], 0.085);
        roll.position.set(sp[0], sp[1], sp[2]);
        roll.quaternion.setFromAxisAngle(new THREE.Vector3(sp[4], 0, -sp[3]).normalize(), 0.85);
        root.add(roll);
      });
      return;
    }
    if (low === "choco sticks"){
      let sticks;
      if (tops.length){
        const a = lowTop || tops[0];
        const tilt = 0.95;
        sticks = [];
        for (let i = 0; i < 3; i++){
          const L = 0.72 - i * 0.05, half = L / 2;
          const ax = a.x + (i - 1) * 0.20, ay = a.y - 0.08, az = a.z - 0.02 + (i - 1) * 0.10;
          sticks.push([ax + half * Math.sin(tilt), ay + half * Math.cos(tilt), az, -tilt, 0, L]);
        }
      } else {
        /* no scoops: the sticks rest on the base, leaning, all parallel so none crosses */
        const tilt = 0.95, ct = Math.cos(tilt), st = Math.sin(tilt);
        sticks = [];
        for (let i = 0; i < 3; i++){
          const L = 0.70 - i * 0.05, half = L / 2;
          const bx = (i - 1) * 0.26, bz = (i - 1) * 0.12;
          sticks.push([bx + half * st, topY + half * ct, bz, 1, 0, L]);
        }
      }
      sticks.forEach((sp, i) => {
        const stick = b3chocoStick(THREE, sp[5], 0.05);
        stick.position.set(sp[0], sp[1], sp[2]);
        stick.rotation.set(0, 0, sp[3]);
        root.add(stick);
      });
      return;
    }
    if (low === "fresh strawberry"){
      let positions;
      if (tops.length){
        positions = tops.slice(0, 3).map((t, i) => [
          t.x + (i === 0 ? 0.19 : (i === 1 ? -0.18 : 0.16)),
          t.y - 0.085,
          t.z + (i === 1 ? 0.15 : (i === 2 ? -0.10 : 0.07))
        ]);
      } else if (label === "sundae"){
        positions = [[-0.30, topY - 0.03, 0.26], [0.32, topY - 0.04, 0.18], [0.02, topY - 0.04, -0.30]];
      } else if (scoopTops.length){
        positions = [[scoopTops[0].x + 0.3, scoopTops[0].y - 0.06, scoopTops[0].z + 0.28]];
      } else {
        positions = [[-0.46, topY + 0.03, 0.36], [0.42, topY + 0.02, -0.32]];
      }
      positions.forEach((p, i) => {
        const s = b3strawberry(THREE, 0.94 + (i === 0 ? 0.08 : 0));
        s.position.set(p[0], p[1], p[2]); s.rotation.set(0.18 * i, i * 1.3, 0.34 - 0.16 * i); root.add(s);
      });
      return;
    }
    if (low === "honey drizzle"){
      const mat = b3phys(THREE, 0xe9a324, 0.15, { clearcoat:1, clearcoatRoughness:0.05, envMapIntensity:1.4, transparent:true, opacity:0.94 });
      if (tops.length){
        tops.slice(0, 3).forEach((t, si) => {
          const sc = t.s || 0.85, R = 0.562 * sc, cy = t.y - 0.47 * sc;
          const pts = [];
          for (let j = 0; j <= 16; j++){
            const u = j / 16, pol = 0.18 + u * 1.02, a = u * Math.PI * 3.4 + si * 1.3;
            const sp2 = Math.sin(pol), cp = Math.cos(pol);
            pts.push(new THREE.Vector3(
              t.x + Math.cos(a) * R * sp2,
              cy + R * cp + 0.018,
              t.z + Math.sin(a) * R * sp2
            ));
          }
          const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, 0.023, 7, false), mat);
          mesh.castShadow = true; root.add(mesh);
        });
      } else {
        const n = label === "sundae" ? 3 : 2;
        for (let k2 = 0; k2 < n; k2++){
          const pts = [];
          for (let j2 = 0; j2 <= 12; j2++){
            const t = j2 / 12, a = -1.1 + t * 2.2 + k2 * 0.5;
            const r = (0.16 + t * 0.30) * (maxR / 0.9);
            pts.push(new THREE.Vector3(Math.cos(a) * r * 0.9, topY + 0.075 + Math.sin(t * 11 + k2) * 0.025, Math.sin(a) * r * 0.86 + (k2 - 1) * 0.08));
          }
          const curve = new THREE.CatmullRomCurve3(pts);
          const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 46, 0.021, 7, false), mat);
          mesh.castShadow = true; root.add(mesh);
        }
      }
      return;
    }
    b3addToppingScatter(THREE, root, name, ti, { topY, maxR:maxR * 0.94, minR:cfg.minR || 0.16, surface:cfg.kind, scoopTops });
  });
}

/* ---------- shared sauce material & drizzle ---------- */
function b3sauceMaterial(THREE){
  if (!B.sauce) return null;
  const look = B3_SAUCE_LOOK[B.sauce] || { color:0x6b351f, rough:0.16 };
  const m = b3phys(THREE, look.color, look.rough, {
    clearcoat:1, clearcoatRoughness:0.04, envMapIntensity:1.45, specularIntensity:1
  });
  const n = b3t("sauce-n", { rep:4 });
  if (n){ m.normalMap = n; m.normalScale = new THREE.Vector2(0.45, 0.45); }
  return m;
}
function b3drizzleScoop(THREE, sauceMat){
  const g = new THREE.Group(); g.userData.drizzle = true;
  const Rs = 0.52;
  const pts = [];
  for (let j = 0; j <= 18; j++){
    const t = j / 18;
    const ox = (t - 0.5) * 0.88;
    const oz = 0.11 * Math.sin(t * Math.PI * 2.6 + 0.6) - 0.05;
    const rr = Math.min(Rs * Rs * 0.96, ox * ox + oz * oz);
    const oy = 0.94 * Math.sqrt(Math.max(0.0001, Rs * Rs - rr)) + 0.004;
    pts.push(new THREE.Vector3(ox, oy, oz));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 44, ring = 12;
  const pos = [], idx = [];
  const P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segs; i++){
    const t = i / segs;
    curve.getPointAt(t, P); curve.getTangentAt(t, T);
    S.crossVectors(T, up).normalize(); if (S.lengthSq() < 0.01) S.set(1, 0, 0);
    U.crossVectors(S, T).normalize();
    const w = 0.088 * (0.72 + 0.34 * Math.sin(t * 8.2 + 0.6) + 0.10 * Math.sin(t * 19));
    const th = 0.019;
    for (let j = 0; j < ring; j++){
      const a = j / ring * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      pos.push(
        P.x + S.x * ca * w + U.x * sa * th,
        P.y + S.y * ca * w + U.y * sa * th,
        P.z + S.z * ca * w + U.z * sa * th
      );
    }
    if (i < segs){
      for (let j = 0; j < ring; j++){
        const a = i * ring + j, b = i * ring + (j + 1) % ring;
        const c = (i + 1) * ring + j, d = (i + 1) * ring + (j + 1) % ring;
        idx.push(a, c, b, b, c, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, sauceMat);
  body.castShadow = true; g.add(body);
  const end = pts[pts.length - 1];
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), sauceMat);
  drop.scale.set(0.9, 1.55, 0.9);
  drop.position.set(end.x, end.y - 0.075, end.z + 0.008);
  g.add(drop);
  return g;
}

/* ---------- waffle ---------- */
function b3buildWaffleBase(THREE, root){
  const look = B3_BASE_LOOK[B.base] || B3_BASE_LOOK["Cream Waffle"];
  const ripple = b3waffleRipple(THREE);
  const plateMat = b3phys(THREE, 0xfffdf8, 0.22, { clearcoat:0.85, clearcoatRoughness:0.16, envMapIntensity:0.8 });
  /* plate wide enough that the waffle's corners rest on it, not over the edge */
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.60, 0.12, 72), plateMat);
  plate.position.y = 0.06; plate.receiveShadow = true; plate.castShadow = true; root.add(plate);
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(1.79, 0.035, 10, 80),
    b3phys(THREE, 0xffffff, 0.18, { clearcoat:0.9, clearcoatRoughness:0.14 }));
  plateRim.rotation.x = Math.PI / 2; plateRim.position.y = 0.125; plateRim.receiveShadow = true; root.add(plateRim);
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.09, 0.018, 64),
    new THREE.MeshStandardMaterial({ color:0xf3e6d1, roughness:0.5 }));
  well.position.y = 0.132; well.receiveShadow = true; root.add(well);

  const waffle = new THREE.Group(); root.add(waffle);
  const bodyMat = b3phys(THREE, look.body, 0.82, { clearcoat:0.14, clearcoatRoughness:0.62, envMapIntensity:0.48, bumpMap:ripple, bumpScale:0.026 });
  const ridgeMat = b3phys(THREE, look.ridge, 0.76, { clearcoat:0.2, clearcoatRoughness:0.55, envMapIntensity:0.55, bumpMap:ripple, bumpScale:0.036 });
  const crustMat = b3phys(THREE, look.crust, 0.86, { clearcoat:0.1, clearcoatRoughness:0.7, envMapIntensity:0.4, bumpMap:ripple, bumpScale:0.04 });
  const body = new THREE.Mesh(b3rbox(THREE, 2.48, 0.22, 2.48, 0.10), bodyMat);
  body.position.y = 0.215; body.castShadow = true; body.receiveShadow = true; waffle.add(body);
  /* deep pocket shadows under the raised grid */
  const pocketMat = new THREE.MeshStandardMaterial({ color:new THREE.Color(look.crust).multiplyScalar(0.72), roughness:0.95 });
  for (let ix = 0; ix < 5; ix++) for (let iz = 0; iz < 5; iz++){
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.012, 0.31), pocketMat);
    pocket.position.set(-0.88 + ix * 0.44, 0.327, -0.88 + iz * 0.44); pocket.receiveShadow = true; waffle.add(pocket);
  }
  const ridgeY = 0.365;
  for (let i = 0; i < 6; i++){
    const off = -1.0 + i * 0.40;
    const v = new THREE.Mesh(b3rbox(THREE, 0.115, 0.068, 2.34, 0.035), i % 2 ? ridgeMat : crustMat);
    v.position.set(off, ridgeY, 0); v.castShadow = true; v.receiveShadow = true; waffle.add(v);
    const h = new THREE.Mesh(b3rbox(THREE, 2.34, 0.068, 0.115, 0.035), i % 2 ? ridgeMat : crustMat);
    h.position.set(0, ridgeY, off); h.castShadow = true; h.receiveShadow = true; waffle.add(h);
  }
  /* crisp outer crust frame */
  for (const s of [-1, 1]){
    const c1 = new THREE.Mesh(b3rbox(THREE, 2.48, 0.085, 0.15, 0.045), crustMat);
    c1.position.set(0, 0.352, s * 1.175); c1.castShadow = true; c1.receiveShadow = true; waffle.add(c1);
    const c2 = new THREE.Mesh(b3rbox(THREE, 0.15, 0.085, 2.48, 0.045), crustMat);
    c2.position.set(s * 1.175, 0.352, 0); c2.castShadow = true; c2.receiveShadow = true; waffle.add(c2);
  }
  const mint = b3mintSprig(THREE, 1.05);
  mint.position.set(0.74, 0.455, 0.64); root.add(mint);
}

function b3buildWaffleSauce(THREE, root){
  const sauceMat = b3.sauceMat; if (!sauceMat) return;
  const TOP = 0.405;
  /* Glossy poured sauce ribbons + drips only when a sauce is selected */
  const ptsA = [], ptsB = [];
  for (let i = 0; i <= 20; i++){
    const t = i / 20, x = -1.03 + t * 2.06;
    ptsA.push(new THREE.Vector3(x, TOP + 0.042 + Math.abs(Math.sin(t * 10.5)) * 0.012, 0.50 * Math.sin(t * 7.2 + 0.4)));
    ptsB.push(new THREE.Vector3(-0.92 + t * 1.84, TOP + 0.046, 0.44 - t * 0.88 + Math.sin(t * 12) * 0.10));
  }
  const ribA = new THREE.Mesh(b3ribbon(THREE, new THREE.CatmullRomCurve3(ptsA), 84, 12, 0.092, 0.017, 0), sauceMat);
  const ribB = new THREE.Mesh(b3ribbon(THREE, new THREE.CatmullRomCurve3(ptsB), 72, 12, 0.058, 0.015, 0), sauceMat);
  ribA.castShadow = true; ribB.castShadow = true; root.add(ribA, ribB);
  [[-0.74, 0.80, 1], [0.18, 0.92, 1], [0.88, -0.62, 0.82]].forEach((d, i) => {
    const sx = d[0], szStart = d[1];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, TOP + 0.02, szStart * 1.02),
      new THREE.Vector3(sx + 0.02, TOP - 0.06, szStart * 1.12),
      new THREE.Vector3(sx + 0.03, TOP - 0.17 - i * 0.025, szStart * 1.16)
    ]);
    const drip = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.026 - i * 0.002, 8, false), sauceMat);
    drip.castShadow = true; root.add(drip);
    const pool = new THREE.Mesh(new THREE.SphereGeometry(0.033, 12, 8), sauceMat);
    pool.scale.set(1.1, 0.55, 1.1); pool.position.set(sx + 0.03, TOP - 0.20 - i * 0.025, szStart * 1.16); root.add(pool);
  });
}

function b3mintSprig(THREE, scale){
  const s = scale || 1, g = new THREE.Group();
  const leafMat = new THREE.MeshPhysicalMaterial({ color:0x3f8f45, roughness:0.42, clearcoat:0.5, clearcoatRoughness:0.3, side:THREE.DoubleSide });
  const veinMat = new THREE.MeshStandardMaterial({ color:0x8ccf7e, roughness:0.6 });
  const leaf = (len, wid, rotY, tilt, y) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(wid, len * 0.25, wid, len * 0.72, 0, len);
    shape.bezierCurveTo(-wid, len * 0.72, -wid, len * 0.25, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 10);
    const m = new THREE.Mesh(geo, leafMat);
    m.rotation.set(-Math.PI / 2 + tilt, rotY, 0);
    m.position.y = y;
    m.castShadow = true;
    const v = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.12, len * 0.8), veinMat);
    v.rotation.copy(m.rotation); v.position.copy(m.position); v.position.y += 0.004;
    g.add(m, v);
  };
  leaf(0.36, 0.12, 0.5, 0.30, 0.0);
  leaf(0.29, 0.10, -0.7, 0.42, 0.0);
  leaf(0.22, 0.08, 2.6, 0.5, 0.0);
  g.scale.setScalar(s);
  return g;
}
/* ---------- sundae ---------- */
function b3buildSundaeBase(THREE, root){
  const look = B3_BASE_LOOK[B.base] || B3_BASE_LOOK["Cream Waffle Sundae"];
  const mat = (color, rough, extra) => b3phys(THREE, color, rough == null ? 0.5 : rough, extra);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color:0xeefaff, roughness:0.03, metalness:0, transparent:true, opacity:0.2,
    clearcoat:1, clearcoatRoughness:0.02, envMapIntensity:1.45, side:THREE.FrontSide, depthWrite:false
  });
  const glassProfile = [
    new THREE.Vector2(0.48,0.10), new THREE.Vector2(0.56,0.12),
    new THREE.Vector2(0.63,0.20), new THREE.Vector2(0.70,0.56),
    new THREE.Vector2(0.78,1.06), new THREE.Vector2(0.86,1.63),
    new THREE.Vector2(0.91,2.16), new THREE.Vector2(0.925,2.28)
  ];
  const glass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 80), glassMat);
  glass.castShadow = true; glass.receiveShadow = true; root.add(glass);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.13, 64),
    mat(0xfbf9f3, 0.16, { transparent:true, opacity:0.64, metalness:0.05 }));
  foot.position.y = 0.07; foot.castShadow = true; foot.receiveShadow = true; root.add(foot);
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 12, 72),
    mat(0xffffff, 0.1, { transparent:true, opacity:0.82 }));
  footRing.rotation.x = Math.PI / 2; footRing.position.y = 0.135; root.add(footRing);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.038, 14, 96),
    mat(0xffffff, 0.08, { transparent:true, opacity:0.9 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 2.275; root.add(rim);
  /* soft reflection streaks on the glass wall so the transparent cup still reads as glass */
  const streakProfile = [
    new THREE.Vector2(0.585,0.28), new THREE.Vector2(0.655,0.64), new THREE.Vector2(0.735,1.14),
    new THREE.Vector2(0.815,1.66), new THREE.Vector2(0.865,2.06)
  ];
  const streakMat = opacity => new THREE.MeshBasicMaterial({
    color:0xffffff, transparent:true, opacity, depthWrite:false, side:THREE.DoubleSide, toneMapped:false
  });
  const streakA = new THREE.Mesh(new THREE.LatheGeometry(streakProfile, 12, -1.08, 0.24), streakMat(0.32));
  const streakB = new THREE.Mesh(new THREE.LatheGeometry(streakProfile, 8, 0.72, 0.13), streakMat(0.2));
  root.add(streakA, streakB);

  /* layered filling seen through the glass: dark fruit/crumb base, pale cream, soft cream crown */
  const isDarkBase = /Oreo|Nutella/i.test(B.base);
  const fillDark = new THREE.Color(look.sundae).lerp(new THREE.Color(look.crumb), isDarkBase ? 0.35 : 0.55);
  const fillLight = new THREE.Color(look.sundae).lerp(new THREE.Color(0xfff3dc), isDarkBase ? 0.42 : 0.62);
  const fillMid = new THREE.Color(look.sundae).lerp(new THREE.Color(0xfff6e6), isDarkBase ? 0.26 : 0.40);
  const darkLayer = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.01,0.18), new THREE.Vector2(0.47,0.18), new THREE.Vector2(0.535,0.24),
    new THREE.Vector2(0.605,0.58), new THREE.Vector2(0.665,0.94), new THREE.Vector2(0.01,0.94)
  ], 64), mat(fillDark, 0.58, { clearcoat:0.35, clearcoatRoughness:0.32 }));
  darkLayer.castShadow = true; darkLayer.receiveShadow = true; root.add(darkLayer);
  const lightLayer = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.01,0.90), new THREE.Vector2(0.655,0.90), new THREE.Vector2(0.705,1.06),
    new THREE.Vector2(0.775,1.50), new THREE.Vector2(0.815,1.70), new THREE.Vector2(0.01,1.70)
  ], 64), mat(fillLight, 0.46, { clearcoat:0.45, clearcoatRoughness:0.28 }));
  lightLayer.castShadow = true; lightLayer.receiveShadow = true; root.add(lightLayer);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.80, 64, 40), mat(fillMid, 0.42, { clearcoat:0.45, clearcoatRoughness:0.28 }));
  crown.scale.set(1, 0.42, 1); crown.position.y = 1.86;
  crown.castShadow = true; crown.receiveShadow = true; root.add(crown);

  /* crunchy crumble bed at the bottom */
  const crumbMat = mat(look.crumb, 0.9);
  const crumbs = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.455, 0.10, 48), crumbMat);
  crumbs.position.y = 0.245; root.add(crumbs);
  for (let i = 0; i < 24; i++){
    const a = i * 2.399, r = 0.12 + b3rand(i + 5) * 0.34;
    const bit = new THREE.Mesh(new THREE.DodecahedronGeometry(0.024 + b3rand(i + 8) * 0.026, 0),
      i % 3 === 0 ? mat(look.crumb, 0.9) : mat(0xd0a06a, 0.88));
    bit.position.set(Math.cos(a) * r, 0.30 + b3rand(i + 2) * 0.08, Math.sin(a) * r);
    bit.rotation.set(b3rand(i) * 2, b3rand(i + 1) * 2, b3rand(i + 3) * 2);
    bit.castShadow = true; root.add(bit);
  }
  /* fruit slices pressed against the inside of the glass in the creamy layer */
  const fruitCols = [0xf4a72a, 0xe2425c, 0xffd15c, 0xee6a7a, 0xf7b93e];
  for (let i = 0; i < 12; i++){
    const a = i / 12 * Math.PI * 2 + 0.35;
    const y = 1.14 + (i % 3) * 0.17 + b3rand(i + 21) * 0.05;
    const fillR = 0.705 + (y - 1.06) * 0.163;
    const sz = 0.09 + b3rand(i + 12) * 0.045;
    const thick = sz * 0.36;
    const rad = fillR + thick * 0.5 + 0.006;
    const piece = new THREE.Mesh(b3rbox(THREE, sz, sz * 0.72, thick, 0.024),
      mat(fruitCols[i % fruitCols.length], 0.34, { clearcoat:0.6, clearcoatRoughness:0.18 }));
    piece.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    piece.rotation.y = -a + Math.PI / 2; piece.rotation.z = b3rand(i + 4) * 0.9 - 0.45;
    root.add(piece);
  }
  /* fruit / crumble pieces pressed against the glass in the seam between the layers */
  const chunkCols = [0xf6b42a, 0xf18a2b, 0xd94361, 0xffd36a];
  const chunkA = new THREE.Color(look.crumb);
  for (let i = 0; i < 16; i++){
    const a = i / 16 * Math.PI * 2 + 0.2;
    const y = 0.93 + b3rand(i + 3) * 0.15;
    const rad = 0.685 + (y - 0.93) * 0.26 + b3rand(i + 9) * 0.025;
    const col = (B.base.indexOf("Oreo") >= 0 || B.base.indexOf("Nutella") >= 0)
      ? new THREE.Color(i % 3 ? look.crumb : 0x5a3a2a).lerp(chunkA, 0.4).getHex()
      : chunkCols[i % chunkCols.length];
    const sz = 0.05 + b3rand(i + 4) * 0.035;
    const bit = new THREE.Mesh(b3rbox(THREE, sz, sz * 0.9, sz * 0.9, 0.015), mat(col, 0.42, { clearcoat:0.5 }));
    bit.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    bit.rotation.set(b3rand(i) * 2, a, b3rand(i + 6) * 2);
    bit.castShadow = true; root.add(bit);
  }
  const mint = b3mintSprig(THREE, 1.0);
  mint.position.set(1.06, 0.035, 0.66); mint.rotation.y = -0.4; root.add(mint);
}

function b3buildSundaeSauce(THREE, root){
  const sauceMat = b3.sauceMat; if (!sauceMat) return;
  /* one glossy ribbon circling the crown under the rim, with slow drips down the glass */
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.026, 12, 104), sauceMat);
  ribbon.rotation.x = Math.PI / 2; ribbon.position.y = 1.71; ribbon.castShadow = true; root.add(ribbon);
  [0.5, 2.6, 4.5].forEach((a, i) => {
    const len = 0.30 + i * 0.11;
    const rad = 0.812;
    const pts = [
      new THREE.Vector3(Math.cos(a) * rad, 1.70, Math.sin(a) * rad),
      new THREE.Vector3(Math.cos(a + 0.045) * (rad + 0.012), 1.70 - len * 0.5, Math.sin(a + 0.045) * (rad + 0.012)),
      new THREE.Vector3(Math.cos(a + 0.02) * (rad + 0.006), 1.70 - len, Math.sin(a + 0.02) * (rad + 0.006))
    ];
    const drip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.024, 10, false), sauceMat);
    drip.castShadow = true; root.add(drip);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), sauceMat);
    bead.scale.set(1, 1.3, 1); bead.position.copy(pts[2]); bead.position.y -= 0.024; root.add(bead);
  });
}

/* ============================================================
   Scene, camera, gestures, render loop
   ============================================================ */
function b3syncTools(){
  if (!b3) return;
  const spin = document.querySelector('#v-build [data-b3action="spin"]');
  if (spin){
    spin.setAttribute("aria-pressed", String(!!b3.autoSpin));
    spin.title = b3.autoSpin ? "Pause auto-spin" : "Resume auto-spin";
    spin.setAttribute("aria-label", spin.title);
    spin.innerHTML = b3.autoSpin ? B3_ICON.pause : B3_ICON.play;
  }
}
function b3clampZoom(z){ return Math.max(0.62, Math.min(1.65, z)); }
function b3applyCam(instant){
  if (!b3) return;
  const wantDist = b3.baseDist / b3.zoom;
  if (!b3.camCur) b3.camCur = { x:b3.target.x, y:b3.target.y, z:b3.target.z, dist:wantDist };
  else if (instant !== false){
    b3.camCur.x = b3.target.x; b3.camCur.y = b3.target.y; b3.camCur.z = b3.target.z; b3.camCur.dist = wantDist;
  }
  b3.cam.position.set(b3.camCur.x, b3.camCur.y, b3.camCur.z).addScaledVector(b3.camDir, b3.camCur.dist);
  b3.cam.lookAt(b3.camCur.x, b3.camCur.y, b3.camCur.z);
  b3.cam.updateMatrixWorld(true);
}
function b3camStep(dt){
  if (!b3 || !b3.camCur) return;
  const wantDist = b3.baseDist / b3.zoom;
  const k = 1 - Math.exp(-Math.min(dt, 0.05) * 9);
  b3.camCur.x += (b3.target.x - b3.camCur.x) * k;
  b3.camCur.y += (b3.target.y - b3.camCur.y) * k;
  b3.camCur.z += (b3.target.z - b3.camCur.z) * k;
  b3.camCur.dist += (wantDist - b3.camCur.dist) * k;
  b3applyCam(false);
}

function b3clearFx(){
  if (!b3 || !b3.fx) return;
  b3.fx.children.slice().forEach(o => {
    b3.fx.remove(o);
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}
function b3serve(){
  if (!b3 || !window.THREE) return;
  const THREE = window.THREE;
  b3.serveT = 0; b3.autoSpin = true; b3.vel = 0; b3syncTools();
  b3clearFx();
  const box = new THREE.Box3().setFromObject(b3.group);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const spread = Math.max(size.x, size.z) * 0.58 + 0.26;
  const palette = [0xffd166, 0xfff3c4, 0xffb020, 0xffffff, 0xffe08a];
  for (let i = 0; i < 28; i++){
    const geo = i % 3 === 0
      ? new THREE.OctahedronGeometry(0.05 + Math.random() * 0.04, 0)
      : new THREE.SphereGeometry(0.032 + Math.random() * 0.024, 8, 6);
    const mat = new THREE.MeshBasicMaterial({
      color:palette[i % palette.length], transparent:true, opacity:0.95, toneMapped:false, depthWrite:false
    });
    const m = new THREE.Mesh(geo, mat);
    const a = Math.random() * Math.PI * 2, r = 0.12 + Math.random() * spread;
    m.position.set(center.x + Math.cos(a) * r, Math.max(center.y + 0.15, box.max.y - 0.3) + Math.random() * 0.22, center.z + Math.sin(a) * r);
    m.userData.v = { x:Math.cos(a) * 0.34 * (0.35 + Math.random()), y:0.9 + Math.random() * 0.85, z:Math.sin(a) * 0.34 * (0.35 + Math.random()) };
    m.userData.age = 0; m.userData.life = 0.72 + Math.random() * 0.5;
    b3.fx.add(m);
  }
  const btn = document.querySelector('#v-build [data-b3action="serve"]');
  if (btn){
    btn.classList.remove("is-busy"); void btn.offsetWidth; btn.classList.add("is-busy");
    setTimeout(() => btn.classList.remove("is-busy"), 680);
  }
  const hint = $("b3hint");
  if (hint) hint.classList.add("quiet");
}
function b3cycleView(){
  if (!b3) return null;
  const views = [
    { rx:0.16, zoom:1.00, label:"Classic view" },
    { rx:0.44, zoom:1.16, label:"Closer look" },
    { rx:0.04, zoom:0.92, label:"Low angle" }
  ];
  b3.viewIdx = ((b3.viewIdx || 0) + 1) % views.length;
  const v = views[b3.viewIdx];
  b3.rx = v.rx; b3.zoom = v.zoom; b3.vel = 0; b3.ry = (b3.ry || 0) + 0.5;
  const btn = document.querySelector('#v-build [data-b3action="view"]');
  if (btn){
    btn.title = "Camera angle " + (b3.viewIdx + 1) + " of 3 \u00b7 " + v.label;
    btn.setAttribute("aria-label", btn.title);
  }
  return v;
}
function b3resetView(){
  if (!b3) return;
  b3.ry = 0.42; b3.rx = 0.16; b3.zoom = 1; b3.vel = 0; b3.serveT = 1; b3.viewIdx = 0;
  b3.group.position.y = 0;
  if (b3.root) b3.root.position.y = 0;
  const vb = document.querySelector('#v-build [data-b3action="view"]');
  if (vb){ vb.title = "Camera angle 1 of 3 \u00b7 Classic view"; vb.setAttribute("aria-label", vb.title); }
  b3applyCam(true);
}

function b3cleanupSparkles(dt){
  if (!b3 || !b3.fx || !b3.fx.children.length) return;
  const d = dt || 0.016;
  b3.fx.children.slice().forEach(m => {
    const u = m.userData; u.age += d;
    m.position.x += u.v.x * 60 * d; m.position.y += u.v.y * 60 * d; m.position.z += u.v.z * 60 * d;
    u.v.y -= 1.15 * d;
    const k = 1 - u.age / u.life;
    if (k <= 0){
      b3.fx.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose();
    } else {
      m.material.opacity = Math.min(1, k * 1.7);
      m.rotation.x += 3.3 * d; m.rotation.y += 4.2 * d;
      const s = 0.7 + k * 0.6; m.scale.setScalar(s);
    }
  });
}

const B3_EASE = {
  outBack(t){ const c1 = 1.55, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outCubic(t){ return 1 - Math.pow(1 - t, 3); },
  inOut(t){ return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
};
const B3_LAYOUT = {
  waffle: {
    /* seats pressed a little into the waffle grid (grid top is 0.399) */
    1: [[0, 0.506, 0, 0.88]],
    2: [[-0.40, 0.500, 0.06, 0.84], [0.40, 0.500, -0.05, 0.84]],
    3: [[0, 0.631, -0.16, 0.82], [-0.50, 0.491, 0.26, 0.78], [0.50, 0.491, 0.24, 0.78]]
  },
  sundae: {
    1: [[0, 2.26, 0, 1.04]],
    2: [[-0.32, 2.24, 0.05, 0.98], [0.32, 2.24, -0.04, 0.98]],
    3: [[0, 2.50, -0.12, 0.94], [-0.34, 2.22, 0.14, 0.90], [0.34, 2.22, 0.11, 0.90]]
  }
};
function b3scoopLayout(kind, count){ return (B3_LAYOUT[kind] && B3_LAYOUT[kind][count]) || []; }
function b3scoopTopsFromLayout(kind, count){
  return b3scoopLayout(kind, count).map(sp => ({ x:sp[0], y:sp[1] + 0.47 * sp[3], z:sp[2], s:sp[3] }));
}
function b3disposeObject(obj){
  (obj.children || []).slice().forEach(c => b3disposeObject(c));
  if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.b3cached)) obj.geometry.dispose();
  if (obj.material){
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach(m => { if (m && m.dispose && !(m.userData && m.userData.b3cached)) m.dispose(); });
  }
}
function b3clearGroup(g){
  if (!g) return;
  g.children.slice().forEach(c => { g.remove(c); b3disposeObject(c); });
}
function b3scoopMaterial(THREE, name){
  const f = b3findScoop(name); if (!f) return null;
  if (!b3.scoopMats) b3.scoopMats = {};
  if (!b3.scoopMats[name]){
    const m = b3scoopMat(THREE, f[2]);
    if (m){ m.userData.b3cached = true; b3.scoopMats[name] = m; }
  }
  return b3.scoopMats[name];
}
function b3stripDrizzle(mesh){
  mesh.children.slice().forEach(c => {
    if (c.userData && c.userData.drizzle){
      mesh.remove(c);
      c.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
  });
}
function b3applyDrizzle(THREE){
  if (!b3 || !b3.slots) return;
  b3.slots.forEach(slot => {
    if (!slot || !slot.mesh) return;
    b3stripDrizzle(slot.mesh);
    if (b3.sauceMat && !slot.leaving) slot.mesh.add(b3drizzleScoop(THREE, b3.sauceMat));
  });
}
function b3trackPop(slot){ if (!b3.pops) b3.pops = []; if (b3.pops.indexOf(slot) < 0) b3.pops.push(slot); }
function b3untrackPop(slot){ const i = (b3.pops || []).indexOf(slot); if (i >= 0) b3.pops.splice(i, 1); }
function b3refreshScoopMeshes(){
  b3.scoopMeshes = (b3.slots || []).filter(s => s && s.mesh && !s.leaving).map(s => s.mesh);
}

/* Reconcile the scoop meshes with the wanted flavours.
   Existing scoops are kept (and glide to their new place); only a newly
   added flavour gets a pop-in, and removed ones shrink away. */
function b3syncScoops(THREE, names){
  if (!b3.slots) b3.slots = [null, null, null];
  if (!b3.parts || !b3.parts.scoops) return;
  const old = b3.slots;
  const used = new Set();
  const next = [null, null, null];
  const kind = B.kind;
  const layout = b3scoopLayout(kind, names.length);
  names.slice(0, 3).forEach((name, i) => {
    const f = b3findScoop(name); if (!f) return;
    const sp = layout[i] || (kind === "waffle" ? [0, 0.735, 0, 0.88] : [0, 2.2, 0, 0.9]);
    const rot = kind === "waffle" ? [0.1 * i, i * 1.15, (i - 1) * 0.08] : [0.08 * i, 0.8 * i + i * 0.3, 0.04];
    let slot = (old[i] && old[i].mesh && !old[i].leaving && old[i].name === name) ? old[i] : null;
    if (!slot){
      for (let j = 0; j < 3; j++){
        const s = old[j];
        if (s && s.mesh && !s.leaving && !used.has(s) && s.name === name){ slot = s; break; }
      }
    }
    const toPos = new THREE.Vector3(sp[0], sp[1], sp[2]);
    if (slot){
      used.add(slot);
      const m = slot.mesh;
      m.userData.slot = i;
      const moving = m.position.distanceToSquared(toPos) > 1e-5 || Math.abs(m.scale.x - sp[3]) > 0.01;
      if (moving){
        b3untrackPop(slot);
        const wasSmall = m.scale.x < sp[3] * 0.6;
        slot.anim = { mode:wasSmall ? "in" : "move", t:0, dur:wasSmall ? 0.36 : 0.30,
          fromPos:m.position.clone(), toPos:toPos.clone(), fromScale:m.scale.x, toScale:sp[3] };
        b3trackPop(slot);
      }
      slot.sp = sp; slot.targetScale = sp[3]; slot.name = name;
      m.rotation.set(rot[0], rot[1], rot[2]);
      next[i] = slot;
      return;
    }
    const mat = b3scoopMaterial(THREE, name);
    const seed = (kind === "waffle" ? 1.3 : 3.4) + i * (kind === "waffle" ? 2.7 : 4.2);
    const sharp = /chocolate|choco|nutella|brownie|oreo/i.test(String(name));
    const geo = b3scoopGeo(THREE, seed, sharp);
    geo.userData.b3cached = true;
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(toPos); m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.setScalar(0.01);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.scoop = name; m.userData.slot = i;
    b3.parts.scoops.add(m);
    if (typeof b3addChips === "function") b3addChips(THREE, m, name, seed);
    /* spawn just above the resting spot: a frozen frame must never look detached */
    const fromPos = toPos.clone();
    fromPos.y += 0.05;
    fromPos.z += 0.03;
    slot = { mesh:m, name, sp, targetScale:sp[3], leaving:false, anim:{ mode:"in", t:0, dur:0.50,
      fromPos, toPos:toPos.clone(), fromScale:0.01, toScale:sp[3] } };
    b3trackPop(slot);
    next[i] = slot;
  });
  old.forEach(s => {
    if (!s || !s.mesh || s.leaving || used.has(s)) return;
    s.leaving = true;
    b3untrackPop(s);
    s.anim = { mode:"out", t:0, dur:0.22, fromScale:s.mesh.scale.x };
    b3trackPop(s);
  });
  b3.slots = next;
  b3refreshScoopMeshes();
}

function b3syncSauce(THREE){
  if (!b3.parts) return;
  b3clearGroup(b3.parts.sauce);
  if (b3.parts.scoops) b3.parts.scoops.children.forEach(m => { if (m.userData && m.userData.scoop) b3stripDrizzle(m); });
  if (b3.sauceMat){ b3.sauceMat.dispose(); b3.sauceMat = null; }
  b3.sauceMat = b3sauceMaterial(THREE);
  if (!b3.sauceMat) return;
  if (B.kind === "waffle") b3buildWaffleSauce(THREE, b3.parts.sauce);
  else b3buildSundaeSauce(THREE, b3.parts.sauce);
  b3applyDrizzle(THREE);
}

function b3syncToppings(THREE){
  if (!b3.parts) return;
  const g = b3.parts.toppings;
  b3clearGroup(g);
  const tops = b3scoopTopsFromLayout(B.kind, B.scoops.length);
  if (B.kind === "waffle"){
    const hasS = tops.length > 0;
    b3addToppings(THREE, g, { kind:"waffle", topY:0.405 + 0.02, maxR:hasS ? 0.98 : 0.96, minR:hasS ? 0.64 : 0.14, scoopTops:tops });
  } else {
    const nSc = tops.length;
    b3addToppings(THREE, g, { kind:"sundae", topY:nSc ? 2.24 : 2.20, maxR:nSc ? 0.62 : 0.46, minR:nSc ? 0.05 : 0.04, scoopTops:tops });
  }
}

function b3buildAll(THREE){
  if (b3.root){
    b3.group.remove(b3.root);
    b3disposeObject(b3.root);
  }
  b3clearFx();
  const root = new THREE.Group();
  b3.root = root; b3.group.add(root);
  const parts = {};
  ["base", "sauce", "scoops", "toppings"].forEach(n => { const g = new THREE.Group(); parts[n] = g; root.add(g); });
  b3.parts = parts;
  root.userData.scaleTarget = B.size === "Half" ? 0.84 : 1;
  root.scale.setScalar(root.userData.scaleTarget);
  b3.slots = [null, null, null];
  b3.pops = [];
  b3.sauceMat = null;
  if (B.kind === "waffle") b3buildWaffleBase(THREE, parts.base);
  else b3buildSundaeBase(THREE, parts.base);
  b3syncScoops(THREE, B.scoops.slice(0, 3));
  b3syncSauce(THREE);
  b3syncToppings(THREE);
}

function b3sameList(a, b){
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/* Incremental build: only the parts that changed are rebuilt or moved.
   Scoop meshes are reused across changes so adding/removing a scoop is a
   small tween instead of re-creating the whole dessert on every tap. */
function b3build(){
  if (!b3 || !window.THREE) return;
  const THREE = window.THREE;
  const now = { kind:B.kind, base:B.base, size:B.size, scoops:B.scoops.slice(0, 3), sauce:B.sauce || "", toppings:B.toppings.slice() };
  const prev = b3.state;
  const first = !b3.root || !b3.parts;
  if (first || !prev || prev.kind !== now.kind || prev.base !== now.base){
    b3buildAll(THREE);
    b3.state = now;
    b3fit(first);
    b3.renderer.render(b3.scene, b3.cam);
    return;
  }
  const scoopsChanged = !b3sameList(prev.scoops, now.scoops);
  const sauceChanged = prev.sauce !== now.sauce;
  const toppingsChanged = !b3sameList(prev.toppings, now.toppings);
  const sizeChanged = prev.size !== now.size;
  if (!scoopsChanged && !sauceChanged && !toppingsChanged && !sizeChanged) return;
  if (scoopsChanged) b3syncScoops(THREE, now.scoops);
  if (sauceChanged) b3syncSauce(THREE);
  else if (scoopsChanged) b3applyDrizzle(THREE);
  if (scoopsChanged || sauceChanged || toppingsChanged) b3syncToppings(THREE);
  if (sizeChanged) b3.root.userData.scaleTarget = now.size === "Half" ? 0.84 : 1;
  b3.state = now;
  b3fit(false);
  b3.renderer.render(b3.scene, b3.cam);
}

function b3fit(instant){
  if (!b3 || !window.THREE || !b3.root) return;
  const THREE = window.THREE;
  const g = b3.group, root = b3.root;
  const prevRot = g.rotation.clone(), prevPos = g.position.clone();
  const keepScale = root.scale.x;
  const fitScale = root.userData.scaleTarget || 1;
  root.scale.setScalar(fitScale);
  g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverse(o => {
    if (o.isMesh && o.geometry && o.visible){
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.geometry.boundingBox){
        const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        box.union(bb);
      }
    }
  });
  root.scale.setScalar(keepScale);
  g.rotation.copy(prevRot); g.position.copy(prevPos); g.updateMatrixWorld(true);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z])
    corners.push(new THREE.Vector3(x, y, z));
  const cam = b3.cam, v = new THREE.Vector3();
  const tryDist = d => {
    cam.position.copy(center).addScaledVector(b3.camDir, d);
    cam.lookAt(center); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    for (const c of corners){
      v.copy(c).project(cam);
      if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.88 || v.z > 1) return false;
    }
    return true;
  };
  let lo = 0.4, hi = 42;
  for (let i = 0; i < 34; i++){ const mid = (lo + hi) / 2; if (tryDist(mid)) hi = mid; else lo = mid; }
  b3.baseDist = Math.max(2.4, hi);
  const size = box.getSize(new THREE.Vector3());
  b3.target.copy(center);
  b3.target.y -= Math.min(0.20, Math.max(0.05, size.y * 0.036));
  b3applyCam(instant === true);
}

function b3resize(){
  if (!b3) return;
  const host = $("b3stagehost"); if (!host) return;
  const w = Math.round(host.clientWidth), h = Math.round(host.clientHeight);
  if (!w || !h) return;
  b3.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  b3.renderer.setSize(w, h, false);
  b3.cam.aspect = w / h;
  b3.cam.updateProjectionMatrix();
  b3fit(true);
}

function b3rayFromEvent(e){
  const cv = b3.renderer.domElement;
  const r = cv.getBoundingClientRect();
  const pt = new window.THREE.Vector2(
    ((e.clientX - r.left) / r.width) * 2 - 1,
    -((e.clientY - r.top) / r.height) * 2 + 1
  );
  b3.ray.setFromCamera(pt, b3.cam);
  return b3.ray.intersectObjects(b3.scoopMeshes, false);
}
function b3tap(e){
  if (!b3 || !b3.scoopMeshes.length) return;
  const hits = b3rayFromEvent(e);
  if (!hits.length) return;
  const name = hits[0].object.userData.scoop;
  const slotIdx = hits[0].object.userData.slot;
  if (!name) return;
  b3mutate(() => {
    const j = (B.scoops[slotIdx] === name) ? slotIdx : B.scoops.lastIndexOf(name);
    if (j >= 0) B.scoops.splice(j, 1); else return false;
  }, { toastMsg:name + " scoop removed" });
}
function b3pinchDist(){
  const pts = Array.from(b3.pointers.values());
  if (pts.length < 2) return 0;
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

function b3bindCanvas(canvas){
  const THREE = window.THREE;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Interactive 3D preview of your custom dessert. Drag to rotate, pinch or scroll to zoom, and tap a scoop to remove it.");

  canvas.addEventListener("pointerdown", e => {
    if (!b3) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    b3.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    if (b3.pointers.size === 1){
      b3.drag = true; b3.moved = 0; b3.lx = e.clientX; b3.ly = e.clientY; b3.vel = 0;
      b3.downTime = performance.now(); b3.moveT = 0; b3.wasPinch = false;
      canvas.style.cursor = "grabbing";
    } else {
      b3.drag = false; b3.wasPinch = true; b3.pinchDist = b3pinchDist();
      b3.moved = 999; b3.vel = 0;
    }
  });
  canvas.addEventListener("pointermove", e => {
    if (!b3) return;
    if (b3.pointers.has(e.pointerId)) b3.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (b3.pointers.size >= 2){
      const dist = b3pinchDist();
      if (b3.pinchDist > 0 && dist > 0){
        b3.zoom = b3clampZoom(b3.zoom * (1 + (dist - b3.pinchDist) * 0.0062));
        b3.pinchDist = dist;
        b3applyCam(false);
      }
      b3.moved = 999;
      return;
    }
    if (!b3.drag){
      if (e.pointerType === "mouse" && b3.pointers.size === 0){
        const now = performance.now();
        if (!b3.hoverAt || now - b3.hoverAt > 70){
          b3.hoverAt = now;
          canvas.style.cursor = b3.scoopMeshes.length && b3rayFromEvent(e).length ? "pointer" : "grab";
        }
      }
      return;
    }
    const dx = e.clientX - b3.lx, dy = e.clientY - b3.ly;
    b3.moved += Math.abs(dx) + Math.abs(dy);
    b3.ry += dx * 0.0082;
    const nowMs = performance.now();
    const gap = Math.max(8, Math.min(120, nowMs - (b3.moveT || nowMs - 16))) / 1000;
    b3.moveT = nowMs;
    b3.vel = Math.max(-9, Math.min(9, (dx * 0.0082) / gap));
    b3.rx = Math.max(-0.32, Math.min(0.82, b3.rx + dy * 0.0052));
    b3.lx = e.clientX; b3.ly = e.clientY;
  });
  const endPointer = (e, cancelled) => {
    if (!b3) return;
    const had = b3.pointers.delete(e.pointerId);
    try{ canvas.releasePointerCapture(e.pointerId); }catch(err){}
    if (!had) return;
    if (b3.pointers.size === 1){
      b3.drag = false; b3.wasPinch = true; b3.vel = 0;
      return;
    }
    if (b3.pointers.size === 0){
      const isTap = !cancelled && !b3.wasPinch && b3.moved < 7 && (performance.now() - b3.downTime) < 480;
      if (cancelled) b3.vel = 0;
      b3.drag = false; b3.wasPinch = false; b3.pinchDist = null;
      canvas.style.cursor = "grab";
      if (isTap) b3tap(e);
    }
  };
  canvas.addEventListener("pointerup", e => endPointer(e, false));
  canvas.addEventListener("pointercancel", e => endPointer(e, true));
  canvas.addEventListener("lostpointercapture", e => { if (b3 && b3.pointers.has(e.pointerId)) endPointer(e, true); });
  canvas.addEventListener("wheel", e => {
    if (!b3) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY;
    b3.zoom = b3clampZoom(b3.zoom * Math.exp(-dy * 0.0011));
    b3applyCam(false);
  }, { passive:false });
  canvas.addEventListener("dblclick", e => { e.preventDefault(); b3resetView(); toast("Camera reset"); });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
}

function b3mount(){
  const host = $("b3stagehost");
  if (!host) return;
  if (!window.THREE){
    if (!host.querySelector(".b3nothree"))
      host.insertAdjacentHTML("beforeend", '<div class="b3nothree">3D needs the three.js library from the CDN and it did not load. Everything else works: the prices and the cart are the same.</div>');
    return;
  }
  const THREE = window.THREE;
  if (!b3){
    const canvas = document.createElement("canvas");
    canvas.id = "b3canvas";
    let renderer;
    try{ renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, preserveDrawingBuffer:true }); }
    catch(err){
      if (!host.querySelector(".b3nothree"))
        host.insertAdjacentHTML("beforeend", '<div class="b3nothree">This device or browser has no WebGL, so the 3D view cannot draw here. The base, the scoops and the prices still work exactly the same.</div>');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (THREE.SRGBColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
    /* a round cafe table under the plinth; the backdrop behind it is CSS so the frame never feels empty */
    const table = new THREE.Mesh(new THREE.CylinderGeometry(2.56, 2.70, 0.14, 112),
      new THREE.MeshStandardMaterial({ color:0xf8ead2, roughness:0.84 }));
    table.position.y = -0.19; table.receiveShadow = true; table.castShadow = true; scene.add(table);
    const tableInlay = new THREE.Mesh(new THREE.RingGeometry(1.94, 2.50, 112),
      new THREE.MeshStandardMaterial({ color:0xfff8ec, roughness:0.72 }));
    tableInlay.rotation.x = -Math.PI / 2; tableInlay.position.y = -0.118; tableInlay.receiveShadow = true; scene.add(tableInlay);
    const tableEdge = new THREE.Mesh(new THREE.TorusGeometry(2.56, 0.045, 12, 112),
      new THREE.MeshStandardMaterial({ color:0xd9b784, roughness:0.46, metalness:0.14 }));
    tableEdge.rotation.x = Math.PI / 2; tableEdge.position.y = -0.122; scene.add(tableEdge);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.98, 0.15, 96),
      new THREE.MeshPhysicalMaterial({ color:0xfffbf2, roughness:0.3, clearcoat:0.7, clearcoatRoughness:0.22 }));
    plinth.position.y = -0.075; plinth.receiveShadow = true; plinth.castShadow = true; scene.add(plinth);
    const plinthRim = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.022, 10, 96),
      new THREE.MeshStandardMaterial({ color:0xddc9aa, roughness:0.32, metalness:0.14 }));
    plinthRim.rotation.x = Math.PI / 2; plinthRim.position.y = 0.004; scene.add(plinthRim);

    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    cam.position.set(0, 3.45, 7.2);
    scene.environment = b3env(THREE, renderer);
    scene.add(new THREE.HemisphereLight(0xfff8eb, 0x8b7052, 0.6));
    const key = new THREE.DirectionalLight(0xfff3dc, 2.15);
    key.position.set(4.5, 8.5, 6); key.castShadow = true;
    const sm = Math.min(1024, renderer.capabilities.maxTextureSize || 1024);
    key.shadow.mapSize.set(sm, sm);
    key.shadow.camera.near = 1; key.shadow.camera.far = 30;
    key.shadow.camera.left = -6; key.shadow.camera.right = 6;
    key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0009; key.shadow.radius = 3;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xfff4e6, 0.85); rim.position.set(-5.5, 4.5, -4.5); scene.add(rim);
    const warm = new THREE.DirectionalLight(0xffd39a, 0.4); warm.position.set(-2, 3, 5); scene.add(warm);
    const fill = new THREE.DirectionalLight(0xfff5e8, 0.3); fill.position.set(3.6, 2.5, 4.6); scene.add(fill);

    const group = new THREE.Group(); scene.add(group);
    const fx = new THREE.Group(); scene.add(fx);
    b3 = {
      renderer, scene, cam, group, fx,
      drag:false, lx:0, ly:0, ry:0.42, rx:0.16, vel:0, moved:0,
      autoSpin:true, serveT:1, zoom:1, baseDist:7.2,
      camDir:new THREE.Vector3(0, 0.46, 1).normalize(),
      target:new THREE.Vector3(0, 1, 0),
      camCur:null, root:null, parts:null, slots:[null, null, null], state:null,
      scoopMats:{}, sauceMat:null, pops:[], scoopMeshes:[], pointers:new Map(),
      ray:new THREE.Raycaster()
    };
    b3bindCanvas(canvas);
    b3texInit();
    if (window.ResizeObserver) new ResizeObserver(() => b3resize()).observe(host);
    window.addEventListener("resize", () => b3resize());
    window.addEventListener("orientationchange", () => setTimeout(() => b3resize(), 160));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden){ b3stop(); return; }
      if (b3 && $("b3stagehost")){
        b3resize();
        if ($("v-build").classList.contains("on") && !b3raf) b3loop();
      }
    });
  }
  if (b3.renderer.domElement.parentNode !== host) host.insertBefore(b3.renderer.domElement, host.firstChild);
  b3resize();
  b3build();
  if (!b3raf && !document.hidden) b3loop();
  b3syncTools();
}

let b3lastT = 0;
function b3loop(now){
  b3raf = requestAnimationFrame(b3loop);
  if (!b3) return;
  const t = typeof now === "number" ? now : performance.now();
  let dt = b3lastT ? (t - b3lastT) / 1000 : 0.016;
  b3lastT = t;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(0.05, dt);
  const g = b3.group;
  if (!b3.drag){
    if (Math.abs(b3.vel || 0) > 0.006){
      b3.ry += b3.vel * dt;
      b3.vel *= Math.exp(-9 * dt);
    } else {
      b3.vel = 0;
      if (b3.autoSpin && b3.serveT >= 1) b3.ry += 0.2 * dt;
    }
  }
  const kRot = 1 - Math.exp(-8 * dt);
  g.rotation.y += (b3.ry - g.rotation.y) * kRot;
  g.rotation.x += (b3.rx - g.rotation.x) * kRot;
  if (b3.serveT < 1){
    b3.serveT = Math.min(1, b3.serveT + dt / 1.05);
    const st = b3.serveT;
    g.position.y = Math.sin(st * Math.PI) * 0.16;
    b3.ry += 1.25 * dt * (1 - st * 0.4);
    if (st >= 1) g.position.y = 0;
  }
  if (b3.root){
    const ts = b3.root.userData.scaleTarget || 1;
    const cs = b3.root.scale.x;
    if (Math.abs(ts - cs) > 0.0004){
      const k = 1 - Math.exp(-9 * dt);
      b3.root.scale.setScalar(cs + (ts - cs) * k);
    }
  }
  b3popsUpdate(dt);
  b3cleanupSparkles(dt);
  b3camStep(dt);
  b3.renderer.render(b3.scene, b3.cam);
}
function b3popsUpdate(dt){
  if (!b3 || !b3.pops || !b3.pops.length) return;
  const d = dt || 0.016;
  const list = b3.pops;
  for (let i = list.length - 1; i >= 0; i--){
    const p = list[i], m = p.mesh, a = p.anim;
    if (!m || !a){ list.splice(i, 1); continue; }
    a.t = Math.min(1, a.t + d / a.dur);
    const t = a.t;
    if (a.mode === "out"){
      const k = 1 - B3_EASE.outCubic(t);
      m.scale.setScalar(Math.max(0.01, a.fromScale * k));
      if (t >= 1){
        b3stripDrizzle(m);
        if (m.parent) m.parent.remove(m);
        p.leaving = true;
        list.splice(i, 1);
      }
      continue;
    }
    if (a.fromPos && a.toPos){
      const k = B3_EASE.inOut(t);
      m.position.lerpVectors(a.fromPos, a.toPos, k);
    }
    if (a.mode === "in"){
      const k = B3_EASE.outBack(t);
      m.scale.setScalar(Math.max(0.01, a.fromScale + (a.toScale - a.fromScale) * k));
    } else {
      const k = B3_EASE.outCubic(t);
      m.scale.setScalar(Math.max(0.01, a.fromScale + (a.toScale - a.fromScale) * k));
    }
    if (t >= 1){
      if (a.toPos) m.position.copy(a.toPos);
      m.scale.setScalar(a.toScale);
      p.anim = null;
      list.splice(i, 1);
    }
  }
}
function b3stop(){ if (b3raf){ cancelAnimationFrame(b3raf); b3raf = 0; } b3lastT = 0; }

/* ---------- photo snapshot ---------- */
function b3roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function b3wrapText(ctx, text, x, y, maxW, lineH, maxLines){
  const words = String(text || "").split(/\s+/); let line = "", lines = 0;
  for (let i = 0; i < words.length; i++){
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line){
      ctx.fillText(line, x, y); y += lineH; line = words[i]; lines++;
      if (maxLines && lines >= maxLines - 1 && i < words.length - 1){ line += "\u2026"; break; }
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineH;
}
function b3photo(){
  if (!b3 || !window.THREE) return;
  const THREE = window.THREE;
  try{
    b3.renderer.render(b3.scene, b3.cam);
    const src = b3.renderer.domElement;
    const W = 1080, H = 1380;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#fffaf0"); bg.addColorStop(0.55, "#fff1d8"); bg.addColorStop(1, "#f4ddb8");
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(255,176,32,.16)"; x.beginPath(); x.arc(980, 60, 260, 0, 7); x.fill();
    x.fillStyle = "rgba(23,195,162,.10)"; x.beginPath(); x.arc(40, 1330, 300, 0, 7); x.fill();

    x.fillStyle = "#152b44"; x.font = "900 72px 'Segoe UI', Arial, sans-serif"; x.fillText("MANGO'S", 64, 118);
    x.fillStyle = "#a06b11"; x.font = "800 25px 'Segoe UI', Arial, sans-serif";
    x.fillText("3D DESSERT STUDIO  \u00b7  BUILD YOUR OWN", 66, 158);
    x.fillStyle = "#172d47"; b3roundRect(x, W - 278, 66, 214, 58, 29); x.fill();
    x.fillStyle = "#ffc94f"; x.font = "900 23px 'Segoe UI', Arial, sans-serif"; x.textAlign = "center";
    x.fillText("LIVE 3D", W - 171, 103); x.textAlign = "left";

    const panelX = 54, panelY = 198, panelW = W - 108, panelH = 686;
    x.save(); b3roundRect(x, panelX, panelY, panelW, panelH, 44); x.clip();
    const sw = src.width, sh = src.height;
    const scale = Math.max(panelW / sw, panelH / sh);
    const dw = sw * scale, dh = sh * scale;
    x.drawImage(src, panelX + (panelW - dw) / 2, panelY + (panelH - dh) / 2, dw, dh);
    x.restore();
    x.strokeStyle = "rgba(160,124,78,.28)"; x.lineWidth = 4; b3roundRect(x, panelX, panelY, panelW, panelH, 44); x.stroke();

    const title = buildCartTitle();
    x.fillStyle = "#152b44"; x.font = "900 46px 'Segoe UI', Arial, sans-serif";
    x.fillText(title, 66, 962);
    x.fillStyle = "#52647a"; x.font = "750 25px 'Segoe UI', Arial, sans-serif";
    let yEnd = b3wrapText(x, buildShortLine(), 66, 1008, W - 132, 36, 4);

    const lineY = Math.max(yEnd + 18, 1130);
    x.strokeStyle = "rgba(160,124,78,.28)"; x.lineWidth = 3; x.setLineDash([10, 10]);
    x.beginPath(); x.moveTo(64, lineY); x.lineTo(W - 64, lineY); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#a06b11"; x.font = "900 22px 'Segoe UI', Arial, sans-serif"; x.fillText("YOUR TOTAL", 66, lineY + 55);
    x.fillStyle = "#152b44"; x.font = "900 58px 'Segoe UI', Arial, sans-serif"; x.fillText(money0(buildPrice()), 64, lineY + 118);
    x.fillStyle = "#8a765c"; x.font = "700 22px 'Segoe UI', Arial, sans-serif"; x.textAlign = "right";
    x.fillText("Prices before GST. Extras confirmed at the counter.", W - 64, lineY + 110); x.textAlign = "left";

    x.fillStyle = "#152b44"; x.font = "900 24px 'Segoe UI', Arial, sans-serif";
    x.fillText("MANGO'S \u00b7 Ice creams, waffles & shakes", 66, H - 62);
    x.fillStyle = "#8a765c"; x.font = "650 21px 'Segoe UI', Arial, sans-serif";
    const d = new Date();
    x.fillText("Nagawara, Bengaluru  \u00b7  " + d.toLocaleDateString(undefined, { day:"numeric", month:"short", year:"numeric" }), 66, H - 28);

    const url = c.toDataURL("image/png");
    b3.lastPhoto = url;
    const a = document.createElement("a");
    a.href = url; a.download = "mangos-" + (B.kind === "waffle" ? "waffle" : "sundae") + "-build.png";
    a.style.display = "none"; document.body.appendChild(a); a.click();
    setTimeout(() => { try{ a.remove(); }catch(e){} }, 500);
    toast("Photo saved to your downloads");
  }catch(err){ toast("Could not save the photo on this device"); }
}


/* ============================================================
   Build screen wiring: render, steps, actions, sharing, boot
   ============================================================ */
let b3inited = false, b3pendingShared = false;

function b3stripSharedUrl(){
  try{
    const u = new URL(location.href);
    u.searchParams.delete("build");
    if (u.hash) u.hash = u.hash.replace(/([#&?])build=[^&]+/, "");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  }catch(e){}
}
function b3hydrate(){
  if (b3inited) return;
  b3inited = true;
  const shared = b3sharedFromURL();
  if (shared){
    Object.assign(B, shared);
    B.step = "review";
    b3pendingShared = true;
    b3stripSharedUrl();
  } else {
    b3loadDraft();
  }
  if (!BUILD_BASES[B.kind]) B.kind = "waffle";
  if (!B.base || !BUILD_BASES[B.kind].includes(B.base)) B.base = BUILD_BASES[B.kind][0];
  B.step = b3stepValid(B.step);
  b3history = []; b3future = []; b3lastAction = null;
  b3saveDraft();
}

function renderBuild(){
  const el = $("v-build"); if (!el) return;
  if (!b3inited) b3hydrate();
  const bases = BUILD_BASES[B.kind];
  if (!B.base || bases.indexOf(B.base) < 0) B.base = bases[0];
  if (!el.querySelector("#b3stagehost")){
    el.innerHTML = buildSkeleton();
    el.addEventListener("click", b3onClick);
  }
  paintBuild();
  b3saveDraft();
  b3mount();
  if (b3pendingShared){
    b3pendingShared = false;
    toast("Shared build loaded");
  }
}

function b3sel(k, v){
  return "[" + k + '="' + String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"]';
}
function b3setStep(step){
  const next = b3stepValid(step);
  if (next === B.step) return;
  B.step = next;
  b3saveDraft();
  paintBuild();
  const btn = document.querySelector('#v-build [data-step="' + next + '"]');
  if (btn){ try{ btn.focus({ preventScroll:true }); }catch(e){} }
}

function b3onClick(e){
  const el = e.target && e.target.closest ? e.target.closest("button") : null;
  if (!el || !$("v-build").contains(el)) return;
  const d = el.dataset;

  if (d.step){ b3setStep(d.step); return; }
  if (el.id === "b3prev"){
    const i = b3stepIndex(B.step); if (i > 0) b3setStep(B3_STEPS[i - 1].id);
    return;
  }
  if (el.id === "b3next"){
    const i = b3stepIndex(B.step);
    if (i < B3_STEPS.length - 1) b3setStep(B3_STEPS[i + 1].id);
    return;
  }
  if (el.id === "b3add"){ addCustomToCart(); return; }
  if (d.b3action){ b3handleAction(d.b3action); return; }
  if (d.savedLoad !== undefined){ b3loadSaved(d.savedLoad); return; }
  if (d.savedDel !== undefined){ b3deleteSaved(d.savedDel); return; }

  if (d.kind !== undefined){
    const kind = d.kind === "sundae" ? "sundae" : "waffle";
    if (kind === B.kind) return;
    const hadScoops = B.scoops.length > 0;
    b3mutate(() => {
      B.kind = kind; B.base = BUILD_BASES[kind][0]; B.scoops = [];
    }, { toastMsg: "Switched to " + kind + (hadScoops ? " ? scoops cleared" : ""),
         focusSel: b3sel("data-kind", kind) });
    return;
  }
  if (d.base !== undefined){
    const n = d.base; if (!BUILD_BASES[B.kind].includes(n) || n === B.base) return;
    b3mutate(() => { B.base = n; }, { toastMsg: n + " selected", focusSel: b3sel("data-base", n) });
    return;
  }
  if (d.size !== undefined){
    const n = d.size; if ((n !== "Half" && n !== "Full") || n === B.size) return;
    b3mutate(() => { B.size = n; }, { toastMsg: n + " portion selected", focusSel: b3sel("data-size", n) });
    return;
  }
  if (d.scoopAdd !== undefined){
    const n = d.scoopAdd; if (!b3findScoop(n)) return;
    if (B.scoops.length >= 3){ toast("Three scoops is the most that fits"); return; }
    b3mutate(() => { B.scoops.push(n); }, { toastMsg: n + " scoop added" });
    return;
  }
  if (d.scoopRemove !== undefined){
    const n = d.scoopRemove, idx = B.scoops.lastIndexOf(n);
    if (idx < 0) return;
    b3mutate(() => { const j = B.scoops.lastIndexOf(n); if (j >= 0) B.scoops.splice(j, 1); }, { toastMsg: n + " scoop removed" });
    return;
  }
  if (d.scoopSlot !== undefined){
    const idx = parseInt(d.scoopSlot, 10);
    if (!(idx >= 0 && idx < B.scoops.length)) return;
    const n = B.scoops[idx];
    b3mutate(() => { B.scoops.splice(idx, 1); }, { toastMsg: n + " scoop removed" });
    return;
  }
  if (d.sauce !== undefined){
    const n = d.sauce;
    if (n && !SAUCES.some(x => x[0] === n)) return;
    const next = B.sauce === n ? "" : n;
    if (next === B.sauce) return;
    b3mutate(() => { B.sauce = next; }, { toastMsg: next ? next + " sauce added" : "No sauce", focusSel: b3sel("data-sauce", next) });
    return;
  }
  if (d.topping !== undefined){
    const n = d.topping; if (!TOPPINGS.includes(n)) return;
    const i = B.toppings.indexOf(n);
    const adding = i < 0;
    b3mutate(() => {
      const j = B.toppings.indexOf(n);
      if (j >= 0) B.toppings.splice(j, 1); else B.toppings.push(n);
    }, { toastMsg: adding ? n + " added" : n + " removed", focusSel: b3sel("data-topping", n) });
    return;
  }
}

function b3handleAction(kind){
  if (kind === "undo"){ b3undo(); return; }
  if (kind === "redo"){ b3redo(); return; }
  if (kind === "spin"){
    if (!b3) return;
    b3.autoSpin = !b3.autoSpin;
    b3syncTools();
    toast(b3.autoSpin ? "Auto-spin on" : "Auto-spin paused");
    return;
  }
  if (kind === "serve"){ b3serve(); return; }
  if (kind === "view"){ const v = b3cycleView(); if (v) toast("Camera angle " + ((b3.viewIdx || 0) + 1) + " of 3 \u00b7 " + v.label); return; }
  if (kind === "reset"){ b3resetView(); toast("Camera reset"); return; }
  if (kind === "photo"){ b3photo(); return; }
  if (kind === "surprise"){ b3surprise(); return; }
  if (kind === "save"){ b3saveCurrent(); return; }
  if (kind === "share"){ b3shareCurrent(); return; }
  if (kind === "clearall"){ b3clearAll(); return; }
}

function b3surprise(){
  const bases = BUILD_BASES[B.kind];
  const base = bases[Math.floor(Math.random() * bases.length)];
  const count = 1 + Math.floor(Math.random() * 3);
  const scoops = [];
  for (let i = 0; i < count; i++) scoops.push(SCOOPS[Math.floor(Math.random() * SCOOPS.length)][0]);
  const sauce = Math.random() < 0.8 ? SAUCES[Math.floor(Math.random() * SAUCES.length)][0] : "";
  const pool = TOPPINGS.filter(extraOn);
  for (let i = pool.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const toppings = pool.slice(0, 2 + Math.floor(Math.random() * 3));
  const size = Math.random() < 0.26 ? "Half" : "Full";
  b3mutate(() => {
    B.base = base; B.scoops = scoops; B.sauce = sauce; B.toppings = toppings; B.size = size;
  }, { step:"review", toastMsg:"Surprise! A fresh build just for you" });
}

function b3clearAll(){
  const first = BUILD_BASES[B.kind][0];
  if (B.base === first && !B.scoops.length && !B.sauce && !B.toppings.length && B.size === "Full"){
    toast("Already a plain base \u2014 go ahead and build"); return;
  }
  b3mutate(() => {
    B.base = first; B.scoops = []; B.sauce = ""; B.toppings = []; B.size = "Full";
  }, { step:"base", toastMsg:"Started over with a plain base", focusSel: b3sel("data-base", first) });
}

function b3saveCurrent(){
  const list = b3savedBuilds();
  const snap = b3normalise(b3snapshot());
  const key = JSON.stringify(snap);
  if (list.some(s => { try{ return JSON.stringify(b3normalise(s.state)) === key; }catch(e){ return false; } })){
    toast("This build is already saved"); return;
  }
  if (list.length >= B3_MAX_SAVED){ toast("Saved builds is full \u2014 remove one first"); return; }
  const item = {
    id:"b" + Date.now().toString(36) + Math.floor(Math.random() * 90 + 10).toString(36),
    title:(B.kind === "waffle" ? "Waffle" : "Sundae") + " ? " + (b3baseShort(B.base) || "Custom"),
    summary:buildShortLine(), price:buildPrice(), state:b3snapshot(), ts:Date.now()
  };
  list.unshift(item); b3writeSaved(list);
  paintBuild();
  toast("Build saved on this device");
  requestAnimationFrame(() => {
    try{ const el = document.querySelector("#v-build " + b3sel("data-saved-load", item.id)); if (el) el.focus({ preventScroll:true }); }catch(e){}
  });
}
function b3loadSaved(id){
  const s = b3savedBuilds().find(x => x.id === id);
  if (!s){ toast("Saved build not found"); return; }
  const n = b3normalise(s.state);
  b3mutate(() => { Object.assign(B, n); }, { step:"review", toastMsg:"Saved build loaded", focusSel: b3sel("data-saved-load", id) });
}
function b3deleteSaved(id){
  const list = b3savedBuilds().filter(x => x.id !== id);
  b3writeSaved(list);
  paintBuild();
  toast("Saved build removed");
}

function b3copyText(text){
  return new Promise(resolve => {
    let done = false;
    const finish = ok => { if (!done){ done = true; resolve(ok); } };
    try{
      if (navigator.clipboard && window.isSecureContext){
        navigator.clipboard.writeText(text).then(() => finish(true), () => finish(false));
        return;
      }
    }catch(e){}
    try{
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try{ ok = document.execCommand("copy"); }catch(e){ ok = false; }
      ta.remove(); finish(ok);
    }catch(e){ finish(false); }
  });
}
function b3shareCurrent(){
  const code = b3encodeBuild(b3snapshot());
  const url = location.origin + location.pathname + "?build=" + code;
  b3copyText(url).then(ok => {
    if (ok){ toast("Share link copied"); return; }
    try{ history.replaceState(null, "", url); }catch(e){}
    toast("Share link is in your address bar \u2014 copy it from there");
  });
}

function b3init(){
  b3hydrate();
  const promo = $("buildPromo");
  if (promo) promo.onclick = () => show("build");
  if (b3pendingShared) show("build");
}
document.addEventListener("DOMContentLoaded", b3init);

/* keyboard shortcuts while the studio is open */
document.addEventListener("keydown", e => {
  const build = $("v-build");
  if (!build || !build.classList.contains("on")) return;
  const tag = (e.target && e.target.tagName || "").toLowerCase();
  if (/input|textarea|select/.test(tag)) return;
  const key = String(e.key || "").toLowerCase();
  if ((e.ctrlKey || e.metaKey) && key === "z"){
    e.preventDefault();
    if (e.shiftKey) b3redo(); else b3undo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && key === "y"){ e.preventDefault(); b3redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (key === " " && tag === "button") return;
  if (key === "r"){ b3resetView(); toast("Camera reset"); }
  else if (key === " "){
    if (!b3) return;
    e.preventDefault(); b3.autoSpin = !b3.autoSpin; b3syncTools();
    toast(b3.autoSpin ? "Auto-spin on" : "Auto-spin paused");
  }
  else if (key === "s"){ b3serve(); }
  else if (key === "arrowleft" && b3){ b3.ry -= 0.16; }
  else if (key === "arrowright" && b3){ b3.ry += 0.16; }
});
