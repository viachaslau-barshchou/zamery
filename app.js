const SEED = {
  savedAt: "2026-11-29T20:23:00.000Z",
  entries: [
    {
      date: "2026-09-28",
      kind: "measure",
      note: "Первый обмер. Фото в этот день нет.",
      values: { chest: 92, bicepR: 29, bicepL: 28, waist: 80, thighL: 53.5, thighR: 53, glutes: 95 },
      photos: []
    },
    {
      date: "2026-10-19",
      kind: "photo",
      note: "Съёмка около 12:45. Ленты в этот день нет.",
      values: {},
      photos: []
    },
    {
      date: "2026-10-27",
      kind: "measure",
      note: "Обмер через 8 дней после съёмки 19 октября.",
      values: { chest: 93, bicepR: 30, bicepL: 29.5, waist: 79, thighR: 54, thighL: 53.5, glutes: 94 },
      photos: []
    },
    {
      date: "2026-11-14",
      kind: "photo",
      note: "Съёмка около 10:46. Ленты в этот день нет.",
      values: {},
      photos: []
    },
    {
      date: "2026-11-20",
      kind: "measure",
      note: "Записан только живот.",
      values: { belly: 85 },
      photos: []
    },
    {
      date: "2026-11-29",
      kind: "both",
      note: "Съёмка около 10:58 и обмер в тот же день.",
      values: { glutes: 95, chest: 94, belly: 85, bicepL: 31.5, bicepR: 31, thighL: 54, thighR: 54, waist: 79 },
      photos: []
    }
  ]
};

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
  { id: "weight", label: "Вес", unit: "кг" }
];
const GROUPS = [
  { title: "Шея, плечи, грудь", help: "Шея — нижняя треть. Плечи — обхват по самым широким точкам. Грудь — по соскам, лента сзади горизонтально.", ids: ["neck", "shoulders", "chest"] },
  { title: "Руки", help: "Бицепс и предплечье — самое широкое место, рука расслаблена.", ids: ["bicepR", "bicepL", "forearmR", "forearmL"] },
  { title: "Талия и живот", help: "Талия — самое узкое место. Живот — по пупку. Это разные обхваты.", ids: ["waist", "belly"] },
  { title: "Таз и ноги", help: "Ягодицы — по самым широким точкам. Бедро — верхняя треть. Голень — самое широкое место.", ids: ["glutes", "thighR", "thighL", "calfR", "calfL"] },
  { title: "Вес", help: "Если взвешивались в этот день.", ids: ["weight"] }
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

let state = structuredClone(SEED);
let draft = null;
let dirty = false;
const ui = { status: "", remote: false, dataDir: "" };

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
function entryByDate(date) {
  return state.entries.find((e) => e.date === date) || null;
}
function ensure(entry) {
  entry.values = entry.values || {};
  entry.photos = Array.isArray(entry.photos) ? entry.photos : [];
  entry.note = entry.note || "";
  entry.kind = entry.kind || "measure";
  delete entry.uncertain;
}
function hasValues(values) {
  return METRICS.some((m) => values && values[m.id] != null);
}
function resolveKind(previous, values, photos) {
  const valuesOn = hasValues(values);
  const photosOn = photos && photos.length > 0;
  if (valuesOn && photosOn) return "both";
  if (photosOn) return "photo";
  if (valuesOn) return previous === "photo" || previous === "both" ? "both" : "measure";
  return previous || "measure";
}
function previousValue(date, id, skipDate) {
  const list = sorted().filter((e) => e.date !== skipDate && e.date < date && e.values[id] != null);
  if (!list.length) return null;
  const last = list[list.length - 1];
  return { date: last.date, value: last.values[id] };
}
function photoSrc(photo) {
  return photo.url || photo.dataUrl || "";
}
function nextPose(photos) {
  const used = new Set(photos.map((p) => p.pose));
  const free = POSES.find((p) => !used.has(p.id));
  return free ? free.id : "other";
}

function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("zamery", 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("kv")) req.result.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function idbGet(key) {
  return idb().then((db) => new Promise((resolve, reject) => {
    const req = db.transaction("kv", "readonly").objectStore("kv").get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
function idbSet(key, value) {
  return idb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}
async function loadRemote() {
  try {
    const res = await fetch("/api/journal", { headers: { Accept: "application/json" } });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.includes("application/json")) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.entries)) return null;
    return data;
  } catch (err) {
    return null;
  }
}
async function loadState() {
  const remote = await loadRemote();
  if (remote) {
    state = remote;
    ui.remote = true;
    ui.dataDir = remote.dataDir || "";
  } else {
    try {
      const saved = await idbGet("state");
      if (saved && Array.isArray(saved.entries)) state = saved;
      else state = structuredClone(SEED);
    } catch (err) {
      state = structuredClone(SEED);
      ui.status = "Браузер не открыл хранилище. Запись пропадёт, когда закроете вкладку.";
    }
  }
  delete state.commentary;
  state.entries.forEach(ensure);
}
async function persist() {
  state.savedAt = new Date().toISOString();
  delete state.commentary;
  if (ui.remote) {
    try {
      const res = await fetch("/api/journal", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state)
      });
      const type = res.headers.get("content-type") || "";
      const data = type.includes("application/json") ? await res.json() : null;
      if (!res.ok || !data || !Array.isArray(data.entries)) throw new Error("save");
      state = data;
      ui.dataDir = data.dataDir || ui.dataDir;
      state.entries.forEach(ensure);
      setStatus("Записано в базу на этом компьютере");
      return true;
    } catch (err) {
      setStatus("База не записала изменения");
      return false;
    }
  }
  try {
    await idbSet("state", state);
    setStatus("Записано в этот браузер. База на компьютере сейчас не открыта.");
    return true;
  } catch (err) {
    setStatus("Не удалось записать в этот браузер");
    return false;
  }
}
function setStatus(text) {
  ui.status = text;
  const el = document.getElementById("status");
  if (el) el.textContent = text;
}

function storageHTML() {
  if (ui.remote) {
    const where = ui.dataDir ? " Папка базы: " + ui.dataDir + "." : "";
    return '<section class="store"><h2>Где хранятся замеры и фото</h2>' +
      "<p>Цифры лежат в базе SQLite на этом компьютере, фото — отдельными файлами рядом с ней." + esc(where) + " На сайт они не отправляются. Любой браузер на этом компьютере открывает одну и ту же базу. Телефон её не видит.</p>" +
      "<p>Готовых фотографий в журнале нет: снимки с диска нужно добавить к дате. После «Сохранить» они запишутся в базу.</p></section>";
  }
  return '<section class="store"><h2>Где хранятся замеры и фото</h2>' +
    "<p>Сейчас открыта страница без базы, поэтому запись остаётся в этом браузере. База SQLite и папка фото запускаются на вашем компьютере: файл start.bat, затем адрес 127.0.0.1:8787.</p>" +
    "<p>Готовых фотографий здесь нет. На публичный сайт они не выкладывались.</p></section>";
}
function measuresHTML(entry) {
  const filled = METRICS.filter((m) => entry.values && entry.values[m.id] != null);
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
function journalHTML() {
  const items = sorted().map((e) => {
    return '<article class="entry"><div class="entry-head"><div><h2>' + esc(longDate(e.date)) + '</h2><span class="badge">' + esc(KIND_LABEL[e.kind] || "Запись") + '</span></div>' +
      '<button type="button" class="btn" data-action="go" data-hash="#/edit/' + esc(e.date) + '">Изменить</button></div>' +
      measuresHTML(e) + (e.note ? '<p class="note">' + esc(e.note) + "</p>" : "") + shotsHTML(e) + "</article>";
  }).join("");
  return "<h1>Журнал</h1><p class=\"lede\">Каждая дата — отдельная запись: обхваты, которые сняли в этот день, и фото к ним.</p>" +
    storageHTML() + '<div class="list">' + items + "</div>";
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
    return '<figure class="tile"><img src="' + esc(photoSrc(p)) + '" alt=""><div class="row"><label class="pose-label">Стойка<select class="pose-select" data-photo="' + esc(p.id) + '">' + options + '</select></label><button type="button" class="btn small danger" data-action="remove-photo" data-photo="' + esc(p.id) + '">Убрать</button></div></figure>';
  }).join("") + "</div>";
}
function editorHTML() {
  const del = draft.isNew ? "" : '<button type="button" class="btn danger" data-action="delete">Удалить дату</button>';
  return "<h1>" + (draft.isNew ? "Новый замер" : esc(longDate(draft.originalDate))) + "</h1>" +
    '<p class="lede">' + (ui.remote
      ? "Пустое поле значит, что это место сегодня не мерили. После «Сохранить» цифры попадут в базу, фото — в папку рядом с ней."
      : "Пустое поле значит, что это место сегодня не мерили. База на компьютере сейчас не открыта, поэтому запись останется в этом браузере.") + "</p>" +
    '<form class="editor" id="editor-form"><div class="stack">' +
    '<section class="group"><label class="field"><span class="label">Дата</span><input class="date" id="draft-date" type="date" value="' + esc(draft.date) + '" required></label></section>' +
    groupsHTML() +
    '<section class="group"><label class="field"><span class="label">Заметка</span><textarea class="text" id="draft-note">' + esc(draft.note) + "</textarea></label></section>" +
    '<div class="editor-actions"><div>' + del + '</div><div class="right"><button type="button" class="btn" data-action="cancel">Отмена</button><button type="submit" class="btn primary">Сохранить</button></div></div></div>' +
    '<aside class="photo-panel"><h2>Фото</h2><p class="help">Анфас, профиль и спина. Снимок сжимается и записывается вместе с замером.</p>' +
    '<div class="drop" id="drop"><strong>Добавить снимки</strong><span class="hint">Перетащите файлы сюда или выберите их на диске</span><button type="button" class="btn" data-action="pick-photos">Выбрать снимки</button><input id="photo-input" type="file" accept="image/*" multiple hidden></div>' +
    '<div id="photo-mount">' + photoTiles() + "</div></aside></form>";
}
function shell(body) {
  return '<main class="sheet"><header class="topbar"><div class="brand">Замеры<span>Журнал обхватов</span></div><div class="actions"><span id="status">' + esc(ui.status) + "</span>" +
    '<button type="button" class="btn" data-action="export">Скачать копию</button>' +
    '<button type="button" class="btn" data-action="import">Загрузить копию</button>' +
    '<button type="button" class="btn primary" data-action="go" data-hash="#/edit">Новый замер</button>' +
    '<input id="import-file" type="file" accept="application/json,.json" hidden></div></header>' + body + "</main>";
}
function render() {
  const y = window.scrollY;
  document.getElementById("app").innerHTML = shell(draft ? editorHTML() : journalHTML());
  if (!draft) window.scrollTo(0, y);
}

function go(hash) {
  if (dirty && !confirm("Есть несохранённые изменения. Уйти без сохранения?")) return;
  dirty = false;
  if (location.hash === hash) route();
  else location.hash = hash;
}
function route() {
  const hash = location.hash || "#/";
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

async function compress(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const max = 1400;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
async function addFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
  if (!files.length) {
    setStatus("Нужны файлы изображений");
    return;
  }
  setStatus("Сжимаю фото…");
  for (const file of files) {
    try {
      draft.photos.push({
        id: crypto.randomUUID(),
        pose: nextPose(draft.photos),
        name: file.name,
        dataUrl: await compress(file)
      });
    } catch (err) {
      setStatus("Не открылся файл " + file.name);
    }
  }
  dirty = true;
  const mount = document.getElementById("photo-mount");
  if (mount) mount.innerHTML = photoTiles();
  setStatus("Снимки добавлены. Нажмите «Сохранить», иначе они не запишутся.");
}
function readDraftFromForm() {
  draft.date = document.getElementById("draft-date").value;
  draft.note = document.getElementById("draft-note").value;
}
async function saveDraft(event) {
  event.preventDefault();
  readDraftFromForm();
  if (!draft.date) {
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
    kind: resolveKind(draft.kind, draft.values, draft.photos),
    note: draft.note.trim(),
    values: draft.values,
    photos: draft.photos
  };
  ensure(entry);
  if (draft.originalDate && draft.originalDate !== draft.date) {
    state.entries = state.entries.filter((e) => e.date !== draft.originalDate);
  }
  const index = state.entries.findIndex((e) => e.date === entry.date);
  if (index >= 0) state.entries[index] = entry;
  else state.entries.push(entry);
  dirty = false;
  const ok = await persist();
  if (!ok) {
    dirty = true;
    return;
  }
  location.hash = "#/";
}
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function exportState() {
  const copy = structuredClone(state);
  if (ui.remote) {
    for (const entry of copy.entries) {
      for (const photo of entry.photos || []) {
        if (!photo.url || photo.dataUrl) continue;
        const res = await fetch(photo.url);
        photo.dataUrl = await blobToDataUrl(await res.blob());
        delete photo.url;
      }
    }
  }
  const blob = new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "zamery-backup.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
  setStatus("Копия скачана. В ней цифры и фото.");
}
async function importState(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.entries)) throw new Error("format");
    delete data.commentary;
    data.entries.forEach(ensure);
    state = data;
    dirty = false;
    const ok = await persist();
    setStatus(ok ? (ui.remote ? "Копия записана в базу" : "Копия загружена в этот браузер") : "Копия не записалась");
    location.hash = "#/";
    route();
  } catch (err) {
    setStatus("Этот файл не похож на копию журнала");
  }
}

async function onClick(event) {
  const btn = event.target.closest("[data-action]");
  if (btn) {
    const action = btn.getAttribute("data-action");
    if (action === "go") go(btn.getAttribute("data-hash"));
    else if (action === "cancel") go("#/");
    else if (action === "export") exportState();
    else if (action === "import") document.getElementById("import-file").click();
    else if (action === "pick-photos") document.getElementById("photo-input").click();
    else if (action === "remove-photo" && draft) {
      draft.photos = draft.photos.filter((p) => p.id !== btn.getAttribute("data-photo"));
      dirty = true;
      document.getElementById("photo-mount").innerHTML = photoTiles();
    } else if (action === "delete" && draft && !draft.isNew) {
      if (!confirm("Удалить " + longDate(draft.originalDate) + "?")) return;
      state.entries = state.entries.filter((e) => e.date !== draft.originalDate);
      dirty = false;
      const ok = await persist();
      if (!ok) {
        dirty = true;
        return;
      }
      location.hash = "#/";
    }
    return;
  }
  if (event.target.closest("#drop")) document.getElementById("photo-input").click();
}
function onInput(event) {
  if (!draft) return;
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
  const t = event.target;
  if (t.id === "import-file" && t.files && t.files[0]) {
    importState(t.files[0]);
    t.value = "";
    return;
  }
  if (!draft) return;
  if (t.id === "draft-date") {
    draft.date = t.value;
    dirty = true;
  } else if (t.matches("[data-photo]")) {
    const photo = draft.photos.find((p) => p.id === t.getAttribute("data-photo"));
    if (photo) photo.pose = t.value;
    dirty = true;
  } else if (t.id === "photo-input") {
    addFiles(t.files);
    t.value = "";
  }
}
function onDrag(event) {
  const zone = event.target.closest && event.target.closest("#drop");
  if (!zone) return;
  event.preventDefault();
  if (event.type === "dragover") zone.classList.add("over");
  if (event.type === "dragleave") zone.classList.remove("over");
  if (event.type === "drop") {
    zone.classList.remove("over");
    addFiles(event.dataTransfer.files);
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
});
window.addEventListener("hashchange", route);
window.addEventListener("beforeunload", (event) => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});
loadState().then(route);
