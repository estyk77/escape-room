(function () {
  const RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLS = ["#ffb43c", "#ff7a2c", "#ffd98c", "#fff1c4"];
  let cv = null, cx = null, P = [];

  function resize() {
    if (!cv) return;
    cv.width = innerWidth * (devicePixelRatio || 1);
    cv.height = innerHeight * (devicePixelRatio || 1);
  }
  function spawn(b) {
    const d = devicePixelRatio || 1;
    return {
      x: b ? cv.width / 2 + (Math.random() - 0.5) * cv.width * 0.3 : Math.random() * cv.width,
      y: b ? cv.height * 0.4 : cv.height + 10,
      vx: b ? (Math.random() - 0.5) * 8 * d : (Math.random() - 0.5) * 0.4 * d,
      vy: b ? -(2 + Math.random() * 8) * d : -(0.3 + Math.random() * 1.1) * d,
      r: (0.6 + Math.random() * (b ? 2.6 : 1.8)) * d,
      l: 0, life: b ? 90 + Math.random() * 90 : 300 + Math.random() * 400, b: b,
      c: COLS[Math.floor(Math.random() * COLS.length)]
    };
  }
  function loop() {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (const p of P) {
      p.l++;
      if (p.b) { p.vy += 0.12 * (devicePixelRatio || 1); p.vx *= 0.985; }
      p.x += p.vx + (p.b ? 0 : Math.sin((p.l + p.y) / 60) * 0.3);
      p.y += p.vy;
      const a = Math.max(0, 1 - p.l / p.life);
      cx.globalAlpha = a * 0.9;
      cx.fillStyle = p.c;
      cx.beginPath();
      cx.arc(p.x, p.y, p.r, 0, 7);
      cx.fill();
      if (p.y < -10 || a <= 0 || p.y > cv.height + 40) {
        if (p.b) p.dead = true; else Object.assign(p, spawn(false));
      }
    }
    P = P.filter(function (p) { return !p.dead; });
    requestAnimationFrame(loop);
  }
  function embers() {
    cv = document.getElementById("fx");
    if (!cv) return;
    cx = cv.getContext("2d");
    resize();
    addEventListener("resize", resize);
    for (let i = 0; i < (RM ? 8 : 40); i++) {
      const p = spawn(false);
      p.y = Math.random() * cv.height;
      P.push(p);
    }
    loop();
  }
  function burst(n) {
    if (RM || !cv) return;
    for (let i = 0; i < (n || 120); i++) P.push(spawn(true));
  }

  /* menorah: litCount of 9 candles lit, in an order that grows from the middle */
  const ORDER = [4, 3, 5, 2, 6, 1, 7, 0, 8];
  const MX = [20, 40, 60, 80, 100, 120, 140, 160, 180];
  let mid = 0;
  function menorah(litCount, opt) {
    opt = opt || {};
    const id = ++mid;
    const on = new Set(ORDER.slice(0, Math.max(0, Math.min(9, litCount))));
    const cy = function (i) { return i === 4 ? 44 : 72; };
    let s = '<svg viewBox="0 0 200 150" class="men" role="img" aria-label="חנוכייה"><defs>' +
      '<linearGradient id="g' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a3"/><stop offset=".5" stop-color="#e9a83a"/><stop offset="1" stop-color="#9a5b1c"/></linearGradient>' +
      '<radialGradient id="f' + id + '" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff0a8"/><stop offset=".7" stop-color="#ffb43c"/><stop offset="1" stop-color="#ff5a1f"/></radialGradient>' +
      '<radialGradient id="h' + id + '"><stop offset="0" stop-color="#ffb43c" stop-opacity=".75"/><stop offset="1" stop-color="#ff6b2c" stop-opacity="0"/></radialGradient></defs>';
    for (let i = 1; i <= 4; i++) {
      const dx = 20 * i;
      s += '<path d="M100 114C' + (100 + 10 * i) + " 114 " + (100 + dx) + " 100 " + (100 + dx) + " 74M100 114C" +
        (100 - 10 * i) + " 114 " + (100 - dx) + " 100 " + (100 - dx) + ' 74" fill="none" stroke="#e0a53a" stroke-width="5" stroke-linecap="round"/>';
    }
    s += '<rect x="96" y="46" width="8" height="92" rx="3" fill="url(#g' + id + ')"/>' +
      '<path d="M68 144h64l-10-16H78z" fill="url(#g' + id + ')"/><rect x="62" y="143" width="76" height="6" rx="3" fill="#9a5b1c"/>';
    MX.forEach(function (x, i) {
      const y = cy(i);
      s += '<rect x="' + (x - 8) + '" y="' + y + '" width="16" height="5" rx="2" fill="url(#g' + id + ')"/>';
      s += '<rect x="' + (x - 3.5) + '" y="' + (y - 22) + '" width="7" height="22" rx="1.5" fill="#f4ead2"/>' +
        '<rect x="' + (x - 3.5) + '" y="' + (y - 22) + '" width="2.2" height="22" fill="#fff" opacity=".5"/>' +
        '<path d="M' + (x - 3.5) + " " + (y - 14) + "h7M" + (x - 3.5) + " " + (y - 8) + 'h7" stroke="#4a78c2" stroke-width="1.4" opacity=".7"/>';
      if (on.has(i)) {
        const n = opt.fresh === i ? " new" : "";
        const fy = y - 22;
        s += '<circle class="halo' + n + '" cx="' + x + '" cy="' + (fy - 7) + '" r="15" fill="url(#h' + id + ')"/>' +
          '<path class="fl' + n + '" style="animation-delay:' + (i * 0.13).toFixed(2) + 's" d="M' + x + " " + fy +
          " C" + (x + 5) + " " + (fy - 5) + " " + (x + 3) + " " + (fy - 11) + " " + x + " " + (fy - 17) +
          " C" + (x - 3) + " " + (fy - 11) + " " + (x - 5) + " " + (fy - 5) + " " + x + " " + fy + 'Z" fill="url(#f' + id + ')"/>';
      }
    });
    return s + "</svg>";
  }

  const CROWN = '<svg class="crown" viewBox="0 0 48 34"><path d="M4 30L2 8l12 10 10-16 10 16 12-10-2 22z" fill="#ffc23a" stroke="#7a4a10" stroke-width="1.5"/><circle cx="24" cy="22" r="3" fill="#ff6b2c"/></svg>';
  function podium(box, rows) {
    box.textContent = "";
    [1, 0, 2].forEach(function (i) {
      const r = rows[i];
      const pod = document.createElement("div");
      pod.className = "pod p" + (i + 1);
      if (r) {
        const who = document.createElement("div");
        who.className = "who";
        if (i === 0) who.insertAdjacentHTML("beforeend", CROWN);
        const n = document.createElement("div");
        n.className = "pn";
        n.textContent = r.team;
        const t = document.createElement("div");
        t.className = "pt";
        t.textContent = r.score + " נקודות";
        who.append(n, t);
        const blk = document.createElement("div");
        blk.className = "blk";
        blk.textContent = String(i + 1);
        pod.append(who, blk);
      }
      box.appendChild(pod);
    });
  }

  /* sound (used on the host screen) */
  let AC = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (AC && AC.state === "suspended") AC.resume();
    return AC;
  }
  function tone(f, d, type, v, w) {
    if (!FX.sound) return;
    const a = ac();
    if (!a) return;
    const t = a.currentTime + (w || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v || 0.08, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  function chime() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.5, "sine", 0.07, i * 0.09); }); }
  function gong() { tone(110, 1.2, "sine", 0.12); tone(220, 0.9, "triangle", 0.05); }
  function fanfare() {
    [[0, 392], [0.15, 392], [0.3, 392], [0.45, 523], [1.0, 659], [1.19, 784], [1.38, 1047]].forEach(function (a) {
      tone(a[1], a[0] > 1 ? 0.9 : 0.25, "sawtooth", 0.04, a[0]);
    });
  }

  const FX = { sound: true, embers: embers, burst: burst, menorah: menorah, order: ORDER, podium: podium, tone: tone, chime: chime, gong: gong, fanfare: fanfare };
  window.FX = FX;
})();
