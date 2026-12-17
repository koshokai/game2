// 谣言实验室 —— 先当谣言，再当辟谣员，学会识破逻辑谬误
(function () {
  "use strict";

  // ---------------- 五种骗术（逻辑谬误） ----------------
  const TRICKS = {
    crowd: {
      name: "从众", color: "#c8553d", seal: "众",
      def: "很多人都信，所以是真的",
      debunk: "信的人多，不代表它是真的。一千个人说错，还是错。",
    },
    authority: {
      name: "假权威", color: "#6c5b9e", seal: "权",
      def: "有名的人说的，所以是真的——可他根本不懂这一行",
      debunk: "明星、老板、网红不一定懂这件事。要看他拿出什么证据，而不是他有多出名。",
    },
    sample: {
      name: "以偏概全", color: "#b8862a", seal: "偏",
      def: "拿一两个例子，当成所有情况",
      debunk: "一两个例子说明不了全部。要问：别的人呢？一共查了多少个？",
    },
    posthoc: {
      name: "先后当因果", color: "#3e8a7e", seal: "因",
      def: "先发生的事，就当成后来那件事的原因",
      debunk: "先发生，不等于是原因。可能只是碰巧，也可能另有原因。",
    },
    fear: {
      name: "吓唬", color: "#a8323e", seal: "吓",
      def: "吓你、催你，不给你时间想",
      debunk: "吓人不是证据。越是催你赶紧转发，越要停下来核实。",
    },
  };
  const TYPES = Object.keys(TRICKS);

  // 上半场：同一条谣言的五种说法
  const P1_RUMOR = "吃西瓜籽，肚子里会长出西瓜";
  const P1_LINES = {
    crowd: "全村都在传，连隔壁村都知道了——吃西瓜籽肚子里会长西瓜！就你还不信？",
    authority: "城里那个唱歌很红的大明星亲口说的：西瓜籽会在肚子里发芽！",
    sample: "我表哥和表姐都吞过西瓜籽，俩人都胖了——吃了籽的人全都会长西瓜！",
    posthoc: "老刘上礼拜吞了一颗西瓜籽，这礼拜肚子就疼了，肯定是西瓜开始发芽了！",
    fear: "快吐出来！再晚西瓜就长大了，肚子会被撑破的！赶紧告诉你家里人！",
  };

  // 下半场：从没见过的新说法（不标骗术名，要你自己认出来）
  const P2_BANK = {
    crowd: [
      "班上同学全都说，晚上剪指甲会被小鬼偷走，就你不信？",
      "网上几万人点赞了：打雷的时候照镜子会被雷劈！",
      "现在谁还不知道？大家都说用左手吃饭会变笨。",
      "这条消息已经被转发十万次了，月亮肯定是一块大饼。",
      "我们小区家家户户都在往窗户上贴锡纸，大家都这么做，准没错。",
    ],
    authority: [
      "那个很有名的足球明星说了，每天喝三瓶可乐能长高。",
      "一位著名歌手在节目里讲：月亮其实是一块大饼。",
      "一个有一百万粉丝的美食博主说，打雷时照镜子会被雷劈。",
      "隔壁的大老板说晚上剪指甲会招小鬼——人家生意做那么大，还能错？",
      "电视剧里演医生的那个演员说，左手吃饭会变笨。",
    ],
    sample: [
      "我们班两个用左手吃饭的同学数学都不好，用左手的人都笨。",
      "我买过一次那家店的苹果，是酸的，那家的水果全都是酸的。",
      "我见过的两只黑猫都会抓人，所以黑猫都爱抓人。",
      "我认识两个高个子，都爱喝可乐，所以喝可乐的人都长得高。",
      "有个同学天天熬夜打游戏，成绩还很好，所以熬夜根本没坏处。",
    ],
    posthoc: [
      "我昨天穿了红袜子，今天考试就得了满分，红袜子能带来好运！",
      "公鸡一叫，太阳就出来了，所以是公鸡把太阳叫出来的。",
      "自从村口装了新路灯，下雨就变多了，是路灯招来的雨。",
      "我喝了那杯菊花茶以后，第二天感冒就好了，菊花茶专治感冒！",
      "我刚换了新书包，篮球比赛就赢了，这书包能转运！",
    ],
    fear: [
      "快！今晚十二点前不转发给十个人，你家就会停电一个月！",
      "别再用左手吃饭了！再晚就来不及了，脑子会越来越笨的！",
      "紧急通知！明天月亮要掉下来，赶紧囤粮食，晚了就买不到了！",
      "千万别在打雷时照镜子！出了事谁负责？快告诉家里人！",
      "可乐瓶里有怪虫！现在不扔就晚了，马上转给所有人！",
    ],
  };

  // ---------------- 村子 ----------------
  const VILLAGERS = [
    { look: "youth", s: 0.4, name: "阿强", weak: "crowd", motto: "大家都买的，准没错！", x: 50, y: 50 },
    { look: "granny", s: 0.36, name: "王奶奶", weak: "authority", motto: "电视上那个名人说的，肯定对。", x: 20, y: 17 },
    { look: "boy", s: 0.31, name: "小虎", weak: "crowd", motto: "班里同学都这么说！", x: 50, y: 13 },
    { look: "auntie", s: 0.37, name: "李婶", weak: "fear", motto: "哎呀，万一出事了怎么办！", x: 80, y: 17 },
    { look: "grandpa", s: 0.38, name: "孙爷爷", weak: "posthoc", motto: "那年扫帚星一出来，就闹了旱灾。", x: 12, y: 52 },
    { look: "uncle", s: 0.4, name: "张伯", weak: "sample", motto: "我邻居就是这样，所以都这样。", x: 88, y: 52 },
    { look: "teacher", s: 0.38, name: "周老师", weak: "authority", motto: "名气这么大的人，说话还能有错？", x: 20, y: 86 },
    { look: "bro", s: 0.4, name: "赵哥", weak: "posthoc", motto: "我穿红袜子那天就赢了，红袜子转运！", x: 50, y: 87 },
    { look: "girl", s: 0.31, name: "小美", weak: "fear", motto: "好可怕！我要马上告诉所有人！", x: 80, y: 86 },
    { look: "cook", s: 0.4, name: "钱厨子", weak: "sample", motto: "我做过一回就知道了，都一个样。", x: 32, y: 52 },
  ];
  const EDGES = [[0, 2], [0, 9], [0, 5], [0, 7], [0, 3], [1, 2], [2, 3], [1, 4], [4, 9], [1, 9],
    [3, 5], [5, 8], [4, 6], [6, 7], [7, 8], [6, 9]];
  const NB = VILLAGERS.map((_, i) => EDGES.filter((e) => e.includes(i)).map((e) => (e[0] === i ? e[1] : e[0])));

  const P1 = { moves: 8, goal: 6 };
  const P2 = { rounds: 6, perRound: 2, tokensPerRound: 2, maxTokens: 4, lose: 4 };

  // ---------------- 工具 ----------------
  const $ = (id) => document.getElementById(id);
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const screens = ["screen-start", "screen-game", "screen-end"];
  function show(id) {
    screens.forEach((s) => $(s).classList.toggle("active", s === id));
    $("plaque").hidden = id !== "screen-start";
    $("hud").hidden = id !== "screen-game";
    document.body.dataset.screen = id;
    document.body.classList.toggle("p2", !!(G && G.phase === 2));
    $("game-sheet").classList.remove("min");
    VM.relayout();
    window.scrollTo(0, 0);
  }
  // ---------- 表现：说话的人、计数跳动、出错抖一下 ----------
  const faces = {};
  const faceOf = (i) => faces[VILLAGERS[i].look] || (faces[VILLAGERS[i].look] = Ink.portrait(VILLAGERS[i].look, 70, 96, { s: 1.05 }));
  function say(i, html) {
    const f = $("say-face");
    f.className = "face" + (i == null ? " hint" : "");
    f.innerHTML = i == null ? "" : `<img alt="" src="${faceOf(i)}">`;
    void f.offsetWidth; f.classList.add("pop");
    $("info").innerHTML = html;
    $("info").classList.remove("pop"); void $("info").offsetWidth; $("info").classList.add("pop");
  }
  function bump(id) { const el = $(id).closest(".num") || $(id); el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  function jolt() { const el = $("game-sheet"); el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
  function msg(art, title, body, cb, tone) {
    $("msg-art").textContent = art; $("msg-art").className = "big-seal" + (tone ? " " + tone : ""); $("msg-title").textContent = title; $("msg-body").innerHTML = body;
    $("screen-msg").hidden = false;
    $("btn-msg").onclick = () => { $("screen-msg").hidden = true; if (cb) cb(); };
  }
  const dot = (t) => `<i class="dot" style="background:${TRICKS[t].color}">${TRICKS[t].seal}</i>`;

  const SAVE_KEY = "yaoyan-save-v1";
  const save = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })();
  save.seen = save.seen || {}; save.blocked = save.blocked || {};
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  // ---------------- 状态 ----------------
  let G = null;
  function freshVillage() {
    return VILLAGERS.map((v, i) => ({ ...v, i, believer: i === 0, clear: false, immune: {} }));
  }
  const believers = () => G.v.filter((x) => x.believer).length;
  const reachable = (i) => {
    const x = G.v[i];
    return !x.believer && !x.clear && NB[i].some((j) => G.v[j].believer);
  };

  // ---------------- 村子（水墨地图） ----------------
  const VM = window.VillageMap;
  VM.init($("map"), VILLAGERS, EDGES, (i) => ({ key: VILLAGERS[i].look, s: VILLAGERS[i].s }));
  const idleVillage = freshVillage();
  VM.bind(() => {
    if (!G || !$("screen-game").classList.contains("active") && !$("screen-end").classList.contains("active")) return { v: idleVillage, tricks: TRICKS, time: 0.08 };
    // 一轮一轮过去，天色从早到暮
    const time = G.phase === 1 ? (P1.moves - G.moves) / P1.moves : Math.max(0, G.round - 1) / (P2.rounds - 1);
    const st = { v: G.v, sel: G.sel, tricks: TRICKS, time };
    if (G.phase === 1 && !G.busy) st.reach = new Set(G.v.filter((x) => reachable(x.i)).map((x) => x.i));
    if (G.phase === 2 && G.threats && G.threats.length) {
      st.targets = new Set(G.threats.map((t) => t.target));
      st.threatEdges = [];
      G.threats.forEach((t) => NB[t.target].forEach((j) => { if (G.v[j].believer) st.threatEdges.push([j, t.target]); }));
    }
    return st;
  });
  VM.onPick((i) => { if (G && $("screen-game").classList.contains("active") && !G.busy) tapVillager(i); });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const sourceOf = (i) => NB[i].find((j) => G.v[j].believer);
  function drawVillage() {
    const b = String(believers());
    if ($("hud-bel").textContent !== b) { $("hud-bel").textContent = b; bump("hud-bel"); }
  }

  // 首页：村里人交头接耳，墨迹沿小路来回走
  (async function whisper() {
    for (;;) {
      await sleep(1800 + Math.random() * 1600);
      if (!$("screen-start").classList.contains("active")) continue;
      const [a, b] = EDGES[rnd(EDGES.length)];
      VM.spread(a, b, false);
    }
  })();

  function tapVillager(i) {
    G.sel = i;
    const x = G.v[i];
    let state = x.believer ? "（已经信了）" : x.clear ? "（已经识破了）" : "";
    const imm = TYPES.filter((t) => x.immune[t]).map((t) => TRICKS[t].name);
    let html = `<b>${x.name}</b>${state}<br><span class="quote">口头禅：“${x.motto}”</span>`;
    if (imm.length) html += `<br><small>已经会识破：${imm.join("、")}</small>`;
    if (G.phase === 1) {
      if (reachable(i)) html += `<br>→ 选下面一张骗术卡去骗他`;
      else if (!x.believer && !x.clear) html += `<br><small>他身边还没有人信，谣言传不到他。</small>`;
    }
    say(i, html);
    if (!G.tappedOnce) { G.tappedOnce = true; $("rumor-line").classList.add("min"); VM.relayout(); }
    drawVillage();
    if (G.phase === 1) drawHand(); else { drawThreats(); drawVaccines(); }
  }

  // ---------------- 上半场：我是谣言 ----------------
  function startP1() {
    G = { phase: 1, v: freshVillage(), moves: P1.moves, sel: null, log: [] };
    $("hud-mode").textContent = "我是谣言";
    $("hud-bel-goal").textContent = "/ " + P1.goal;
    $("hud-turn-label").textContent = "剩余步数";
    $("hud-turn").textContent = G.moves;
    $("rumor-line").innerHTML = `你是一条谣言：“<b>${P1_RUMOR}</b>”。<br><small>阿强已经信了你，从他身边的人开始传。</small>`;
    say(null, "点一个<b>发光</b>的村民，看看他的口头禅，再选一种说法去骗他。");
    $("rumor-line").classList.remove("min");
    $("hand").hidden = false; $("p2-panel").hidden = true;
    show("screen-game");
    drawVillage(); drawHand();
  }

  function drawHand() {
    const h = $("hand");
    const can = !G.busy && G.sel !== null && reachable(G.sel);
    h.innerHTML = TYPES.map((t, k) =>
      `<button class="card-trick" data-t="${t}" style="--c:${TRICKS[t].color};--r:${[-2.2, 1.6, -1, 2.2, -1.6][k]}deg;--k:${k}" ${can ? "" : "disabled"}>` +
      `<i class="sm">${TRICKS[t].seal}</i><div class="tname">${TRICKS[t].name}</div><div class="tline">${P1_LINES[t]}</div></button>`).join("");
    h.querySelectorAll("button").forEach((b) => (b.onclick = () => playTrick(b.dataset.t)));
  }

  async function playTrick(t) {
    if (G.busy) return;
    const i = G.sel, x = G.v[i];
    G.busy = true;
    G.moves--;
    $("hud-turn").textContent = G.moves; bump("hud-turn");
    drawHand();
    const ok = x.weak === t && !x.immune[t];
    await VM.spread(sourceOf(i), i, ok);
    if (ok) {
      x.believer = true;
      save.seen[t] = true; persist();
      G.log.push({ who: x.name, t, ok: true });
      G.sel = null;
      VM.believe(i);
      drawVillage();
      say(i, `<div><b>${x.name}</b>：“啊？真的吗！我得赶紧告诉别人！”</div>` +
        `<small>“${TRICKS[t].name}”正好戳中了他——他的口头禅就是“${x.motto}”</small>`);
      await sleep(900);
      G.busy = false;
      drawHand();
      return afterP1Move();
    }
    // 识破：自己清醒，还把识破的理由告诉邻居
    x.clear = true;
    x.immune[t] = true;
    VM.seeThrough(i);
    VM.shake(7); jolt();
    const told = [];
    await sleep(700);
    NB[i].forEach((j, n) => { const y = G.v[j]; if (!y.believer && !y.immune[t]) { y.immune[t] = true; told.push(y.name); setTimeout(() => VM.stamp(j, TRICKS[t].seal, TRICKS[t].color), n * 160); } });
    G.log.push({ who: x.name, t, ok: false });
    G.sel = null;
    drawVillage();
    await sleep(told.length ? 900 : 300);
    G.busy = false;
    drawHand();
    const body = `<div><b>${x.name}</b>：“这是<b>${TRICKS[t].name}</b>吧？${TRICKS[t].debunk}”</div>` +
      (told.length ? `<div class="small">他还把这个道理讲给了 ${told.join("、")} 听——他们以后不吃“${TRICKS[t].name}”这一套了。</div>` : "") +
      `<div class="small">他的口头禅是“${x.motto}”，你本该用“${TRICKS[x.weak].name}”。</div>`;
    msg("破", `${x.name} 识破了你！`, body, afterP1Move, "jade");
  }

  function afterP1Move() {
    const b = believers();
    if (b >= P1.goal) return endP1(true);
    const any = G.v.some((x, i) => reachable(i));
    if (G.moves <= 0 || !any) return endP1(false);
  }

  function endP1(win) {
    $("end-art").textContent = win ? "谣" : "破"; $("end-art").className = "big-seal" + (win ? " purple" : " jade");
    $("end-title").textContent = win ? "谣言传开了！" : "谣言被识破了";
    $("end-sub").innerHTML = win
      ? `${believers()} 个村民信了“${P1_RUMOR}”。<br>现在你知道谣言是怎么钻空子的了——下半场，换你来守护村子。`
      : `只有 ${believers()} 个人信了你。<br>每个人只吃一种骗术：先读懂他的口头禅，再选说法。`;
    $("end-review").innerHTML = "<h3>这一局的骗术</h3>" + G.log.map((l) =>
      `<div>${dot(l.t)} 对${l.who}用“${TRICKS[l.t].name}” —— ${l.ok ? '<span class="tag no">信了</span>' : '<span class="tag ok">被识破</span>'}</div>`).join("") +
      `<p class="small">骗人的套路，你现在比谁都熟。这正是下半场需要的本事。</p>`;
    if (win) { save.p1 = true; persist(); $("btn-p2").disabled = false; }
    $("btn-next").textContent = win ? "下半场：我是辟谣员" : "看看骗术图鉴";
    $("btn-next").onclick = win ? startP2 : openDex;
    $("btn-again").onclick = startP1;
    show("screen-end");
  }

  // ---------------- 下半场：我是辟谣员 ----------------
  function startP2() {
    const bank = {};
    TYPES.forEach((t) => (bank[t] = shuffle(P2_BANK[t].slice())));
    G = { phase: 2, v: freshVillage(), round: 0, tokens: 0, sel: null, bank, log: [], placed: [] };
    $("hud-mode").textContent = "我是辟谣员";
    $("hud-bel-goal").textContent = "/ " + P2.lose;
    $("hud-turn-label").textContent = "第几轮";
    $("rumor-line").innerHTML = `谣言又来了，阿强已经信了。每轮它会对两个人下手——<b>读它说的话，认出用的是哪种骗术</b>，提前教会那个人识破它。<br><small>教会一个人，他的邻居也会跟着学会。</small>`;
    $("hand").hidden = true; $("p2-panel").hidden = false;
    $("rumor-line").classList.remove("min");
    show("screen-game");
    nextRound();
  }

  function nextRound() {
    G.round++;
    G.tokens = Math.min(P2.maxTokens, G.tokens + P2.tokensPerRound);
    G.placed = [];
    $("hud-turn").textContent = `${G.round}/${P2.rounds}`; bump("hud-turn");
    // 谣言挑选目标
    const frontier = G.v.filter((x, i) => !x.believer && NB[i].some((j) => G.v[j].believer)).map((x) => x.i);
    shuffle(frontier);
    G.threats = frontier.slice(0, P2.perRound).map((target) => {
      let t = TYPES[rnd(TYPES.length)];
      if (!G.bank[t].length) G.bank[t] = shuffle(P2_BANK[t].slice());
      return { target, t, line: G.bank[t].pop() };
    });
    G.sel = null;
    say(null, "读谣言要说的话，点那张卡（或地图上的村民），再选他要学会识破的骗术。");
    drawThreats(); drawVillage(); drawVaccines();
    if (!G.threats.length) resolveRound();
  }

  function drawThreats() {
    $("threats").innerHTML = G.threats.map((th) => {
      const x = G.v[th.target];
      const safe = x.immune[th.t];
      return `<div class="threat${G.sel === th.target ? " sel" : ""}${safe ? " safe" : ""}" data-i="${th.target}"><span class="who">谣言 → ${x.name}</span>：“${th.line}”${safe ? '<small class="ok">他已经会识破这一招</small>' : ""}</div>`;
    }).join("");
    $("threats").classList.toggle("picking", G.sel !== null && G.threats.some((th) => th.target === G.sel));
    $("threats").querySelectorAll(".threat").forEach((el) => (el.onclick = () => { if (!G.busy) tapVillager(+el.dataset.i); }));
    $("tokens").textContent = G.tokens;
  }

  function drawVaccines() {
    const box = $("vaccines");
    const can = !G.busy && G.sel !== null && !G.v[G.sel].believer && G.tokens > 0;
    box.innerHTML = TYPES.map((t, k) =>
      `<button class="vac" data-t="${t}" style="--c:${TRICKS[t].color};--r:${[-1.6, 1.2, -0.8, 1.6, -1.2][k]}deg" ${can && !G.v[G.sel].immune[t] ? "" : "disabled"}>` +
      `<i class="sm">${TRICKS[t].seal}</i><b>${TRICKS[t].name}</b><span>${TRICKS[t].def}</span></button>`).join("");
    box.querySelectorAll("button").forEach((b) => (b.onclick = () => vaccinate(b.dataset.t)));
    // 没选中能教的人时，先把疫苗收起来，给地图腾地方
    box.hidden = !can;
    $("tokens").textContent = G.tokens;
  }

  function vaccinate(t) {
    const i = G.sel, x = G.v[i];
    G.tokens--;
    const taught = [x.name], taughtIdx = [];
    x.immune[t] = true;
    NB[i].forEach((j) => { const y = G.v[j]; if (!y.believer && !y.immune[t]) { y.immune[t] = true; taught.push(y.name); taughtIdx.push(j); } });
    G.placed.push({ who: x.name, t });
    VM.teach(i, taughtIdx, TRICKS[t].seal, TRICKS[t].color);
    say(i, `你教会了 <b>${taught.join("、")}</b> 识破“${TRICKS[t].name}”：${TRICKS[t].debunk}`);
    G.sel = null;
    drawThreats(); drawVillage(); drawVaccines();
  }

  async function resolveRound() {
    if (G.busy) return;
    G.busy = true; $("btn-resolve").disabled = true; drawVaccines();
    const lines = [];
    for (const th of G.threats) {
      const x = G.v[th.target];
      if (x.believer) continue;
      const blocked = !!x.immune[th.t];
      const src = sourceOf(th.target);
      VM.focus(th.target);
      await sleep(350);
      if (src !== undefined) await VM.spread(src, th.target, !blocked);
      if (blocked) {
        VM.seeThrough(th.target);
        save.blocked[th.t] = (save.blocked[th.t] || 0) + 1;
        lines.push(`<div><span class="tag ok">识破</span><b>${x.name}</b>：“这不就是<b>${TRICKS[th.t].name}</b>吗？${TRICKS[th.t].debunk}”</div>`);
      } else {
        x.believer = true;
        VM.believe(th.target);
        VM.shake(5);
        lines.push(`<div><span class="tag no">上当</span><b>${x.name}</b> 信了。<span class="small">谣言用的是 ${dot(th.t)}<b>${TRICKS[th.t].name}</b>：${TRICKS[th.t].def}。</span></div>`);
      }
      G.log.push({ line: th.line, t: th.t, who: x.name, blocked });
      drawVillage();
      await sleep(800);
    }
    persist();
    VM.focus(null);
    G.threats = [];
    drawThreats();
    drawVillage();
    await sleep(400);
    G.busy = false; $("btn-resolve").disabled = false;
    const b = believers();
    const done = b >= P2.lose || G.round >= P2.rounds;
    msg(b >= P2.lose ? "危" : "守", `第 ${G.round} 轮`, (lines.join("") || "<div>谣言没找到下手的人。</div>") +
      `<div>现在相信谣言的人：<b>${b}</b> / ${P2.lose}</div>`, () => (done ? endP2(b < P2.lose) : nextRound()), b >= P2.lose ? "purple" : "jade");
  }

  function endP2(win) {
    $("end-art").textContent = win ? "守" : "危"; $("end-art").className = "big-seal" + (win ? " jade" : " purple");
    $("end-title").textContent = win ? "村子守住了！" : "谣言占领了村子";
    $("end-sub").innerHTML = win
      ? `六轮下来，只有 ${believers()} 个人信了谣言。<br>这些话你以前一句都没见过，可你一眼就看穿了套路。`
      : `相信谣言的人达到了 ${P2.lose} 个。看看下面哪些套路没认出来。`;
    const missed = G.log.filter((l) => !l.blocked);
    $("end-review").innerHTML = "<h3>复盘</h3>" + G.log.map((l) =>
      `<div class="small">${l.blocked ? '<span class="tag ok">识破</span>' : '<span class="tag no">上当</span>'}${dot(l.t)}<b>${TRICKS[l.t].name}</b>：“${l.line}”</div>`).join("") +
      (missed.length ? `<p class="small">没认出来的套路，再读一遍它们的特征。</p>` : `<p class="small">一条都没漏。你已经能教别人识破谣言了。</p>`);
    if (win) { save.p2 = true; persist(); }
    $("btn-again").onclick = startP2;
    $("btn-next").textContent = "骗术图鉴";
    $("btn-next").onclick = openDex;
    show("screen-end");
  }

  // ---------------- 图鉴 ----------------
  function openDex() {
    $("dex-list").innerHTML = TYPES.map((t) => {
      const T = TRICKS[t];
      const seen = save.seen[t], n = save.blocked[t] || 0;
      const lvl = n >= 2 ? "已能识破" : seen ? "用过" : "未解锁";
      return `<div class="dex-item ${seen || n ? "" : "locked"}"><div class="face" style="background:${T.color}">${T.seal}</div><div>` +
        `<b>${T.name}</b> <small>${lvl}</small><p>${T.def}</p>` +
        (seen || n ? `<p>例：“${P1_LINES[t]}”</p><p>识破：${T.debunk}</p>` : "<p>在上半场成功用一次才能解锁</p>") + `</div></div>`;
    }).join("");
    $("screen-dex").hidden = false;
  }

  // ---------------- 事件 ----------------
  $("btn-p1").onclick = startP1;
  $("btn-p2").onclick = startP2;
  $("btn-resolve").onclick = resolveRound;
  $("btn-home").onclick = () => show("screen-start");
  $("btn-dex-start").onclick = openDex;
  $("btn-dex-close").onclick = () => { $("screen-dex").hidden = true; };
  $("grip").onclick = () => { $("game-sheet").classList.toggle("min"); VM.relayout(); };
  $("rumor-line").onclick = () => { $("rumor-line").classList.toggle("min"); VM.relayout(); };
  $("btn-pause").onclick = () => { $("screen-pause").hidden = false; };
  $("btn-resume").onclick = () => { $("screen-pause").hidden = true; };
  $("btn-quit").onclick = () => { $("screen-pause").hidden = true; show("screen-start"); };
  if (save.p1) { $("btn-p2").disabled = false; }

  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});

  window.__yaoyan = { get G() { return G; }, TRICKS, VILLAGERS, NB };
})();
