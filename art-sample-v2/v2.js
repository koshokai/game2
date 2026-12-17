/* 谣言实验室 · 画面样片二：纸艺立体小镇
   约 20 秒脚本演出：小镇日常 → 放大镜推到张伯 → 红色扭曲的谣言气泡沿两条连线传开
   → 孙爷爷用放大镜看穿它（气泡碎裂，真相的光）→ 光沿连线传给小虎 → 傍晚亮灯。
   小镇、房子、人物全部是运行时程序生成的纸片；报纸里的配图是芝加哥艺术博物馆的 CC0 画作。
   参数：?t=秒 冻结；?noloop 不重播；?manual 逐帧录制。 */
(async () => {
  "use strict";
  const P = window.PIXI, F = window.PIXI.filters;
  const q = new URLSearchParams(location.search);
  const FREEZE = q.has("t") ? parseFloat(q.get("t")) : null;
  const LOOP = !q.has("noloop"), MANUAL = q.has("manual");
  const RESTART = 23.5;

  // ---------------------------------------------------------------- utils
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutBack = (t) => { const c = 1.8; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lerpColor = (a, b, t) => {
    const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
    return (Math.round(lerp(ar, br, t)) << 16) | (Math.round(lerp(ag, bg, t)) << 8) | Math.round(lerp(ab, bb, t));
  };
  const hex = (c) => "#" + c.toString(16).padStart(6, "0");
  const shade = (c, k) => lerpColor(c, k > 0 ? 0xffffff : 0x1a1420, Math.abs(k));
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function noiseField(N, cells, seed) {
    const r = mulberry(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(N * N), f = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const gx = (x / N) * cells, gy = (y / N) * cells, x0 = Math.floor(gx), y0 = Math.floor(gy), tx = f(gx - x0), ty = f(gy - y0), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      out[y * N + x] = lerp(lerp(g[y0 * cells + x0], g[y0 * cells + x1], tx), lerp(g[y1 * cells + x0], g[y1 * cells + x1], tx), ty);
    }
    return out;
  }
  function fbm(N, cells, oct, seed) {
    const out = new Float32Array(N * N); let amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) { const n = noiseField(N, cells << o, seed + o * 101); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; tot += amp; amp *= 0.5; }
    for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
  }

  await Promise.all(["400 40px Display", "700 16px Sans", "900 16px Sans", "900 16px News"].map((f) => document.fonts.load(f, "谣言破信")));
  document.getElementById("photo").style.backgroundImage = `url(${window.ART.street})`;

  // ---------------------------------------------------------------- paper textures
  const grainCanvas = (() => {
    const N = 256, n = fbm(N, 32, 3, 31), c = mk(N, N), g = c.getContext("2d"), id = g.createImageData(N, N), r = mulberry(3);
    for (let i = 0; i < N * N; i++) { const v = 255 - (n[i] * 30 + r() * 18); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0);
    for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(110,100,90,${0.06 + r() * 0.08})`; g.lineWidth = 0.6; g.beginPath(); const x = r() * N, y = r() * N, a = r() * 6.28, l = 8 + r() * 36; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l / 2, y + Math.sin(a + 0.6) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    return c;
  })();
  let grainPattern = null;
  // every cut-paper shape: flat colour + fibre grain + a light rim along the cut edge
  function paper(g, path, color, rim = 0.4) {
    g.save(); path(g); g.fillStyle = hex(color); g.fill();
    g.clip();
    if (!grainPattern) grainPattern = g.createPattern(grainCanvas, "repeat");
    g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.55; g.fillStyle = grainPattern; g.fillRect(-2000, -2000, 4000, 4000);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = rim; path(g); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke();
    g.restore();
  }
  const rr = (x, y, w, h, r) => (g) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const poly = (pts) => (g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const circ = (x, y, r) => (g) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
  const ell = (x, y, a, b) => (g) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, Math.PI * 2); };
  const tex = (c) => P.Texture.from(c);

  function houseCanvas(wall, roof, kind, seed) {
    const W = 220, H = 230, c = mk(W, H), g = c.getContext("2d"), lit = mk(W, H), lg = lit.getContext("2d"), r = mulberry(seed);
    const x0 = 34, x1 = 186, yb = 214, yw = kind === "tall" ? 92 : 118;
    paper(g, rr(x0 - 8, yb - 8, x1 - x0 + 16, 14, 4), 0xe9dcc0, 0.5); // paper base strip
    if (r() < 0.7) paper(g, rr(x1 - 50, yw - 72, 22, 50, 2), shade(roof, -0.15)); // chimney
    paper(g, rr(x0, yw, x1 - x0, yb - yw, 3), wall);
    paper(g, rr(x0, yw, 26, yb - yw, 3), shade(wall, -0.12), 0.15); // side shading strip
    if (kind === "flat") paper(g, poly([[x0 - 12, yw + 4], [x0 + 18, yw - 40], [x1 - 18, yw - 40], [x1 + 12, yw + 4]]), roof);
    else paper(g, poly([[x0 - 16, yw + 6], [(x0 + x1) / 2, yw - (kind === "tall" ? 78 : 66)], [x1 + 16, yw + 6]]), roof);
    // roof stripes
    g.save(); g.globalAlpha = 0.18; g.strokeStyle = "#fff"; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 - 6 + k * 8, yw - k * 12 + 4); g.lineTo(x1 + 6 - k * 8, yw - k * 12 + 4); g.stroke(); } g.restore();
    // door + windows
    const dx = (x0 + x1) / 2 + (r() < 0.5 ? -22 : 14);
    paper(g, rr(dx, yb - 52, 28, 52, [12, 12, 2, 2]), shade(roof, -0.25), 0.25);
    const wins = kind === "tall" ? [[x0 + 36, yw + 18], [x1 - 58, yw + 18], [x1 - 58, yw + 62]] : [[x0 + 34, yw + 24], [x1 - 56, yw + 24]];
    for (const [wx, wy] of wins) {
      if (Math.abs(wx + 13 - (dx + 14)) < 30 && wy + 34 > yb - 52) continue;
      paper(g, rr(wx, wy, 30, 30, 4), 0x9fc7d8, 0.5);
      g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(wx + 14, wy, 2, 30); g.fillRect(wx, wy + 14, 30, 2);
      lg.fillStyle = "#ffd36e"; lg.beginPath(); lg.roundRect(wx, wy, 30, 30, 4); lg.fill();
    }
    return { c, lit };
  }

  // paper-doll residents; expressions: calm / worried / sharp
  function personCanvas(o, expr) {
    const W = 140, H = 220, c = mk(W, H), g = c.getContext("2d"), cx = 70, s = o.kid ? 0.84 : 1;
    g.translate(cx, H - 14); g.scale(s, s);
    paper(g, ell(0, 0, 40, 11), 0xf4ead6, 0.6); // stand
    paper(g, rr(-18, -62, 14, 58, 6), o.pants); paper(g, rr(4, -62, 14, 58, 6), o.pants);
    paper(g, rr(-21, -10, 18, 10, 5), 0x3b3340, 0.2); paper(g, rr(3, -10, 18, 10, 5), 0x3b3340, 0.2);
    paper(g, (gg) => { gg.beginPath(); gg.moveTo(-30, -56); gg.quadraticCurveTo(-34, -118, 0, -124); gg.quadraticCurveTo(34, -118, 30, -56); gg.closePath(); }, o.shirt);
    if (o.apron) paper(g, rr(-17, -104, 34, 48, 6), 0xffffff, 0.3);
    // arms
    const arm = (side) => paper(g, (gg) => { gg.save(); gg.translate(side * 28, -112); gg.rotate(side * (expr === "worried" ? -0.5 : 0.18)); gg.beginPath(); gg.roundRect(-7, 0, 14, 50, 7); gg.restore(); }, shade(o.shirt, -0.12));
    arm(-1); arm(1);
    // head
    paper(g, circ(0, -150, 30), o.skin, 0.5);
    if (o.hair) paper(g, (gg) => { gg.beginPath(); gg.arc(0, -154, 31, Math.PI * 1.02, Math.PI * 1.98); gg.quadraticCurveTo(20, -166, 0, -168); gg.closePath(); }, o.hair, 0.25);
    if (o.cap) { paper(g, (gg) => { gg.beginPath(); gg.arc(0, -160, 30, Math.PI, 0); gg.closePath(); }, o.cap); paper(g, rr(-4, -166, 44, 9, 4), shade(o.cap, -0.2)); }
    if (o.hat) { paper(g, rr(-40, -172, 80, 10, 5), o.hat); paper(g, rr(-22, -200, 44, 32, 8), o.hat); }
    if (o.beard) paper(g, (gg) => { gg.beginPath(); gg.moveTo(-20, -142); gg.quadraticCurveTo(0, -100, 20, -142); gg.quadraticCurveTo(0, -132, -20, -142); gg.closePath(); }, 0xffffff, 0.2);
    // face
    g.fillStyle = "#2a2230"; g.strokeStyle = "#2a2230"; g.lineCap = "round"; g.lineWidth = 3;
    if (expr === "sharp") { g.beginPath(); g.moveTo(-15, -156); g.lineTo(-5, -153); g.moveTo(5, -153); g.lineTo(15, -156); g.stroke(); }
    g.beginPath(); g.arc(-10, -148, 3.6, 0, 7); g.arc(10, -148, 3.6, 0, 7); g.fill();
    if (expr === "worried") { g.beginPath(); g.moveTo(-15, -160); g.lineTo(-5, -157); g.moveTo(5, -157); g.lineTo(15, -160); g.stroke(); g.beginPath(); g.ellipse(0, -132, 5, 6, 0, 0, 7); g.fill(); }
    else { g.beginPath(); g.arc(0, -138, 8, 0.2, Math.PI - 0.2); g.stroke(); }
    g.fillStyle = "rgba(240,110,110,.45)"; g.beginPath(); g.arc(-18, -138, 5, 0, 7); g.arc(18, -138, 5, 0, 7); g.fill();
    if (o.glasses) { g.lineWidth = 2.5; g.beginPath(); g.arc(-10, -148, 8, 0, 7); g.moveTo(18, -148); g.arc(10, -148, 8, 0, 7); g.moveTo(-2, -148); g.lineTo(2, -148); g.stroke(); }
    return c;
  }
  function treeCanvas(seed, col) {
    const c = mk(140, 200), g = c.getContext("2d"), r = mulberry(seed);
    paper(g, ell(70, 188, 34, 8), 0xe9dcc0, 0.5);
    paper(g, rr(63, 100, 14, 90, 5), 0x8a5a3c, 0.2);
    paper(g, circ(70, 84, 52), col);
    paper(g, circ(52 + r() * 10, 64, 30), shade(col, 0.18), 0.3);
    paper(g, circ(88, 100, 24), shade(col, -0.1), 0.25);
    return c;
  }
  function lampCanvas() {
    const c = mk(60, 170), g = c.getContext("2d");
    paper(g, ell(30, 160, 18, 6), 0xe9dcc0); paper(g, rr(26, 40, 8, 120, 3), 0x3b4560, 0.2); paper(g, rr(14, 18, 32, 26, 8), 0x3b4560, 0.2); paper(g, rr(18, 22, 24, 18, 6), 0xfff0c2, 0.3);
    return c;
  }
  function cloudCanvas(seed) {
    const c = mk(360, 160), g = c.getContext("2d"), r = mulberry(seed);
    paper(g, (gg) => { gg.beginPath(); gg.ellipse(180, 112, 150, 32, 0, 0, 7); for (let k = 0; k < 4; k++) { const x = 70 + k * 70 + r() * 20; gg.moveTo(x + 50, 96); gg.arc(x, 96, 40 + r() * 28, 0, 7); } }, 0xffffff, 0.6);
    return c;
  }
  function islandCanvas() {
    const W = 1500, H = 1060, c = mk(W, H), g = c.getContext("2d"), r = mulberry(5);
    const pts = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, k = 1 + (r() - 0.5) * 0.06; pts.push([W / 2 + Math.cos(a) * 690 * k, H / 2 - 30 + Math.sin(a) * 440 * k]); }
    const blob = (dy) => (gg) => { gg.beginPath(); const n = pts.length; const m = (i) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2 + dy]; gg.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) { gg.quadraticCurveTo(pts[i][0], pts[i][1] + dy, ...m(i)); } gg.closePath(); };
    paper(g, blob(46), 0xc98f5a, 0.15); paper(g, blob(26), 0x7fb867, 0.2); paper(g, blob(0), 0x9fd585, 0.5);
    // mowed stripes
    g.save(); blob(0)(g); g.clip(); g.globalAlpha = 0.08; g.fillStyle = "#fff"; for (let x = -200; x < W; x += 90) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 45, 0); g.lineTo(x - 300, H); g.lineTo(x - 345, H); g.fill(); } g.restore();
    // pond
    paper(g, ell(1110, 760, 120, 52), 0x8ccbe6, 0.6); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; g.lineCap = "round";
    for (const [x, y, l] of [[1070, 750, 40], [1130, 772, 30], [1100, 740, 18]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); }
    // little plaza with a notice board, where gossip starts
    paper(g, ell(750, 390, 150, 52), 0xf3e6c8, 0.6);
    return c;
  }
  function noticeCanvas() {
    const c = mk(150, 150), g = c.getContext("2d");
    paper(g, rr(30, 70, 8, 72, 3), 0x8a5a3c); paper(g, rr(112, 70, 8, 72, 3), 0x8a5a3c);
    paper(g, rr(14, 14, 122, 80, 6), 0xc8915a); paper(g, rr(22, 22, 106, 64, 3), 0xe9c38f, 0.3);
    paper(g, rr(30, 28, 40, 30, 2), 0xffffff, 0.3); paper(g, rr(78, 32, 38, 44, 2), 0xf2ede0, 0.3); paper(g, rr(40, 62, 30, 18, 2), 0xffe08a, 0.3);
    g.fillStyle = "#e0403a"; for (const [x, y] of [[50, 30], [97, 34], [55, 64]]) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
    g.strokeStyle = "#e0403a"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(50, 30); g.lineTo(97, 34); g.lineTo(55, 64); g.stroke();
    return c;
  }
  const glowTex = (() => { const c = mk(256, 256), g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return tex(c); })();
  const dispTex = (() => { const N = 128, a = fbm(N, 4, 3, 5), b = fbm(N, 4, 3, 77), c = mk(N, N), g = c.getContext("2d"), id = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { id.data[i * 4] = a[i] * 255; id.data[i * 4 + 1] = b[i] * 255; id.data[i * 4 + 2] = 128; id.data[i * 4 + 3] = 255; } g.putImageData(id, 0, 0); const t = tex(c); t.source.addressMode = "repeat"; return t; })();
  const grainTex = (() => { const t = tex(grainCanvas); t.source.addressMode = "repeat"; return t; })();
  const skyTex = (top, bot) => { const c = mk(4, 256), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return tex(c); };

  // ---------------------------------------------------------------- app + scene
  const app = new P.Application();
  await app.init({ resizeTo: window, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, background: 0xf3e7cf, preference: "webgl" });
  document.getElementById("stage").appendChild(app.canvas);

  const skyDay = new P.Sprite(skyTex("#9ed8dc", "#fbefd6")), skyDusk = new P.Sprite(skyTex("#3e3a78", "#f59a6a"));
  skyDusk.alpha = 0; app.stage.addChild(skyDay, skyDusk);
  const stars = new P.Container(); app.stage.addChild(stars);
  { const r = mulberry(8); for (let i = 0; i < 40; i++) { const s = new P.Sprite(glowTex); s.anchor.set(0.5); s.scale.set(0.02 + r() * 0.03); s.u = r(); s.v = r() * 0.45; s.ph = r() * 6; stars.addChild(s); } }

  const world = new P.Container(); app.stage.addChild(world);
  const grade = new F.AdjustmentFilter({ saturation: 1.05, contrast: 1.02, brightness: 1 });
  const lens = new F.BulgePinchFilter({ center: { x: 0.5, y: 0.5 }, radius: 100, strength: 0 });
  world.filters = [grade, lens];

  const REF = { x: 700, y: 560 };
  const layers = [];
  const layer = (p) => { const c = new P.Container(); c.p = p; world.addChild(c); layers.push(c); return c; };
  const cloudsBack = layer(0.35), ground = layer(1), cloudsFront = layer(1.5);
  const shadow = () => new F.DropShadowFilter({ offset: { x: 5, y: 7 }, blur: 3, alpha: 0.28, color: 0x3a2a40, quality: 3 });
  const groundL = new P.Container(), linkL = new P.Container(), propL = new P.Container(), peopleL = new P.Container(), bubbleL = new P.Container(), fxL = new P.Container();
  ground.addChild(groundL, linkL, propL, peopleL, bubbleL, fxL);
  propL.filters = [shadow()]; peopleL.filters = [shadow()];
  const bubShadow = shadow(); bubShadow.offset = { x: 3, y: 5 }; bubShadow.alpha = 0.22;

  const sprite = (c, x, y, w, parent, ax = 0.5, ay = 1) => { const s = new P.Sprite(c instanceof P.Texture ? c : tex(c)); s.anchor.set(ax, ay); s.position.set(x, y); s.scale.set(w / s.texture.width); parent.addChild(s); return s; };
  const island = sprite(islandCanvas(), 700, 560, 1500, groundL, 0.5, 0.5);
  island.y += 30;
  const clouds = [];
  for (const [x, y, w, p, L] of [[180, 120, 300, 0, cloudsBack], [1180, 90, 360, 1, cloudsBack], [700, 40, 260, 2, cloudsBack], [-60, 980, 420, 3, cloudsFront], [1450, 1000, 460, 4, cloudsFront]]) {
    const s = sprite(cloudCanvas(p + 3), x, y, w, L, 0.5, 0.5); s.x0 = x; s.ph = p; clouds.push(s);
  }
  if (cloudsFront.children.length) cloudsFront.filters = [new P.BlurFilter({ strength: 3 })];

  // residents
  const NODES = [
    { name: "阿强", x: 700, y: 430, look: { shirt: 0xf2a33a, pants: 0x3f5a8a, skin: 0xf6d2b3, hair: 0x2b2230, cap: 0x2f7fd0 }, house: [0xf7c95e, 0xd4733a, "flat"] },
    { name: "张伯", x: 400, y: 560, look: { shirt: 0x6bb6a8, pants: 0x55506a, skin: 0xf2cba8, hat: 0x7b5b3a }, house: [0xf28b6e, 0xc9473f, "gable"] },
    { name: "孙爷爷", x: 1000, y: 570, look: { shirt: 0x9a86d6, pants: 0x4a4560, skin: 0xf4d4b8, beard: 1, hair: 0xe8e4e0 }, house: [0x7fc4e8, 0x3f74b8, "tall"] },
    { name: "周老师", x: 500, y: 800, look: { shirt: 0xe8789a, pants: 0x3e3a52, skin: 0xf6d2b3, hair: 0x4a2f2a, glasses: 1 }, house: [0xb9a3e3, 0x7d63b8, "gable"] },
    { name: "小虎", x: 900, y: 815, look: { shirt: 0x5cc27a, pants: 0x3a5f9a, skin: 0xf6d2b3, hair: 0x2b2230, kid: 1 }, house: null },
    { name: "钱厨子", x: 200, y: 760, look: { shirt: 0xd9d4c8, pants: 0x5a4a3a, skin: 0xf0c7a0, hair: 0x2b2230, apron: 1 }, house: [0xf5d9a8, 0xb5653a, "flat"] },
  ];
  const EDGES = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 5]];
  const HOUSE_OFF = [[-150, -10], [-130, -40], [150, -40], [-150, -30], [0, 0], [-40, -95]];
  const props = [];
  NODES.forEach((n, i) => {
    if (n.house) { const h = houseCanvas(n.house[0], n.house[1], n.house[2], i + 3); const [dx, dy] = HOUSE_OFF[i]; n.h = sprite(h.c, n.x + dx, n.y + dy, 170, propL); n.lit = sprite(h.lit, n.x + dx, n.y + dy, 170, propL); n.lit.blendMode = "add"; n.lit.alpha = 0; props.push(n.h); }
    n.tex = { calm: tex(personCanvas(n.look, "calm")), worried: tex(personCanvas(n.look, "worried")), sharp: tex(personCanvas(n.look, "sharp")) };
    n.s = new P.Sprite(n.tex.calm); n.s.anchor.set(0.5, 1); n.s.position.set(n.x, n.y); n.k = 112 / 140; n.s.scale.set(n.k); peopleL.addChild(n.s);
    n.head = { x: n.x, y: n.y - 150 * n.k * (n.look.kid ? 0.84 : 1) };
    n.bel = i === 0 ? 1 : 0;
  });
  const notice = sprite(noticeCanvas(), 760, 380, 120, propL);
  for (const [x, y, c, sd] of [[260, 470, 0x6fbf73, 1], [1150, 470, 0x58a86a, 2], [1210, 700, 0x8acb6a, 3], [320, 930, 0x58a86a, 4], [1080, 930, 0x6fbf73, 5], [620, 300, 0x8acb6a, 6], [880, 330, 0x58a86a, 7]]) props.push(sprite(treeCanvas(sd, c), x, y, 92, propL));
  const lamps = [[600, 640], [820, 660], [300, 680]].map(([x, y]) => { sprite(lampCanvas(), x, y, 30, propL); const gl = sprite(glowTex, x, y - 76, 120, fxL, 0.5, 0.5); gl.tint = 0xffc870; gl.blendMode = "add"; gl.alpha = 0; return gl; });
  propL.children.sort((a, b) => a.y - b.y); peopleL.children.sort((a, b) => a.y - b.y);

  // evidence threads between residents, pinned at both ends
  function curvePts(a, b, i) {
    const A = { x: a.x, y: a.y - 70 }, B = { x: b.x, y: b.y - 70 }, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
    const sag = 0.12 * L + 10, cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2 + sag;
    const pts = []; for (let k = 0; k <= 40; k++) { const t = k / 40, u = 1 - t; pts.push({ x: u * u * A.x + 2 * u * t * cx + t * t * B.x, y: u * u * A.y + 2 * u * t * cy + t * t * B.y }); }
    return pts;
  }
  const at = (pts, f) => { const n = pts.length - 1, x = clamp(f) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i; return { x: lerp(pts[i].x, pts[i + 1].x, t), y: lerp(pts[i].y, pts[i + 1].y, t) }; };
  const links = EDGES.map(([a, b], i) => {
    const pts = curvePts(NODES[a], NODES[b], i), g = new P.Graphics();
    for (let k = 0; k < 40; k += 1) { if (k % 2) continue; g.moveTo(pts[k].x, pts[k].y).lineTo(pts[k + 1].x, pts[k + 1].y); }
    g.stroke({ width: 4, color: 0x2d3a5a, alpha: 0.55, cap: "round" });
    for (const p of [pts[0], pts[40]]) g.circle(p.x, p.y, 7).fill(0x2d3a5a).circle(p.x - 2, p.y - 2, 2.4).fill({ color: 0xffffff, alpha: 0.8 });
    linkL.addChild(g);
    const hot = new P.Graphics(); linkL.addChild(hot);
    return { a, b, pts, g, hot };
  });
  function drawProgress(L, from, to, color, width, alpha) {
    const g = L.hot; g.clear(); if (to - from < 0.003 || alpha <= 0) return;
    const n = 60; let p = at(L.pts, from); g.moveTo(p.x, p.y);
    for (let k = 1; k <= n; k++) { p = at(L.pts, lerp(from, to, k / n)); g.lineTo(p.x, p.y); }
    g.stroke({ width, color, alpha, cap: "round", join: "round" });
  }

  // speech bubbles
  function bubble(text, kind) {
    const c = new P.Container(), g = new P.Graphics();
    const style = { fontFamily: "Sans", fontWeight: "900", fontSize: kind === "chat" ? 26 : 24, fill: kind === "rumor" ? 0xffffff : 0x23283a, letterSpacing: 1 };
    const t = new P.Text({ text, style, resolution: 4 }); t.anchor.set(0.5);
    const w = t.width + 34, h = t.height + 22;
    if (kind === "rumor") {
      const r = mulberry(text.length * 7), pts = [];
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, k = 1 + (i % 2 ? 0.08 : -0.02) + (r() - 0.5) * 0.08; pts.push(Math.cos(a) * (w / 2 + 8) * k, Math.sin(a) * (h / 2 + 8) * k); }
      g.poly(pts).fill(0xe0403a).stroke({ width: 3, color: 0xa82420 });
      g.poly([-10, h / 2 + 2, 10, h / 2 + 2, -4, h / 2 + 24]).fill(0xe0403a);
    } else {
      g.roundRect(-w / 2, -h / 2, w, h, h / 2).fill(0xffffff).stroke({ width: kind === "truth" ? 4 : 2.5, color: kind === "truth" ? 0x2a9fc0 : 0x2d3a5a, alpha: kind === "truth" ? 1 : 0.6 });
      g.poly([-9, h / 2 - 2, 9, h / 2 - 2, -2, h / 2 + 18]).fill(0xffffff);
    }
    c.addChild(g, t); c.w = w; c.h = h; c.filters = [bubShadow]; return c;
  }
  const chats = NODES.map((n, i) => { const b = bubble("……", "chat"); b.alpha = 0; b.scale.set(0.8); bubbleL.addChild(b); return b; });
  const R1 = { e: 0, t0: 7.2, t1: 10.4, text: "吃了籽都会长西瓜！" }, R2 = { e: 1, t0: 8.0, t1: 11.8, text: "全村都在传！" };
  const PO = 13.0, TEACH = { e: 3, t0: 14.0, t1: 15.8 }, DUSK0 = 15.6, DUSK1 = 19.6;
  for (const R of [R1, R2]) { R.b = bubble(R.text, "rumor"); R.b.alpha = 0; bubbleL.addChild(R.b); }
  const rumorDisp = new P.Sprite(dispTex); rumorDisp.renderable = false; rumorDisp.scale.set(0.6); ground.addChild(rumorDisp);
  const wobble = new P.DisplacementFilter({ sprite: rumorDisp, scale: 9 });
  const redGlow = new F.GlowFilter({ distance: 16, outerStrength: 2.2, color: 0xff5a4a, quality: 0.2 });
  for (const R of [R1, R2]) { R.b.filters = [redGlow, bubShadow]; R.b.children[0].filters = [wobble]; } // the shape wobbles, the words stay readable
  const truthB = bubble("信的人多 ≠ 真的", "truth"); truthB.alpha = 0; bubbleL.addChild(truthB);
  const truthB4 = bubble("原来如此！", "truth"); truthB4.alpha = 0; bubbleL.addChild(truthB4);
  const truthGlow = new F.GlowFilter({ distance: 20, outerStrength: 0, color: 0x8fe3ff, quality: 0.2 });
  NODES[2].s.filters = [truthGlow];
  const glow4 = new F.GlowFilter({ distance: 16, outerStrength: 0, color: 0x8fe3ff, quality: 0.2 });
  NODES[4].s.filters = [glow4];

  // badges: red pin for believers, blue shield for those who saw through
  function badge(kind) {
    const c = mk(64, 64), g = c.getContext("2d");
    if (kind === "bel") { paper(g, circ(32, 28, 20), 0xe0403a, 0.5); g.fillStyle = "#fff"; g.font = "400 26px Display"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("信", 32, 30); }
    else { paper(g, poly([[32, 6], [54, 14], [52, 36], [32, 58], [12, 36], [10, 14]]), 0x2a9fc0, 0.5); g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(22, 31); g.lineTo(30, 40); g.lineTo(44, 22); g.stroke(); }
    const s = new P.Sprite(tex(c)); s.anchor.set(0.5); s.alpha = 0; fxL.addChild(s); return s;
  }
  const badges = NODES.map((n, i) => badge(i === 2 || i === 4 ? "saw" : "bel"));

  // fx
  const fx = { ring: new P.Graphics(), ring2: new P.Graphics(), flash: new P.Sprite(glowTex), comet: new P.Sprite(glowTex), flash4: new P.Sprite(glowTex) };
  for (const k in fx) fxL.addChild(fx[k]);
  for (const k of ["flash", "comet", "flash4"]) { fx[k].anchor.set(0.5); fx[k].blendMode = "add"; fx[k].tint = 0xbff2ff; fx[k].alpha = 0; }
  const parts = [], prng = mulberry(77);
  function emit(o) {
    const g = new P.Graphics();
    if (o.shard) { const s = o.size; g.poly([0, -s, s * 0.8, s * 0.6, -s * 0.7, s * 0.4]).fill(o.color); } else g.circle(0, 0, o.size).fill(o.color);
    g.blendMode = o.blend || "normal"; fxL.addChild(g);
    parts.push({ g, x: o.x, y: o.y, vx: o.vx, vy: o.vy, life: 0, max: o.max, vr: (prng() - 0.5) * 8, grav: o.grav ?? 0 });
  }
  function stepParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life += dt; if (p.life > p.max) { p.g.destroy(); parts.splice(i, 1); continue; }
      p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97;
      p.g.position.set(p.x, p.y); p.g.rotation += p.vr * dt; p.g.alpha = 1 - sstep(0.5, 1, p.life / p.max);
    }
  }

  // magnifier (screen space)
  const mag = new P.Container(); app.stage.addChild(mag);
  const magG = new P.Graphics(); mag.addChild(magG); mag.alpha = 0;
  function drawMag(R) {
    magG.clear();
    magG.circle(0, 0, R + 10).stroke({ width: 16, color: 0x2d3a5a });
    magG.circle(0, 0, R + 10).stroke({ width: 4, color: 0x6f86c4, alpha: 0.9 });
    magG.circle(0, 0, R).fill({ color: 0xbfeaff, alpha: 0.08 });
    magG.arc(0, 0, R - 12, Math.PI * 1.08, Math.PI * 1.42).stroke({ width: 7, color: 0xffffff, alpha: 0.7, cap: "round" });
    // handle, pointing down-right
    const a = Math.PI / 4, c = Math.cos(a), sn = Math.sin(a), r0 = R + 16, r1 = R + 16 + R * 0.95, hw = 13;
    magG.poly([c * r0 - sn * hw, sn * r0 + c * hw, c * r1 - sn * hw, sn * r1 + c * hw, c * r1 + sn * hw, sn * r1 - c * hw, c * r0 + sn * hw, sn * r0 - c * hw]).fill(0x7a4a2e);
    magG.circle(c * r1, sn * r1, hw).fill(0x7a4a2e);
  }

  // overlays: paper grain + soft vignette
  const over = new P.Container(); app.stage.addChild(over);
  const grain = new P.TilingSprite({ texture: grainTex, width: 10, height: 10 }); grain.blendMode = "multiply"; grain.alpha = 0.35; over.addChild(grain);
  const vig = new P.Sprite((() => { const c = mk(512, 512), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512); const gr = g.createRadialGradient(256, 240, 170, 256, 256, 380); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(120,90,110,.8)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); return tex(c); })());
  vig.blendMode = "multiply"; vig.alpha = 0.45; over.addChild(vig);
  const flash = new P.Sprite(P.Texture.WHITE); flash.tint = 0xf3e7cf; over.addChild(flash);

  // ---------------------------------------------------------------- camera
  const node = (i, dy = -80) => ({ x: NODES[i].x, y: NODES[i].y + dy });
  const KEYS = [
    { t: 0, at: { x: 700, y: 610 }, zr: 1.0 }, { t: 3.6, at: { x: 700, y: 605 }, zr: 1.03 },
    { t: 6.2, at: node(1, -110), zr: 1.75 }, { t: 7.2, at: node(1, -110), zr: 1.8 },
    { t: 9.0, at: { x: 700, y: 520 }, zr: 1.25 }, { t: 11.6, at: { x: 720, y: 520 }, zr: 1.22 },
    { t: 12.6, at: node(2, -110), zr: 1.8 }, { t: 15.2, at: { x: 950, y: 640 }, zr: 1.45 },
    { t: 19.6, at: { x: 700, y: 600 }, zr: 0.98 },
  ];
  function camAt(t) {
    let i = 0; while (i < KEYS.length - 1 && KEYS[i + 1].t <= t) i++;
    const a = KEYS[i], b = KEYS[Math.min(i + 1, KEYS.length - 1)], u = b === a ? 0 : easeIO(clamp((t - a.t) / (b.t - a.t)));
    return { x: lerp(a.at.x, b.at.x, u), y: lerp(a.at.y, b.at.y, u), zr: lerp(a.zr, b.zr, u) };
  }
  const MAG = [[4.6, 9.0, 1], [11.9, 13.7, 2]]; // magnifier over 张伯, then over 孙爷爷

  // ---------------------------------------------------------------- simulation
  let time = 0;
  function simulate(dt) {
    time += dt; const t = time;
    for (const R of [R1, R2]) {
      const L = links[R.e];
      if (t > R.t0 && t < R.t1 + 0.5) { R.acc = (R.acc || 0) + dt * 18; while (R.acc > 1) { R.acc -= 1; const f = easeIO(clamp((t - R.t0) / (R.t1 - R.t0))), p = at(L.pts, f); emit({ x: p.x + (prng() - 0.5) * 10, y: p.y + (prng() - 0.5) * 10, vx: (prng() - 0.5) * 30, vy: -10 - prng() * 25, max: 0.9, size: 2.5 + prng() * 3, color: prng() < 0.5 ? 0xe0403a : 0xff8a6a }); } }
    }
    if (t >= PO && !simulate.shattered) {
      simulate.shattered = true; const b = R2.b;
      for (let k = 0; k < 26; k++) { const a = prng() * 6.28, v = 120 + prng() * 260; emit({ x: b.x + (prng() - 0.5) * 60, y: b.y + (prng() - 0.5) * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, grav: 520, max: 1.1 + prng() * 0.5, size: 8 + prng() * 12, color: prng() < 0.7 ? 0xe0403a : 0xa82420, shard: 1 }); }
      for (let k = 0; k < 30; k++) { const a = prng() * 6.28, v = 80 + prng() * 200; emit({ x: NODES[2].head.x, y: NODES[2].head.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: 0.9, size: 2 + prng() * 3, color: 0xbff2ff, blend: "add" }); }
    }
    if (t > TEACH.t0 && t < TEACH.t1) { const L = links[TEACH.e], p = at(L.pts, easeIO(clamp((t - TEACH.t0) / (TEACH.t1 - TEACH.t0)))); if (prng() < 0.6) emit({ x: p.x, y: p.y, vx: (prng() - 0.5) * 40, vy: (prng() - 0.5) * 40, max: 0.7, size: 2 + prng() * 2.5, color: 0xd8f6ff, blend: "add" }); }
    stepParts(dt);
  }

  // ---------------------------------------------------------------- DOM
  const $ = (id) => document.getElementById(id);
  const tagEls = NODES.map((n) => { const d = document.createElement("div"); d.className = "ntag"; d.textContent = n.name; $("tags").appendChild(d); return d; });
  const avatar = (n) => { const c = personCanvas(n.look, "calm"), a = mk(80, 80), g = a.getContext("2d"); g.fillStyle = "#e9f3f2"; g.fillRect(0, 0, 80, 80); g.drawImage(c, 30, 20, 80, 80, 0, 0, 80, 80); return `url(${a.toDataURL()})`; };
  function swap(fn) { const s = $("card"); s.classList.remove("fade-swap"); void s.offsetWidth; fn(); s.classList.add("fade-swap"); }
  function setCard(i, role, motto, label, line) { $("avatar").style.backgroundImage = avatar(NODES[i]); $("who").textContent = NODES[i].name; $("role").textContent = role; $("motto").textContent = motto; $("t-label").textContent = label; $("t-line").textContent = line; }
  const BEATS = [
    [0, () => setCard(1, "住在桥边 · 爱拿邻居举例", "“我邻居就是这样，所以都这样。”", "骗术 · 以偏概全", "“我表哥和表姐都吞过西瓜籽，俩人都胖了——吃了籽的人全都会长西瓜！”")],
    [3.4, () => $("opening").classList.add("out")],
    [3.8, () => $("hud").classList.add("on")],
    [5.0, () => $("panel").classList.add("on")],
    [6.3, () => $("trick").classList.add("on")],
    [10.5, () => { const b = $("bel"); b.textContent = "2"; b.parentElement.classList.remove("flip"); void b.offsetWidth; b.parentElement.classList.add("flip"); $("steps").textContent = "7"; }],
    [10.9, () => swap(() => setCard(2, "镇东头 · 只认亲眼所见", "“那年扫帚星一出来，就闹了旱灾。”", "骗术 · 从众", "“全村都在传，连隔壁村都知道了——就你还不信？”"))],
    [PO, () => { $("panel").classList.add("truth"); $("stamp").classList.add("on"); swap(() => setCard(2, "看穿了这条消息", "“信的人多，不代表它是真的。”", "真相 · 看证据", "他把道理讲给了邻居小虎。这条线，谣言走不通了。")); }],
    [16.3, () => $("panel").classList.remove("on")],
    [17.0, () => $("caption").classList.add("on")],
  ];
  let beat = -1;
  const ui = (t) => { while (beat + 1 < BEATS.length && BEATS[beat + 1][0] <= t) { beat++; BEATS[beat][1](); } };

  // ---------------------------------------------------------------- frame
  function draw(t) {
    const W = app.screen.width, H = app.screen.height, portrait = H > W * 1.1;
    const top = portrait ? 120 : 90, bottom = portrait ? H - 250 : H - 30, right = portrait ? W : (W > 1000 ? W - 250 : W);
    const free = { x: 0, y: top, w: right, h: bottom - top };
    const B = portrait ? { w: 980, h: 700 } : { w: 1160, h: 760 };
    const baseZ = Math.min(free.w / B.w, free.h / B.h), c = camAt(t), zr = c.zr * (1 + 0.01 * Math.sin(t * 0.3));
    const cx = c.x + Math.sin(t * 0.2) * 6, cy = c.y + Math.sin(t * 0.15 + 1) * 4;
    const sh = t >= PO ? Math.max(0, 1 - (t - PO) / 0.35) : 0;
    const C = { x: free.x + free.w / 2 + sh * Math.sin(t * 90) * 7, y: free.y + free.h / 2 + sh * Math.cos(t * 70) * 6 };
    for (const L of layers) { const s = baseZ * Math.pow(zr, L.p); L.scale.set(s); L.position.set(C.x - s * (REF.x + (cx - REF.x) * L.p), C.y - s * (REF.y + (cy - REF.y) * L.p)); }
    const s = ground.scale.x, toScreen = (p) => ({ x: ground.x + p.x * s, y: ground.y + p.y * s });
    const dk = sstep(DUSK0, DUSK1, t);
    for (const sk of [skyDay, skyDusk]) { sk.width = W; sk.height = H; } skyDusk.alpha = dk;
    for (const st of stars.children) { st.position.set(st.u * W, st.v * H); st.alpha = dk * (0.5 + 0.5 * Math.sin(t * 2 + st.ph)); }
    grade.brightness = lerp(1.02, 0.78, dk); grade.saturation = lerp(1.05, 0.95, dk); grade.red = lerp(1, 1.04, dk); grade.blue = lerp(1, 1.12, dk); grade.green = lerp(1, 0.92, dk);
    for (const cl of clouds) { cl.x = cl.x0 + Math.sin(t * 0.08 + cl.ph) * 40 + t * 4; cl.tint = lerpColor(0xffffff, 0xf3b9a8, dk); }
    grain.width = W; grain.height = H; vig.width = W; vig.height = H; flash.width = W; flash.height = H; flash.alpha = 1 - sstep(0, 1.2, t);
    rumorDisp.position.set(t * 60, t * 40);

    // residents: idle bob, believers worried
    NODES.forEach((n, i) => {
      const talk = (i === 1 && t > 4.5 && t < 7.5) || (i === 2 && t > 11 && t < 13.5);
      const bob = Math.sin(t * (talk ? 9 : 2.2) + i * 1.7) * (talk ? 0.03 : 0.012);
      n.s.scale.set(n.k * (1 - bob * 0.4), n.k * (1 + bob)); n.s.rotation = Math.sin(t * 1.3 + i) * 0.02;
      n.s.texture = n.bel > 0.5 ? n.tex.worried : (i === 2 && t > PO - 0.6) || (i === 4 && t > TEACH.t1) ? n.tex.sharp : n.tex.calm;
      n.s.tint = lerpColor(0xffffff, 0xffc4bc, n.bel * (0.6 + 0.4 * Math.sin(t * 4)) * 0.5);
      if (n.lit) n.lit.alpha = sstep(DUSK0 + 0.8, DUSK1, t) * (0.85 + 0.1 * Math.sin(t * 5 + i));
      // chatter bubbles in the opening
      const cb = chats[i], ph = (t * 0.5 + i * 0.37) % 1.6;
      cb.position.set(n.head.x + 30, n.head.y - 34 - ph * 6); cb.alpha = (1 - sstep(3, 4, t)) * sstep(0, 0.15, ph) * (1 - sstep(0.7, 0.95, ph)) * sstep(0.6, 1.2, t);
      const tag = tagEls[i], p = toScreen({ x: n.x, y: n.y + 8 });
      tag.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, 0) scale(${clamp(0.9 + (s / baseZ - 1) * 0.15, 0.9, 1.15)})`;
      tag.style.opacity = String(sstep(2.4, 3.6, t)); tag.classList.toggle("bel", n.bel > 0.5); tag.classList.toggle("saw", (i === 2 && t > PO + 0.1) || (i === 4 && t > TEACH.t1));
      const bd = badges[i]; bd.position.set(n.head.x + 30, n.head.y - 30); bd.scale.set(0.75);
    });
    // rumours ride the threads
    for (const R of [R1, R2]) {
      const L = links[R.e], f = easeIO(clamp((t - R.t0) / (R.t1 - R.t0)));
      const dying = R === R2 ? sstep(PO, PO + 0.05, t) : 0;
      drawProgress(L, 0, t > R.t0 ? f : 0, 0xe0403a, 7, (1 - (R === R2 ? sstep(PO, PO + 0.8, t) : 0)) * 0.9);
      const p = at(L.pts, f), hover = R === R2 && t > R.t1 ? Math.sin(t * 3) * 4 : 0;
      const nb = NODES[L.b], arrived = R === R1 && t > R.t1;
      const pos = arrived ? { x: lerp(p.x, nb.head.x + 50, sstep(R.t1, R.t1 + 0.5, t)), y: lerp(p.y - 50, nb.head.y - 70, sstep(R.t1, R.t1 + 0.5, t)) } : { x: p.x, y: p.y - 55 + hover };
      R.b.position.set(pos.x, pos.y); R.b.rotation = Math.sin(t * 7 + R.e) * 0.05;
      const pop = sstep(R.t0 - 0.3, R.t0 + 0.2, t);
      R.b.scale.set(lerp(0.4, 1, easeOutBack(pop)) * (arrived ? lerp(1, 0.8, sstep(R.t1, R.t1 + 0.5, t)) : 1) * (1 + Math.sin(t * 11) * 0.02));
      R.b.alpha = pop * (1 - dying);
      if (R === R1) { nb.bel = sstep(R.t1 - 0.1, R.t1 + 0.4, t); badges[1].alpha = nb.bel; }
    }
    badges[0].alpha = sstep(2.5, 3.5, t);
    // the debunk
    const n2 = NODES[2], n4 = NODES[4];
    const fl = sstep(PO - 0.05, PO + 0.1, t) * (1 - sstep(PO + 0.2, PO + 1.4, t));
    fx.flash.position.set(n2.head.x, n2.head.y); fx.flash.scale.set(lerp(0.5, 2.6, sstep(PO, PO + 0.8, t))); fx.flash.alpha = fl * 0.4;
    const r1 = sstep(PO, PO + 0.9, t), r2 = sstep(PO + 0.2, PO + 1.3, t);
    fx.ring.clear(); if (t > PO && r1 < 1) fx.ring.circle(n2.head.x, n2.head.y, lerp(20, 190, Math.sqrt(r1))).stroke({ width: lerp(10, 2, r1), color: 0x7fe0ff, alpha: 1 - r1 });
    fx.ring2.clear(); if (t > PO + 0.2 && r2 < 1) fx.ring2.circle(n2.head.x, n2.head.y, lerp(20, 260, Math.sqrt(r2))).stroke({ width: lerp(6, 1, r2), color: 0xffffff, alpha: (1 - r2) * 0.9 });
    truthGlow.outerStrength = 2.5 * fl + 1.2 * sstep(PO, PO + 0.6, t);
    truthB.position.set(n2.head.x - 20, n2.head.y - 96); const tb = sstep(PO + 0.15, PO + 0.5, t); truthB.alpha = tb; truthB.scale.set(lerp(0.5, 0.95, easeOutBack(tb)));
    badges[2].alpha = sstep(PO + 0.2, PO + 0.6, t);
    // truth travels to 小虎 as clear light
    const L4 = links[TEACH.e], ft = easeIO(clamp((t - TEACH.t0) / (TEACH.t1 - TEACH.t0)));
    drawProgress(L4, 0, t > TEACH.t0 ? ft : 0, 0x7fe0ff, 8, 0.95);
    if (t > TEACH.t0) { L4.hot.moveTo(0, 0); }
    const cp = at(L4.pts, ft); fx.comet.position.set(cp.x, cp.y); fx.comet.scale.set(0.45); fx.comet.alpha = (t > TEACH.t0 ? 1 : 0) * (1 - sstep(TEACH.t1, TEACH.t1 + 0.4, t));
    fx.flash4.position.set(n4.head.x, n4.head.y); fx.flash4.scale.set(lerp(0.4, 1.6, sstep(TEACH.t1, TEACH.t1 + 0.7, t))); fx.flash4.alpha = sstep(TEACH.t1 - 0.05, TEACH.t1 + 0.05, t) * (1 - sstep(TEACH.t1 + 0.2, TEACH.t1 + 1, t));
    glow4.outerStrength = 2.5 * sstep(TEACH.t1, TEACH.t1 + 0.3, t) * (1 - sstep(TEACH.t1 + 0.6, TEACH.t1 + 2, t) * 0.6);
    badges[4].alpha = sstep(TEACH.t1, TEACH.t1 + 0.4, t);
    truthB4.position.set(n4.head.x + 10, n4.head.y - 66); const t4 = sstep(TEACH.t1 + 0.1, TEACH.t1 + 0.45, t) * (1 - sstep(DUSK1 - 1.5, DUSK1 - 0.5, t)); truthB4.alpha = t4; truthB4.scale.set(lerp(0.5, 0.85, easeOutBack(t4)));
    truthB.alpha *= 1 - sstep(DUSK1 - 1.5, DUSK1 - 0.5, t);
    for (const l of lamps) l.alpha = sstep(DUSK0 + 0.5, DUSK1 - 1, t) * (0.85 + 0.15 * Math.sin(t * 6 + l.x));

    // magnifier: lens follows the resident under study, the scene bulges inside it
    let ma = 0, mi = 1;
    for (const [a, b, i] of MAG) { const v = sstep(a, a + 0.6, t) * (1 - sstep(b - 0.6, b, t)); if (v > ma) { ma = v; mi = i; } }
    const target = mi === 2 && t > 11.8 && t < PO ? { x: R2.b.x, y: R2.b.y } : { x: NODES[mi].head.x, y: NODES[mi].head.y + 10 };
    const sp = toScreen(target), Rlens = Math.min(W, H) * (portrait ? 0.2 : 0.13);
    mag.position.set(sp.x + 6, sp.y + 4); mag.alpha = ma; mag.scale.set(lerp(1.3, 1, easeOutBack(ma)));
    if (mag.R !== Rlens) { drawMag(Rlens); mag.R = Rlens; }
    world.filterArea = new P.Rectangle(0, 0, W, H);
    lens.center = { x: clamp(sp.x / W), y: clamp(sp.y / H) }; lens.radius = Rlens; lens.strength = 0.42 * ma;
  }

  // ---------------------------------------------------------------- loop
  const DT = 1 / 60;
  if (FREEZE !== null) { while (time < FREEZE) simulate(DT); ui(time); draw(time); }
  let wall = performance.now(), acc = 0;
  app.ticker.add(() => {
    const now = performance.now(), d = Math.min(0.1, (now - wall) / 1000); wall = now;
    if (FREEZE !== null) { draw(time); return; }
    if (MANUAL) return;
    acc += d; while (acc >= DT) { simulate(DT); acc -= DT; }
    if (LOOP && time > RESTART) { location.reload(); return; }
    ui(time); draw(time);
  });
  const advance = (sec) => { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) simulate(DT); ui(time); draw(time); app.renderer.render(app.stage); return time; };
  window.__sample = { get time() { return time; }, ready: true, app, advance };
})();
