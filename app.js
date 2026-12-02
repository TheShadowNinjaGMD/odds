/* Odds – dice, coin and wheel. No dependencies. */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Unbiased integer in [0, n) using the Web Crypto API (rejection sampling). */
  function randInt(n) {
    if (n <= 1) return 0;
    const range = 0x100000000;
    const limit = range - (range % n);
    const buf = new Uint32Array(1);
    let x;
    do {
      crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % n;
  }

  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }


  /* ======================= FEEDBACK: settings, sound, toast, popup, confetti ======================= */
  const savedPrefs = load("odds.prefs", {});
  const prefs = Object.assign(
    { sound: true, toast: true, popup: true, confetti: true },
    savedPrefs && typeof savedPrefs === "object" ? savedPrefs : {}
  );

  /* snd-lib (https://snd.dev) provides the primary sound kit. If it can't load
     (offline, blocked CDN), the synthesized sounds below take over. */
  let snd = null;
  let SND = null;
  const SND_SCRIPT = "https://cdn.jsdelivr.net/gh/snd-lib/snd-lib@v1.2.4/dist/browser/snd.js?kit=01";
  const SND_ESM = "https://cdn.jsdelivr.net/npm/snd-lib@1.2.4/+esm";

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  async function initSnd() {
    let Snd = null;
    // 1) The documented browser build from snd.dev.
    try { await loadScript(SND_SCRIPT); Snd = window.Snd && (window.Snd.default || window.Snd); } catch (e) { /* try next */ }
    // 2) The npm package as an ES module.
    if (!Snd || !Snd.KITS) {
      try { const m = await import(SND_ESM); Snd = m.default || m.Snd; } catch (e) { /* use fallback */ }
    }
    if (!Snd || !Snd.KITS) return;
    const s = new Snd({ preloadSoundKit: null, easySetup: false, muteOnWindowBlur: true });
    await s.load(Snd.KITS.SND01);
    snd = s; SND = Snd.SOUNDS;
  }
  initSnd().catch(() => { snd = null; });

  function sndPlay(name, volume) {
    if (!snd || !SND || !SND[name]) return false;
    try { snd.play(SND[name], { volume: volume === undefined ? 0.8 : volume }); return true; }
    catch (e) { return false; }
  }

  const audio = (() => {
    let ac = null;
    const ctxNow = () => {
      if (!prefs.sound) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) ac = new AC();
      if (ac.state === "suspended") ac.resume();
      return ac;
    };
    function tone(freq, start, dur, opts) {
      const a = ctxNow(); if (!a) return;
      const o = opts || {};
      const t = a.currentTime + start;
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.1, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(a.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
    function click(start, gain, freq) {
      const a = ctxNow(); if (!a) return;
      const len = Math.floor(a.sampleRate * 0.03);
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = a.createBufferSource();
      src.buffer = buf;
      const f = a.createBiquadFilter();
      f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 1.2;
      const g = a.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(a.destination);
      src.start(a.currentTime + start);
    }
    return {
      dice() {
        if (!prefs.sound) return;
        if (snd && SND) {
          for (let i = 0; i < 5; i++) setTimeout(() => sndPlay("TAP", 0.5 + Math.random() * 0.4), i * 70);
          setTimeout(() => sndPlay("SELECT", 0.9), 440);
          return;
        }
        for (let i = 0; i < 7; i++) click(i * 0.062 + Math.random() * 0.02, 0.5, 1100 + Math.random() * 1800);
        click(0.46, 0.8, 650);
        tone(190, 0.46, 0.14, { gain: 0.1, to: 90 });
      },
      coinStart() {
        if (prefs.sound && sndPlay("TRANSITION_UP", 0.7)) return;
        tone(2400, 0, 0.55, { gain: 0.06 });
        tone(3600, 0, 0.35, { gain: 0.025 });
      },
      coinLand() {
        if (prefs.sound && sndPlay("SELECT", 0.9)) return;
        tone(1800, 0, 0.4, { gain: 0.09 });
        tone(2700, 0.01, 0.28, { gain: 0.035 });
        tone(1500, 0.13, 0.25, { gain: 0.05 });
      },
      tick() { if (prefs.sound && sndPlay("TAP", 0.45)) return; click(0, 0.6, 1900 + Math.random() * 300); },
      win() { if (prefs.sound && sndPlay("CELEBRATION", 0.9)) return; [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.55, { gain: 0.09 })); },
      toggle(on) {
        if (sndPlay(on ? "TOGGLE_ON" : "TOGGLE_OFF", 0.8)) return;
        if (on) tone(880, 0, 0.16, { gain: 0.08 }); else tone(520, 0, 0.16, { gain: 0.07 });
      }
    };
  })();

  const toastHost = $("toasts");
  function toast(title, detail) {
    if (!prefs.toast) return;
    const el = document.createElement("div");
    el.className = "toast";
    const strong = document.createElement("strong");
    strong.textContent = title;
    el.appendChild(strong);
    if (detail) {
      const span = document.createElement("span");
      span.textContent = detail;
      el.appendChild(span);
    }
    toastHost.appendChild(el);
    while (toastHost.children.length > 3) toastHost.firstChild.remove();
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 300);
    }, 3000);
  }

  const dlg = $("result-dialog");
  const rdAgain = $("rd-again");
  let againFn = null;
  function showPopup(lead, main, sub, againLabel, again) {
    if (!prefs.popup || typeof dlg.showModal !== "function") return;
    $("rd-lead").textContent = lead;
    const mainEl = $("rd-main");
    mainEl.textContent = main;
    mainEl.classList.toggle("long", main.length > 8);
    $("rd-sub").textContent = sub || "";
    rdAgain.textContent = againLabel;
    againFn = again;
    if (!dlg.open) dlg.showModal();
  }
  $("rd-done").addEventListener("click", () => dlg.close());
  rdAgain.addEventListener("click", () => {
    dlg.close();
    const f = againFn;
    if (f) setTimeout(f, 120);
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  function confetti() {
    if (!prefs.confetti || reduceMotion()) return;
    const cv = document.createElement("canvas");
    cv.className = "confetti";
    cv.setAttribute("aria-hidden", "true");
    (dlg.open ? dlg : document.body).appendChild(cv);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext("2d");
    g.scale(dpr, dpr);
    const cols = ["#0071e3", "#34c759", "#ff9f0a", "#ff375f", "#bf5af2", "#5ac8fa", "#ffd60a"];
    // Two cannons from the bottom corners, so the result stays readable at the start.
    const parts = Array.from({ length: 140 }, (_, i) => {
      const left = i % 2 === 0;
      const a = (left ? -Math.PI / 2 + 0.45 : -Math.PI / 2 - 0.45) + (Math.random() - 0.5) * 0.7;
      const v = Math.max(12, Math.min(28, H / 34)) * (0.65 + Math.random() * 0.5);
      return {
        x: left ? W * 0.06 : W * 0.94, y: H + 10,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35,
        col: cols[Math.floor(Math.random() * cols.length)]
      };
    });
    const t0 = performance.now();
    let last = t0;
    (function frame(now) {
      const dt = Math.min(32, now - last) / 16.67;
      last = now;
      const el = now - t0;
      g.clearRect(0, 0, W, H);
      g.globalAlpha = Math.max(0, Math.min(1, 1 - (el - 2200) / 900));
      for (const p of parts) {
        p.vy += 0.28 * dt;
        p.vx *= Math.pow(0.99, dt);
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.col;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      }
      if (el < 3200) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  function announce(r) {
    toast(r.title, r.detail);
    showPopup(r.lead, r.main, r.detail, r.againLabel, r.again);
    confetti();
  }

  ["sound", "toast", "popup", "confetti"].forEach((k) => {
    const el = $("pref-" + k);
    el.checked = !!prefs[k];
    el.addEventListener("change", () => {
      const wasSound = prefs.sound;
      prefs[k] = el.checked;
      store("odds.prefs", prefs);
      if (k === "sound") {
        // Play the confirmation for both directions, even though sound is now off.
        prefs.sound = true; audio.toggle(el.checked); prefs.sound = el.checked;
      } else if (wasSound) {
        audio.toggle(el.checked);
      }
      if (k === "toast" && el.checked) toast("Notifications on", "Results will appear here.");
    });
  });

  /* ======================= DICE ======================= */
  const PIPS = {
    1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9]
  };
  const MAX_DICE = 6;
  const diceStage = $("dice-stage");
  const diceCountEl = $("dice-count");
  const diceTotal = $("dice-total-label");
  const diceRollBtn = $("dice-roll");
  const diceMinus = $("dice-minus");
  const dicePlus = $("dice-plus");
  let diceCount = 2;
  let diceTimer = null;

  const sides = () => Number(document.querySelector('input[name="sides"]:checked').value);

  function dieEl(value, s) {
    const el = document.createElement("div");
    el.className = "die";
    if (value === null) {
      el.classList.add("empty");
      el.textContent = "–";
      return el;
    }
    if (s === 6) {
      el.classList.add("d6");
      const grid = document.createElement("div");
      grid.className = "pips";
      PIPS[value].forEach((cell) => {
        const p = document.createElement("span");
        p.className = "pip";
        p.style.gridRow = String(Math.ceil(cell / 3));
        p.style.gridColumn = String(((cell - 1) % 3) + 1);
        grid.appendChild(p);
      });
      el.appendChild(grid);
    } else {
      el.textContent = String(value);
    }
    return el;
  }

  function renderDice(values, s) {
    diceStage.replaceChildren(...values.map((v) => dieEl(v, s)));
  }

  function updateDiceUI() {
    diceCountEl.textContent = diceCount + (diceCount === 1 ? " die" : " dice");
    diceMinus.disabled = diceCount <= 1;
    dicePlus.disabled = diceCount >= MAX_DICE;
  }

  function resetDiceView() {
    clearInterval(diceTimer);
    renderDice(Array(diceCount).fill(null), sides());
    diceTotal.textContent = "Press Roll to start.";
    diceTotal.className = "idle";
  }

  function rollDice() {
    const s = sides();
    const final = Array.from({ length: diceCount }, () => randInt(s) + 1);
    clearInterval(diceTimer);
    diceRollBtn.disabled = true;
    audio.dice();

    const show = (vals, animate) => {
      renderDice(vals, s);
      if (animate) diceStage.querySelectorAll(".die").forEach((d) => d.classList.add("rolling"));
    };

    const finish = () => {
      show(final, !reduceMotion());
      const total = final.reduce((a, b) => a + b, 0);
      diceTotal.className = "";
      diceTotal.textContent = diceCount === 1
        ? "You rolled " + total + "."
        : "Total " + total + "  (" + final.join(" + ") + ")";
      diceRollBtn.disabled = false;
      announce({
        title: "Rolled " + total,
        detail: diceCount === 1 ? "One d" + s : final.join(" + ") + " on " + diceCount + "d" + s,
        lead: "You rolled",
        main: String(total),
        againLabel: "Roll again",
        again: rollDice
      });
    };

    if (reduceMotion()) { finish(); return; }

    let ticks = 0;
    diceTimer = setInterval(() => {
      ticks += 1;
      show(Array.from({ length: diceCount }, () => randInt(s) + 1), false);
      if (ticks >= 7) { clearInterval(diceTimer); finish(); }
    }, 65);
  }

  diceRollBtn.addEventListener("click", rollDice);
  diceMinus.addEventListener("click", () => { diceCount = Math.max(1, diceCount - 1); updateDiceUI(); resetDiceView(); });
  dicePlus.addEventListener("click", () => { diceCount = Math.min(MAX_DICE, diceCount + 1); updateDiceUI(); resetDiceView(); });
  document.querySelectorAll('input[name="sides"]').forEach((r) => r.addEventListener("change", resetDiceView));
  updateDiceUI();
  resetDiceView();

  /* ======================= COIN ======================= */
  const coin = $("coin-el");
  const coinResult = $("coin-result");
  const coinBtn = $("coin-flip");
  const tally = { heads: 0, tails: 0 };
  const recent = [];
  let coinRotation = 0;

  function renderTally() {
    $("tally-heads").textContent = tally.heads;
    $("tally-tails").textContent = tally.tails;
    $("tally-total").textContent = tally.heads + tally.tails;
    $("coin-recent").textContent = recent.join(" ");
  }

  function flipCoin() {
    const heads = randInt(2) === 0;
    coinBtn.disabled = true;
    audio.coinStart();

    const base = coinRotation - (coinRotation % 360);
    coinRotation = base + 360 * 4 + (heads ? 0 : 180);

    const done = () => {
      tally[heads ? "heads" : "tails"] += 1;
      recent.unshift(heads ? "H" : "T");
      if (recent.length > 12) recent.pop();
      coinResult.className = "result-line";
      coinResult.textContent = heads ? "Heads" : "Tails";
      renderTally();
      coinBtn.disabled = false;
      audio.coinLand();
      announce({
        title: heads ? "Heads" : "Tails",
        detail: "Heads " + tally.heads + ", tails " + tally.tails,
        lead: "It landed on",
        main: heads ? "Heads" : "Tails",
        againLabel: "Flip again",
        again: flipCoin
      });
    };

    if (reduceMotion()) {
      coin.style.transition = "none";
      coin.style.transform = "rotateY(" + coinRotation + "deg)";
      done();
      return;
    }
    coinResult.className = "result-line idle";
    coinResult.textContent = "Flipping…";
    coin.style.transition = "transform 1.4s cubic-bezier(.2, .7, .2, 1)";
    coin.style.transform = "rotateY(" + coinRotation + "deg)";
    const end = () => { coin.removeEventListener("transitionend", end); done(); };
    coin.addEventListener("transitionend", end);
  }

  coinBtn.addEventListener("click", flipCoin);
  $("coin-reset").addEventListener("click", () => {
    tally.heads = 0; tally.tails = 0; recent.length = 0;
    coinResult.className = "result-line idle";
    coinResult.textContent = "Press Flip to start.";
    renderTally();
  });
  coinResult.classList.add("idle");
  renderTally();

  /* ======================= WHEEL ======================= */
  const MAX_ENTRIES = 24;
  const DEFAULTS = ["Pizza", "Tacos", "Sushi", "Burgers", "Ramen", "Salad"];
  const COLORS = ["#0071e3", "#bf4800", "#248a3d", "#8944ab", "#d70015", "#007a8a", "#5e5ce6", "#86550a"];

  const canvas = $("wheel-canvas");
  const ctx = canvas.getContext("2d");
  const list = $("wheel-entries");
  const input = $("wheel-input");
  const spinBtn = $("wheel-spin");
  const wheelResult = $("wheel-result");
  const removeBox = $("wheel-remove");

  let entries = load("odds.entries", DEFAULTS.slice());
  if (!Array.isArray(entries) || !entries.every((e) => typeof e === "string")) entries = DEFAULTS.slice();
  entries = entries.slice(0, MAX_ENTRIES);
  removeBox.checked = load("odds.remove", false) === true;

  let angle = 0; // degrees, clockwise
  let spinning = false;
  let pendingRemove = null;

  function flushRemove() {
    if (!pendingRemove) return;
    clearTimeout(pendingRemove.id);
    const idx = entries.indexOf(pendingRemove.name);
    if (idx > -1) entries.splice(idx, 1);
    pendingRemove = null;
    renderList();
  }

  const colorFor = (i) => {
    // Avoid the last and first slice sharing a colour.
    if (i === entries.length - 1 && entries.length > 1 && i % COLORS.length === 0) return COLORS[3];
    return COLORS[i % COLORS.length];
  };

  function setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const size = 480;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fitText(text, maxWidth, startSize) {
    let size = startSize;
    ctx.font = "600 " + size + "px " + getComputedStyle(document.body).fontFamily;
    while (ctx.measureText(text).width > maxWidth && size > 11) {
      size -= 1;
      ctx.font = "600 " + size + "px " + getComputedStyle(document.body).fontFamily;
    }
    if (ctx.measureText(text).width > maxWidth) {
      let t = text;
      while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
      return t + "…";
    }
    return text;
  }

  function drawWheel() {
    const size = 480, c = size / 2, r = c - 6;
    ctx.clearRect(0, 0, size, size);
    const n = entries.length;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    if (n === 0) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fillStyle = dark ? "#2c2c2e" : "#e8e8ed";
      ctx.fill();
      ctx.fillStyle = dark ? "#a1a1a6" : "#6e6e73";
      ctx.font = "500 22px " + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Add a choice to begin", c, c);
      return;
    }

    const seg = (Math.PI * 2) / n;
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate((angle * Math.PI) / 180);

    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * seg;
      const a1 = a0 + seg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = colorFor(i);
      ctx.fill();
      if (n > 1) {
        ctx.strokeStyle = dark ? "#000" : "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(a0 + seg / 2);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const label = fitText(entries[i], r - 62, n > 12 ? 17 : 22);
      ctx.fillText(label, r - 20, 0);
      ctx.restore();
    }
    ctx.restore();

    // Hub
    ctx.beginPath();
    ctx.arc(c, c, 16, 0, Math.PI * 2);
    ctx.fillStyle = dark ? "#000" : "#fff";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = dark ? "#3a3a3c" : "#d2d2d7";
    ctx.stroke();
  }

  function persist() {
    store("odds.entries", entries);
    store("odds.remove", removeBox.checked);
  }

  function renderList() {
    list.replaceChildren();
    if (entries.length === 0) {
      const li = document.createElement("li");
      li.className = "empty-note";
      li.textContent = "No choices yet. Type one above and press Add.";
      list.appendChild(li);
    }
    entries.forEach((text, i) => {
      const li = document.createElement("li");
      const sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = colorFor(i);
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = text;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "del";
      del.setAttribute("aria-label", "Remove " + text);
      del.textContent = "×";
      del.addEventListener("click", () => removeEntry(i));
      li.append(sw, name, del);
      list.appendChild(li);
    });
    spinBtn.disabled = spinning || entries.length < 2;
    drawWheel();
    persist();
  }

  function setResult(text, idle) {
    wheelResult.textContent = text;
    wheelResult.classList.toggle("idle", !!idle);
  }

  function addEntry(text) {
    const t = text.trim().replace(/\s+/g, " ");
    if (!t) return;
    if (entries.length >= MAX_ENTRIES) {
      setResult("The wheel holds up to " + MAX_ENTRIES + " choices.", true);
      return;
    }
    entries.push(t);
    setResult(entries.length < 2 ? "Add at least two choices." : "Ready to spin.", true);
    renderList();
  }

  function removeEntry(i) {
    if (spinning) return;
    entries.splice(i, 1);
    setResult(entries.length < 2 ? "Add at least two choices." : "Ready to spin.", true);
    renderList();
  }

  $("wheel-form").addEventListener("submit", (e) => {
    e.preventDefault();
    addEntry(input.value);
    input.value = "";
    input.focus();
  });
  $("wheel-reset").addEventListener("click", () => {
    if (spinning) return;
    entries = DEFAULTS.slice();
    setResult("Ready to spin.", true);
    renderList();
  });
  $("wheel-clear").addEventListener("click", () => {
    if (spinning) return;
    entries = [];
    setResult("Add at least two choices.", true);
    renderList();
    input.focus();
  });
  removeBox.addEventListener("change", () => { persist(); if (prefs.sound) audio.toggle(removeBox.checked); });

  function spin() {
    if (spinning) return;
    flushRemove();
    const n = entries.length;
    if (n < 2) return;
    spinning = true;
    spinBtn.disabled = true;
    setResult("Spinning…", true);

    const winner = randInt(n);
    const seg = 360 / n;
    const jitter = (randInt(1000) / 1000 - 0.5) * seg * 0.7; // stay inside the slice
    const center = (winner + 0.5) * seg + jitter;
    const desired = (((-center) % 360) + 360) % 360;
    const start = angle;
    const target = start - (((start % 360) + 360) % 360) + 360 * 6 + desired;
    const duration = reduceMotion() ? 0 : 4800;
    const t0 = performance.now();
    const sliceAt = (a) => Math.floor((((-a) % 360) + 360) % 360 / seg);
    let lastSlice = sliceAt(start);
    let lastTick = 0;

    const finish = () => {
      angle = target % 360;
      spinning = false;
      drawWheel();
      const name = entries[winner];
      setResult(name, false);
      if (removeBox.checked) {
        pendingRemove = { name, id: setTimeout(flushRemove, 1400) };
      }
      spinBtn.disabled = entries.length < 2;
      audio.win();
      announce({
        title: name,
        detail: "Picked from " + n + " choices",
        lead: "The wheel picked",
        main: name,
        againLabel: "Spin again",
        again: spin
      });
    };

    if (duration === 0) { finish(); return; }

    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      angle = start + (target - start) * eased;
      drawWheel();
      const sl = sliceAt(angle);
      if (sl !== lastSlice && t < 1) {
        lastSlice = sl;
        if (now - lastTick > 40) { lastTick = now; audio.tick(); }
      }
      if (t < 1) requestAnimationFrame(step);
      else finish();
    };
    requestAnimationFrame(step);
  }

  spinBtn.addEventListener("click", spin);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", drawWheel);

  setupCanvas();
  setResult(entries.length < 2 ? "Add at least two choices." : "Press Spin to start.", true);
  renderList();
})();
