const CFG = window.ESCAPE_CONFIG;
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
const $ = (id) => document.getElementById(id);

let cred = null;
try { cred = JSON.parse(localStorage.getItem("escape_host") || "null"); } catch (e) {}
let st = null;
let endAt = 0;
let polling = false;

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
  }

  const body = $("teams");
  body.textContent = "";
  s.teams.forEach((t, i) => {
    const tr = document.createElement("tr");
    cell(tr, i + 1);
    cell(tr, t.team);
    if (s.status === "playing") cell(tr, t.solved ? "פתרו" : "עובדים", t.solved ? "ok" : "");
    else cell(tr, "");
    cell(tr, t.wrong || "");
    cell(tr, t.hints || "");
    cell(tr, t.score);
    body.appendChild(tr);
  });

  $("q").textContent = s.question || "";
  $("a").textContent = s.answer || "";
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
$("start").onclick = start;
$("skip").onclick = skip;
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
  }
}, 250);
setInterval(poll, 2000);

(async () => {
  if (cred) {
    const ok = await poll(true);
    if (ok) return;
  }
  show("setup");
  await loadThemes();
})();
