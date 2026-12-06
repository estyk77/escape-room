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

  /* escape-room scenes: a night room with a locked object per puzzle */
  function kindFor(step, total) { return step === total ? 4 : [0, 1, 2, 3][(step - 1) % 4]; }

  function lock(x, y, seal) {
    if (seal) {
      return '<g class="lk"><circle cx="' + x + '" cy="' + y + '" r="21" fill="#a82a18"/><circle cx="' + x + '" cy="' + y + '" r="16" fill="none" stroke="#ff8f6a" stroke-width="1.5"/>' +
        '<text x="' + x + '" y="' + (y + 8) + '" text-anchor="middle" font-size="22" fill="#ffd9b0" font-family="Suez One,serif">ח</text></g>';
    }
    return '<g class="lk"><path d="M' + (x - 7) + " " + (y - 2) + "v-6a7 7 0 0 1 14 0v6" + '" fill="none" stroke="#f0cf7a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<rect x="' + (x - 12) + '" y="' + (y - 2) + '" width="24" height="18" rx="3" fill="#d49a2e" stroke="#7a4a10" stroke-width="1.5"/>' +
      '<circle cx="' + x + '" cy="' + (y + 7) + '" r="2.6" fill="#3a2208"/></g>';
  }

  function scene(kind) {
    const id = ++mid;
    const S = function (n) { return "url(#" + n + id + ")"; };
    let s = '<svg viewBox="0 0 400 230" class="scn" role="img" aria-label="חדר נעול"><defs>' +
      '<linearGradient id="wl' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1f5e"/><stop offset="1" stop-color="#120d2c"/></linearGradient>' +
      '<linearGradient id="w' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4c22"/><stop offset=".5" stop-color="#b9803d"/><stop offset="1" stop-color="#6e431d"/></linearGradient>' +
      '<linearGradient id="st' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a7b0c4"/><stop offset="1" stop-color="#4b5266"/></linearGradient>' +
      '<linearGradient id="sk' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1744"/><stop offset="1" stop-color="#3f3880"/></linearGradient>' +
      '<radialGradient id="lg' + id + '" cx=".5" cy=".6" r=".75"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd270"/><stop offset="1" stop-color="#ff9a30"/></radialGradient>' +
      '<radialGradient id="gl' + id + '"><stop offset="0" stop-color="#ffb43c" stop-opacity=".4"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="400" height="230" fill="' + S("wl") + '"/>' +
      '<g stroke="#fff" opacity=".06" fill="none"><path d="M0 40H400M0 80H400M0 120H400M0 160H400M60 0V40M200 0V40M330 0V40M120 40V80M270 40V80M30 80V120M180 80V120M340 80V120M90 120V160M240 120V160M380 120V160"/></g>' +
      '<path d="M28 150V80a32 32 0 0 1 64 0V150Z" fill="' + S("sk") + '" stroke="#6b4b22" stroke-width="4"/>' +
      '<circle cx="68" cy="76" r="9" fill="#fff2c4"/><circle cx="64" cy="73" r="8" fill="#2c2866"/>' +
      '<g fill="#fff"><circle cx="42" cy="70" r="1.2"/><circle cx="52" cy="92" r="1"/><circle cx="76" cy="104" r="1.2"/><circle cx="38" cy="118" r="1"/></g>' +
      '<path d="M60 48V150M28 100H92" stroke="#6b4b22" stroke-width="3"/>' +
      '<rect x="306" y="62" width="78" height="150" fill="#25170b" stroke="#5a3a18" stroke-width="3"/>' +
      '<path d="M306 110H384M306 160H384" stroke="#5a3a18" stroke-width="3"/>';
    const cols = ["#7a2d2d", "#2d4a7a", "#3d6b3a", "#8a6a2a", "#5a2d7a", "#2a6a6a"];
    [108, 158, 208].forEach(function (base, r) {
      for (let i = 0; i < 7; i++) {
        const h = 24 + ((i * 7 + r * 5) % 14);
        s += '<rect x="' + (310 + i * 10.4) + '" y="' + (base - h - (r === 2 ? 2 : 0)) + '" width="8.4" height="' + h + '" rx="1" fill="' + cols[(i + r * 2) % 6] + '"/>';
      }
    });
    s += '<ellipse cx="200" cy="150" rx="120" ry="90" fill="' + S("gl") + '" class="glow"/>' +
      '<rect y="205" width="400" height="25" fill="#0c0820"/><path d="M0 205H400" stroke="#3a2a66" stroke-width="2"/>' +
      '<rect x="112" y="186" width="9" height="20" rx="1.5" fill="#f4ead2"/><ellipse cx="116.5" cy="176" rx="14" ry="14" fill="' + S("gl") + '"/>' +
      '<path class="fl" d="M116.5 186C121 182 119 177 116.5 171C114 177 112 182 116.5 186Z" fill="#ffd270"/>';

    const WOOD = S("w");
    const bands = function (x1, x2) {
      return '<rect x="' + x1 + '" y="118" width="' + (x2 - x1) + '" height="7" fill="#26262f"/><rect x="' + x1 + '" y="172" width="' + (x2 - x1) + '" height="7" fill="#26262f"/>';
    };
    if (kind === 0) {
      s += '<path class="light" d="M150 205V110a50 50 0 0 1 100 0V205Z" fill="' + S("lg") + '"/>' +
        '<g class="pl"><path d="M150 205V110a50 50 0 0 1 50-50V205Z" fill="' + WOOD + '"/><path d="M175 62V205" stroke="#4a2c10" stroke-width="1.5" opacity=".7"/>' + bands(150, 200) + '</g>' +
        '<g class="pr"><path d="M200 60a50 50 0 0 1 50 50V205H200Z" fill="' + WOOD + '"/><path d="M225 62V205" stroke="#4a2c10" stroke-width="1.5" opacity=".7"/>' + bands(200, 250) + '</g>' +
        '<path d="M146 205V110a54 54 0 0 1 108 0V205" fill="none" stroke="#2a1b0e" stroke-width="8"/>' + lock(200, 142);
    } else if (kind === 1) {
      s += '<ellipse class="light" cx="200" cy="146" rx="58" ry="34" fill="' + S("lg") + '"/>' +
        '<rect x="140" y="150" width="120" height="56" rx="6" fill="' + WOOD + '" stroke="#2a1b0e" stroke-width="3"/>' +
        '<rect x="158" y="150" width="10" height="56" fill="#c9962f"/><rect x="232" y="150" width="10" height="56" fill="#c9962f"/>' +
        '<g class="lid"><path d="M140 150V138a60 28 0 0 1 120 0V150Z" fill="' + WOOD + '" stroke="#2a1b0e" stroke-width="3"/>' +
        '<rect x="158" y="116" width="10" height="34" fill="#c9962f"/><rect x="232" y="116" width="10" height="34" fill="#c9962f"/></g>' + lock(200, 156);
    } else if (kind === 2) {
      s += '<rect x="145" y="70" width="110" height="138" fill="#2a1b0e"/>' +
        '<rect class="light" x="152" y="78" width="96" height="126" fill="' + S("lg") + '"/>' +
        '<g class="pl"><rect x="148" y="73" width="52" height="132" fill="' + WOOD + '"/><rect x="154" y="82" width="40" height="52" fill="none" stroke="#4a2c10" stroke-width="2"/><rect x="154" y="142" width="40" height="52" fill="none" stroke="#4a2c10" stroke-width="2"/></g>' +
        '<g class="pr"><rect x="200" y="73" width="52" height="132" fill="' + WOOD + '"/><rect x="206" y="82" width="40" height="52" fill="none" stroke="#4a2c10" stroke-width="2"/><rect x="206" y="142" width="40" height="52" fill="none" stroke="#4a2c10" stroke-width="2"/></g>' + lock(200, 128);
    } else if (kind === 3) {
      s += '<rect x="145" y="80" width="110" height="128" rx="10" fill="#2b3142" stroke="#171b26" stroke-width="3"/>' +
        '<rect class="light" x="155" y="88" width="90" height="108" fill="' + S("lg") + '"/>' +
        '<g class="pl"><rect x="152" y="87" width="96" height="114" rx="6" fill="' + S("st") + '" stroke="#2b3142" stroke-width="3"/>' +
        '<circle cx="200" cy="130" r="25" fill="#2b3142"/><circle cx="200" cy="130" r="19" fill="#c8cfdd"/><path d="M200 112v10M200 138v10M182 130h10M208 130h10" stroke="#2b3142" stroke-width="3"/>' +
        '<circle cx="200" cy="130" r="4" fill="#2b3142"/></g>' + lock(200, 168);
    } else {
      s += '<path class="light" d="M135 205V105a65 65 0 0 1 130 0V205Z" fill="' + S("lg") + '"/>' +
        '<g class="pl"><path d="M135 205V105a65 65 0 0 1 65-65V205Z" fill="' + WOOD + '"/><path d="M160 50V205M180 42V205" stroke="#4a2c10" stroke-width="1.5" opacity=".7"/>' + bands(135, 200) + '</g>' +
        '<g class="pr"><path d="M200 40a65 65 0 0 1 65 65V205H200Z" fill="' + WOOD + '"/><path d="M220 42V205M240 50V205" stroke="#4a2c10" stroke-width="1.5" opacity=".7"/>' + bands(200, 265) + '</g>' +
        '<path d="M131 205V105a69 69 0 0 1 138 0V205" fill="none" stroke="#2a1b0e" stroke-width="8"/>' + lock(200, 142, true);
    }
    return s + "</svg>";
  }

  function click() { tone(660, 0.06, "square", 0.025); }
  function wrong() { tone(150, 0.35, "sawtooth", 0.07); tone(110, 0.4, "sawtooth", 0.06, 0.12); }
  function creak() { tone(82, 1.1, "sawtooth", 0.04); tone(97, 0.9, "triangle", 0.04, 0.15); tone(60, 1.2, "sine", 0.08, 0.05); }
  function tick() { tone(1000, 0.04, "square", 0.02); }

  function guide() {
    const id = ++mid;
    return '<svg viewBox="0 0 60 84" class="gsv" aria-hidden="true"><defs><radialGradient id="gf' + id + '" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe28a"/><stop offset=".8" stop-color="#ffb43c"/><stop offset="1" stop-color="#ff6b2c"/></radialGradient></defs>' +
      '<ellipse cx="30" cy="48" rx="30" ry="34" fill="#ffb43c" opacity=".18"/>' +
      '<path class="gfl" d="M30 4C42 20 53 34 53 54a23 23 0 0 1-46 0C7 34 18 20 30 4Z" fill="url(#gf' + id + ')"/>' +
      '<ellipse class="geye" cx="22" cy="52" rx="3" ry="4.6" fill="#2b1600"/><ellipse class="geye" cx="38" cy="52" rx="3" ry="4.6" fill="#2b1600"/>' +
      '<circle cx="23" cy="50" r="1.1" fill="#fff"/><circle cx="39" cy="50" r="1.1" fill="#fff"/>' +
      '<path d="M23 62q7 7 14 0" fill="none" stroke="#2b1600" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="16" cy="60" r="4" fill="#ff6b2c" opacity=".45"/><circle cx="44" cy="60" r="4" fill="#ff6b2c" opacity=".45"/>' +
      '<rect x="22" y="76" width="16" height="8" rx="2" fill="#f4ead2"/></svg>';
  }
  const FX = { sound: (function () { try { return localStorage.getItem("escape_sound") !== "0"; } catch (e) { return true; } })(), embers: embers, burst: burst, menorah: menorah, order: ORDER, podium: podium, tone: tone, chime: chime, gong: gong, fanfare: fanfare, scene: scene, guide: guide, kindFor: kindFor, click: click, wrong: wrong, creak: creak, tick: tick };
  window.FX = FX;
})();
