const CFG = window.ESCAPE_CONFIG;
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
const $ = (id) => document.getElementById(id);

let cred = null;
try { cred = JSON.parse(localStorage.getItem("escape_host") || "null"); } catch (e) {}
let st = null;
let endAt = 0;
let polling = false;
let totalSec = 300;
let lastStep = -1;
let lastStatus = "";
let lastMenKey = "";
let lastSolved = 0;
let sceneKey = "";

function show(id) {
  $("setup").hidden = id !== "setup";
  $("panel").hidden = id !== "panel";
}
function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function setupMsg(t) { $("setupmsg").textContent = t; }
function panelMsg(t) { $("panelmsg").textContent = t; }
function saveCred() {
  try { localStorage.setItem("escape_host", JSON.stringify(cred)); } catch (e) {}
}

async function loadThemes() {
  const { data, error } = await sb.rpc("escape_list_themes");
  const sel = $("theme");
  sel.textContent = "";
  if (error || !data || data.length === 0) {
    setupMsg("לא נמצאו נושאים. בדקו שסקריפט 3 רץ");
    return;
  }
  for (const t of data) {
    const o = document.createElement("option");
    o.value = t.id;
    o.textContent = t.name;
    sel.appendChild(o);
  }
}

async function create() {
  setupMsg("");
  const pin = $("pin").value.trim();
  if (pin.length < 4) { setupMsg("הסיסמה צריכה להיות באורך 4 תווים לפחות"); return; }
  const { data, error } = await sb.rpc("escape_create_event", {
    p_theme: Number($("theme").value), p_pin: pin
  });
  if (error) { setupMsg("לא הצלחנו ליצור ערב: " + error.message); return; }
  cred = { code: data, pin: pin };
  saveCred();
  await poll();
}

async function resume() {
  setupMsg("");
  cred = { code: $("rcode").value.trim(), pin: $("rpin").value.trim() };
  const ok = await poll(true);
  if (ok) saveCred(); else { cred = null; setupMsg("קוד או סיסמה לא נכונים"); }
}

function cell(tr, text, cls) {
  const td = document.createElement("td");
  td.textContent = text;
  if (cls) td.className = cls;
  tr.appendChild(td);
}

function render(s) {
  st = s;
  show("panel");
  endAt = Date.now() + s.seconds_left * 1000;
  totalSec = s.seconds_total || 300;
  $("code").textContent = s.code;
  $("link").textContent = new URL("play.html", location.href).href;
  $("status").textContent =
    s.status === "waiting" ? "ממתינים להתחלה" :
    s.status === "finished" ? "הערב הסתיים" : "משחקים";
  $("lockno").textContent = s.status === "playing" ? "חידה " + s.step + " מתוך " + s.total_steps : "";
  $("count").textContent = s.teams.length;
  $("start").hidden = s.status !== "waiting";
  $("skip").hidden = s.status !== "playing";
  if (s.status !== "playing") {
    $("timer").textContent = "--:--";
    $("timer").classList.remove("low");
    $("barfill").style.transform = "scaleX(0)";
  }

  const body = $("teams");
  body.textContent = "";
  s.teams.slice().sort((a, b) => b.score - a.score).forEach((t, i) => {
    const tr = document.createElement("tr");
    cell(tr, i + 1, "r");
    cell(tr, t.team);
    if (s.status === "playing") cell(tr, t.solved ? "פתרו" : "עובדים", t.solved ? "ok" : "");
    else cell(tr, "");
    cell(tr, t.wrong || "", "n");
    cell(tr, t.hints || "", "n");
    cell(tr, t.score, "n");
    const tdx = document.createElement("td");
    const bx = document.createElement("button");
    bx.className = "x";
    bx.textContent = "הסרה";
    bx.onclick = () => removeTeam(t.team);
    tdx.appendChild(bx);
    tr.appendChild(tdx);
    body.appendChild(tr);
  });

  $("q").textContent = s.question || "";
  $("a").textContent = s.answer || "";

  const sk = s.status + ":" + s.step;
  if (sk !== sceneKey) {
    sceneKey = sk;
    $("sceneBox").innerHTML = FX.scene(s.status === "playing" ? FX.kindFor(s.step, s.total_steps) : 0, s.status === "playing" ? s.step - 1 : 0);
  }
  const allDone = s.status === "finished" ||
    (s.status === "playing" && s.teams.length > 0 && s.teams.every((t) => t.solved));
  $("sceneBox").firstChild.classList.toggle("open", allDone);

  $("dot").classList.toggle("done", s.status !== "playing");
  const lit = s.status === "waiting" ? 1 :
    s.status === "finished" ? 9 :
    Math.round(((s.step - 1) / Math.max(1, s.total_steps)) * 9) + 1;
  const key = s.status + ":" + lit;
  if (key !== lastMenKey) {
    lastMenKey = key;
    $("menwrap").innerHTML = FX.menorah(lit, {});
  }
  if (s.status === "playing" && lastStep !== s.step) {
    if (lastStep > 0) {
      FX.gong();
      openGate("המנעול נפתח", String(s.step), "חדר " + s.step + " מתוך " + s.total_steps);
    }
    lastStep = s.step;
    lastSolved = 0;
  }
  if (s.status === "playing") {
    const n = s.teams.filter((t) => t.solved).length;
    if (n > lastSolved) FX.chime();
    lastSolved = n;
  }
  if (s.status === "finished" && lastStatus !== "finished") {
    FX.fanfare();
    FX.burst(260);
    setTimeout(() => FX.burst(200), 1000);
    let n = 0;
    const iv = setInterval(() => { FX.burst(120); if (++n >= 8) clearInterval(iv); }, 1800);
  }
  lastStatus = s.status;
  const rows = s.teams.slice().sort((a, b) => b.score - a.score);
  $("podiumWrap").hidden = s.status !== "finished";
  if (s.status === "finished") FX.podium($("podium"), rows.slice(0, 3));
}

async function poll(returnOk) {
  if (!cred || polling) return false;
  polling = true;
  const { data, error } = await sb.rpc("escape_host_state", {
    p_code: cred.code, p_pin: cred.pin
  });
  polling = false;
  if (error) {
    if ((error.message || "").includes("bad_host")) {
      cred = null;
      try { localStorage.removeItem("escape_host"); } catch (e) {}
      show("setup");
    } else if (!returnOk) {
      panelMsg("אין חיבור לשרת, מנסים שוב...");
    }
    return false;
  }
  panelMsg("");
  render(data);
  return true;
}

function openGate(kicker, big, text) {
  const g = $("gate");
  $("gateK").textContent = kicker;
  $("gateL").textContent = big;
  $("gateT").textContent = text;
  g.hidden = true;
  void g.offsetWidth;
  g.hidden = false;
  FX.creak();
  setTimeout(() => FX.burst(80), 900);
  setTimeout(() => { g.hidden = true; }, 2850);
}

function countdown(done) {
  const box = $("cd");
  box.hidden = false;
  $("cdt").textContent = "הדלתות ננעלות...";
  const seq = ["3", "2", "1", "לך!"];
  let i = 0;
  (function next() {
    if (i >= seq.length) { box.hidden = true; done(); return; }
    const n = $("cdn");
    n.textContent = seq[i];
    n.style.animation = "none";
    void n.offsetWidth;
    n.style.animation = "";
    if (i < 3) FX.tick(); else FX.gong();
    i++;
    setTimeout(next, i === 4 ? 900 : 1000);
  })();
}

async function removeTeam(name) {
  if (!window.confirm("להסיר את הזוג \"" + name + "\" מהערב?")) return;
  const { error } = await sb.rpc("escape_remove_team", { p_code: cred.code, p_pin: cred.pin, p_team: name });
  if (error) {
    panelMsg((error.message || "").includes("escape_remove_team") || error.code === "PGRST202"
      ? "חסרה הפונקציה escape_remove_team בשרת. הריצו את הסקריפט שנשלח"
      : "שגיאה בהסרה: " + error.message);
    return;
  }
  await poll();
}

async function start() {
  const { error } = await sb.rpc("escape_start", { p_code: cred.code, p_pin: cred.pin });
  if (error) panelMsg("לא ניתן להתחיל: " + error.message);
  await poll();
}
async function skip() {
  if (!window.confirm("לדלג לחידה הבאה?")) return;
  const { error } = await sb.rpc("escape_skip", { p_code: cred.code, p_pin: cred.pin });
  if (error) panelMsg("שגיאה: " + error.message);
  await poll();
}

$("create").onclick = create;
$("resume").onclick = resume;
$("start").onclick = () => { countdown(start); };
$("skip").onclick = skip;
$("newev").onclick = async () => {
  if (!window.confirm("לצאת מהערב הנוכחי וליצור ערב חדש?")) return;
  cred = null;
  try { localStorage.removeItem("escape_host"); } catch (e) {}
  st = null;
  show("setup");
  await loadThemes();
};
$("snd").onclick = () => {
  FX.sound = !FX.sound;
  $("snd").textContent = FX.sound ? "צלילים: פעילים" : "צלילים: כבויים";
  if (FX.sound) FX.chime();
};
$("toggleqa").onclick = () => {
  const qa = $("qa");
  qa.hidden = !qa.hidden;
  $("toggleqa").textContent = qa.hidden ? "הצג חידה ותשובה (למנחה)" : "הסתר חידה ותשובה";
};

setInterval(() => {
  if (st && st.status === "playing") {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    $("timer").textContent = fmt(left);
    $("timer").classList.toggle("low", left <= 60);
    $("barfill").style.transform = "scaleX(" + (left / Math.max(1, totalSec)).toFixed(3) + ")";
  }
}, 250);
setInterval(poll, 2000);

FX.embers();
$("setupMen").innerHTML = FX.menorah(1, {});
(async () => {
  if (cred) {
    const ok = await poll(true);
    if (ok) return;
  }
  show("setup");
  await loadThemes();
})();
