/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: shared pieces, the scoop's cup and cone
   Small parts that more than one dish uses, and the vessel for plain scoops.
   Sandwich, fries, shake and kulfi have files of their own (see studio-prep.js).
   Loaded before studio-engine.js.
   ============================================================ */

function b3T(THREE, geo, mat, x, y, z, cast, recv){
  const m = new THREE.Mesh(geo, mat);
  if (x !== undefined) m.position.set(x, y || 0, z || 0);
  m.castShadow = cast !== false; m.receiveShadow = recv !== false;
  return m;
}

/* ---------- shared food components ---------- */
/* resample a lathe profile finely so noise and baking have vertices to work on */
function b3latheFine(THREE, prof, rows, az){
  const curve = new THREE.CatmullRomCurve3(prof.map(q => new THREE.Vector3(q[0], q[1], 0)), false, "centripetal");
  const pts = curve.getSpacedPoints(rows || 40).map(p => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
  return new THREE.LatheGeometry(pts, az || 72);
}
function b3sidePlate(THREE, root, R){
  /* hangs below y = 0; B3_LIFT raises the whole serve by the same amount */
  const k = R / 1.25, prof = [[0.001, -0.13], [0.72, -0.13], [0.80, -0.115], [1.10, -0.055], [1.25, 0.005], [1.262, 0.022], [1.24, 0.030],
    [1.10, 0.004], [0.95, -0.016], [0.86, -0.012], [0.80, 0], [0.001, 0]].map(q => new THREE.Vector2(q[0] * k, q[1]));
  root.add(b3T(THREE, b3plateUV(new THREE.LatheGeometry(prof, 96)), b3plateMat(THREE)));
}
/* lay slices flat in the stack; the outer edge sags a touch, the way soft slices do */
function b3laySlices(THREE, root, y, spots, make, sag){
  spots.forEach((s, i) => {
    const o = make(i), d = Math.hypot(s[0], s[1]) || 1;
    o.position.set(s[0], y + (i % 3) * 0.010, s[1]);
    o.quaternion.setFromAxisAngle(new THREE.Vector3(s[1] / d, 0, -s[0] / d), -(sag || 0));
    o.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.9 + s[0] * 3));
    root.add(o);
  });
}
function b3ringSpots(n, r, a0){ const o = []; for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + (a0 || 0); o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; }
/* loose bits heaped in a layer: corn kernels, crispy onion, slaw */
function b3heapCorn(THREE, root, y, n, pt){
  const geo = b3sharedGeo("corn-kernel", () => { const s = new THREE.SphereGeometry(0.052, 14, 10); s.scale(1.0, 0.78, 1.18); return s; });
  const mats = [0xf0b92c, 0xf5cb4a, 0xe4a61f].map(c => b3phys(THREE, c, 0.34, { clearcoat:0.45, clearcoatRoughness:0.24 }));
  for (let k = 0; k < n; k++){
    const p = pt(k * 2.399963, k), c = b3T(THREE, geo, mats[k % 3], p[0], y + b3rand(k * 2.7) * 0.035, p[1]);
    c.rotation.set(b3rand(k + 2) * 0.8, b3rand(k * 2.1) * 6.28, b3rand(k * 3.3) * 0.8); c.scale.setScalar(0.9 + b3rand(k * 4.1) * 0.35); root.add(c);
  }
}
function b3heapCrispyOnion(THREE, root, y, pt){
  const mats = [0xb8742f, 0x99571f, 0xcf9145].map(c => new THREE.MeshStandardMaterial({ color:c, roughness:0.7 }));
  for (let i = 0; i < 26; i++){
    const p = pt(i * 2.399963, i), rr = 0.08 + (i % 4) * 0.022;
    const o = b3T(THREE, new THREE.TorusGeometry(rr, 0.020, 6, 14, 1.6 + b3rand(i * 1.4) * 2), mats[i % 3], p[0], y + b3rand(i * 2.2) * 0.05, p[1]);
    o.rotation.set(Math.PI / 2 + (b3rand(i + 1) - 0.5) * 0.9, (b3rand(i + 5) - 0.5) * 0.8, b3rand(i + 6) * 6.28); root.add(o);
  }
}
function b3heapSlaw(THREE, root, y, pt){
  const mats = [0xf1ead0, 0xe6ecc0, 0xe58a34, 0xcfe0a0, 0xf6f1e0, 0x8c5a86].map(c => b3phys(THREE, c, 0.46, { clearcoat:0.35 }));
  const geo = b3sharedGeo("slaw-curl", () => new THREE.TorusGeometry(0.10, 0.012, 6, 12, 1.5));
  for (let k = 0; k < 90; k++){
    const p = pt(k * 2.399963, k), o = b3T(THREE, geo, mats[k % 6], p[0], y + b3rand(k * 1.3) * 0.055, p[1]);
    o.rotation.set(Math.PI / 2 + (b3rand(k * 2.1) - 0.5) * 1.1, (b3rand(k * 3.3) - 0.5) * 1.1, b3rand(k * 4.7) * 6.28); root.add(o);
  }
}
function b3jalapenoRing(THREE, i){
  const g = new THREE.Group();
  /* a slice across the pepper: dark skin, a pale wet wall, thin ribs between the open chambers and a few seeds */
  const geo = b3sharedGeo("jalapeno" + i % 2, () => {
    const T = 0.017, lobes = i % 2 ? 3 : 4, skin = new THREE.Color(0x2f6a1c), wall = new THREE.Color(0x9cc65a), rib = new THREE.Color(0xe2ebb4), c = new THREE.Color(), hole = [];
    const q = b3windGeo(THREE, 30, 72, (u, a, o) => {
      const f = u * 30, top = f <= 12, bot = f >= 18, r = top ? f / 12 : bot ? (30 - f) / 12 : 1, t = top || bot ? 0 : (f - 12) / 6 * Math.PI, w = 1 + 0.035 * Math.cos(a * lobes) + 0.02 * Math.sin(a * 2 + i), R = 0.118 * w * (top || bot ? Math.max(0.004, r) * 0.95 : 0.95 + 0.05 * Math.sin(t));
      const k = Math.abs(Math.sin(a * lobes / 2)), open = r > 0.20 && r < 0.72 && k > 0.30; hole.push(open);
      o.x = Math.cos(a) * R; o.z = Math.sin(a) * R; o.y = (top ? T : bot ? -T : T * Math.cos(t)) * (r < 0.74 && (top || bot) ? 0.72 : 1);
      c.copy(rib).lerp(wall, b3smooth01(0.66, 0.84, r)).lerp(skin, top || bot ? b3smooth01(0.90, 1, r) : 1); o.r = c.r; o.g = c.g; o.b = c.b;
    }, true), I = q.index.array, keep = []; for (let n = 0; n < I.length; n += 3) if (!(hole[I[n]] && hole[I[n + 1]] && hole[I[n + 2]])) keep.push(I[n], I[n + 1], I[n + 2]);
    q.setIndex(keep); q.computeVertexNormals(); return q;
  });
  g.add(b3T(THREE, geo, b3bgMat("jalapeno", () => { const q = b3phys(THREE, 0xffffff, 0.26, { vertexColors:true, clearcoat:0.7, clearcoatRoughness:0.14, side:THREE.DoubleSide }); return q; })));
  const L = []; for (let k = 0; k < 4; k++){ const a = i * 1.3 + k * 1.75, r = 0.045 + 0.02 * b3rand(i + k * 3); L.push({ p:new THREE.Vector3(Math.cos(a) * r, 0.012, Math.sin(a) * r), n:new THREE.Vector3(0, 1, 0), yaw:k * 2, tilt:0.2, s:1 }); }
  b3inst(THREE, g, b3sharedGeo("jalapeno-seed", () => { const q = new THREE.SphereGeometry(0.014, 8, 6); q.scale(1, 0.4, 0.8); return q; }), b3bgMat("jalapeno-seed", () => b3phys(THREE, 0xf2e2ae, 0.4)), L, { shadow:false });
  return g;
}

/* small turned-wood stand: holds a stick or a cone upright the way a counter display does */
function b3woodStand(THREE, root, rBot, rTop, h){
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  if (!b3woodStand.t){
    const x = c.getContext("2d"); x.fillStyle = "#b9834a"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++){
      x.strokeStyle = i % 2 ? "rgba(96,54,20,.22)" : "rgba(236,190,128,.20)"; x.lineWidth = 0.6 + b3rand(i) * 2.4;
      const y = b3rand(i + 9) * 256; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + 9 * b3rand(i + 3), 170, y - 9 * b3rand(i + 5), 256, y); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
    b3woodStand.t = t;
  }
  const b = 0.025, prof = [[0.001, 0], [rBot - b, 0], [rBot, b], [rTop, h - b], [rTop - b, h], [0.001, h]].map(q => new THREE.Vector2(q[0], q[1]));
  root.add(b3T(THREE, new THREE.LatheGeometry(prof, 64), b3phys(THREE, 0xc9a583, 0.55, { map:b3woodStand.t, clearcoat:0.3, clearcoatRoughness:0.35 })));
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
    const rimMat = b3phys(THREE, 0xc98a45, 0.72, { clearcoat: 0.10, envMapIntensity: 0.45 });
    if (ripple){ rimMat.bumpMap = ripple; rimMat.bumpScale = 0.02; }
    const rim = b3T(THREE, b3rough(new THREE.TorusGeometry(0.446, 0.015, 8, 96), 0.012, 7, 5), rimMat, 0, 1.04, 0);
    rim.rotation.x = Math.PI / 2; holder.add(rim);
    /* inner toasted wall + tip cap so the cone reads hollow and crisp */
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x8a5326, roughness: 0.82, side: THREE.BackSide });
    const inner = b3T(THREE, new THREE.ConeGeometry(0.435, 1.0, 48, 1, true), innerMat, 0, 0.53, 0, false, true);
    inner.rotation.x = Math.PI; /* point down, like the cone around it */
    holder.add(inner);
    const tip = b3T(THREE, new THREE.SphereGeometry(0.03, 14, 10), rimMat, 0, 0.022, 0); holder.add(tip);
    b3woodStand(THREE, root, 0.42, 0.34, 0.34);
  } else {
    holder.scale.set(0.94, 1, 0.94);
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

/* toppings on scoops in a cup or cone; the dishes of the prep table lay their own */
function b3buildKindToppings(THREE, root){
  if (!B.toppings.length || B.kind !== "scoop" || !B.scoops.length) return;
  b3addToppings(THREE, root, { kind:"scoop", scoopTops:b3scoopTopsFromLayout("scoop", B.scoops.length) });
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

/* ---------- dispatch ---------- */
function b3buildKindBase(THREE, kind, root){
  if (kind === "burger") return b3buildBurgerBase(THREE, root);
  if (kind === "scoop") return b3buildScoopVessel(THREE, root);
  if (b3dish()) return b3dish().base(THREE, root);
}
