const CFG = window.ESCAPE_CONFIG;
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
const FX = window.FX;
const CIRC = 201.06;

const ERR = {
  bad_code: "קוד הערב לא נכון",
  event_finished: "הערב הסתיים",
  bad_name: "שם הזוג צריך להיות באורך של עד 30 תווים",
  bad_game: "המשחק לא נמצא. הצטרפו מחדש",
  need_hint1: "פתחו קודם את הרמז הראשון",
  time_up: "הזמן לחידה נגמר",
  already_solved: "כבר פתרתם את החידה",
  not_running: "המשחק עוד לא התחיל"
};
function errText(e) {
  const m = (e && e.message) || "";
  for (const k in ERR) if (m.includes(k)) return ERR[k];
  return "אירעה שגיאה, נסו שוב";
}

let gameId = null;
try { gameId = localStorage.getItem("escape_game"); } catch (e) {}
let state = null;
let endAt = 0;
let totalSec = 300;
let lastStep = -1;
let lastLit = -1;
let waitUntil = 0;
let polling = false;
let sending = false;
let shownScore = 0;
let storyState = 0;
let doneShown = false;
let prevStatus = null;
let sceneStep = -1;
let lastTick = -1;
let qStep = -1;
let qTimer = null;
let pendingQ = null;
let sawPlaying = false;
let ambUrgent = false;
let ambOn = false;

function show(id) {
  if (id !== "play" && ambOn) { ambOn = false; FX.ambient(false); }
  for (const x of ["join", "wait", "play", "done"]) $(x).hidden = x !== id;
  document.body.classList.toggle("pcplay", id === "play");
  document.body.classList.toggle("pcdone", id === "done" || id === "wait");
  $("dark").hidden = !(id === "play" || id === "wait");
}
document.addEventListener("pointermove", (e) => {
  const d = $("dark");
  d.style.setProperty("--x", e.clientX + "px");
  d.style.setProperty("--y", e.clientY + "px");
});
function roomOf(s) { return s.step >= s.total_steps ? ROOMS[ROOMS.length - 1] : ROOMS[(s.step - 1) % (ROOMS.length - 1)]; }
const ROOMS = [
  ["תא הכלא", "אתם כלואים בתא קר במבצר היווני. המנעול מחכה למי שיסדר את מה שקרה כאן."],
  ["מסדרון התאים", "מישהו חרט כאן שם בצופן עתיק. מי חתם על הפך?"],
  ["ארכיון המבצר", "על קירות הארכיון נשארו סימני שרפה של נרות. כמה נרות דלקו בחג?"],
  ["חדר הזיכרונות", "משהו מהמשפחה נשמר כאן. הסרט משאיר רמז."],
  ["מחסן החרמות", "עשרות פכים מוחרמים עומדים כאן, ורק אחד נושא את החותם."],
  ["גלריית התמונות", "תמונות מכל השנים. כל תמונה מחכה לשנה שלה."],
  ["חדר הדירות", "על הקיר תלויות כתובות ישנות של בתים שבהם גרה המשפחה. מי שמכיר את הסיפור יידע כמה."],
  ["השער האחרון", "הדלת האחרונה במבצר. מעבר לה הדרך פתוחה לבית המקדש."]
];
const WRONG_LINES = ["הנר מהבהב. זה לא זה!", "שמש מנענע בראש. נסו שוב", "המנעול לא זז. בדקו שוב", "חריקה מהקיר. לא נכון!", "בום! הפך מתגלגל. לא זה", "הארון רועד ולא נפתח", "אבק נופל מהתקרה. טעות!"];
const RIGHT_LINES = ["נכון! המנעול נפתח!", "יפה! הנרות דולקים!", "בול! הדלת זזה!", "פצחתם את זה!", "וואו, חותם נשבר!"];
function setRoom(s) {
  const r = roomOf(s);
  const cap = $("roomcap");
  cap.firstChild.textContent = "חדר " + s.step + " · " + r[0];
  const sp = cap.lastChild;
  sp.textContent = "";
  cap.classList.remove("in");
  void cap.offsetWidth;
  cap.classList.add("in");
  let k = 0;
  (function t() { k++; sp.textContent = r[1].slice(0, k); if (k < r[1].length && sceneStep === s.step) setTimeout(t, 22); })();
}
let entryRun = 0;
function enterRoom(s) {
  const my = ++entryRun;
  document.body.classList.add("entering");
  setTimeout(() => { if (my === entryRun) revealRoom(s); }, 14000);
  setTimeout(function wait() {
    if (my !== entryRun) return;
    if (!$("gate").hidden || cineOn) { setTimeout(wait, 100); return; }
    const e = $("entry");
    const r = roomOf(s);
    $("entryN").textContent = "חדר " + s.step + " מתוך " + s.total_steps;
    $("entryT").textContent = r[0];
    $("entryS").textContent = "";
    const dust = e.querySelector(".edust");
    dust.innerHTML = "";
    for (let i = 0; i < 26; i++) {
      const d = document.createElement("i");
      d.style.left = Math.round(Math.random() * 100) + "%";
      d.style.top = 40 + Math.round(Math.random() * 60) + "%";
      d.style.animationDelay = (Math.random() * 2).toFixed(2) + "s";
      d.style.animationDuration = (3 + Math.random() * 3).toFixed(1) + "s";
      d.style.setProperty("--sz", (2 + Math.random() * 3).toFixed(1) + "px");
      dust.appendChild(d);
    }
    const deb = e.querySelector(".edebris");
    deb.innerHTML = "";
    for (let i = 0; i < 22; i++) {
      const d = document.createElement("i");
      const fromLeft = i % 2 === 0;
      d.style.top = Math.round(Math.random() * 90) + "%";
      d.style[fromLeft ? "left" : "right"] = "-8%";
      d.style.setProperty("--w", (14 + Math.random() * 38).toFixed(0) + "px");
      d.style.setProperty("--h", (8 + Math.random() * 26).toFixed(0) + "px");
      d.style.setProperty("--dx", (fromLeft ? 1 : -1) * (60 + Math.random() * 50) + "vw");
      d.style.setProperty("--dy", (Math.random() * 40 - 20).toFixed(0) + "vh");
      d.style.setProperty("--rot", (Math.random() * 900 - 450).toFixed(0) + "deg");
      d.style.background = ["#6a4219", "#a8742f", "#4a3322", "#c9b06a", "#3a3a42"][i % 5];
      d.style.animationDelay = (0.55 + Math.random() * 0.7).toFixed(2) + "s";
      deb.appendChild(d);
    }
    const cl = e.querySelector(".ecloud");
    cl.innerHTML = "";
    for (let i = 0; i < 10; i++) {
      const d = document.createElement("i");
      d.style.left = (i * 11 - 6) + "%";
      d.style.animationDelay = (0.75 + (i % 4) * 0.08).toFixed(2) + "s";
      cl.appendChild(d);
    }
    e.hidden = true;
    void e.offsetWidth;
    e.hidden = false;
    const app = document.querySelector(".app");
    const shake = (ms) => { app.classList.remove("quake"); void app.offsetWidth; app.classList.add("quake"); setTimeout(() => app.classList.remove("quake"), ms); };
    FX.rumble(1.6);
    FX.steps();
    FX.rattle(0.4);
    setTimeout(() => { FX.boom(); FX.crash(0.05); FX.jingle(0.2); shake(900); }, 700);
    setTimeout(() => { FX.thunder(); }, 1200);
    setTimeout(() => { FX.creak(); FX.rattle(0.1); }, 1500);
    FX.ignite(2.0);
    setTimeout(() => { FX.boom(); shake(500); }, 2000);
    setTimeout(() => FX.reveal(), 2500);
    setTimeout(() => { if (my === entryRun) revealRoom(s); }, 2900);
    setTimeout(() => { if (my === entryRun) e.hidden = true; }, 3900);
  }, 30);
}
function revealRoom(s) {
  if (!document.body.classList.contains("entering")) return;
  document.body.classList.remove("entering");
  const c = $("card");
  c.classList.remove("slam");
  void c.offsetWidth;
  c.classList.add("slam");
  setTimeout(() => c.classList.remove("slam"), 1000);
  setRoom(s);
  FX.boom();
  spray($("card"), ["✨", "🕯️", "🔥", "⭐"], 14, 1.1);
  if (pendingQ !== null) { typeInto($("question"), pendingQ); pendingQ = null; }
}
function setScene(s) {
  if (sceneStep !== s.step) {
    sceneStep = s.step;
    $("scenebox").innerHTML = FX.scene(FX.kindFor(s.step, s.total_steps), s.step - 1);
    $("roomcap").firstChild.textContent = "";
    $("roomcap").lastChild.textContent = "";
    enterRoom(s);
  }
  $("scenebox").firstChild.classList.toggle("open", !!s.solved);
}
function fmt(sec) {
  return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}
function msg(text, cls, sub) {
  const m = $("msg");
  m.textContent = "";
  m.className = "msg " + (cls || "");
  if (!text) return;
  m.append(el("span", "mi"), el("b", "", text));
  if (sub) m.append(el("small", "", sub));
  void m.offsetWidth;
  m.classList.add("pop");
  if (cls === "bad") spray(m, ["💥", "✖", "💨"], 7, 0.7);
}
function penKey() { return "escape_pen_" + gameId + "_" + (state ? state.step : 0); }
function getPenalty() { try { return Number(localStorage.getItem(penKey())) || 0; } catch (e) { return 0; } }
function paintPenalty() {
  const p = getPenalty();
  const el2 = $("pen");
  el2.hidden = !p;
  el2.textContent = p ? "ירדו בחדר הזה: פחות " + p : "";
}
function addPenalty(n) {
  try { localStorage.setItem(penKey(), String(getPenalty() + n)); } catch (e) {}
  paintPenalty();
  const f = el("div", "penfly", "-" + n);
  const r = $("score").getBoundingClientRect();
  f.style.left = (r.left + r.width / 2) + "px";
  f.style.top = (r.top + r.height / 2) + "px";
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1700);
  const sc = $("score");
  sc.classList.remove("hit");
  void sc.offsetWidth;
  sc.classList.add("hit");
  FX.wrong();
}
function spray(host, chars, n, power) {
  const r = host.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const p = el("i", "spk", chars[i % chars.length]);
    const a = Math.random() * Math.PI * 2;
    const d = (90 + Math.random() * 240) * (power || 1);
    p.style.left = cx + "px";
    p.style.top = cy + "px";
    p.style.setProperty("--dx", Math.round(Math.cos(a) * d) + "px");
    p.style.setProperty("--dy", Math.round(Math.sin(a) * d - 90) + "px");
    p.style.setProperty("--rot", Math.round(Math.random() * 720 - 360) + "deg");
    p.style.fontSize = Math.round(16 + Math.random() * 28) + "px";
    p.style.animationDelay = (Math.random() * 0.15).toFixed(2) + "s";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1800);
  }
}
function flash(kind) {
  const f = $("flash");
  f.className = "flash";
  void f.offsetWidth;
  f.className = "flash " + kind;
}
function ask(o) {
  return new Promise((res) => {
    $("modalI").textContent = o.icon || "🕯️";
    $("modalT").textContent = o.title;
    $("modalP").textContent = o.text || "";
    $("modalC").textContent = o.cost || "";
    $("modalC").hidden = !o.cost;
    $("modalYes").textContent = o.yes;
    $("modalNo").textContent = o.no;
    const m = $("modal");
    m.classList.remove("out");
    m.hidden = true;
    void m.offsetWidth;
    m.hidden = false;
    FX.creak();
    const key = (e) => { if (e.key === "Escape") done(false); };
    const done = (v) => {
      document.removeEventListener("keydown", key);
      m.classList.add("out");
      setTimeout(() => { m.hidden = true; m.classList.remove("out"); }, 220);
      res(v);
    };
    document.addEventListener("keydown", key);
    $("modalYes").onclick = () => { FX.click(); done(true); };
    $("modalNo").onclick = () => { FX.click(); done(false); };
    $("modalBg").onclick = () => done(false);
  });
}
function scaled(lit, total) {
  return Math.round((lit / Math.max(1, total)) * 9);
}

function setScore(n) {
  const el = $("score");
  const from = shownScore;
  shownScore = n;
  if (from === n) { el.textContent = n; return; }
  const t0 = performance.now();
  (function step(t) {
    const q = Math.min(1, (t - t0) / 600);
    el.textContent = Math.round(from + (n - from) * q);
    if (q < 1) requestAnimationFrame(step);
  })(t0);
}

function typeStory(txt) {
  const el = $("story");
  if (!txt) { el.textContent = ""; return; }
  if (storyState === 2) { el.textContent = txt; return; }
  if (storyState === 1) return;
  storyState = 1;
  let k = 0;
  (function step() {
    k++;
    el.textContent = txt.slice(0, k);
    if (k < txt.length) setTimeout(step, 22); else storyState = 2;
  })();
}

function typeInto(el, txt, speed) {
  clearTimeout(qTimer);
  let k = 0;
  (function step() {
    k++;
    el.textContent = txt.slice(0, k);
    if (k < txt.length) qTimer = setTimeout(step, speed || 16);
  })();
}

function parseQ(q) {
  const m = /^\s*\[([^\]]+)\]\s*/.exec(q || "");
  if (!m) return { kind: "text", arg: "", text: q || "" };
  const raw = m[1];
  const c = raw.indexOf(":");
  return { kind: c < 0 ? raw : raw.slice(0, c), arg: c < 0 ? "" : raw.slice(c + 1), text: q.slice(m[0].length) };
}
function buildPad() {
  $("pad").hidden = true;
}
function setAns(v) { $("answer").value = v; }
function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}

/* --- widgets: each one fills #answer, the server still checks the answer --- */
function wOrder(lines, key) {
  const box = $("widget");
  box.className = "widget w-order";
  const cards = lines.map((l) => /^([א-ת])\.\s*(.+)$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]);
  const seq = [];
  const els = cards.map(([k, t]) => {
    const b = el("button", "ocard");
    b.type = "button";
    b.append(el("i", "num"), el("span", "", t));
    b.onclick = () => {
      const i = seq.indexOf(k);
      if (i >= 0) { FX.click(); seq.splice(i); msg("", ""); paint(); return; }
      if (sending || waitUntil > Date.now()) { FX.wrong(); return; }
      if (key && key[seq.length] !== k) {
        // report the miss to the server so it deducts points and starts the wait
        const keep = $("answer").value;
        setAns("0");
        submit();
        setAns(keep);
        b.classList.remove("shake");
        void b.offsetWidth;
        b.classList.add("shake");
        return;
      }
      FX.click();
      msg("", "");
      seq.push(k);
      paint();
    };
    box.appendChild(b);
    return [k, b];
  });
  function paint() {
    els.forEach(([k, b]) => {
      const i = seq.indexOf(k);
      b.classList.toggle("on", i >= 0);
      b.firstChild.textContent = i >= 0 ? String(i + 1) : "";
    });
    setAns(seq.length === cards.length ? seq.join("") : "");
  }
  paint();
}

const ATB_TOP = "אבגדהוזחטיכ".split("");
const ATB_BOT = "תשרקצפעסנמל".split("");
function atbashTable() {
  const tbl = el("div", "atb");
  [ATB_TOP, ATB_BOT].forEach((arr, r) => {
    const row = el("div", "arow " + (r ? "b" : "t"));
    arr.forEach((ch) => row.appendChild(el("span", "", ch)));
    tbl.appendChild(row);
  });
  return tbl;
}

function wCipher(cipher) {
  const box = $("widget");
  box.className = "widget w-cipher";
  const enc = el("div", "enc");
  for (const ch of cipher) {
    if (ch === " ") { enc.appendChild(el("b", "gap")); continue; }
    enc.appendChild(el("span", "eslot", ch));
  }
  box.appendChild(enc);
  $("answer").placeholder = "הפענוח";
}

function wDial(n) {
  const box = $("widget");
  box.className = "widget w-dial";
  const d = Array(n).fill(0);
  const faces = [];
  const sync = () => { faces.forEach((f, i) => { f.textContent = String(d[i]); }); setAns(d.join("")); };
  for (let i = 0; i < n; i++) {
    const col = el("div", "dcol");
    const up = el("button", "dbtn", "▲");
    const dn = el("button", "dbtn", "▼");
    const face = el("div", "dface", "0");
    up.type = dn.type = "button";
    up.onclick = () => { d[i] = (d[i] + 1) % 10; FX.click(); face.classList.remove("flip"); void face.offsetWidth; face.classList.add("flip"); sync(); };
    dn.onclick = () => { d[i] = (d[i] + 9) % 10; FX.click(); face.classList.remove("flip"); void face.offsetWidth; face.classList.add("flip"); sync(); };
    faces.push(face);
    col.append(up, face, dn);
    box.appendChild(col);
  }
  sync();
}

function wJars() {
  const box = $("widget");
  box.className = "widget w-jars";
  let sel = -1;
  const bs = FX.JARS.map((jr, i) => {
    const b = el("button", "jar");
    b.type = "button";
    b.innerHTML = FX.jarArt(jr) + "<i>" + (i + 1) + "</i>";
    b.onclick = () => {
      FX.click();
      sel = i;
      bs.forEach((x, j) => x.classList.toggle("sel", j === sel));
      setAns(String(sel + 1));
    };
    box.appendChild(b);
    return b;
  });
  setAns("");
}

function wJugs(arg) {
  const [ca, cb] = (arg || "5,3").split(",").map(Number);
  const box = $("widget");
  box.className = "widget w-jugs";
  const st = { a: 0, b: 0, n: 0 };
  const caps = [ca, cb];
  const jugs = el("div", "jugs");
  const mk = (cap, name) => {
    const w = el("div", "jug");
    const tank = el("div", "tank");
    tank.style.height = (cap * 22) + "px";
    const fill = el("i");
    tank.appendChild(fill);
    for (let u = 1; u < cap; u++) { const m = el("u"); m.style.bottom = (u * 22) + "px"; tank.appendChild(m); }
    const lab = el("b", "", "0/" + cap);
    w.append(tank, lab, el("span", "", "פך של " + cap));
    jugs.appendChild(w);
    return { fill, lab, cap };
  };
  const A = mk(ca, "a");
  const B = mk(cb, "b");
  const cnt = el("div", "jcount");
  const paint = () => {
    A.fill.style.height = (st.a / ca * 100) + "%";
    B.fill.style.height = (st.b / cb * 100) + "%";
    A.lab.textContent = st.a + "/" + ca;
    B.lab.textContent = st.b + "/" + cb;
    cnt.textContent = "פעולות: " + st.n;
  };
  const acts = [
    ["מלאו את הפך הגדול", () => { st.a = ca; }],
    ["מלאו את הפך הקטן", () => { st.b = cb; }],
    ["רוקנו את הגדול", () => { st.a = 0; }],
    ["רוקנו את הקטן", () => { st.b = 0; }],
    ["שפכו מהגדול לקטן", () => { const t = Math.min(st.a, cb - st.b); st.a -= t; st.b += t; }],
    ["שפכו מהקטן לגדול", () => { const t = Math.min(st.b, ca - st.a); st.b -= t; st.a += t; }]
  ];
  const grid = el("div", "jacts");
  acts.forEach(([t, f]) => {
    const b = el("button", "jbtn", t);
    b.type = "button";
    b.onclick = () => { f(); st.n++; FX.tick(); paint(); };
    grid.appendChild(b);
  });
  const rst = el("button", "jbtn ghost", "התחילו מחדש");
  rst.type = "button";
  rst.onclick = () => { st.a = st.b = st.n = 0; paint(); };
  box.append(jugs, cnt, grid, rst);
  paint();
  $("answer").placeholder = "מספר הפעולות";
  $("answer").inputMode = "numeric";
}

function closeZoom() {
  const z = document.querySelector(".zoomview");
  if (z) z.remove();
}
function zoomPhoto(src, n) {
  closeZoom();
  const z = el("div", "zoomview");
  const im = document.createElement("img");
  im.src = src;
  im.alt = "תמונה " + n;
  z.append(im, el("span", "zclose", "תמונה " + n + " · לחצו לסגירה"));
  z.onclick = closeZoom;
  document.body.appendChild(z);
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeZoom(); });

function wMatch(arg) {
  const parts = arg.split(";");
  const imgs = parts[0].split(",");
  const years = parts[1].split(",");
  const key = (parts[2] || "").trim();
  const box = $("widget");
  box.className = "widget w-match";
  const pick = Array(imgs.length).fill(-1);
  let sel = -1;
  const photos = el("div", "mphotos");
  const chips = el("div", "myears");
  const pb = imgs.map((src, i) => {
    const b = el("button", "mph");
    b.type = "button";
    const im = document.createElement("img");
    im.src = "media/" + src.trim();
    im.alt = "תמונה " + (i + 1);
    const tag = el("span", "mtag", "");
    b.append(el("i", "mn", String(i + 1)), im, tag);
    const mag = el("span", "mzoom", "🔍");
    mag.title = "הגדלת התמונה";
    mag.onclick = (e) => { e.stopPropagation(); zoomPhoto(im.src, i + 1); };
    b.append(mag);
    b.onclick = () => {
      FX.click();
      if (pick[i] >= 0) { pick[i] = -1; sel = i; } else sel = i;
      paint();
    };
    photos.appendChild(b);
    return { b, tag };
  });
  const yb = years.map((y, k) => {
    const b = el("button", "myr", y.trim());
    b.type = "button";
    b.onclick = () => {
      if (sel < 0 || pick.indexOf(k) >= 0) { FX.wrong(); return; }
      if (sending || waitUntil > Date.now()) { FX.wrong(); return; }
      if (key && key[sel] !== String(k + 1)) {
        // report the miss to the server so it deducts points and starts the wait
        setAns("0");
        submit();
        setAns("");
        pb[sel].b.classList.remove("shake");
        void pb[sel].b.offsetWidth;
        pb[sel].b.classList.add("shake");
        return;
      }
      msg("", "");
      FX.chime();
      pick[sel] = k;
      sel = pick.indexOf(-1);
      paint();
    };
    chips.appendChild(b);
    return b;
  });
  function paint() {
    pb.forEach((p, i) => {
      p.b.classList.toggle("sel", i === sel);
      p.tag.textContent = pick[i] >= 0 ? years[pick[i]].trim() : "";
      p.b.classList.toggle("done", pick[i] >= 0);
    });
    yb.forEach((b, k) => b.classList.toggle("used", pick.indexOf(k) >= 0));
    setAns(pick.indexOf(-1) < 0 ? pick.map((k) => k + 1).join("") : "");
  }
  sel = 0;
  box.append(photos, chips);
  paint();
}

function wChoice(arg) {
  const box = $("widget");
  box.className = "widget w-video";
  const list = el("div", "vopts");
  const bs = arg.split("|").map((t, i) => {
    const b = el("button", "vopt", t.trim());
    b.type = "button";
    b.onclick = () => {
      FX.click();
      bs.forEach((x, k) => x.classList.toggle("sel", k === i));
      setAns(String(i + 1));
    };
    list.appendChild(b);
    return b;
  });
  box.append(list);
  setAns("");
}

function wVideo(arg) {
  const [file, opts] = arg.split(";");
  const box = $("widget");
  box.className = "widget w-video";
  const v = document.createElement("video");
  v.src = "media/" + file.trim();
  v.controls = true;
  v.playsInline = true;
  v.preload = "auto";
  const list = el("div", "vopts");
  const bs = opts.split(",").map((t, i) => {
    const b = el("button", "vopt", t.trim());
    b.type = "button";
    b.onclick = () => {
      FX.click();
      bs.forEach((x, k) => x.classList.toggle("sel", k === i));
      setAns(String(i + 1));
    };
    list.appendChild(b);
    return b;
  });
  box.append(v, list);
  setAns("");
}

function buildWidget(p) {
  const w = $("widget");
  closeZoom();
  w.textContent = "";
  w.className = "widget";
  $("answer").placeholder = "התשובה שלכם";
  $("answer").inputMode = "text";
  setAns("");
  const hideInput = ["סדר", "קוד", "צנצנות", "התאמה", "וידאו", "בחירה"].indexOf(p.kind) >= 0;
  $("answer").hidden = hideInput;
  let text = p.text;
  if (p.kind === "סדר") {
    const lines = p.text.split("\n");
    text = lines.filter((l) => !/^[א-ת]\.\s/.test(l)).join("\n").trim();
    wOrder(lines, p.arg);
  } else if (p.kind === "צופן") wCipher(p.arg);
  else if (p.kind === "קוד") wDial(Math.max(1, Math.min(6, Number(p.arg) || 2)));
  else if (p.kind === "צנצנות") wJars();
  else if (p.kind === "התאמה") wMatch(p.arg);
  else if (p.kind === "וידאו") wVideo(p.arg);
  else if (p.kind === "בחירה") wChoice(p.arg);
  else if (p.kind === "כד") wJugs(p.arg);
  return text;
}

function renderInv(list) {
  const got = (list || []).filter((c) => c.clue).map((c) => c.clue);
  const inv = $("inv");
  const had = inv.children.length ? inv.querySelectorAll(".got").length : 0;
  inv.textContent = "";
  for (let i = 0; i < 4; i++) {
    const sp = document.createElement("span");
    if (got[i]) {
      sp.className = "got" + (i >= had && had < got.length && inv.dataset.n !== String(got.length) ? " new" : "");
      sp.textContent = got[i];
    }
    inv.appendChild(sp);
  }
  inv.dataset.n = String(got.length);
}

function renderClues(list, target) {
  target.textContent = "";
  for (const c of list) {
    if (!c.clue) continue;
    const d = document.createElement("div");
    d.className = "tile";
    d.textContent = c.clue;
    target.appendChild(d);
  }
}

let gateRun = 0;
function openGate(kicker, letter, text, roomName) {
  const g = $("gate");
  const my = ++gateRun;
  $("gateSvg").innerHTML = FX.passage();
  $("gateK").textContent = kicker;
  $("gateN").textContent = roomName || "";
  $("gateL").textContent = letter || "";
  $("gateL").hidden = !letter;
  $("gateT").textContent = text || "";
  g.hidden = true;
  void g.offsetWidth;
  g.hidden = false;
  FX.rattle(0.25);
  setTimeout(() => { FX.clank && FX.clank(); FX.crash(0); }, 600);
  setTimeout(() => { FX.creak(); FX.rumble(1.2); }, 1250);
  setTimeout(() => { FX.chime(); FX.burst(110); }, 1900);
  setTimeout(() => { FX.boom(); }, 2800);
  setTimeout(() => { if (my === gateRun) g.hidden = true; }, 3900);
}
let cineOn = false;
function playCine(total, done) {
  if (cineOn) return;
  cineOn = true;
  const box = $("cine");
  const scn = $("cineScene");
  box.hidden = false;
  const slides = [
    [() => FX.mapIsrael(), "ארץ ישראל.", "היוונים שולטים בארץ, ובירושלים עומד מבצר שבו כלואים אלה שלא נכנעו.", "map"],
    [() => FX.mapJerusalem(), "ירושלים.", "בלב העיר, מעל הר הבית, מתנשא המבצר היווני: החקרא.", "map"],
    [() => FX.templeNight(), "ליל כ״ה בכסלו.", "היוונים נסוגו, אבל בית המקדש נשאר חשוך וטמא. כל השמנים בו טומאו."],
    [() => FX.fortress(), "מבצר החקרא.", "מעל המקדש עומד מבצר יווני. בעומק המבצר שמור פך אחד של שמן טהור, חתום בחותמו של כהן גדול."],
    [() => FX.scene(0), "אתם בפנים.", total + " דלתות נעולות בדרך אל הפך. עם עלות השחר יתחלף המשמר, והזמן קצר."]
  ];
  let i = 0, timer = null, finished = false;
  function end() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    box.hidden = true;
    cineOn = false;
    FX.gong();
    done();
  }
  function next() {
    if (finished) return;
    if (i >= slides.length) { scn.firstChild.classList.add("open"); FX.chime(); timer = setTimeout(end, 1500); return; }
    const sl = slides[i++];
    scn.classList.remove("zoom", "mapz");
    scn.classList.toggle("full", i < slides.length);
    scn.innerHTML = sl[0]();
    void scn.offsetWidth;
    scn.classList.add(sl[3] === "map" ? "mapz" : "zoom");
    $("capH").textContent = sl[1];
    $("capP").textContent = "";
    const cap = box.querySelector(".ccap");
    cap.classList.remove("in");
    void cap.offsetWidth;
    cap.classList.add("in");
    if (i === 1) FX.creak(); else FX.tick();
    let k = 0;
    (function type() {
      k++;
      $("capP").textContent = sl[2].slice(0, k);
      if (k < sl[2].length && !finished) setTimeout(type, 26);
    })();
    timer = setTimeout(next, 4800);
  }
  $("cineSkip").onclick = end;
  next();
}
function showGate(prevStep, s) {
  const c = (s.clues || []).find((x) => x.step === prevStep);
  const nr = roomOf(s);
  openGate("דלת " + prevStep + " נפתחה", c && c.clue, c && c.clue ? "האות שנאספה. שמרו אותה למנעול האחרון" : "ממשיכים לחדר הבא", nr[0]);
}

function resetStep() {
  $("answer").value = "";
  msg("", "");
  $("lock").classList.remove("open");
  waitUntil = 0;
  tickWait();
}

let finIv = null;
function finaleSeq() {
  const scn = $("doneScene");
  scn.innerHTML = FX.scene(4);
  $("doneHead").classList.add("hid");
  $("doneRest").classList.add("hid");
  $("doneMen").innerHTML = FX.menorah(0, {});
  setTimeout(() => { scn.firstChild.classList.add("open"); FX.gong(); FX.burst(160); }, 700);
  setTimeout(() => { $("doneHead").classList.remove("hid"); }, 1700);
  for (let i = 1; i <= 9; i++) {
    setTimeout(() => {
      $("doneMen").innerHTML = FX.menorah(i, { fresh: FX.order[i - 1] });
      FX.tone(392 * Math.pow(1.122, i), 0.5, "sine", 0.07);
      FX.burst(20);
    }, 2000 + i * 420);
  }
  setTimeout(() => {
    $("done").classList.add("fin");
    $("doneRest").classList.remove("hid");
    FX.fanfare();
    FX.burst(300);
    let n = 0;
    clearInterval(finIv);
    finIv = setInterval(() => { FX.burst(90 + Math.round(Math.random() * 90)); if (n++ % 3 === 0) FX.tone(660 + Math.random() * 500, 0.3, "sine", 0.05); if ($("done").hidden) clearInterval(finIv); }, 1500);
  }, 2000 + 10 * 420);
}

function renderDone(s) {
  if (!doneShown) {
    doneShown = true;
    if (sawPlaying) {
      finaleSeq();
    } else {
      $("doneScene").innerHTML = FX.scene(4);
      $("doneScene").firstChild.classList.add("open");
      $("doneMen").innerHTML = FX.menorah(9, {});
      $("doneHead").classList.remove("hid");
      $("doneRest").classList.remove("hid");
      $("done").classList.add("fin");
    }
  }
  const dc = $("doneClues");
  if (!dc.children.length) {
    "חותם".split("").forEach((ch, i) => {
      const d = document.createElement("div");
      d.className = "tile";
      d.textContent = ch;
      d.style.animationDelay = (sawPlaying ? 3.6 + i * 0.35 : i * 0.1) + "s";
      dc.appendChild(d);
    });
  }
  const rows = s.board || [];
  FX.podium($("podium"), rows.slice(0, 3));
  const body = $("board");
  body.textContent = "";
  rows.forEach((row, i) => {
    const tr = document.createElement("tr");
    if (row.team === s.team) tr.className = "me";
    [[i + 1, "r"], [row.team, ""], [row.score, "n"]].forEach(([v, c]) => {
      const td = document.createElement("td");
      td.textContent = v;
      if (c) td.className = c;
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
}

function render(s) {
  state = s;
  $("team").textContent = s.team;
  $("waitteam").textContent = s.team;
  setScore(s.score);

  if (s.status === "waiting") {
    prevStatus = "waiting";
    if (!$("waitScene").firstChild) $("waitScene").innerHTML = FX.scene(0);
    $("waitMen").innerHTML = FX.menorah(1, {});
    typeStory(s.story || "");
    show("wait");
    return;
  }
  if (s.status === "finished") {
    renderDone(s);
    show("done");
    return;
  }

  show("play");
  sawPlaying = true;
  if (prevStatus === "waiting") playCine(s.total_steps, () => {});
  prevStatus = "playing";
  totalSec = s.seconds_total || 300;
  endAt = Date.now() + s.seconds_left * 1000;
  if (lastStep !== s.step) {
    const prev = lastStep;
    lastStep = s.step;
    resetStep();
    if (prev > 0 && s.step > prev) showGate(prev, s);
  }

  const lit = s.solved ? s.step : s.step - 1;
  if (lit !== lastLit) {
    const sc = scaled(lit, s.total_steps);
    const inc = lastLit >= 0 && lit > lastLit;
    lastLit = lit;
    $("menwrap").innerHTML = FX.menorah(sc, { fresh: inc ? FX.order[sc - 1] : -1 });
  }

  setScene(s);
  paintPenalty();
  document.documentElement.style.setProperty("--s", String(Math.min(1, ((s.solved ? s.step : s.step - 1)) / Math.max(1, s.total_steps))));
  $("lockno").textContent = "מנעול " + s.step + " מתוך " + s.total_steps;
  const pq = parseQ(s.question);
  if (qStep !== s.step) {
    qStep = s.step;
    const qt = buildWidget(pq);
    $("question").textContent = "";
    if (document.body.classList.contains("entering")) pendingQ = qt;
    else typeInto($("question"), qt);
  }
  $("solvedbox").hidden = !s.solved;
  $("answerrow").hidden = s.solved;
  if (s.solved) $("lock").classList.add("open");

  $("hint1text").innerHTML = "";
  $("hint2text").innerHTML = "";
  for (const [n, txt] of [[1, s.hint1], [2, s.hint2]]) {
    const el = $("hint" + n + "text");
    el.hidden = !txt;
    if (txt) {
      const b = document.createElement("b");
      b.textContent = "שמש לוחש: ";
      const tbl = txt.indexOf("[טבלה]") === 0;
      el.append(b, document.createTextNode(tbl ? txt.slice(6).trim() : txt));
      if (tbl) el.appendChild(atbashTable());
    }
  }
  const b1 = $("hint1btn");
  const b2 = $("hint2btn");
  b1.hidden = s.solved || !!s.hint1;
  b2.hidden = s.solved || !!s.hint2;
  b1.textContent = s.hint1_free ? "💡 רמז ראשון (חינם, בדקה האחרונה!)" : "💡 רמז ראשון (פחות 20)";
  b2.textContent = "🔮 רמז שני (פחות 30)";

  renderInv(s.clues);
}

async function poll() {
  if (!gameId || polling) return;
  polling = true;
  const { data, error } = await sb.rpc("escape_get_state", { p_game: gameId });
  polling = false;
  if (error) {
    if ((error.message || "").includes("bad_game")) {
      try { localStorage.removeItem("escape_game"); } catch (e) {}
      gameId = null;
      showJoin();
    } else {
      $("conn").hidden = false;
    }
    return;
  }
  $("conn").hidden = true;
  render(data);
}

function paintWaitClock(left) {
  const row = $("answerrow");
  let c = $("waitclock");
  if (left <= 0) { if (c) c.remove(); return; }
  if (!c) {
    c = el("div", "waitclock");
    c.id = "waitclock";
    c.append(el("span", "", "⏳ ממתינים אחרי טעות"), el("b", ""), el("span", "", "שניות"));
    row.appendChild(c);
  }
  c.querySelector("b").textContent = String(left);
}
function tickWait() {
  const b = $("send");
  const left = Math.ceil((waitUntil - Date.now()) / 1000);
  paintWaitClock(left);
  if (left > 0) {
    b.disabled = true;
    b.textContent = "המתינו " + left;
    setTimeout(tickWait, 250);
  } else {
    b.disabled = false;
    b.textContent = "פתיחת המנעול";
  }
}
function startWait(sec) {
  waitUntil = Date.now() + sec * 1000;
  tickWait();
}

function popPoints(n) {
  const p = document.createElement("div");
  p.className = "pts";
  p.textContent = "+" + n;
  $("card").appendChild(p);
  setTimeout(() => p.remove(), 1500);
}

async function submit() {
  if (sending || waitUntil > Date.now()) return;
  const val = $("answer").value.trim();
  if (!val) { msg("רגע!", "bad", "השלימו את התשובה קודם"); return; }
  sending = true;
  const { data, error } = await sb.rpc("escape_check_answer", { p_game: gameId, p_answer: val });
  sending = false;
  if (error) { msg("אופס!", "bad", errText(error)); return; }
  switch (data.result) {
    case "correct":
      msg(RIGHT_LINES[Math.floor(Math.random() * RIGHT_LINES.length)], "good", "קיבלתם " + data.points + " נקודות");
      $("answer").value = "";
      $("lock").classList.add("open");
      $("scenebox").firstChild.classList.add("open");
      popPoints(data.points);
      FX.chime();
      FX.burst(160);
      FX.jingle(0.1);
      flash("gold");
      spray($("msg"), ["✨", "🕯️", "🔥", "⭐", "💛"], 26, 1.5);
      {
        const app = document.querySelector(".app");
        app.classList.remove("cheer");
        void app.offsetWidth;
        app.classList.add("cheer");
        setTimeout(() => app.classList.remove("cheer"), 800);
      }
      break;
    case "wrong": {
      msg(WRONG_LINES[Math.floor(Math.random() * WRONG_LINES.length)], "bad", "פחות 10 נקודות, ועוד 5 שניות המתנה");
      const sb2 = $("scenebox");
      sb2.classList.remove("flash");
      void sb2.offsetWidth;
      sb2.classList.add("flash");
      FX.wrong();
      const card = $("card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
      flash("red");
      FX.crash(0.02);
      spray($("msg"), ["💥", "✖", "🔥", "💨", "⚡"], 18, 1.3);
      {
        const app = document.querySelector(".app");
        app.classList.remove("quake");
        void app.offsetWidth;
        app.classList.add("quake");
        setTimeout(() => app.classList.remove("quake"), 900);
        const lk = $("lock");
        lk.classList.remove("jam");
        void lk.offsetWidth;
        lk.classList.add("jam");
        const an = $("answer");
        an.classList.remove("shake");
        void an.offsetWidth;
        an.classList.add("shake");
      }
      addPenalty(10);
      startWait(5);
      break;
    }
    case "wait":
      msg("לאט לאט!", "bad", "המתינו עוד " + data.wait_seconds + " שניות");
      startWait(data.wait_seconds);
      break;
    case "time_up": msg("הזמן נגמר!", "bad", "הנרות כבו בחדר הזה"); break;
    case "already_solved": msg("כבר פתרתם", "good", "ממתינים לשאר הזוגות"); break;
    case "not_started": msg("רגע...", "bad", "המשחק עוד לא התחיל"); break;
  }
  await poll();
}

async function getHint(n) {
  if (!state) return;
  const free = n === 1 && state.hint1_free;
  const cost = n === 1 ? 20 : 30;
  if (!free) {
    const ok = await ask({
      icon: n === 1 ? "🕯️" : "🔮",
      title: n === 1 ? "שמש רוצה ללחוש לכם רמז" : "הרמז השני, הגדול",
      text: "רמז עוזר, אבל הוא יורד מהניקוד של החדר הזה. בטוחים?",
      cost: "פחות " + cost + " נקודות",
      yes: "כן, תלחש לי",
      no: "לא, נסתדר לבד"
    });
    if (!ok) return;
  }
  const { error } = await sb.rpc("escape_get_hint", { p_game: gameId, p_n: n });
  if (error) { msg("אופס!", "bad", errText(error)); return; }
  FX.creak();
  FX.chime();
  flash("gold");
  if (!free) addPenalty(cost);
  await poll();
  spray($("hint" + n + "text"), ["🕯️", "✨", "💡", "🔥"], 16, 1.1);
}

async function join() {
  const code = $("code").value.trim();
  const team = $("teamname").value.trim();
  const m = $("joinmsg");
  m.textContent = "";
  if (!code || !team) { m.textContent = "מלאו קוד ושם זוג"; return; }
  const { data, error } = await sb.rpc("escape_join", { p_code: code, p_team: team });
  if (error) { m.textContent = errText(error); return; }
  gameId = data;
  try { localStorage.setItem("escape_game", gameId); } catch (e) {}
  lastStep = -1;
  lastLit = -1;
  await poll();
}

function showJoin() {
  $("joinMen").innerHTML = FX.menorah(1, {});
  show("join");
}

function leave() {
  try { localStorage.removeItem("escape_game"); } catch (e) {}
  gameId = null;
  state = null;
  lastStep = -1;
  lastLit = -1;
  storyState = 0;
  doneShown = false;
  prevStatus = null;
  sceneStep = -1;
  $("doneClues").textContent = "";
  qStep = -1;
  sawPlaying = false;
  showJoin();
}
document.querySelectorAll(".leave").forEach((b) => { b.onclick = leave; });
$("leavePlay").onclick = async () => {
  const ok = await ask({ icon: "🚪", title: "לצאת מהחדר?", text: "אפשר להיכנס שוב עם הקוד ושם הזוג. הזמן ממשיך לרוץ.", yes: "כן, לצאת", no: "נשארים" });
  if (ok) leave();
};
function welcomeTune() {
  const notes = [392, 440, 523, 587, 659, 587, 659, 784];
  notes.forEach((f, i) => {
    const last = i === notes.length - 1;
    FX.tone(f, last ? 1.4 : 0.4, "triangle", 0.12, i * 0.28);
  });
}
// browsers block audio until the first user gesture, so play on the first click or key press
let welcomed = false;
function welcomeOnce() {
  if (welcomed) return;
  welcomed = true;
  welcomeTune();
}
document.addEventListener("pointerdown", welcomeOnce, true);
document.addEventListener("keydown", welcomeOnce, true);
$("joinbtn").onclick = () => { join(); };
$("teamname").addEventListener("keydown", (e) => { if (e.key === "Enter") join(); });
$("send").onclick = () => { FX.click(); submit(); };
$("answer").addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
$("hint1btn").onclick = () => getHint(1);
$("hint2btn").onclick = () => getHint(2);

let armedStep = -1;
function timeUpScene() {
  closeZoom();
  const z = el("div", "timeup");
  z.append(el("div", "tu-ico", "🕯️💨"), el("h1", "", "הזמן אזל!"), el("p", "", "הנר כבה, צעדי המשמר מתקרבים, והדלת נטרקה"));
  document.body.appendChild(z);
  FX.crash(0.2);
  FX.boom();
  setTimeout(() => FX.thunder(), 500);
  setTimeout(() => FX.steps(), 1300);
  setTimeout(() => z.remove(), 4500);
}

setInterval(() => {
  if (state && state.status === "playing") {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    $("timer").textContent = fmt(left);
    $("arc").style.strokeDashoffset = (CIRC * (1 - left / Math.max(1, totalSec))).toFixed(1);
    $("ringwrap").classList.toggle("low", left <= 60);
    $("dark").classList.toggle("danger", left <= 60 && left > 0);
    if (left <= 10 && left > 0 && left !== lastTick) { lastTick = left; FX.tick(); }
    // dramatic scene when the clock runs out on an unsolved room (only if we saw it running)
    if (left > 0) armedStep = state.step;
    else if (armedStep === state.step && !state.solved) { armedStep = -1; timeUpScene(); }
    const urgent = left <= 60;
    if (urgent !== ambUrgent || !ambOn) { ambUrgent = urgent; ambOn = true; FX.ambient(true, urgent); }
  }
}, 250);
setInterval(poll, 3000);

const muteBtn = $("mute");
function paintMute() { muteBtn.textContent = FX.sound ? "🔊" : "🔇"; }
muteBtn.onclick = () => {
  FX.sound = !FX.sound;
  try { localStorage.setItem("escape_sound", FX.sound ? "1" : "0"); } catch (e) {}
  paintMute();
  if (!FX.sound) { ambOn = false; FX.ambient(false); } else FX.click();
};
paintMute();
document.querySelectorAll(".guide").forEach((g) => { g.innerHTML = FX.guide(); });
FX.embers();
if (gameId) poll(); else showJoin();

// shrink the game screen on computers so it fits without scrolling
function fitScreen() {
  const app = document.querySelector(".app");
  app.style.zoom = "";
  if (window.innerWidth < 960 || $("play").hidden) return;
  const need = app.getBoundingClientRect().bottom + window.scrollY + 4;
  if (need > window.innerHeight) app.style.zoom = String(Math.max(0.6, window.innerHeight / need).toFixed(3));
}
const fitObs = new ResizeObserver(() => requestAnimationFrame(fitScreen));
fitObs.observe($("play"));
window.addEventListener("resize", fitScreen);
