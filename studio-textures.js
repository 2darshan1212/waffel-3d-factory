/* MANGO'S 3D studio textures & shared geometry helpers (generated from the original builder assets) */
/* ---------- studio helpers: environment, textures, geometry ---------- */
let b3envCache = null;
function b3env(THREE, renderer){
  if (b3envCache) return b3envCache;
  try{
    /* A tiny custom "cafe studio" rendered into a PMREM cube map: a big warm
       overhead softbox, a cool window panel, a warm bounce card and a thin rim
       strip. Real food photography lighting gives glossy sauces, glass and
       ceramic believable highlights instead of a flat neutral room. */
    const pm = new THREE.PMREMGenerator(renderer);
    const env = new THREE.Scene();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(34, 24, 34),
      new THREE.MeshBasicMaterial({ color:0x33251a, side:THREE.BackSide }));
    env.add(shell);
    const panel = (w, h, r, g, b, x, y, z, look) => {
      const col = new THREE.Color(r, g, b);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color:col, side:THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(look ? look[0] : 0, look ? look[1] : 0, look ? look[2] : 0);
      env.add(m);
    };
    /* large softbox, high and slightly behind: the food photographer's key */
    panel(10, 7, 9.6, 8.9, 7.8, -4.5, 9.5, -3.5);
    /* narrow window strip on the left draws one clean line along anything wet */
    panel(2.2, 9, 5.6, 5.7, 5.8, -11, 4.5, 4);
    /* warm bounce card on the right opens the shadows */
    panel(7, 7, 1.9, 1.45, 0.95, 11, 3.4, 2);
    panel(9, 0.7, 5.2, 4.7, 4.0, 2, 6.2, -11);
    /* dim front fill, and warm light coming back up from the table */
    panel(8, 5, 0.95, 0.86, 0.76, 2, 3.6, 12);
    panel(16, 16, 0.55, 0.38, 0.25, 0, -7, 0, [0, 0, 0]);
    const rt = pm.fromScene(env, 0.035);
    pm.dispose();
    env.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    b3envCache = rt.texture;
    return b3envCache;
  }catch(err){ return null; }
}

/* ---------- photo textures ----------
   Licensed stock photographs, cropped tight to each material, with a normal map
   and a roughness map derived from the photo's own luminance at build time.
   They are embedded here so the app stays a single file with no build step. */
const B3IMG = {
  "scoop-n": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwQDAwQEBAQFBQQFBwsHBwYGBw4KCggLEA4RERAOEA8SFBoWEhMYEw8QFh8XGBsbHR0dERYgIh8cIhocHRz/2wBDAQUFBQcGBw0HBw0cEhASHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBz/wAARCAEAAQADASIAAhEBAxEB/8QAGQAAAwEBAQAAAAAAAAAAAAAAAAECAwQF/8QAKBAAAgICAgEEAwEAAwEAAAAAAAECESExAxJBEyJRYQQycYEUQqEj/8QAGQEBAQEBAQEAAAAAAAAAAAAAAAECAwUH/8QAHxEBAQEAAgMBAQEBAAAAAAAAAAERIUECEjFRYXET/9oADAMBAAIRAxEAPwD2Kl8j6SfkrC8gr34Ps2vPN1CNeSWiow7O2E2k0kQvwW9IicuuM2zZeyNvZFpe57Eq70I1wxt5bMvUcpZRTTm7egUS/Dj4aY0KitEZ+FQXQWH+BQh2FoLAB9cBGMnpFelJ+Saam6WivbWzRXxRzGzGfLxS+mJyz8J51oTZKnetFJlxYEvLH2rwLYUFPtgFJLaJaDPwCyL9ReEQouUwUHLSNo8b4l9jcOPimlFLBhJOcvhCnyO6Ttijd5EmcnlL0uKr7NoSjpxMrde0dSjF3tkvJ4yXinySjJ0iFXwSkOy4xilx1tik1pE5vLArSm6WB8fFuUiuPj7O2Pmmv1RneotvDOb7y+kTQ7AqCgtILpYQ4xthSQN2DqwoASHYmNRsA3o0hxpbJtQX2UpdU29kpJrVy6r4MXzZxszk5cj+gXtE8cTByc3K00ngiHApZlsphZqcTgs52K6JYQJLViT+Su0UtEJpUl9gHbqrSEpWBSpZYJ938InY9LAXNaPk6YiZuTm8kpsrsMwxSUFtE9YvTJbsSpaGJn4p9oaDs2vcwUq3kHKMgqO9ukFtseNJDjC2Up02NLIOkb8PFfulozbgcv8A58f2zkzKRt+RyKTpaRnGfTNWx4/E8rt4Ciwpk9pTy8Id0aIf0ipPrGl5JjllNZIdJUQseAS7MEVCHbL0E+RR0Lk5Oq6xMoQcnbEndXGkE5Psym7Y2HmkTV+I0SypEljIAAKoL9sVbEkTL3EB+7+i/TSWxQi/8G2KE0qwKxDirZQJWIck7DrWWFlIEkDf0NRbQT4TwJRsfVeRuSWEgoS+i1JQVslp1kSj2e8ESNOPjcpGvPy9I9EU5w4Y/ZxcnJ3bZmT2um8JbbdlLOyUikjpUWpJLQnkQZbMli44RnJynJ5wW26oUY1sT9UlFmkVgFGlYXhjdIzatlxwEaoP8CS88n2t0OT6r7CP7YRMrcmRuxLEPYjTmCuosDiqyKsViK2TfZi2wIYtvFIjYZAKOrNKUFvJl3oTuTyM1JFOWRqN5bJjFtmkuNpW8Cnw4qG2xtRawSuqXyw6Tq3hEWwdQuMP6LNFVFZewxLnCHc3nRTaiqJc70TeS40mcnN5Eol1kC6pJFaAMhAneKBJylSRSkoq2EeWXhURcVKPVIUINvJSin7pTVhPkhxrErZGdyp5Gk6slf8AhMU5tvZoopui/FnFNSS0hpObrwJwUdE9mtbIeXjvxs4xh/TCTtilNt52CEmLyBDbVAo3o0yEvljbsXR+QSIsAbCh6CjQADYQUgokuK+wLgqyZTnLknT0aTdRI4Y22yT9W88NvbCN1kwnyuT2OdyZKikWQp9sCtsW8hllDDYJVtjVy0A3XgX8ALIgoLoMgAAA0nJ4ChwjGPZvJhGNytnVzcU+qVYFw/jvAnlk08vLaFbSSwgcUnSeTbkjjrHZzPhfE7lK2yS6zbPY/wD0mTGnQmyxulFZsp2VBRptkt3ovZ8Kh9nFYEAQdpS3oYrLglJ5JUkPoquyWqHLOEToFMSVhgG/gClEeF5M2wjxyn/AsEpd5UtG1pKvAo8Sj4I5JK6RPpwHOKJqU9LBcOKKXaeEZz/Icn1gqijU/iUKL0N/RUNXJ4LU+LzZLTlmlZcm1hYNYz4EssHyfjrbM7/E2/jKfGoYuyNGatvLLN4vPYHY9DST2QKKTkdUZcfCrZlHpBWzm5JPkeNEz2XJ205fypc06jhGvrenCls5Y8aT+y5Jt0tFyfCeMnJcnO3rfyTBO7k7Dp8jV3hGuOiyVeGJoaVbDf8ACHWBJNUKmaQiS6smlvETUpfSG4tA22LLZUNUNySQq+xxh2kRYcVUWyUaTTWDO6E5KNBYNgk2EVCHeWdGk+eHGusVkzlLqqMWk2M36uRc+eUlgrih1i5zJ44K7eh8vL3aiv1Rf5FztHJOXNL4iOMKwPCQWwyrrbyDSQ435Cldsi1m4J+CfQTds2F/hdq+1TQ0AN+CMmUusVbIyKVsYsE5ynj/AKi7KOhq0ioxvapFChBzdjcav3FSnGKqJi53rZJtFuljFlRi0jOHEl7pPJbklpi/xJFSaTpoTkqM83bKUU9jFkDnSwQlLyjT2rFZG5pOqAgBymhLJUCRtGHSNvYuONZaFJub+jN5X5yiUm38lR41uQm1DTyS239lRVwT1Ynyyk8KkJRY+vgcBDSstR+cDXHemNNRTf8ABKGbNo8Um68E8vJHjdeSb1D24QojUckKfbwVktLO1ykoohSvwS1krLGNYLDtQKKQBkqCqGxWAJMGDbBACbWtg1KW8Fd1FYWRdn5Cp6J+R9Ugc/CQknJlDeRKBvD8eTy3RpXFxLLtmfb8TXMuOT8A4yNpflrxFUT68XvY2/ie3l+M1HrtBGHeRUppi79Y4Ly1LprjjHLyP2mXqP8ArLhH/tLAz9TL2uUsUtGUpPwEp2RYkU6GJWNFAk/Gy1D01beSlXHG3sybc3ZPoeXtgm1oYsg0nz8qVJmUVKUrZtQKi7nwuVUYIGs4FbHHLIZ0SjkqXwO1Yu2cIJ43pLsVMbbsLYAAsLQaABhYAAJWA4xUnQFQjBvJb5Ycf6rI5Rjxw3lnK1bsknscLn+ROd5MXb2X/Ao1OGtZpMfVmiV6RceJsum4xSaLy0dC4aRL40jPtKntNTFx4o29mc+VzK9NydtD9CcspDjs2MvJWSvScdoGmXU2JNYQpWx8PC5uzonGHHH3v/DF8ul1wyucs6KS/wASNH+bxJ0uMh88OV4VGufxieV7hC2aKEWt0KSh4lkmrahghuLQFWXSZcIYuyUXKShG5EaiHaETGb5H9FLBpm6aT+B0JydBbItHjCEWmiQUN/QaCwCCxp0ITCs+XkcpV4COS+qbLXGi7MLZuoKSSyx0rpFJR3NktDjK/wBYjlyuC9zS+iZ/kwiqgjCKi32m7+iTx3mmHL8jkm/bhBF8jzJ4Dum8aH7pYRsn+K9dpUkV/wAjk8MS462OqRjhci489/ujRc3FJ5jg5evbbomTV9Yj1jH/AD8XdP8AKhxwrjWTg5OSXI7bCTp9Vdgol8fGeLVmFGC/0r01ZSwNYyy2pLYU7qiVxReWy3nImrwngatpxSX/AGBrOGJpLFgqWiJncVFWyOWXaVLSNv1h9kRSStkl7N6OMFGFmbyU5d3SZO2ai1dJ0JyfgppKOCKZCm9AisCcl4B9mEGAsHgJA8+ASErGA7FbfkKABppA0msiugTT2DPwvTjLRS4bdUDlF4ihPnfHhbHPRz06IcPFBZ2N83DDCOJ8s5ZbwSmllq2T036t8OXY5xm70Zz5I1SMLk8vBcIXmi+sh64u4tZwiVypfpC/sOnbF4NO0eONRWgcM4uVNuNC29BLmfl4+AU7WqLyiqQYZKz/AAd/BAV8B0aWQuvAKUvgHI6pFqKjm8k2/IXQUTk3gifu9qdIbXbY4wSZfheT6KMAjx4thKXZrGERPklOorROTmtW8fRPZfBSi1EmgeSpRS0yUkhYbxodKvsMhutIP8GlWxL3PYWgBtUIAphQ3XyLf8CmkntjcUSDfwEDVYWwjxJu2Gn9jyA5QTwiPRzkuMfN5BcvV08jb0beifGm1kub6xpVQXGcruieRpLBF37pRXbeiZyt9Y6E3LrgiPHNI1h0uMY3bG5X4wSk9UVVechMLLGgr5Hgi6FOKxQ3OMnSwQ0mnQ4QrLHBkq3ElrIrbe8DusWE5JqtCcn5Kw/Ja9NbyxprJW9I34/x3+0sIfqxh+scmXJzye3gnN+HNXyyisIi7OeLfJK80dDWi5nC5xqY4wVSir2xUJ3ex9WzYMt+4G/CH3VbtiSQZhZvLHaBvIKPYq6E0x6Dql5JogpZHSXnIknWxKFu26QDwtbBukgpLQgCTtUhxjCKtsSSJku7+ig83ETk28lJVhB1vIa3Zyfbql8j9ZrCRPVv+A1gnDNkX6yXjJHbtkajFLOWH+UOEyEOgHYBdA22LYUFPSJBiLin1YaC2ilkJzGT7MSg3s61w4xkl8U26USexfOMo0sJGstI0h+NK7aFy4dIzstWWZYylV4ZLRKSWE7NFxXl4NfGYlxpXQmVyNKknhBBdmrYW/SVDuVawXNQWnbIbbCaVtlYoVCdMKdsVuwtIXZWA8fI7RPb6C7Kpt34C/8AAwO/ojNFpBspVsHNfAIXihRitsHO/Am8UFFr4AE6Q7bCFgaQrH/oCAfVeSlGLAirH1o09KlakXHi8yJ7RNYKNmsIfKNVxraeBWrq8IzfLVnlqb5M9VSQ+P8AJlBu6ZjzczftjhEKknkvrs5MnleY6Z/muWNHPPn9SVJYMJv4L4+N1bNTwkPSdN3OMNJGMpub26J6tvJcVRcwiets2jxJK3gUaTthycnZ0lgl28Nf1D9rwV3+iFvRTbvRUzTtt5B58C7DImYl1YYNYxj5ZahDw0TUvln1hX0HWjoUVttDuF5Hsvs5w2XzckbqKIp1kpLqqVCaV6JpjTaYXPwdX8Cqtl2gUU9samop0Ipxt4YdPsEsSBXWvIKNsurKmw7OjaPFHy0aLj415M3yh7Y5lOKe2avnX2zRrhXi2ZznCKxHI4vS7L0Sfd7aQ5csIIwc2/Bn1cnbRfX9SSNXyrklqgl11ZChSLjUc0X/ABPXOYI8V5eEKcrxHQPtPL18Aln6Cx//2Q==",
  "sauce-n": "data:image/jpeg;base64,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",
};
const B3TEX = {};
let b3texTimer = 0, b3texLoaded = 0, b3texTotal = 0;
function b3texInit(){
  if (b3texInit.done) return; b3texInit.done = true;
  const ks = Object.keys(B3IMG); b3texTotal = ks.length;
  ks.forEach(k => {
    const img = new Image();
    img.onload = img.onerror = () => {
      if (img.naturalWidth) B3TEX[k] = img;
      b3texLoaded++;
      clearTimeout(b3texTimer);
      b3texTimer = setTimeout(() => { if (b3 && b3.renderer) b3build(); }, 120);
    };
    img.src = B3IMG[k];
  });
}
const b3tCache = {};
function b3t(key, opt){
  const img = B3TEX[key];
  if (!img || !window.THREE) return null;
  const THREE = window.THREE;
  const ck = key + "|" + JSON.stringify(opt || {});
  if (b3tCache[ck]) return b3tCache[ck];
  const t = new THREE.Texture(img);
  if (opt && opt.srgb){
    if (THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
  }
  if (opt && opt.rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.rep, opt.rep); }
  t.needsUpdate = true; t.anisotropy = 4;
  b3tCache[ck] = t;
  return t;
}
/* fine churned crumb grain: tileable canvas bump so the scoops show frosty
   curd lumps and tiny frozen-crystal pores over the sculpted folds */

function b3vhash(ix, iy, iz, sd){
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + sd * 971) | 0;
  h = (h ^ (h >> 13)) * 1274126177 | 0;
  h = h ^ (h >> 16);
  return ((h & 0x7fffffff) / 0x7fffffff) * 2 - 1;
}
function b3vnoise(x, y, z, sd){
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const c000 = b3vhash(ix, iy, iz, sd), c100 = b3vhash(ix + 1, iy, iz, sd);
  const c010 = b3vhash(ix, iy + 1, iz, sd), c110 = b3vhash(ix + 1, iy + 1, iz, sd);
  const c001 = b3vhash(ix, iy, iz + 1, sd), c101 = b3vhash(ix + 1, iy, iz + 1, sd);
  const c011 = b3vhash(ix, iy + 1, iz + 1, sd), c111 = b3vhash(ix + 1, iy + 1, iz + 1, sd);
  const x00 = c000 + (c100 - c000) * ux, x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux, x11 = c011 + (c111 - c011) * ux;
  const y0 = x00 + (x10 - x00) * uy, y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

/* true when the browser draws 3D on the processor because there is no working graphics driver */
let b3liteIs = null;
function b3lite(){
  if (b3liteIs !== null) return b3liteIs;
  try{ const g = document.createElement("canvas").getContext("webgl"), e = g && g.getExtension("WEBGL_debug_renderer_info"); b3liteIs = !!g && /swiftshader|basic render|llvmpipe|softpipe|software/i.test(String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER))); const x = g && g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }catch(err){ b3liteIs = false; }
  return b3liteIs;
}

/* ---------- food surfaces ----------
   Fine relief for bread, patty, leaf, cheese and ice cream. Each surface is one small tile, worked out
   once: red and green hold its slope, blue its height, alpha a second mask. It is laid on from three
   sides in the food's own space, so there are no seams and no stretching at any size. */
const b3surfCache = {};
/* noise that repeats after `per` cells */
function b3tileNoise(x, y, per, sd){
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = a => ((a % per) + per) % per;
  const a = b3vhash(m(ix), m(iy), 3, sd), b = b3vhash(m(ix + 1), m(iy), 3, sd), c = b3vhash(m(ix), m(iy + 1), 3, sd), d = b3vhash(m(ix + 1), m(iy + 1), 3, sd);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}
/* distance to the nearest and second nearest of scattered points, also repeating */
function b3tileCell(x, y, per, sd, out){
  const ix = Math.floor(x), iy = Math.floor(y); let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++){
    const cx = ix + i, cy = iy + j, mx = ((cx % per) + per) % per, my = ((cy % per) + per) % per;
    const dx = cx + 0.5 + 0.46 * b3vhash(mx, my, 1, sd) - x, dy = cy + 0.5 + 0.46 * b3vhash(mx, my, 2, sd) - y, d = dx * dx + dy * dy;
    if (d < f1){ f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  out[0] = Math.sqrt(f1); out[1] = Math.sqrt(f2); return out;
}
const B3_SURF = {
  /* baked, egg-washed crust: skin drawn into faint wrinkles, a few burst blisters */
  crust:(x, y, o) => { const n = (k, s) => b3tileNoise(x * k, y * k, k, s), w = 1 - Math.abs(n(9, 1) + 0.5 * n(18, 2)); b3tileCell(x * 13, y * 13, 13, 5, o); const pit = b3smooth01(0.20, 0.05, o[0]);
    return [0.45 + 0.16 * n(6, 3) + 0.20 * w * w * w + 0.09 * n(34, 4) + 0.05 * n(64, 6) - 0.30 * pit, 0.5 + 0.5 * n(5, 7) + 0.3 * n(12, 8)]; },
  /* waffle crust: thin and crisp, full of pinprick steam holes, with toasted freckles */
  waffle:(x, y, o) => { const n = (k, s) => b3tileNoise(x * k, y * k, k, s); b3tileCell(x * 12, y * 12, 12, 63, o); const a = b3smooth01(0.24, 0.05, o[0]); b3tileCell(x * 30, y * 30, 30, 65, o); const b = b3smooth01(0.26, 0.06, o[0]);
    return [0.56 - 0.34 * a - 0.20 * b + 0.13 * n(8, 67) + 0.10 * n(22, 69) + 0.07 * n(60, 71), 0.42 + 0.50 * n(5, 73) + 0.42 * n(15, 75) + 0.3 * a]; },
  /* cut bread: open cells of many sizes with thin walls */
  crumb:(x, y, o) => { b3tileCell(x * 8, y * 8, 8, 11, o); const a = b3smooth01(0.42, 0.12, o[0]); b3tileCell(x * 19, y * 19, 19, 13, o); const b = b3smooth01(0.44, 0.10, o[0]); b3tileCell(x * 40, y * 40, 40, 17, o); const c = b3smooth01(0.42, 0.10, o[0]);
    const n = b3tileNoise(x * 30, y * 30, 30, 19); return [0.80 - 0.36 * a - 0.28 * b - 0.18 * c + 0.07 * n, Math.max(a, b * 0.8)]; },
  /* grilled patty: coarse grains pressed together, greasy in the hollows */
  patty:(x, y, o) => { b3tileCell(x * 9 + 0.35 * b3tileNoise(x * 9, y * 9, 9, 21), y * 9, 9, 23, o); const a = 1 - o[0]; b3tileCell(x * 22, y * 22, 22, 27, o); const b = 1 - o[0]; const n = b3tileNoise(x * 48, y * 48, 48, 29);
    return [0.02 + 0.50 * a * a + 0.42 * b * b + 0.07 * n, 0.5 + 0.6 * b3tileNoise(x * 4, y * 4, 4, 31) + 0.35 * b3tileNoise(x * 14, y * 14, 14, 33)]; },
  /* leaf: a net of veins with the skin puffed up between them */
  leaf:(x, y, o) => { b3tileCell(x * 7 + 0.3 * b3tileNoise(x * 7, y * 7, 7, 35), y * 7, 7, 37, o); const v = b3smooth01(0, 0.20, o[1] - o[0]); b3tileCell(x * 18, y * 18, 18, 39, o); const w = b3smooth01(0, 0.26, o[1] - o[0]);
    return [0.22 + 0.42 * v + 0.20 * w + 0.06 * b3tileNoise(x * 30, y * 30, 30, 41), 1 - v]; },
  /* ice cream: frozen crumbs, air holes and short drag marks */
  ice:(x, y, o) => { const n = (k, l, s) => b3tileNoise(x * k, y * l, Math.max(k, l), s); b3tileCell(x * 11, y * 11, 11, 43, o); const pit = b3smooth01(0.26, 0.05, o[0]); b3tileCell(x * 26, y * 26, 26, 45, o); const cr = 1 - o[0], pin = b3smooth01(0.16, 0.04, o[0]);
    return [0.40 + 0.13 * n(7, 7, 47) + 0.13 * n(16, 16, 49) + 0.16 * cr * cr + 0.10 * n(44, 44, 51) - 0.34 * pit - 0.14 * pin, 0.5 + 0.5 * n(6, 6, 53) + 0.4 * n(20, 20, 55)]; },
  /* cheese and cured skins: almost smooth, a faint pull */
  soft:(x, y) => [0.5 + 0.22 * b3tileNoise(x * 4, y * 4, 4, 57) + 0.12 * b3tileNoise(x * 11, y * 11, 11, 59) + 0.05 * b3tileNoise(x * 40, y * 40, 40, 61), 0.5]
};
/* the slow part, done a few rows at a time so it can be spread over idle moments; returns true when finished */
const b3surfJobs = {}, B3_SURF_N = 192;
function b3surfWork(kind, ms){
  if (b3surfCache[kind]) return true;
  const N = B3_SURF_N, f = B3_SURF[kind], J = b3surfJobs[kind] || (b3surfJobs[kind] = { j:0, h:new Float32Array(N * N), d:new Uint8Array(N * N * 4) }), o = [0, 0], t0 = performance.now();
  for (; J.j < N; J.j++){
    if (ms && performance.now() - t0 > ms) return false;
    for (let i = 0; i < N; i++){ const q = f(i / N, J.j / N, o), k = J.j * N + i; J.h[k] = Math.max(0, Math.min(1, q[0])); J.d[k * 4 + 3] = Math.max(0, Math.min(1, q[1])) * 255; }
  }
  return true;
}
/* the same work on a second processor core, so the page never waits for it; without workers it is done on the spot */
function b3surfAhead(){
  const kinds = Object.keys(B3_SURF).filter(k => !b3surfCache[k]); if (!kinds.length || !window.Worker) return;
  try{
    const src = "const performance = self.performance, b3surfCache = {}, b3surfJobs = {}, B3_SURF_N = " + B3_SURF_N + ";\n" + [b3smooth01, b3vhash, b3tileNoise, b3tileCell, b3surfWork].join("\n") +
      "\nconst B3_SURF = {" + Object.keys(B3_SURF).map(k => k + ":" + B3_SURF[k]).join(",\n") + "};\nonmessage = e => { e.data.forEach(k => { b3surfWork(k); const J = b3surfJobs[k]; postMessage({ k, h:J.h, d:J.d }, [J.h.buffer, J.d.buffer]); }); close(); };";
    const url = URL.createObjectURL(new Blob([src], { type:"text/javascript" })), w = new Worker(url);
    w.onmessage = e => { if (!b3surfCache[e.data.k]) b3surfJobs[e.data.k] = { j:B3_SURF_N, h:e.data.h, d:e.data.d }; };
    w.onerror = e => { if (e.preventDefault) e.preventDefault(); w.terminate(); }; w.postMessage(kinds); setTimeout(() => URL.revokeObjectURL(url), 20000);
  }catch(err){}
}
function b3surfTex(THREE, kind){
  if (b3surfCache[kind]) return b3surfCache[kind];
  b3surfWork(kind); const N = B3_SURF_N, h = b3surfJobs[kind].h, d = b3surfJobs[kind].d; delete b3surfJobs[kind];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
    const k = j * N + i, sx = h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N], sy = h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i], b = v => Math.max(0, Math.min(255, 127.5 + v * 285));   /* same slope whatever the tile size */
    d[k * 4] = b(sx); d[k * 4 + 1] = b(sy); d[k * 4 + 2] = h[k] * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return b3surfCache[kind] = t;
}
/* put a surface on a material.
   size: tiles per unit, bump: how deep, shade: how much hollows darken, rough: how much peaks shine more (or less, if negative),
   tint/tintK: second colour where the mask is high, glow: light spread inside the food, thru: light from behind it */
function b3surface(THREE, m, kind, o){
  const u = { b3sT:{ value:b3surfTex(THREE, kind) }, b3sA:{ value:new THREE.Vector4(o.size || 1.6, o.bump == null ? 1 : o.bump, o.shade || 0, o.rough || 0) },
    b3sC:{ value:new THREE.Color(o.tint == null ? 0xffffff : o.tint) }, b3sB:{ value:new THREE.Vector3(o.tintK || 0, o.glow || 0, o.thru || 0) } };
  m.userData.surfKey = kind + JSON.stringify(o); m.userData.surf = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 b3vP;\nvarying vec3 b3vN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  b3vP = position; b3vN = normal;");
    sh.fragmentShader = "varying vec3 b3vP;\nvarying vec3 b3vN;\nuniform sampler2D b3sT;\nuniform vec4 b3sA;\nuniform vec3 b3sC;\nuniform vec3 b3sB;\nuniform mat3 normalMatrix;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
  vec3 b3n0 = normalize(b3vN), b3w = pow(abs(b3n0), vec3(4.0)); b3w /= b3w.x + b3w.y + b3w.z;
  vec3 b3q = b3vP * b3sA.x;
  vec4 b3tx = texture2D(b3sT, b3q.zy), b3ty = texture2D(b3sT, b3q.xz + 0.37), b3tz = texture2D(b3sT, b3q.xy + 0.71);
  vec4 b3d = b3tx * b3w.x + b3ty * b3w.y + b3tz * b3w.z;
  float b3h = b3d.b - 0.5;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * b3sC, clamp(b3d.a * b3sB.x, 0.0, 1.0));
  diffuseColor.rgb *= max(0.15, 1.0 + b3sA.z * 2.0 * b3h);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor - b3sA.w * b3h, 0.06, 1.0);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  vec3 b3g = vec3(0.0, b3tx.g - 0.5, b3tx.r - 0.5) * b3w.x + vec3(b3ty.r - 0.5, 0.0, b3ty.g - 0.5) * b3w.y + vec3(b3tz.r - 0.5, b3tz.g - 0.5, 0.0) * b3w.z;
  b3g -= b3n0 * dot(b3g, b3n0);
  normal = normalize(normal - normalize(normalMatrix * b3g + vec3(1e-6)) * length(b3g) * b3sA.y);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  float b3e = 1.0 - abs(dot(normal, normalize(vViewPosition)));
  totalEmissiveRadiance += diffuseColor.rgb * b3sB.y * (0.45 + 0.75 * b3e * b3e);
  #if NUM_DIR_LIGHTS > 0
    totalEmissiveRadiance += diffuseColor.rgb * b3sB.z * pow(max(0.0, dot(-normal, directionalLights[0].direction)), 0.7);
  #endif`);
  };
  m.customProgramCacheKey = () => "b3surface";
  return m;
}
