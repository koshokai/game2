/* 谣言实验室 · 村子舞台
   全屏水墨村落：远山、小河、石桥、合院、树、井和集市；小路就是人际关系。
   谣言是一股紫黑的墨烟，顺着小路渗过去，把信了的人家染黑；
   辟谣是朱砂印和一线光，沿小路传给邻居。镜头会推近正在说话的人。 */
(() => {
  "use strict";
  const { Fig, util } = window.Ink;
  const { clamp, lerp, ease, easeIO, mix, rgb, mulberry, ridge } = util;
  const TAU = Math.PI * 2;
  const SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';

  // 世界坐标：村子落在这个框里，镜头把它放进没被界面挡住的那块屏幕
  const VB = { x0: 22, y0: 46, x1: 378, y1: 394 };
  const VC = [(VB.x0 + VB.x1) / 2, (VB.y0 + VB.y1) / 2];
  const PAPER = [239, 232, 215], INK = [36, 34, 42], PURPLE = [88, 40, 124], CINNABAR = [192, 56, 38],
    GOLD = [232, 182, 86], WALL = [244, 239, 227], WATER = [146, 166, 172], MOSS = [96, 112, 90];

  let cv, ctx, dpr = 1, SW = 1, SH = 1;
  let getState = () => null, onPick = null;
  let nodes = [], edges = [], figs = [], curves = [], bridges = [];
  let T = 0, last = 0;
  const cam = { x: VC[0], y: VC[1], z: 1 };
  let S = 1, anchor = [0, 0], free = { x: 0, y: 0, w: 1, h: 1 };
  let focusI = null, shakeA = 0, sx = 0, sy = 0, kick = 0;
  let tod = 0.15, gloom = 0;
  const fx = [], parts = [];
  const L = { ground: null, gRect: null, gR: 1, far: null, fRect: null, fR: 1, over: null, gloom: null, fgL: null, fgR: null };
  const SP = {};
  let needBuild = true, buildTimer = 0;

  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- 小河 ----------
  const riverX = (y) => 258 + 7 * Math.sin(y * 0.021 + 0.6) + 4 * Math.sin(y * 0.053 + 2) + (y > 420 ? (y - 420) * 0.18 : 0) - (y < 0 ? y * 0.25 : 0);
  const riverW = (y) => 15 + clamp((y + 60) * 0.02, 0, 16);

  // ---------- 形状小工具 ----------
  function blobPath(g, x, y, r, rr, n = 18, jag = 0.35, sy2 = 1) {
    const pts = [];
    for (let i = 0; i < n; i++) { const an = (i / n) * TAU, q = r * (1 - jag / 2 + rr() * jag); pts.push([x + Math.cos(an) * q, y + Math.sin(an) * q * sy2]); }
    g.beginPath();
    const m0 = [(pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2]; g.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    g.closePath();
  }
  // 两头尖的一笔
  function stroke(g, pts, w0, w1, col) {
    const n = pts.length; if (n < 2) return;
    const lf = [], rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const u = i / (n - 1), w = lerp(w0, w1, u) * Math.sin(Math.PI * clamp(u * 0.9 + 0.08, 0, 1)) ** 0.35;
      lf.push([pts[i][0] + nx * w / 2, pts[i][1] + ny * w / 2]); rt.push([pts[i][0] - nx * w / 2, pts[i][1] - ny * w / 2]);
    }
    g.fillStyle = col; g.beginPath(); g.moveTo(lf[0][0], lf[0][1]);
    lf.forEach((p) => g.lineTo(p[0], p[1])); for (let i = n - 1; i >= 0; i--) g.lineTo(rt[i][0], rt[i][1]);
    g.closePath(); g.fill();
  }
  function dry(g, x1, y1, x2, y2, w, col, rr, n = 3) {
    g.strokeStyle = col; g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      g.lineWidth = w * (0.4 + rr() * 0.6); g.beginPath();
      const j = () => (rr() - 0.5) * w * 0.8;
      g.moveTo(x1 + j(), y1 + j()); g.lineTo(x2 + j(), y2 + j()); g.stroke();
    }
  }

  // ---------- 精灵 ----------
  function buildSprites() {
    const puff = (col, hard = 0.45) => {
      const c = mk(64, 64), g = c.getContext("2d"), rr = mulberry(col[0] + col[2]);
      for (let k = 0; k < 4; k++) {
        const x = 32 + (rr() - 0.5) * 14, y = 32 + (rr() - 0.5) * 14, r = 16 + rr() * 14;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, rgb(col, 0.5)); gr.addColorStop(hard, rgb(col, 0.28)); gr.addColorStop(1, rgb(col, 0));
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      }
      return c;
    };
    SP.smoke = puff(PURPLE); SP.ink = puff(INK); SP.light = puff([255, 226, 150], 0.3); SP.paper = puff([248, 242, 228]);
    SP.splash = [0, 1, 2].map((s) => {
      const c = mk(200, 200), g = c.getContext("2d"), rr = mulberry(91 + s * 17), col = mix(INK, PURPLE, 0.55);
      g.translate(100, 100);
      for (let i = 0; i < 11; i++) {
        const an = rr() * TAU, len = 46 + rr() * 46;
        stroke(g, [[0, 0], [Math.cos(an) * len * 0.5, Math.sin(an) * len * 0.5], [Math.cos(an) * len, Math.sin(an) * len]], 10 + rr() * 8, 1, rgb(col, 0.85));
        g.fillStyle = rgb(col, 0.9); g.beginPath(); g.arc(Math.cos(an) * (len + 5), Math.sin(an) * (len + 5), 2 + rr() * 4, 0, TAU); g.fill();
      }
      for (let i = 0; i < 30; i++) { const an = rr() * TAU, d = 34 + rr() * 60; g.beginPath(); g.arc(Math.cos(an) * d, Math.sin(an) * d, 0.8 + rr() * 2.6, 0, TAU); g.fill(); }
      g.fillStyle = rgb(col, 0.92); blobPath(g, 0, 0, 34, rr, 22, 0.5); g.fill();
      g.fillStyle = rgb(INK, 0.5); blobPath(g, -4, -3, 20, rr, 16, 0.5); g.fill();
      return c;
    });
    const stain = (seed) => {
      const c = mk(180, 120), g = c.getContext("2d"), rr = mulberry(seed);
      for (let k = 0; k < 4; k++) { g.fillStyle = rgb(PURPLE, 0.2); blobPath(g, 90 + (rr() - 0.5) * 24, 60 + (rr() - 0.5) * 12, 50 - k * 7, rr, 22, 0.42, 0.58); g.fill(); }
      g.strokeStyle = rgb(mix(PURPLE, INK, 0.4), 0.35); g.lineWidth = 2; blobPath(g, 90, 60, 52, rr, 22, 0.4, 0.58); g.stroke();
      for (let i = 0; i < 9; i++) { const an = rr() * TAU, d = 56 + rr() * 22; g.fillStyle = rgb(PURPLE, 0.35); g.beginPath(); g.arc(90 + Math.cos(an) * d, 60 + Math.sin(an) * d * 0.55, 1.5 + rr() * 3, 0, TAU); g.fill(); }
      return c;
    };
    SP.stains = nodes.map((_, i) => stain(300 + i * 13));
    // 雾带
    const m = mk(512, 140), mg = m.getContext("2d"), rr = mulberry(5);
    for (let k = 0; k < 22; k++) {
      const x = 40 + rr() * 432, y = 70 + (rr() - 0.5) * 40, r = 40 + rr() * 50;
      mg.save(); mg.translate(x, y); mg.scale(2.2, 0.55);
      const gr = mg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, "rgba(250,246,236,0.34)"); gr.addColorStop(1, "rgba(250,246,236,0)");
      mg.fillStyle = gr; mg.fillRect(-r, -r, r * 2, r * 2); mg.restore();
    }
    SP.mist = m;
  }

  // ================= 静态地面层 =================
  function drawGroundWash(g, r) {
    const rr = mulberry(7);
    g.fillStyle = rgb(PAPER); g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 70; i++) {
      const x = r.x + rr() * r.w, y = r.y + rr() * r.h, rad = 40 + rr() * 120;
      const col = rr() < 0.6 ? mix(PAPER, MOSS, 0.55) : mix(PAPER, [168, 150, 112], 0.6);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, rgb(col, 0.16)); gr.addColorStop(1, rgb(col, 0));
      g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1.6, 0.7); g.translate(-x, -y); g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); g.restore();
    }
    const gr = g.createRadialGradient(VC[0], VC[1], 40, VC[0], VC[1], 230);
    gr.addColorStop(0, "rgba(226,210,176,0.5)"); gr.addColorStop(1, "rgba(226,210,176,0)");
    g.fillStyle = gr; g.fillRect(VC[0] - 240, VC[1] - 240, 480, 480);
  }
  const inVillage = (x, y) => ((x - 200) / 205) ** 2 + ((y - 222) / 196) ** 2 < 1;

  function drawFields(g, r) {
    const cw = 58, ch = 30;
    for (let gy = Math.floor(r.y / ch); gy * ch < r.y + r.h; gy++) for (let gx = Math.floor(r.x / cw) - 1; gx * cw < r.x + r.w; gx++) {
      const x = gx * cw + (gy % 2) * 18, y = gy * ch;
      if (y < 30) continue;
      const cx = x + cw / 2, cy = y + ch / 2;
      if (inVillage(cx, cy) || Math.abs(cx - riverX(cy)) < riverW(cy) + 36) continue;
      if (hsh(gx, gy) < 0.32) continue;
      const rr = mulberry(gx * 1000 + gy);
      const sk = (rr() - 0.5) * 8, wob = () => (rr() - 0.5) * 4;
      const p = [[x + 3 + wob(), y + 3], [x + cw - 3 + wob(), y + 3 + sk * 0.2], [x + cw - 3 + sk + wob(), y + ch - 3], [x + 3 + sk + wob(), y + ch - 3]];
      const tone = rr();
      const fc = tone < 0.55 ? mix(PAPER, [118, 140, 100], 0.5) : tone < 0.8 ? mix(PAPER, [176, 160, 108], 0.45) : mix(PAPER, WATER, 0.5);
      const fg = g.createLinearGradient(x, y, x + cw * 0.3, y + ch);
      fg.addColorStop(0, rgb(fc, 0.5)); fg.addColorStop(1, rgb(fc, 0.22));
      g.fillStyle = fg;
      g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill();
      // 田埂只画下沿和一侧：像干笔扫过，不是格子
      dry(g, p[3][0], p[3][1] + 1, p[2][0], p[2][1] + 1, 1.1, rgb(mix(INK, [110, 90, 60], 0.5), 0.22), rr, 2);
      if (rr() < 0.6) dry(g, p[1][0] + 1, p[1][1], p[2][0] + 1, p[2][1], 0.9, rgb(mix(INK, [110, 90, 60], 0.5), 0.16), rr, 1);
      if (tone < 0.55) { g.fillStyle = rgb([70, 92, 62], 0.35); for (let k = 0; k < 14; k++) { const u = rr(), v = rr(); g.fillRect(lerp(p[0][0], p[1][0], u) + v * sk, lerp(y + 6, y + ch - 6, v), 0.9, 2.2); } }
      else if (tone >= 0.8) { g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 10, y + 12); g.lineTo(x + 24, y + 12); g.stroke(); }
    }
  }

  function drawRiver(g, r) {
    const y0 = Math.max(-80, r.y - 20), y1 = r.y + r.h + 20, step = 6;
    const side = (s) => { const pts = []; for (let y = y0; y <= y1; y += step) pts.push([riverX(y) + s * riverW(y), y]); return pts; };
    const L1 = side(-1), R1 = side(1);
    g.beginPath(); L1.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (let i = R1.length - 1; i >= 0; i--) g.lineTo(R1[i][0], R1[i][1]); g.closePath();
    g.fillStyle = rgb(mix(PAPER, WATER, 0.7)); g.fill();
    g.save(); g.clip();
    const rr = mulberry(33);
    for (let y = y0; y < y1; y += 9) {
      const x = riverX(y), w = riverW(y);
      g.strokeStyle = `rgba(255,255,255,${0.25 + rr() * 0.3})`; g.lineWidth = 0.8;
      g.beginPath(); const a = x - w * 0.6 + rr() * w * 0.5; g.moveTo(a, y); g.quadraticCurveTo(a + 6, y - 1.5, a + 10 + rr() * 8, y); g.stroke();
      g.strokeStyle = rgb(mix(WATER, INK, 0.3), 0.18); g.beginPath(); const b = x - w * 0.2 + rr() * w * 0.6; g.moveTo(b, y + 4); g.quadraticCurveTo(b + 5, y + 5.5, b + 9, y + 4); g.stroke();
    }
    g.restore();
    for (const [P, s] of [[L1, -1], [R1, 1]]) {
      g.strokeStyle = rgb(INK, 0.42); g.lineWidth = 1.4; g.lineJoin = "round";
      g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      g.strokeStyle = rgb(mix(INK, MOSS, 0.5), 0.16); g.lineWidth = 5;
      g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0] + s * 3, p[1]) : g.moveTo(p[0] + s * 3, p[1]))); g.stroke();
      for (let i = 0; i < P.length; i += 3) {
        const [x, y] = P[i]; const q = hsh(x, y + s);
        if (q < 0.25) { g.fillStyle = rgb(INK, 0.35); blobPath(g, x + s * 2, y, 2.5 + q * 6, mulberry(i * 7 + s), 9, 0.4, 0.6); g.fill(); }
        else if (q > 0.86) { g.strokeStyle = rgb(mix(INK, MOSS, 0.4), 0.55); g.lineWidth = 0.7; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + s * (3 + k), y + 2); g.quadraticCurveTo(x + s * (4 + k), y - 6, x + s * (6 + k * 1.6), y - 9 - k); g.stroke(); } }
      }
    }
  }

  // ---------- 小路 ----------
  function edgeCurve(a, b, i) {
    const [x1, y1] = nodes[a].p, [x2, y2] = nodes[b].p;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1), ny = x2 - x1, l = Math.hypot(nx, ny) || 1;
    const bend = (((i * 37) % 7) - 3) * 3.2;
    return { x1, y1, x2, y2, cx: mx + (nx / l) * bend, cy: my + (ny / l) * bend };
  }
  const qpt = (e, t) => [lerp(lerp(e.x1, e.cx, t), lerp(e.cx, e.x2, t), t), lerp(lerp(e.y1, e.cy, t), lerp(e.cy, e.y2, t), t)];
  const qtan = (e, t) => [2 * (1 - t) * (e.cx - e.x1) + 2 * t * (e.x2 - e.cx), 2 * (1 - t) * (e.cy - e.y1) + 2 * t * (e.y2 - e.cy)];
  function curvePath(g, e, t0 = 0, t1 = 1, n = 24) {
    g.beginPath();
    for (let k = 0; k <= n; k++) { const [x, y] = qpt(e, lerp(t0, t1, k / n)); k ? g.lineTo(x, y) : g.moveTo(x, y); }
  }
  function findEdge(a, b) { const i = edges.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); return { i, rev: i >= 0 && edges[i][0] !== a }; }

  function drawPaths(g) {
    g.lineCap = "round"; g.lineJoin = "round";
    curves.forEach((e, i) => {
      curvePath(g, e); g.strokeStyle = rgb([150, 128, 92], 0.28); g.lineWidth = 11; g.stroke();
      curvePath(g, e); g.strokeStyle = rgb([222, 204, 166], 0.95); g.lineWidth = 7.5; g.stroke();
      const rr = mulberry(i * 31 + 5);
      for (let k = 0; k < 2; k++) {
        const o = k ? 1.6 : -1.6;
        g.setLineDash([3 + rr() * 6, 4 + rr() * 8]); curvePath(g, { ...e, x1: e.x1 + o, x2: e.x2 + o, cx: e.cx + o });
        g.strokeStyle = rgb([140, 116, 80], 0.32); g.lineWidth = 0.8; g.stroke();
      }
      g.setLineDash([]);
      for (let k = 0; k < 16; k++) {
        const t = rr(), [x, y] = qpt(e, t), [tx, ty] = qtan(e, t), l = Math.hypot(tx, ty) || 1, side = rr() < 0.5 ? -1 : 1;
        g.fillStyle = rgb(INK, 0.25 + rr() * 0.2); g.beginPath(); g.ellipse(x - (ty / l) * side * 5.2, y + (tx / l) * side * 5.2, 0.7 + rr(), 0.5 + rr() * 0.6, 0, 0, TAU); g.fill();
      }
    });
  }

  function findBridges() {
    bridges = [];
    curves.forEach((e) => {
      let prev = null;
      for (let k = 0; k <= 80; k++) {
        const t = k / 80, [x, y] = qpt(e, t), d = x - riverX(y);
        if (prev !== null && Math.sign(d) !== Math.sign(prev)) {
          const [tx, ty] = qtan(e, t);
          bridges.push({ x, y, ang: Math.atan2(ty, tx), w: riverW(y) });
        }
        prev = d;
      }
    });
  }
  function drawBridge(g, b) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.ang);
    const hl = b.w + 7, hw = 5.6;
    g.fillStyle = rgb(INK, 0.15); g.beginPath(); g.ellipse(2, 7, hl * 0.8, 4, 0, 0, TAU); g.fill();
    const gr = g.createLinearGradient(0, -hw, 0, hw); gr.addColorStop(0, "#d9d2c2"); gr.addColorStop(1, "#b9b09c");
    g.fillStyle = gr; g.beginPath(); g.moveTo(-hl, -hw); g.quadraticCurveTo(0, -hw - 3.5, hl, -hw); g.lineTo(hl, hw); g.quadraticCurveTo(0, hw - 3.5, -hl, hw); g.closePath(); g.fill();
    g.strokeStyle = rgb(INK, 0.6); g.lineWidth = 1; g.stroke();
    g.strokeStyle = rgb(INK, 0.22); g.lineWidth = 0.6;
    for (let x = -hl + 3; x < hl; x += 3.2) { g.beginPath(); g.moveTo(x, -hw - 2 + Math.abs(x / hl) * 2); g.lineTo(x, hw - 2 + Math.abs(x / hl) * 2); g.stroke(); }
    g.strokeStyle = rgb(INK, 0.75); g.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(-hl + 2, s * hw - 2); g.quadraticCurveTo(0, s * hw - 6, hl - 2, s * hw - 2); g.stroke();
      for (let x = -hl + 3; x <= hl - 2; x += (hl * 2 - 5) / 4) { g.beginPath(); g.moveTo(x, s * hw - 1.4 - (1 - Math.abs(x / hl)) * 2.6); g.lineTo(x, s * hw - 4.4 - (1 - Math.abs(x / hl)) * 2.6); g.stroke(); }
    }
    g.restore();
  }

  // ---------- 合院 ----------
  function drawHouse(g, cx, by, w, d, side, seed, gateX) {
    const rr = mulberry(seed), hw = w / 2;
    g.save(); g.translate(cx, by);
    g.fillStyle = rgb(INK, 0.11); g.beginPath(); g.moveTo(-hw + 6, 1); g.lineTo(hw + 9, 1); g.lineTo(hw + 9, -d - 6); g.lineTo(hw - 2, -d - 14); g.lineTo(-hw + 6, -d - 4); g.closePath(); g.fill();
    g.fillStyle = "#ddd3bd"; g.fillRect(-hw, -d, w, d);
    g.strokeStyle = "rgba(120,104,80,0.18)"; g.lineWidth = 0.5;
    for (let y = -d + 4; y < 0; y += 4) { g.beginPath(); g.moveTo(-hw, y); g.lineTo(hw, y); g.stroke(); }
    const prop = Math.floor(rr() * 3), px = -side * (hw - 14) * 0.25 + (rr() - 0.5) * 8;
    if (prop === 0) { g.fillStyle = "#4a4a52"; g.beginPath(); g.ellipse(px, -d * 0.45, 3.6, 2.4, 0, 0, TAU); g.fill(); g.fillStyle = rgb(mix(WATER, PAPER, 0.3)); g.beginPath(); g.ellipse(px, -d * 0.45 - 0.4, 2.5, 1.5, 0, 0, TAU); g.fill(); }
    else if (prop === 1) { treeRound(g, px, -d * 0.35, 0.55, seed + 3); }
    else { g.strokeStyle = rgb(INK, 0.5); g.lineWidth = 0.5; g.beginPath(); g.moveTo(px - 10, -d * 0.55); g.lineTo(px + 10, -d * 0.6); g.stroke(); ["#7a8aa8", "#c9b48a", "#a86a5a"].forEach((c, k) => { g.fillStyle = c; g.fillRect(px - 8 + k * 6, -d * 0.58 + k * -0.2, 3.5, 4.2); }); }
    // 厢房
    const xo = side < 0 ? -hw + 1 : hw - 1, xi = side < 0 ? -hw + 14 : hw - 14;
    const wx0 = Math.min(xo, xi), wx1 = Math.max(xo, xi);
    g.fillStyle = rgb(WALL); g.fillRect(wx0, -9, wx1 - wx0, 5.5);
    g.strokeStyle = rgb(INK, 0.45); g.lineWidth = 0.6; g.strokeRect(wx0, -9, wx1 - wx0, 5.5);
    g.fillStyle = rgb(INK, 0.7); g.fillRect((wx0 + wx1) / 2 - 1.6, -8, 3.2, 4.5);
    const rg = g.createLinearGradient(wx0, 0, wx1, 0);
    rg.addColorStop(0, rgb(mix(INK, [128, 132, 140], 0.6))); rg.addColorStop(0.5, rgb(mix(INK, [100, 104, 114], 0.25))); rg.addColorStop(1, rgb(mix(INK, [128, 132, 140], 0.6)));
    g.fillStyle = rg; g.beginPath(); g.moveTo(wx0 - 1.5, -d + 1); g.lineTo(wx1 + 1.5, -d + 1); g.lineTo(wx1 + 1.5, -9); g.lineTo(wx0 - 1.5, -9); g.closePath(); g.fill();
    g.strokeStyle = "rgba(230,224,210,0.14)"; g.lineWidth = 0.6;
    for (let y = -d + 3; y < -9; y += 2.4) { g.beginPath(); g.moveTo(wx0 - 1, y); g.lineTo(wx1 + 1, y); g.stroke(); }
    g.strokeStyle = rgb(INK); g.lineWidth = 1.4; g.beginPath(); g.moveTo((wx0 + wx1) / 2, -d + 1); g.lineTo((wx0 + wx1) / 2, -9.5); g.stroke();
    for (const s of [-1, 1]) {
      g.fillStyle = rgb(WALL); g.fillRect(s < 0 ? -hw - 1 : hw - 1.5, -d, 2.5, d - 5);
      g.fillStyle = rgb(INK, 0.8); g.fillRect(s < 0 ? -hw - 1.6 : hw - 2, -d, 1.2, d - 5);
    }
    // 正房
    const fy = -d - 1, fh = 11;
    g.fillStyle = rgb(WALL); g.fillRect(-hw + 4, fy - fh, w - 8, fh);
    g.strokeStyle = rgb(INK, 0.5); g.lineWidth = 0.7; g.strokeRect(-hw + 4, fy - fh, w - 8, fh);
    g.fillStyle = rgb(INK, 0.82); g.fillRect(-3.6, fy - 8.5, 7.2, 8.5);
    g.fillStyle = "rgba(156,48,34,0.9)"; g.fillRect(-6.2, fy - 8.5, 1.5, 6.5); g.fillRect(4.7, fy - 8.5, 1.5, 6.5);
    for (const s of [-1, 1]) {
      const x = s * (hw - 13) - 4.5;
      g.fillStyle = "rgba(70,60,52,0.7)"; g.fillRect(x, fy - 8, 9, 5.5);
      g.strokeStyle = "rgba(240,232,214,0.75)"; g.lineWidth = 0.45;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 2.25, fy - 8); g.lineTo(x + k * 2.25, fy - 2.5); g.stroke(); }
      g.beginPath(); g.moveTo(x, fy - 5.25); g.lineTo(x + 9, fy - 5.25); g.stroke();
    }
    // 屋顶
    const ey = fy - fh + 1.5, ry = ey - 13, ex = hw + 2, rx = hw - 9;
    const roof = () => { g.beginPath(); g.moveTo(-ex - 2, ey - 3.5); g.quadraticCurveTo(-ex + 3, ey + 0.4, -ex + 8, ey + 0.6); g.quadraticCurveTo(0, ey + 1.6, ex - 8, ey + 0.6); g.quadraticCurveTo(ex - 3, ey + 0.4, ex + 2, ey - 3.5); g.lineTo(rx, ry); g.lineTo(-rx, ry); g.closePath(); };
    const rgr = g.createLinearGradient(0, ry, 0, ey);
    rgr.addColorStop(0, rgb(INK, 0.96)); rgr.addColorStop(0.5, rgb(mix(INK, [96, 102, 114], 0.5), 0.94)); rgr.addColorStop(1, rgb(mix(INK, [138, 142, 150], 0.62), 0.92));
    g.fillStyle = rgr; roof(); g.fill();
    g.save(); roof(); g.clip();
    g.strokeStyle = "rgba(232,226,212,0.16)"; g.lineWidth = 0.7;
    for (let x = -ex; x <= ex; x += 2.6) { g.beginPath(); g.moveTo(x * (rx / ex), ry); g.lineTo(x, ey + 2); g.stroke(); }
    g.fillStyle = "rgba(255,250,236,0.08)"; g.fillRect(-ex, ry, ex * 0.8, ey - ry);
    g.restore();
    g.strokeStyle = rgb(INK, 0.9); g.lineWidth = 1; roof(); g.stroke();
    g.strokeStyle = rgb(INK); g.lineWidth = 2.4; g.lineCap = "round";
    g.beginPath(); g.moveTo(-rx - 2, ry - 3); g.quadraticCurveTo(-rx + 1, ry + 0.5, -rx + 5, ry); g.lineTo(rx - 5, ry); g.quadraticCurveTo(rx - 1, ry + 0.5, rx + 2, ry - 3); g.stroke();
    g.fillStyle = rgb(INK, 0.22); g.fillRect(-hw + 4, fy - fh, w - 8, 2.2);
    // 前院墙 + 门楼
    const gx = gateX;
    g.fillStyle = rgb(WALL); g.fillRect(-hw - 1, -6, w + 2, 6);
    g.strokeStyle = rgb(INK, 0.5); g.lineWidth = 0.7; g.strokeRect(-hw - 1, -6, w + 2, 6);
    g.fillStyle = rgb(INK, 0.88); g.fillRect(-hw - 2, -8.2, w + 4, 2.6);
    g.fillStyle = "rgba(240,232,214,0.3)"; for (let x = -hw; x < hw; x += 2.4) g.fillRect(x, -8, 0.6, 2.2);
    g.fillStyle = rgb(INK, 0.85); g.fillRect(gx - 4.5, -6, 9, 6);
    g.fillStyle = "rgba(160,52,36,0.95)"; g.fillRect(gx - 6.4, -6, 1.5, 5); g.fillRect(gx + 4.9, -6, 1.5, 5);
    g.fillStyle = rgb(INK); g.beginPath(); g.moveTo(gx - 9, -7.2); g.lineTo(gx + 9, -7.2); g.lineTo(gx + 6.5, -12); g.lineTo(gx - 6.5, -12); g.closePath(); g.fill();
    g.strokeStyle = rgb(INK); g.lineWidth = 1.3; g.beginPath(); g.moveTo(gx - 8.5, -13.5); g.lineTo(gx - 6, -12); g.lineTo(gx + 6, -12); g.lineTo(gx + 8.5, -13.5); g.stroke();
    for (let k = 0; k < 3; k++) dry(g, -hw + rr() * w, -5.5 + rr() * 3, -hw + rr() * w, -5.5 + rr() * 3, 0.8, rgb(INK, 0.12), rr, 1);
    g.restore();
    return { win: [[cx - (hw - 13), by + fy - 5], [cx + (hw - 13), by + fy - 5]] };
  }

  // ---------- 树 ----------
  function treeRound(g, x, y, s, seed) {
    const rr = mulberry(seed), R = 13 * s;
    g.fillStyle = rgb(INK, 0.12); g.beginPath(); g.ellipse(x + R * 0.5, y + 1, R * 1.05, R * 0.42, 0, 0, TAU); g.fill();
    stroke(g, [[x, y + 1], [x + 1, y - R * 0.5], [x - 1, y - R * 0.9]], 3 * s + 1, 1, rgb(INK, 0.85));
    const cy = y - R * 1.15;
    const base = mix(INK, MOSS, 0.45 + rr() * 0.2);
    for (let k = 0; k < 30; k++) {
      const an = rr() * TAU, d = Math.sqrt(rr()) * R, px = x + Math.cos(an) * d, py = cy + Math.sin(an) * d * 0.8;
      const lowR = clamp(((px - x) / R) * 0.5 + ((py - cy) / R) * 0.5 + 0.5, 0, 1);
      g.fillStyle = rgb(base, 0.16 + lowR * 0.3);
      g.beginPath(); g.ellipse(px, py, (2.6 + rr() * 3) * s * 1.4, (1.8 + rr() * 2) * s * 1.4, rr() * 3, 0, TAU); g.fill();
    }
    for (let k = 0; k < 10; k++) { const an = rr() * TAU, d = rr() * R * 0.9; g.fillStyle = rgb(INK, 0.4 + rr() * 0.3); g.beginPath(); g.arc(x + Math.cos(an) * d, cy + Math.sin(an) * d * 0.8, (0.7 + rr()) * s * 1.2, 0, TAU); g.fill(); }
  }
  function treePine(g, x, y, s, seed) {
    const rr = mulberry(seed), H = 30 * s;
    g.fillStyle = rgb(INK, 0.12); g.beginPath(); g.ellipse(x + 8 * s, y + 1, 15 * s, 5 * s, 0, 0, TAU); g.fill();
    const lean = (rr() - 0.5) * 10 * s;
    stroke(g, [[x, y + 1], [x + lean * 0.3, y - H * 0.45], [x + lean, y - H]], 3.4 * s + 0.8, 1.2, rgb(mix(INK, [90, 70, 50], 0.35), 0.85));
    // 一簇一簇的松针：横向的墨团，下深上浅
    for (let k = 0; k < 5; k++) {
      const u = k / 4, py = y - H * (0.3 + u * 0.68), px = x + lean * (0.3 + u * 0.7) + (rr() - 0.5) * 8 * s, w = (15 - k * 2.2) * s * (0.8 + rr() * 0.4);
      for (let n = 0; n < 7; n++) {
        const ox = px + (rr() - 0.5) * w * 1.2, oy = py + (rr() - 0.5) * w * 0.25;
        g.fillStyle = rgb(mix(INK, [58, 82, 72], 0.35 + u * 0.15), 0.18 + (1 - u) * 0.22);
        g.beginPath(); g.ellipse(ox, oy, w * (0.35 + rr() * 0.3), w * 0.16, (rr() - 0.5) * 0.4, 0, TAU); g.fill();
      }
      g.strokeStyle = rgb(INK, 0.5); g.lineWidth = 0.5;
      for (let n = 0; n < 10; n++) { const a = Math.PI + rr() * Math.PI, ln = w * (0.5 + rr() * 0.5), ox = px + (rr() - 0.5) * w; g.beginPath(); g.moveTo(ox, py + 1); g.lineTo(ox + Math.cos(a) * ln * 0.6, py + 1 + Math.sin(a) * ln * 0.3); g.stroke(); }
    }
  }
  function treeWillow(g, x, y, s, seed) {
    const rr = mulberry(seed), H = 26 * s;
    g.fillStyle = rgb(INK, 0.1); g.beginPath(); g.ellipse(x + 6 * s, y + 1, 14 * s, 4 * s, 0, 0, TAU); g.fill();
    stroke(g, [[x, y + 1], [x - 2 * s, y - H * 0.6], [x + 2 * s, y - H]], 3.4 * s + 0.6, 1, rgb(INK, 0.8));
    const col = mix(INK, [110, 140, 96], 0.55);
    for (let n = 0; n < 26; n++) {
      const a = rr() * TAU, ox = x + Math.cos(a) * 11 * s, oy = y - H + Math.sin(a) * 5 * s, len = (12 + rr() * 14) * s;
      g.strokeStyle = rgb(col, 0.35 + rr() * 0.3); g.lineWidth = 0.6 + rr() * 0.5;
      g.beginPath(); g.moveTo(x + (ox - x) * 0.3, oy - 3); g.quadraticCurveTo(ox + Math.cos(a) * 4, oy - 2, ox + Math.cos(a) * 3, oy + len); g.stroke();
    }
  }
  function bamboo(g, x, y, s, seed) {
    const rr = mulberry(seed);
    g.fillStyle = rgb(INK, 0.1); g.beginPath(); g.ellipse(x + 5, y + 1, 12 * s, 3.5 * s, 0, 0, TAU); g.fill();
    for (let k = 0; k < 5; k++) {
      const bx = x + (rr() - 0.5) * 12 * s, h = (26 + rr() * 16) * s, lean = (rr() - 0.5) * 6 * s;
      g.strokeStyle = rgb(mix(INK, MOSS, 0.4), 0.7); g.lineWidth = 1.1 * s + 0.3;
      g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + lean, y - h); g.stroke();
      for (let j = 1; j < 5; j++) { g.fillStyle = rgb(INK, 0.8); g.fillRect(bx + (lean * j) / 5 - 1, y - (h * j) / 5, 2, 0.6); }
      for (let j = 0; j < 6; j++) {
        const lx = bx + lean + (rr() - 0.5) * 10 * s, ly = y - h + rr() * h * 0.5, a = (rr() - 0.5) * 2.4 + (rr() < 0.5 ? 0 : Math.PI);
        stroke(g, [[lx, ly], [lx + Math.cos(a) * 3.5 * s, ly + Math.sin(a) * 2 * s + 1], [lx + Math.cos(a) * 7 * s, ly + Math.sin(a) * 3 * s + 2]], 2.2 * s, 0.2, rgb(mix(INK, MOSS, 0.35), 0.6));
      }
    }
  }

  // ---------- 井、集市、草垛、菜地、小船 ----------
  function drawSquare(g) {
    const cx = 146, cy = 166;
    g.save(); g.beginPath(); g.ellipse(cx, cy, 36, 25, 0, 0, TAU); g.clip();
    g.fillStyle = "#d8cfba"; g.fillRect(cx - 42, cy - 32, 84, 64);
    g.strokeStyle = "rgba(110,96,74,0.22)"; g.lineWidth = 0.5;
    for (let y = cy - 30, row = 0; y < cy + 32; y += 5, row++) { g.beginPath(); g.moveTo(cx - 42, y); g.lineTo(cx + 42, y); g.stroke(); for (let x = cx - 42 + (row % 2) * 4; x < cx + 42; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); } }
    g.restore();
    g.strokeStyle = rgb(INK, 0.3); g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, 36, 25, 0, 0, TAU); g.stroke();
  }
  function well(g, x, y) {
    g.fillStyle = rgb(INK, 0.14); g.beginPath(); g.ellipse(x + 5, y + 2, 11, 4.5, 0, 0, TAU); g.fill();
    g.fillStyle = "#b4aa94"; g.fillRect(x - 8, y - 2, 16, 3); g.beginPath(); g.ellipse(x, y + 1, 8, 5, 0, 0, Math.PI); g.fill();
    g.fillStyle = "#cfc6b2"; g.beginPath(); g.ellipse(x, y - 2, 8, 5, 0, 0, TAU); g.fill();
    g.strokeStyle = rgb(INK, 0.7); g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y - 2, 8, 5, 0, 0, TAU); g.stroke();
    g.fillStyle = rgb(mix(INK, WATER, 0.3)); g.beginPath(); g.ellipse(x, y - 2, 5.5, 3.2, 0, 0, TAU); g.fill();
    g.strokeStyle = rgb(INK, 0.85); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 7, y - 1); g.lineTo(x - 7, y - 15); g.moveTo(x + 7, y - 1); g.lineTo(x + 7, y - 15); g.stroke();
    g.fillStyle = rgb(INK, 0.9); g.beginPath(); g.moveTo(x - 11, y - 14); g.lineTo(x + 11, y - 14); g.lineTo(x + 7, y - 19); g.lineTo(x - 7, y - 19); g.closePath(); g.fill();
    g.strokeStyle = rgb(INK, 0.6); g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y - 7); g.stroke();
    g.fillStyle = "#7a5a3a"; g.fillRect(x - 1.8, y - 7.5, 3.6, 3);
  }
  function stall(g, x, y, col, seed) {
    const rr = mulberry(seed);
    g.fillStyle = rgb(INK, 0.12); g.fillRect(x - 9, y - 1, 22, 4);
    g.fillStyle = "#8a6a48"; g.fillRect(x - 10, y - 7, 20, 6); g.strokeStyle = rgb(INK, 0.6); g.lineWidth = 0.6; g.strokeRect(x - 10, y - 7, 20, 6);
    for (let k = 0; k < 7; k++) { g.fillStyle = ["#c9853a", "#7d9a4e", "#b8452f", "#e0c070"][Math.floor(rr() * 4)]; g.beginPath(); g.arc(x - 7 + rr() * 14, y - 7.5 - rr() * 1.5, 1.4 + rr(), 0, TAU); g.fill(); }
    g.strokeStyle = rgb(INK, 0.8); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 10, y - 2); g.lineTo(x - 10, y - 17); g.moveTo(x + 10, y - 2); g.lineTo(x + 10, y - 17); g.stroke();
    g.fillStyle = rgb(col, 0.88); g.beginPath(); g.moveTo(x - 13, y - 14); g.lineTo(x + 13, y - 14); g.lineTo(x + 10, y - 21); g.lineTo(x - 10, y - 21); g.closePath(); g.fill();
    g.strokeStyle = rgb(INK, 0.45); g.lineWidth = 0.5; g.stroke();
    g.strokeStyle = "rgba(255,248,230,0.4)"; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 4.4, y - 14); g.lineTo(x + k * 3.4, y - 21); g.stroke(); }
  }
  function teaFlag(g, x, y) {
    g.strokeStyle = rgb(INK, 0.9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 34); g.stroke();
    g.fillStyle = "rgba(240,232,212,0.95)"; g.beginPath(); g.moveTo(x, y - 33); g.lineTo(x + 11, y - 32); g.lineTo(x + 10, y - 15); g.lineTo(x + 5, y - 13); g.lineTo(x, y - 16); g.closePath(); g.fill();
    g.strokeStyle = "rgba(170,52,36,0.9)"; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = rgb(INK); g.font = `700 8px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("茶", x + 5.5, y - 24);
  }
  function hay(g, x, y) {
    g.fillStyle = rgb(INK, 0.12); g.beginPath(); g.ellipse(x + 4, y + 1, 9, 3, 0, 0, TAU); g.fill();
    g.fillStyle = "#c8a86a"; g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x - 7, y - 12, x, y - 15); g.quadraticCurveTo(x + 7, y - 12, x + 7, y); g.closePath(); g.fill();
    g.strokeStyle = "rgba(90,70,40,0.6)"; g.lineWidth = 0.5; for (let k = -5; k <= 5; k += 2) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k * 0.4, y - 13); g.stroke(); }
  }
  function garden(g, x, y, w, h) {
    g.fillStyle = "rgba(150,120,80,0.25)"; g.fillRect(x, y, w, h);
    for (let r = 0; r < h; r += 5) for (let c = 3; c < w; c += 4) { g.fillStyle = rgb(mix(INK, MOSS, 0.6), 0.55); g.beginPath(); g.ellipse(x + c, y + r + 2.5, 1.5, 1.1, 0, 0, TAU); g.fill(); }
    g.strokeStyle = rgb([110, 84, 50], 0.6); g.lineWidth = 0.6; g.strokeRect(x, y, w, h);
  }
  function boat(g, x, y) {
    g.fillStyle = rgb(INK, 0.15); g.beginPath(); g.ellipse(x + 1, y + 3, 12, 2.5, 0, 0, TAU); g.fill();
    g.fillStyle = "#5a4636"; g.beginPath(); g.moveTo(x - 12, y - 2); g.quadraticCurveTo(x, y + 4, x + 12, y - 2); g.quadraticCurveTo(x, y + 0.5, x - 12, y - 2); g.fill();
    g.fillStyle = rgb(INK, 0.8); g.beginPath(); g.ellipse(x - 1, y - 2, 4, 2.6, 0, Math.PI, TAU); g.fill();
    g.strokeStyle = rgb(INK, 0.7); g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + 6, y - 2); g.lineTo(x + 13, y - 9); g.stroke();
  }

  // 摆树：村里稀，村外密；不挡房子、人和小路
  function scatter(r) {
    const items = [], cell = 30;
    const okSpot = (x, y, pad) => {
      for (const n of nodes) { const [nx, ny] = n.f; if (Math.abs(x - n.hx) < 36 + pad && y > ny - 66 - pad && y < ny + 34 + pad) return false; if (Math.hypot(x - nx, y - ny) < 30 + pad) return false; }
      for (const e of curves) for (let k = 0; k <= 16; k++) { const [px, py] = qpt(e, k / 16); if (Math.hypot(px - x, py - y) < 10 + pad) return false; }
      if (Math.abs(x - riverX(y)) < riverW(y) + 6 + pad * 0.5) return false;
      if (((x - 146) / 44) ** 2 + ((y - 166) / 32) ** 2 < 1) return false;
      if (x > 136 && x < 190 && y > 268 && y < 330) return false;
      return true;
    };
    for (let gy = Math.floor(r.y / cell) - 1; gy * cell < r.y + r.h + 60; gy++) for (let gx = Math.floor(r.x / cell) - 1; gx * cell < r.x + r.w + 30; gx++) {
      const x = gx * cell + hsh(gx, gy * 3) * cell, y = gy * cell + hsh(gx * 5, gy) * cell;
      if (y < 34) continue;
      const inside = inVillage(x, y), q = hsh(gx * 7, gy * 11);
      if (q > (inside ? 0.42 : 0.72)) continue;
      if (!okSpot(x, y, inside ? 2 : 0)) continue;
      if (!inside && Math.abs(x - riverX(y)) > riverW(y) + 40 && hsh(gx, gy) > 0.55 && y > 60) continue;
      const nearRiver = Math.abs(x - riverX(y)) < riverW(y) + 22;
      const k = hsh(gx * 3, gy * 13);
      const fn = nearRiver ? treeWillow : k < 0.28 ? treePine : k < 0.4 ? bamboo : treeRound;
      const s = inside ? 0.8 + q : 0.9 + q * 0.8;
      items.push({ y, draw: (g) => fn(g, x, y, s, gx * 991 + gy) });
    }
    return items;
  }

  function buildGround() {
    const r = L.gRect, R = L.gR;
    const c = mk(r.w * R, r.h * R), g = c.getContext("2d");
    g.setTransform(R, 0, 0, R, -r.x * R, -r.y * R);
    drawGroundWash(g, r);
    drawFields(g, r);
    drawRiver(g, r);
    drawPaths(g);
    drawSquare(g);
    garden(g, 142, 282, 40, 22);
    bridges.forEach((b) => drawBridge(g, b));
    const items = scatter(r);
    nodes.forEach((n, i) => items.push({ y: n.p[1] - 7, draw: (gg) => { const h = drawHouse(gg, n.hx, n.p[1] - 7, n.hw, 30, n.side, 50 + i * 19, n.p[0] - n.hx); n.win = h.win; } }));
    items.push({ y: 176, draw: (gg) => well(gg, 140, 176) });
    items.push({ y: 160, draw: (gg) => stall(gg, 126, 160, [70, 84, 120], 3) });
    items.push({ y: 154, draw: (gg) => stall(gg, 154, 154, [168, 74, 52], 4) });
    items.push({ y: 182, draw: (gg) => stall(gg, 166, 182, [176, 140, 64], 5) });
    items.push({ y: 162, draw: (gg) => teaFlag(gg, 178, 162) });
    items.push({ y: 318, draw: (gg) => hay(gg, 176, 318) });
    items.push({ y: 324, draw: (gg) => hay(gg, 150, 324) });
    items.push({ y: 144, draw: (gg) => treeRound(gg, 116, 146, 1.2, 77) });
    items.push({ y: 470, draw: (gg) => boat(gg, riverX(470) - 4, 470) });
    items.sort((a, b) => a.y - b.y).forEach((it) => it.draw(g));
    // 顶部淡出，露出远山
    g.globalCompositeOperation = "destination-out";
    const fade = g.createLinearGradient(0, -10, 0, 70); fade.addColorStop(0, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade; g.fillRect(r.x, r.y, r.w, 70 - r.y);
    g.globalCompositeOperation = "source-over";
    L.ground = c;
  }

  // ================= 远山（视差层） =================
  function buildFar() {
    const r = L.fRect, R = L.fR;
    const c = mk(r.w * R, r.h * R), g = c.getContext("2d");
    g.setTransform(R, 0, 0, R, -r.x * R, -r.y * R);
    const ranges = [
      { base: 10, amp: 150, f: 0.0042, seed: 2.3, a: 0.13, col: [70, 76, 96] },
      { base: 40, amp: 110, f: 0.0068, seed: 7.7, a: 0.2, col: [60, 64, 80] },
      { base: 78, amp: 70, f: 0.011, seed: 13.1, a: 0.3, col: [48, 52, 62] },
    ];
    ranges.forEach((m, j) => {
      const yAt = (x) => m.base - m.amp * ridge(x * m.f + m.seed) - (j === 0 ? 40 : 0);
      g.beginPath(); g.moveTo(r.x, r.y + r.h);
      for (let x = r.x; x <= r.x + r.w; x += 3) g.lineTo(x, yAt(x));
      g.lineTo(r.x + r.w, r.y + r.h); g.closePath();
      const gr = g.createLinearGradient(0, m.base - m.amp - 40, 0, m.base + 30);
      gr.addColorStop(0, rgb(m.col, m.a)); gr.addColorStop(0.55, rgb(m.col, m.a * 0.55)); gr.addColorStop(1, rgb(m.col, 0));
      g.fillStyle = gr; g.fill();
      const rr = mulberry(j * 9 + 1);
      g.strokeStyle = rgb(m.col, m.a * 1.4); g.lineWidth = 0.8;
      for (let x = r.x; x < r.x + r.w; x += 14 + rr() * 20) {
        const y = yAt(x);
        g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + 4, y + 12, x + 2 + rr() * 6, y + 22 + rr() * 16); g.stroke();
      }
    });
    // 山头上的塔
    const px = 330, py = 78 - 70 * ridge(330 * 0.011 + 13.1);
    g.fillStyle = rgb([48, 52, 62], 0.55);
    for (let k = 0; k < 5; k++) { const w = 9 - k * 1.3, y = py - k * 6.5; g.fillRect(px - w / 2, y - 4, w, 4); g.beginPath(); g.moveTo(px - w / 2 - 3, y - 4); g.lineTo(px + w / 2 + 3, y - 4); g.lineTo(px + w / 2 - 1, y - 6.5); g.lineTo(px - w / 2 + 1, y - 6.5); g.closePath(); g.fill(); }
    g.fillRect(px - 0.5, py - 40, 1, 8);
    L.far = c;
  }

  // ================= 前景枝 + 暗角/纸纹 =================
  function buildOverlays() {
    const w = Math.round(SW * dpr), h = Math.round(SH * dpr);
    const o = mk(w, h), og = o.getContext("2d");
    og.fillStyle = "#fff"; og.fillRect(0, 0, w, h);
    const gn = mk(160, 160), gg = gn.getContext("2d"), id = gg.createImageData(160, 160), rr = mulberry(11);
    for (let i = 0; i < id.data.length; i += 4) { const v = 255 - rr() * 34; id.data[i] = v; id.data[i + 1] = v - 2; id.data[i + 2] = v - 6; id.data[i + 3] = 255; }
    gg.putImageData(id, 0, 0);
    og.globalAlpha = 0.55; og.fillStyle = og.createPattern(gn, "repeat"); og.fillRect(0, 0, w, h); og.globalAlpha = 1;
    og.strokeStyle = "rgba(150,130,100,0.10)"; og.lineWidth = dpr * 0.6;
    for (let i = 0; i < (w * h) / 9000; i++) { const x = rr() * w, y = rr() * h, a = rr() * TAU, l = (6 + rr() * 16) * dpr; og.beginPath(); og.moveTo(x, y); og.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); og.stroke(); }
    const vg = og.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.32, w / 2, h * 0.45, Math.hypot(w, h) * 0.62);
    vg.addColorStop(0, "rgba(255,255,255,0)"); vg.addColorStop(1, "rgba(120,104,92,0.75)");
    og.fillStyle = vg; og.fillRect(0, 0, w, h);
    L.over = o;
    const gl = mk(w, h), glg = gl.getContext("2d");
    const g2 = glg.createRadialGradient(w / 2, h * 0.4, Math.min(w, h) * 0.2, w / 2, h * 0.45, Math.hypot(w, h) * 0.6);
    g2.addColorStop(0, "rgba(60,24,86,0)"); g2.addColorStop(1, "rgba(40,16,60,0.8)");
    glg.fillStyle = g2; glg.fillRect(0, 0, w, h);
    L.gloom = gl;
    // 前景：低分辨率画再放大 = 景深虚化
    const u = Math.min(SW, 520) / 390;
    const mkBranch = (fn, bw, bh) => { const q = 1, c = mk(bw * q, bh * q), g = c.getContext("2d"); g.scale(q, q); fn(g); return c; };
    L.fgR = { c: mkBranch((g) => {
      const rr2 = mulberry(41);
      g.translate(220, 0);
      stroke(g, [[10, -10], [-40, 30], [-90, 48], [-150, 52]], 16, 3, rgb(INK, 0.95));
      stroke(g, [[-60, 40], [-80, 70], [-96, 84]], 7, 1, rgb(INK, 0.95));
      for (const [bx, by, s] of [[-150, 52, 1.1], [-110, 44, 0.9], [-96, 86, 0.9], [-50, 22, 0.8], [-130, 70, 0.7]]) {
        for (let n = 0; n < 24; n++) { const a = (n / 24) * TAU, l = (20 + rr2() * 10) * s; g.strokeStyle = rgb(INK, 0.8); g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a) * l, by + Math.sin(a) * l * 0.55); g.stroke(); }
        g.fillStyle = rgb(INK, 0.9); g.beginPath(); g.ellipse(bx, by, 14 * s, 7 * s, 0, 0, TAU); g.fill();
      }
    }, 220, 140), w: 220 * u, h: 140 * u };
    L.fgL = { c: mkBranch((g) => {
      const rr2 = mulberry(43);
      stroke(g, [[-10, 0], [40, 6], [80, 2]], 8, 2, rgb(INK, 0.9));
      for (let n = 0; n < 30; n++) {
        const ox = rr2() * 90, len = 50 + rr2() * 110; g.strokeStyle = rgb(mix(INK, [80, 110, 80], 0.4), 0.55 + rr2() * 0.3); g.lineWidth = 1.6 + rr2() * 1.5;
        g.beginPath(); g.moveTo(ox, 4); g.bezierCurveTo(ox + 6, 40, ox - 4, len * 0.7, ox + 4 + rr2() * 8, len); g.stroke();
        for (let j = 0; j < 6; j++) { const t = rr2(), yy = 4 + t * len; stroke(g, [[ox + 2, yy], [ox + 6, yy + 4], [ox + 8, yy + 9]], 3, 0.3, rgb(mix(INK, [80, 110, 80], 0.35), 0.7)); }
      }
    }, 110, 190), w: 110 * u, h: 190 * u };
  }

  // ================= 镜头 =================
  let occTick = 0;
  function measure() {
    let top = 0, bottom = 0, right = 0;
    document.querySelectorAll("[data-occlude]").forEach((el) => {
      if (el.closest("[hidden]") || !el.getClientRects().length) return;
      const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      const kind = el.dataset.occlude;
      if (kind === "top") top = Math.max(top, r.bottom);
      else if (r.width < SW * 0.6 && r.right > SW - 60 && r.height > SH * 0.4) right = Math.max(right, SW - r.left);
      else bottom = Math.max(bottom, SH - r.top);
    });
    free = { x: 0, y: top, w: SW - right, h: Math.max(120, SH - top - bottom) };
    const pad = 6;
    const s = Math.min((free.w - pad * 2) / (VB.x1 - VB.x0), (free.h - pad * 2) / (VB.y1 - VB.y0));
    S = clamp(s, 0.55, 2.3);
    anchor = [free.x + free.w / 2, free.y + free.h / 2];
  }
  function viewRect(z, pad) {
    const k = S * z;
    return { x: cam.x - (anchor[0] + pad) / k, y: cam.y - (anchor[1] + pad) / k, w: (SW + pad * 2) / k, h: (SH + pad * 2) / k };
  }
  const contains = (a, b) => a && b.x >= a.x && b.y >= a.y && b.x + b.w <= a.x + a.w && b.y + b.h <= a.y + a.h;
  function ensureLayers(force) {
    const base = { x: VC[0] - (anchor[0] + 50) / S, y: VC[1] - (anchor[1] + 50) / S, w: (SW + 100) / S, h: (SH + 100) / S };
    const R0 = clamp(S * dpr * 1.25, 1, 3);
    if (!force && L.ground && contains(L.gRect, viewRect(cam.z, 10)) && contains(L.gRect, { x: base.x + 30 / S, y: base.y + 30 / S, w: base.w - 60 / S, h: base.h - 60 / S }) && L.gR >= R0 * 0.7 && L.gR <= R0 * 1.6) return;
    const r = { x: Math.floor(base.x - 30), y: Math.floor(base.y - 30), w: Math.ceil(base.w + 60), h: Math.ceil(base.h + 60) };
    let R = R0; const maxPx = 7e6; if (r.w * r.h * R * R > maxPx) R = Math.sqrt(maxPx / (r.w * r.h));
    L.gRect = r; L.gR = R;
    buildGround();
    L.fRect = { x: r.x - 300, y: -330, w: r.w + 600, h: 450 }; L.fR = clamp(S * dpr, 0.8, 2);
    buildFar();
  }

  // ================= 主循环 =================
  function setW(g, z, p = 1) {
    const k = S * lerp(1, z, p) * dpr;
    const cx = lerp(VC[0], cam.x, p), cy = lerp(VC[1], cam.y, p);
    g.setTransform(k, 0, 0, k, (anchor[0] + sx * p) * dpr - cx * k, (anchor[1] + sy * p) * dpr - cy * k);
    return k;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; T += dt;
    if (!cv || SW < 2) return;
    if ((occTick -= dt) <= 0) { occTick = 0.25; measure(); }
    if (needBuild) { needBuild = false; ensureLayers(true); }
    else if ((buildTimer -= dt) <= 0) { buildTimer = 0.6; ensureLayers(false); }
    const st = getState() || {};
    const V = st.v || [];
    // 镜头：推近正在说话的人
    const fi = st.sel != null ? st.sel : focusI;
    const tz = fi != null ? (S > 1.5 ? 1.12 : 1.3) : 1;
    const tx = fi != null ? lerp(VC[0], nodes[fi].f[0], 0.8) : VC[0], ty = fi != null ? lerp(VC[1], nodes[fi].f[1] - 26, 0.8) : VC[1];
    const kk = 1 - Math.exp(-dt * 3);
    cam.x += (tx - cam.x) * kk; cam.y += (ty - cam.y) * kk; cam.z += (tz - cam.z) * kk;
    const swayX = Math.sin(T * 0.21) * 2.2 + Math.sin(T * 0.13 + 1) * 1.4, swayY = Math.sin(T * 0.17 + 2) * 1.6;
    shakeA *= Math.exp(-dt * 7); kick *= Math.exp(-dt * 6);
    sx = swayX * S * 0.5 + (Math.random() - 0.5) * shakeA * 2; sy = swayY * S * 0.5 + (Math.random() - 0.5) * shakeA * 2;
    const z = cam.z * (1 + kick * 0.02);
    const nb = V.filter((x) => x.believer).length;
    gloom += ((st.v ? nb / 10 : 0) - gloom) * Math.min(1, dt * 1.5);
    const tt = st.time != null ? st.time : 0.15;
    tod += (tt - tod) * Math.min(1, dt * 0.8);
    window.Ink.setEnv({ rim: [255, lerp(236, 176, tod) | 0, lerp(200, 120, tod) | 0], rimA: 0.12 + tod * 0.6, shadowA: 0.24 });

    const g = ctx, W = cv.width, H = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, rgb(mix([222, 222, 214], [176, 150, 160], tod)));
    sky.addColorStop(0.5, rgb(mix([240, 234, 218], [236, 186, 146], tod)));
    sky.addColorStop(1, rgb(mix([240, 233, 216], [228, 196, 164], tod)));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // 太阳：一枚淡朱的圆，越来越低、越来越红
    setW(g, z, 0.2);
    const sunX = 300 - tod * 60, sunY = lerp(-150, -20, tod), sunR = lerp(20, 28, tod);
    const sg = g.createRadialGradient(sunX, sunY, sunR * 0.8, sunX, sunY, sunR * 3.4);
    sg.addColorStop(0, rgb(mix([240, 200, 170], [236, 120, 80], tod), 0.35)); sg.addColorStop(1, rgb([240, 170, 130], 0));
    g.fillStyle = sg; g.fillRect(sunX - sunR * 4, sunY - sunR * 4, sunR * 8, sunR * 8);
    g.fillStyle = rgb(mix([226, 132, 104], [208, 72, 46], tod), lerp(0.4, 0.75, tod)); g.beginPath(); g.arc(sunX, sunY, sunR, 0, TAU); g.fill();
    if (L.far) { setW(g, z, 0.35); g.drawImage(L.far, L.fRect.x, L.fRect.y, L.fRect.w, L.fRect.h); }
    // 山脚的雾
    setW(g, z, 0.6);
    for (let k = 0; k < 3; k++) { const mx = ((T * (4 + k * 2) + k * 230) % 620) - 620 - 200; for (let j = 0; j < 3; j++) g.drawImage(SP.mist, mx + j * 620, -6 + k * 24, 620, 150); }
    const kz = setW(g, z, 1);
    if (L.ground) g.drawImage(L.ground, L.gRect.x, L.gRect.y, L.gRect.w, L.gRect.h);
    drawDynamicGround(g, st, dt);
    drawPeople(g, st, dt, kz);
    drawFx(g, dt);
    // 飘过村子的雾
    setW(g, z, 1.12);
    g.globalAlpha = 0.5; for (let k = 0; k < 2; k++) { const mx = ((T * (6 + k * 3) + k * 400) % 1100) - 560; g.drawImage(SP.mist, mx, 250 + k * 160, 560, 120); }
    g.globalAlpha = 1;
    // 前景枝（视差更大）
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const px = (VC[0] - cam.x) * S * 0.35 + sx * 1.6, py = (VC[1] - cam.y) * S * 0.25 + sy * 1.6;
    if (L.fgR) g.drawImage(L.fgR.c, SW - L.fgR.w * 0.92 + px * 0.6, -L.fgR.h * 0.08 + py * 0.6 + Math.sin(T * 0.7) * 2, L.fgR.w, L.fgR.h);
    if (L.fgL) { g.save(); g.translate(-8 + px * 0.6, -6 + py * 0.6); g.rotate(Math.sin(T * 0.6) * 0.02); g.drawImage(L.fgL.c, 0, 0, L.fgL.w, L.fgL.h); g.restore(); }
    // 色调：暮色、谣言的阴影、纸纹暗角
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (tod > 0.02) { g.globalCompositeOperation = "multiply"; g.fillStyle = rgb(mix([255, 255, 255], [242, 206, 170], tod)); g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = "source-over";
    if (gloom > 0.01 && L.gloom) { g.globalAlpha = clamp(gloom * 0.75, 0, 0.6); g.drawImage(L.gloom, 0, 0); g.globalAlpha = 1; }
    if (L.over) { g.globalCompositeOperation = "multiply"; g.drawImage(L.over, 0, 0); g.globalCompositeOperation = "source-over"; }
  }

  const seep = [];
  function drawDynamicGround(g, st, dt) {
    const V = st.v || [];
    // 信谣的两家之间，小路被墨渗透
    curves.forEach((e, i) => {
      const [a, b] = edges[i];
      const on = V[a] && V[b] && V[a].believer && V[b].believer ? 1 : 0;
      seep[i] = (seep[i] || 0) + (on - (seep[i] || 0)) * Math.min(1, dt * 1.2);
      if (seep[i] < 0.02) return;
      g.lineCap = "round";
      curvePath(g, e); g.strokeStyle = rgb(PURPLE, 0.32 * seep[i]); g.lineWidth = 9; g.stroke();
      curvePath(g, e); g.strokeStyle = rgb(mix(PURPLE, INK, 0.5), 0.35 * seep[i]); g.lineWidth = 2.5; g.stroke();
    });
    // 下半场：谣言正沿着小路爬向目标
    if (st.threatEdges) st.threatEdges.forEach(([from, to]) => {
      const { i, rev } = findEdge(from, to); if (i < 0) return;
      const e = curves[i];
      if (Math.random() < dt * 9) {
        const t0 = (T * 0.25 + Math.random() * 0.2) % 1, t = rev ? 1 - t0 : t0, [x, y] = qpt(e, t);
        parts.push({ x, y: y - 3, vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 4, r: 6 + Math.random() * 5, gr: 7, life: 1.8, t: 0, a: 0.55, sp: SP.smoke });
      }
      g.save(); g.setLineDash([2, 9]); g.lineDashOffset = (rev ? 1 : -1) * T * 16; g.lineCap = "round";
      curvePath(g, e); g.strokeStyle = rgb(PURPLE, 0.55); g.lineWidth = 3; g.stroke(); g.restore();
    });
    nodes.forEach((n, i) => {
      const v = V[i]; if (!v) return;
      const [x, y] = n.f;
      n.dark += ((v.believer ? 1 : 0) - n.dark) * Math.min(1, dt * 1.6);
      n.glow += ((v.clear ? 1 : Object.keys(v.immune || {}).length ? 0.55 : 0) - n.glow) * Math.min(1, dt * 2);
      if (n.dark > 0.02) {
        const s = 0.5 + 0.5 * ease(n.dark), sp = SP.stains[i];
        g.globalCompositeOperation = "multiply"; g.globalAlpha = Math.min(1, n.dark * 1.15);
        g.drawImage(sp, n.hx - 50 * s - 2, n.p[1] - 36 - 32 * s, 100 * s, 66 * s);
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        if (Math.random() < dt * 2.2 * n.dark) parts.push({ x: n.hx + (Math.random() - 0.5) * 20, y: n.p[1] - 56, vx: 3 + Math.random() * 3, vy: -9 - Math.random() * 5, r: 4, gr: 9, life: 2.6, t: 0, a: 0.5, sp: SP.smoke });
      }
      if (n.glow > 0.02) {
        const gy = n.p[1] - 28, gr = g.createRadialGradient(n.hx, gy, 2, n.hx, gy, 44);
        gr.addColorStop(0, rgb([255, 222, 150], 0.38 * n.glow)); gr.addColorStop(1, rgb([255, 222, 150], 0));
        g.globalCompositeOperation = "lighter"; g.fillStyle = gr; g.fillRect(n.hx - 44, gy - 44, 88, 88); g.globalCompositeOperation = "source-over";
      }
      const lamp = smooth(0.35, 1, tod) * (1 - n.dark * 0.6);
      if (lamp > 0.02 && n.win) {
        g.globalCompositeOperation = "lighter";
        n.win.forEach(([wx, wy], k) => { const fl = 0.85 + 0.15 * Math.sin(T * 7 + i + k * 2); const gr = g.createRadialGradient(wx, wy, 0, wx, wy, 9); gr.addColorStop(0, rgb([255, 190, 100], 0.55 * lamp * fl)); gr.addColorStop(1, rgb([255, 170, 80], 0)); g.fillStyle = gr; g.fillRect(wx - 9, wy - 9, 18, 18); });
        g.globalCompositeOperation = "source-over";
      }
      if (st.reach && st.reach.has(i)) {
        const pul = 0.5 + 0.5 * Math.sin(T * 3.2 + i);
        const gr = g.createRadialGradient(x, y, 0, x, y, 24);
        gr.addColorStop(0, rgb(GOLD, 0.5 + 0.2 * pul)); gr.addColorStop(1, rgb(GOLD, 0));
        g.save(); g.translate(x, y); g.scale(1, 0.38); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.restore();
        g.strokeStyle = rgb([200, 140, 40], 0.5 + 0.4 * pul); g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, 15 + pul * 2, 5.5 + pul, 0, 0, TAU); g.stroke();
      }
      if (st.targets && st.targets.has(i)) {
        const pul = 0.5 + 0.5 * Math.sin(T * 4 + i);
        const gr = g.createRadialGradient(x, y, 0, x, y, 30);
        gr.addColorStop(0, rgb(PURPLE, 0.45 + 0.2 * pul)); gr.addColorStop(1, rgb(PURPLE, 0));
        g.save(); g.translate(x, y); g.scale(1, 0.4); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.restore();
      }
      if (st.sel === i) {
        g.strokeStyle = rgb(CINNABAR, 0.9); g.lineWidth = 2.2; g.lineCap = "round"; g.beginPath();
        for (let j = 0; j <= 44; j++) { const an = -2.2 + (j / 44) * TAU * 1.08, r = 20 + Math.sin(j * 1.3) * 0.8; const px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 0.36; j ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
      }
    });
  }

  function label(g, n, v, st, i) {
    const [x, y] = n.f;
    g.font = `700 10px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle";
    const tw = g.measureText(n.name).width + 10, ty = y + 11;
    const bel = v && v.believer;
    g.fillStyle = bel ? "rgba(70,30,100,0.9)" : "rgba(250,245,232,0.9)";
    g.beginPath(); g.moveTo(x - tw / 2, ty - 6.5); g.lineTo(x + tw / 2, ty - 6.5); g.lineTo(x + tw / 2 - 1.5, ty + 6.5); g.lineTo(x - tw / 2 + 1.5, ty + 6.5); g.closePath(); g.fill();
    g.strokeStyle = bel ? "rgba(200,160,240,0.6)" : rgb(INK, 0.5); g.lineWidth = 0.6; g.stroke();
    g.fillStyle = bel ? "#f1e4ff" : rgb(INK); g.fillText(n.name, x, ty + 0.5);
    if (v && st.tricks) {
      const keys = Object.keys(v.immune || {}).filter((t) => v.immune[t]);
      keys.forEach((t, j) => {
        const T2 = st.tricks[t], px = x - (keys.length - 1) * 5.6 + j * 11.2, py = ty + 13;
        g.save(); g.translate(px, py); g.rotate(-0.06 + j * 0.04);
        g.fillStyle = T2.color; g.fillRect(-5, -5, 10, 10);
        g.strokeStyle = "rgba(250,240,225,0.7)"; g.lineWidth = 0.5; g.strokeRect(-4, -4, 8, 8);
        g.fillStyle = "#f8efe0"; g.font = `700 7px ${SERIF}`; g.fillText(T2.seal, 0, 0.4); g.restore();
      });
    }
    if (st.reach && st.reach.has(i)) {
      const b = Math.sin(T * 3 + i) * 2.5, hy = y - 60 + b;
      g.fillStyle = rgb(GOLD, 0.95); g.beginPath(); g.moveTo(x, hy + 7); g.quadraticCurveTo(x - 5, hy, x, hy - 5); g.quadraticCurveTo(x + 5, hy, x, hy + 7); g.fill();
      g.strokeStyle = rgb([150, 96, 20], 0.8); g.lineWidth = 0.7; g.stroke();
    }
    if (st.targets && st.targets.has(i)) {
      const b = Math.sin(T * 4 + i) * 2, hy = y - 62 + b;
      g.fillStyle = rgb(PURPLE, 0.95); g.beginPath(); g.arc(x, hy, 6.5, 0, TAU); g.fill();
      g.fillStyle = "#f3e6ff"; g.font = `700 8px ${SERIF}`; g.fillText("谣", x, hy + 0.5);
    }
  }

  function drawPeople(g, st, dt, kz) {
    const V = st.v || [];
    const order = nodes.map((_, i) => i).sort((a, b) => nodes[a].f[1] - nodes[b].f[1]);
    order.forEach((i) => {
      const f = figs[i], v = V[i];
      if (f) { f.possessed = !!(v && v.believer); f.update(dt); f.draw(g, kz); }
    });
    order.forEach((i) => label(g, nodes[i], V[i], st, i));
  }

  // ---------- 特效 ----------
  function drawFx(g, dt) {
    for (let n = parts.length - 1; n >= 0; n--) {
      const p = parts[n]; p.t += dt;
      if (p.t >= p.life) { parts.splice(n, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; p.vx *= 1 - dt * 0.8; p.r += (p.gr || 0) * dt;
      const u = p.t / p.life, a = p.a * Math.sin(Math.PI * Math.min(1, u * 1.4 + 0.1)) * (1 - u * 0.4);
      if (p.add) g.globalCompositeOperation = "lighter";
      g.globalAlpha = clamp(a, 0, 1); g.drawImage(p.sp, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      g.globalCompositeOperation = "source-over";
    }
    g.globalAlpha = 1;
    if (parts.length > 420) parts.splice(0, parts.length - 420);
    for (let n = fx.length - 1; n >= 0; n--) {
      const f = fx[n]; f.t += dt; const u = clamp(f.t / f.dur, 0, 1);
      if (f.kind === "travel") {
        const tt = easeIO(u), t2 = f.rev ? 1 - tt : tt, [x, y] = qpt(f.e, t2);
        const sp = f.col === "light" ? SP.light : f.col === "ink" ? SP.ink : SP.smoke, lit = f.col === "light";
        for (let k = 0; k < 3; k++) parts.push({ x: x + (Math.random() - 0.5) * 4, y: y - 3 + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 10, vy: -3 - Math.random() * 6, r: 5 + Math.random() * 4, gr: 8, life: lit ? 0.7 : 1.6, t: 0, a: lit ? 0.7 : 0.6, sp, add: lit });
        g.globalAlpha = 0.9; if (lit) g.globalCompositeOperation = "lighter";
        g.drawImage(sp, x - 9, y - 12, 18, 18); g.drawImage(sp, x - 6, y - 9, 12, 12);
        g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (f.kind === "splash") {
        const grow = ease(clamp(u * 6, 0, 1)), a = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4, s = (0.35 + 0.65 * grow) * f.s;
        g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.globalAlpha = 0.85 * a;
        g.drawImage(SP.splash[f.v], -50 * s, -50 * s, 100 * s, 100 * s); g.restore(); g.globalAlpha = 1;
      } else if (f.kind === "ring") {
        const r = 8 + f.r * ease(u);
        g.globalCompositeOperation = "lighter";
        const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        gr.addColorStop(0, rgb([255, 226, 150], 0.55 * (1 - u))); gr.addColorStop(0.7, rgb([255, 214, 130], 0.25 * (1 - u))); gr.addColorStop(1, rgb([255, 200, 110], 0));
        g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.fill();
        g.strokeStyle = rgb([255, 232, 170], 0.85 * (1 - u)); g.lineWidth = 1.4;
        for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU + 0.2, r0 = 10 + f.r * 0.6 * ease(u); g.beginPath(); g.moveTo(f.x + Math.cos(an) * r0, f.y + Math.sin(an) * r0); g.lineTo(f.x + Math.cos(an) * (r0 + 7), f.y + Math.sin(an) * (r0 + 7)); g.stroke(); }
        g.globalCompositeOperation = "source-over";
      } else if (f.kind === "seal") {
        const inU = clamp(f.t / 0.2, 0, 1), s = f.big ? lerp(2.6, 1, easeIO(inU)) : 1 + 1.4 * (1 - ease(Math.min(1, u * 2.2)));
        const a = (u < 0.78 ? 1 : (1 - u) / 0.22) * (f.big ? clamp(f.t / 0.06, 0, 1) : 1);
        if (f.big && inU >= 1 && !f.hit) { f.hit = true; shakeA = Math.max(shakeA, 5); kick = 1; for (let k = 0; k < 14; k++) { const an = (k / 14) * TAU; parts.push({ x: f.x + Math.cos(an) * 14, y: f.y + Math.sin(an) * 10, vx: Math.cos(an) * 30, vy: Math.sin(an) * 20, r: 4, gr: 10, life: 0.8, t: 0, a: 0.55, sp: SP.paper }); } }
        const sz = f.big ? 15 : 11;
        g.save(); g.translate(f.x, f.y); g.scale(s, s); g.rotate(f.big ? -0.12 : -0.08);
        g.fillStyle = rgb(f.col, 0.92 * a); g.fillRect(-sz, -sz, sz * 2, sz * 2);
        g.strokeStyle = `rgba(250,240,224,${0.75 * a})`; g.lineWidth = 0.9; g.strokeRect(-sz + 2.4, -sz + 2.4, sz * 2 - 4.8, sz * 2 - 4.8);
        g.fillStyle = `rgba(252,246,232,${a})`; g.font = `700 ${f.big ? 19 : 14}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(f.ch, 0, 1);
        g.restore();
      }
      if (f.t >= f.dur) { fx.splice(n, 1); if (f.done) f.done(); }
    }
  }

  // ---------- 尺寸 ----------
  function resize() {
    if (!cv) return;
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const nd = Math.min(window.devicePixelRatio || 1, 2);
    if (r.width === SW && r.height === SH && nd === dpr && L.over) return;
    dpr = nd; SW = r.width; SH = r.height;
    cv.width = Math.round(SW * dpr); cv.height = Math.round(SH * dpr);
    measure();
    buildOverlays();
    needBuild = true;
  }

  function pick(clientX, clientY) {
    const r = cv.getBoundingClientRect(), X = clientX - r.left, Y = clientY - r.top, k = S * cam.z;
    const wx = (X - anchor[0] - sx) / k + cam.x, wy = (Y - anchor[1] - sy) / k + cam.y;
    let best = -1, bd = 34;
    nodes.forEach((n, i) => {
      const d1 = Math.hypot(n.f[0] - wx, n.f[1] - 22 - wy);
      const inHouse = Math.abs(wx - n.hx) < n.hw / 2 && wy < n.p[1] && wy > n.p[1] - 58;
      const d = inHouse ? Math.min(d1, 20) : d1;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  // ---------- 对外 ----------
  const VM = {
    init(canvas, villagers, edgeList, lookOf) {
      cv = canvas; ctx = cv.getContext("2d");
      edges = edgeList;
      nodes = villagers.map((v) => {
        const p = [20 + v.x * 3.6, 70 + v.y * 3.3];
        const side = p[0] > 210 ? 1 : -1;
        const f = [p[0] - side * 15, p[1] + 2];
        return { p, f, name: v.name, side, hx: p[0] + side * 5, hw: 56, dark: 0, glow: 0, home: f[0] };
      });
      curves = edges.map(([a, b], i) => edgeCurve(a, b, i));
      findBridges();
      figs = villagers.map((v, i) => {
        const Lk = lookOf(i);
        return new Fig(Lk.key, { x: nodes[i].f[0], y: nodes[i].f[1], s: Lk.s * 0.92, dir: nodes[i].side < 0 ? 1 : -1, rim: true, vmax: 16 });
      });
      buildSprites();
      resize();
      window.addEventListener("resize", resize);
      if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
      cv.addEventListener("click", (e) => { const i = pick(e.clientX, e.clientY); if (i >= 0 && onPick) onPick(i); });
      // 村民的小动作：转身张望、在门口踱两步
      setInterval(() => {
        const i = Math.floor(Math.random() * figs.length), f = figs[i];
        if (!f || f.acts.length || f.target != null) return;
        if (Math.random() < 0.45) f.turn(-f.dir);
        else { const n = nodes[i], to = n.home + (Math.random() - 0.5) * 10; f.walkTo(to, 10).then(() => f.turn(n.side < 0 ? 1 : -1)); }
      }, 1700);
      requestAnimationFrame(frame);
    },
    bind(fn) { getState = fn; },
    onPick(fn) { onPick = fn; },
    resize,
    relayout() { occTick = 0; },
    focus(i) { focusI = i; },
    shake(a = 6) { shakeA = Math.max(shakeA, a); },
    // 谣言沿小路渗过去
    spread(from, to, ok) {
      return new Promise((res) => {
        const { i, rev } = findEdge(from, to);
        if (i < 0) return res();
        figs[to] && figs[to].turn(nodes[from].p[0] < nodes[to].p[0] ? -1 : 1);
        fx.push({ kind: "travel", e: curves[i], rev, t: 0, dur: 0.95, col: ok === false ? "ink" : "smoke", done: res });
      });
    },
    // 上当：一团墨泼开
    believe(i) {
      const [x, y] = nodes[i].f;
      fx.push({ kind: "splash", x, y: y - 26, s: 1.1, rot: Math.random() * TAU, v: i % 3, t: 0, dur: 1.5 });
      for (let k = 0; k < 18; k++) { const an = Math.random() * TAU, sp = 40 + Math.random() * 60; parts.push({ x, y: y - 22, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 30, g: 120, r: 2 + Math.random() * 3, gr: 1, life: 0.7, t: 0, a: 0.85, sp: SP.ink }); }
      for (let k = 0; k < 8; k++) parts.push({ x: x + (Math.random() - 0.5) * 30, y: y - 20 - Math.random() * 20, vx: (Math.random() - 0.5) * 12, vy: -10, r: 10, gr: 16, life: 2.2, t: 0, a: 0.5, sp: SP.smoke });
      shakeA = Math.max(shakeA, 3.5); kick = 1;
      return figs[i] ? figs[i].act("shock") : Promise.resolve();
    },
    // 识破：金光一圈，朱砂“破”字印砸下来
    seeThrough(i) {
      const [x, y] = nodes[i].f;
      fx.push({ kind: "ring", x, y: y - 24, r: 46, t: 0, dur: 1.1 });
      fx.push({ kind: "seal", big: true, x: x + 22, y: y - 62, ch: "破", col: CINNABAR, t: 0, dur: 1.6 });
      return figs[i] ? figs[i].act("shake") : Promise.resolve();
    },
    stamp(i, ch, col) {
      const [x, y] = nodes[i].f;
      fx.push({ kind: "seal", x: x + 16, y: y - 60, ch, col: typeof col === "string" ? Ink.util.hex(col) : col, t: 0, dur: 1.3 });
      return figs[i] ? figs[i].act("bow") : Promise.resolve();
    },
    // 辟谣：先在自己身上落一枚印，再顺着小路把光送给邻居
    teach(i, others, ch, col) {
      const c = typeof col === "string" ? Ink.util.hex(col) : col;
      const [x, y] = nodes[i].f;
      fx.push({ kind: "ring", x, y: y - 24, r: 40, t: 0, dur: 1 });
      VM.stamp(i, ch, c);
      others.forEach((j, n) => {
        const { i: ei, rev } = findEdge(i, j); if (ei < 0) return;
        setTimeout(() => fx.push({ kind: "travel", e: curves[ei], rev, t: 0, dur: 0.7, col: "light", done: () => { VM.stamp(j, ch, c); const [px, py] = nodes[j].f; fx.push({ kind: "ring", x: px, y: py - 24, r: 26, t: 0, dur: 0.8 }); } }), 260 + n * 120);
      });
    },
    // 村民在屏幕上的位置（测试用）
    screenOf(i) { const r = cv.getBoundingClientRect(), k = S * cam.z, n = nodes[i]; return [r.left + anchor[0] + sx + (n.f[0] - cam.x) * k, r.top + anchor[1] + sy + (n.f[1] - 20 - cam.y) * k]; },
    nod(i) { return figs[i] ? figs[i].act("bow") : Promise.resolve(); },
    neighborsOf(i) { return edges.filter((e) => e.includes(i)).map((e) => (e[0] === i ? e[1] : e[0])); },
  };
  window.VillageMap = VM;
})();
