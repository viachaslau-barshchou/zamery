const METRICS = [
  { id: "neck", label: "Шея" },
  { id: "shoulders", label: "Плечи" },
  { id: "chest", label: "Грудь" },
  { id: "bicepR", label: "Бицепс правый" },
  { id: "bicepL", label: "Бицепс левый" },
  { id: "forearmR", label: "Предплечье правое" },
  { id: "forearmL", label: "Предплечье левое" },
  { id: "waist", label: "Талия" },
  { id: "belly", label: "Живот" },
  { id: "glutes", label: "Ягодицы" },
  { id: "thighR", label: "Бедро правое" },
  { id: "thighL", label: "Бедро левое" },
  { id: "calfR", label: "Голень правая" },
  { id: "calfL", label: "Голень левая" },
  { id: "weight", label: "Вес", unit: "кг", color: "#1c1915" },
  { id: "fat", label: "Жир", unit: "%", color: "#8d3b2a" }
];
const COLORS = {
  neck: "#6b5b4b", shoulders: "#8d3b2a", chest: "#1d5a42",
  bicepR: "#2c4a6e", bicepL: "#5b6e8a", forearmR: "#8a5a2b", forearmL: "#b08968",
  waist: "#8d3b2a", belly: "#c46b4a", glutes: "#3d5c4a",
  thighR: "#2c4a6e", thighL: "#6a7f9a", calfR: "#6b5344", calfL: "#a08b78"
};
METRICS.forEach((metric) => {
  if (!metric.color) metric.color = COLORS[metric.id] || "#1c1915";
});
const GROUPS = [
  { title: "Шея, плечи, грудь", help: "Шея — нижняя треть. Плечи — обхват по самым широким точкам. Грудь — по соскам, лента сзади горизонтально.", ids: ["neck", "shoulders", "chest"] },
  { title: "Руки", help: "Бицепс и предплечье — самое широкое место, рука расслаблена.", ids: ["bicepR", "bicepL", "forearmR", "forearmL"] },
  { title: "Талия и живот", help: "Талия — самое узкое место. Живот — по пупку. Это разные обхваты.", ids: ["waist", "belly"] },
  { title: "Таз и ноги", help: "Ягодицы — по самым широким точкам. Бедро — верхняя треть. Голень — самое широкое место.", ids: ["glutes", "thighR", "thighL", "calfR", "calfL"] }
];
const POSES = [
  { id: "front", label: "Анфас" },
  { id: "side", label: "Профиль" },
  { id: "back", label: "Спина" },
  { id: "up", label: "Руки вверх" },
  { id: "other", label: "Другое" }
];
const KIND_LABEL = { measure: "Обмер", photo: "Фото", both: "Обмер и фото" };
const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

let state = { entries: [] };
let draft = null;
let dirty = false;
let session = null;
let authMode = "login";
let knownPaths = new Set();
let opening = null;
let revision = 0;
let saving = false;
let loading = false;
let loadFailed = false;
let signedAt = 0;
let appliedHash = location.hash || "#/";
let revertingHash = false;
let triedResign = false;
const PAGE_SIZE = 5;
const PHOTO_MAX_EDGE = 1400;
const PHOTO_MAX_BYTES = 180 * 1024;
const PHOTO_QUALITY = 0.82;
const PHOTO_MIN_QUALITY = 0.58;
const ui = { status: "", prefs: { goal_metric: "", goal_value: null, remind_weekday: null }, journalPage: null };
const WEEKDAYS = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
let comparePick = { left: "", right: "" };
const sb = window.supabase.createClient(window.ZAMERY_CONFIG.url, window.ZAMERY_CONFIG.key);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function parseNum(raw) {
  const t = String(raw ?? "").trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
function fmt(n) {
  if (n == null || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("ru-RU", { maximumFractionDigits: 1 });
}
function unitOf(id) {
  const metric = METRICS.find((m) => m.id === id);
  return metric && metric.unit ? metric.unit : "см";
}
function longDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return d + " " + MONTHS[m - 1] + " " + y;
}
function shortDate(iso) {
  const [, m, d] = iso.split("-");
  return d + "." + m;
}
function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function poseLabel(id) {
  const pose = POSES.find((p) => p.id === id);
  return pose ? pose.label : "Кадр";
}
function sorted() {
  return state.entries.slice().sort((a, b) => a.date.localeCompare(b.date));
}
function newest() {
  return state.entries.slice().sort((a, b) => b.date.localeCompare(a.date));
}
function entryByDate(date) {
  return state.entries.find((e) => e.date === date) || null;
}
function ensure(entry) {
  const values = entry.values && typeof entry.values === "object" ? entry.values : {};
  const clean = {};
  METRICS.forEach((metric) => {
    const n = Number(values[metric.id]);
    if (values[metric.id] != null && values[metric.id] !== "" && Number.isFinite(n)) clean[metric.id] = n;
  });
  entry.values = clean;
  entry.photos = Array.isArray(entry.photos) ? entry.photos : [];
  entry.note = entry.note || "";
  entry.kind = entry.kind || "measure";
}
function hasValues(values) {
  return METRICS.some((m) => values && values[m.id] != null);
}
function resolveKind(values, photos) {
  const valuesOn = hasValues(values);
  const photosOn = photos && photos.length > 0;
  if (valuesOn && photosOn) return "both";
  if (photosOn) return "photo";
  return "measure";
}
function previousValue(date, id, skipDate) {
  const list = sorted().filter((e) => e.date !== skipDate && e.date < date && e.values[id] != null);
  if (!list.length) return null;
  const last = list[list.length - 1];
  return { date: last.date, value: last.values[id] };
}
function photoSrc(photo) {
  return photo.url || photo.previewUrl || photo.dataUrl || "";
}
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
function cloneEntry(entry) {
  return {
    date: entry.date,
    kind: entry.kind,
    note: entry.note || "",
    values: Object.assign({}, entry.values || {}),
    photos: (entry.photos || []).map((photo) => Object.assign({}, photo))
  };
}
function snapshotState() {
  return { entries: state.entries.map(cloneEntry), knownPaths: new Set(knownPaths) };
}
function restoreState(snap) {
  state.entries = snap.entries;
  knownPaths = new Set(snap.knownPaths);
}
function releaseUnsavedPreviews() {
  if (!draft) return;
  const live = new Set();
  state.entries.forEach((entry) => (entry.photos || []).forEach((photo) => {
    if (photo.previewUrl) live.add(photo.previewUrl);
  }));
  draft.photos.forEach((photo) => {
    if (photo.previewUrl && !live.has(photo.previewUrl)) URL.revokeObjectURL(photo.previewUrl);
  });
}
function nextPose(photos) {
  const used = new Set(photos.map((p) => p.pose));
  const free = POSES.find((p) => !used.has(p.id));
  return free ? free.id : "other";
}

function authError(error) {
  const text = (error && error.message) || "";
  if (/invalid login/i.test(text)) return "Неверная почта или пароль";
  if (/already registered/i.test(text)) return "Такой аккаунт уже есть. Войдите.";
  if (/at least 6/i.test(text)) return "Пароль должен быть не короче 6 символов";
  if (/email/i.test(text) && /invalid/i.test(text)) return "Почта выглядит неверной";
  return "Не получилось войти. Проверьте почту и пароль.";
}
function dataUrlToBlob(dataUrl) {
  const body = String(dataUrl).split(",")[1] || "";
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: "image/jpeg" });
}
function ownPath(photo) {
  const prefix = session.user.id + "/";
  if (photo.path && photo.path.startsWith(prefix) && !photo.path.slice(prefix.length).includes("/")) return photo.path;
  return prefix + photo.id + ".jpg";
}
function storedPhoto(photo) {
  return { id: photo.id, pose: photo.pose, name: photo.name || "", path: photo.path };
}
async function signPhotos(entries) {
  const photos = [];
  entries.forEach((entry) => (entry.photos || []).forEach((photo) => {
    if (photo.path) photos.push(photo);
  }));
  if (!photos.length) {
    signedAt = Date.now();
    return;
  }
  const chunkSize = 50;
  for (let i = 0; i < photos.length; i += chunkSize) {
    const chunk = photos.slice(i, i + chunkSize);
    const { data, error } = await sb.storage.from("photos").createSignedUrls(chunk.map((photo) => photo.path), 60 * 60 * 12);
    if (error) throw error;
    (data || []).forEach((item, index) => {
      const url = item && (item.signedUrl || item.signedURL);
      if (url && chunk[index]) chunk[index].url = url;
    });
  }
  signedAt = Date.now();
}
async function ensureAccount() {
  const { data: account, error: accountError } = await sb.from("account").select("user_id").maybeSingle();
  if (accountError) throw accountError;
  if (account) return;
  const { error: readyError } = await sb.from("account").insert({ user_id: session.user.id });
  if (readyError && readyError.code !== "23505") throw readyError;
}
async function loadState() {
  const seen = revision;
  await ensureAccount();
  const { data, error } = await sb.from("entries").select("date,kind,note,values,photos").order("date");
  if (error) throw error;
  if (seen !== revision) {
    await loadPrefs();
    return false;
  }
  state = {
    entries: (data || []).map((row) => ({
      date: row.date,
      kind: row.kind,
      note: row.note || "",
      values: row.values || {},
      photos: Array.isArray(row.photos) ? row.photos : []
    }))
  };
  state.entries.forEach(ensure);
  knownPaths = new Set();
  state.entries.forEach((entry) => entry.photos.forEach((photo) => {
    if (photo.path) knownPaths.add(photo.path);
  }));
  await signPhotos(state.entries);
  const fresh = seen === revision;
  await loadPrefs();
  return fresh;
}
async function loadPrefs() {
  const { data, error } = await sb.from("account").select("goal_metric, goal_value, remind_weekday").maybeSingle();
  if (error) throw error;
  ui.prefs = {
    goal_metric: data && data.goal_metric || "",
    goal_value: data && data.goal_value != null ? Number(data.goal_value) : null,
    remind_weekday: data && data.remind_weekday != null ? Number(data.remind_weekday) : null
  };
}
async function savePrefs(patch) {
  const previous = {
    goal_metric: ui.prefs.goal_metric,
    goal_value: ui.prefs.goal_value,
    remind_weekday: ui.prefs.remind_weekday
  };
  ui.prefs = Object.assign({}, ui.prefs, patch);
  const { error } = await sb.from("account").update({
    goal_metric: ui.prefs.goal_metric || null,
    goal_value: ui.prefs.goal_value,
    remind_weekday: ui.prefs.remind_weekday
  }).eq("user_id", session.user.id);
  if (error) {
    ui.prefs = previous;
    throw error;
  }
}
function goalValue(metricId) {
  if (!ui.prefs || ui.prefs.goal_metric !== metricId || ui.prefs.goal_value == null) return null;
  const value = Number(ui.prefs.goal_value);
  return Number.isFinite(value) ? value : null;
}
function entryRow(entry) {
  return {
    user_id: session.user.id,
    date: entry.date,
    kind: entry.kind,
    note: entry.note || "",
    values: entry.values || {},
    photos: (entry.photos || []).filter((photo) => photo.path).map(storedPhoto)
  };
}
function photoBody(photo) {
  if (photo.blob) return photo.blob;
  if (photo.dataUrl) return dataUrlToBlob(photo.dataUrl);
  return null;
}
async function writeChange({ upsertEntries, deleteDates }) {
  const uploaded = [];
  let committed = false;
  revision += 1;
  try {
    for (const entry of upsertEntries || []) {
      for (const photo of entry.photos || []) {
        const body = photoBody(photo);
        if (!body) continue;
        photo.path = ownPath(photo);
        const { error } = await sb.storage.from("photos").upload(photo.path, body, {
          contentType: "image/jpeg",
          upsert: true
        });
        if (error) throw error;
        uploaded.push(photo.path);
        knownPaths.add(photo.path);
        delete photo.blob;
        delete photo.dataUrl;
      }
    }
    if (upsertEntries && upsertEntries.length) {
      const { error } = await sb.from("entries").upsert(upsertEntries.map(entryRow), { onConflict: "user_id,date" });
      if (error) throw error;
    }
    const removing = (deleteDates || []).filter((date) => !state.entries.some((entry) => entry.date === date));
    if (removing.length) {
      const { error } = await sb.from("entries").delete().in("date", removing);
      if (error) throw error;
    }
    committed = true;
    const live = new Set();
    state.entries.forEach((entry) => (entry.photos || []).forEach((photo) => {
      if (photo.path) live.add(photo.path);
    }));
    const stale = [...knownPaths].filter((path) => !live.has(path));
    if (stale.length) {
      const { error } = await sb.storage.from("photos").remove(stale);
      if (error) console.error(error);
      else knownPaths = live;
    } else {
      knownPaths = live;
    }
    try {
      await signPhotos(state.entries);
      state.entries.forEach((entry) => (entry.photos || []).forEach((photo) => {
        if (photo.previewUrl && photo.url) {
          URL.revokeObjectURL(photo.previewUrl);
          delete photo.previewUrl;
        }
      }));
    } catch (err) {
      console.error(err);
    }
    setStatus("Записано в журнал");
    return { ok: true, committed: true };
  } catch (err) {
    console.error(err);
    if (!committed && uploaded.length) {
      await sb.storage.from("photos").remove(uploaded).catch((cleanupErr) => console.error(cleanupErr));
    }
    setStatus("Журнал не записал изменения");
    return { ok: false, committed };
  }
}
function setStatus(text) {
  ui.status = text;
  const el = document.getElementById("status");
  if (el) el.textContent = text;
}

function measuresHTML(entry) {
  const filled = METRICS.filter((m) => m.id !== "weight" && m.id !== "fat" && entry.values && entry.values[m.id] != null);
  if (!filled.length) return '<p class="empty-nums">Обхватов в этот день нет.</p>';
  return '<dl class="measures">' + filled.map((m) => {
    return "<div><dt>" + esc(m.label) + "</dt><dd>" + esc(fmt(entry.values[m.id])) + " " + esc(unitOf(m.id)) + "</dd></div>";
  }).join("") + "</dl>";
}
function shotsHTML(entry) {
  if (entry.photos && entry.photos.length) {
    return '<div class="shots">' + entry.photos.map((p) => {
      return '<figure class="shot"><a href="' + esc(photoSrc(p)) + '" target="_blank" rel="noopener"><img src="' + esc(photoSrc(p)) + '" alt="' + esc(poseLabel(p.pose)) + '"></a><figcaption>' + esc(poseLabel(p.pose)) + "</figcaption></figure>";
    }).join("") + "</div>";
  }
  return '<div class="no-photo"><span>Фото не добавлены</span><button type="button" class="btn small" data-action="go" data-hash="#/edit/' + esc(entry.date) + '">Добавить</button></div>';
}
function valueChip(entry, id) {
  const metric = METRICS.find((m) => m.id === id);
  const value = entry.values && entry.values[id];
  if (!metric || value == null) return "";
  return '<span class="weight-chip">' + esc(fmt(value)) + " " + esc(metric.unit || "см") + "</span>";
}
function reminderHTML() {
  if (ui.prefs.remind_weekday == null || new Date().getDay() !== ui.prefs.remind_weekday) return "";
  if (entryByDate(todayISO())) return "";
  return '<section class="remind"><p>Сегодня ' + esc(WEEKDAYS[ui.prefs.remind_weekday]) + ", день замера.</p>" +
    '<button type="button" class="btn primary" data-action="go" data-hash="#/edit">Новый замер</button></section>';
}
function emptyHTML(title) {
  return "<h1>" + esc(title) + "</h1><section class=\"remind\"><p>Замеров пока нет.</p>" +
    '<button type="button" class="btn primary" data-action="go" data-hash="#/edit">Добавить замер</button></section>';
}
function pageForDate(date) {
  const index = newest().findIndex((entry) => entry.date === date);
  if (index < 0) return null;
  return Math.floor(index / PAGE_SIZE) + 1;
}
function pagerHTML(page, pages, total) {
  if (pages < 2) return "";
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  let numbers = "";
  for (let i = start; i <= end; i++) {
    numbers += '<button type="button" class="btn' + (i === page ? " on" : "") + '" data-action="page" data-page="' + i + '">' + i + "</button>";
  }
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  return '<nav class="pager">' +
    '<button type="button" class="btn" data-action="page" data-page="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + ">Назад</button>" +
    numbers +
    '<button type="button" class="btn" data-action="page" data-page="' + (page + 1) + '"' + (page === pages ? " disabled" : "") + ">Дальше</button>" +
    '<span class="count">' + from + "–" + to + " из " + total + "</span></nav>";
}
function journalHTML() {
  const list = newest();
  if (!list.length) return emptyHTML("Журнал");
  const pages = Math.ceil(list.length / PAGE_SIZE);
  let page = ui.journalPage == null ? 1 : ui.journalPage;
  if (page < 1) page = 1;
  if (page > pages) page = pages;
  ui.journalPage = page;
  const items = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((e) => {
    return '<article class="entry"><details><summary><div class="entry-head"><div><h2>' + esc(longDate(e.date)) + valueChip(e, "weight") + valueChip(e, "fat") + '</h2><span class="badge">' + esc(KIND_LABEL[e.kind] || "Запись") + '</span></div>' +
      '<div class="entry-tools"><button type="button" class="btn" data-action="go" data-hash="#/edit/' + esc(e.date) + '">Изменить</button><span class="chevron" aria-hidden="true"></span></div></div></summary><div class="entry-body">' +
      measuresHTML(e) + (e.note ? '<p class="note">' + esc(e.note) + "</p>" : "") + shotsHTML(e) + "</div></details></article>";
  }).join("");
  const pager = pagerHTML(page, pages, list.length);
  return "<h1>Журнал</h1><p class=\"lede\">Каждая дата — отдельная запись: вес, обхваты и фото к ним.</p>" +
    reminderHTML() + pager + '<div class="list">' + items + "</div>" + pager;
}
function series(id) {
  return sorted().filter((entry) => entry.values && entry.values[id] != null).map((entry) => ({
    date: entry.date,
    value: Number(entry.values[id])
  }));
}
function signed(n) {
  const value = Math.round(n * 10) / 10;
  if (value > 0) return "+" + fmt(value);
  if (value < 0) return "−" + fmt(Math.abs(value));
  return "0";
}
function niceStep(span) {
  const raw = span / 4;
  if (!(raw > 0)) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const err = raw / pow;
  if (err < 1.5) return pow;
  if (err < 3.5) return 2 * pow;
  if (err < 7.5) return 5 * pow;
  return 10 * pow;
}
function shiftLine(points, unit) {
  if (points.length === 1) return "Одна точка: " + fmt(points[0].value) + " " + unit + ", " + shortDate(points[0].date);
  const first = points[0];
  const last = points[points.length - 1];
  return fmt(first.value) + " → " + fmt(last.value) + " " + unit + " (" + signed(last.value - first.value) + "), " + shortDate(first.date) + "–" + shortDate(last.date);
}
function axisRange(rows) {
  const vals = rows.flatMap((row) => row.points.map((point) => point.value));
  rows.forEach((row) => {
    const goal = goalValue(row.metric.id);
    if (goal != null) vals.push(goal);
  });
  let yMin = Math.min.apply(null, vals);
  let yMax = Math.max.apply(null, vals);
  if (yMin === yMax) { yMin -= 1; yMax += 1; }
  const span = yMax - yMin;
  return { yMin: yMin - span * 0.18, yMax: yMax + span * 0.22 };
}
function chartSVG(title, ids) {
  const present = ids.map((id) => ({ metric: METRICS.find((m) => m.id === id), points: series(id) })).filter((row) => row.points.length);
  if (!present.length) return "";
  const dates = [];
  present.forEach((row) => row.points.forEach((point) => {
    if (!dates.includes(point.date)) dates.push(point.date);
  }));
  dates.sort();
  const units = [];
  present.forEach((row) => {
    const unit = row.metric.unit || "см";
    if (!units.includes(unit)) units.push(unit);
  });
  const W = 640;
  const H = 250;
  const pad = { l: 46, r: units.length > 1 ? 46 : 14, t: 16, b: 36 };
  const scales = {};
  units.forEach((unit) => {
    scales[unit] = axisRange(present.filter((row) => (row.metric.unit || "см") === unit));
  });
  const yOf = (unit, value) => {
    const scale = scales[unit];
    return pad.t + (1 - (value - scale.yMin) / (scale.yMax - scale.yMin)) * (H - pad.t - pad.b);
  };
  const t0 = Date.parse(dates[0] + "T00:00:00Z");
  const t1 = Date.parse(dates[dates.length - 1] + "T00:00:00Z");
  const xOf = (date) => {
    if (t1 === t0) return (pad.l + W - pad.r) / 2;
    return pad.l + (Date.parse(date + "T00:00:00Z") - t0) / (t1 - t0) * (W - pad.l - pad.r);
  };
  function axis(unit, side) {
    const scale = scales[unit];
    const step = niceStep(scale.yMax - scale.yMin);
    let marks = "";
    for (let value = Math.ceil(scale.yMin / step) * step; value <= scale.yMax + 1e-6; value += step) {
      const y = yOf(unit, value);
      const tick = Math.round(value * 10) / 10;
      const x = side === "left" ? pad.l - 8 : W - pad.r + 8;
      const anchor = side === "left" ? "end" : "start";
      if (side === "left") {
        marks += '<line x1="' + pad.l + '" y1="' + y.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + y.toFixed(1) + '" stroke="#e6dfd4" stroke-width="1"></line>';
      }
      marks += '<text x="' + x + '" y="' + (y + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="11" fill="#6f685e">' + esc(fmt(tick)) + "</text>";
    }
    return marks;
  }
  let grid = axis(units[0], "left");
  if (units[1]) grid += axis(units[1], "right");
  const labelEvery = Math.max(1, Math.ceil(dates.length / 8));
  const guides = dates.map((date, index) => {
    const x = xOf(date);
    const showLabel = index % labelEvery === 0 || index === dates.length - 1;
    const line = '<line x1="' + x.toFixed(1) + '" y1="' + pad.t + '" x2="' + x.toFixed(1) + '" y2="' + (H - pad.b) + '" stroke="#eee6dc" stroke-width="1"></line>';
    if (!showLabel) return line;
    return line + '<text x="' + x.toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="11" fill="#6f685e">' + esc(shortDate(date)) + "</text>";
  }).join("");
  const goals = present.map((row) => {
    const goal = goalValue(row.metric.id);
    if (goal == null) return "";
    const y = yOf(row.metric.unit || "см", goal);
    return '<line x1="' + pad.l + '" y1="' + y.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + y.toFixed(1) + '" stroke="' + row.metric.color + '" stroke-width="1.5" stroke-dasharray="5 4"></line>';
  }).join("");
  const lines = present.map((row) => {
    const unit = row.metric.unit || "см";
    const color = row.metric.color;
    const d = row.points.map((point, index) => (index ? "L" : "M") + xOf(point.date).toFixed(1) + "," + yOf(unit, point.value).toFixed(1)).join("");
    const dots = row.points.map((point) => {
      const label = row.metric.label + ", " + longDate(point.date) + ": " + fmt(point.value) + " " + unit;
      return '<circle cx="' + xOf(point.date).toFixed(1) + '" cy="' + yOf(unit, point.value).toFixed(1) + '" r="4" fill="' + color + '"><title>' + esc(label) + "</title></circle>";
    }).join("");
    const path = row.points.length > 1 ? '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>' : "";
    return path + dots;
  }).join("");
  const legend = present.map((row) => {
    return '<span><i class="sw" style="background:' + row.metric.color + '"></i>' + esc(row.metric.label) + "</span>";
  }).join("");
  const shifts = present.map((row) => {
    const unit = row.metric.unit || "см";
    const goal = goalValue(row.metric.id);
    const now = row.points[row.points.length - 1].value;
    const goalText = goal == null ? "" : ". Цель " + fmt(goal) + " " + unit + ", сейчас " + fmt(now) + " " + unit;
    return esc(row.metric.label) + " " + esc(shiftLine(row.points, unit)) + esc(goalText);
  }).join(" · ");
  return '<section class="chart"><h2>' + esc(title) + "</h2><div class=\"legend\">" + legend + "</div>" +
    '<svg viewBox="0 0 ' + W + " " + H + '" role="img"><title>' + esc(title) + "</title>" + grid + guides + goals + lines + "</svg>" +
    '<p class="shift">' + shifts + "</p></section>";
}
function prefsHTML() {
  const metricOptions = '<option value="">Без цели</option>' + METRICS.map((metric) => {
    return '<option value="' + metric.id + '"' + (ui.prefs.goal_metric === metric.id ? " selected" : "") + ">" + esc(metric.label) + "</option>";
  }).join("");
  const dayOptions = '<option value="">Без напоминания</option>' + WEEKDAYS.map((name, index) => {
    return '<option value="' + index + '"' + (ui.prefs.remind_weekday === index ? " selected" : "") + ">" + esc(name) + "</option>";
  }).join("");
  const goalRaw = ui.prefs.goal_value == null ? "" : String(ui.prefs.goal_value).replace(".", ",");
  return '<section class="prefs"><div class="group"><h2>Цель</h2><p class="help">Одна цель. На графике она пунктиром.</p><div class="date-row">' +
    '<label class="field"><span class="label">Что</span><select id="goal-metric" class="pose-select">' + metricOptions + "</select></label>" +
    '<label class="field"><span class="label">Число</span><input id="goal-value" inputmode="decimal" value="' + esc(goalRaw) + '" autocomplete="off"></label></div></div>' +
    '<div class="group"><h2>Напоминание</h2><p class="help">В этот день журнал напомнит, если замера ещё нет.</p>' +
    '<label class="field"><span class="label">День</span><select id="remind-day" class="pose-select">' + dayOptions + "</select></label></div></section>";
}
function trendsHTML() {
  if (!sorted().length) return emptyHTML("Тренды");
  const groups = GROUPS.concat([{ title: "Вес и жир", ids: ["weight", "fat"] }]);
  const charts = groups.map((group) => chartSVG(group.title, group.ids)).filter(Boolean).join("");
  const body = charts || '<p class="empty-nums">Пока нет чисел, из которых можно построить тренд.</p>';
  return "<h1>Тренды</h1><p class=\"lede\">Линия соединяет только дни, когда это место измеряли. Пустая ячейка нулём не считается.</p>" +
    prefsHTML() + '<div class="charts">' + body + "</div>";
}
function photoOn(entry, pose) {
  return (entry.photos || []).find((photo) => photo.pose === pose && photoSrc(photo)) || null;
}
function previousPosePhoto(pose, beforeDate) {
  const earlier = sorted().filter((entry) => entry.date < beforeDate);
  for (let i = earlier.length - 1; i >= 0; i--) {
    const photo = photoOn(earlier[i], pose);
    if (photo) return photo;
  }
  return null;
}
function compareHTML() {
  const dates = sorted().map((entry) => entry.date);
  if (!dates.length) return emptyHTML("Сравнение");
  if (!comparePick.left || !dates.includes(comparePick.left)) comparePick.left = dates.length > 1 ? dates[dates.length - 2] : (dates[0] || "");
  if (!comparePick.right || !dates.includes(comparePick.right)) comparePick.right = dates[dates.length - 1] || "";
  const options = (selected) => dates.map((date) => '<option value="' + esc(date) + '"' + (date === selected ? " selected" : "") + ">" + esc(longDate(date)) + "</option>").join("");
  const left = entryByDate(comparePick.left);
  const right = entryByDate(comparePick.right);
  let body = "";
  if (!left || !right) body = '<p class="empty-nums">Нужны хотя бы две даты.</p>';
  else if (left.date === right.date) body = '<p class="empty-nums">Выберите две разные даты.</p>';
  else {
    const poses = POSES.filter((pose) => photoOn(left, pose.id) || photoOn(right, pose.id));
    const photos = poses.length ? poses.map((pose) => {
      const frame = (entry) => {
        const photo = photoOn(entry, pose.id);
        if (!photo) return '<div class="missing">Нет кадра</div>';
        return '<a href="' + esc(photoSrc(photo)) + '" target="_blank" rel="noopener"><img src="' + esc(photoSrc(photo)) + '" alt="' + esc(pose.label) + '"></a>';
      };
      return '<section class="group"><h2>' + esc(pose.label) + '</h2><div class="pair"><figure><figcaption>' + esc(shortDate(left.date)) + "</figcaption>" + frame(left) + "</figure><figure><figcaption>" + esc(shortDate(right.date)) + "</figcaption>" + frame(right) + "</figure></div></section>";
    }).join("") : '<p class="empty-nums">На этих датах нет фото.</p>';
    const rows = METRICS.filter((metric) => (left.values && left.values[metric.id] != null) || (right.values && right.values[metric.id] != null)).map((metric) => {
      const a = left.values ? left.values[metric.id] : null;
      const b = right.values ? right.values[metric.id] : null;
      const unit = metric.unit || "см";
      const change = a != null && b != null ? signed(b - a) + " " + unit : "—";
      return "<div><dt>" + esc(metric.label) + "</dt><dd>" + (a == null ? "—" : esc(fmt(a) + " " + unit)) + "</dd><dd>" + (b == null ? "—" : esc(fmt(b) + " " + unit)) + "</dd><dd>" + esc(change) + "</dd></div>";
    }).join("");
    const nums = rows ? '<dl class="compare-nums"><div><dt></dt><dd>' + esc(shortDate(left.date)) + "</dd><dd>" + esc(shortDate(right.date)) + "</dd><dd>Сдвиг</dd></div>" + rows + "</dl>" : "";
    body = nums + photos;
  }
  return "<h1>Сравнение</h1><p class=\"lede\">Две даты рядом: кадры одной стойки и разница чисел. Сдвиг считается от левой даты к правой.</p>" +
    '<section class="group"><div class="date-row"><label class="field"><span class="label">Первая дата</span><select id="compare-left" class="pose-select">' + options(comparePick.left) + '</select></label>' +
    '<label class="field"><span class="label">Вторая дата</span><select id="compare-right" class="pose-select">' + options(comparePick.right) + "</select></label></div></section>" + body;
}
function fieldHTML(m) {
  const raw = draft.values[m.id];
  const value = raw == null ? "" : String(raw).replace(".", ",");
  const prev = previousValue(draft.date || "9999-99-99", m.id, draft.originalDate);
  const unit = unitOf(m.id);
  const hint = prev ? '<span class="hint">Прошлый замер ' + esc(fmt(prev.value)) + " " + esc(unit) + ", " + esc(shortDate(prev.date)) + "</span>" : "";
  return '<label class="field"><span class="label">' + esc(m.label) + '</span><span class="control"><input data-metric="' + m.id + '" inputmode="decimal" value="' + esc(value) + '" autocomplete="off" aria-label="' + esc(m.label) + '"><span class="unit">' + esc(unit) + "</span></span>" + hint + "</label>";
}
function groupsHTML() {
  return GROUPS.map((group) => {
    const fields = group.ids.map((id) => fieldHTML(METRICS.find((m) => m.id === id))).join("");
    return '<section class="group"><h2>' + esc(group.title) + '</h2><p class="help">' + esc(group.help) + '</p><div class="fields">' + fields + "</div></section>";
  }).join("");
}
function photoTiles() {
  if (!draft.photos.length) return "";
  return '<div class="photo-grid">' + draft.photos.map((p) => {
    const options = POSES.map((pose) => '<option value="' + pose.id + '"' + (p.pose === pose.id ? " selected" : "") + ">" + esc(pose.label) + "</option>").join("");
    const ghost = previousPosePhoto(p.pose, draft.date);
    const frame = ghost
      ? '<div class="frame"><img class="ghost" src="' + esc(photoSrc(ghost)) + '" alt=""><img class="fresh" src="' + esc(photoSrc(p)) + '" alt=""></div><p class="hint">Прошлый кадр этой стойки под новым, чтобы совпали поза и расстояние.</p>'
      : '<div class="frame"><img class="fresh alone" src="' + esc(photoSrc(p)) + '" alt=""></div>';
    return '<figure class="tile">' + frame + '<div class="row"><label class="pose-label">Стойка<select class="pose-select" data-photo="' + esc(p.id) + '">' + options + '</select></label><button type="button" class="btn small danger" data-action="remove-photo" data-photo="' + esc(p.id) + '">Убрать</button></div></figure>';
  }).join("") + "</div>";
}
function editorHTML() {
  const del = draft.isNew ? "" : '<button type="button" class="btn danger" data-action="delete">Удалить дату</button>';
  return "<h1>" + (draft.isNew ? "Новый замер" : esc(longDate(draft.originalDate))) + "</h1>" +
    '<p class="lede">Пустое поле значит, что это место сегодня не мерили.</p>' +
    '<form class="editor" id="editor-form"><div class="stack">' +
    '<section class="group"><div class="date-row three"><label class="field"><span class="label">Дата</span><input class="date" id="draft-date" type="date" value="' + esc(draft.date) + '" required></label>' +
    fieldHTML(METRICS.find((m) => m.id === "weight")) + fieldHTML(METRICS.find((m) => m.id === "fat")) + "</div></section>" +
    groupsHTML() +
    '<section class="group"><label class="field"><span class="label">Заметка</span><textarea class="text" id="draft-note">' + esc(draft.note) + "</textarea></label></section>" +
    '<div class="editor-actions"><div>' + del + '</div><div class="right"><button type="button" class="btn" data-action="cancel">Отмена</button><button type="submit" class="btn primary">Сохранить</button></div></div></div>' +
    '<aside class="photo-panel"><h2>Фото</h2><p class="help">Анфас, профиль и спина.</p>' +
    '<div class="drop" id="drop"><strong>Добавить снимки</strong><span class="hint">Перетащите файлы сюда или выберите их на диске</span><button type="button" class="btn" data-action="pick-photos">Выбрать снимки</button><input id="photo-input" type="file" accept="image/*" multiple hidden></div>' +
    '<div id="photo-mount">' + photoTiles() + "</div></aside></form>";
}
function shell(body) {
  const who = session && session.user && session.user.email ? session.user.email : "Журнал обхватов";
  const hash = location.hash || "#/";
  const onTrends = hash === "#/trends";
  const onCompare = hash === "#/compare";
  return '<main class="sheet"><header class="topbar"><div class="brand">Замеры<span>' + esc(who) + '</span></div><div class="actions"><span id="status">' + esc(ui.status) + "</span>" +
    '<button type="button" class="btn' + (hash === "#/" || hash === "" ? " on" : "") + '" data-action="go" data-hash="#/">Журнал</button>' +
    '<button type="button" class="btn' + (onTrends ? " on" : "") + '" data-action="go" data-hash="#/trends">Тренды</button>' +
    '<button type="button" class="btn' + (onCompare ? " on" : "") + '" data-action="go" data-hash="#/compare">Сравнение</button>' +
    '<button type="button" class="btn" data-action="logout">Выйти</button>' +
    '<button type="button" class="btn primary" data-action="go" data-hash="#/edit">Новый замер</button></div></header>' + body + "</main>";
}
function authHTML() {
  const signup = authMode === "signup";
  return '<main class="sheet auth-sheet"><h1>Замеры</h1>' +
    '<p class="lede">Журнал обхватов и контрольных фото. Один вход открывает его и на компьютере, и на телефоне.</p>' +
    '<form class="auth" id="auth-form">' +
    '<label class="field"><span class="label">Почта</span><input id="auth-email" type="email" autocomplete="username" required></label>' +
    '<label class="field"><span class="label">Пароль</span><input id="auth-password" type="password" autocomplete="' + (signup ? "new-password" : "current-password") + '" minlength="6" required></label>' +
    '<div class="auth-actions"><button type="submit" class="btn primary">' + (signup ? "Создать аккаунт" : "Войти") + "</button>" +
    '<button type="button" class="btn" data-action="auth-mode">' + (signup ? "Уже есть аккаунт — войти" : "Нет аккаунта — создать") + "</button></div>" +
    '<p id="status" class="auth-status">' + esc(ui.status) + "</p></form></main>";
}
function showAuth() {
  document.getElementById("app").innerHTML = authHTML();
}
function screenHTML() {
  if (loading && !state.entries.length && !draft) return "<h1>Журнал</h1><p class=\"lede\">Открываю журнал…</p>";
  if (loadFailed && !draft) return "<h1>Журнал</h1><p class=\"lede\">Журнал не открылся. Обновите страницу.</p>";
  if (draft) return editorHTML();
  const hash = location.hash || "#/";
  if (hash === "#/trends") return trendsHTML();
  if (hash === "#/compare") return compareHTML();
  return journalHTML();
}
function render() {
  if (!session) {
    showAuth();
    return;
  }
  const y = window.scrollY;
  document.getElementById("app").innerHTML = shell(screenHTML());
  if (!draft) window.scrollTo(0, y);
}

function go(hash) {
  const current = location.hash || "#/";
  if (current === hash) {
    if (dirty && !confirm("Есть несохранённые изменения. Уйти без сохранения?")) return;
    dirty = false;
    route();
    return;
  }
  location.hash = hash;
}
function route() {
  const hash = location.hash || "#/";
  if (hash.startsWith("#/edit/") && !entryByDate(hash.slice("#/edit/".length))) {
    location.hash = "#/edit";
    return;
  }
  appliedHash = hash;
  if (draft) releaseUnsavedPreviews();
  if (hash === "#/edit") {
    draft = blankDraft();
    dirty = false;
  } else if (hash.startsWith("#/edit/")) {
    const entry = entryByDate(hash.slice("#/edit/".length));
    if (!entry) {
      location.hash = "#/edit";
      return;
    }
    draft = draftFrom(entry);
    dirty = false;
  } else {
    draft = null;
  }
  render();
}
function blankDraft() {
  return { date: todayISO(), originalDate: "", isNew: true, kind: "measure", note: "", values: {}, photos: [] };
}
function draftFrom(entry) {
  return {
    date: entry.date,
    originalDate: entry.date,
    isNew: false,
    kind: entry.kind,
    note: entry.note || "",
    values: Object.assign({}, entry.values),
    photos: (entry.photos || []).map((p) => Object.assign({}, p))
  };
}

function encodeJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("jpeg"));
      else resolve(blob);
    }, "image/jpeg", quality);
  });
}
async function decodeImage(file) {
  if (file.size > 40 * 1024 * 1024) throw new Error("too-large");
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (err) {
    return await createImageBitmap(file);
  }
}
async function compress(file) {
  const bmp = await decodeImage(file);
  try {
    const longest = Math.max(bmp.width, bmp.height);
    const fit = longest > PHOTO_MAX_EDGE ? PHOTO_MAX_EDGE / longest : 1;
    let width = Math.max(1, Math.round(bmp.width * fit));
    let height = Math.max(1, Math.round(bmp.height * fit));
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let blob = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, 0, 0, width, height);
      let quality = PHOTO_QUALITY;
      blob = await encodeJpeg(canvas, quality);
      while (blob.size > PHOTO_MAX_BYTES && quality - 0.08 >= PHOTO_MIN_QUALITY - 1e-6) {
        quality = Math.round((quality - 0.08) * 100) / 100;
        blob = await encodeJpeg(canvas, quality);
      }
      if (blob.size <= PHOTO_MAX_BYTES) break;
      const nextW = Math.max(1, Math.round(width * 0.85));
      const nextH = Math.max(1, Math.round(height * 0.85));
      if (Math.max(nextW, nextH) < 800 || (nextW === width && nextH === height)) break;
      width = nextW;
      height = nextH;
    }
    return blob;
  } finally {
    bmp.close();
  }
}
let acceptingPhotos = false;
async function addFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
  if (!files.length) {
    setStatus("Нужны файлы изображений");
    return;
  }
  if (saving || acceptingPhotos || !draft) return;
  const target = draft;
  acceptingPhotos = true;
  setStatus("Сжимаю фото…");
  let added = 0;
  let failed = 0;
  try {
    for (const file of files) {
      try {
        const blob = await compress(file);
        target.photos.push({
          id: newId(),
          pose: nextPose(target.photos),
          name: file.name,
          blob,
          previewUrl: URL.createObjectURL(blob)
        });
        added += 1;
      } catch (err) {
        console.error(err);
        failed += 1;
      }
    }
    if (draft !== target) {
      target.photos.forEach((photo) => {
        if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
      });
      return;
    }
    const mount = document.getElementById("photo-mount");
    if (added && mount) {
      dirty = true;
      mount.innerHTML = photoTiles();
    }
    if (added && failed) setStatus("Часть снимков не открылась. Остальные добавлены — нажмите «Сохранить», иначе они не запишутся.");
    else if (added) setStatus("Снимки добавлены. Нажмите «Сохранить», иначе они не запишутся.");
    else setStatus("Не получилось открыть эти снимки");
  } finally {
    acceptingPhotos = false;
  }
}
function readDraftFromForm() {
  draft.date = document.getElementById("draft-date").value;
  draft.note = document.getElementById("draft-note").value;
}
function refreshMetricHints() {
  if (!draft) return;
  document.querySelectorAll("[data-metric]").forEach((input) => {
    const id = input.getAttribute("data-metric");
    const prev = previousValue(draft.date || "9999-99-99", id, draft.originalDate);
    const field = input.closest(".field");
    if (!field) return;
    let hint = field.querySelector(".hint");
    if (!prev) {
      if (hint) hint.remove();
      return;
    }
    if (!hint) {
      hint = document.createElement("span");
      hint.className = "hint";
      field.appendChild(hint);
    }
    hint.textContent = "Прошлый замер " + fmt(prev.value) + " " + unitOf(id) + ", " + shortDate(prev.date);
  });
}
async function saveDraft(event) {
  event.preventDefault();
  if (saving || !draft) return;
  readDraftFromForm();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date || "")) {
    setStatus("Нужна дата");
    return;
  }
  const clash = entryByDate(draft.date);
  if (clash && draft.date !== draft.originalDate) {
    setStatus("Запись на эту дату уже есть. Откройте её из журнала.");
    return;
  }
  if (!hasValues(draft.values) && !draft.photos.length && !draft.note.trim()) {
    setStatus("Добавьте хотя бы один обхват, фото или заметку");
    return;
  }
  const entry = {
    date: draft.date,
    kind: resolveKind(draft.values, draft.photos),
    note: draft.note.trim(),
    values: Object.assign({}, draft.values),
    photos: draft.photos.map((photo) => Object.assign({}, photo))
  };
  ensure(entry);
  const deleteDates = draft.originalDate && draft.originalDate !== draft.date ? [draft.originalDate] : [];
  const snap = snapshotState();
  saving = true;
  const button = event.target.querySelector("button[type=submit]");
  if (button) button.disabled = true;
  setStatus("Записываю…");
  if (deleteDates.length) state.entries = state.entries.filter((item) => !deleteDates.includes(item.date));
  const index = state.entries.findIndex((item) => item.date === entry.date);
  if (index >= 0) state.entries[index] = entry;
  else state.entries.push(entry);
  const result = await writeChange({ upsertEntries: [entry], deleteDates });
  saving = false;
  if (!result.ok) {
    if (!result.committed) restoreState(snap);
    dirty = true;
    if (button) button.disabled = false;
    return;
  }
  dirty = false;
  ui.journalPage = pageForDate(entry.date);
  location.hash = "#/";
}
async function onClick(event) {
  if (event.target.id === "photo-input") return;
  if (saving) return;
  const btn = event.target.closest("[data-action]");
  if (btn) {
    const action = btn.getAttribute("data-action");
    if (action === "auth-mode") {
      const email = document.getElementById("auth-email");
      const typed = email ? email.value : "";
      authMode = authMode === "signup" ? "login" : "signup";
      ui.status = "";
      showAuth();
      const next = document.getElementById("auth-email");
      if (next) next.value = typed;
    } else if (action === "logout") {
      if (dirty && !confirm("Есть несохранённые изменения. Выйти без сохранения?")) return;
      dirty = false;
      releaseUnsavedPreviews();
      await sb.auth.signOut();
    } else if (action === "go") {
      if (btn.closest("summary")) event.preventDefault();
      go(btn.getAttribute("data-hash"));
    }
    else if (action === "page" && !btn.disabled) {
      ui.journalPage = Number(btn.getAttribute("data-page"));
      render();
      window.scrollTo(0, 0);
    } else if (action === "cancel") go("#/");
    else if (action === "pick-photos") document.getElementById("photo-input").click();
    else if (action === "remove-photo" && draft) {
      const id = btn.getAttribute("data-photo");
      const photo = draft.photos.find((item) => item.id === id);
      draft.photos = draft.photos.filter((item) => item.id !== id);
      if (photo && photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
      dirty = true;
      const mount = document.getElementById("photo-mount");
      if (mount) mount.innerHTML = photoTiles();
    } else if (action === "delete" && draft && !draft.isNew) {
      if (!confirm("Удалить " + longDate(draft.originalDate) + "?")) return;
      const removedDate = draft.originalDate;
      const snap = snapshotState();
      saving = true;
      state.entries = state.entries.filter((entry) => entry.date !== removedDate);
      const result = await writeChange({ upsertEntries: [], deleteDates: [removedDate] });
      saving = false;
      if (!result.ok) {
        if (!result.committed) restoreState(snap);
        dirty = true;
        return;
      }
      dirty = false;
      location.hash = "#/";
    }
    return;
  }
  if (event.target.closest("#drop")) {
    const input = document.getElementById("photo-input");
    if (input) input.click();
  }
}
function onInput(event) {
  if (!draft || saving) return;
  const t = event.target;
  if (t.matches("[data-metric]")) {
    const id = t.getAttribute("data-metric");
    const num = parseNum(t.value);
    if (num == null) delete draft.values[id];
    else draft.values[id] = num;
    dirty = true;
  } else if (t.id === "draft-note") {
    draft.note = t.value;
    dirty = true;
  }
}
function onChange(event) {
  if (saving) return;
  const t = event.target;
  if (t.id === "compare-left" || t.id === "compare-right") {
    comparePick[t.id === "compare-left" ? "left" : "right"] = t.value;
    render();
    return;
  }
  if (t.id === "goal-metric" || t.id === "goal-value") {
    const metric = document.getElementById("goal-metric");
    const value = document.getElementById("goal-value");
    savePrefs({
      goal_metric: metric ? metric.value : "",
      goal_value: value ? parseNum(value.value) : null
    }).then(() => {
      setStatus("Цель сохранена");
      render();
    }).catch(() => {
      setStatus("Цель не сохранилась");
      render();
    });
    return;
  }
  if (t.id === "remind-day") {
    const day = t.value === "" ? null : Number(t.value);
    if (day != null && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
    savePrefs({ remind_weekday: day }).then(() => setStatus("День напоминания сохранён")).catch(() => {
      setStatus("День не сохранился");
      render();
    });
    return;
  }
  if (!draft) return;
  if (t.id === "draft-date") {
    draft.date = t.value;
    dirty = true;
    refreshMetricHints();
    const mount = document.getElementById("photo-mount");
    if (mount) mount.innerHTML = photoTiles();
  } else if (t.matches("[data-photo]")) {
    const photo = draft.photos.find((p) => p.id === t.getAttribute("data-photo"));
    if (photo) photo.pose = t.value;
    dirty = true;
    const mount = document.getElementById("photo-mount");
    if (mount) mount.innerHTML = photoTiles();
  } else if (t.id === "photo-input") {
    addFiles(t.files);
    t.value = "";
  }
}
function maybeNotify() {
  if (ui.prefs.remind_weekday == null || new Date().getDay() !== ui.prefs.remind_weekday) return;
  if (entryByDate(todayISO())) return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const key = "zamery-remind-" + todayISO();
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch (err) {
    return;
  }
  try { new Notification("Замеры", { body: "Сегодня день замера." }); } catch (err) {}
}
function onDrag(event) {
  const zone = document.getElementById("drop");
  if (!zone || !event.target.closest || !event.target.closest("#drop")) return;
  event.preventDefault();
  if (event.type === "dragover") zone.classList.add("over");
  if (event.type === "dragleave") {
    const next = event.relatedTarget;
    if (!next || !zone.contains(next)) zone.classList.remove("over");
  }
  if (event.type === "drop") {
    zone.classList.remove("over");
    addFiles(event.dataTransfer.files);
  }
}
async function refreshSignedUrls() {
  if (!session || saving || loading) return;
  try {
    await signPhotos(state.entries);
    if (draft) {
      const mount = document.getElementById("photo-mount");
      if (mount) mount.innerHTML = photoTiles();
      return;
    }
    render();
  } catch (err) {
    console.error(err);
  }
}

const app = document.getElementById("app");
app.addEventListener("click", onClick);
app.addEventListener("input", onInput);
app.addEventListener("change", onChange);
app.addEventListener("dragover", onDrag);
app.addEventListener("dragleave", onDrag);
app.addEventListener("drop", onDrag);
app.addEventListener("submit", (event) => {
  if (event.target.id === "editor-form") saveDraft(event);
  if (event.target.id === "auth-form") submitAuth(event);
});
window.addEventListener("hashchange", () => {
  if (!session) return;
  if (revertingHash) {
    revertingHash = false;
    return;
  }
  const next = location.hash || "#/";
  if (saving) {
    if (next !== appliedHash) {
      revertingHash = true;
      location.hash = appliedHash;
    }
    return;
  }
  if (dirty && next !== appliedHash) {
    if (!confirm("Есть несохранённые изменения. Уйти без сохранения?")) {
      revertingHash = true;
      location.hash = appliedHash;
      return;
    }
    dirty = false;
  }
  route();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !session) return;
  triedResign = false;
  if (!signedAt || Date.now() - signedAt < 10 * 60 * 60 * 1000) return;
  refreshSignedUrls();
});
app.addEventListener("error", (event) => {
  const img = event.target;
  if (!img || img.tagName !== "IMG" || !session || saving || loading || triedResign) return;
  triedResign = true;
  refreshSignedUrls();
}, true);
window.addEventListener("beforeunload", (event) => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});
async function submitAuth(event) {
  event.preventDefault();
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  setStatus(authMode === "signup" ? "Создаю аккаунт…" : "Вхожу…");
  const result = authMode === "signup"
    ? await sb.auth.signUp({ email, password })
    : await sb.auth.signInWithPassword({ email, password });
  if (result.error) {
    setStatus(authError(result.error));
    return;
  }
  if (authMode === "signup" && !result.data.session) {
    setStatus("Аккаунт создан. Войдите этой почтой.");
    authMode = "login";
    showAuth();
    const field = document.getElementById("auth-email");
    if (field) field.value = email;
  }
}
async function openJournal() {
  if (opening) return opening;
  opening = (async () => {
    loading = true;
    ui.status = "Открываю журнал…";
    render();
    try {
      const fresh = await loadState();
      loading = false;
      loadFailed = false;
      if (!fresh) {
        if (dirty && draft) render();
        else route();
        maybeNotify();
        return;
      }
      ui.status = "";
      if (dirty && draft) render();
      else route();
      maybeNotify();
    } catch (err) {
      console.error(err);
      loading = false;
      loadFailed = true;
      state = { entries: [] };
      ui.status = "Журнал не открылся. Обновите страницу.";
      render();
    }
  })();
  try {
    await opening;
  } finally {
    opening = null;
  }
}
sb.auth.onAuthStateChange((event, next) => {
  session = next;
  if (!next) {
    releaseUnsavedPreviews();
    state = { entries: [] };
    draft = null;
    dirty = false;
    saving = false;
    loading = false;
    loadFailed = false;
    signedAt = 0;
    triedResign = false;
    knownPaths = new Set();
    if (event === "INITIAL_SESSION" || event === "SIGNED_OUT") ui.status = "";
    showAuth();
    return;
  }
  if (event === "INITIAL_SESSION" || event === "SIGNED_IN") openJournal();
});
