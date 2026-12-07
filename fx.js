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


  var WALLS = [["#3a3a44", "#15151a"], ["#34343c", "#121216"], ["#41362a", "#19130d"], ["#2e3848", "#0f131b"], ["#40332a", "#1a120b"], ["#3a3342", "#15111b"], ["#4a2b30", "#1b0d10"]];
  function frm(x, y, w, h, inner) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#3a2410" stroke="#c9962f" stroke-width="3"/>' + inner;
  }
  function jarRow(x0, y, n, step) {
    var cols = ["#b8693d", "#4a3322", "#d8bd8a"], r = "";
    for (var i = 0; i < n; i++) {
      var x = x0 + i * step;
      r += '<path d="M' + (x + 3) + ' ' + (y - 14) + 'h8v3c6 2 7 10 5 16c-2 6-6 8-9 8s-7-2-9-8c-2-6-1-14 5-16Z" fill="' + cols[i % 3] + '"/><rect x="' + (x + 2) + '" y="' + (y - 17) + '" width="10" height="4" rx="1.5" fill="#5a3a26"/>';
    }
    return r;
  }
  function shelves(x, w) {
    var r = '<rect x="' + x + '" y="62" width="' + w + '" height="146" fill="#25170b" stroke="#5a3a18" stroke-width="3"/>';
    [108, 156, 204].forEach(function (y, i) {
      r += '<rect x="' + x + '" y="' + (y - 2) + '" width="' + w + '" height="4" fill="#5a3a18"/>' + jarRow(x + 6, y - 2, Math.floor((w - 8) / 17), 17);
    });
    return r;
  }
  function decor(room, S) {
    var s = "";
    if (room === 0) {
      s += '<path d="M28 150V80a32 32 0 0 1 64 0V150Z" fill="' + S("sk") + '" stroke="#6b4b22" stroke-width="4"/><circle cx="68" cy="76" r="9" fill="#fff2c4"/><circle cx="64" cy="73" r="8" fill="#2c2866"/><g fill="#fff"><circle cx="42" cy="70" r="1.2"/><circle cx="52" cy="92" r="1"/><circle cx="76" cy="104" r="1.2"/><circle cx="38" cy="118" r="1"/></g><path d="M60 48V150M28 100H92" stroke="#6b4b22" stroke-width="3"/>';
      s += '<rect x="306" y="62" width="78" height="150" fill="#25170b" stroke="#5a3a18" stroke-width="3"/><path d="M306 110H384M306 160H384" stroke="#5a3a18" stroke-width="3"/>';
      var cols = ["#7a2d2d", "#2d4a7a", "#3d6b3a", "#8a6a2a", "#5a2d7a", "#2a6a6a"];
      [108, 158, 208].forEach(function (base, r) {
        for (var i = 0; i < 7; i++) {
          var h = 24 + ((i * 7 + r * 5) % 14);
          s += '<rect x="' + (310 + i * 10.4) + '" y="' + (base - h - (r === 2 ? 2 : 0)) + '" width="8.4" height="' + h + '" rx="1" fill="' + cols[(i + r * 2) % 6] + '"/>';
        }
      });
    } else if (room === 1) {
      s += '<rect x="22" y="40" width="80" height="166" fill="#3a3a42" stroke="#1a1a20" stroke-width="3"/>';
      "אבגדהוזחטיכל".split("").forEach(function (ch, i) {
        s += '<text x="' + (36 + (i % 3) * 26) + '" y="' + (70 + Math.floor(i / 3) * 32) + '" font-size="20" fill="#c9b06a" opacity=".55" font-family="Suez One,serif" text-anchor="middle">' + ch + '</text>';
      });
      s += '<rect x="300" y="40" width="86" height="166" fill="#3a3a42" stroke="#1a1a20" stroke-width="3"/>';
      "תשרקצפעסנמל".split("").forEach(function (ch, i) {
        s += '<text x="' + (316 + (i % 3) * 26) + '" y="' + (70 + Math.floor(i / 3) * 32) + '" font-size="20" fill="#c9b06a" opacity=".55" font-family="Suez One,serif" text-anchor="middle">' + ch + '</text>';
      });
    } else if (room === 2) {
      s += shelves(14, 100) + shelves(290, 100);
    } else if (room === 3) {
      s += frm(24, 54, 60, 78, '<rect x="30" y="60" width="48" height="66" fill="#0e1018"/>') + frm(24, 142, 60, 56, '<rect x="30" y="148" width="48" height="44" fill="#0e1018"/>');
      s += frm(296, 56, 92, 118, '<rect x="302" y="62" width="80" height="106" fill="#0a0c14"/><path d="M328 98l28 17l-28 17Z" fill="#ffd270" opacity=".8"/>');
    } else if (room === 4) {
      s += shelves(10, 108) + shelves(282, 108);
    } else if (room === 5) {
      var sc = function (x, y) { return frm(x, y, 62, 62, '<rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="52" height="52" fill="#2c3f5e"/><path d="M' + (x + 5) + ' ' + (y + 57) + 'l16-24l14 14l10-12l12 22Z" fill="#3d6b3a"/><circle cx="' + (x + 44) + '" cy="' + (y + 18) + '" r="6" fill="#ffd270"/>'); };
      s += sc(22, 50) + sc(22, 126) + sc(316, 50) + sc(316, 126);
    } else {
      [26, 340].forEach(function (x) {
        s += '<rect x="' + x + '" y="40" width="30" height="166" fill="#5a3a22" stroke="#2a1608" stroke-width="3"/><rect x="' + (x - 6) + '" y="34" width="42" height="10" fill="#c9962f"/><rect x="' + (x - 6) + '" y="200" width="42" height="8" fill="#c9962f"/>';
      });
      s += '<path d="M62 36H340V60Q200 90 62 60Z" fill="#8a1f2c" stroke="#c9962f" stroke-width="2"/><path d="M80 60Q90 130 80 200M120 66Q132 130 120 200M280 66Q268 130 280 200M320 60Q310 130 320 200" stroke="#5a0f1a" stroke-width="3" fill="none" opacity=".6"/>';
    }
    return s;
  }

  function scene(kind, room) {
    const id = ++mid;
    const S = function (n) { return "url(#" + n + id + ")"; };
    let s = '<svg viewBox="0 0 400 230" class="scn" role="img" aria-label="חדר נעול"><defs>' +
      '<linearGradient id="wl' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (WALLS[(room || 0) % 7][0]) + '"/><stop offset="1" stop-color="' + (WALLS[(room || 0) % 7][1]) + '"/></linearGradient>' +
      '<linearGradient id="w' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4c22"/><stop offset=".5" stop-color="#b9803d"/><stop offset="1" stop-color="#6e431d"/></linearGradient>' +
      '<linearGradient id="st' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a7b0c4"/><stop offset="1" stop-color="#4b5266"/></linearGradient>' +
      '<linearGradient id="sk' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1744"/><stop offset="1" stop-color="#3f3880"/></linearGradient>' +
      '<radialGradient id="lg' + id + '" cx=".5" cy=".6" r=".75"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd270"/><stop offset="1" stop-color="#ff9a30"/></radialGradient>' +
      '<radialGradient id="gl' + id + '"><stop offset="0" stop-color="#ffb43c" stop-opacity=".4"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></radialGradient>' +
      '<pattern id="bk' + id + '" width="44" height="22" patternUnits="userSpaceOnUse"><path d="M0 .6H44M0 11.6H44M22 .6V11.6M11 11.6V22M33 11.6V22" stroke="#000" stroke-opacity=".38" stroke-width="1.6" fill="none"/><rect x="2" y="2.5" width="18" height="7" fill="#fff" opacity=".035"/><rect x="24" y="13.5" width="18" height="7" fill="#000" opacity=".1"/></pattern>' +
      '<radialGradient id="vg' + id + '" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>' +
      '<rect width="400" height="230" fill="' + S("wl") + '"/><rect width="400" height="230" fill="' + S("bk") + '"/>' +
      '<rect y="0" width="400" height="22" fill="#000" opacity=".35"/><path d="M0 22H400" stroke="#6a6a72" stroke-width="2" opacity=".5"/>' +
      '<g stroke="#7a7a84" stroke-width="2.2" fill="none" opacity=".6"><path d="M70 22V44M70 52V66M330 22V38M330 46V60"/><circle cx="70" cy="48" r="3.4"/><circle cx="330" cy="42" r="3.4"/></g>' +
      '';
    s += decor(room || 0, S);
    s += '<ellipse cx="200" cy="150" rx="120" ry="90" fill="' + S("gl") + '" class="glow"/>' +
      '<rect y="205" width="400" height="25" fill="#1b1b20"/><path d="M0 205H400" stroke="#5a5a64" stroke-width="2"/><path d="M60 205l-14 25M140 205l-6 25M260 205l6 25M340 205l14 25" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>' +
      torch(128, 40) + torch(272, 40) +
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
    return s + '<rect width="400" height="230" fill="' + S("vg") + '" pointer-events="none"/></svg>';
  }

  function click() { tone(660, 0.06, "square", 0.025); }
  function wrong() { tone(150, 0.35, "sawtooth", 0.07); tone(110, 0.4, "sawtooth", 0.06, 0.12); }
  function noise(dur, vol, f0, f1, delay) {
    const a = ac();
    if (!a || !FX.sound) return;
    const t0 = a.currentTime + (delay || 0);
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf;
    fl.type = "bandpass";
    fl.frequency.setValueAtTime(f0, t0);
    fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(fl).connect(g).connect(a.destination);
    src.start(t0);
  }
  function steps() { [0, 0.5, 1.0, 1.5].forEach(function (d, i) { tone(i % 2 ? 62 : 70, 0.18, "sine", 0.22, d); noise(0.08, 0.05, 300, 120, d); }); }
  function ignite(delay) { noise(0.9, 0.12, 400, 2600, delay || 0); tone(220, 0.8, "triangle", 0.03, delay || 0); }
  function reveal() { [262, 330, 392, 523].forEach(function (f, i) { tone(f, 1.6, "sine", 0.05, i * 0.12); }); noise(1.2, 0.05, 1800, 400); }

  function boom(d) { tone(48, 0.9, "sine", 0.35, d || 0); tone(32, 1.1, "sine", 0.3, d || 0); noise(0.5, 0.22, 220, 40, d || 0); }
  function rumble(dur) { noise(dur || 1.4, 0.16, 90, 50, 0); tone(40, dur || 1.4, "sawtooth", 0.05); }
  function rattle(d) { for (var i = 0; i < 9; i++) { noise(0.05, 0.07, 2200 + Math.random() * 2500, 1500, (d || 0) + i * 0.07 + Math.random() * 0.03); tone(1500 + Math.random() * 1500, 0.06, "square", 0.015, (d || 0) + i * 0.07); } }
  function jingle(d) { [1568, 2093, 1760, 2349, 1976].forEach(function (f, i) { tone(f, 0.25, "triangle", 0.035, (d || 0) + i * 0.06); }); }
  function crash(d) { for (var i = 0; i < 6; i++) noise(0.12, 0.12, 3000 + Math.random() * 3000, 800, (d || 0) + i * 0.05); tone(180, 0.3, "sawtooth", 0.06, d || 0); }
  function thunder(d) { noise(1.1, 0.2, 700, 70, d || 0); tone(55, 1.0, "sawtooth", 0.07, d || 0); }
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
  /* ---- cinematic art (original drawings, no people) ---- */
  function stars(n, h, seed) {
    let s = "", r = seed || 5;
    for (let i = 0; i < n; i++) {
      r = (r * 9301 + 49297) % 233280;
      const x = (r / 233280) * 400;
      r = (r * 9301 + 49297) % 233280;
      const y = (r / 233280) * h;
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i % 4 ? 0.7 : 1.3) + '" fill="#fff" opacity="' + (0.3 + (i % 5) * 0.12).toFixed(2) + '"/>';
    }
    return s;
  }
  function torch(x, y) {
    return '<g transform="translate(' + x + " " + y + ')"><rect x="-2" y="0" width="4" height="24" fill="#3a2a1a"/>' +
      '<circle cy="-12" r="26" fill="#ff9a30" opacity=".22" class="halo"/>' +
      '<path class="fl" d="M0-2C7-8 4-18 0-26C-4-18-7-8 0-2Z" fill="#ffc861"/></g>';
  }
  function passage() {
    const id = ++mid;
    return '<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMax meet" class="art"><defs>' +
      '<pattern id="pb' + id + '" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#4a4a52"/><path d="M0 .5H40M0 10.5H40M20 .5V10.5M10 10.5V20M30 10.5V20" stroke="#2c2c33" stroke-width="1.6"/></pattern>' +
      '<radialGradient id="pg' + id + '" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd270"/><stop offset="1" stop-color="#ff8a2c"/></radialGradient>' +
      '<linearGradient id="pw' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3a20"/><stop offset=".5" stop-color="#7a4c22"/><stop offset="1" stop-color="#4e3018"/></linearGradient>' +
      '<radialGradient id="pv' + id + '" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>' +
      '<clipPath id="pc' + id + '"><path d="M105 610V330a95 95 0 0 1 190 0V610Z"/></clipPath></defs>' +
      '<rect width="400" height="700" fill="url(#pb' + id + ')"/><rect width="400" height="700" fill="#000" opacity=".4"/>' +
      '<rect y="610" width="400" height="90" fill="#222226"/><path d="M0 610H400" stroke="#5a5a64" stroke-width="3"/><path d="M120 700L170 610M280 700L230 610M200 700V610" stroke="#000" stroke-opacity=".4" stroke-width="2"/>' +
      '<path d="M105 610V330a95 95 0 0 1 190 0V610Z" fill="#120d08"/>' +
      '<g clip-path="url(#pc' + id + ')"><rect class="gglow" x="95" y="220" width="210" height="400" fill="url(#pg' + id + ')"/>' +
      '<path class="gglow" d="M105 610L180 470H220L295 610Z" fill="#fff3c4" opacity=".55"/>' +
      '<g class="pdl"><rect x="105" y="230" width="95" height="380" fill="url(#pw' + id + ')"/><path d="M152 230V610" stroke="#2a1608" stroke-width="2"/><rect x="105" y="330" width="95" height="11" fill="#2a2a32"/><rect x="105" y="500" width="95" height="11" fill="#2a2a32"/>' +
        [118, 140, 162, 184].map(function (x) { return '<circle cx="' + x + '" cy="336" r="3" fill="#9a9aa4"/><circle cx="' + x + '" cy="506" r="3" fill="#9a9aa4"/>'; }).join("") + '</g>' +
      '<g class="pdr"><rect x="200" y="230" width="95" height="380" fill="url(#pw' + id + ')"/><path d="M248 230V610" stroke="#2a1608" stroke-width="2"/><rect x="200" y="330" width="95" height="11" fill="#2a2a32"/><rect x="200" y="500" width="95" height="11" fill="#2a2a32"/>' +
        [216, 238, 260, 282].map(function (x) { return '<circle cx="' + x + '" cy="336" r="3" fill="#9a9aa4"/><circle cx="' + x + '" cy="506" r="3" fill="#9a9aa4"/>'; }).join("") + '</g></g>' +
      '<g class="glock"><g transform="translate(200 424) scale(2.4) translate(-200 -424)">' + lock(200, 424) + '</g></g>' +
      '<path d="M105 610V330a95 95 0 0 1 190 0V610" fill="none" stroke="#6a6a72" stroke-width="16"/><path d="M186 226h28l-5 22h-18z" fill="#8a8a94"/>' +
      torch(50, 360) + torch(350, 360) +
      '<rect width="400" height="700" fill="url(#pv' + id + ')"/></svg>';
  }
  function fortress() {
    const id = ++mid;
    let s = '<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" class="art"><defs>' +
      '<linearGradient id="fs' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0f24"/><stop offset=".6" stop-color="#2c2a44"/><stop offset="1" stop-color="#4a3a44"/></linearGradient>' +
      '<pattern id="fb' + id + '" width="28" height="14" patternUnits="userSpaceOnUse"><rect width="28" height="14" fill="#55555c"/><path d="M0 .5H28M0 7.5H28M14 .5V7.5M7 7.5V14M21 7.5V14" stroke="#34343a" stroke-width="1.2"/></pattern>' +
      '<radialGradient id="fw' + id + '"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".9"/><stop offset="1" stop-color="#ff8a2c" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="400" height="700" fill="url(#fs' + id + ')"/>' + stars(40, 260, 11) +
      '<circle cx="318" cy="96" r="26" fill="#eef1fb"/><circle cx="318" cy="96" r="50" fill="#eef1fb" opacity=".12"/>';
    [40, 290].forEach(function (x) {
      s += '<rect x="' + x + '" y="190" width="70" height="380" fill="url(#fb' + id + ')"/><rect x="' + x + '" y="190" width="70" height="380" fill="#000" opacity=".2"/>';
      for (let i = 0; i < 4; i++) s += '<rect x="' + (x + 2 + i * 18) + '" y="174" width="12" height="18" fill="url(#fb' + id + ')"/>';
      s += '<rect x="' + (x + 28) + '" y="262" width="12" height="26" rx="6" fill="#0d0d12"/><circle cx="' + (x + 34) + '" cy="275" r="22" fill="url(#fw' + id + ')" class="halo"/>';
      s += '<g transform="translate(' + (x + 15) + ' 174)"><path d="M0 0v-46" stroke="#1a1a1e" stroke-width="2"/><path class="flag" d="M0-46h30l-6 9 6 9h-30z" fill="#a3261b"/></g>';
    });
    s += '<rect x="100" y="230" width="200" height="340" fill="url(#fb' + id + ')"/>';
    for (let i = 0; i < 10; i++) s += '<rect x="' + (102 + i * 20) + '" y="214" width="14" height="16" fill="url(#fb' + id + ')"/>';
    s += '<rect x="100" y="230" width="200" height="340" fill="#000" opacity=".15"/>' +
      '<path d="M168 570v-60a32 32 0 0 1 64 0v60z" fill="#0d0d12"/><circle cx="200" cy="520" r="46" fill="url(#fw' + id + ')" class="halo"/>' +
      '<path d="M176 512v58M188 498v72M200 494v76M212 498v72M224 512v58M168 532h64" stroke="#6a6a72" stroke-width="2.6"/>' +
      '<rect x="170" y="452" width="60" height="18" fill="#2a2a2e" stroke="#8a8a92"/><text x="200" y="466" text-anchor="middle" font-size="13" fill="#d8d8de" font-family="Times New Roman,serif" letter-spacing="3">ΑΚΡΑ</text>' +
      torch(150, 520) + torch(250, 520) +
      '<rect y="566" width="400" height="134" fill="#1a1a1e"/></svg>';
    return s;
  }
  function mapDefs(id) {
    return '<defs><radialGradient id="mp' + id + '" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#f4e4bb"/><stop offset=".6" stop-color="#e6cc96"/><stop offset="1" stop-color="#b98d52"/></radialGradient>' +
      '<radialGradient id="mv' + id + '" cx=".5" cy=".5" r=".72"><stop offset=".6" stop-color="#3a2208" stop-opacity="0"/><stop offset="1" stop-color="#3a2208" stop-opacity=".55"/></radialGradient></defs>';
  }
  function stains(n, seed) {
    let o = "", r = seed;
    const rnd = function () { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    for (let i = 0; i < n; i++) o += '<circle cx="' + (rnd() * 400).toFixed(1) + '" cy="' + (rnd() * 700).toFixed(1) + '" r="' + (2 + rnd() * 16).toFixed(1) + '" fill="#8a5a24" opacity="' + (0.03 + rnd() * 0.06).toFixed(3) + '"/>';
    return o;
  }
  function town(x, y, name, dx, dy) {
    return '<g><rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="8" height="7" fill="#5a3712"/><path d="M' + (x - 4) + ' ' + (y - 4) + 'v-2h2v2h1v-2h2v2h1v-2h2v2" fill="#5a3712"/><text x="' + (x + (dx || 0)) + '" y="' + (y + (dy === undefined ? -9 : dy)) + '" text-anchor="middle" font-size="11" fill="#5a3712" font-family="Suez One,serif">' + name + '</text></g>';
  }
  function mapIsrael() {
    const I = "#5a3712";
    const mts = [[196, 200], [214, 214], [204, 240], [222, 262], [190, 282], [212, 300], [226, 318], [186, 318], [214, 380], [194, 398], [220, 420], [200, 440], [176, 232], [232, 190]].map(function (p) {
      return '<path d="M' + (p[0] - 7) + ' ' + (p[1] + 4) + 'l7-10 7 10" stroke="' + I + '" stroke-width="1.3" fill="none" opacity=".7"/>';
    }).join("");
    const waves = [[40, 120], [70, 200], [30, 290], [60, 350], [20, 420], [40, 500], [90, 60]].map(function (p) {
      return '<path d="M' + p[0] + ' ' + p[1] + 'q5-4 10 0t10 0t10 0" stroke="#4c6b6a" stroke-width="1.2" fill="none" opacity=".6"/>';
    }).join("");
    return '<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" class="art">' + mapDefs("a") +
      '<rect width="400" height="700" fill="url(#mpa)"/>' + stains(40, 7) +
      '<path d="M0 0H152C150 40 154 80 148 108C160 112 150 120 136 126C126 170 116 220 112 270C110 300 110 320 106 336C100 360 90 400 74 428C64 442 50 470 36 510C24 540 10 570 0 590Z" fill="#a9beab" opacity=".85"/>' +
      '<path d="M152 0C150 40 154 80 148 108C160 112 150 120 136 126C126 170 116 220 112 270C110 300 110 320 106 336C100 360 90 400 74 428C64 442 50 470 36 510C24 540 10 570 0 590" stroke="' + I + '" stroke-width="2.2" fill="none"/>' + waves +
      '<text x="56" y="165" font-size="16" fill="#3e5a58" font-family="Suez One,serif" transform="rotate(-78 56 165)">הים הגדול</text>' +
      '<ellipse cx="268" cy="135" rx="8" ry="15" fill="#a9beab" stroke="' + I + '" stroke-width="1.6"/>' +
      '<path d="M266 150q6 12-2 22t2 24q8 12-2 24t0 26q6 12-4 26t-6 20q2 14-6 18" stroke="#4c6b6a" stroke-width="2.2" fill="none"/>' +
      '<path d="M246 330C258 340 258 380 256 420C254 450 252 470 246 474C238 470 236 440 238 400C238 360 236 336 246 330Z" fill="#a9beab" stroke="' + I + '" stroke-width="1.6"/>' +
      '<text x="300" y="132" font-size="11" fill="' + I + '" font-family="Suez One,serif">ים כנרת</text><text x="282" y="410" font-size="11" fill="' + I + '" font-family="Suez One,serif" transform="rotate(84 282 410)">ים המלח</text>' + mts +
      '<text x="204" y="160" font-size="20" fill="' + I + '" opacity=".35" font-family="Suez One,serif" text-anchor="middle">הגליל</text><text x="176" y="270" font-size="20" fill="' + I + '" opacity=".35" font-family="Suez One,serif" text-anchor="middle">שומרון</text><text x="150" y="470" font-size="22" fill="' + I + '" opacity=".35" font-family="Suez One,serif" text-anchor="middle">יהודה</text>' +
      town(212, 244, "שכם") + town(156, 334, "מודיעין", -4, 13) + town(110, 330, "יפו", -14, 4) + town(190, 402, "חברון", 0, 14) + town(66, 438, "עזה", -12, 14) + town(172, 478, "באר שבע", 0, 14) +
      '<circle class="ping" cx="200" cy="350" r="14" fill="none" stroke="#a3261b" stroke-width="2.4"/>' +
      '<path d="M190 356v-10l3-3v-3h3v3h8v-3h3v3l3 3v10z" fill="#a3261b"/><rect x="198" y="349" width="4" height="7" fill="#efdcae"/>' +
      '<text x="200" y="334" text-anchor="middle" font-size="17" fill="#a3261b" font-family="Suez One,serif">ירושלים</text>' +
      '<g transform="translate(200 40)"><path d="M-112-18h224l-12 18 12 18h-224l12-18z" fill="#e9d2a0" stroke="' + I + '" stroke-width="1.6"/><text y="6" text-anchor="middle" font-size="17" fill="' + I + '" font-family="Suez One,serif">ארץ ישראל</text></g>' +
      '<rect x="8" y="8" width="384" height="684" fill="none" stroke="' + I + '" stroke-width="2" opacity=".55"/><rect width="400" height="700" fill="url(#mva)"/></svg>';
  }
  function mapJerusalem() {
    const I = "#5a3712";
    let houses = "", r = 11;
    const rnd = function () { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    [[130, 200, 70, 110], [150, 400, 70, 150], [245, 300, 40, 140], [250, 420, 30, 90]].forEach(function (z) {
      for (let i = 0; i < 34; i++) {
        const hx = z[0] + rnd() * z[2], hy = z[1] + rnd() * z[3];
        if (hx > 168 && hx < 234 && hy > 312 && hy < 392) continue;
        houses += '<rect x="' + hx.toFixed(1) + '" y="' + hy.toFixed(1) + '" width="' + (5 + rnd() * 6).toFixed(1) + '" height="' + (4 + rnd() * 5).toFixed(1) + '" fill="#e2c48e" stroke="' + I + '" stroke-width=".7"/>';
      }
    });
    const wall = [[118, 176], [208, 168], [214, 146], [306, 146], [314, 280], [300, 400], [282, 478], [236, 590], [176, 570], [150, 470], [128, 400], [112, 290]];
    const wp = wall.map(function (p, i) { return (i ? "L" : "M") + p[0] + " " + p[1]; }).join("") + "Z";
    return '<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" class="art">' + mapDefs("b") +
      '<rect width="400" height="700" fill="url(#mpb)"/>' + stains(30, 3) +
      '<path d="M330 40C320 160 340 260 318 380C300 480 280 560 240 640" stroke="#a88552" stroke-width="22" fill="none" opacity=".35" stroke-linecap="round"/>' +
      '<path d="M70 140C80 280 110 480 160 600C190 650 220 650 240 640" stroke="#a88552" stroke-width="22" fill="none" opacity=".35" stroke-linecap="round"/>' +
      '<text x="352" y="300" font-size="12" fill="' + I + '" font-family="Suez One,serif" transform="rotate(84 352 300)">נחל קדרון</text><text x="70" y="420" font-size="12" fill="' + I + '" font-family="Suez One,serif" transform="rotate(72 70 420)">גיא בן הינום</text>' +
      '<path d="' + wp + '" fill="#ead6a8" stroke="' + I + '" stroke-width="3"/>' +
      wall.map(function (p) { return '<rect x="' + (p[0] - 5) + '" y="' + (p[1] - 5) + '" width="10" height="10" fill="#d7b77a" stroke="' + I + '" stroke-width="1.4"/>'; }).join("") + houses +
      '<rect x="216" y="152" width="88" height="112" fill="#f3e7c6" stroke="' + I + '" stroke-width="2"/><rect x="226" y="162" width="68" height="92" fill="none" stroke="' + I + '" stroke-width="1" stroke-dasharray="3 2"/>' +
      '<rect x="248" y="184" width="26" height="44" fill="#fbf6e6" stroke="' + I + '" stroke-width="1.4"/><rect x="246" y="181" width="30" height="5" fill="#e5b64a" stroke="' + I + '" stroke-width=".8"/><rect x="257" y="204" width="8" height="24" fill="#e0ac40"/>' +
      '<text x="260" y="146" text-anchor="middle" font-size="13" fill="' + I + '" font-family="Suez One,serif">הר הבית · בית המקדש</text>' +
      '<rect x="172" y="318" width="56" height="64" fill="#6a6a70" stroke="#2a2a2e" stroke-width="2"/>' +
      [[172, 318], [228, 318], [172, 382], [228, 382]].map(function (p) { return '<rect x="' + (p[0] - 8) + '" y="' + (p[1] - 8) + '" width="16" height="16" fill="#55555a" stroke="#2a2a2e" stroke-width="1.6"/>'; }).join("") +
      '<rect x="190" y="336" width="20" height="28" fill="#3a3a3f"/><path d="M194 336v28M200 336v28M206 336v28" stroke="#8a8a90" stroke-width="1.2"/>' +
      '<path d="M228 310v-22" stroke="#2a2a2e" stroke-width="1.5"/><path class="flag" d="M228 288h16l-4 5 4 5h-16z" fill="#a3261b"/>' +
      '<circle class="ping" cx="200" cy="350" r="48" fill="none" stroke="#a3261b" stroke-width="3"/>' +
      '<text x="200" y="414" text-anchor="middle" font-size="15" fill="#a3261b" font-family="Suez One,serif">החקרא · המבצר היווני</text>' +
      '<rect x="8" y="8" width="384" height="684" fill="none" stroke="' + I + '" stroke-width="2" opacity=".55"/><rect width="400" height="700" fill="url(#mvb)"/></svg>';
  }
  function templeNight() {
    const id = ++mid;
    let s = '<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" class="art"><defs>' +
      '<linearGradient id="ns' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060919"/><stop offset=".55" stop-color="#1b1a3e"/><stop offset="1" stop-color="#3b2a40"/></linearGradient>' +
      '<radialGradient id="mg' + id + '"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="sn' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6d3a4"/><stop offset="1" stop-color="#8a7552"/></linearGradient>' +
      '<linearGradient id="gd' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a3"/><stop offset="1" stop-color="#b8741c"/></linearGradient></defs>' +
      '<rect width="400" height="700" fill="url(#ns' + id + ')"/>' + stars(70, 330, 11) +
      '<circle cx="312" cy="112" r="70" fill="url(#mg' + id + ')"/><circle cx="312" cy="112" r="22" fill="#fff6d8"/>' +
      '<path d="M0 470C60 430 130 445 190 420C250 395 330 430 400 410V700H0Z" fill="#171330"/>' +
      '<path d="M0 560C80 520 200 530 400 500V700H0Z" fill="#221a38"/>';
    for (let i = 0; i < 7; i++) {
      s += '<rect x="' + (126 + i * 24) + '" y="368" width="10" height="128" fill="url(#sn' + id + ')"/><rect x="' + (123 + i * 24) + '" y="362" width="16" height="9" fill="#cdb98a"/>';
    }
    s += '<rect x="108" y="352" width="184" height="14" fill="#bda877"/><path d="M96 352H304L200 300Z" fill="url(#gd' + id + ')" stroke="#6b3d0c" stroke-width="2"/>' +
      '<rect x="184" y="404" width="32" height="92" fill="#0d0a1c"/><path d="M184 404a16 16 0 0 1 32 0" fill="#0d0a1c"/>' +
      '<rect x="168" y="316" width="64" height="38" fill="url(#sn' + id + ')"/><rect x="186" y="330" width="28" height="24" fill="#0d0a1c"/>' +
      '<circle class="halo" cx="200" cy="440" r="70" fill="#ffb43c" opacity=".16"/>' +
      '<path d="M40 496H360V520H40Z" fill="#b6a273"/><path d="M20 520H380V548H20Z" fill="#9a8860"/><path d="M0 548H400V576H0Z" fill="#7a6a4a"/>' +
      '<path d="M0 576H400V700H0Z" fill="#2a2038"/>';
    for (let i = 0; i < 9; i++) s += '<path d="M' + (20 + i * 44) + ' 576v-18h18v18" fill="#3a2d46"/>';
    s += torch(110, 470) + torch(290, 470);
    return s + "</svg>";
  }

  function jarArt(j) {
    const c = j.c;
    return '<svg viewBox="0 0 80 100" aria-hidden="true"><ellipse cx="40" cy="95" rx="24" ry="4" fill="#000" opacity=".4"/>' +
      (j.h >= 1 ? '<path d="M58 28C74 28 74 52 60 56" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/>' : "") +
      (j.h >= 2 ? '<path d="M22 28C6 28 6 52 20 56" stroke="' + c + '" stroke-width="5" fill="none" stroke-linecap="round"/>' : "") +
      '<path d="M30 13h20v7C66 26 68 46 64 66C60 84 52 92 40 92S20 84 16 66C12 46 14 26 30 20Z" fill="' + c + '"/>' +
      '<path d="M24 32C19 46 19 64 25 80" stroke="#fff" stroke-opacity=".25" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M18 70C30 76 50 76 62 70" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>' +
      '<rect x="27" y="8" width="26" height="7" rx="3" fill="#5a3a26"/>' +
      (j.s ? '<circle cx="40" cy="48" r="10" fill="#b8321f" stroke="#6b150c" stroke-width="1.5"/><circle cx="40" cy="48" r="6" fill="none" stroke="#ff9f86" stroke-width="1"/><circle cx="40" cy="48" r="1.8" fill="#ff9f86"/>' : "") +
      (j.cr ? '<path d="M52 26l-6 11 6 6-8 12 4 9" stroke="#1f0f07" stroke-width="2.2" fill="none" stroke-linejoin="round"/>' : "") +
      "</svg>";
  }
  const JARS = [
    { c: "#4a3322", s: 1, h: 1, cr: 0 },
    { c: "#b8693d", s: 0, h: 2, cr: 0 },
    { c: "#d8bd8a", s: 1, h: 1, cr: 1 },
    { c: "#4a3322", s: 0, h: 2, cr: 1 },
    { c: "#4a3322", s: 1, h: 1, cr: 1 },
    { c: "#b8693d", s: 0, h: 2, cr: 0 },
    { c: "#b8693d", s: 1, h: 2, cr: 0 },
    { c: "#d8bd8a", s: 1, h: 1, cr: 1 },
    { c: "#4a3322", s: 1, h: 1, cr: 1 }
  ];

  function hall() {
    const id = ++mid;
    let s = '<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" class="art"><defs>' +
      '<linearGradient id="hw' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1530"/><stop offset="1" stop-color="#0b0816"/></linearGradient>' +
      '<linearGradient id="bm' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8ff" stop-opacity=".5"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="pl' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2540"/><stop offset=".5" stop-color="#4a4268"/><stop offset="1" stop-color="#241f38"/></linearGradient></defs>' +
      '<rect width="400" height="700" fill="url(#hw' + id + ')"/>' +
      '<path d="M150 0L250 0L330 640L70 640Z" fill="url(#bm' + id + ')" opacity=".7"/>';
    [40, 330].forEach(function (x) { s += '<rect x="' + x + '" y="60" width="34" height="520" fill="url(#pl' + id + ')"/><rect x="' + (x - 6) + '" y="50" width="46" height="14" fill="#3a3558"/><rect x="' + (x - 6) + '" y="572" width="46" height="14" fill="#3a3558"/>'; });
    s += '<path d="M74 60Q200 -40 330 60" fill="none" stroke="#3a3558" stroke-width="10"/>' +
      '<rect y="586" width="400" height="114" fill="#0d0a1a"/><path d="M0 586H400" stroke="#3a3558" stroke-width="3"/>' +
      '<ellipse cx="200" cy="560" rx="150" ry="14" fill="#fff" opacity=".05"/>';
    const men = menorah(0, {}).replace('<svg viewBox="0 0 200 150" class="men"', '<svg x="70" y="330" width="260" height="195" viewBox="0 0 200 150" class="men"');
    s += men;
    [[96, 580, 16, 20], [300, 590, 14, 18], [220, 600, 10, 14], [150, 612, 12, 12]].forEach(function (b) {
      s += '<path d="M' + b[0] + " " + b[1] + "l" + b[2] + " -" + b[3] + "l" + b[2] + " " + (b[3] - 4) + "l-" + (b[2] - 2) + " " + (b[3] - 2) + 'z" fill="#6a4a2a" stroke="#2a1608" stroke-width="1.5"/>';
    });
    s += '<ellipse cx="260" cy="606" rx="30" ry="5" fill="#2a1a0a" opacity=".5"/><ellipse class="halo" cx="200" cy="420" rx="120" ry="90" fill="#ffb43c" opacity=".05"/>';
    return s + "</svg>";
  }

  /* quiet ambience: low drone plus a slow pulse that speeds up when time is short */
  const AMB = { on: false, nodes: null, timer: null, rate: 1 };
  function ambient(on, urgent) {
    const a = ac();
    if (!a) return;
    if (on && FX.sound) {
      if (!AMB.nodes) {
        const g = a.createGain();
        g.gain.value = 0;
        g.gain.linearRampToValueAtTime(0.05, a.currentTime + 2);
        const lp = a.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 260;
        lp.connect(g).connect(a.destination);
        const os = [55, 82.4, 110.3].map(function (f, i) {
          const o = a.createOscillator();
          o.type = i === 2 ? "sine" : "triangle";
          o.frequency.value = f;
          o.detune.value = i * 4;
          o.connect(lp);
          o.start();
          return o;
        });
        const lfo = a.createOscillator(), lg = a.createGain();
        lfo.frequency.value = 0.12;
        lg.gain.value = 60;
        lfo.connect(lg).connect(lp.frequency);
        lfo.start();
        AMB.nodes = { g: g, os: os, lfo: lfo };
      }
      AMB.rate = urgent ? 0.55 : 1.6;
      clearInterval(AMB.timer);
      AMB.timer = setInterval(function () { if (FX.sound) { tone(58, 0.35, "sine", urgent ? 0.14 : 0.07); tone(52, 0.4, "sine", urgent ? 0.1 : 0.05, 0.18); } }, AMB.rate * 1000);
      AMB.on = true;
    } else if (AMB.nodes) {
      clearInterval(AMB.timer);
      const n = AMB.nodes;
      AMB.nodes = null;
      AMB.on = false;
      try {
        n.g.gain.cancelScheduledValues(a.currentTime);
        n.g.gain.linearRampToValueAtTime(0, a.currentTime + 0.6);
        setTimeout(function () { n.os.forEach(function (o) { try { o.stop(); } catch (e) {} }); try { n.lfo.stop(); } catch (e) {} }, 800);
      } catch (e) {}
    }
  }

  const FX = { sound: (function () { try { return localStorage.getItem("escape_sound") !== "0"; } catch (e) { return true; } })(), embers: embers, burst: burst, menorah: menorah, order: ORDER, podium: podium, tone: tone, chime: chime, gong: gong, fanfare: fanfare, scene: scene, templeNight: templeNight, passage: passage, fortress: fortress, mapIsrael: mapIsrael, mapJerusalem: mapJerusalem, hall: hall, jarArt: jarArt, JARS: JARS, ambient: ambient, guide: guide, kindFor: kindFor, click: click, wrong: wrong, creak: creak, boom: boom, rumble: rumble, rattle: rattle, jingle: jingle, crash: crash, thunder: thunder, steps: steps, ignite: ignite, reveal: reveal, tick: tick };
  window.FX = FX;
})();
