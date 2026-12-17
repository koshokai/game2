/* 谣言实验室 · 画面样片
   一段约 20 秒的脚本演出：村子静静的 → 镜头推到张伯 → 谣言墨烟沿两条小路渗开
   → 孙爷爷识破（朱砂“破”印）→ 天色转暮。
   山、树、屋、人都是从公有领域（CC0）的博物馆水墨画里抠出来的，见 CREDITS.md。
   参数：?t=秒 冻结在某一时刻；?noloop 播完不重来。 */
(async () => {
  "use strict";
  const P = window.PIXI, F = window.PIXI.filters;
  const q = new URLSearchParams(location.search);
  const FREEZE = q.has("t") ? parseFloat(q.get("t")) : null;
  const LOOP = !q.has("noloop");
  const END = 20.5, RESTART = 23.5;

  // ---------------------------------------------------------------- utils
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutBack = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lerpColor = (a, b, t) => {
    const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
    return (Math.round(lerp(ar, br, t)) << 16) | (Math.round(lerp(ag, bg, t)) << 8) | Math.round(lerp(ab, bb, t));
  };
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  // tileable value noise / fbm
  function noiseField(N, cells, seed) {
    const r = mulberry(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(N * N);
    const f = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const gx = (x / N) * cells, gy = (y / N) * cells, x0 = Math.floor(gx), y0 = Math.floor(gy), tx = f(gx - x0), ty = f(gy - y0);
      const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
      out[y * N + x] = lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
    }
    return out;
  }
  function fbm(N, cells, oct, seed) {
    const out = new Float32Array(N * N); let amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) { const n = noiseField(N, cells << o, seed + o * 101); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; tot += amp; amp *= 0.5; }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  }

  // ---------------------------------------------------------------- fonts + art
  await Promise.all(["400 40px MaShan", "400 40px ZhiMang", "500 16px Serif", "700 16px Serif"].map((f) => document.fonts.load(f, "谣言破信")));
  const imgs = {};
  await Promise.all(Object.keys(window.ART).map(async (k) => { const im = new Image(); im.src = window.ART[k]; await im.decode(); imgs[k] = im; }));
  const T = {};
  for (const k in imgs) T[k] = P.Texture.from(imgs[k]);

  // ---------------------------------------------------------------- procedural textures
  function canvasTex(c, repeat) { const t = P.Texture.from(c); if (repeat) t.source.addressMode = "repeat"; return t; }
  function puffTex(seed) {
    const N = 128, n = fbm(N, 4, 4, seed), c = mk(N, N), g = c.getContext("2d"), id = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (x - N / 2) / (N / 2), dy = (y - N / 2) / (N / 2), r = Math.sqrt(dx * dx + dy * dy);
      const v = clamp((n[y * N + x] * 1.5 - 0.32) * (1 - sstep(0.35, 1, r)) * 1.7);
      const i = (y * N + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = v * 255;
    }
    g.putImageData(id, 0, 0); return canvasTex(c);
  }
  const PUFFS = [11, 23, 37, 51].map(puffTex);
  function mistTex(seed) {
    const N = 256, n = fbm(N, 3, 5, seed), c = mk(512, 160), g = c.getContext("2d"), s = mk(N, N), sg = s.getContext("2d"), id = sg.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (x - N / 2) / (N / 2), dy = (y - N / 2) / (N / 2), r = Math.sqrt(dx * dx + dy * dy);
      const v = clamp((n[y * N + x] * 1.6 - 0.45) * (1 - sstep(0.2, 1, r)) * 2.2);
      const i = (y * N + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = v * 255;
    }
    sg.putImageData(id, 0, 0); g.drawImage(s, 0, 0, 512, 160); return canvasTex(c);
  }
  const MISTS = [7, 19, 29].map(mistTex);
  const dispTex = (() => {
    const N = 256, a = fbm(N, 4, 4, 5), b = fbm(N, 4, 4, 77), c = mk(N, N), g = c.getContext("2d"), id = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { id.data[i * 4] = a[i] * 255; id.data[i * 4 + 1] = b[i] * 255; id.data[i * 4 + 2] = 128; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0); return canvasTex(c, true);
  })();
  // dry-brush edge lines of a footpath: long strokes that fade in and out, a few grass ticks
  const pathEdgeTex = (() => {
    const W = 1024, H = 48, c = mk(W, H), g = c.getContext("2d"), r = mulberry(9);
    const wave = (ph, f) => (x) => Math.sin(x * f + ph) * 0.5 + Math.sin(x * f * 2.7 + ph * 1.7) * 0.3 + Math.sin(x * f * 6.1 + ph * 0.3) * 0.2;
    for (const side of [0, 1]) for (let k = 0; k < 2; k++) {
      const yb = side ? H - 9 - k * 3 : 9 + k * 3, wv = wave(r() * 9, 0.003 + r() * 0.003), wa = wave(r() * 9, 0.0016 + r() * 0.002);
      for (let x = 0; x < W; x += 1.5) {
        const a = clamp(wa(x) * 1.2 + 0.45 - k * 0.35); if (a <= 0.02) continue;
        g.fillStyle = `rgba(255,255,255,${a * 0.75})`; g.beginPath(); g.ellipse(x, yb + wv(x) * 3, 2, 0.5 + a * 1.6, 0, 0, 6.29); g.fill();
      }
    }
    for (let k = 0; k < 30; k++) {
      const x = r() * W, side = r() < 0.5, y = side ? H - 8 : 8;
      g.strokeStyle = `rgba(255,255,255,${0.45 + r() * 0.45})`; g.lineWidth = 0.8 + r() * 1.2; g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 4, y + (side ? 1 : -1) * 4, x + (r() - 0.5) * 8, y + (side ? 1 : -1) * (5 + r() * 8)); g.stroke();
    }
    return canvasTex(c, true);
  })();
  const bandTex = (() => {
    const W = 256, H = 64, n = fbm(256, 8, 3, 3), c = mk(W, H), g = c.getContext("2d"), id = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = 1 - Math.abs((y - H / 2) / (H / 2)), nn = n[(y * 4 % 256) * 256 + x];
      const v = clamp(sstep(0.05, 0.6, e) * (0.55 + nn * 0.7));
      const i = (y * W + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = v * 255;
    }
    g.putImageData(id, 0, 0); return canvasTex(c, true);
  })();
  const dotTex = (() => {
    const c = mk(32, 32), g = c.getContext("2d"), r = mulberry(4); g.fillStyle = "#fff";
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, q = 9 + r() * 5; g.lineTo(16 + Math.cos(a) * q * 1.2, 16 + Math.sin(a) * q * 0.7); } g.fill();
    return canvasTex(c);
  })();
  const glowTex = (() => {
    const c = mk(256, 256), g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.55)"); gr.addColorStop(0.6, "rgba(255,255,255,.14)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return canvasTex(c);
  })();
  const ringTex = (() => {
    const N = 256, c = mk(N, N), g = c.getContext("2d"), r = mulberry(12);
    for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(255,255,255,${0.2 + r() * 0.4})`; g.lineWidth = 2 + r() * 6; g.beginPath(); const a0 = r() * 6.28; g.arc(128, 128, 104 + r() * 12, a0, a0 + 2 + r() * 3.5); g.stroke(); }
    return canvasTex(c);
  })();
  const grainTex = (() => {
    const N = 256, n = fbm(N, 64, 2, 31), c = mk(N, N), g = c.getContext("2d"), id = g.createImageData(N, N), r = mulberry(3);
    for (let i = 0; i < N * N; i++) { const v = 255 - (n[i] * 26 + r() * 16); id.data[i * 4] = v; id.data[i * 4 + 1] = v - 2; id.data[i * 4 + 2] = v - 6; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0);
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(120,100,80,${0.05 + r() * 0.08})`; g.lineWidth = 0.6; g.beginPath(); const x = r() * N, y = r() * N, a = r() * 6.28, l = 10 + r() * 50; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + 4, y + Math.sin(a) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    return canvasTex(c, true);
  })();
  const vignetteTex = (() => {
    const c = mk(512, 512), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512);
    const gr = g.createRadialGradient(256, 236, 120, 256, 256, 380);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(200,180,160,.35)"); gr.addColorStop(1, "rgba(70,50,44,1)");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512); return canvasTex(c);
  })();
  const duskTex = (() => {
    const c = mk(4, 256), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#eab37a"); gr.addColorStop(0.4, "#c79a7e"); gr.addColorStop(0.75, "#6f6780"); gr.addColorStop(1, "#38364c");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return canvasTex(c);
  })();
  function sealTex(ch, color, seed) {
    const N = 256, c = mk(N, N), g = c.getContext("2d"), r = mulberry(seed), n = fbm(N, 16, 3, seed);
    g.fillStyle = color; g.beginPath(); g.roundRect(18, 18, N - 36, N - 36, 18); g.fill();
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = 7; g.strokeStyle = "#000"; g.beginPath(); g.roundRect(36, 36, N - 72, N - 72, 8); g.stroke();
    g.font = "400 172px MaShan"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.fillText(ch, N / 2 + 2, N / 2 + 12);
    const id = g.getImageData(0, 0, N, N);
    for (let i = 0; i < N * N; i++) { const v = n[i]; if (v < 0.36) id.data[i * 4 + 3] *= clamp((v - 0.24) / 0.12); else id.data[i * 4 + 3] *= 0.82 + r() * 0.18; }
    g.globalCompositeOperation = "source-over"; g.putImageData(id, 0, 0);
    return canvasTex(c);
  }
  const SEAL_PO = sealTex("破", "#b8361f", 8);
  const SEAL_XIN = sealTex("信", "#3d2250", 14);

  // rice-paper texture for the DOM panels, sampled from the painting's own silk
  (() => {
    const c = mk(360, 360), g = c.getContext("2d"), r = mulberry(21);
    g.fillStyle = "#f2e9d6"; g.fillRect(0, 0, 360, 360);
    g.globalAlpha = 0.16; g.drawImage(imgs.ground_silk, 300, 200, 420, 420, 0, 0, 360, 360);
    g.globalAlpha = 1;
    for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(150,128,100,${0.05 + r() * 0.1})`; g.lineWidth = 0.5 + r() * 0.6; g.beginPath(); const x = r() * 360, y = r() * 360, a = r() * 6.28, l = 8 + r() * 40; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * l / 2, y + Math.sin(a + 0.5) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    document.documentElement.style.setProperty("--paper-tex", `url(${c.toDataURL("image/jpeg", 0.85)})`);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='300' viewBox='0 0 600 300' preserveAspectRatio='none'><filter id='f' x='-3%' y='-3%' width='106%' height='106%'><feTurbulence type='fractalNoise' baseFrequency='0.06' numOctaves='3' seed='3'/><feDisplacementMap in='SourceGraphic' scale='9'/></filter><rect x='5' y='5' width='590' height='290' rx='2' fill='black' filter='url(#f)'/></svg>`;
    document.documentElement.style.setProperty("--deckle", `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  })();

  // ---------------------------------------------------------------- app
  const app = new P.Application();
  await app.init({ resizeTo: window, antialias: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, background: 0xd9ccb2, preference: "webgl" });
  document.getElementById("stage").appendChild(app.canvas);

  const root = new P.Container();
  app.stage.addChild(root);
  const grade = new F.AdjustmentFilter({ gamma: 1, saturation: 0.92, contrast: 1.04, brightness: 1.02 });
  const rays = new F.GodrayFilter({ angle: 28, gain: 0.32, lacunarity: 2.2, parallel: true, alpha: 0 });
  root.filters = [grade, rays];

  const ground = new P.Sprite(T.ground_silk);
  root.addChild(ground);
  const sun = new P.Sprite(glowTex); sun.anchor.set(0.5); sun.blendMode = "screen"; sun.tint = 0xfff1d6; root.addChild(sun);

  const REF = { x: 800, y: 900 };
  const layers = [];
  function layer(p, blur) {
    const c = new P.Container(); c.p = p; root.addChild(c); layers.push(c);
    if (blur) { c.blurF = new P.BlurFilter({ strength: blur, quality: 3 }); c.filters = [c.blurF]; }
    return c;
  }
  const far = layer(0.18, 1.2), mid = layer(0.42, 0.6), mistBack = layer(0.6), village = layer(1), fg = layer(1.38, 4.5), mistFront = layer(1.7);
  { const named = { far, mid, mistBack, village, fg, mistFront }; for (const h of (q.get("hide") || "").split(",")) if (named[h]) named[h].visible = false; }

  function sprite(tex, x, y, w, o = {}) {
    const s = new P.Sprite(tex); s.anchor.set(o.ax ?? 0.5, o.ay ?? 1); s.position.set(x, y);
    const k = w / tex.width; s.scale.set(o.flip ? -k : k, k); s.alpha = o.alpha ?? 1; if (o.tint) s.tint = o.tint;
    (o.parent || village).addChild(s); return s;
  }
  // mesh that sways like a figure breathing or a tree in wind
  const swayers = [];
  function swayMesh(tex, x, y, h, o = {}) {
    const wrap = new P.Container(); wrap.position.set(x, y);
    const k = h / tex.height; wrap.scale.set(o.flip ? -k : k, k);
    const m = new P.MeshPlane({ texture: tex, verticesX: 5, verticesY: 9 });
    m.position.set(-tex.width * (o.ax ?? 0.5), -tex.height); wrap.addChild(m);
    wrap.alpha = o.alpha ?? 1; (o.parent || village).addChild(wrap);
    const buf = m.geometry.attributes.aPosition.buffer;
    const sw = { wrap, mesh: m, buf, base: Float32Array.from(buf.data), w: tex.width, h: tex.height, amp: o.amp ?? 0.012, breathe: o.breathe ?? 0, freq: o.freq ?? 0.6, ph: o.ph ?? 0, gust: o.gust ?? 0 };
    swayers.push(sw); return sw;
  }
  function updateSway(t) {
    for (const s of swayers) {
      const d = s.buf.data, b = s.base;
      const g = s.gust ? Math.sin(t * 0.23 + s.ph) * 0.5 + 0.5 : 1;
      for (let i = 0; i < d.length; i += 2) {
        const u = 1 - b[i + 1] / s.h; // 0 feet .. 1 top
        const k = u * u;
        const sway = (Math.sin(t * s.freq + s.ph + u * 1.2) * (0.6 + 0.4 * g) + Math.sin(t * s.freq * 2.3 + s.ph * 2) * 0.25) * s.amp * s.h * k;
        d[i] = b[i] + sway;
        d[i + 1] = s.h - (s.h - b[i + 1]) * (1 + s.breathe * Math.sin(t * 1.25 + s.ph) * u);
      }
      s.buf.update();
    }
  }

  // ---------------------------------------------------------------- the painting
  // far mountains and mid crags
  sprite(T.far_motonobu, 180, 600, 1500, { parent: far, alpha: 0.42 });
  sprite(T.far_soami, 1400, 560, 1500, { parent: far, alpha: 0.4 });
  sprite(T.peak_gaho, 860, 640, 1150, { parent: far, alpha: 0.34 });
  sprite(T.crags_kyosai, 40, 960, 760, { parent: mid, alpha: 0.82 });
  sprite(T.peak_kano, 1560, 800, 700, { parent: mid, alpha: 0.6 });
  sprite(T.grove_motonobu, 860, 700, 1000, { parent: mid, alpha: 0.5 });

  const mists = [];
  function addMist(parent, x, y, w, a, v, i) { const s = new P.Sprite(MISTS[i % 3]); s.anchor.set(0.5); s.position.set(x, y); s.scale.set(w / 512, (w / 512) * 0.9); s.alpha = a; s.tint = 0xf7f1e6; s.v = v; s.x0 = x; parent.addChild(s); mists.push(s); return s; }
  addMist(mistBack, 300, 690, 1100, 0.75, 7, 0); addMist(mistBack, 1300, 640, 1200, 0.7, -5, 1); addMist(mistBack, 800, 560, 1400, 0.55, 4, 2);
  addMist(mistBack, -200, 820, 900, 0.5, 6, 1); addMist(mistBack, 1750, 860, 900, 0.5, -6, 0);

  // village plane
  const pathLayer = new P.Container(), backLayer = new P.Container(), houseLayer = new P.Container(), stainLayer = new P.Container(),
    figLayer = new P.Container(), smokeLayer = new P.Container(), fxLayer = new P.Container();
  village.addChild(pathLayer, backLayer, houseLayer, stainLayer, figLayer, smokeLayer, fxLayer);
  { const named = { pathLayer, backLayer, houseLayer, figLayer, smokeLayer, fxLayer }; for (const h of (q.get("hide") || "").split(",")) if (named[h]) named[h].renderable = false; }

  // ground washes that hold the village together, a stream with sand banks
  const groundLayer = new P.Container(); village.addChildAt(groundLayer, 0);
  for (const [x, y, w, h, a] of [[800, 790, 760, 200, 0.16], [470, 930, 560, 190, 0.15], [1120, 960, 600, 200, 0.15], [640, 1250, 560, 170, 0.14], [1080, 1265, 560, 170, 0.14], [260, 1110, 420, 160, 0.13], [850, 1080, 1300, 420, 0.07]]) {
    const s = new P.Sprite(PUFFS[(x + y) % 4]); s.anchor.set(0.5); s.position.set(x, y); s.width = w; s.height = h; s.tint = 0x4f453c; s.alpha = a; groundLayer.addChild(s);
  }
  const streamPts = [[960, 990], [930, 1060], [890, 1140], [860, 1215], [850, 1290], [820, 1380], [790, 1480], [740, 1620], [700, 1760]].map(([x, y]) => new P.Point(x, y));
  const stream = new P.MeshRope({ texture: bandTex, points: streamPts, textureScale: 1, width: 86 }); stream.tint = 0xf3ecdc; stream.alpha = 0.34; groundLayer.addChild(stream);
  const ripple = new P.MeshRope({ texture: pathEdgeTex, points: streamPts.map((p) => p.clone()), textureScale: 1, width: 70 }); ripple.tint = 0x3a3836; ripple.alpha = 0.3; groundLayer.addChild(ripple);
  sprite(T.banks_soami, 1010, 1180, 380, { parent: groundLayer, alpha: 0.75 });
  sprite(T.banks_soami, 690, 1420, 440, { parent: groundLayer, alpha: 0.7, flip: true });
  sprite(T.boat_soami, 770, 1530, 150, { parent: groundLayer, alpha: 0.85 });

  sprite(T.village_soami, 1150, 720, 640, { parent: backLayer, alpha: 0.82 });
  sprite(T.cliff_hogai, 170, 1060, 470, { parent: backLayer, alpha: 0.9 });
  swayMesh(T.trees_tangyin, 1360, 1030, 420, { parent: backLayer, amp: 0.006, freq: 0.5, ph: 1, gust: 1, alpha: 0.85 });
  swayMesh(T.willow_gaho, 1230, 1255, 260, { parent: backLayer, amp: 0.02, freq: 0.7, ph: 2.2, gust: 1 });
  sprite(T.rocks_hogai, 470, 1470, 480, { parent: backLayer, alpha: 0.9 });

  const NODES = [
    { name: "阿强", fig: "fig_fisher", house: "house_gaho", hx: 770, hy: 775, hw: 360, fx: 880, fy: 810, fh: 180 },
    { name: "张伯", fig: "fig_hanshan", house: "hut_gaho", hx: 440, hy: 915, hw: 280, fx: 605, fy: 945, fh: 170 },
    { name: "孙爷爷", fig: "fig_jurojin", house: "house_gaho", flip: true, hx: 1150, hy: 945, hw: 330, fx: 1040, fy: 975, fh: 158 },
    { name: "周老师", fig: "fig_sage", house: "hut_gaho", flip: true, hx: 575, hy: 1195, hw: 250, fx: 660, fy: 1225, fh: 172 },
    { name: "小虎", fig: "fig_shide", fx: 1040, fy: 1235, fh: 176 },
    { name: "钱厨子", fig: "fig_susi", fx: 300, fy: 1095, fh: 150, flip: true },
  ];
  const EDGES = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 5]];
  NODES.forEach((n, i) => {
    if (n.house) n.houseS = sprite(T[n.house], n.hx, n.hy, n.hw, { parent: houseLayer, flip: n.flip });
    const sh = new P.Sprite(PUFFS[i % 4]); sh.anchor.set(0.5); sh.position.set(n.fx, n.fy - 4); sh.scale.set(n.fh / 150, n.fh / 600); sh.tint = 0x3a302a; sh.alpha = 0.32; figLayer.addChild(sh);
    n.sw = swayMesh(T[n.fig], n.fx, n.fy, n.fh, { parent: figLayer, amp: 0.006, breathe: 0.012, freq: 0.9 + i * 0.07, ph: i * 1.7, flip: n.flip });
    n.tint = 1; n.bel = i === 0 ? 1 : 0; n.saw = 0;
  });

  // footpaths: pale worn band + broken dry-brush edges + moss dots
  function curve(a, b, seed) {
    const r = mulberry(seed), A = { x: a.fx, y: a.fy + 6 }, B = { x: b.fx, y: b.fy + 6 };
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
    const off = (seed === 31 ? 0.04 : (r() - 0.5) * 0.36) * L, cx = mx - (dy / L) * off, cy = my + (dx / L) * off;
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, u = 1 - t;
      const w = Math.sin(t * Math.PI * 3 + seed) * 4 * Math.sin(t * Math.PI);
      pts.push(new P.Point(u * u * A.x + 2 * u * t * cx + t * t * B.x + w * (-dy / L), u * u * A.y + 2 * u * t * cy + t * t * B.y + w * (dx / L)));
    }
    return pts;
  }
  const paths = EDGES.map(([a, b], i) => {
    const pts = curve(NODES[a], NODES[b], i === 4 ? 31 : i * 7 + 3);
    const band = new P.MeshRope({ texture: bandTex, points: pts, textureScale: 1, width: 30 });
    band.tint = 0xf1e8d4; band.alpha = 0.3; pathLayer.addChild(band);
    const edge = new P.MeshRope({ texture: pathEdgeTex, points: pts.map((p) => p.clone()), textureScale: 1 });
    edge.tint = 0x2a2420; edge.alpha = 0.42; pathLayer.addChild(edge);
    const r = mulberry(i + 40);
    for (let k = 0; k < 9; k++) {
      const j = 2 + Math.floor(r() * 44), p = pts[j], q2 = pts[j + 1], dx = q2.x - p.x, dy = q2.y - p.y, l = Math.hypot(dx, dy) || 1, side = r() < 0.5 ? -1 : 1;
      const d = new P.Sprite(dotTex); d.anchor.set(0.5); d.position.set(p.x - (dy / l) * 17 * side, p.y + (dx / l) * 17 * side); d.scale.set(0.14 + r() * 0.16); d.rotation = r() * 3; d.tint = 0x1d1a18; d.alpha = 0.55 + r() * 0.35; pathLayer.addChild(d);
    }
    // overlays revealed as the rumour / the debunk travels
    const ink = pts.map((p) => p.clone());
    const stain = new P.MeshRope({ texture: bandTex, points: ink, textureScale: 1, width: 40 }); stain.tint = 0x2c1838; stain.alpha = 0; pathLayer.addChild(stain);
    const lit = pts.map((p) => p.clone());
    const light = new P.MeshRope({ texture: pathEdgeTex, points: lit, textureScale: 1, width: 36 }); light.tint = 0xc23b22; light.alpha = 0; pathLayer.addChild(light);
    return { a: EDGES[i][0], b: EDGES[i][1], pts, ink, stain, lit, light };
  });
  { const m = paths[4].pts[24], d = paths[4].pts[30], ang = Math.atan2(d.y - m.y, d.x - m.x);
    const br = sprite(T.bridge_renyi, m.x + 6, m.y + 34, 300, { parent: pathLayer, alpha: 0.92 }); br.rotation = ang * 0.5; }
  function reveal(src, dst, from, to) { // show the part of the path between fractions [from, to]
    const n = src.length - 1, ip = (f) => { const x = clamp(f) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i; return [lerp(src[i].x, src[i + 1].x, t), lerp(src[i].y, src[i + 1].y, t)]; };
    for (let i = 0; i <= n; i++) { const f = lerp(from, to, i / n), [x, y] = ip(f); dst[i].x = x; dst[i].y = y; }
  }
  const pathAt = (pts, f) => { const n = pts.length - 1, x = clamp(f) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i; return { x: lerp(pts[i].x, pts[i + 1].x, t), y: lerp(pts[i].y, pts[i + 1].y, t) }; };

  // foreground
  swayMesh(T.trees_renyi, 90, 1560, 760, { parent: fg, amp: 0.008, freq: 0.45, ph: 0.4, gust: 1 });
  swayMesh(T.pine_gaho, 1530, 1530, 620, { parent: fg, amp: 0.005, freq: 0.4, ph: 2.1, gust: 1 });
  addMist(mistFront, 600, 1480, 1500, 0.55, 9, 2); addMist(mistFront, 1500, 1420, 1100, 0.45, -7, 0);

  // smoke (the rumour): noise-displaced puffs
  const dispSprite = new P.Sprite(dispTex); dispSprite.renderable = false; dispSprite.scale.set(1.6); village.addChild(dispSprite);
  const smokeDisp = new P.DisplacementFilter({ sprite: dispSprite, scale: 46 });
  smokeLayer.filters = [smokeDisp];
  stainLayer.filters = [smokeDisp];

  // cinnabar fx at the debunk
  const fx = {
    wash: new P.Sprite(glowTex), core: new P.Sprite(glowTex), ring: new P.Sprite(ringTex), ring2: new P.Sprite(ringTex),
    seal: new P.Sprite(SEAL_PO), head: new P.Sprite(glowTex), ring4: new P.Sprite(ringTex),
  };
  for (const k in fx) { fx[k].anchor.set(0.5); fx[k].alpha = 0; fxLayer.addChild(fx[k]); }
  fx.wash.tint = 0xc8402a; fx.core.tint = 0xffd9a0; fx.core.blendMode = "add"; fx.ring.tint = 0xb8361f; fx.ring2.tint = 0xb8361f; fx.ring4.tint = 0xb8361f;
  fx.head.tint = 0xff7a3a; fx.head.blendMode = "add";
  const glowF = new F.GlowFilter({ distance: 18, outerStrength: 0, innerStrength: 0, color: 0xd2452a, quality: 0.25, alpha: 1 });
  NODES[2].sw.wrap.filters = [glowF];
  const believerSeal = new P.Sprite(SEAL_XIN); believerSeal.anchor.set(0.5); believerSeal.alpha = 0; fxLayer.addChild(believerSeal);
  const believerSeal0 = new P.Sprite(SEAL_XIN); believerSeal0.anchor.set(0.5); believerSeal0.alpha = 0.9; fxLayer.addChild(believerSeal0);

  // window lights at dusk
  const lamps = NODES.filter((n) => n.house).map((n, i) => {
    const s = new P.Sprite(glowTex); s.anchor.set(0.5); s.blendMode = "add"; s.tint = 0xffa44a; s.alpha = 0;
    s.position.set(n.hx + (n.flip ? 30 : -30), n.hy - n.hw * 0.17); s.scale.set(n.hw / 900); s.ph = i * 2.1; houseLayer.addChild(s); return s;
  });

  // screen overlays: dusk wash, paper grain, vignette
  const over = new P.Container(); app.stage.addChild(over);
  const dusk = new P.Sprite(duskTex); dusk.blendMode = "multiply"; dusk.alpha = 0; over.addChild(dusk);
  const grain = new P.TilingSprite({ texture: grainTex, width: 10, height: 10 }); grain.blendMode = "multiply"; grain.alpha = 0.55; over.addChild(grain);
  const vig = new P.Sprite(vignetteTex); vig.blendMode = "multiply"; vig.alpha = 0.75; over.addChild(vig);
  const flash = new P.Sprite(P.Texture.WHITE); flash.tint = 0xf1e8d4; flash.alpha = 1; over.addChild(flash);

  // ---------------------------------------------------------------- particles
  const parts = [];
  const prng = mulberry(77);
  function emit(o) {
    const s = new P.Sprite(PUFFS[Math.floor(prng() * 4)]); s.anchor.set(0.5); s.rotation = prng() * 6.28; s.tint = o.tint ?? (prng() < 0.6 ? 0x1b1320 : 0x3a2449); s.blendMode = o.blend || "normal";
    (o.parent || smokeLayer).addChild(s);
    parts.push({ s, x: o.x, y: o.y, vx: o.vx ?? 0, vy: o.vy ?? 0, life: 0, max: o.max ?? 3, s0: o.s0 ?? 0.15, s1: o.s1 ?? 0.6, a: o.a ?? 0.5, vr: (prng() - 0.5) * 0.4, burn: 0, edge: o.edge ?? -1, f: o.f ?? 0, keep: o.keep });
  }
  function stepParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life += dt * (p.burn ? 2.6 : 1);
      if (p.life >= p.max) { p.s.destroy(); parts.splice(i, 1); continue; }
      const u = p.life / p.max;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985;
      if (p.burn) { p.vy -= 26 * dt; p.s.tint = lerpColor(0x2a1636, 0xb8432c, clamp(p.burn * 3)); p.burn += dt; }
      p.s.position.set(p.x, p.y); p.s.rotation += p.vr * dt;
      p.s.scale.set(lerp(p.s0, p.s1, Math.sqrt(u)));
      p.s.alpha = p.a * sstep(0, 0.15, u) * (1 - sstep(p.keep ? 0.85 : 0.45, 1, u)) * (p.burn ? Math.max(0, 0.55 - p.burn * 0.5) : 1);
    }
  }

  // ---------------------------------------------------------------- script
  // rumour on edge 0 (阿强→张伯) and edge 1 (阿强→孙爷爷)
  const R1 = { e: 0, t0: 7.4, t1: 10.4 }, R2 = { e: 1, t0: 8.0, t1: 11.9 };
  const PO = 13.0;                     // the 破 seal lands
  const TEACH = { e: 3, t0: 14.0, t1: 15.8 }; // 孙爷爷 → 小虎
  const DUSK0 = 15.6, DUSK1 = 19.6;

  const cam = { x: 0, y: 0, zr: 1, shake: 0 };
  const node = (i, dy = -55) => ({ x: NODES[i].fx, y: NODES[i].fy + dy });
  const KEYS = [
    { t: 0, at: { x: 800, y: 930 }, zr: 1.0 },
    { t: 3.6, at: { x: 800, y: 925 }, zr: 1.04 },
    { t: 6.4, at: node(1, -70), zr: 1.9 },
    { t: 7.4, at: node(1, -66), zr: 1.95 },
    { t: 9.4, at: { x: 790, y: 880 }, zr: 1.42 },
    { t: 12.0, at: { x: 820, y: 890 }, zr: 1.36 },
    { t: 12.9, at: node(2, -62), zr: 1.95 },
    { t: 15.2, at: { x: 1000, y: 1010 }, zr: 1.55 },
    { t: 19.6, at: { x: 790, y: 860 }, zr: 0.94 },
  ];
  function camAt(t) {
    let i = 0; while (i < KEYS.length - 1 && KEYS[i + 1].t <= t) i++;
    const a = KEYS[i], b = KEYS[Math.min(i + 1, KEYS.length - 1)];
    const u = b === a ? 0 : easeIO(clamp((t - a.t) / (b.t - a.t)));
    return { x: lerp(a.at.x, b.at.x, u), y: lerp(a.at.y, b.at.y, u), zr: lerp(a.zr, b.zr, u) };
  }

  let time = 0, emitAcc = 0;
  function simulate(dt) {
    time += dt; const t = time;
    // rumour smoke travels along the two paths
    for (const R of [R1, R2]) {
      const E = paths[R.e]; let f = clamp((t - R.t0) / (R.t1 - R.t0)); f = easeIO(f) * 0.85 + f * 0.15;
      const retract = R === R2 ? sstep(PO, PO + 1.4, t) : 0;
      if (t > R.t0) {
        reveal(E.pts, E.ink, 0, f); E.stain.alpha = 0.16 * (1 - sstep(PO - 0.1, PO + 0.5, t) * (R === R2 ? 1 : 0));
        const rate = retract ? 0 : 26;
        E.acc = (E.acc || 0) + dt * rate;
        while (E.acc > 1) {
          E.acc -= 1;
          const ff = prng() < 0.6 ? f : f * prng(); const p = pathAt(E.pts, ff);
          emit({ x: p.x + (prng() - 0.5) * 18, y: p.y + (prng() - 0.5) * 12, vx: (prng() - 0.5) * 16, vy: -6 - prng() * 10, max: 2.4 + prng() * 2, s0: 0.14, s1: 0.5 + prng() * 0.55, a: 0.3, edge: R.e, f: ff });
          if (prng() < 0.18) emit({ x: p.x, y: p.y - 10, vx: (prng() - 0.5) * 24, vy: -24 - prng() * 22, max: 3.5, s0: 0.06, s1: 0.32, a: 0.22, edge: R.e, f: ff });
        }
      }
      // the believer's house is stained when the smoke arrives
      const nb = NODES[E.b];
      if (R === R1 && t > R.t1 - 0.2) {
        nb.bel = sstep(R.t1 - 0.2, R.t1 + 1.6, t);
        E.burst = (E.burst || 0) + dt * (t < R.t1 + 1.6 ? 40 : 3);
        while (E.burst > 1) { E.burst -= 1; const hx = nb.hx + (prng() - 0.5) * nb.hw * 0.8, hy = nb.hy - prng() * nb.hw * 0.45;
          emit({ x: hx, y: hy, vx: (prng() - 0.5) * 18, vy: -4 - prng() * 8, max: 3 + prng() * 2.5, s0: 0.2, s1: 0.7 + prng() * 0.6, a: t < R.t1 + 1.6 ? 0.5 : 0.28, parent: stainLayer, keep: true }); }
      }
      if (R === R2 && t > R.t1 - 0.3 && t < PO) { // creeping at 孙爷爷's door
        E.burst = (E.burst || 0) + dt * 14;
        while (E.burst > 1) { E.burst -= 1; emit({ x: nb.fx + (prng() - 0.5) * 70, y: nb.fy - prng() * 40, vx: (prng() - 0.5) * 10, vy: -5, max: 2.2, s0: 0.15, s1: 0.6, a: 0.38 }); }
      }
    }
    // 破: smoke near 孙爷爷 burns away into cinnabar sparks
    if (t >= PO && !simulate.burned) {
      simulate.burned = true;
      for (const p of parts) if (p.edge === R2.e || Math.hypot(p.x - NODES[2].fx, p.y - NODES[2].fy) < 160) p.burn = 0.01 + prng() * 0.2;
      for (let k = 0; k < 28; k++) { const a = prng() * 6.28, v = 80 + prng() * 170; emit({ x: NODES[2].fx, y: NODES[2].fy - NODES[2].fh * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, max: 0.7 + prng() * 0.7, s0: 0.02, s1: 0.06, a: 0.85, tint: 0xd8452a, parent: fxLayer }); }
    }
    if (t > PO && t < PO + 1.6) for (const p of parts) if (!p.burn && p.edge === R2.e && pathAt(paths[R2.e].pts, 0).x !== undefined && p.f > 1 - sstep(PO, PO + 1.4, t)) p.burn = 0.01;
    stepParts(dt);
  }

  // ---------------------------------------------------------------- DOM ui
  const $ = (id) => document.getElementById(id);
  const tagEls = NODES.map((n) => { const d = document.createElement("div"); d.className = "ntag"; d.textContent = n.name; $("tags").appendChild(d); return d; });
  let beat = -1;
  const BEATS = [
    [0, () => {}],
    [3.5, () => { $("title").classList.add("out"); }],
    [3.9, () => { $("hud").classList.add("on"); }],
    [4.5, () => { $("rumor").classList.add("on"); }],
    [5.0, () => { $("panel").classList.add("on"); }],
    [6.4, () => { $("card").classList.add("on"); }],
    [10.6, () => { const b = $("bel"); b.textContent = "2"; b.parentElement.classList.remove("flip"); void b.offsetWidth; b.parentElement.classList.add("flip"); $("steps").textContent = "7"; }],
    [10.9, () => {
      swap(() => {
        $("who-name").textContent = "孙爷爷"; $("who-role").textContent = "村东头 · 只认亲眼所见";
        $("motto").textContent = "“那年扫帚星一出来，就闹了旱灾。”";
        $("card-seal").textContent = "众"; $("card-name").textContent = "从众";
        $("card-line").textContent = "“全村都在传，连隔壁村都知道了——吃西瓜籽肚子里会长西瓜！就你还不信？”";
      });
    }],
    [PO, () => {
      $("panel").classList.add("debunk");
      swap(() => {
        $("who-role").textContent = "识破了！";
        $("motto").textContent = "“信的人多，不代表它是真的。”";
        $("card-seal").textContent = "破"; $("card-name").textContent = "识破 · 从众";
        $("card-line").textContent = "他把道理讲给了邻居小虎。这条小路，谣言走不通了。";
      });
    }],
    [16.4, () => { $("panel").classList.remove("on"); }],
    [17.2, () => { $("caption").classList.add("on"); }],
  ];
  function swap(fn) { const s = document.querySelector(".sheet"); s.classList.remove("fade-swap"); void s.offsetWidth; fn(); s.classList.add("fade-swap"); }
  function resetUI() {
    $("title").classList.remove("out"); for (const id of ["hud", "rumor", "panel", "card", "caption"]) $(id).classList.remove("on");
    $("panel").classList.remove("debunk"); $("bel").textContent = "1"; $("steps").textContent = "8";
    $("who-name").textContent = "张伯"; $("who-role").textContent = "隔壁的张伯 · 爱拿邻居举例";
    $("motto").textContent = "“我邻居就是这样，所以都这样。”";
    $("card-seal").textContent = "偏"; $("card-name").textContent = "以偏概全";
    $("card-line").textContent = "“我表哥和表姐都吞过西瓜籽，俩人都胖了——吃了籽的人全都会长西瓜！”";
    beat = -1;
  }
  function ui(t) { while (beat + 1 < BEATS.length && BEATS[beat + 1][0] <= t) { beat++; BEATS[beat][1](); } }

  // ---------------------------------------------------------------- frame
  function layout(t) {
    const W = app.screen.width, H = app.screen.height, portrait = H > W * 1.1;
    // free area not covered by the UI, the camera frames the village into it
    const top = portrait ? 118 : 70, bottom = portrait ? H - 236 : H - 40, right = portrait ? W : (W > 1000 ? W - 220 : W);
    const free = { x: 0, y: top, w: right, h: bottom - top };
    const B = portrait ? { w: 900, h: 760 } : { w: 1180, h: 900 };
    const baseZ = Math.min(free.w / B.w, free.h / B.h);
    const c = camAt(t);
    const sw = 1 + 0.012 * Math.sin(t * 0.21);
    cam.x = c.x + Math.sin(t * 0.17) * 9; cam.y = c.y + Math.sin(t * 0.13 + 1) * 6; cam.zr = c.zr * sw;
    const shake = Math.max(0, 1 - (t - PO) / 0.45) * (t >= PO ? 1 : 0);
    const shx = shake * Math.sin(t * 90) * 9, shy = shake * Math.cos(t * 77) * 7;
    const C = { x: free.x + free.w / 2 + shx, y: free.y + free.h * 0.5 + shy };
    for (const L of layers) {
      const s = baseZ * Math.pow(cam.zr, L.p);
      L.scale.set(s);
      L.position.set(C.x - s * (REF.x + (cam.x - REF.x) * L.p), C.y - s * (REF.y + (cam.y - REF.y) * L.p));
    }
    // ground: the empty silk of a 16th-century painting, slow drift
    const gs = Math.max(W / ground.texture.width, H / ground.texture.height) * 1.18;
    ground.scale.set(gs); ground.position.set((W - ground.texture.width * gs) / 2 - (cam.x - REF.x) * 0.04 * baseZ, (H - ground.texture.height * gs) / 2 - (cam.y - REF.y) * 0.04 * baseZ);
    const dk = sstep(DUSK0, DUSK1, t);
    sun.position.set(lerp(W * 0.25, W * 0.86, dk), lerp(H * 0.1, H * 0.3, dk)); sun.scale.set(Math.max(W, H) / 256 * lerp(1.3, 0.9, dk)); sun.alpha = lerp(0.5, 0.75, dk); sun.tint = lerpColor(0xfff3dc, 0xffb070, dk);
    dusk.width = W; dusk.height = H; dusk.alpha = 0.55 * dk;
    grain.width = W; grain.height = H; grain.tileScale.set(1.2);
    vig.width = W; vig.height = H; vig.alpha = 0.62 + 0.25 * dk;
    rays.alpha = 0.22 * dk; rays.time = t * 0.08; rays.enabled = dk > 0.01;
    grade.brightness = lerp(1.03, 0.86, dk); grade.contrast = lerp(1.04, 1.14, dk); grade.saturation = lerp(0.9, 1.05, dk);
    grade.red = lerp(1, 1.05, dk); grade.green = lerp(1, 0.96, dk); grade.blue = lerp(1, 0.94, dk); grade.gamma = lerp(1, 0.92, dk);
    // depth of field pulls with the camera
    const focus = sstep(1.1, 1.8, cam.zr);
    far.blurF.strength = 1.2 + focus * 2.6; mid.blurF.strength = 0.6 + focus * 2; fg.blurF.strength = 4.5 + focus * 2;
    for (const m of mists) { m.x = m.x0 + Math.sin(t * 0.05 * Math.sign(m.v) + m.x0) * 60 + t * m.v; m.tint = lerpColor(0xf7f1e6, 0xe2c6c4, dk); }
    dispSprite.position.set(t * 22, -t * 30);
    flash.width = W; flash.height = H; flash.alpha = 1 - sstep(0, 1.4, t);
    return { W, H, baseZ };
  }

  function draw(t) {
    const { baseZ } = layout(t);
    updateSway(t);
    // believers darken, the debunker glows
    for (const [i, n] of NODES.entries()) {
      const b = n.bel;
      n.sw.mesh.tint = lerpColor(0xffffff, 0xb59fc4, b * 0.8);
      if (n.houseS) n.houseS.tint = lerpColor(0xffffff, 0x8f7ca0, b * 0.75);
      const tag = tagEls[i], s = village.scale.x;
      const x = village.x + n.fx * s, y = village.y + (n.fy + 8) * s;
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0) scale(${clamp(0.9 + (s / baseZ - 1) * 0.15, 0.9, 1.15)})`;
      tag.style.opacity = String(sstep(2.5, 4, t) * (1 - sstep(DUSK0 + 1, DUSK1, t) * 0.4));
      tag.classList.toggle("bel", b > 0.5); tag.classList.toggle("saw", i === 2 && t > PO + 0.2);
    }
    // the believer seals
    const n0 = NODES[0], n1 = NODES[1], n2 = NODES[2], n4 = NODES[4];
    believerSeal0.position.set(n0.fx + 52, n0.fy - n0.fh - 8); believerSeal0.scale.set(0.16); believerSeal0.rotation = -0.08;
    const bs = sstep(R1.t1 + 0.1, R1.t1 + 0.5, t);
    believerSeal.position.set(n1.fx + 46, n1.fy - n1.fh - 6); believerSeal.scale.set(lerp(0.4, 0.15, easeOutBack(bs))); believerSeal.alpha = bs * 0.92; believerSeal.rotation = 0.06;
    // 破
    const g0 = sstep(PO - 0.5, PO, t) * (1 - sstep(PO + 2.5, PO + 4.5, t));
    const cy2 = n2.fy - n2.fh * 0.5; fx.wash.position.set(n2.fx, cy2); fx.wash.scale.set(lerp(0.6, 2.2, sstep(PO - 0.5, PO + 1.2, t))); fx.wash.alpha = 0.13 * g0;
    fx.core.position.set(n2.fx, cy2); fx.core.scale.set(lerp(0.3, 0.9, sstep(PO - 0.5, PO + 0.3, t))); fx.core.alpha = 0.45 * g0 * (1 - sstep(PO + 0.3, PO + 1.6, t) * 0.8);
    const r1 = sstep(PO, PO + 1.1, t);
    fx.ring.position.set(n2.fx, cy2); fx.ring.scale.set(lerp(0.3, 1.6, Math.sqrt(r1))); fx.ring.alpha = (t > PO ? 1 : 0) * (1 - r1) * 0.85; fx.ring.rotation = t * 0.3;
    const r2 = sstep(PO + 0.25, PO + 1.6, t);
    fx.ring2.position.set(n2.fx, cy2); fx.ring2.scale.set(lerp(0.2, 2.3, Math.sqrt(r2))); fx.ring2.alpha = (t > PO + 0.25 ? 1 : 0) * (1 - r2) * 0.6; fx.ring2.rotation = -t * 0.2;
    const st = clamp((t - (PO - 0.3)) / 0.3);
    fx.seal.position.set(n2.fx + 58, n2.fy - n2.fh - 4); fx.seal.rotation = lerp(-0.3, -0.07, easeOutBack(st));
    fx.seal.scale.set(t < PO - 0.3 ? 0 : lerp(0.95, 0.27, easeOutBack(st))); fx.seal.alpha = sstep(PO - 0.3, PO - 0.15, t);
    glowF.outerStrength = 3 * g0 + 0.6 * sstep(PO, PO + 1, t) * (1 - sstep(DUSK0, DUSK1, t)); glowF.innerStrength = 0;
    // the debunk travels to 小虎
    const E = paths[TEACH.e]; const ft = easeIO(clamp((t - TEACH.t0) / (TEACH.t1 - TEACH.t0)));
    if (t > TEACH.t0) { reveal(E.pts, E.lit, 0, ft); E.light.alpha = 0.95; }
    else E.light.alpha = 0;
    const hp = pathAt(E.pts, ft); fx.head.position.set(hp.x, hp.y - 8); fx.head.scale.set(0.5); fx.head.alpha = (t > TEACH.t0 ? 1 : 0) * (1 - sstep(TEACH.t1, TEACH.t1 + 0.8, t)) * 0.9;
    const r4 = sstep(TEACH.t1 - 0.1, TEACH.t1 + 1.2, t);
    fx.ring4.position.set(n4.fx, n4.fy - n4.fh * 0.5); fx.ring4.scale.set(lerp(0.2, 1.2, Math.sqrt(r4))); fx.ring4.alpha = (t > TEACH.t1 - 0.1 ? 1 : 0) * (1 - r4) * 0.8;
    // lamps
    const dk = sstep(DUSK0 + 1, DUSK1, t);
    for (const l of lamps) l.alpha = dk * (0.75 + 0.15 * Math.sin(t * 7 + l.ph) * Math.sin(t * 3.1 + l.ph));
  }

  // ---------------------------------------------------------------- loop
  resetUI();
  const DT = 1 / 60;
  if (FREEZE !== null) { while (time < FREEZE) simulate(DT); ui(time); draw(time); }
  const MANUAL = q.has("manual");
  let wall = performance.now(), acc = 0;
  app.ticker.add(() => {
    const now = performance.now(); let d = Math.min(0.1, (now - wall) / 1000); wall = now;
    if (FREEZE !== null || MANUAL) { if (FREEZE !== null) draw(time); return; }
    acc += d;
    while (acc >= DT) { simulate(DT); acc -= DT; }
    if (LOOP && time > RESTART) { location.reload(); return; }
    ui(time); draw(Math.min(time, END + 3));
  });
  // frame-stepped capture: advance(sec) simulates, updates the UI and renders one frame
  const advance = (sec) => { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) simulate(DT); ui(time); draw(time); app.renderer.render(app.stage); return time; };
  window.__sample = { get time() { return time; }, ready: true, app, advance };
})();
