const CFG = window.ESCAPE_CONFIG;
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
const $ = (id) => document.getElementById(id);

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
let lastStep = -1;
let waitUntil = 0;
let polling = false;
let sending = false;

function show(id) {
  for (const x of ["join", "wait", "play", "done"]) $(x).hidden = x !== id;
}
function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function msg(text, cls) {
  const m = $("msg");
  m.textContent = text;
  m.className = "msg " + (cls || "");
}

function renderCandles(s) {
  const lit = s.status === "playing" ? (s.solved ? s.step : s.step - 1) : s.total_steps;
  const box = $("candles");
  box.textContent = "";
  for (let i = 0; i < s.total_steps; i++) {
    const c = document.createElement("div");
    c.className = "candle" + (i < lit ? " lit" : "");
    box.appendChild(c);
  }
}

function renderClues(list, target) {
  target.textContent = "";
  for (const c of list) {
    const d = document.createElement("div");
    d.className = "clue";
    d.textContent = c.clue;
    target.appendChild(d);
  }
}

function renderBoard(s) {
  const body = $("board");
  body.textContent = "";
  (s.board || []).forEach((row, i) => {
    const tr = document.createElement("tr");
    if (row.team === s.team) tr.className = "me";
    for (const v of [i + 1, row.team, row.score]) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
  renderClues(s.clues || [], $("cluesdone"));
}

function render(s) {
  state = s;
  $("team").textContent = s.team;
  $("waitteam").textContent = s.team;
  $("score").textContent = s.score;

  if (s.status === "waiting") {
    $("story").textContent = s.story || "";
    show("wait");
    return;
  }
  if (s.status === "finished") {
    renderBoard(s);
    show("done");
    return;
  }

  show("play");
  endAt = Date.now() + s.seconds_left * 1000;
  if (lastStep !== s.step) {
    lastStep = s.step;
    $("answer").value = "";
    msg("", "");
    waitUntil = 0;
    tickWait();
  }
  renderCandles(s);
  $("lockno").textContent = "מנעול " + s.step + " מתוך " + s.total_steps;
  $("question").textContent = s.question || "";
  $("solvedbox").hidden = !s.solved;
  $("answerrow").hidden = s.solved;

  $("hint1text").textContent = s.hint1 || "";
  $("hint1text").hidden = !s.hint1;
  $("hint2text").textContent = s.hint2 || "";
  $("hint2text").hidden = !s.hint2;

  const b1 = $("hint1btn");
  const b2 = $("hint2btn");
  b1.hidden = s.solved || !!s.hint1;
  b2.hidden = s.solved || !!s.hint2;
  b1.textContent = s.hint1_free ? "רמז ראשון (חינם, בדקה האחרונה)" : "רמז ראשון (פחות 20)";
  b2.textContent = "רמז שני (פחות 30)";

  const cl = s.clues || [];
  $("clueswrap").hidden = cl.length === 0;
  renderClues(cl, $("clues"));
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
      show("join");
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
      break;
    case "wrong": {
      msg("לא נכון. יורדות 10 נקודות מהחידה. ממתינים 5 שניות", "bad");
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
  await poll();
}

$("joinbtn").onclick = join;
$("teamname").addEventListener("keydown", (e) => { if (e.key === "Enter") join(); });
$("send").onclick = submit;
$("answer").addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
$("hint1btn").onclick = () => getHint(1);
$("hint2btn").onclick = () => getHint(2);

setInterval(() => {
  if (state && state.status === "playing") {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    $("timer").textContent = fmt(left);
    $("timer").classList.toggle("low", left <= 60);
  }
}, 250);
setInterval(poll, 3000);

if (gameId) poll(); else show("join");
