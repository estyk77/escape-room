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
let padMode = "";
let sawPlaying = false;

function show(id) {
  for (const x of ["join", "wait", "play", "done"]) $(x).hidden = x !== id;
  $("dark").hidden = !(id === "play" || id === "wait");
}
document.addEventListener("pointermove", (e) => {
  const d = $("dark");
  d.style.setProperty("--x", e.clientX + "px");
  d.style.setProperty("--y", e.clientY + "px");
});
function setScene(s) {
  if (sceneStep !== s.step) {
    sceneStep = s.step;
    $("scenebox").innerHTML = FX.scene(FX.kindFor(s.step, s.total_steps));
  }
  $("scenebox").firstChild.classList.toggle("open", !!s.solved);
}
function fmt(sec) {
  return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}
function msg(text, cls) {
  const m = $("msg");
  m.textContent = text;
  m.className = "msg " + (cls || "");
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

const HEB = ["קראטוןםפש", "דגכעיחלךף", "זסבהנמצתץ"];
function parseQ(q) {
  const m = /^\s*\[(מספר|מילה)\]\s*/.exec(q || "");
  return { mode: m ? (m[1] === "מספר" ? "num" : "word") : "text", text: m ? q.slice(m[0].length) : (q || "") };
}
function pressKey(ch) {
  const a = $("answer");
  if (ch === "DEL") a.value = a.value.slice(0, -1);
  else if (a.value.length < 30) a.value += ch;
  FX.click();
}
function buildPad(mode) {
  if (padMode === mode) return;
  padMode = mode;
  const pad = $("pad");
  pad.textContent = "";
  pad.hidden = mode === "text";
  pad.className = "pad " + mode;
  $("answer").inputMode = mode === "text" ? "text" : "none";
  $("answer").placeholder = mode === "num" ? "המספר" : "התשובה שלכם";
  if (mode === "text") return;
  const keys = mode === "num"
    ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "DEL", "0"]
    : HEB.join("").split("").concat([" ", "DEL"]);
  for (const k of keys) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "key" + (k === "DEL" ? " del" : "") + (k === " " ? " sp" : "");
    b.textContent = k === "DEL" ? "⌫" : k === " " ? "רווח" : k;
    b.onclick = () => pressKey(k);
    pad.appendChild(b);
  }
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

function openGate(kicker, letter, text) {
  const g = $("gate");
  $("gateK").textContent = kicker;
  $("gateL").textContent = letter || "";
  $("gateL").hidden = !letter;
  $("gateT").textContent = text || "";
  g.hidden = true;
  void g.offsetWidth;
  g.hidden = false;
  FX.creak();
  setTimeout(() => FX.burst(90), 900);
  setTimeout(() => { g.hidden = true; }, 2850);
}
let cineOn = false;
function playCine(total, done) {
  if (cineOn) return;
  cineOn = true;
  const box = $("cine");
  const scn = $("cineScene");
  scn.innerHTML = FX.scene(0);
  box.hidden = false;
  scn.classList.remove("zoom");
  void scn.offsetWidth;
  scn.classList.add("zoom");
  const slides = [
    ["הלילה. בית המדרש.", "הנרות כבו. הדלתות נטרקו מאחוריכם."],
    ["פך השמן נעלם.", "מישהו הניח אותו במקום נעול, וחתם עליו."],
    [total + " מנעולים. זמן קצר.", "פצחו את החידות, אספו את האותיות, והחזירו את האור."]
  ];
  let i = 0, timer = null, finished = false;
  function end() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    clearTimeout(qTimer);
    box.hidden = true;
    cineOn = false;
    FX.gong();
    done();
  }
  function next() {
    if (finished) return;
    if (i >= slides.length) { scn.firstChild.classList.add("open"); FX.chime(); timer = setTimeout(end, 1300); return; }
    const s = slides[i++];
    $("capH").textContent = s[0];
    $("capP").textContent = "";
    const cap = box.querySelector(".ccap");
    cap.classList.remove("in");
    void cap.offsetWidth;
    cap.classList.add("in");
    if (i === 1) FX.creak(); else FX.tick();
    let k = 0;
    (function type() {
      k++;
      $("capP").textContent = s[1].slice(0, k);
      if (k < s[1].length && !finished) setTimeout(type, 28);
    })();
    timer = setTimeout(next, 3600);
  }
  $("cineSkip").onclick = end;
  next();
}
function showGate(prevStep, s) {
  const c = (s.clues || []).find((x) => x.step === prevStep);
  openGate("המנעול נפתח", c && c.clue, c && c.clue ? "האות שנאספה. שמרו אותה למנעול האחרון" : "ממשיכים לחדר הבא");
}

function resetStep() {
  $("answer").value = "";
  msg("", "");
  $("lock").classList.remove("open");
  waitUntil = 0;
  tickWait();
}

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
  setTimeout(() => { $("doneRest").classList.remove("hid"); FX.fanfare(); FX.burst(260); }, 2000 + 10 * 420);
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
  document.documentElement.style.setProperty("--s", String(Math.min(1, ((s.solved ? s.step : s.step - 1)) / Math.max(1, s.total_steps))));
  $("lockno").textContent = "מנעול " + s.step + " מתוך " + s.total_steps;
  const pq = parseQ(s.question);
  buildPad("text");
  if (qStep !== s.step) {
    qStep = s.step;
    typeInto($("question"), pq.text);
  }
  $("answerrow").classList.toggle("tab", pq.mode !== "text");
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
      el.append(b, document.createTextNode(txt));
    }
  }
  const b1 = $("hint1btn");
  const b2 = $("hint2btn");
  b1.hidden = s.solved || !!s.hint1;
  b2.hidden = s.solved || !!s.hint2;
  b1.textContent = s.hint1_free ? "רמז ראשון (חינם, בדקה האחרונה)" : "רמז ראשון (פחות 20)";
  b2.textContent = "רמז שני (פחות 30)";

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

function tickWait() {
  const b = $("send");
  const left = Math.ceil((waitUntil - Date.now()) / 1000);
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
  if (!val) { msg("כתבו תשובה", "bad"); return; }
  sending = true;
  const { data, error } = await sb.rpc("escape_check_answer", { p_game: gameId, p_answer: val });
  sending = false;
  if (error) { msg(errText(error), "bad"); return; }
  switch (data.result) {
    case "correct":
      msg("נכון! קיבלתם " + data.points + " נקודות", "good");
      $("answer").value = "";
      $("lock").classList.add("open");
      $("scenebox").firstChild.classList.add("open");
      popPoints(data.points);
      FX.chime();
      FX.burst(120);
      break;
    case "wrong": {
      msg("לא נכון. יורדות 10 נקודות מהחידה. ממתינים 5 שניות", "bad");
      FX.wrong();
      const card = $("card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
      startWait(5);
      break;
    }
    case "wait":
      msg("המתינו עוד " + data.wait_seconds + " שניות", "bad");
      startWait(data.wait_seconds);
      break;
    case "time_up": msg("הזמן לחידה נגמר", "bad"); break;
    case "already_solved": msg("כבר פתרתם את החידה", "bad"); break;
    case "not_started": msg("המשחק עוד לא התחיל", "bad"); break;
  }
  await poll();
}

async function getHint(n) {
  if (!state) return;
  const free = n === 1 && state.hint1_free;
  const cost = n === 1 ? 20 : 30;
  if (!free && !window.confirm("לפתוח רמז? יורדות " + cost + " נקודות מהחידה")) return;
  const { error } = await sb.rpc("escape_get_hint", { p_game: gameId, p_n: n });
  if (error) { msg(errText(error), "bad"); return; }
  await poll();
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
  padMode = "";
  showJoin();
}
document.querySelectorAll(".leave").forEach((b) => { b.onclick = leave; });
$("leavePlay").onclick = () => { if (window.confirm("לצאת מהמשחק? אפשר להיכנס שוב עם הקוד ושם הזוג")) leave(); };
$("joinbtn").onclick = () => { FX.click(); join(); };
$("teamname").addEventListener("keydown", (e) => { if (e.key === "Enter") join(); });
$("send").onclick = () => { FX.click(); submit(); };
$("answer").addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
$("hint1btn").onclick = () => getHint(1);
$("hint2btn").onclick = () => getHint(2);

setInterval(() => {
  if (state && state.status === "playing") {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    $("timer").textContent = fmt(left);
    $("arc").style.strokeDashoffset = (CIRC * (1 - left / Math.max(1, totalSec))).toFixed(1);
    $("ringwrap").classList.toggle("low", left <= 60);
    $("dark").classList.toggle("danger", left <= 60 && left > 0);
    if (left <= 10 && left > 0 && left !== lastTick) { lastTick = left; FX.tick(); }
  }
}, 250);
setInterval(poll, 3000);

const muteBtn = $("mute");
function paintMute() { muteBtn.textContent = FX.sound ? "🔊" : "🔇"; }
muteBtn.onclick = () => {
  FX.sound = !FX.sound;
  try { localStorage.setItem("escape_sound", FX.sound ? "1" : "0"); } catch (e) {}
  paintMute();
  if (FX.sound) FX.click();
};
paintMute();
document.querySelectorAll(".guide").forEach((g) => { g.innerHTML = FX.guide(); });
FX.embers();
if (gameId) poll(); else showJoin();
