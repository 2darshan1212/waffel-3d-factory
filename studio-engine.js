/* ============================================================
   MANGO'S · 3D DESSERT STUDIO — procedural model engine
   Upgraded waffle + sundae builders with conditional sauces,
   ingredient-specific toppings, camera, gestures and tools.
   Loaded after studio.js and studio-textures.js.
   ============================================================ */

const B3_BASE_LOOK = {
  "Cream Waffle":          { batter:0xffe6b8, spread:0xe2bd78, spreadRough:0.42, body:0xe7b265, ridge:0xf3c982, crust:0xb8742e, sundae:0xf2dfbd, crumb:0xc18b50 },
  "Hazelnut Waffle":       { batter:0xf7d3a0, spread:0x7d4a25, spreadRough:0.3, body:0xcf8f4f, ridge:0xe2ab6c, crust:0x9c5d26, sundae:0xc49362, crumb:0xb27c47 },
  "Biscoff Waffle":        { batter:0xf2c690, spread:0xa8602a, spreadRough:0.34, body:0xb96f37, ridge:0xd08b50, crust:0x86481d, sundae:0xc58a51, crumb:0xa96a35 },
  "Nutella Waffle":        { batter:0xf4cc98, spread:0x3a1a0c, spreadRough:0.2, body:0x8f5832, ridge:0xaa6e42, crust:0x60351d, sundae:0x70402c, crumb:0x5e3a25 },
  "Pistachio Waffle":      { batter:0xf6dfa8, spread:0x8fa648, spreadRough:0.34, body:0xb7b06f, ridge:0xcbc685, crust:0x858247, sundae:0xcdc58b, crumb:0x9ca56b },
  "Cream Waffle Sundae":   { spread:0xe9b45c, cream:0xefd9b0, body:0xe7b265, ridge:0xf3c982, crust:0xb8742e, sundae:0xf2dfbd, crumb:0xc18b50 },
  "Oreo Waffle Sundae":    { spread:0x241a17, cream:0xecdcc0, body:0x8f6a48, ridge:0xa9835f, crust:0x5c3d29, sundae:0x4c3831, crumb:0x2f231e },
  "Caramel Waffle Sundae": { spread:0x9a4f0e, cream:0xeed3a4, body:0xd39a55, ridge:0xe5b277, crust:0x9c6327, sundae:0xc58a45, crumb:0xa97138 },
  "Hazelnut Waffle Sundae":{ spread:0x74431f, cream:0xe9cfa6, body:0xc98d59, ridge:0xdfa977, crust:0x8f5a2d, sundae:0xb98759, crumb:0x9c6b3e },
  "Biscoff Waffle Sundae": { spread:0x9c5723, cream:0xecd2a6, body:0xb8723b, ridge:0xd08e57, crust:0x82491e, sundae:0xc58a51, crumb:0xa46735 },
  "Nutella Waffle Sundae": { spread:0x34170b, cream:0xe8cca2, body:0x7f5034, ridge:0x9a6846, crust:0x54301d, sundae:0x70402c, crumb:0x4a2c1c }
};
const B3_SAUCE_LOOK = {
  "Chocolate":      { color:0x34130a, rough:0.20 },
  "White chocolate":{ color:0xead9ae, rough:0.26, glow:0.06 },
  "Caramel":        { color:0x84480f, rough:0.17, glow:0.05 },
  "Strawberry":     { color:0xb10f26, rough:0.16, glow:0.10 },
  "Cheese sauce":   { color:0xe89a14, rough:0.24, glow:0.05 },
  "Peri peri mayo": { color:0xd9632a, rough:0.32, glow:0.04 },
  "Tomato ketchup": { color:0xa81c12, rough:0.20, glow:0.04 },
  "Garlic mayo":    { color:0xe6dcc4, rough:0.34, glow:0.04 }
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

/* Clear glass: almost invisible face-on, bright at grazing angles, like the real
   thing. It is plain alpha blending, so the layers inside stay crisp and phones
   skip the extra full-screen pass that physical transmission needs. */
function b3glassMat(THREE, face, edge, streak){
  const m = new THREE.MeshPhysicalMaterial({
    color:0xeaf6f8, roughness:0.05, metalness:0, clearcoat:1, clearcoatRoughness:0.03,
    envMapIntensity:1.0, transparent:true, opacity:1, side:THREE.FrontSide, depthWrite:false
  });
  const a = { value:face == null ? 0.07 : face }, b = { value:edge == null ? 0.55 : edge }, s = { value:streak || 0 };   /* one shader for every glass */
  m.onBeforeCompile = sh => {
    sh.uniforms.b3gA = a; sh.uniforms.b3gB = b; sh.uniforms.b3gS = s;
    sh.fragmentShader = "uniform float b3gA;\nuniform float b3gB;\nuniform float b3gS;\n" + sh.fragmentShader.replace("#include <opaque_fragment>",
      "#include <opaque_fragment>\n  float b3ndv = abs(dot(normalize(vNormal), normalize(vViewPosition)));\n" +
      "  float b3hi = smoothstep(1.3, 3.0, max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b));\n" +
      "  gl_FragColor.a = clamp(mix(b3gB, b3gA, 1.0 - pow(1.0 - b3ndv, 2.6)) + b3hi * 0.30, 0.0, 0.9);\n" +
      /* the softbox and the window mirrored in an upright wall: they stay put while the glass turns */
      "  if (b3gS > 0.0){ vec3 b3m = normalize(vNormal); float b3k = b3gS * (0.85 * smoothstep(0.13, 0.03, abs(b3m.x + 0.60)) + 0.55 * smoothstep(0.035, 0.008, abs(b3m.x + 0.40)) + 0.40 * smoothstep(0.07, 0.015, abs(b3m.x - 0.74))) * smoothstep(0.75, 0.45, abs(b3m.y)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.97, 0.92), b3k * 0.8); gl_FragColor.a = max(gl_FragColor.a, b3k); }");
  };
  m.customProgramCacheKey = () => "b3glass";
  return m;
}

/* ---------- reusable garnish builders ---------- */
function b3waferRoll(THREE, len, r){
  /* rolled wafer: hollow baked tube with a spiral seam, toasted rims and a cream core */
  const g = new THREE.Group();
  const R = r, L = len;
  const waferMat = new THREE.MeshStandardMaterial({ color:0xd8a15a, roughness:0.72, metalness:0, side:THREE.DoubleSide });
  const ripple = b3waffleRipple(THREE);
  waferMat.bumpMap = ripple; waferMat.bumpScale = 0.014;
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.985, L, 28, 6, true), waferMat);
  outer.castShadow = true; g.add(outer);
  /* the spiral seam of the rolled sheet, slightly raised and more baked */
  const turns = 2.25, steps = 84, seamPts = [];
  for (let i = 0; i <= steps; i++){
    const t = i / steps, a = t * turns * Math.PI * 2 + 0.4;
    seamPts.push(new THREE.Vector3(Math.cos(a) * (R + 0.0015), -L / 2 + t * L, Math.sin(a) * (R + 0.0015)));
  }
  const seam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPts), 100, 0.0072, 6, false),
    new THREE.MeshStandardMaterial({ color:0xb0743a, roughness:0.76 }));
  seam.castShadow = true; g.add(seam);
  /* a lighter edge of the wafer sheet just beside the seam */
  const edgePts = [];
  for (let i = 0; i <= steps; i++){
    const t = i / steps, a = t * turns * Math.PI * 2 + 0.4 - 0.07;
    edgePts.push(new THREE.Vector3(Math.cos(a) * (R + 0.001), -L / 2 + t * L, Math.sin(a) * (R + 0.001)));
  }
  const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts), 100, 0.0042, 5, false),
    new THREE.MeshStandardMaterial({ color:0xe7bd80, roughness:0.7 }));
  g.add(edge);
  /* toasted rims, hollow interior and the cream filling peeking out of both ends */
  const rimMat = new THREE.MeshStandardMaterial({ color:0x9c612c, roughness:0.8 });
  for (const end of [-1, 1]){
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.95, 0.013, 8, 28), rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = end * L / 2; g.add(rim);
  }
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.88, R * 0.88, L * 0.985, 24, 1, true),
    new THREE.MeshStandardMaterial({ color:0x734420, roughness:0.9, side:THREE.BackSide }));
  g.add(inner);
  const creamMat = new THREE.MeshPhysicalMaterial({ color:0xf1dfbc, roughness:0.66, clearcoat:0.12, clearcoatRoughness:0.5, envMapIntensity:0.5 });
  const cream = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.72, R * 0.72, L * 0.94, 22), creamMat);
  g.add(cream);
  for (const end of [-1, 1]){
    const cap = new THREE.Mesh(new THREE.CircleGeometry(R * 0.72, 22), creamMat);
    cap.rotation.x = end > 0 ? -Math.PI / 2 : Math.PI / 2;
    cap.position.y = end * L * 0.471; g.add(cap);
  }
  return g;
}
function b3whippedCream(THREE, scale){
  const s = scale || 1, g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color:0xfffaf0, roughness:0.52, metalness:0, clearcoat:0.18, clearcoatRoughness:0.4,
    envMapIntensity:0.85, sheen:0.25, sheenRoughness:0.48, sheenColor:new THREE.Color(0xfff1d8)
  });
  /* piped with a star nozzle: soft tiers winding up to a curl, crossed by twisting ridges */
  const geo = b3sharedGeo("food-whip", () => {
    const AZ = 168, RI = 74, TIERS = 2.7, H = 0.47, pos = [], col = [], idx = [], TAU = Math.PI * 2;
    for (let i = 0; i <= RI; i++) for (let j = 0; j < AZ; j++){
      const v = i / RI, a = j / AZ * TAU, tw = v * v * 1.2 + v * 2.2;
      const w = v * TIERS - j / AZ, f = w - Math.floor(w), tier = Math.sqrt(Math.max(0, 1 - Math.pow(f * 2 - 1, 2)));
      const body = 0.255 * Math.pow(1 - v, 0.86) * (0.72 + 0.28 * b3smooth01(0, 0.07, v)), fade = b3smooth01(0, 0.05, v) * (1 - b3smooth01(0.80, 1, v));
      const ridge = Math.pow(Math.abs(Math.cos((a + tw) * 4.5)), 0.75);
      const r = body * (1 + fade * (0.17 * (tier - 0.72) + 0.20 * (ridge - 0.62))) + 0.004, y = H * Math.pow(v, 0.94) - fade * 0.018 * (1 - ridge);
      const lean = 0.05 * Math.pow(v, 5);
      pos.push(Math.cos(a) * r + lean, y, Math.sin(a) * r + lean * 0.4);
      const sh = 1 - fade * (0.20 * (1 - ridge) + 0.16 * Math.pow(1 - tier, 2)); col.push(sh, sh * (0.95 + 0.05 * sh), sh * (0.86 + 0.14 * sh));
      if (i < RI){ const j2 = (j + 1) % AZ, p = i * AZ, q = p + AZ; idx.push(p + j, q + j, p + j2, p + j2, q + j, q + j2); }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals(); return q;
  });
  mat.vertexColors = true;
  const body = new THREE.Mesh(geo, mat); body.castShadow = body.receiveShadow = true; g.add(body);
  g.scale.setScalar(s);
  return g;
}
/* seat a base-origin garnish on a surface: local +Y becomes the surface
   normal, then yaw spins it around that normal and tilt leans it */
function b3seat(THREE, obj, pos, normal, yaw, tilt){
  const n = normal && normal.lengthSq && normal.lengthSq() > 1e-6 ? normal.clone().normalize() : new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  const qy = new THREE.Quaternion().setFromAxisAngle(n, yaw || 0);
  obj.quaternion.copy(qy).multiply(q);
  if (tilt) obj.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt));
  obj.position.copy(pos);
  return obj;
}
function b3cherry(THREE, scale){
  const s = scale || 1, g = new THREE.Group();
  /* lathed cherry: plump shoulder, softened bottom, a dimple where the stem sits */
  const prof = [
    [0.012, 0.004], [0.085, 0.006], [0.132, 0.030], [0.152, 0.075],
    [0.156, 0.125], [0.142, 0.175], [0.115, 0.215], [0.078, 0.242],
    [0.045, 0.252], [0.030, 0.238], [0.012, 0.232]
  ].map(q => new THREE.Vector2(q[0], q[1]));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28),
    b3phys(THREE, 0xa8112b, 0.17, { clearcoat:1, clearcoatRoughness:0.07, envMapIntensity:1.15 }));
  body.castShadow = true; body.receiveShadow = true; g.add(body);
  /* curved brown-green stem rising out of the dimple */
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.004, 0.232, 0), new THREE.Vector3(0.020, 0.315, 0.008),
    new THREE.Vector3(0.058, 0.385, 0.020), new THREE.Vector3(0.118, 0.425, 0.032)
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 16, 0.0105, 7, false),
    new THREE.MeshStandardMaterial({ color:0x55602a, roughness:0.72 }));
  stem.castShadow = true; g.add(stem);
  g.scale.setScalar(s);
  return g;
}
function b3chocoStick(THREE, len, r){
  /* pocky-style stick: exposed biscuit at the base, chocolate coating above */
  const g = new THREE.Group();
  const L = len, R = r, coatStart = L * 0.24;
  const biscuitMat = new THREE.MeshStandardMaterial({ color:0xd9a75e, roughness:0.82 });
  const ripple = b3waffleRipple(THREE);
  biscuitMat.bumpMap = ripple; biscuitMat.bumpScale = 0.01;
  const biscuit = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.95, coatStart + 0.01, 14), biscuitMat);
  biscuit.position.y = (coatStart + 0.01) / 2; biscuit.castShadow = true; g.add(biscuit);
  const chocMat = b3phys(THREE, 0x4a2a18, 0.30, { clearcoat:0.65, clearcoatRoughness:0.28, envMapIntensity:0.8 });
  const coatLen = L - coatStart;
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.04, coatLen, 16), chocMat);
  coat.position.y = coatStart + coatLen / 2; coat.castShadow = true; g.add(coat);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 16, 10), chocMat);
  dome.scale.set(1, 0.72, 1); dome.position.y = L; dome.castShadow = true; g.add(dome);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 1.01, R * 0.16, 8, 18), chocMat);
  lip.rotation.x = Math.PI / 2; lip.position.y = coatStart + 0.004; g.add(lip);
  return g;
}

/* ---------- shared sauce material & helpers ---------- */
const B3_SHARED_GEO = {};
function b3sharedGeo(key, make){
  if (!B3_SHARED_GEO[key]){ const g = make(); g.userData.b3cached = true; B3_SHARED_GEO[key] = g; }
  return B3_SHARED_GEO[key];
}
/* glossy poured ribbon: the wide axis stays flat on the surface (S = T x normal)
   and the thin axis follows the surface normal, so sauce hugs ridges, pockets
   and scoop domes instead of standing up like a paper strip. */



/* ---------- waffle ---------- */

function b3mintSprig(THREE, scale){
  const g = new THREE.Group();
  const mat = b3phys(THREE, 0x3f8a3a, 0.50, { clearcoat:0.3, clearcoatRoughness:0.35, side:THREE.DoubleSide, vertexColors:true }); mat.userData.trim = true;
  const leaf = (len, wid, yaw, rise) => {
    const NU = 14, NV = 8, pos = [], col = [], idx = [];
    for (let i = 0; i <= NU; i++){
      const u = i / NU, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.8) * (1 + 0.09 * Math.sin(u * 42)) + 0.002;
      for (let j = 0; j <= NV; j++){
        const v = j / NV * 2 - 1, av = Math.abs(v);
        const vein = Math.exp(-av * 16) + 0.45 * Math.pow(Math.max(0, Math.sin((u * 7 - av * 1.6) * Math.PI * 2)), 6);
        pos.push(u * len, rise * Math.sin(u * 2.3) + av * wid * 0.45 - 0.008 * vein, v * w);
        const s = 0.72 + 0.28 * av + 0.45 * vein; col.push(s, s * 1.03, s * 0.85);
        if (i < NU && j < NV){ const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; g.add(m);
  };
  leaf(0.30, 0.095, 0.3, 0.10); leaf(0.28, 0.09, 2.5, 0.09); leaf(0.24, 0.08, 4.3, 0.12);
  leaf(0.16, 0.055, 1.4, 0.13); leaf(0.15, 0.05, 5.4, 0.13);
  g.scale.setScalar(scale || 1);
  return g;
}
/* ---------- sundae ---------- */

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
function b3clampZoom(z){ return Math.max(0.62, Math.min(2.2, z)); }
/* Pitch belongs to the camera: the food always stays flat on its surface and in
   contact with its shadow, however the customer tilts the view. */
const B3_PITCH0 = 0.43;
/* the angle each dish looks best from: plated waffles from above, so the pockets show; glasses from the side */
const B3_RX = { waffle:0.37, burger:-0.13, sandwich:0.03, fries:0.12, shake:-0.02, kulfi:0.16 };
function b3homeRx(){ const r = B3_RX[B.kind]; return r === undefined ? 0.06 : r; }
/* dishes that are made from scratch: a bare waffle, an empty cup, glass or basket, two slices of bread */
function b3plainStart(kind){ return kind === "waffle" || kind === "sundae" || b3isPrep(kind); }
function b3pitchDir(rx, out){
  const a = Math.max(0.04, Math.min(1.36, B3_PITCH0 + rx));
  return out.set(0, Math.sin(a), Math.cos(a));
}
/* where the camera wants to be: the framing for this dish, the customer's zoom, and room for a burger taken apart */
function b3camWant(){ const t = b3.target, w = b3showCam(); return b3prepCam(b3stkCam({ x:t.x, y:t.y + w.y, z:t.z, dist:b3.baseDist * w.dist / (b3.zoom * (b3.sel ? 1.14 : 1)) })); }
/* The finished dish is presented, each in its own way. A waffle turns a little under a camera that comes down
   close along its edge, past the layers and the drips, and rises again; a sundae makes one full turn while the
   camera climbs from the foot of the cup to the cherry; the dishes of the prep table bring their own. A finger on the picture takes over at once. */
function b3present(){
  if (!b3 || !b3.root || b3stkCalm() || !b3plainStart(B.kind)) return;
  const w = B.kind === "waffle", own = b3dish() && b3dish().show || null; if (b3isPrep() && !own) return; b3select(null); b3.vel = 0; b3.show = { t:0, dur:own ? own.dur : w ? 3.8 : 4.6, w, own, e:0 }; if (b3.zoom !== 1 || b3.rx !== b3homeRx()){ b3.zoom = 1; b3.rx = b3homeRx(); b3.viewIdx = 0; b3syncDots(); } b3touch(3);
}
function b3showCam(){
  const q = b3.show; if (!q) return { y:0, dist:1, rx:0 };
  const u = q.t / q.dur, bell = (a, b, c, d) => b3smooth01(a, b, u) * (1 - b3smooth01(c, d, u)), H = b3.showH || 1;
  if (q.own) return q.own.cam(u, H, bell);
  if (q.w){ const k = bell(0, 0.28, 0.46, 0.96); return { y:0.07 * k, dist:1 - 0.23 * k, rx:-0.28 * k }; }
  const low = bell(0, 0.20, 0.26, 0.62), high = bell(0.40, 0.66, 0.74, 1); return { y:H * (-0.20 * low + 0.17 * high), dist:1 - 0.26 * low - 0.27 * high, rx:-0.24 * low + 0.20 * high };
}
function b3showUpdate(dt){
  const q = b3.show; if (!q) return; b3touch(3); q.t += dt; const u = Math.min(1, q.t / q.dur), e = q.own ? q.own.turn(u) : q.w ? 0.95 * Math.sin(Math.PI * 2 * u) * (1 - 0.35 * u) : Math.PI * 2 * b3smooth01(0, 1, u);
  b3.ry += e - q.e; q.e = e; if (u >= 1) b3.show = null;
}
function b3applyCam(instant){
  if (!b3) return;
  const w = b3camWant();
  if (!b3.camCur) b3.camCur = w;
  else if (instant !== false){
    b3.camCur = w;
    b3.pitch = b3.rx;
  }
  b3pitchDir(b3.pitch, b3.camDir);
  b3.cam.position.set(b3.camCur.x, b3.camCur.y, b3.camCur.z).addScaledVector(b3.camDir, b3.camCur.dist);
  b3.cam.lookAt(b3.camCur.x, b3.camCur.y, b3.camCur.z);
  b3.cam.updateMatrixWorld(true);
  b3touch();
}
/* ask for a few more frames: the loop only draws when something is changing */
function b3touch(n){ if (b3) b3.dirty = Math.max(b3.dirty || 0, n || 2); }
function b3camStep(dt){
  if (!b3 || !b3.camCur) return;
  const t = b3camWant(), wantDist = t.dist, c = b3.camCur, rx = b3.rx + b3showCam().rx;
  const off = Math.abs(t.x - c.x) + Math.abs(t.y - c.y) + Math.abs(t.z - c.z) + Math.abs(wantDist - c.dist) + Math.abs(rx - b3.pitch);
  if (off < 0.0006) return;
  const k = 1 - Math.exp(-dt * 9);
  c.x += (t.x - c.x) * k; c.y += (t.y - c.y) * k; c.z += (t.z - c.z) * k;
  c.dist += (wantDist - c.dist) * k;
  b3.pitch += (rx - b3.pitch) * k;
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
  b3select(null);
  b3.serveT = 0; b3.autoSpin = b3.autoSpin || !b3lite(); b3.vel = 0; b3syncTools();
  b3stkExplode("look");   /* a burger also comes apart, layer by layer, and closes again */
  b3present();
  b3clearFx();
  const box = new THREE.Box3().setFromObject(b3.group);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const spread = Math.max(size.x, size.z) * 0.58 + 0.26;
  const palette = [0xffd166, 0xfff3c4, 0xffb020, 0xffffff, 0xffe08a];
  for (let i = 0; i < 14; i++){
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
function b3cycleView(to){
  if (!b3) return null;
  const h = b3homeRx(), views = [
    { rx:h, zoom:1.00, label:"Classic view" },
    { rx:h + 0.22, zoom:1.30, label:"Closer look" },
    { rx:Math.max(B.kind === "burger" ? -0.31 : -0.12, h - 0.30), zoom:1.00, label:"Low angle" }
  ];
  b3.show = null; b3.viewIdx = typeof to === "number" ? to : ((b3.viewIdx || 0) + 1) % views.length;
  const v = views[b3.viewIdx];
  b3.rx = v.rx; b3.zoom = v.zoom; b3.vel = 0; b3.ry = (b3.ry || 0) + 0.5;
  const btn = document.querySelector('#v-build [data-b3action="view"]');
  if (btn){
    btn.title = "Camera angle " + (b3.viewIdx + 1) + " of 3 \u00b7 " + v.label;
    btn.setAttribute("aria-label", btn.title);
  }
  b3syncDots();
  return v;
}
/* the three dots under the dish: which camera angle is showing */
function b3syncDots(){ document.querySelectorAll("#v-build [data-view]").forEach(d => { const on = +d.dataset.view === (b3 && b3.viewIdx || 0); d.classList.toggle("on", on); d.setAttribute("aria-pressed", String(on)); }); }
function b3resetView(){
  if (!b3) return;
  b3select(null); b3.show = null; b3.ry = 0.42; b3.rx = b3homeRx(); b3.zoom = 1; b3.vel = 0; b3.serveT = 1; b3.viewIdx = 0;
  /* the shortest way round, however often it has been spun */
  const tau = Math.PI * 2, back = b3.group.rotation.y - 0.42; b3.group.rotation.y = 0.42 + back - tau * Math.round(back / tau);
  b3.group.position.y = 0;
    const vb = document.querySelector('#v-build [data-b3action="view"]');
  if (vb){ vb.title = "Camera angle 1 of 3 \u00b7 Classic view"; vb.setAttribute("aria-label", vb.title); }
  b3syncDots();
  b3applyCam(b3stkCalm());   /* the camera glides home */
}

function b3cleanupSparkles(dt){
  if (!b3 || !b3.fx || !b3.fx.children.length) return;
  const d = dt || 0.016;
  b3.fx.children.slice().forEach(m => {
    const u = m.userData; u.age += d;
    m.position.x += u.v.x * d; m.position.y += u.v.y * d; m.position.z += u.v.z * d;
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

/* scoops still in the air count as sitting in their seats when the camera is set */
function b3scoopPose(){
  const L = (b3.pops || []).filter(s => s.mesh).map(s => [s.mesh, s.mesh.position.clone(), s.mesh.scale.clone(), s.mesh.visible]);
  (b3.pops || []).forEach(s => { if (!s.mesh) return; s.mesh.visible = !s.leaving; if (!s.leaving){ if (s.sp) s.mesh.position.set(s.sp[0], s.sp[1], s.sp[2]); s.mesh.scale.setScalar(s.targetScale); } });
  return () => L.forEach(q => { q[0].position.copy(q[1]); q[0].scale.copy(q[2]); q[0].visible = q[3]; });
}

function b3dropsPose(){
  const L = []; (b3.drops || []).forEach(d => { const o = d.obj; L.push([o, o.position.clone(), o.visible]); o.position.set(0, 0, 0); o.visible = true; o.children.forEach(m => { if (m.userData.y0 !== undefined){ L.push([m, m.position.clone(), m.visible]); m.position.y = m.userData.y0; } if (m.userData.s0){ L.push([m, m.position.clone(), m.visible, m.scale.clone()]); m.scale.setScalar(m.userData.s0); } }); });
  (b3.gone || []).forEach(q => { L.push([q.obj, q.obj.position.clone(), q.obj.visible]); q.obj.traverse(m => { if (m !== q.obj && m.visible){ L.push([m, m.position.clone(), true]); m.visible = false; } }); });
  return () => L.forEach(q => { q[0].position.copy(q[1]); q[0].visible = q[2]; if (q[3]) q[0].scale.copy(q[3]); });
}

const B3_EASE = {
  outBack(t){ const c1 = 1.55, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outCubic(t){ return 1 - Math.pow(1 - t, 3); },
  inOut(t){ return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
};
const B3_LAYOUT = {
  waffle: {
    /* seats pressed a little into the grid (ridge tops are at B3_W.TOP) */
    1: [[0, 0.665, 0, 1.12]],
    2: [[-0.50, 0.655, 0.10, 1.02], [0.50, 0.655, -0.08, 1.02]],
    3: [[0.02, 0.650, -0.46, 0.98], [-0.50, 0.650, 0.34, 0.96], [0.51, 0.650, 0.31, 0.96]]
  },
  /* the scoop studio sits scoops in a paper cup or stacks them on a crisp cone */
  "scoop-cup": {
    1: [[0, 0.80, 0, 0.98]],
    2: [[-0.265, 0.78, 0.03, 0.78], [0.265, 0.78, -0.03, 0.78]],
    3: [[-0.25, 0.80, 0.16, 0.75], [0.25, 0.80, 0.14, 0.75], [0.0, 1.00, -0.18, 0.77]]
  },
  "scoop-cone": {
    1: [[0, 1.28, 0, 0.86]],
    2: [[-0.04, 1.30, 0.02, 0.84], [0.06, 1.86, -0.03, 0.76]],
    3: [[-0.20, 1.28, 0.10, 0.72], [0.21, 1.26, -0.06, 0.70], [0.02, 1.82, 0.02, 0.68]]
  }
};
function b3scoopLayout(kind, count){
  const key = kind === "scoop" ? (B.base === "Cone" ? "scoop-cone" : "scoop-cup") : kind, seats = kind === "sundae" ? b3cupSeats(count) : (B3_LAYOUT[key] || {})[count] || [], own = kind === "waffle" && B3_W.SEATS && B3_W.SEATS[count];
  /* waffle seats follow its shape, and its thickness */
  const lay = seats.map((q, i) => kind === "waffle" ? [own ? own[i][0] : q[0], q[1] + B3_W.TOP - 0.535, own ? own[i][2] : q[2], own ? own[i][3] : q[3]] : q.slice()), moved = kind === "waffle" && B.place && B.place.s || [];
  if (!lay.length || !moved.some(Boolean)) return lay;
  /* scoops the customer moved stay put; the others shuffle aside just enough */
  lay.forEach((q, i) => { if (moved[i]){ q[0] = moved[i][0]; q[2] = moved[i][1]; } });
  for (let k = 0; k < 40; k++){
    for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++){
      const a = lay[i], c = lay[j], need = (a[3] + c[3]) * 0.485; let dx = c[0] - a[0], dz = c[2] - a[2], d = Math.hypot(dx, dz);
      if (d >= need) continue;
      if (d < 0.01){ dx = 0.7 * (i + 1); dz = 0.7; d = Math.hypot(dx, dz); }
      const w = !!moved[i] === !!moved[j] ? 0.5 : moved[i] ? 0.05 : 0.95, p = (need - Math.min(d, need)) / d;
      a[0] -= dx * p * w; a[2] -= dz * p * w; c[0] += dx * p * (1 - w); c[2] += dz * p * (1 - w);
    }
    lay.forEach(q => { const r = b3clampWaffleXZ(q[0], q[2], 0.42 * q[3]); q[0] = r[0]; q[2] = r[1]; });
  }
  return lay;
}
function b3scoopTopsFromLayout(kind, count){
  return b3scoopLayout(kind, count).map(sp => ({ x:sp[0], y:sp[1] + 0.47 * sp[3], z:sp[2], s:sp[3] }));
}
function b3disposeObject(obj){
  (obj.children || []).slice().forEach(c => b3disposeObject(c));
  if (obj.isInstancedMesh) obj.dispose();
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
  if (!b3.scoopMats[name]){ const m = b3scoopMat(THREE, name); m.userData.b3cached = true; b3.scoopMats[name] = m; }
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
    if (b3.sauceMat && !slot.leaving) slot.mesh.add(b3drizzleScoop(THREE, b3.sauceMat, slot.mesh.geometry, 1.3 + (slot.mesh.userData.slot || 0) * 2.17 + String(slot.name || "").length * 0.31, B.pour));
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
  const old = b3.slots, still = b3.quiet || b3stkCalm(); let fresh = 0;
  const used = new Set();
  const next = [null, null, null];
  const kind = B.kind;
  const layout = b3scoopLayout(kind, names.length), hold = kind === "sundae" ? b3fillWait() : 0;
  names.slice(0, 3).forEach((name, i) => {
    const f = b3findScoop(name); if (!f) return;
    const scoopLike = kind === "scoop";
    const sp = layout[i] || (kind === "waffle" ? [0, 0.735, 0, 0.88] : scoopLike ? [0, 1.0, 0, 0.8] : [0, 2.2, 0, 0.9]);
    const rot = (kind === "waffle" || scoopLike) ? [0.1 * i, i * 1.15, (i - 1) * 0.08] : [0.08 * i, 0.8 * i + i * 0.3, 0.04];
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
      if (slot.anim && slot.anim.mode === "drop"){ slot.anim.toPos = toPos.clone(); slot.anim.toScale = sp[3]; slot.anim.rz = rot[2]; }   /* still in the air: it lands in the new seat */
      else if (moving){
        b3untrackPop(slot);
        const wasSmall = m.scale.x < sp[3] * 0.6;
        slot.anim = { mode:wasSmall ? "in" : "move", t:0, dur:wasSmall ? 0.36 : 0.40,
          fromPos:m.position.clone(), toPos:toPos.clone(), fromScale:m.scale.x, toScale:sp[3] };
        b3trackPop(slot);
      }
      slot.sp = sp; slot.targetScale = sp[3]; slot.name = name;
      m.rotation.set(rot[0], rot[1], rot[2]);
      next[i] = slot;
      return;
    }
    const mat = b3scoopMaterial(THREE, name);
    const scoopLike2 = kind === "scoop";
    const seed = ((kind === "waffle" || scoopLike2) ? 1.3 : 3.4) + i * ((kind === "waffle" || scoopLike2) ? 2.7 : 4.2);
    const geo = b3scoopGeo(THREE, seed, name, kind === "sundae");
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(toPos); m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.setScalar(sp[3]);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.scoop = name; m.userData.slot = i;
    b3.parts.scoops.add(m);
    if (typeof b3addChips === "function") b3addChips(THREE, m, name, seed);
    /* it falls from the scoop above, lands with its own weight and settles */
    slot = { mesh:m, name, sp, targetScale:sp[3], leaving:false, anim:null };
    if (!still){ slot.anim = { mode:"drop", t:-0.10 - hold - (kind === "sundae" ? 0.42 : 0.16) * fresh++, toPos:toPos.clone(), toScale:sp[3], rz:rot[2], cup:kind === "sundae" }; m.visible = false; b3trackPop(slot); }
    next[i] = slot;
  });
  old.forEach(s => {
    if (!s || !s.mesh || s.leaving || used.has(s)) return;
    s.leaving = true;
    b3untrackPop(s);
    s.mesh.visible = true; s.anim = { mode:"out", t:0, dur:still ? 0.01 : 0.36, fromScale:s.mesh.scale.x, y:s.mesh.position.y };
    b3trackPop(s);
  });
  b3.slots = next;
  b3refreshScoopMeshes();
}

function b3syncSauce(THREE, pour){
  if (!b3.parts) return;
  b3clearGroup(b3.parts.sauce);
  if (b3.parts.scoops) b3.parts.scoops.children.forEach(m => { if (m.userData && m.userData.scoop) b3stripDrizzle(m); });
  if (b3.sauceMat){ b3.sauceMat.dispose(); b3.sauceMat = null; }
  b3.pours = [];
  b3.sauceMat = b3sauceMaterial(THREE);
  if (!b3.sauceMat) return;
  if (B.kind === "waffle") b3buildWaffleSauce(THREE, b3.parts.sauce);
  else if (B.kind === "sundae") b3buildSundaeSauce(THREE, b3.parts.sauce);
  else if (typeof b3buildKindSauce === "function") b3buildKindSauce(THREE, B.kind, b3.parts.sauce);
  if (b3hasScoops(B.kind)) b3applyDrizzle(THREE);
  if (pour) b3startPour(); else if (b3hasScoops(B.kind)) b3startPour(true);
}
/* Sauce meshes list their triangles in pouring order, so revealing them in order
   makes the sauce flow on: over the scoops first, then across the base. */
function b3startPour(freshOnly){
  if (b3stkCalm()) return;
  const add = (o, delay, dur) => o.traverse(m => {
    if (!m.isMesh || !m.geometry.index) return; const f = m.userData.flow || {}, at = f.at == null ? delay : f.at + delay - 0.15, d = f.dur || dur;
    if (f.grow){ b3.pours.push({ m, grow:m.scale.clone(), t:-at, dur:d }); m.visible = false; return; }
    if (m.geometry.userData.b3cached) return;
    b3.pours.push({ m, n:m.geometry.index.count, t:-at, dur:d });
    /* the thread of sauce follows the hand that pours it */
    if (f.path && f.path.length){ const s = b3streamMesh(window.THREE, b3.sauceMat); s.visible = false; m.parent.add(s); b3.pours.push({ m:s, top:true, path:f.path, r:0, t:-at, dur:d }); }
  });
  (b3.slots || []).forEach((s, i) => { if (!s || !s.mesh) return;
    const falling = s.anim && s.anim.mode === "drop"; if (freshOnly && !falling) return;   /* a new scoop gets its sauce once it has landed */
    const wait = (falling ? B3_FALL + 0.12 - s.anim.t : 0.10) + i * 0.16, had = b3.pours.length;
    s.mesh.children.forEach(c => { if (c.userData.drizzle) add(c, wait, 0.95); }); if (b3.pours.length > had) b3addStream(s, wait);
  });
  if (!freshOnly) add(b3.parts.sauce, 0.15 + (B.kind === "sundae" && !B.scoops.length ? b3fillWait() : 0), 1.1);
  b3.pours.forEach(p => { if (!p.top && !p.grow) p.m.geometry.setDrawRange(0, 0); });
}
/* the thread of sauce falling from the bottle while a scoop is being covered */
function b3streamMesh(THREE, mat){
  const geo = b3sharedGeo("sauce-stream", () => { const g = new THREE.CylinderGeometry(0.030, 0.019, 1, 10, 14, true), p = g.attributes.position; g.translate(0, 0.5, 0); for (let i = 0; i < p.count; i++){ const y = p.getY(i), k = 1 + 0.16 * Math.sin(y * 21) + 0.09 * Math.sin(y * 47); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); } g.computeVertexNormals(); return g; });
  const m = new THREE.Mesh(geo, mat); m.userData.outline = true; m.raycast = () => {}; return m;
}
function b3addStream(slot, wait){
  const m = b3streamMesh(window.THREE, b3.sauceMat), sp = slot.sp; m.visible = false; b3.parts.sauce.add(m);
  b3.pours.push({ m, top:[sp[0], sp[1] + (B3_SC0 + B3_SR) * sp[3] - 0.03, sp[2]], r:0.10 * sp[3], t:-wait, dur:0.72 });
}
function b3poursUpdate(dt){
  const L = b3.pours; if (!L || !L.length) return;
  b3touch();
  for (let i = L.length - 1; i >= 0; i--){
    const p = L[i]; p.t += dt;
    if (p.grow){ const k = Math.max(0, Math.min(1, p.t / p.dur)), s = 1 - (1 - k) * (1 - k); p.m.visible = k > 0; p.m.scale.copy(p.grow).multiplyScalar(Math.max(0.05, s)); if (k >= 1) L.splice(i, 1); continue; }
    if (p.path){ const k = Math.max(0, Math.min(1, p.t / p.dur)), q = p.path[Math.min(p.path.length - 1, Math.floor((1 - Math.pow(1 - k, 1.7)) * p.path.length))]; p.top = [q.x, q.y, q.z]; }
    if (p.top){
      const H = 1.7, a = p.t * 9, low = H * Math.max(0, 1 - Math.pow((p.t + 0.16) / 0.16, 2)), high = H * (1 - Math.pow(Math.max(0, (p.t - p.dur + 0.18) / 0.18), 2));
      p.m.visible = p.t > -0.16 && high - low > 0.01; p.m.position.set(p.top[0] + Math.cos(a) * p.r, p.top[1] + low, p.top[2] + Math.sin(a) * p.r); p.m.scale.set(1, Math.max(0.01, high - low), 1);
      if (p.t >= p.dur){ if (p.m.parent) p.m.parent.remove(p.m); L.splice(i, 1); } continue;
    }
    const k = Math.max(0, Math.min(1, p.t / p.dur)), n = Math.floor(p.n * (1 - Math.pow(1 - k, 1.7)) / 3) * 3;
    p.m.geometry.setDrawRange(0, k >= 1 ? Infinity : n); if (k >= 1) L.splice(i, 1);
  }
}

/* portion sizes: a half portion is a visibly smaller serve (about 45% of the
   volume of a full one), scaled around the plate so seating is unchanged */
const B3_SIZE_SCALE = { Full: 1, Half: 0.68 };
function b3sizeScale(size){ return B3_SIZE_SCALE[size] || 1; }
/* The builders ask for toppings one at a time through b3eachTopping. The index is
   the topping's fixed place in its list, so taking one off never reshuffles the rest. */
let b3topOnly = null;
function b3eachTopping(fn){
  const all = b3toppingsFor(B.kind);
  (b3topOnly ? [b3topOnly] : B.toppings).forEach(n => fn(n, Math.max(0, all.indexOf(n))));
}
function b3syncToppings(THREE){
  if (!b3.parts) return;
  const g = b3.parts.toppings, kind = B.kind, shown = b3.shownTops, still = b3.quiet || b3stkCalm();
  /* what was taken off lifts away; what stays is laid out afresh in the same places */
  b3dropsEnd();
  if (shown && !still) g.children.slice().forEach(o => { const n = o.userData.topping; if (n && B.toppings.indexOf(n) < 0){ g.remove(o); o.userData.topping = null; b3.parts.layers.parent.add(o); b3.gone.push({ obj:o, t:0 }); } });
  b3clearGroup(g);
  (b3.slots || []).forEach(s => { if (s && s.mesh && s.anim && s.anim.rz !== undefined) s.mesh.rotation.z = s.anim.rz; });   /* measured on the scoop as it will lie */
  const landing = (b3.slots || []).reduce((m, s) => s && s.anim && s.anim.mode === "drop" ? Math.max(m, B3_FALL + (s.anim.cup ? 0.22 : 0.08) - s.anim.t) : m, kind === "sundae" && !B.scoops.length ? b3fillWait() : 0);
  const rank = n => { const i = B3_TOP_ORDER.indexOf(n); return i < 0 ? 99 : i; };
  b3.occ = []; b3.whips = null;
  /* big garnishes choose their place first, small ones settle around them */
  const had = b3.shownQty || {};
  B.toppings.slice().sort((a, b) => rank(a) - rank(b)).forEach(name => {
    const sub = new THREE.Group(); sub.userData.topping = name; g.add(sub);
    b3topOnly = name;
    try{ b3buildOneTopping(THREE, sub, kind); } finally { b3topOnly = null; }
    b3batch(THREE, sub);
    const box = new THREE.Box3(), bb = new THREE.Box3(); sub.children.forEach(o => { if (!o.boundingBox && !o.geometry) return bb.setFromObject(o), box.union(bb); if (o.isInstancedMesh) bb.copy(o.boundingBox); else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrix); } box.union(bb); });
    const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()), at = B.place && B.place.t && B.place.t[name];
    sub.userData.c = at ? [at[0], at[1]] : [c.x, c.z]; sub.userData.y = c.y;
    if (shown && !still && (landing || shown.indexOf(name) < 0 || b3qty(name) > (had[name] || 1))) b3dropIn(THREE, sub, name, landing);
  });
  b3.shownTops = B.toppings.slice(); b3.shownQty = Object.assign({}, B.qty);
}
/* how each topping arrives: small bits rain down one by one, cream is piped, honey flows, sticks slide in, the rest is set down */
function b3dropIn(THREE, sub, name, wait){
  const d = { obj:sub, t:-wait, how:"set", rain:[], end:0.62 };
  if (name === "Honey drizzle"){ d.how = "flow"; d.end = 1.2; }
  else if (name === "Whipped cream"){ d.how = "pipe"; d.end = 0.95; }
  else if (sub.userData.axis) d.how = "slide";
  sub.traverse(o => {
    if (!o.isInstancedMesh) return;
    const n = o.count, rest = o.userData.rest = o.instanceMatrix.array.slice(), late = new Float32Array(n); for (let i = 0; i < n; i++) late[i] = 0.55 * b3rand(i * 1.73 + n);
    d.rain.push({ m:o, rest, late, spin:0.5 + 5 * b3rand(n) }); d.end = Math.max(d.end, 1.12);
  });
  b3.drops.push(d); b3dropPose(d);
}
function b3dropPose(d){
  const t = d.t, o = d.obj; o.visible = t > 0; if (t <= 0) return;
  const land = (x, T) => x < T ? 1 - (x / T) * (x / T) : x < T + 0.16 ? 0.07 * Math.sin((x - T) / 0.16 * Math.PI) : 0;
  if (d.how === "flow"){ const k = Math.min(1, t / d.end), e = 1 - Math.pow(1 - k, 1.4); o.traverse(m => { const g = m.geometry; if (g && g.index && !m.isInstancedMesh) g.setDrawRange(0, k >= 1 ? Infinity : Math.floor(g.index.count * e / 3) * 3); }); return; }
  if (d.how === "pipe"){ const k = Math.min(1, t / d.end), e = B3_EASE.outCubic(k); o.children.forEach((g, i) => { const s = g.userData.s0 || (g.userData.s0 = g.scale.x); g.scale.set(s * (0.72 + 0.28 * e), s * Math.max(0.03, k * (2 - k)), s * (0.72 + 0.28 * e)); g.rotation.y = -2.6 * (1 - e); }); return; }   /* the swirl winds up out of the nozzle */
  if (d.how === "slide"){ const k = 1 - B3_EASE.outBack(Math.min(1, t / 0.55)); o.position.copy(o.userData.axis).multiplyScalar(0.85 * k); return; }
  const solid = land(t, 0.38) * 0.85, M = d.M || (d.M = new window.THREE.Matrix4()), R = d.R || (d.R = new window.THREE.Matrix4());
  o.children.forEach(m => { if (!m.isInstancedMesh){ if (m.userData.y0 === undefined) m.userData.y0 = m.position.y; m.position.y = m.userData.y0 + solid; } });
  d.rain.forEach(q => {
    for (let i = 0; i < q.m.count; i++){
      const f = land(Math.max(0, t - q.late[i]), 0.40); M.fromArray(q.rest, i * 16);
      if (f > 0.0001){ if (f > 0.08) M.multiply(R.makeRotationX(f * q.spin)); M.elements[13] += f * 1.15; }
      M.toArray(q.m.instanceMatrix.array, i * 16);
    }
    q.m.instanceMatrix.needsUpdate = true;
  });
}
/* put everything that is still falling in its place at once */
function b3dropEnd(d){
  const o = d.obj; o.visible = true; o.position.set(0, 0, 0);
  if (d.how === "flow") o.traverse(m => { if (m.geometry) m.geometry.setDrawRange(0, Infinity); });
  o.children.forEach(m => { if (m.userData.y0 !== undefined){ m.position.y = m.userData.y0; delete m.userData.y0; } if (m.userData.s0){ m.scale.setScalar(m.userData.s0); m.rotation.y = 0; delete m.userData.s0; } });
  d.rain.forEach(q => { q.m.instanceMatrix.array.set(q.rest); q.m.instanceMatrix.needsUpdate = true; delete q.m.userData.rest; });
}
function b3dropsEnd(){ (b3.drops || []).forEach(b3dropEnd); b3.drops = []; }
function b3buildOneTopping(THREE, g, kind){
  if (kind !== "waffle" && kind !== "sundae"){ b3buildKindToppings(THREE, g); return; }
  b3addToppings(THREE, g, { kind, scoopTops:b3scoopTopsFromLayout(kind, B.scoops.length) });
}

function b3buildAll(THREE){
  if (b3.root){
    b3.group.remove(b3.root);
    b3disposeObject(b3.root);
  }
  b3clearFx(); b3setShape();
  const root = new THREE.Group();
  b3.root = root; b3.group.add(root);
  const parts = {};
  ["base", "layers", "sauce", "scoops", "toppings"].forEach(n => { const g = new THREE.Group(); parts[n] = g; root.add(g); });
  b3.parts = parts;
  root.userData.scaleTarget = b3hasSize(B.kind) ? b3sizeScale(B.size) : 1;
  root.scale.setScalar(root.userData.scaleTarget);
  root.position.y = B3_LIFT[B.kind] || 0;
  b3.slots = [null, null, null];
  b3.pops = []; b3.drops = []; b3.gone = []; b3.pours = []; b3.squash = 0; b3.shownTops = null; b3.pourIn = b3.clink = b3.lift = b3.spread = null;
  b3.sauceMat = null;
  b3.shownQty = null;
  b3rebuildBase(THREE);
  if (B.kind === "burger"){ b3stkSync(THREE, false); return; }   /* its layers look after themselves */
  if (b3isPrep()){ if (b3.prep) b3.prep.fx = []; b3.prep = null; b3prepSync(THREE, null); return; }
  b3syncLayers(THREE, true);
  if (b3hasScoops(B.kind)) b3syncScoops(THREE, B.scoops.slice(0, 3));
  b3syncSauce(THREE);
  b3syncToppings(THREE);
}
function b3buildBaseInto(THREE, root){
  const K = B.kind;
  if (K === "waffle") b3buildWaffleBase(THREE, root);
  else if (K === "sundae") b3buildSundaeCup(THREE, root);
  else if (typeof b3buildKindBase === "function") b3buildKindBase(THREE, K, root);
  else b3buildWaffleBase(THREE, root);
}
function b3rebuildBase(THREE){
  if (!b3 || !b3.parts || !b3.parts.base) return;
  const g = b3.parts.base;
  while (g.children.length){ const c = g.children[0]; g.remove(c); b3disposeObject(c); }
  b3buildBaseInto(THREE, g);
  if (b3dish()) b3.prepBase = b3dish().baseKey();
  b3batch(THREE, g);
  const f = b3footprint(); b3.blob.children[0].scale.set(f[0] * 2.7, f[1] * 2.7, 1);
}
/* bites are plated: the plate hangs below y = 0 and the serve is raised by it */
const B3_LIFT = { burger:0.13, sandwich:0.13, shake:0.075, kulfi:0.075 };

/* Merge every small static piece that shares a look into one mesh. A loaded
   burger drops from hundreds of draw calls to a few dozen, which is what keeps
   the studio smooth on the phones customers scan the QR code with. */
function b3matKey(m){
  const t = x => x ? x.uuid : "-", c = x => x ? x.getHexString() : "-";
  return [m.type, c(m.color), m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.envMapIntensity, m.sheen, c(m.sheenColor),
    m.side, m.flatShading, m.vertexColors, m.bumpScale, t(m.map), t(m.bumpMap), t(m.normalMap), t(m.roughnessMap),
    m.normalScale ? m.normalScale.x : "-", c(m.emissive), m.emissiveIntensity, m.userData.surfKey].join("|");
}
function b3batch(THREE, root){
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = {};
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material) || o.material.transparent || o.userData.noBatch) return;
    const g = o.geometry; if (!g.attributes.normal || g.attributes.position.count > 12000) return;
    const k = b3matKey(o.material) + "|" + o.castShadow + o.receiveShadow + !!g.attributes.color;
    (buckets[k] = buckets[k] || []).push(o);
  });
  Object.keys(buckets).forEach(k => {
    const L = buckets[k]; if (L.length < 2) return;
    let nv = 0, ni = 0;
    L.forEach(o => { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const hasCol = !!L[0].geometry.attributes.color;
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = hasCol ? new Float32Array(nv * 3) : null;
    const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3();
    let a = 0, b = 0;
    L.forEach(o => {
      const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
      M.multiplyMatrices(inv, o.matrixWorld); NM.getNormalMatrix(M);
      for (let i = 0; i < p.count; i++){
        const q = a + i;
        v.fromBufferAttribute(p, i).applyMatrix4(M); P[q * 3] = v.x; P[q * 3 + 1] = v.y; P[q * 3 + 2] = v.z;
        v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); N[q * 3] = v.x; N[q * 3 + 1] = v.y; N[q * 3 + 2] = v.z;
        if (u){ U[q * 2] = u.getX(i); U[q * 2 + 1] = u.getY(i); }
        if (C && c){ C[q * 3] = c.getX(i); C[q * 3 + 1] = c.getY(i); C[q * 3 + 2] = c.getZ(i); }
      }
      const cnt = g.index ? g.index.count : p.count;
      for (let i = 0; i < cnt; i++) I[b + i] = a + (g.index ? g.index.getX(i) : i);
      a += p.count; b += cnt;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    if (C) geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(geo, L[0].material);
    m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow;
    L.forEach((o, i) => {
      o.parent.remove(o);
      if (!o.geometry.userData.b3cached) o.geometry.dispose();
      if (i && o.material !== m.material && !o.material.userData.b3cached) o.material.dispose();
    });
    root.add(m);
  });
}

/* the file of a dish is on its way: the table waits, choices and prices go on working */
function b3waitDish(){
  const kind = B.kind, host = $("b3stagehost"); if (b3.waiting === kind) return; b3.waiting = kind; if (b3.root) b3.root.visible = false; b3touch(3);
  const slow = setTimeout(() => { if (b3.waiting && host && !host.querySelector(".b3load")) host.insertAdjacentHTML("beforeend", '<div class="b3load" role="status"><i></i>Setting the table</div>'); }, 160);
  const done = () => { clearTimeout(slow); b3.waiting = null; if (host && !b3.warming) host.querySelectorAll(".b3load").forEach(n => n.remove()); };
  b3dishLoad(kind).then(() => { done(); b3build(); }, () => { done(); if (B.kind === kind) toast("The 3D view of this dish could not load. Check the connection and choose it again."); });
}
function b3sameList(a, b){
  a = a || []; b = b || [];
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
  if (!b3dishReady(B.kind)){ b3waitDish(); return; }
  const landing = b3.lift && b3.lift.t < 1 && b3.lift.mode === "land" ? b3.lift.t : -1;
  if (b3.lift && b3.lift.t < 1) b3liftEnd();
  b3setShape();
  /* A waffle arrives bare; a cup, a glass and a basket arrive empty. The base goes in with the first choice, and then stays. */
  if (!b3.state || b3.state.kind !== B.kind) b3.fillOn = false;
  if (b3.bare && b3.bare !== B.kind + B.base) b3.bare = null;   /* after a reset the chosen flavour stays chosen, but is not on the dish yet */
  if (b3.tasted || !b3.bare && B.base !== (BUILD_BASES[B.kind] || [])[0] || B.scoops.length || B.sauce || B.toppings.length || B.layers > 1 || B.extras.length && b3isPrep() || B.kind === "fries" && B.serve && B.serve !== "House" || b3isPrep() && B.step !== "base") b3.fillOn = true;
  if (b3.fillOn) b3.bare = null; b3.tasted = false; b3.tick = 0;   /* the shadow is drawn afresh at once */
  const now = { fill:b3.fillOn, shape:B3_W.NAME, stack:[B3_W.NAME, B3_W.N, b3.root && B3_W.N > 1 ? JSON.stringify(b3fillWith()) : ""].join(), qty:JSON.stringify(B.qty || {}), kind:B.kind, base:B.base, size:B.size, scoops:B.scoops.slice(0, 3), sauce:B.sauce || "",
    toppings:B.toppings.slice(), extras:(B.extras || []).slice(), serve:B.serve || "", prefs:(B.prefs || []).slice(),
    pour:B.pour || "", drips:B.drips !== false, place:JSON.stringify(B.place || {}) };
  const prev = b3.state, dish = now.kind === "waffle" || now.kind === "sundae", prep = b3isPrep(now.kind);
  if (b3.viewKind !== B.kind) b3.show = null;
  if (b3.viewKind !== B.kind){ b3.viewKind = B.kind; b3.rx = b3homeRx(); b3.zoom = 1; b3.viewIdx = 0; b3syncDots(); }
  const first = !b3.root || !b3.parts;
  /* photo textures decode asynchronously: if more arrived since the last build,
     rebuild everything once so maps/normal maps are applied to every material */
  const texStale = typeof b3texLoaded === "number" && b3.texStamp !== b3texLoaded;
  b3.quiet = !!(texStale && prev && !first && prev.kind === now.kind && prev.base === now.base);   /* only sharper pictures arrived: nothing should move */
  if (first || !prev || prev.kind !== now.kind || (prev.base !== now.base && now.kind !== "burger" && !dish && !prep) || texStale){
    const opened = now.kind === "burger" && (first || !prev || prev.kind !== now.kind); if (opened) b3.stk = null;
    b3buildAll(THREE);
    b3.texStamp = typeof b3texLoaded === "number" ? b3texLoaded : 0;
    b3.state = now;
    b3fit(first);
    if (opened) b3stkExplode("build");
    if (prep && !b3.quiet && !b3stkCalm()){ const n = b3.parts; ["layers", "toppings"].forEach(k => b3clearGroup(n[k])); b3.prep = null; b3prepSync(THREE, "open"); }
    if (dish && !b3.quiet) b3arrive(0); else if (dish && landing >= 0) b3arrive(landing);
    b3.quiet = false;
    b3syncSel(); b3touch(3);
    return;
  }
  const placeChanged = prev.place !== now.place;
  const scoopsChanged = b3hasScoops(now.kind) && !b3sameList(prev.scoops, now.scoops);
  const sauceChanged = (prev.sauce || "") !== now.sauce || prev.pour !== now.pour || prev.drips !== now.drips;
  const toppingsChanged = !b3sameList(prev.toppings, now.toppings) || prev.qty !== now.qty;
  const shapeChanged = prev.shape !== now.shape, stackChanged = prev.stack !== now.stack;
  const sizeChanged = prev.size !== now.size;
  const extrasChanged = !b3sameList(prev.extras, now.extras);
  const serveChanged = (prev.serve || "") !== now.serve;
  const prefsChanged = !b3sameList(prev.prefs, now.prefs);
  if (prev.base === now.base && !scoopsChanged && !sauceChanged && !toppingsChanged && !sizeChanged && !extrasChanged && !serveChanged && !prefsChanged && !placeChanged && !stackChanged && prev.fill === now.fill) return;
  /* burger and sandwich toppings are layers of the stack, and "No onion" takes the onion out */
  if (now.kind === "burger"){
    if (prev.base !== now.base || sauceChanged || toppingsChanged || extrasChanged || prefsChanged) b3stkSync(THREE, true);
    b3.shownTops = now.toppings; b3.state = now; b3fit(false); b3syncSel(); b3touch(3); return;
  }
  /* sandwich, fries, shake and kulfi: the prep table plays only what changed */
  if (prep){
    const key = b3dish().baseKey(); if (b3.prepBase !== key){ b3rebuildBase(THREE); b3.prepBase = key; }
    b3prepSync(THREE, "change"); b3.shownTops = now.toppings; b3.state = now; b3fit(false); b3syncSel(); b3touch(3); return;
  }
  const baseDirty = extrasChanged || serveChanged;
  if (baseDirty || shapeChanged) b3rebuildBase(THREE);
  /* another flavour, or the first one: only what is spread on the waffle or spooned into the cup changes */
  const baseChanged = dish && (prev.base !== now.base || prev.fill !== now.fill), recup = now.kind === "sundae" && serveChanged;
  if (stackChanged || baseChanged || recup) b3syncLayers(THREE, recup, shapeChanged);
  if (scoopsChanged || ((placeChanged || shapeChanged || recup) && b3hasScoops(now.kind))) b3syncScoops(THREE, now.scoops);
  /* sauce rides the scoop caps as well as the base, so a scoop or base change rebuilds it too */
  const pourAgain = sauceChanged || scoopsChanged || baseDirty || placeChanged || shapeChanged;
  if (stackChanged && b3.lift && b3.lift.t < 1){
    /* the stack is on the move: sauce that runs down its side is poured once it stands */
    if (pourAgain || b3.lift.to < b3.lift.from) b3clearGroup(b3.parts.sauce);
    if (sauceChanged || scoopsChanged) (b3.slots || []).forEach(s => { if (s && s.mesh) b3stripDrizzle(s.mesh); });
    b3.lift.after = () => b3syncSauce(THREE, true);
  } else if (pourAgain || stackChanged) b3syncSauce(THREE, sauceChanged);
  if (scoopsChanged || sauceChanged || toppingsChanged || baseDirty || placeChanged || shapeChanged) b3syncToppings(THREE);
  if (baseChanged && b3.spread && !b3stkCalm()){ const m = b3.spread; m.geometry.setDrawRange(0, 0); b3.pours.push({ m, n:m.geometry.index.count, t:-0.05, dur:0.75 }); }
  if (recup) b3arrive(0);
  if (sizeChanged && b3hasSize(now.kind)) b3.root.userData.scaleTarget = b3sizeScale(now.size);
  b3.state = now;
  b3fit(false);
  b3syncSel();
  b3touch(3);
}

/* Fill the frame with food. Measured on the real outline as it spins, not on a box around it.
   The dish itself sets the size; only the rim of its plate may run a little out of the picture,
   the way a food photographer crops it. */
function b3fitStage(instant){
  const THREE = window.THREE, root = b3.root, v = new THREE.Vector3(), M = new THREE.Matrix4(), food = [], plate = [], keep = root.scale.x, rot = b3.group.rotation.y, py = b3.group.position.y;
  root.scale.setScalar(1); b3.group.rotation.y = 0; b3.group.position.y = 0; b3.group.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || !o.visible || o.userData.outline) return;
    const mark = (Array.isArray(o.material) ? o.material[0] : o.material).userData, pts = mark.plate ? plate : mark.trim ? null : food; if (!pts) return;
    if (o.isInstancedMesh){ for (let i = 0; i < o.count; i += 3){ if (o.userData.rest) M.fromArray(o.userData.rest, i * 16); else o.getMatrixAt(i, M); v.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); pts.push([v.y, Math.hypot(v.x, v.z)]); } return; }
    const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 260));
    for (let i = 0; i < p.count; i += step){ v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push([v.y, Math.hypot(v.x, v.z)]); }
  });
  root.scale.setScalar(keep); b3.group.rotation.y = rot; b3.group.position.y = py; b3.group.updateMatrixWorld(true);
  if (!food.length) return;
  let lo = 1e9, hi = -1e9; food.concat(plate).forEach(q => { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); });
  const N = 14, rim = [];
  const ring = (pts, isPlate) => {
    const rows = Array.from({ length:N }, () => null);
    pts.forEach(q => { const k = Math.min(N - 1, Math.floor((q[0] - lo) / (hi - lo + 1e-6) * N)); if (!rows[k] || q[1] > rows[k][1]) rows[k] = q; });
    rows.forEach(q => { if (q) for (let a = 0; a < 16; a++) rim.push({ p:new THREE.Vector3(Math.cos(a * Math.PI / 8) * q[1], q[0], Math.sin(a * Math.PI / 8) * q[1]), isPlate }); });
  };
  ring(food, false); ring(plate, true); rim.push({ p:new THREE.Vector3(0, lo, 0) }, { p:new THREE.Vector3(0, hi, 0) });
  const cam = b3.cam, dir = b3pitchDir(b3homeRx(), new THREE.Vector3()), at = new THREE.Vector3(0, (lo + hi) / 2, 0), H = Math.max(120, b3.renderer.domElement.clientHeight || 300);
  const top = 1 - 2 * (H < 320 ? 10 : 40) / H, low = -1 + 2 * (H < 320 ? 8 : 24) / H, tan = Math.tan(cam.fov * Math.PI / 360);
  const see = d => {
    cam.position.copy(at).addScaledVector(dir, d); cam.lookAt(at); cam.updateMatrixWorld(true);
    let a = -9, b = 9, wide = true;
    rim.forEach(q => { v.copy(q.p).project(cam); a = Math.max(a, v.y); b = Math.min(b, v.y); if (Math.abs(v.x) > (q.isPlate ? 1.10 : 0.94)) wide = false; });
    /* where it will stand: about the middle, a touch low */
    return { shift:low + (a - b) / 2 + (top - low - a + b) * 0.44 - (a + b) / 2, fits:wide && a - b < top - low };
  };
  let near = 1.5, far = 42;
  for (let i = 0; i < 26; i++){ const d = (near + far) / 2; if (see(d).fits) far = d; else near = d; }
  for (let i = 0; i < 3; i++) at.y -= see(far).shift * far * tan / Math.max(0.5, Math.cos(B3_PITCH0 + b3homeRx()));
  b3.baseDist = far; b3.showH = hi - lo; b3.home.copy(at); if (!b3.sel) b3.target.copy(at);
  b3applyCam(!!instant);
}
/* measured on the finished stack, even while a layer is still on its way */
function b3fit(instant){
  const q = b3 && b3.lift, moving = q && q.t < 1 && b3.parts; if (moving) b3liftPose(q, 1);
  const back = b3 && b3.root ? [b3stkPose(), b3prepPose(), b3scoopPose(), b3dropsPose()] : [];
  try{ b3fitNow(instant); } finally { back.forEach(f => f()); if (moving) b3liftPose(q, q.t); if (back.length) b3.group.updateMatrixWorld(true); }
}
function b3fitNow(instant){
  if (!b3 || !window.THREE || !b3.root) return;
  const THREE = window.THREE;
  const g = b3.group, root = b3.root;
  const prevRot = g.rotation.clone(), prevPos = g.position.clone();
  const keepScale = root.scale.x;
  /* always frame the full-size serve so switching to a half portion visibly
     shrinks the dessert in the stage instead of the camera zooming back in */
  root.scale.setScalar(1);
  g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverse(o => {
    if (o.isMesh && o.geometry && o.visible){
      if (o.userData.outline) return;
      const gb = o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
      if (gb){
        const bb = gb.clone().applyMatrix4(o.matrixWorld);
        box.union(bb);
      }
    }
  });
  root.scale.setScalar(keepScale);
  g.rotation.copy(prevRot); g.position.copy(prevPos); g.updateMatrixWorld(true);
  if (box.isEmpty()) return;
  if (!b3.shooting){ b3fitStage(instant); return; }
  const center = box.getCenter(new THREE.Vector3());
  const corners = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z])
    corners.push(new THREE.Vector3(x, y, z));
  const cam = b3.cam, v = new THREE.Vector3();
  const dir = b3pitchDir(b3homeRx(), new THREE.Vector3());
  const tryDist = d => {
    cam.position.copy(center).addScaledVector(dir, d);
    cam.lookAt(center); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    for (const c of corners){
      v.copy(c).project(cam);
      if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.88 || v.z > 1) return false;
    }
    return true;
  };
  let lo = 0.4, hi = 42;
  for (let i = 0; i < 34; i++){ const mid = (lo + hi) / 2; if (tryDist(mid)) hi = mid; else lo = mid; }
  b3.baseDist = Math.max(2.4, hi) * 0.96;
  const size = box.getSize(new THREE.Vector3());
  b3.home.copy(center);
  b3.home.y -= Math.min(0.20, Math.max(0.05, size.y * 0.036));
  /* centre the dish between the toolbar and the hint bar, whatever the shape of the frame */
  cam.position.copy(b3.home).addScaledVector(dir, b3.baseDist); cam.lookAt(b3.home); cam.updateMatrixWorld(true);
  let hiY = -9, loY = 9; for (const c of corners){ v.copy(c).project(cam); hiY = Math.max(hiY, v.y); loY = Math.min(loY, v.y); }
  const ceil = 1 - 108 / Math.max(180, b3.renderer.domElement.clientHeight || 400), lift = Math.max(Math.min(0.10 - (hiY + loY) / 2, ceil - hiY), Math.min(0, -0.93 - loY));
  b3.home.y -= lift * b3.baseDist * Math.tan(cam.fov * Math.PI / 360);
  if (!b3.sel) b3.target.copy(b3.home);
  b3applyCam(instant === true);
}

function b3resize(){
  if (!b3) return;
  const host = $("b3stagehost"); if (!host) return;
  const w = Math.round(host.clientWidth), h = Math.round(host.clientHeight);
  if (!w || !h) return;
  b3.floor.material.color.setHex(b3look().floor);
  b3.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, b3.dprCap));
  b3.renderer.setSize(w, h, false);
  b3.cam.aspect = w / h;
  b3.cam.updateProjectionMatrix();
  b3fit(true);
}

function b3aim(e){
  const r = b3.renderer.domElement.getBoundingClientRect();
  b3.ray.setFromCamera(new window.THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), b3.cam);
  return b3.ray;
}
/* which scoop or topping is under the finger? */
function b3hit(e){
  if (!b3.parts) return null;
  const tops = b3.parts.toppings.children, hits = b3aim(e).intersectObjects(b3.scoopMeshes.concat(tops), true);
  for (const h of hits){
    if (h.object.userData.outline) continue;
    for (let o = h.object; o; o = o.parent){
      if (o.userData.scoop && b3.scoopMeshes.indexOf(o) >= 0) return { type:"scoop", i:o.userData.slot, name:o.userData.scoop, obj:o, point:h.point };
      if (o.userData.topping) return { type:"top", name:o.userData.topping, obj:o, point:h.point };
    }
  }
  return null;
}
function b3sameSel(a, b){ return !!a && !!b && a.type === b.type && a.name === b.name && (a.type !== "scoop" || a.i === b.i); }
function b3canMove(s){
  if (!s) return false;
  if (s.type === "scoop") return B.kind === "waffle" || B.scoops.length > 1;
  return B.kind === "waffle" || B.kind === "sundae" || (B.kind === "scoop" && B.scoops.length > 0);
}
function b3selObj(){
  const s = b3 && b3.sel; if (!s || !b3.parts) return null;
  if (s.type === "scoop"){ const q = b3.slots[s.i]; return q && q.mesh && !q.leaving && q.name === s.name ? q.mesh : null; }
  return b3.parts.toppings.children.find(o => o.userData.topping === s.name) || null;
}
function b3select(s){
  if (!b3) return;
  b3swapEnd();
  if (s && !b3.sel) b3.spinBefore = b3.autoSpin;
  if (!s && b3.sel) b3.autoSpin = !!b3.spinBefore;
  b3.sel = s ? { type:s.type, i:s.i, name:s.name } : null;
  if (s){ b3.autoSpin = false; b3.vel = 0; b3.ry = b3.group.rotation.y; }
  b3syncSel(); b3syncTools();
}
/* a thin warm outline around the chosen piece, the camera easing towards it, and its little menu */
function b3syncSel(){
  if (!b3 || !window.THREE) return;
  const THREE = window.THREE;
  (b3.lines || []).forEach(o => { if (o.parent) o.parent.remove(o); if (o.isInstancedMesh) o.dispose(); }); b3.lines = [];
  const obj = b3selObj(); if (!obj && b3.sel){ b3.sel = null; b3.autoSpin = !!b3.spinBefore; b3syncTools(); }
  if (obj){
    if (!b3.lineMat){ b3.lineMat = new THREE.MeshBasicMaterial({ color:0xffc64d, side:THREE.BackSide, toneMapped:false }); b3.lineMat.userData.b3cached = true;
      b3.lineMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.017;"); }; }
    const L = []; obj.traverse(o => { if (o.isMesh && !(o.parent && o.parent !== obj && o.parent.userData.drizzle) && !(b3.sel.type === "scoop" && o !== obj)) L.push(o); });
    L.forEach(o => {
      const m = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, b3.lineMat, o.count) : new THREE.Mesh(o.geometry, b3.lineMat);
      if (o.isInstancedMesh){ m.instanceMatrix = o.instanceMatrix; m.boundingBox = o.boundingBox; m.boundingSphere = o.boundingSphere; }
      if (o !== obj) m.applyMatrix4(o.matrix);
      m.userData.outline = true; m.raycast = () => {}; (o === obj ? obj : o.parent).add(m); b3.lines.push(m);
    });
    const p = obj.userData.scoop ? obj.position : new THREE.Vector3(obj.userData.c[0], obj.userData.y, obj.userData.c[1]), up = b3.lift ? b3.lift.to : 0;
    b3.target.copy(b3.home).lerp(p.clone().setY(p.y + up).multiplyScalar(b3.root.scale.x).applyAxisAngle(new THREE.Vector3(0, 1, 0), b3.ry), 0.30);
  } else b3.target.copy(b3.home);
  const box = $("b3sel"), hint = $("b3hint");
  if (box){
    box.hidden = !obj; if (hint) hint.hidden = !!obj;
    if (obj){
      const s = b3.sel, moved = B.place && (s.type === "scoop" ? B.kind === "waffle" && B.place.s && B.place.s[s.i] : B.place.t && B.place.t[s.name]);
      box.innerHTML = '<span><b>' + esc(s.name) + '</b><small>' + (!b3canMove(s) ? "Selected" : s.type === "scoop" && B.kind !== "waffle" ? "Drag onto another scoop to swap" : "Drag it to move") + '</small></span>' +
        (moved ? '<button type="button" data-b3action="sel-home">Put back</button>' : "") +
        (s.type === "scoop" ? '<button type="button" data-b3action="sel-swap">Flavour</button>' : b3hasQty(B.kind) ? '<span class="b3qty">' + b3qtyHTML(s.name) + '</span>' : "") + '<button type="button" class="rem" data-b3action="sel-remove">Remove</button><button type="button" class="x" data-b3action="sel-done" aria-label="Done">\u00d7</button>';
    }
  }
  b3touch(3);
}
function b3removeSel(){
  const s = b3 && b3.sel; if (!s) return; b3select(null);
  b3mutate(() => {
    if (s.type === "scoop"){ if (B.scoops[s.i] !== s.name) return false; b3cutScoop(s.i); }
    else { const j = B.toppings.indexOf(s.name); if (j < 0) return false; B.toppings.splice(j, 1); }
  }, { toastMsg:s.name + (s.type === "scoop" ? " scoop removed" : " removed") });
}
function b3homeSel(){
  const s = b3 && b3.sel; if (!s) return;
  b3mutate(() => { if (s.type === "scoop") B.place.s[s.i] = null; else delete B.place.t[s.name]; }, { toastMsg:s.name + " put back" });
}
function b3tap(e){
  if (!b3) return;
  const h = b3hit(e), had = !!b3.sel; b3select(h && !b3sameSel(h, b3.sel) ? h : null);
  if (!h && !had) b3stkExplode("look");   /* a tap on the burger itself opens it up */
}
/* dragging the chosen piece: it follows the finger on a level plane through itself */
function b3grabStart(e){
  if (!b3.sel || !b3canMove(b3.sel)) return false;
  const h = b3hit(e); if (!b3sameSel(h, b3.sel)) return false;
  const THREE = window.THREE, pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -h.point.y);
  if (h.type === "scoop"){ const q = b3.slots[h.i]; b3untrackPop(q); q.anim = null; h.obj.visible = true; h.obj.position.set(q.sp[0], q.sp[1], q.sp[2]); h.obj.scale.setScalar(q.targetScale); }
  b3dropsEnd();
  b3.grab = { sel:b3.sel, obj:h.obj, pl, from:b3.root.worldToLocal(h.point.clone()), home:h.obj.position.clone(), moved:false };
  return true;
}
function b3grabMove(e){
  const g = b3.grab, THREE = window.THREE, p = b3aim(e).ray.intersectPlane(g.pl, new THREE.Vector3()); if (!p) return;
  b3.root.worldToLocal(p); const dx = p.x - g.from.x, dz = p.z - g.from.z;
  if (Math.hypot(dx, dz) < 0.02 && !g.moved) return;
  g.moved = true;
  const c = g.sel.type === "scoop" ? [g.home.x, g.home.z] : g.obj.userData.c; let x = c[0] + dx, z = c[1] + dz;
  if (B.kind === "waffle") [x, z] = b3clampWaffleXZ(x, z, g.sel.type === "scoop" ? 0.42 * (b3.slots[g.sel.i].targetScale || 1) : 0.24);
  else { const l = Math.hypot(x, z), m = B.kind === "scoop" ? 0.42 : 0.60; if (l > m){ x *= m / l; z *= m / l; } }
  g.to = [x, z]; g.obj.position.set(g.home.x + x - c[0], g.home.y + 0.09, g.home.z + z - c[1]); b3touch();
}
function b3grabEnd(cancelled){
  const g = b3.grab; b3.grab = null; if (!g) return;
  const back = () => { g.obj.position.copy(g.home); b3touch(); };
  if (cancelled || !g.moved || !g.to) return back();
  const at = g.to.map(v => Math.round(v * 100) / 100);
  if (g.sel.type === "top"){ g.obj.position.copy(g.home); b3mutate(() => { B.place.t[g.sel.name] = at; }, { toastMsg:g.sel.name + " moved" }); return; }
  if (B.kind === "waffle"){ b3mutate(() => { while (B.place.s.length < B.scoops.length) B.place.s.push(null); B.place.s[g.sel.i] = at; }, { toastMsg:g.sel.name + " scoop moved" }); return; }
  /* in a glass, cup or cone there is no spare room: dropping on a neighbour swaps the two */
  let j = -1, best = Math.hypot(g.to[0] - g.home.x, g.to[1] - g.home.z) * 1.15;
  b3.slots.forEach((q, i) => { if (!q || i === g.sel.i) return; const d = Math.hypot(q.sp[0] - g.to[0], q.sp[2] - g.to[1]); if (d < best){ best = d; j = i; } });
  if (j < 0 || B.scoops[j] === g.sel.name) return back();
  const i = g.sel.i; g.obj.position.copy(g.home); b3.sel = { type:"scoop", i:j, name:g.sel.name };
  b3mutate(() => { const q = B.scoops[i]; B.scoops[i] = B.scoops[j]; B.scoops[j] = q; }, { toastMsg:"Scoops swapped" });
}
function b3pinchDist(){
  const pts = Array.from(b3.pointers.values());
  if (pts.length < 2) return 0;
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

function b3bindCanvas(canvas){
  const THREE = window.THREE;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Interactive 3D preview of your custom dessert. Drag to rotate, pinch or scroll to zoom, tap a scoop or topping to select it, then drag it to move it.");

  canvas.addEventListener("pointerdown", e => {
    if (!b3) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    b3.show = null; canvas.parentNode.classList.add("touched");   /* the how-to line has done its job */
    b3.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    if (b3.pointers.size === 1){
      b3.drag = true; b3.moved = 0; b3.lx = e.clientX; b3.ly = e.clientY; b3.vel = 0;
      b3.downTime = performance.now(); b3.moveT = 0; b3.wasPinch = false;
      if (b3grabStart(e)) b3.drag = false;
      canvas.style.cursor = "grabbing";
    } else {
      b3grabEnd(true); b3.drag = false; b3.wasPinch = true; b3.pinchDist = b3pinchDist();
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
    if (b3.grab){ b3.moved += Math.abs(e.clientX - b3.lx) + Math.abs(e.clientY - b3.ly); b3.lx = e.clientX; b3.ly = e.clientY; if (b3.moved > 5) b3grabMove(e); return; }
    if (!b3.drag){
      if (e.pointerType === "mouse" && b3.pointers.size === 0){
        const now = performance.now();
        if (!b3.hoverAt || now - b3.hoverAt > 70){
          b3.hoverAt = now;
          const h = b3hit(e); canvas.style.cursor = !h ? "grab" : b3sameSel(h, b3.sel) && b3canMove(h) ? "move" : "pointer";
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
    b3.rx = Math.max(-0.36, Math.min(0.82, b3.rx + dy * 0.0052));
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
      const held = b3.grab && b3.grab.moved; b3grabEnd(cancelled);
      b3.drag = false; b3.wasPinch = false; b3.pinchDist = null;
      canvas.style.cursor = "grab";
      if (isTap && !held) b3tap(e);
    }
  };
  canvas.addEventListener("pointerup", e => endPointer(e, false));
  canvas.addEventListener("pointercancel", e => endPointer(e, true));
  canvas.addEventListener("lostpointercapture", e => { if (b3 && b3.pointers.has(e.pointerId)) endPointer(e, true); });
  canvas.addEventListener("wheel", e => {
    if (b3) b3.show = null;
    if (!b3) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY;
    b3.zoom = b3clampZoom(b3.zoom * Math.exp(-dy * 0.0011));
    b3applyCam(false);
  }, { passive:false });
  canvas.addEventListener("dblclick", e => { e.preventDefault(); b3resetView(); toast("Camera reset"); });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
}

/* soft occlusion right under the food: what makes it sit instead of hover */
function b3contactShadow(THREE){
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(58,32,10,.62)"); g.addColorStop(0.62, "rgba(58,32,10,.46)");
  g.addColorStop(0.78, "rgba(58,32,10,.17)"); g.addColorStop(1, "rgba(58,32,10,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false, toneMapped:false }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.002; m.renderOrder = -1;
  const holder = new THREE.Group(); holder.add(m); return holder;
}
/* the table: honed dark stone, tileable, with soft clouds, grit and a few pale veins */
function b3floorTex(THREE){
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), R = b3rand;
  x.fillStyle = "#c9bcb0"; x.fillRect(0, 0, N, N);
  const wrap = (px, py, r, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (px + dx + r > 0 && px + dx - r < N && py + dy + r > 0 && py + dy - r < N) f(px + dx, py + dy); };
  for (let i = 0; i < 260; i++){ const r = 30 + R(i * 7.3) * 130, l = i % 2; wrap(R(i * 3.17) * N, R(i * 5.71) * N, r, (px, py) => { const g = x.createRadialGradient(px, py, 0, px, py, r), q = l ? "240,226,212" : "120,98,82"; g.addColorStop(0, "rgba(" + q + ",.13)"); g.addColorStop(1, "rgba(" + q + ",0)"); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }); }
  for (let i = 0; i < 9; i++){ const px = R(i * 9.1) * N, py = R(i * 4.3 + 2) * N, a = R(i * 2.7) * 6.283; wrap(px, py, 420, (qx, qy) => { x.beginPath(); x.moveTo(qx, qy); let w = a, ux = qx, uy = qy; for (let k = 0; k < 14; k++){ w += (R(i * 13 + k * 3.9) - 0.5) * 0.8; ux += Math.cos(w) * 28; uy += Math.sin(w) * 28; x.lineTo(ux, uy); } x.strokeStyle = "rgba(255,240,224,.16)"; x.lineWidth = 1 + R(i) * 1.6; x.stroke(); }); }
  for (let i = 0; i < 9000; i++){ const l = i % 3; x.fillStyle = l ? "rgba(62,44,34,.16)" : "rgba(255,244,230,.20)"; const s = 0.8 + R(i * 3.9) * 2; x.fillRect(R(i * 1.21 + 3) * N, R(i * 2.71 + 8) * N, s, s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 8; return t;
}
/* it darkens and melts into the backdrop long before anyone can see where it ends */
function b3floorMesh(THREE){
  const R = 11, g = new THREE.RingGeometry(0.001, R, 72, 22), p = g.attributes.position, col = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++){ const r = Math.hypot(p.getX(i), p.getY(i)), l = 1 - 0.55 * b3smooth01(1.8, 7, r); col.set([l, l, l, 1 - b3smooth01(4.5, R - 0.4, r)], i * 4); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color:b3look().floor, map:b3floorTex(THREE), vertexColors:true, transparent:true, depthWrite:false }));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.004; m.receiveShadow = true; m.renderOrder = -2; return m;
}
function b3footprint(){
  switch (B.kind){
    case "waffle": return [1.51, 1.51];
    case "sundae": return [B3_C.SHADE, B3_C.SHADE];
    case "burger": return [1.00, 1.00];
    default: { const D = b3dish(), s = D && (typeof D.shade === "function" ? D.shade() : D.shade); return s || [0.45, 0.45]; }
  }
}
function b3mount(){
  const host = $("b3stagehost");
  if (!host) return;
  if (!window.THREE){
    /* the 3D library is only fetched when somebody opens the studio */
    if (window.b3loadThree && !b3mount.failed){
      if (!b3mount.wait) b3mount.wait = window.b3loadThree().then(() => { b3mount.wait = null; b3mount(); }, () => { b3mount.wait = null; b3mount.failed = true; b3mount(); });
      return;
    }
    const spin = host.querySelector(".b3load"); if (spin) spin.remove();
    if (!host.querySelector(".b3nothree"))
      host.insertAdjacentHTML("beforeend", '<div class="b3nothree">The 3D view could not load. Check the connection and open this page again. Prices and the cart still work the same.</div>');
    return;
  }
  const THREE = window.THREE;
  const load = host.querySelector(".b3load");
  if (!b3){
    b3surfAhead();
    const canvas = document.createElement("canvas");
    canvas.id = "b3canvas";
    let renderer;
    try{ renderer = new THREE.WebGLRenderer({ canvas, antialias:!b3lite(), alpha:true, preserveDrawingBuffer:true }); }
    catch(err){
      if (!host.querySelector(".b3nothree"))
        host.insertAdjacentHTML("beforeend", '<div class="b3nothree">This device or browser has no WebGL, so the 3D view cannot draw here. The base, the scoops and the prices still work exactly the same.</div>');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (THREE.SRGBColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; /* the only filter that honours shadow.radius */

    const scene = new THREE.Scene();
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
    /* a stone table top, matte, lit only by the lamps */
    const floor = b3floorMesh(THREE); scene.add(floor);

    const cam = new THREE.PerspectiveCamera(27, 1, 0.5, 60);
    cam.position.set(0, 3.45, 7.2);
    scene.environment = b3env(THREE, renderer);
    /* side-back key as in food photography: it rakes across every ridge and curl */
    scene.add(new THREE.HemisphereLight(0xfff4e4, 0x7a5a40, 0.38));
    const key = new THREE.DirectionalLight(0xffefd8, 2.9);
    key.position.set(-4.6, 7.6, 1.2); key.castShadow = true;
    const sm = Math.min(b3lite() || window.innerWidth < 700 ? 1024 : 2048, renderer.capabilities.maxTextureSize || 2048);
    key.shadow.mapSize.set(sm, sm);
    key.shadow.camera.near = 1.5; key.shadow.camera.far = 20;
    key.shadow.camera.left = -3.2; key.shadow.camera.right = 3.2; key.shadow.camera.top = 3.4; key.shadow.camera.bottom = -3.2;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.018; key.shadow.radius = 7;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xfff0dc, 1.15); rim.position.set(3.6, 4.4, -5.6); scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffe2c4, 0.62); fill.position.set(3.4, 3.2, 6.0); scene.add(fill);

    const group = new THREE.Group(); scene.add(group);
    const blob = b3contactShadow(THREE); group.add(blob);
    const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fx = new THREE.Group(); scene.add(fx);
    b3 = {
      renderer, scene, cam, group, fx, blob, floor, pitch:b3homeRx(), dirty:2, dprCap:2, drops:[], squash:0,
      drag:false, lx:0, ly:0, ry:0.42, rx:b3homeRx(), viewKind:B.kind, vel:0, moved:0,
      autoSpin:!calm && !b3lite(), viewIdx:0,   /* endless turning would keep a computer without a graphics chip busy all day */
      serveT:1, zoom:1, baseDist:7.2,
      camDir:new THREE.Vector3(0, 0.46, 1).normalize(),
      target:new THREE.Vector3(0, 1, 0), home:new THREE.Vector3(0, 1, 0), sel:null, grab:null, pours:[], lines:[],
      camCur:null, root:null, parts:null, slots:[null, null, null], state:null,
      scoopMats:{}, sauceMat:null, pops:[], scoopMeshes:[], pointers:new Map(),
      ray:new THREE.Raycaster()
    };
    b3bindCanvas(canvas);
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); b3stop(); });
    canvas.addEventListener("webglcontextrestored", () => {
      b3envCache = null; b3.scene.environment = b3env(THREE, renderer);
      b3touch(); if (!b3raf && !document.hidden) b3loop();
    });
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
  if (b3.warming === undefined) b3warm();
  if (load && !b3.warming) load.remove();
  if (!b3raf && !document.hidden) b3loop();
  b3syncTools();
}
/* The very first picture needs its shaders built. The graphics driver does that in the
   background while the loader turns, so the page stays usable instead of freezing. */
function b3warm(){
  const r = b3.renderer, t0 = performance.now(); b3.warming = true;
  try{ r.compile(b3.scene, b3.cam); }catch(err){ b3.warming = false; return; }
  const look = () => {
    if (!b3) return;
    const ready = (r.info.programs || []).every(p => !p.isReady || p.isReady());
    if (!ready && performance.now() - t0 < 9000){ setTimeout(look, 40); return; }
    b3.warming = false; b3prepare(); b3lastT = 0; document.querySelectorAll(".b3load").forEach(n => n.remove()); b3touch(3);
  };
  setTimeout(look, 30);
}

/* Once the first picture is up, get the burger ready one piece at a time, and then its shaders. Whoever is faster than this simply has them made on the spot. */
function b3prepare(){
  const THREE = window.THREE, jobs = [], ids = ["bottom", "patty", "cheese", "lettuce", "tomato", "onion", "top"], made = []; let tries = 0;
  ids.forEach(id => jobs.push(() => { if (Object.keys(B3_SURF).some(k => !b3surfCache[k] && !(b3surfJobs[k] && b3surfJobs[k].j >= B3_SURF_N)) && tries++ < 60) return false;   /* the textures are still being worked out */
    if (B.kind !== "burger" && !B3_BGPOOL[id]){ const g = B3_BGPOOL[id] = b3stkPiece(THREE, id); if (b3lite()) b3lighten(g); made.push(g); } return true; }));
  jobs.push(() => { if (!made.length || B.kind === "burger" || !b3.renderer.compileAsync) return true; const all = new THREE.Group(), cup = new THREE.Group(); made.forEach(g => { if (!g.parent) all.add(g); });
    if (B.kind !== "scoop"){ const m = new THREE.Mesh(b3scoopGeo(THREE, 1.3, "Vanilla"), b3scoopMaterial(THREE, "Vanilla")); b3addChips(THREE, m, "Vanilla", 1.3); cup.add(m); b3buildScoopVessel(THREE, cup); if (b3lite()) b3lighten(cup); all.add(cup); }
    b3.renderer.compileAsync(all, b3.cam, b3.scene).catch(() => {}).then(() => b3disposeObject(cup)); all.children.slice().forEach(g => all.remove(g)); return true; });
  /* and what a first sundae and the usual toppings need, so that no tap has to wait for it */
  const seat = [{ x:0, y:1.6, z:0, s:0.9 }], bits = [];
  if (B.kind !== "sundae") jobs.push(() => { const g = new THREE.Group(); b3buildSundaeCup(THREE, g); b3syncFill(THREE, true, g); bits.push(g); return true; });
  ["Oreo pieces", "Crushed nuts", "Sprinkles", "Whipped cream", "Cherry", "Fresh strawberry", "Blueberry", "Mango cubes", "Wafer roll"].forEach(n => jobs.push(() => { const g = new THREE.Group(), o = b3.occ, w = b3.whips; b3.occ = []; try{ b3addTopping(THREE, g, n, 1, { kind:"sundae", scoopTops:seat }); } finally { b3.occ = o; b3.whips = w; } bits.push(g); return true; }));
  jobs.push(() => { if (!b3.renderer.compileAsync) return true; const all = new THREE.Group(); bits.forEach(g => all.add(g)); if (b3lite()) b3lighten(all); b3.renderer.compileAsync(all, b3.cam, b3.scene).catch(() => {}).then(() => b3disposeObject(all)); return true; });
  /* then the dishes of the prep table: their files first, and the look of their usual pieces */
  Object.keys(B3_DISH_FILE).forEach(k => { let asked = false; jobs.push(() => { if (b3dishReady(k)) return true; if (!asked){ asked = true; b3dishLoad(k).catch(() => { asked = "no"; }); } return asked === "no"; });
    jobs.push(() => { const D = B3_DISH[k]; if (!D || !D.warm || B.kind === k || !b3.renderer.compileAsync) return true; const g = new THREE.Group(), o = b3.occ; b3.occ = []; try{ D.warm(THREE, g); } finally { b3.occ = o; } if (b3lite()) b3lighten(g); b3.renderer.compileAsync(g, b3.cam, b3.scene).catch(() => {}).then(() => b3disposeObject(g)); return true; }); });
  const next = () => {
    if (!jobs.length || !b3) return;
    const calm = !document.hidden && !b3.drag && !b3.pointers.size && !b3.pops.length && !b3.drops.length && !b3.pours.length && !b3.show && !b3.pourIn && !b3stkBusy() && !b3prepBusy() && !b3.waiting;
    if (calm && jobs[0]()) jobs.shift();
    setTimeout(next, calm ? 30 : 250);
  };
  setTimeout(next, 700);
}

let b3lastT = 0;
function b3loop(now){
  b3raf = requestAnimationFrame(b3loop);
  if (!b3 || b3.warming) return;
  const t = typeof now === "number" ? now : performance.now();
  let dt = b3lastT ? (t - b3lastT) / 1000 : 0.016;
  b3lastT = t;
  if (!(dt > 0)) dt = 0.016;
  const real = dt; dt = Math.min(0.12, dt);   /* on the clock: a slow phone shows fewer frames, not slow motion */
  const g = b3.group;
  if (!b3.drag){
    if (Math.abs(b3.vel || 0) > 0.006){
      b3.ry += b3.vel * dt;
      b3.vel *= Math.exp(-3.4 * dt);   /* glides on like a plate on a turntable */
    } else {
      b3.vel = 0;
      if (b3.autoSpin && b3.serveT >= 1 && !b3.show) b3.ry += 0.2 * dt;
    }
  }
  const kRot = 1 - Math.exp(-(b3.show ? 14 : 8) * dt);
  const turn = b3.ry - g.rotation.y;
  if (Math.abs(turn) > 0.0004){ g.rotation.y += turn * kRot; b3touch(); }
  if (b3.serveT < 1){
    b3touch();
    b3.serveT = Math.min(1, b3.serveT + dt / 1.05);
    const st = b3.serveT;
    g.position.y = Math.sin(st * Math.PI) * 0.16;
    if (!b3.show) b3.ry += 1.25 * dt * (1 - st * 0.4);
    if (st >= 1) g.position.y = 0;
  }
  if (b3.root){
    const ts = b3.root.userData.scaleTarget || 1;
    const cs = b3.root.scale.x;
    if (Math.abs(ts - cs) > 0.0004){
      const k = 1 - Math.exp(-9 * dt);
      b3.root.scale.setScalar(cs + (ts - cs) * k);
      b3touch();
    }
    /* bites settle with a soft squash when a layer goes in or out */
    if (b3.squash > 0){
      b3.squash = Math.max(0, b3.squash - dt / 0.55);
      const q = b3.squash, w = Math.sin((1 - q) * Math.PI * 3) * q * 0.07;
      b3.root.scale.set(ts * (1 - w * 0.5), ts * (1 + w), ts * (1 - w * 0.5));
      if (!b3.squash) b3.root.scale.setScalar(ts);
      b3touch();
    }
  }
  if (b3.pops.length || b3.fx.children.length || b3.gone && b3.gone.length) b3touch();
  b3popsUpdate(dt);
  b3liftUpdate(dt);
  b3stkUpdate(dt);
  b3prepStep(dt);
  b3fillUpdate(dt);
  b3clinkUpdate(dt);
  b3showUpdate(dt);
  b3dropsUpdate(dt);
  b3poursUpdate(dt);
  b3cleanupSparkles(dt);
  b3camStep(dt);
  if (b3.blob && b3.root) b3.blob.scale.setScalar(b3.root.scale.x * (1 - g.position.y * 0.6));
  if (!(b3.dirty > 0)) return;
  b3.dirty--;
  b3draw(real, !(b3.dirty > 0));
}
/* One frame. While something moves on a device that cannot keep up, it is drawn a little softer and the
   shadows follow every few frames; the frame it comes to rest on is always drawn in full. */
function b3draw(real, last){
  const r = b3.renderer, full = Math.min(window.devicePixelRatio || 1, b3.dprCap);
  if (b3.res === undefined){ b3.res = b3lite() ? 0.7 : 1; b3.slowN = b3.seenN = b3.tick = 0; }
  if (!last && real < 0.4){   /* one hiccup is nothing; most of ten frames being late is a slow device */
    b3.seenN++; if (real > 0.030) b3.slowN++;
    if (b3.seenN >= 10){ if (b3.slowN >= 7) b3.res = Math.max(Math.min(1, 0.6 / full), 0.5, b3.res - 0.15); b3.seenN = b3.slowN = 0; }
  }
  /* no smoothing of edges in light mode, so once it has been still for a moment it is drawn again, finer */
  const fine = b3.fine; b3.fine = false; clearTimeout(b3.fineT); if (last && b3lite() && !fine) b3.fineT = setTimeout(() => { if (b3 && !(b3.dirty > 0)){ b3.fine = true; b3.dirty = 1; } }, 350);
  const want = last ? (fine ? Math.max(full, 1.6) : full) : full * b3.res;
  if (Math.abs(r.getPixelRatio() - want) > 0.001) r.setPixelRatio(want);
  r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = last || b3.res > 0.99 || b3.tick++ % (b3lite() ? 10 : 2) === 0;
  if (b3lite()) b3lighten(b3.root);
  b3.renderer.render(b3.scene, b3.cam);
}
/* without a graphics chip the second, lacquer reflection costs more than it shows */
function b3lighten(o){ o.traverse(m => { const q = m.material; if (!q || Array.isArray(q) || q.userData.light || !q.isMeshPhysicalMaterial) return; q.userData.light = true; if (q.clearcoat > 0){ q.roughness *= 1 - 0.35 * q.clearcoat; q.clearcoat = 0; } q.sheen = 0; }); }
/* freshly added toppings tumble in from just above their resting place */
function b3dropsUpdate(dt){
  const L = b3.drops, G = b3.gone || []; if (!L.length && !G.length) return;
  b3touch();
  for (let i = L.length - 1; i >= 0; i--){ const d = L[i]; d.t += dt; if (d.t >= d.end){ b3dropEnd(d); L.splice(i, 1); } else b3dropPose(d); }
  for (let i = G.length - 1; i >= 0; i--){
    const q = G[i], o = q.obj, c = o.userData.c || [0, 0]; q.t = Math.min(1, q.t + dt / 0.34);
    const s = Math.max(0.01, 1 - q.t * q.t * q.t); o.scale.setScalar(s); o.position.set(c[0] * (1 - s), (o.userData.y || 0) * (1 - s) + 0.5 * q.t * q.t, c[1] * (1 - s));
    if (q.t >= 1){ if (o.parent) o.parent.remove(o); b3disposeObject(o); G.splice(i, 1); }
  }
}
/* soft food gives when it lands: wide and low, then back, dying away quickly */
const B3_FALL = 0.40;
function b3squish(m, s, t, amp){ const q = amp * Math.exp(-7.5 * t) * Math.cos(15 * t); m.scale.set(s * (1 + q * 0.5), s * (1 - q), s * (1 + q * 0.5)); }
function b3popsUpdate(dt){
  if (!b3 || !b3.pops || !b3.pops.length) return;
  const d = dt || 0.016;
  const list = b3.pops;
  for (let i = list.length - 1; i >= 0; i--){
    const p = list[i], m = p.mesh, a = p.anim;
    if (!m || !a){ list.splice(i, 1); continue; }
    if (a.mode === "drop"){
      a.t += d; if (a.t <= 0) continue;
      const T = B3_FALL, to = a.toPos, hit = a.t - T;
      m.visible = true; m.position.set(to.x, to.y + (hit < 0 ? 1.45 * (1 - (a.t / T) * (a.t / T)) : 0), to.z);
      if (a.cup){   /* let go over the middle of the cup, it lands, tips over and rolls to where it fits */
        const r = hit < 0 ? 1 : 1 - B3_EASE.outCubic(Math.min(1, hit / 0.34)), far = Math.hypot(to.x, to.z); m.position.x = to.x * (1 - 0.8 * r); m.position.z = to.z * (1 - 0.8 * r); m.position.y += 0.20 * far * r; m.rotation.z = a.rz + 1.5 * to.x * r;
        if (hit >= 0 && !a.hit) b3.clink = { t:0 };
      }
      if (hit < 0){ m.scale.set(a.toScale * 0.97, a.toScale * 1.05, a.toScale * 0.97); continue; }
      if (!a.hit){ a.hit = true; b3.slots.forEach(s => { if (s && s !== p && s.mesh && !s.anim && !s.leaving){ s.anim = { mode:"jolt", t:0, toScale:s.targetScale }; b3trackPop(s); } }); }
      b3squish(m, a.toScale, hit, 0.17); if (hit > 0.62){ m.scale.setScalar(a.toScale); m.position.copy(to); p.anim = null; list.splice(list.indexOf(p), 1); }
      continue;
    }
    if (a.mode === "jolt"){ a.t += d; b3squish(m, a.toScale, a.t, 0.045); if (a.t > 0.5){ m.scale.setScalar(a.toScale); p.anim = null; list.splice(i, 1); } continue; }
    a.t = Math.min(1, a.t + d / a.dur);
    const t = a.t;
    if (a.mode === "out"){
      /* lifted away */
      const k = 1 - t * t * t;
      m.scale.setScalar(Math.max(0.01, a.fromScale * k)); m.position.y = a.y + 0.55 * t * t;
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
/* the stage backdrop, as studio.css draws it */
const B3_LOOK = { floor:0x6f645c, back:[[0, "#5e5048"], [0.5, "#3b302b"], [1, "#1e1613"]] };
function b3isPhone(){ return !!(window.matchMedia && matchMedia("(max-width:899px)").matches); }
function b3look(){ return B3_LOOK; }
/* finish everything that is still pouring, falling or landing */
function b3settle(){
  (b3.pours || []).forEach(p => { if (p.top){ if (p.m.parent) p.m.parent.remove(p.m); } else if (p.grow){ p.m.visible = true; p.m.scale.copy(p.grow); } else p.m.geometry.setDrawRange(0, Infinity); }); b3.pours = [];
  if (b3.lift && b3.lift.t < 1) b3liftEnd(); b3fillEnd(); if (b3.clink){ b3.clink = null; b3.root.rotation.set(0, 0, 0); }
  b3dropsEnd(); (b3.gone || []).forEach(q => { if (q.obj.parent) q.obj.parent.remove(q.obj); b3disposeObject(q.obj); }); b3.gone = [];
  (b3.pops || []).forEach(s => { if (!s.mesh) return; if (s.leaving){ b3stripDrizzle(s.mesh); if (s.mesh.parent) s.mesh.parent.remove(s.mesh); } else { s.mesh.visible = true; s.mesh.position.set(s.sp[0], s.sp[1], s.sp[2]); s.mesh.scale.setScalar(s.targetScale); if (s.anim && s.anim.rz !== undefined) s.mesh.rotation.z = s.anim.rz; } s.anim = null; }); b3.pops = [];
}
function b3photo(){
  if (!b3 || !window.THREE) return;
  const THREE = window.THREE;
  try{
    b3select(null); if (b3.lift && b3.lift.t < 1) b3liftEnd(); if (b3stkBusy()) b3stkRest(); if (b3prepBusy()) b3prepRest(); b3settle();
    /* shoot at the card's own shape so a tall desktop stage is never cropped */
    const src = document.createElement("canvas"); src.width = 1458; src.height = 1029;
    const keepDist = b3.camCur.dist, keepBase = b3.baseDist, keepAspect = b3.cam.aspect;
    b3.renderer.setPixelRatio(1); b3.renderer.setSize(src.width, src.height, false);
    b3.cam.aspect = src.width / src.height; b3.cam.updateProjectionMatrix();
    b3.shooting = true; try{ b3fit(true); } finally { b3.shooting = false; }
    b3.fx.visible = false;   /* no half-faded Serve sparkles on the card */
    b3.renderer.shadowMap.needsUpdate = true;
    b3.renderer.render(b3.scene, b3.cam);
    b3.fx.visible = true;
    src.getContext("2d").drawImage(b3.renderer.domElement, 0, 0);
    b3.cam.aspect = keepAspect; b3.baseDist = keepBase; b3.camCur.dist = keepDist;
    b3resize(); b3.renderer.render(b3.scene, b3.cam);
    const W = 1080, H = 1380;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#fff8ee"); bg.addColorStop(0.55, "#fdeedb"); bg.addColorStop(1, "#f1dcc2");
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(255,176,32,.16)"; x.beginPath(); x.arc(980, 60, 260, 0, 7); x.fill();
    x.fillStyle = "rgba(199,123,50,.12)"; x.beginPath(); x.arc(40, 1330, 300, 0, 7); x.fill();

    x.fillStyle = "#3d2118"; x.font = "900 72px 'Anek Latin', 'Segoe UI', Arial, sans-serif"; x.fillText("MANGO'S", 64, 118);
    x.fillStyle = "#b0662a"; x.font = "800 25px 'Anek Latin', 'Segoe UI', Arial, sans-serif";
    x.fillText("3D DESSERT STUDIO  \u00b7  BUILD YOUR OWN", 66, 158);
    x.fillStyle = "#713b20"; b3roundRect(x, W - 278, 66, 214, 58, 29); x.fill();
    x.fillStyle = "#ffb52e"; x.font = "900 23px 'Anek Latin', 'Segoe UI', Arial, sans-serif"; x.textAlign = "center";
    x.fillText("LIVE 3D", W - 171, 103); x.textAlign = "left";

    const panelX = 54, panelY = 198, panelW = W - 108, panelH = 686;
    x.save(); b3roundRect(x, panelX, panelY, panelW, panelH, 44); x.clip();
    const pg = x.createRadialGradient(W / 2, panelY + panelH * 0.46, 40, W / 2, panelY + panelH * 0.5, panelW * 0.72);
    b3look().back.forEach(q => pg.addColorStop(q[0], q[1])); x.fillStyle = pg; x.fillRect(panelX, panelY, panelW, panelH);
    const sw = src.width, sh = src.height;
    const scale = Math.max(panelW / sw, panelH / sh);
    const dw = sw * scale, dh = sh * scale;
    x.drawImage(src, panelX + (panelW - dw) / 2, panelY + (panelH - dh) / 2, dw, dh);
    x.restore();
    x.strokeStyle = "rgba(160,124,78,.28)"; x.lineWidth = 4; b3roundRect(x, panelX, panelY, panelW, panelH, 44); x.stroke();

    const title = buildCartTitle();
    x.fillStyle = "#3d2118"; x.font = "900 46px 'Anek Latin', 'Segoe UI', Arial, sans-serif";
    x.fillText(title, 66, 962);
    x.fillStyle = "#7a5a46"; x.font = "750 25px 'Anek Latin', 'Segoe UI', Arial, sans-serif";
    let yEnd = b3wrapText(x, buildShortLine(), 66, 1008, W - 132, 36, 4);

    const lineY = Math.max(yEnd + 18, 1130);
    x.strokeStyle = "rgba(160,124,78,.28)"; x.lineWidth = 3; x.setLineDash([10, 10]);
    x.beginPath(); x.moveTo(64, lineY); x.lineTo(W - 64, lineY); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#b0662a"; x.font = "900 22px 'Anek Latin', 'Segoe UI', Arial, sans-serif"; x.fillText("YOUR TOTAL", 66, lineY + 55);
    x.fillStyle = "#3d2118"; x.font = "900 58px 'Anek Latin', 'Segoe UI', Arial, sans-serif"; x.fillText(b3totalText(), 64, lineY + 118);
    x.fillStyle = "#8a765c"; x.font = "700 22px 'Anek Latin', 'Segoe UI', Arial, sans-serif"; x.textAlign = "right";
    x.fillText(buildUnpriced().length ? "Includes 5% GST. Unpriced extras confirmed at the counter." : "Includes 5% GST.", W - 64, lineY + 110); x.textAlign = "left";

    x.fillStyle = "#3d2118"; x.font = "900 24px 'Anek Latin', 'Segoe UI', Arial, sans-serif";
    x.fillText("MANGO'S \u00b7 Ice creams, waffles & shakes", 66, H - 62);
    x.fillStyle = "#8a765c"; x.font = "650 21px 'Anek Latin', 'Segoe UI', Arial, sans-serif";
    const d = new Date();
    x.fillText("Nagawara, Bengaluru  \u00b7  " + d.toLocaleDateString(undefined, { day:"numeric", month:"short", year:"numeric" }), 66, H - 28);

    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url; a.download = "mangos-" + B.kind + "-build.png";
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
  /* a new visit opens with a plain dessert on the Base step; what was left from last time is one Undo away.
     Reloading the page in the same visit carries on where it was. */
  let left = null;
  try{ if (!shared && !sessionStorage.getItem("mg_visit")){ const q = b3snapshot(), clean = b3normalise({ kind:q.kind }); if (JSON.stringify(q) !== JSON.stringify(clean)) left = q; Object.assign(B, clean); B.step = "base"; } sessionStorage.setItem("mg_visit", "1"); }catch(e){}
  if (!BUILD_BASES[B.kind]) B.kind = "waffle";
  if (!B.base || !BUILD_BASES[B.kind].includes(B.base)) B.base = BUILD_BASES[B.kind][0];
  B.step = b3stepValid(B.step);
  b3history = left ? [left] : []; b3future = []; b3lastAction = null;
  b3saveDraft();
  if (left) setTimeout(() => toast("Fresh start \u00b7 Undo brings back your last build"), 900);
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
  if (b3swapAt >= 0) b3swapEnd();
  B.step = next;
  b3saveDraft();
  paintBuild();
  if (b3 && b3.root && b3isPrep() && !b3.fillOn && next !== "base") b3build();   /* moving on means the first choice is taken */
  if (next === "review" && (B.scoops.length || B.sauce || B.toppings.length || B.layers > 1 || b3isPrep() && b3 && b3.fillOn)) b3present(); else if (b3) b3.show = null;
  const btn = document.querySelector('#v-build [data-step="' + next + '"]');
  if (btn){ try{ btn.focus({ preventScroll:true }); }catch(e){} }
}

function b3onClick(e){
  const el = e.target && e.target.closest ? e.target.closest("button") : null;
  if (!el || !$("v-build").contains(el)) return;
  const d = el.dataset;
  if (!el.closest(".b3car")) b3carFlush();

  if (d.step){ b3setStep(d.step); return; }
  if (d.tab){ b3tabShow(d.tab); return; }
  if (d.jump !== undefined || d.turn){ b3carButton(el); return; }
  if (el.id === "b3add"){ addCustomToCart(); return; }
  if (d.view !== undefined){ const v = b3cycleView(+d.view); if (v) toast(v.label); return; }
  if (d.b3action){ b3handleAction(d.b3action); return; }

  if (d.kind !== undefined){
    const kind = d.kind;
    if (!BUILD_BASES[kind] || kind === B.kind) return;
    /* these always open plain, on their Base step, ready to be made */
    const fresh = b3plainStart(kind), had = B.scoops.length + B.toppings.length + B.extras.length + (B.sauce ? 1 : 0) > 0, hadScoops = B.scoops.length > 0;
    const label = (B3_KINDS[kind] && B3_KINDS[kind].label) || kind;
    const serves = b3serveFor(kind);
    b3mutate(() => {
      const next = b3normalise(Object.assign({}, b3snapshot(), {
        kind, base: BUILD_BASES[kind][0], scoops: [], extras: [], prefs: [], place: null,
        serve: serves.length ? serves[0] : ""
      }, fresh ? { sauce:"", toppings:[], qty:{}, size:"Full", shape:"Classic", layers:1, pour:"Classic", drips:true } : {}));
      Object.assign(B, next);
    }, { full:true, step:fresh ? "base" : undefined, toastMsg: "Switched to " + label + (fresh && had ? " \u00b7 Undo brings the last one back" : !fresh && hadScoops ? " \u00b7 scoops cleared" : ""),
         focusSel: b3sel("data-kind", kind) });
    return;
  }
  if (d.base !== undefined){
    const n = d.base; if (!BUILD_BASES[B.kind].includes(n)) return;
    if (n === B.base){ if (b3 && !b3.fillOn && b3plainStart(B.kind)){ b3.tasted = true; b3build(); toast(n + " selected"); } return; }
    b3mutate(() => { B.base = n; }, { toastMsg: n + " selected", focusSel: b3sel("data-base", n) });
    return;
  }
  if (d.shape !== undefined){
    const n = d.shape; if (B.kind !== "waffle" || !B3_SHAPE_NAMES.includes(n) || n === B.shape) return;
    b3mutate(() => { B.shape = n; B.place = { s:[], t:{} }; }, { toastMsg: /batter/.test(n) ? n : n + " waffle", focusSel: b3sel("data-shape", n) });   /* old positions belong to the old outline */
    return;
  }
  if (d.layers !== undefined){
    const n = +d.layers; if (B.kind !== "waffle" || !(n >= 1 && n <= B3_MAX_LAYERS) || n === B.layers) return;
    b3mutate(() => { B.layers = n; }, { toastMsg: ["", "Single waffle", "Double layer", "Triple layer"][n], focusSel: b3sel("data-layers", n) });
    return;
  }
  if (d.combo !== undefined){
    const c = b3combos()[+d.combo]; if (!c) return; const st = b3comboState(c); if (b3isBuild(st)) return;
    b3mutate(() => { Object.assign(B, st); }, { toastMsg: c.name + " \u2014 make it yours", focusSel: b3sel("data-combo", d.combo) });
    return;
  }
  if (d.topMore !== undefined || d.topLess !== undefined){
    const more = d.topMore !== undefined, n = more ? d.topMore : d.topLess, c = b3qty(n); if (!B.toppings.includes(n)) return;
    if (more && c >= B3_MAX_QTY){ toast(B3_MAX_QTY + " portions is the most that fits"); return; }
    b3mutate(() => { if (!more && c === 1) B.toppings.splice(B.toppings.indexOf(n), 1); else B.qty[n] = c + (more ? 1 : -1); },
      { toastMsg: !more && c === 1 ? n + " removed" : n + " \u00d7 " + (c + (more ? 1 : -1)) });
    return;
  }
  if (d.size !== undefined){
    const n = d.size; if (!b3sizesFor(B.kind).includes(n) || n === B.size) return;
    b3mutate(() => { B.size = n; }, { toastMsg: b3sizeName(B.kind, n) + " selected", focusSel: b3sel("data-size", n) });
    return;
  }
  if (d.serve !== undefined){
    const n = d.serve; if (!b3serveFor(B.kind).includes(n) || n === B.serve) return;
    b3mutate(() => { B.serve = n; }, { toastMsg: b3serveToast(B.kind, n), focusSel: b3sel("data-serve", n) });
    return;
  }
  if (d.extra !== undefined){
    const n = d.extra; if (!(B3_EXTRAS[B.kind] || []).includes(n)) return;
    const adding = !B.extras.includes(n);
    b3mutate(() => {
      const j = B.extras.indexOf(n);
      if (j >= 0) B.extras.splice(j, 1); else B.extras.push(n);
    }, { toastMsg: adding ? n + " added" : n + " removed", focusSel: b3sel("data-extra", n) });
    return;
  }
  if (d.pref !== undefined){
    const n = d.pref; if (!b3prefsFor(B.kind).includes(n)) return;
    const adding = !B.prefs.includes(n);
    b3mutate(() => {
      const j = B.prefs.indexOf(n);
      if (j >= 0) B.prefs.splice(j, 1); else B.prefs.push(n);
    }, { toastMsg: adding ? n + " noted" : n + " removed", focusSel: b3sel("data-pref", n) });
    return;
  }
  if (d.scoopAdd !== undefined){
    const n = d.scoopAdd; if (!b3hasScoops(B.kind) || !b3scoopOk(B.kind, n)) return;
    if (b3swapAt >= 0 && B.scoops[b3swapAt]){   /* the scoop chosen in 3D takes the new flavour, in place */
      const i = b3swapAt, was = B.scoops[i]; b3swapEnd(); if (was === n) return;
      if (b3 && b3.sel) b3.sel = null;
      b3mutate(() => { B.scoops[i] = n; }, { toastMsg: was + " is now " + n }); return;
    }
    if (B.scoops.length >= 3){ toast("Three scoops is the most that fits"); return; }
    b3mutate(() => { B.scoops.push(n); }, { toastMsg: n + " scoop added" });
    return;
  }
  if (d.scoopRemove !== undefined){
    const n = d.scoopRemove, idx = B.scoops.lastIndexOf(n);
    if (idx < 0) return;
    b3mutate(() => { const j = B.scoops.lastIndexOf(n); if (j >= 0) b3cutScoop(j); }, { toastMsg: n + " scoop removed" });
    return;
  }
  if (d.scoopSlot !== undefined){
    const idx = parseInt(d.scoopSlot, 10);
    if (!(idx >= 0 && idx < B.scoops.length)) return;
    const n = B.scoops[idx];
    b3mutate(() => { b3cutScoop(idx); }, { toastMsg: n + " scoop removed" });
    return;
  }
  if (d.sauce !== undefined){
    const n = d.sauce;
    if (n && !b3saucesFor(B.kind).some(x => x[0] === n)) return;
    const next = B.sauce === n ? "" : n;
    if (next === B.sauce) return;
    b3mutate(() => { B.sauce = next; }, {
      toastMsg: next ? (B.kind === "fries" ? next + " dip added" : b3sauceLabel(next) + " added") : (B.kind === "fries" ? "No dip" : "No sauce"),
      focusSel: b3sel("data-sauce", next) });
    return;
  }
  if (d.pour !== undefined){
    const n = d.pour; if (!B3_POURS.includes(n) || n === B.pour) return;
    b3mutate(() => { B.pour = n; }, { toastMsg: n + " pour", focusSel: b3sel("data-pour", n) });
    return;
  }
  if (d.drips !== undefined){
    b3mutate(() => { B.drips = B.drips === false; }, { toastMsg: B.drips === false ? "Drips on" : "No drips", focusSel: "#v-build [data-drips]" });
    return;
  }
  if (d.topping !== undefined){
    const n = d.topping; if (!b3toppingsFor(B.kind).includes(n)) return;
    const i = B.toppings.indexOf(n);
    const adding = i < 0;
    b3mutate(() => {
      const j = B.toppings.indexOf(n);
      if (j >= 0) B.toppings.splice(j, 1); else B.toppings.push(n);
    }, { toastMsg: adding ? n + " added" : n + " removed", focusSel: b3sel("data-topping", n) });
    return;
  }
}

/* changing the flavour of a scoop that is already on the plate */
let b3swapAt = -1;
function b3swapStart(){ const s = b3 && b3.sel; if (!s || s.type !== "scoop") return; b3setStep("scoops"); b3swapAt = s.i; $("v-build").classList.add("b3-swap"); b3carTo("scoops", b3scoopFlavors(B.kind).findIndex(x => x[0] === B.scoops[s.i])); toast("Pick the new flavour for this scoop"); }
function b3swapEnd(){ b3swapAt = -1; const v = $("v-build"); if (v) v.classList.remove("b3-swap"); }
/* the dish over the whole screen, and back */
function b3expand(on){
  const v = $("v-build"); if (!v) return; const full = v.classList.toggle("b3-full", on), btn = v.querySelector('[data-b3action="expand"]');
  if (btn){ btn.innerHTML = full ? B3_ICON.shrink : B3_ICON.expand; btn.title = full ? "Back to the choices" : "Full view"; btn.setAttribute("aria-label", btn.title); btn.setAttribute("aria-pressed", String(full)); }
}
function b3handleAction(kind){
  if (kind === "sel-swap"){ b3swapStart(); return; }
  if (kind === "undo"){ b3undo(); return; }
  if (kind === "redo"){ b3redo(); return; }
  if (kind === "spin"){
    if (!b3) return;
    b3.autoSpin = !b3.autoSpin;
    b3syncTools();
    toast(b3.autoSpin ? "Auto-spin on" : "Auto-spin paused");
    return;
  }
  if (kind === "expand"){ b3expand(); return; }
  if (kind === "serve"){ b3serve(); return; }
  if (kind === "view"){ const v = b3cycleView(); if (v) toast("Camera angle " + ((b3.viewIdx || 0) + 1) + " of 3 \u00b7 " + v.label); return; }
  if (kind === "reset"){ b3resetAsk(); return; }
  if (kind === "photo"){ b3photo(); return; }
  if (kind === "sel-remove"){ b3removeSel(); return; }
  if (kind === "sel-home"){ b3homeSel(); return; }
  if (kind === "sel-done"){ b3select(null); return; }
  if (kind === "surprise"){ b3surprise(); return; }
  if (kind === "save"){ b3saveCurrent(); return; }
  if (kind === "share"){ b3shareCurrent(); return; }
  if (kind === "clearall"){ b3clearAll(); return; }
}

function b3surprise(){
  const kind = B.kind;
  const bases = BUILD_BASES[kind];
  const base = bases[Math.floor(Math.random() * bases.length)];
  const scoops = [];
  if (b3hasScoops(kind)){
    const flavors = b3scoopFlavors(kind);
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) scoops.push(flavors[Math.floor(Math.random() * flavors.length)][0]);
  }
  const sauces = b3saucesFor(kind);
  const sauce = Math.random() < 0.76 ? sauces[Math.floor(Math.random() * sauces.length)][0] : "";
  const extraPool = B3_EXTRAS[kind] || [];
  const extras = extraPool.filter(() => Math.random() < 0.40).slice(0, 3);
  const pool = b3toppingsFor(kind).filter(n => B3_KIND_TOPPINGS[kind] ? true : extraOn(n));
  for (let i = pool.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const toppings = pool.slice(0, 1 + Math.floor(Math.random() * 3));
  const serves = b3serveFor(kind);
  const serve = serves.length ? serves[Math.floor(Math.random() * serves.length)] : "";
  const prefs = b3prefsFor(kind).filter(() => Math.random() < 0.30);
  const sizes = b3sizesFor(kind), size = sizes.length && Math.random() < 0.3 ? sizes[Math.floor(Math.random() * sizes.length)] : "Full";
  const shape = kind === "waffle" ? B3_SHAPE_NAMES[Math.floor(Math.random() * B3_SHAPE_NAMES.length)] : "Classic", layers = kind === "waffle" ? 1 + Math.floor(Math.random() * B3_MAX_LAYERS) : 1;
  b3mutate(() => {
    B.base = base; B.scoops = scoops; B.sauce = sauce; B.toppings = toppings; B.size = size;
    B.extras = extras; B.serve = serve; B.prefs = prefs; B.shape = shape; B.layers = layers; B.qty = {}; B.place = { s:[], t:{} }; B.pour = B3_POURS[Math.floor(Math.random() * B3_POURS.length)];
  }, { step:"review", toastMsg:"Surprise! A fresh build just for you" });
}

/* Reset puts the dish back to how it started: the flavour that was chosen, on its waffle, bread or in its cup,
   and nothing else. Glasses and baskets are empty again. The camera goes home too. */
function b3resetState(){
  const same = { kind:B.kind, base:B.base }; if (B.kind === "waffle") same.shape = B.shape; if (B.kind === "sundae" || B.kind === "sandwich") same.serve = B.serve; return b3normalise(same);
}
function b3choices(){ return B.scoops.length + B.toppings.length + B.extras.length + B.prefs.length + (B.sauce ? 1 : 0) + (B.layers > 1 ? 1 : 0) + (B.size !== "Full" ? 1 : 0); }
function b3resetAsk(){
  if (B.step !== "review" && b3choices() < 3){ b3resetDish(); return; }   /* little to lose, and Undo brings it back */
  const n = B3_KINDS[B.kind].noun;
  openSheet("Start this " + esc(n) + " again?", '<p style="margin:4px 2px 0">Everything you added to it will be cleared: <b>' + esc(buildShortLine()) + '</b>. Your cart is not touched.</p>',
    '<button class="btn mango" id="b3resetYes">Reset the ' + esc(n) + '</button><button class="btn ghost" id="b3resetNo" style="margin-top:9px">Keep it</button>');
  $("b3resetYes").onclick = () => { closeSheet(); b3resetDish(); }; $("b3resetNo").onclick = closeSheet; $("b3resetNo").focus({ preventScroll:true });
}
function b3resetDish(){
  const to = b3resetState(), was = JSON.stringify(b3normalise(b3snapshot())); if (b3) b3resetView();
  if (JSON.stringify(to) === was && !(b3 && b3.fillOn && b3plainStart(B.kind))){ if (B.step !== "base") b3setStep("base"); toast("Back at the start"); return; }
  if (b3){ b3.bare = B.kind + B.base; b3.tasted = false; b3.fillOn = false; b3.state = Object.assign({}, b3.state, { kind:"" }); }   /* a clean one is put on the table */
  b3mutate(() => { Object.assign(B, to); }, { step:"base", full:true, toastMsg:"Back to the start \u00b7 Undo brings it back" });
}

function b3clearAll(){
  const first = BUILD_BASES[B.kind][0];
  const serves = b3serveFor(B.kind);
  const firstServe = serves.length ? serves[0] : "";
  const plain = B.base === first && !B.scoops.length && !B.sauce && !B.toppings.length && B.size === "Full" && B.shape === "Classic" && B.layers === 1 &&
    !(B.extras || []).length && !(B.prefs || []).length && (B.serve || "") === firstServe;
  if (plain){
    toast("Already a plain base \u2014 go ahead and build"); return;
  }
  if (b3) b3.state = Object.assign({}, b3.state, { kind:"" });   /* a whole new one is put on the table */
  b3mutate(() => {
    B.base = first; B.scoops = []; B.sauce = ""; B.toppings = []; B.size = "Full";
    B.extras = []; B.prefs = []; B.serve = firstServe; B.place = { s:[], t:{} }; B.pour = "Classic"; B.drips = true; B.shape = "Classic"; B.layers = 1; B.qty = {};
  }, { step:"base", full:true, toastMsg:"Started over with a plain base", focusSel: b3sel("data-base", first) });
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
    title:((B3_KINDS[B.kind] && B3_KINDS[B.kind].save) || "Build") + " \u00b7 " + (b3baseShort(B.base) || "Custom"),
    summary:buildShortLine(), price:buildPrice(), state:b3snapshot(), ts:Date.now()
  };
  list.unshift(item); b3writeSaved(list);
  paintBuild(); paintWish();
  toast("Build saved on this device");
}
function b3loadSaved(id){
  const s = b3savedBuilds().find(x => x.id === id);
  if (!s){ toast("Saved build not found"); return; }
  const n = b3normalise(s.state);
  b3mutate(() => { Object.assign(B, n); }, { step:"review", toastMsg:"Saved build loaded" });
}
function b3deleteSaved(id){
  const list = b3savedBuilds().filter(x => x.id !== id);
  b3writeSaved(list);
  paintBuild(); paintWish();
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
  if (/input|textarea|select/.test(tag) || document.querySelector(".sheet.on,.drawer.on")) return;
  const key = String(e.key || "").toLowerCase();
  if ((e.ctrlKey || e.metaKey) && key === "z"){
    e.preventDefault();
    if (e.shiftKey) b3redo(); else b3undo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && key === "y"){ e.preventDefault(); b3redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (key === " " && tag === "button") return;
  if (b3 && b3.sel && key === "escape"){ b3select(null); return; }
  if (key === "escape" && build.classList.contains("b3-full")){ b3expand(false); return; }
  if (b3 && b3.sel && (key === "delete" || key === "backspace")){ e.preventDefault(); b3removeSel(); return; }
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
