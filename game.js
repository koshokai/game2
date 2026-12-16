// 谣言实验室 —— 先当谣言，再当辟谣员，学会识破逻辑谬误
(function () {
  "use strict";

  // ---------------- 五种骗术（逻辑谬误） ----------------
  const TRICKS = {
    crowd: {
      name: "从众", color: "#ff6b4a",
      def: "很多人都信，所以是真的",
      debunk: "信的人多，不代表它是真的。一千个人说错，还是错。",
    },
    authority: {
      name: "假权威", color: "#7b61ff",
      def: "有名的人说的，所以是真的——可他根本不懂这一行",
      debunk: "明星、老板、网红不一定懂这件事。要看他拿出什么证据，而不是他有多出名。",
    },
    sample: {
      name: "以偏概全", color: "#ffb627",
      def: "拿一两个例子，当成所有情况",
      debunk: "一两个例子说明不了全部。要问：别的人呢？一共查了多少个？",
    },
    posthoc: {
      name: "先后当因果", color: "#2ec4b6",
      def: "先发生的事，就当成后来那件事的原因",
      debunk: "先发生，不等于是原因。可能只是碰巧，也可能另有原因。",
    },
    fear: {
      name: "吓唬", color: "#e63946",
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
    { face: "🧑", name: "阿强", weak: "crowd", motto: "大家都买的，准没错！", x: 50, y: 50 },
    { face: "👵", name: "王奶奶", weak: "authority", motto: "电视上那个名人说的，肯定对。", x: 20, y: 17 },
    { face: "👦", name: "小虎", weak: "crowd", motto: "班里同学都这么说！", x: 50, y: 13 },
    { face: "👩", name: "李婶", weak: "fear", motto: "哎呀，万一出事了怎么办！", x: 80, y: 17 },
    { face: "👴", name: "孙爷爷", weak: "posthoc", motto: "那年扫帚星一出来，就闹了旱灾。", x: 12, y: 52 },
    { face: "👨‍🦳", name: "张伯", weak: "sample", motto: "我邻居就是这样，所以都这样。", x: 88, y: 52 },
    { face: "👩‍🏫", name: "周老师", weak: "authority", motto: "名气这么大的人，说话还能有错？", x: 20, y: 86 },
    { face: "🧔", name: "赵哥", weak: "posthoc", motto: "我穿红袜子那天就赢了，红袜子转运！", x: 50, y: 87 },
    { face: "👧", name: "小美", weak: "fear", motto: "好可怕！我要马上告诉所有人！", x: 80, y: 86 },
    { face: "👨‍🍳", name: "钱厨子", weak: "sample", motto: "我做过一回就知道了，都一个样。", x: 32, y: 52 },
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
  function show(id) { screens.forEach((s) => $(s).classList.toggle("active", s === id)); window.scrollTo(0, 0); }
  function msg(art, title, body, cb) {
    $("msg-art").textContent = art; $("msg-title").textContent = title; $("msg-body").innerHTML = body;
    $("screen-msg").hidden = false;
    $("btn-msg").onclick = () => { $("screen-msg").hidden = true; if (cb) cb(); };
  }
  const dot = (t) => `<i class="dot" style="background:${TRICKS[t].color}"></i>`;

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

  // ---------------- 绘制村子 ----------------
  function drawVillage() {
    const box = $("village");
    box.querySelectorAll(".vnode").forEach((n) => n.remove());
    const svg = $("edges");
    let lines = "";
    EDGES.forEach(([a, b]) => {
      const A = VILLAGERS[a], B = VILLAGERS[b];
      const th = G.threats && G.threats.some((t) => (t.target === a && G.v[b].believer) || (t.target === b && G.v[a].believer));
      lines += `<line x1="${A.x}%" y1="${A.y}%" x2="${B.x}%" y2="${B.y}%" class="${th ? "threat" : ""}"/>`;
    });
    svg.innerHTML = lines;
    G.v.forEach((x) => {
      const n = document.createElement("div");
      let cls = "vnode";
      if (x.believer) cls += " believer";
      else if (x.clear) cls += " clear";
      if (G.phase === 1 && reachable(x.i)) cls += " reach";
      if (G.phase === 2 && G.threats && G.threats.some((t) => t.target === x.i)) cls += " target";
      if (G.sel === x.i) cls += " sel";
      if (G.flip === x.i) cls += " flip";
      n.className = cls;
      n.style.left = x.x + "%"; n.style.top = x.y + "%";
      const shields = TYPES.filter((t) => x.immune[t]).map((t) => `<i style="background:${TRICKS[t].color}"></i>`).join("");
      n.innerHTML = `<div class="vface">${x.face}</div><div class="vname">${x.name}</div><div class="shields">${shields}</div>`;
      n.onclick = () => tapVillager(x.i);
      box.appendChild(n);
    });
    G.flip = null;
    $("hud-bel").textContent = believers();
  }

  function tapVillager(i) {
    G.sel = i;
    const x = G.v[i];
    let state = x.believer ? "（已经信了）" : x.clear ? "（已经识破了）" : "";
    const imm = TYPES.filter((t) => x.immune[t]).map((t) => TRICKS[t].name);
    let html = `<b>${x.face} ${x.name}</b>${state}<br><span class="quote">口头禅：“${x.motto}”</span>`;
    if (imm.length) html += `<br><small>已经会识破：${imm.join("、")}</small>`;
    if (G.phase === 1) {
      if (reachable(i)) html += `<br>👉 选一张骗术卡去骗他`;
      else if (!x.believer && !x.clear) html += `<br><small>他身边还没有人信，谣言传不到他。</small>`;
    }
    $("info").innerHTML = html;
    drawVillage();
    if (G.phase === 1) drawHand(); else drawVaccines();
  }

  // ---------------- 上半场：我是谣言 ----------------
  function startP1() {
    G = { phase: 1, v: freshVillage(), moves: P1.moves, sel: null, log: [] };
    $("hud-mode").textContent = "我是谣言";
    $("hud-bel-goal").textContent = "/ " + P1.goal;
    $("hud-turn-label").textContent = "剩余步数";
    $("hud-turn").textContent = G.moves;
    $("rumor-line").innerHTML = `🗯️ 你是一条谣言：“<b>${P1_RUMOR}</b>”。<br>阿强已经信了你。从他身边的人开始传。`;
    $("info").innerHTML = "点一个<b>发光</b>的村民，看看他的口头禅，再选一种说法去骗他。";
    $("hand").hidden = false; $("p2-panel").hidden = true;
    show("screen-game");
    drawVillage(); drawHand();
  }

  function drawHand() {
    const h = $("hand");
    const can = G.sel !== null && reachable(G.sel);
    h.innerHTML = TYPES.map((t) =>
      `<button class="card-trick" data-t="${t}" ${can ? "" : "disabled"}>` +
      `<div class="tname">${dot(t)}${TRICKS[t].name}</div><div>${P1_LINES[t]}</div></button>`).join("");
    h.querySelectorAll("button").forEach((b) => (b.onclick = () => playTrick(b.dataset.t)));
  }

  function playTrick(t) {
    const i = G.sel, x = G.v[i];
    G.moves--;
    $("hud-turn").textContent = G.moves;
    let body;
    if (x.weak === t && !x.immune[t]) {
      x.believer = true;
      save.seen[t] = true; persist();
      body = `<div>${x.face} <b>${x.name}</b>：“啊？真的吗！我得赶紧告诉别人！”</div>` +
        `<div class="small">“${TRICKS[t].name}”正好戳中了他——他的口头禅就是“${x.motto}”</div>`;
      G.log.push({ who: x.name, t, ok: true });
      G.flip = i;
      G.sel = null;
      drawVillage(); drawHand();
      $("info").innerHTML = body;
      return afterP1Move();
    }
    // 识破：自己清醒，还把识破的理由告诉邻居
    x.clear = true;
    x.immune[t] = true;
    const told = [];
    NB[i].forEach((j) => { const y = G.v[j]; if (!y.believer && !y.immune[t]) { y.immune[t] = true; told.push(y.name); } });
    G.log.push({ who: x.name, t, ok: false });
    G.sel = null; G.flip = i;
    drawVillage(); drawHand();
    body = `<div>${x.face} <b>${x.name}</b>：“这是<b>${TRICKS[t].name}</b>吧？${TRICKS[t].debunk}”</div>` +
      (told.length ? `<div class="small">他还把这个道理讲给了 ${told.join("、")} 听——他们以后不吃“${TRICKS[t].name}”这一套了。</div>` : "") +
      `<div class="small">他的口头禅是“${x.motto}”，你本该用“${TRICKS[x.weak].name}”。</div>`;
    msg("💡", `${x.name} 识破了你！`, body, afterP1Move);
  }

  function afterP1Move() {
    const b = believers();
    if (b >= P1.goal) return endP1(true);
    const any = G.v.some((x, i) => reachable(i));
    if (G.moves <= 0 || !any) return endP1(false);
  }

  function endP1(win) {
    $("end-art").textContent = win ? "🗯️" : "💡";
    $("end-title").textContent = win ? "谣言传开了！" : "谣言被识破了";
    $("end-sub").innerHTML = win
      ? `${believers()} 个村民信了“${P1_RUMOR}”。<br>现在你知道谣言是怎么钻空子的了——下半场，换你来守护村子。`
      : `只有 ${believers()} 个人信了你。<br>每个人只吃一种骗术：先读懂他的口头禅，再选说法。`;
    $("end-review").innerHTML = "<h3>这一局的骗术</h3>" + G.log.map((l) =>
      `<div>${dot(l.t)} 对${l.who}用“${TRICKS[l.t].name}” —— ${l.ok ? "✅ 信了" : "❌ 被识破"}</div>`).join("") +
      `<p class="small">骗人的套路，你现在比谁都熟。这正是下半场需要的本事。</p>`;
    if (win) { save.p1 = true; persist(); $("btn-p2").disabled = false; $("btn-p2").textContent = "🛡️ 下半场：辟谣员"; }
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
    $("rumor-line").innerHTML = `🛡️ 谣言又来了，阿强已经信了。每轮它会对两个人下手——<b>读它说的话，认出用的是哪种骗术</b>，提前教会那个人识破它。<br><small>教会一个人，他的邻居也会跟着学会。</small>`;
    $("hand").hidden = true; $("p2-panel").hidden = false;
    show("screen-game");
    nextRound();
  }

  function nextRound() {
    G.round++;
    G.tokens = Math.min(P2.maxTokens, G.tokens + P2.tokensPerRound);
    G.placed = [];
    $("hud-turn").textContent = `${G.round}/${P2.rounds}`;
    // 谣言挑选目标
    const frontier = G.v.filter((x, i) => !x.believer && NB[i].some((j) => G.v[j].believer)).map((x) => x.i);
    shuffle(frontier);
    G.threats = frontier.slice(0, P2.perRound).map((target) => {
      let t = TYPES[rnd(TYPES.length)];
      if (!G.bank[t].length) G.bank[t] = shuffle(P2_BANK[t].slice());
      return { target, t, line: G.bank[t].pop() };
    });
    G.sel = null;
    $("info").innerHTML = "先读谣言要说的话，再点一个村民，教他识破某种骗术。";
    drawThreats(); drawVillage(); drawVaccines();
    if (!G.threats.length) resolveRound();
  }

  function drawThreats() {
    $("threats").innerHTML = G.threats.map((th) => {
      const x = G.v[th.target];
      const safe = x.immune[th.t];
      return `<div class="threat"><span class="who">🗯️ → ${x.face}${x.name}</span>：“${th.line}”</div>`;
    }).join("");
    $("tokens").textContent = G.tokens;
  }

  function drawVaccines() {
    const box = $("vaccines");
    const can = G.sel !== null && !G.v[G.sel].believer && G.tokens > 0;
    box.innerHTML = TYPES.map((t) =>
      `<button class="vac" data-t="${t}" ${can && !G.v[G.sel].immune[t] ? "" : "disabled"}>` +
      `<b>${dot(t)}${TRICKS[t].name}</b><span>${TRICKS[t].def}</span></button>`).join("");
    box.querySelectorAll("button").forEach((b) => (b.onclick = () => vaccinate(b.dataset.t)));
    $("tokens").textContent = G.tokens;
  }

  function vaccinate(t) {
    const i = G.sel, x = G.v[i];
    G.tokens--;
    const taught = [x.name];
    x.immune[t] = true;
    NB[i].forEach((j) => { const y = G.v[j]; if (!y.believer && !y.immune[t]) { y.immune[t] = true; taught.push(y.name); } });
    G.placed.push({ who: x.name, t });
    $("info").innerHTML = `你教会了 <b>${taught.join("、")}</b> 识破“${TRICKS[t].name}”：${TRICKS[t].debunk}`;
    G.sel = null;
    drawThreats(); drawVillage(); drawVaccines();
  }

  function resolveRound() {
    const lines = [];
    G.threats.forEach((th) => {
      const x = G.v[th.target];
      if (x.believer) return;
      const blocked = !!x.immune[th.t];
      if (blocked) {
        save.blocked[th.t] = (save.blocked[th.t] || 0) + 1;
        lines.push(`<div>✅ ${x.face}${x.name}：“这不就是<b>${TRICKS[th.t].name}</b>吗？${TRICKS[th.t].debunk}”</div>`);
      } else {
        x.believer = true; G.flip = th.target;
        lines.push(`<div>❌ ${x.face}${x.name} 信了。<span class="small">谣言用的是 ${dot(th.t)}<b>${TRICKS[th.t].name}</b>：${TRICKS[th.t].def}。</span></div>`);
      }
      G.log.push({ line: th.line, t: th.t, who: x.name, blocked });
    });
    persist();
    G.threats = [];
    drawVillage();
    const b = believers();
    const done = b >= P2.lose || G.round >= P2.rounds;
    msg(b >= P2.lose ? "😵" : "🛡️", `第 ${G.round} 轮`, (lines.join("") || "<div>谣言没找到下手的人。</div>") +
      `<div>现在相信谣言的人：<b>${b}</b> / ${P2.lose}</div>`, () => (done ? endP2(b < P2.lose) : nextRound()));
  }

  function endP2(win) {
    $("end-art").textContent = win ? "🏆" : "😵";
    $("end-title").textContent = win ? "村子守住了！" : "谣言占领了村子";
    $("end-sub").innerHTML = win
      ? `六轮下来，只有 ${believers()} 个人信了谣言。<br>这些话你以前一句都没见过，可你一眼就看穿了套路。`
      : `相信谣言的人达到了 ${P2.lose} 个。看看下面哪些套路没认出来。`;
    const missed = G.log.filter((l) => !l.blocked);
    $("end-review").innerHTML = "<h3>复盘</h3>" + G.log.map((l) =>
      `<div class="small">${l.blocked ? "✅" : "❌"} ${dot(l.t)}<b>${TRICKS[l.t].name}</b>：“${l.line}”</div>`).join("") +
      (missed.length ? `<p class="small">没认出来的套路，再读一遍它们的特征。</p>` : `<p class="small">一条都没漏。你已经能教别人识破谣言了。</p>`);
    if (win) { save.p2 = true; persist(); }
    $("btn-again").onclick = startP2;
    $("btn-next").textContent = "📖 骗术图鉴";
    $("btn-next").onclick = openDex;
    show("screen-end");
  }

  // ---------------- 图鉴 ----------------
  function openDex() {
    $("dex-list").innerHTML = TYPES.map((t) => {
      const T = TRICKS[t];
      const seen = save.seen[t], n = save.blocked[t] || 0;
      const lvl = n >= 2 ? "⭐ 已能识破" : seen ? "用过" : "未解锁";
      return `<div class="dex-item ${seen || n ? "" : "locked"}"><div class="face" style="color:${T.color}">●</div><div>` +
        `<b>${T.name}</b> <small>${lvl}</small><p>${T.def}</p>` +
        (seen || n ? `<p>例：“${P1_LINES[t]}”</p><p>👉 ${T.debunk}</p>` : "<p>在上半场成功用一次才能解锁</p>") + `</div></div>`;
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
  $("btn-pause").onclick = () => { $("screen-pause").hidden = false; };
  $("btn-resume").onclick = () => { $("screen-pause").hidden = true; };
  $("btn-quit").onclick = () => { $("screen-pause").hidden = true; show("screen-start"); };
  if (save.p1) { $("btn-p2").disabled = false; $("btn-p2").textContent = "🛡️ 下半场：辟谣员"; }

  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});

  window.__yaoyan = { get G() { return G; }, TRICKS, VILLAGERS, NB };
})();
