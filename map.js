/* 谣言实验室 · 村子地图
   宣纸上的水墨村落：小路是干笔，村民是剪影；谣言像墨一样沿小路渗过去。 */
(() => {
  "use strict";
  const { Fig, util } = window.Ink;
  const { clamp, lerp, ease, easeIO, mix, rgb, mulberry, ridge } = util;
  const TAU = Math.PI * 2;
  const W = 400, H = 380;
  let cv, ctx, k = 1, grain = null;
  let getState = () => null, onPick = null;
  let nodes = [], edges = [], figs = [], T = 0, last = 0;
  const fx = [];            // 特效
  let gloom = 0;            // 谣言越多，纸面越暗

  const PAPER = [236, 228, 208], INK = [43, 42, 51], PURPLE = [96, 52, 140], GOLD = [214, 168, 70];

  function pos(v) { return [40 + v.x * 3.2, 78 + v.y * 2.9]; }

  function resize() {
    if (!cv) return;
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    k = cv.width / W;
    if (!grain) {
      const g = document.createElement("canvas"); g.width = g.height = 180;
      const gc = g.getContext("2d"), id = gc.createImageData(180, 180), rr = mulberry(11);
      for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rr() - 0.5) * 100; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      gc.putImageData(id, 0, 0); grain = ctx.createPattern(g, "repeat");
    }
  }

  // ---------- 背景：宣纸 + 远山 + 小河 ----------
  let bg = null;
  function buildBg() {
    bg = document.createElement("canvas"); bg.width = W * 2; bg.height = H * 2;
    const g = bg.getContext("2d"); g.scale(2, 2);
    g.fillStyle = rgb(PAPER); g.fillRect(0, 0, W, H);
    // 远山：淡墨两层
    [[90, 70, 0.006, 3.3, 0.10], [112, 46, 0.011, 8.1, 0.14]].forEach(([base, amp, f, seed, a]) => {
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 3) g.lineTo(x, base - amp * ridge(x * f + seed));
      g.lineTo(W, H); g.closePath();
      const gr = g.createLinearGradient(0, base - amp, 0, base + 40);
      gr.addColorStop(0, rgb(INK, a)); gr.addColorStop(1, rgb(INK, 0));
      g.fillStyle = gr; g.fill();
    });
    // 小河
    g.save(); g.globalAlpha = 0.18; g.strokeStyle = "#6f8796"; g.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      g.lineWidth = 16 - i * 5; g.beginPath(); g.moveTo(-10, 300 + i); g.bezierCurveTo(90, 260, 120, 372, 210, 360); g.bezierCurveTo(300, 348, 330, 392, 420, 372); g.stroke();
    }
    g.restore();
    // 稻田格
    g.strokeStyle = rgb(INK, 0.06); g.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(250 + i * 22, 352); g.lineTo(236 + i * 22, 380); g.stroke(); }
    // 印章
    g.fillStyle = "rgba(184,58,46,0.85)"; g.fillRect(W - 34, 12, 22, 22);
    g.fillStyle = "#f4efe4"; g.font = '700 13px "Songti SC","STSong","Noto Serif CJK SC",serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("村", W - 23, 23.5);
  }

  function house(g, x, y, s, lit, dark) {
    const wall = mix([243, 238, 226], PURPLE, dark * 0.35), roof = mix([52, 54, 62], PURPLE, dark * 0.5);
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = rgb(wall); g.fillRect(-20, -26, 40, 26);
    g.strokeStyle = rgb(INK, 0.35); g.lineWidth = 0.8; g.strokeRect(-20, -26, 40, 26);
    g.fillStyle = rgb(roof);
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const xx = d * (20 - i * 5); g.fillRect(xx - (d > 0 ? 6 : 0), -32 - i * 5, 6, 2.4); g.fillStyle = rgb(wall); g.fillRect(xx - (d > 0 ? 5 : -1), -30 - i * 5, 4, 5 + i * 5); g.fillStyle = rgb(roof); }
    g.beginPath(); g.moveTo(-13, -26); g.lineTo(13, -26); g.lineTo(9, -32); g.lineTo(-9, -32); g.fill();
    g.fillStyle = lit > 0.05 ? `rgba(255,${190 - dark * 60},${110 + dark * 60},${0.5 + lit * 0.5})` : rgb(roof, 0.75);
    g.fillRect(-12, -18, 6, 7); g.fillRect(6, -18, 6, 7);
    g.fillStyle = rgb(roof, 0.85); g.fillRect(-3.5, -11, 7, 11);
    g.restore();
  }

  // ---------- 小路 ----------
  function edgeCurve(a, b, i) {
    const [x1, y1] = nodes[a].p, [x2, y2] = nodes[b].p;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1;
    const bend = (((i * 37) % 7) - 3) * 4;
    return { x1, y1, x2, y2, cx: mx + (nx / L) * bend, cy: my + (ny / L) * bend };
  }
  const qpt = (e, t) => [lerp(lerp(e.x1, e.cx, t), lerp(e.cx, e.x2, t), t), lerp(lerp(e.y1, e.cy, t), lerp(e.cy, e.y2, t), t)];
  function findEdge(a, b) { const i = edges.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); return { i, rev: i >= 0 && edges[i][0] !== a }; }

  function drawPaths(g, st) {
    edges.forEach(([a, b], i) => {
      const e = edgeCurve(a, b, i);
      const both = st && st.v[a].believer && st.v[b].believer;
      g.lineCap = "round";
      g.strokeStyle = both ? rgb(PURPLE, 0.45) : rgb(INK, 0.28); g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(e.x1, e.y1 - 2); g.quadraticCurveTo(e.cx, e.cy - 2, e.x2, e.y2 - 2); g.stroke();
      g.strokeStyle = rgb(INK, 0.12); g.lineWidth = 1; g.setLineDash([6, 3, 2, 4]);
      g.beginPath(); g.moveTo(e.x1 + 1.5, e.y1); g.quadraticCurveTo(e.cx + 1.5, e.cy, e.x2 + 1.5, e.y2); g.stroke(); g.setLineDash([]);
    });
    // 谣言正在逼近的小路
    if (st && st.threatEdges) st.threatEdges.forEach(([from, to]) => {
      const { i, rev } = findEdge(from, to); if (i < 0) return;
      const e = edgeCurve(edges[i][0], edges[i][1], i);
      g.save(); g.strokeStyle = rgb(PURPLE, 0.75); g.lineWidth = 2.4; g.setLineDash([5, 7]); g.lineDashOffset = (rev ? 1 : -1) * T * 22;
      g.beginPath(); g.moveTo(e.x1, e.y1 - 2); g.quadraticCurveTo(e.cx, e.cy - 2, e.x2, e.y2 - 2); g.stroke(); g.restore();
    });
  }

  // ---------- 特效 ----------
  function inkBlob(g, x, y, r, a, seed, col) {
    const rr = mulberry(seed);
    g.fillStyle = rgb(col, a);
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const an = (i / 24) * TAU, q = r * (0.75 + rr() * 0.4);
      const px = x + Math.cos(an) * q, py = y + Math.sin(an) * q * 0.55;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
  }
  function drawFx(g, dt) {
    for (let n = fx.length - 1; n >= 0; n--) {
      const f = fx[n]; f.t += dt; const u = clamp(f.t / f.dur, 0, 1);
      if (f.kind === "travel") {
        const e = f.e, tt = easeIO(u), t2 = f.rev ? 1 - tt : tt;
        // 墨迹：沿小路留下渐淡的尾巴
        for (let j = 0; j < 14; j++) {
          const tb = clamp(t2 + (f.rev ? 1 : -1) * j * 0.025, 0, 1);
          const [x, y] = qpt(e, tb);
          g.fillStyle = rgb(f.col, (1 - j / 14) * 0.55); g.beginPath(); g.arc(x, y - 4, 5 - j * 0.28, 0, TAU); g.fill();
        }
      } else if (f.kind === "ink") {
        const r = 8 + 30 * ease(u), a = 0.5 * (1 - u * 0.7);
        inkBlob(g, f.x, f.y - 20, r, a, f.seed, PURPLE);
        inkBlob(g, f.x + 6, f.y - 26, r * 0.6, a * 0.8, f.seed + 1, INK);
      } else if (f.kind === "gold") {
        g.save(); g.globalCompositeOperation = "lighter";
        const r = 10 + 46 * ease(u), gr = g.createRadialGradient(f.x, f.y - 24, 0, f.x, f.y - 24, r);
        gr.addColorStop(0, `rgba(255,214,130,${0.6 * (1 - u)})`); gr.addColorStop(1, "rgba(255,200,100,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y - 24, r, 0, TAU); g.fill();
        g.strokeStyle = `rgba(255,220,150,${0.8 * (1 - u)})`; g.lineWidth = 1.4;
        for (let i = 0; i < 10; i++) { const an = (i / 10) * TAU + 0.3, r0 = 14 + 22 * ease(u); g.beginPath(); g.moveTo(f.x + Math.cos(an) * r0, f.y - 24 + Math.sin(an) * r0); g.lineTo(f.x + Math.cos(an) * (r0 + 8), f.y - 24 + Math.sin(an) * (r0 + 8)); g.stroke(); }
        g.restore();
      } else if (f.kind === "seal") {
        const s = 1 + 1.4 * (1 - ease(Math.min(1, u * 2.2))), a = u < 0.8 ? 1 : (1 - u) / 0.2;
        g.save(); g.translate(f.x, f.y); g.scale(s, s); g.rotate(-0.08);
        g.fillStyle = rgb(f.col, 0.9 * a); g.fillRect(-11, -11, 22, 22);
        g.fillStyle = `rgba(250,244,230,${a})`; g.font = '700 14px "Songti SC","STSong","Noto Serif CJK SC",serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(f.ch, 0, 1);
        g.restore();
      }
      if (f.t >= f.dur) { fx.splice(n, 1); if (f.done) f.done(); }
    }
  }

  // ---------- 主循环 ----------
  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; T += dt;
    const st = getState();
    const g = ctx;
    g.setTransform(k, 0, 0, k, 0, 0);
    if (!bg) buildBg();
    g.drawImage(bg, 0, 0, W, H);
    const nb = st ? st.v.filter((x) => x.believer).length : 0;
    gloom += ((st ? nb / 10 : 0) - gloom) * Math.min(1, dt * 1.5);
    drawPaths(g, st);
    // 节点底：可选/被盯上/选中
    nodes.forEach((n, i) => {
      const [x, y] = n.p, v = st && st.v[i];
      if (!v) return;
      if (st.reach && st.reach.has(i)) {
        const pul = 0.5 + 0.5 * Math.sin(T * 3 + i);
        g.strokeStyle = rgb(GOLD, 0.45 + 0.4 * pul); g.lineWidth = 1.6; g.setLineDash([3, 3]);
        g.beginPath(); g.ellipse(x, y, 19 + pul * 2, 6 + pul, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      }
      if (st.targets && st.targets.has(i)) {
        const pul = 0.5 + 0.5 * Math.sin(T * 4 + i);
        const gr = g.createRadialGradient(x, y, 0, x, y, 26);
        gr.addColorStop(0, rgb(PURPLE, 0.3 + 0.2 * pul)); gr.addColorStop(1, rgb(PURPLE, 0));
        g.save(); g.translate(0, y); g.scale(1, 0.35); g.translate(0, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.fill(); g.restore();
      }
    });
    // 房子 + 人：按 y 排序
    const order = nodes.map((n, i) => i).sort((a, b) => nodes[a].p[1] - nodes[b].p[1]);
    order.forEach((i) => {
      const n = nodes[i], [x, y] = n.p, v = st && st.v[i];
      const f = figs[i];
      const lit = v && (v.clear || Object.keys(v.immune || {}).length) ? 1 : 0;
      n.dark += ((v && v.believer ? 1 : 0) - n.dark) * Math.min(1, dt * 2);
      house(g, x + n.side * 15, y - 8, 0.62, lit, n.dark);
      if (v && v.believer) {
        // 屋顶冒墨烟
        for (let j = 0; j < 3; j++) {
          const tt = (T * 0.4 + j / 3 + i * 0.13) % 1, sx = x + n.side * 15 + Math.sin(T + j) * 3 + tt * 6, sy = y - 32 - tt * 26;
          const gr = g.createRadialGradient(sx, sy, 0, sx, sy, 5 + tt * 9);
          gr.addColorStop(0, rgb(PURPLE, 0.32 * (1 - tt) * n.dark)); gr.addColorStop(1, rgb(PURPLE, 0));
          g.fillStyle = gr; g.fillRect(sx - 15, sy - 15, 30, 30);
        }
      }
      if (v && v.clear) {
        const gr = g.createRadialGradient(x, y - 22, 0, x, y - 22, 30);
        gr.addColorStop(0, "rgba(255,206,120,0.28)"); gr.addColorStop(1, "rgba(255,206,120,0)");
        g.fillStyle = gr; g.fillRect(x - 30, y - 52, 60, 60);
      }
      if (f) {
        f.possessed = !!(v && v.believer);
        f.update(dt);
        f.draw(g, k);
      }
      // 选中：朱砂圈
      if (st && st.sel === i) {
        g.strokeStyle = "rgba(184,58,46,0.9)"; g.lineWidth = 2; g.beginPath();
        for (let j = 0; j <= 40; j++) { const an = -1.2 + (j / 40) * TAU * 1.05, r = 25 + Math.sin(j * 1.7) * 1.2; const px = x + Math.cos(an) * r, py = y - 22 + Math.sin(an) * r * 1.25; j ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
      }
      // 名字 + 学会识破的印
      g.font = '600 11px "Songti SC","STSong","Noto Serif CJK SC",serif'; g.textAlign = "center"; g.textBaseline = "top";
      g.fillStyle = v && v.believer ? rgb(PURPLE) : rgb(INK, 0.9);
      g.fillText(n.name, x, y + 5);
      if (v && st.tricks) {
        const keys = Object.keys(v.immune || {}).filter((t) => v.immune[t]);
        keys.forEach((t, j) => {
          const T2 = st.tricks[t], sx = x - (keys.length - 1) * 5.5 + j * 11, sy = y + 23;
          g.fillStyle = T2.color; g.fillRect(sx - 4.8, sy - 4.8, 9.6, 9.6);
          g.fillStyle = "#f6f0e2"; g.font = '700 7.5px "Songti SC","STSong","Noto Serif CJK SC",serif'; g.textBaseline = "middle"; g.fillText(T2.seal, sx, sy + 0.4);
        });
      }
    });
    drawFx(g, dt);
    // 纸面渐暗 + 暗角 + 纸纹
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, rgb(PURPLE, 0)); vg.addColorStop(1, rgb(mix(INK, PURPLE, 0.5), 0.12 + gloom * 0.45));
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (grain) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.06; g.fillStyle = grain; g.fillRect(0, 0, cv.width, cv.height); g.restore(); }
    requestAnimationFrame(frame);
  }

  // ---------- 对外 ----------
  const VM = {
    init(canvas, villagers, edgeList, lookOf) {
      cv = canvas; ctx = cv.getContext("2d");
      edges = edgeList;
      nodes = villagers.map((v, i) => ({ p: pos(v), name: v.name, side: i % 3 === 0 ? 1 : -1, dark: 0 }));
      const cx = W / 2;
      figs = villagers.map((v, i) => {
        const L = lookOf(i);
        const f = new Fig(L.key, { x: nodes[i].p[0], y: nodes[i].p[1], s: L.s, dir: nodes[i].p[0] < cx ? 1 : -1, rim: false, vmax: 30 });
        return f;
      });
      resize();
      window.addEventListener("resize", resize);
      if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
      cv.addEventListener("click", (e) => {
        const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
        let best = -1, bd = 36;
        nodes.forEach((n, i) => { const d = Math.hypot(n.p[0] - x, n.p[1] - 22 - y); if (d < bd) { bd = d; best = i; } });
        if (best >= 0 && onPick) onPick(best);
      });
      // 村民偶尔转身、张望
      setInterval(() => { const f = figs[Math.floor(Math.random() * figs.length)]; if (f && !f.acts.length) f.turn(-f.dir); }, 2600);
      requestAnimationFrame(frame);
    },
    bind(fn) { getState = fn; },
    onPick(fn) { onPick = fn; },
    resize,
    // 谣言沿小路渗过去
    spread(from, to, ok) {
      return new Promise((res) => {
        const { i, rev } = findEdge(from, to);
        if (i < 0) return res();
        figs[to] && figs[to].turn(nodes[from].p[0] < nodes[to].p[0] ? -1 : 1);
        fx.push({ kind: "travel", e: edgeCurve(edges[i][0], edges[i][1], i), rev, t: 0, dur: 0.75, col: ok === false ? INK : PURPLE, done: res });
      });
    },
    believe(i) {
      const [x, y] = nodes[i].p;
      fx.push({ kind: "ink", x, y, t: 0, dur: 1.1, seed: i * 7 + Math.floor(T * 10) });
      return figs[i] ? figs[i].act("shock") : Promise.resolve();
    },
    seeThrough(i) {
      const [x, y] = nodes[i].p;
      fx.push({ kind: "gold", x, y, t: 0, dur: 1.0 });
      return figs[i] ? figs[i].act("shake") : Promise.resolve();
    },
    stamp(i, ch, col) {
      const [x, y] = nodes[i].p;
      fx.push({ kind: "seal", x: x + 16, y: y - 50, ch, col: typeof col === "string" ? Ink.util.hex(col) : col, t: 0, dur: 1.2 });
      return figs[i] ? figs[i].act("bow") : Promise.resolve();
    },
    nod(i) { return figs[i] ? figs[i].act("bow") : Promise.resolve(); },
    neighborsOf(i) { return edges.filter((e) => e.includes(i)).map((e) => (e[0] === i ? e[1] : e[0])); },
  };
  window.VillageMap = VM;
})();
