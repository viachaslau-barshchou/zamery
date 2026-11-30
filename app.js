const SEED = {
  savedAt: "2026-11-29T20:23:00.000Z",
  commentary: "С 28 сентября по 29 ноября талия уменьшилась на 1 см: 80 → 79. Весь этот сантиметр ушёл до 27 октября. С 27 октября по 29 ноября талия стоит на 79.\n\nЖивот как окружность записан дважды, 20 и 29 ноября: оба раза 85 см. За эти девять дней лента не сдвинулась. До 20 ноября замера живота нет, поэтому съёмку 19 октября с лентой живота сопоставить нельзя.\n\nГрудь растёт ровно: 92, затем 93, затем 94. Бицепс правый 29 → 30 → 31. Левый 28 → 29,5 → 31,5: левая рука догнала правую и стала толще. Бёдра прибавили 0,5 и 1 см и сравнялись на 54. Ягодицы 27 октября были 94, 29 ноября — 95. Сентябрьские 95 помечены вопросом, на них лучше не опираться.\n\nФото и лента смотрят на живот в разные окна. С 19 октября по 29 ноября на снимках верх живота стал ровнее, нижний выступ короче и сидит ниже. 14 ноября — промежуточная съёмка: от октября сдвиг уже есть, к 29 ноября он яснее, в основном в верхней части живота. Окружность «живот» в октябре не мерялась, поэтому этот сдвиг лента не фиксирует. Там, где дата совпала, лента и фото не спорят: с 20 по 29 ноября окружность та же, 85 см, а шаг на фото за эти две недели меньше, чем за весь срок с октября, и лента его не поймала. Выступ менялся по форме сильнее, чем по сантиметру.\n\nЧасть октябрьского вида — осанка. На всех боковых кадрах поясница прогнута, таз подан вперёд, и живот из-за этого выносится вперёд. С руками вверх стенка живота уплощается: 29 ноября середина уже почти ровная, остаётся складка над резинкой. Значит, оставшийся выступ — это нижний жир плюс стойка, а не жёсткий шар, который не меняется в растяжке.",
  entries: [
    {
      date: "2026-09-28",
      kind: "measure",
      note: "Первый обмер. Фото в этот день нет. Ягодицы записаны с вопросом.",
      values: { chest: 92, bicepR: 29, bicepL: 28, waist: 80, thighL: 53.5, thighR: 53, glutes: 95 },
      uncertain: { glutes: true },
      photos: []
    },
    {
      date: "2026-10-19",
      kind: "photo",
      note: "Съёмка около 12:45. Обмера в этот день нет. В профиль живот ещё сплошная дуга от нижней части груди, сильнее всего вынесен вперёд над резинкой. Поясница прогнута. Спереди талия мягкая, по бокам есть полнота, грудь мягкая.",
      values: {},
      uncertain: {},
      photos: []
    },
    {
      date: "2026-10-27",
      kind: "measure",
      note: "Обмер без фото, через 8 дней после съёмки 19 октября. Талия уже 79.",
      values: { chest: 93, bicepR: 30, bicepL: 29.5, waist: 79, thighR: 54, thighL: 53.5, glutes: 94 },
      uncertain: {},
      photos: []
    },
    {
      date: "2026-11-14",
      kind: "photo",
      note: "Съёмка около 10:46. Верх живота чуть ровнее, чем 19 октября, нижний выступ на месте. Свет в этот день боковой и тёплый, тень под животом глубже, чем на двух других съёмках. С руками вверх середина живота ещё полнее, чем 29 ноября.",
      values: {},
      uncertain: {},
      photos: []
    },
    {
      date: "2026-11-20",
      kind: "measure",
      note: "Только живот. Первая точка по этому замеру, с октябрём сравнивать нечего.",
      values: { belly: 85 },
      uncertain: {},
      photos: []
    },
    {
      date: "2026-11-29",
      kind: "both",
      note: "Съёмка около 10:58 и полный обмер в тот же день. Талия 79 и живот 85 — как в прошлый раз, когда их мерили. Грудь и бицепсы выросли. На фото верх живота ровнее, чем 19 октября, нижний валик короче и ниже. С руками вверх середина почти плоская, остаётся складка над резинкой.",
      values: { glutes: 95, chest: 94, belly: 85, bicepL: 31.5, bicepR: 31, thighL: 54, thighR: 54, waist: 79 },
      uncertain: {},
      photos: []
    }
  ]
};

const METRICS = [
  { id: "waist", label: "Талия", lowerIsBetter: true, color: "#1c1916" },
  { id: "belly", label: "Живот", lowerIsBetter: true, color: "#8d3b2a" },
  { id: "chest", label: "Грудь", lowerIsBetter: false, color: "#1d5a42" },
  { id: "glutes", label: "Ягодицы", lowerIsBetter: false, color: "#7a5b2e" },
  { id: "bicepR", label: "Бицепс, правый", lowerIsBetter: false, color: "#1c1916" },
  { id: "bicepL", label: "Бицепс, левый", lowerIsBetter: false, color: "#2c5570" },
  { id: "thighR", label: "Бедро, правое", lowerIsBetter: false, color: "#1c1916" },
  { id: "thighL", label: "Бедро, левое", lowerIsBetter: false, color: "#2c5570" },
  { id: "weight", label: "Вес, кг", lowerIsBetter: false, color: "#1c1916", unit: "кг" }
];
const POSES = [
  { id: "front", label: "Анфас" },
  { id: "side", label: "Профиль" },
  { id: "back", label: "Спина" },
  { id: "up", label: "Руки вверх" },
  { id: "other", label: "Другое" }
];
const CONTROL_POSES = ["front", "side", "back"];
const KIND_LABEL = { measure: "обмер", photo: "фото", both: "обмер и фото" };
const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const CHARTS = [
  { title: "Талия", ids: ["waist"] },
  { title: "Живот", ids: ["belly"] },
  { title: "Грудь и ягодицы", ids: ["chest", "glutes"] },
  { title: "Бицепс", ids: ["bicepR", "bicepL"] },
  { title: "Бедро", ids: ["thighR", "thighL"] }
];

let state = structuredClone(SEED);
let draft = null;
let dirty = false;
const ui = { view: "overview", status: "" };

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
function signed(n) {
  if (n == null || Number.isNaN(n)) return "—";
  const body = fmt(Math.abs(n));
  if (n > 0) return "+" + body;
  if (n < 0) return "−" + body;
  return "0";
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
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}
function poseLabel(id) {
  const pose = POSES.find((p) => p.id === id);
  return pose ? pose.label : id;
}
function metricById(id) { return METRICS.find((m) => m.id === id); }
function sorted() {
  return state.entries.slice().sort((a, b) => a.date.localeCompare(b.date));
}
function entryByDate(date) {
  return state.entries.find((e) => e.date === date) || null;
}
function ensure(entry) {
  entry.values = entry.values || {};
  entry.uncertain = entry.uncertain || {};
  entry.photos = entry.photos || [];
  entry.note = entry.note || "";
  entry.kind = entry.kind || "measure";
}
function series(id) {
  return sorted()
    .filter((e) => e.values && e.values[id] != null)
    .map((e) => ({ date: e.date, value: Number(e.values[id]), uncertain: !!(e.uncertain && e.uncertain[id]) }));
}
function firstLast(id) {
  const s = series(id);
  if (!s.length) return null;
  return { first: s[0], last: s[s.length - 1], points: s.length };
}
function deltaClass(id, delta) {
  if (delta == null || delta === 0) return "";
  const metric = metricById(id);
  if (metric && metric.lowerIsBetter) return delta < 0 ? "good" : "bad";
  if (id === "chest" || id === "bicepR" || id === "bicepL") return delta > 0 ? "good" : "bad";
  return "";
}
function bicepAvg(entry) {
  const a = entry.values.bicepR;
  const b = entry.values.bicepL;
  if (a == null && b == null) return null;
  if (a == null) return Number(b);
  if (b == null) return Number(a);
  return (Number(a) + Number(b)) / 2;
}
function hasValues(values) {
  return METRICS.some((m) => values && values[m.id] != null);
}
function inferKind(values, photos) {
  const valuesOn = hasValues(values);
  const photosOn = photos && photos.length > 0;
  if (valuesOn && photosOn) return "both";
  if (photosOn) return "photo";
  return "measure";
}
function numsLine(entry) {
  const parts = METRICS.filter((m) => entry.values && entry.values[m.id] != null).map((m) => {
    const mark = entry.uncertain && entry.uncertain[m.id] ? "?" : "";
    return m.label + " " + fmt(entry.values[m.id]) + mark;
  });
  return parts.length ? parts.join(" · ") : "Без ленты";
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}
function dayWord(n) {
  const x = Math.abs(n) % 100;
  const y = x % 10;
  if (x > 10 && x < 20) return "дней";
  if (y === 1) return "день";
  if (y > 1 && y < 5) return "дня";
  return "дней";
}
function nearestMeasure(entry) {
  let best = null;
  let bestAbs = Infinity;
  sorted().forEach((other) => {
    if (other.date === entry.date || other.kind === "photo") return;
    const gap = daysBetween(entry.date, other.date);
    if (Math.abs(gap) < bestAbs) {
      bestAbs = Math.abs(gap);
      best = { entry: other, gap };
    }
  });
  return best;
}
function nearText(entry) {
  if (entry.kind === "both") return "Обмер в этот же день.";
  if (entry.kind === "measure") return "";
  const near = nearestMeasure(entry);
  if (!near) return "";
  if (near.gap === 0) return "Обмер в этот же день.";
  const when = near.gap > 0
    ? "через " + near.gap + " " + dayWord(near.gap)
    : "за " + Math.abs(near.gap) + " " + dayWord(near.gap) + " до этой даты";
  return "Ближайший обмер — " + longDate(near.entry.date) + ", " + when + ".";
}
function previousValue(date, id, skipDate) {
  const list = sorted().filter((e) => e.date !== skipDate && e.date < date && e.values[id] != null);
  if (!list.length) return null;
  const last = list[list.length - 1];
  return { date: last.date, value: last.values[id] };
}
function photoByPose(entry, pose) {
  return (entry.photos || []).find((p) => p.pose === pose) || null;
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
async function loadState() {
  try {
    const saved = await idbGet("state");
    if (saved && Array.isArray(saved.entries)) state = saved;
    else state = structuredClone(SEED);
  } catch (err) {
    state = structuredClone(SEED);
    ui.status = "Браузер не сохранил данные, журнал держится до закрытия вкладки";
  }
  state.entries.forEach(ensure);
}
async function persist() {
  state.savedAt = new Date().toISOString();
  try {
    await idbSet("state", state);
    setStatus("Сохранено в этом браузере");
  } catch (err) {
    setStatus("Не удалось записать данные в браузер");
  }
}
function setStatus(text) {
  ui.status = text;
  const el = document.getElementById("status");
  if (el) el.textContent = text;
}

function cardHTML(title, focus, number, klass, sub) {
  return '<article class="card' + (focus ? " focus" : "") + '"><p class="k">' + esc(title) +
    '</p><p class="n ' + klass + '">' + number + '</p><p class="s">' + sub + "</p></article>";
}
function rangeSub(id) {
  const fl = firstLast(id);
  const unit = id === "weight" ? " кг" : " см";
  if (!fl) return "пока нет замера";
  if (fl.points === 1) return fmt(fl.first.value) + unit + " · " + shortDate(fl.first.date) + " · одна точка";
  const extra = fl.first.uncertain ? " · первая точка под вопросом" : "";
  return fmt(fl.first.value) + " → " + fmt(fl.last.value) + unit + " · " + shortDate(fl.first.date) + "–" + shortDate(fl.last.date) + extra;
}
function heroCards() {
  const waist = firstLast("waist");
  const belly = firstLast("belly");
  const chest = firstLast("chest");
  const arms = sorted().map((e) => ({ date: e.date, value: bicepAvg(e) })).filter((p) => p.value != null);
  const armDelta = arms.length >= 2 ? arms[arms.length - 1].value - arms[0].value : null;
  const armSub = arms.length >= 2
    ? fmt(arms[0].value) + " → " + fmt(arms[arms.length - 1].value) + " см · среднее двух рук"
    : "пока нет пары замеров";
  const waistDelta = waist && waist.points > 1 ? waist.last.value - waist.first.value : null;
  const bellyDelta = belly && belly.points > 1 ? belly.last.value - belly.first.value : null;
  const chestDelta = chest && chest.points > 1 ? chest.last.value - chest.first.value : null;
  return [
    cardHTML("Талия", false, waistDelta == null ? "—" : signed(waistDelta), deltaClass("waist", waistDelta), rangeSub("waist")),
    cardHTML("Живот", true, bellyDelta == null ? (belly ? fmt(belly.first.value) : "—") : signed(bellyDelta), deltaClass("belly", bellyDelta), rangeSub("belly")),
    cardHTML("Грудь", false, chestDelta == null ? "—" : signed(chestDelta), deltaClass("chest", chestDelta), rangeSub("chest")),
    cardHTML("Бицепс", false, armDelta == null ? "—" : signed(armDelta), deltaClass("bicepR", armDelta), armSub)
  ].join("");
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
function chartSVG(spec) {
  const dates = sorted().map((e) => e.date);
  const present = spec.ids.map((id) => ({ id, points: series(id) })).filter((s) => s.points.length);
  if (!present.length || !dates.length) return "";
  const W = 640;
  const H = 268;
  const pad = { l: 44, r: 14, t: 14, b: 46 };
  const vals = present.flatMap((s) => s.points.map((p) => p.value));
  let yMin = Math.min.apply(null, vals);
  let yMax = Math.max.apply(null, vals);
  if (yMin === yMax) { yMin -= 1; yMax += 1; }
  const span = yMax - yMin;
  yMin -= span * 0.2;
  yMax += span * 0.25;
  const t0 = Date.parse(dates[0] + "T00:00:00Z");
  const t1 = Date.parse(dates[dates.length - 1] + "T00:00:00Z");
  const xOf = (date) => {
    if (t1 === t0) return (pad.l + W - pad.r) / 2;
    return pad.l + (Date.parse(date + "T00:00:00Z") - t0) / (t1 - t0) * (W - pad.l - pad.r);
  };
  const yOf = (v) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  const step = niceStep(yMax - yMin);
  let grid = "";
  for (let v = Math.ceil(yMin / step) * step; v <= yMax + 1e-6; v += step) {
    const y = yOf(Math.round(v * 10) / 10);
    grid += '<line x1="' + pad.l + '" y1="' + y.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + y.toFixed(1) + '" stroke="#e6dfd4"></line>';
    grid += '<text x="' + (pad.l - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6f685e">' + esc(fmt(v)) + "</text>";
  }
  const placed = [];
  let guides = "";
  dates.forEach((date) => {
    const entry = entryByDate(date);
    const photo = entry && (entry.kind === "photo" || entry.kind === "both" || (entry.photos && entry.photos.length));
    const x = xOf(date);
    let y = H - 28;
    if (placed.some((p) => Math.abs(p.x - x) < 44 && p.y === y)) y = H - 14;
    placed.push({ x, y });
    guides += '<line x1="' + x.toFixed(1) + '" y1="' + pad.t + '" x2="' + x.toFixed(1) + '" y2="' + (H - pad.b) + '" stroke="' + (photo ? "#b7aa9a" : "#eee6dc") + '"' + (photo ? ' stroke-dasharray="3 3"' : "") + "></line>";
    guides += '<text x="' + x.toFixed(1) + '" y="' + y + '" text-anchor="middle" font-size="11" fill="#6f685e">' + esc(shortDate(date)) + "</text>";
  });
  const lines = present.map((s) => {
    const color = metricById(s.id).color;
    const d = s.points.map((p, i) => (i ? "L" : "M") + xOf(p.date).toFixed(1) + "," + yOf(p.value).toFixed(1)).join("");
    const dots = s.points.map((p) => {
      const fill = p.uncertain ? "#f6f2eb" : color;
      const label = longDate(p.date) + ": " + fmt(p.value);
      return '<circle cx="' + xOf(p.date).toFixed(1) + '" cy="' + yOf(p.value).toFixed(1) + '" r="' + (p.uncertain ? 5.5 : 4) + '" fill="' + fill + '" stroke="' + color + '" stroke-width="2"><title>' + esc(label) + "</title></circle>";
    }).join("");
    return (s.points.length > 1 ? '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2"></path>' : "") + dots;
  }).join("");
  const legend = present.map((s) => '<span><i class="sw" style="background:' + metricById(s.id).color + '"></i>' + esc(metricById(s.id).label) + "</span>").join("");
  return '<section class="chart"><h3>' + esc(spec.title) + ', ' + (spec.ids[0] === "weight" ? "кг" : "см") + '</h3><div class="legend">' + legend +
    '</div><svg viewBox="0 0 ' + W + " " + H + '" role="img"><title>' + esc(spec.title) + "</title>" + grid + guides + lines + "</svg></section>";
}

function shotsHTML(photos, large) {
  if (!photos || !photos.length) return "";
  return '<div class="' + (large ? "trio" : "shots") + '">' + photos.map((p) => {
    return '<figure class="shot"><img src="' + esc(p.dataUrl) + '" alt="' + esc(poseLabel(p.pose)) + '"><figcaption><span class="who">' + esc(poseLabel(p.pose)) + "</span></figcaption></figure>";
  }).join("") + "</div>";
}
function comparisonHTML() {
  const dated = sorted().filter((e) => CONTROL_POSES.some((pose) => photoByPose(e, pose)));
  if (!dated.length) {
    return "<h2>Контрольные кадры</h2><p class=\"cap\">Здесь встанут анфас, профиль и спина, когда добавите их к замерам. Фото остаются в этом браузере.</p>";
  }
  const rows = CONTROL_POSES.map((pose) => {
    const cells = dated.map((e) => {
      const photo = photoByPose(e, pose);
      if (!photo) return '<div class="empty-cell">' + esc(longDate(e.date)) + "<br>нет кадра</div>";
      return '<figure class="shot"><img src="' + esc(photo.dataUrl) + '" alt="' + esc(longDate(e.date) + ", " + poseLabel(pose)) + '"><figcaption><span class="who">' + esc(longDate(e.date)) + '</span><span class="tie">' + esc(numsLine(e)) + "</span></figcaption></figure>";
    }).join("");
    return '<div class="pose"><h3>' + esc(poseLabel(pose)) + '</h3><div class="trio">' + cells + "</div></div>";
  }).join("");
  return "<h2>Контрольные кадры</h2><p class=\"cap\">Одинаковые стойки стоят рядом. Клик не нужен: кадр уже в журнале этой даты.</p>" + rows;
}
function missingBanner() {
  const missing = sorted().filter((e) => (e.kind === "photo" || e.kind === "both") && (!e.photos || !e.photos.length));
  if (!missing.length) return "";
  const links = missing.map((e) => '<button type="button" class="btn" data-action="go" data-hash="#/edit/' + esc(e.date) + '">' + esc(longDate(e.date)) + "</button>").join("");
  return '<div class="banner"><p>К этим съёмкам ещё не прикреплены фото. Они сохранятся только в этом браузере.</p><div class="links">' + links + "</div></div>";
}
function essayHTML() {
  const paras = String(state.commentary || "").split(/\n{2,}/).filter(Boolean);
  return '<div class="prose">' + paras.map((p) => "<p>" + esc(p) + "</p>").join("") + "</div>";
}
function overviewHTML() {
  return "<h1>Замеры</h1><p class=\"lede\">Цифры из ленты и контрольные фото в одном журнале. Живот и талия — разные обхваты.</p>" +
    '<section class="cards">' + heroCards() + "</section>" + missingBanner() + comparisonHTML() +
    "<h2>Живот: лента и фото</h2>" + essayHTML() +
    "<h2>Графики</h2><div class=\"charts\">" + CHARTS.map(chartSVG).join("") + "</div>" +
    '<p class="cap">По горизонтали дата, по вертикали единицы замера. Пунктир — день, где есть фото или отметка съёмки. Полый кружок — неточный замер.</p>';
}
function journalHTML() {
  const entries = sorted();
  const items = entries.map((e, i) => {
    const latest = i === entries.length - 1 ? " latest" : "";
    const near = nearText(e);
    return '<li class="' + esc(e.kind) + latest + '"><div class="when"><div class="d">' + esc(longDate(e.date)) +
      '</div><div class="badge">' + esc(KIND_LABEL[e.kind] || e.kind) + '</div><button type="button" class="linkish" data-action="go" data-hash="#/edit/' + esc(e.date) + '">Изменить</button></div><div><p class="nums">' +
      esc(numsLine(e)) + "</p>" + (near ? '<p class="near">' + esc(near) + "</p>" : "") +
      (e.note ? '<p class="note">' + esc(e.note) + "</p>" : "") + shotsHTML(e.photos, false) + "</div></li>";
  }).join("");
  return "<h1>Журнал</h1><p class=\"lede\">Каждая дата открывается в редактор: можно дописать обхват или заменить фото.</p><ol class=\"time\">" + items + "</ol>";
}

function blankDraft() {
  return {
    date: todayISO(),
    originalDate: "",
    isNew: true,
    kindTouched: false,
    kind: "measure",
    note: "",
    values: {},
    uncertain: {},
    photos: []
  };
}
function draftFrom(entry) {
  return {
    date: entry.date,
    originalDate: entry.date,
    isNew: false,
    kindTouched: true,
    kind: entry.kind,
    note: entry.note || "",
    values: Object.assign({}, entry.values),
    uncertain: Object.assign({}, entry.uncertain),
    photos: (entry.photos || []).map((p) => Object.assign({}, p))
  };
}
function fieldHTML(m) {
  const raw = draft.values[m.id];
  const value = raw == null ? "" : String(raw).replace(".", ",");
  const prev = previousValue(draft.date || "9999-99-99", m.id, draft.originalDate);
  const hint = prev ? '<span class="hint">было ' + esc(fmt(prev.value)) + " · " + esc(shortDate(prev.date)) + "</span>" : "";
  const on = draft.uncertain[m.id] ? " on" : "";
  return '<label class="field' + (m.id === "belly" ? " belly" : "") + '"><span class="k">' + esc(m.label) +
    '</span><span class="line"><input class="cell" data-metric="' + m.id + '" inputmode="decimal" value="' + esc(value) + '" autocomplete="off" aria-label="' + esc(m.label) + '">' +
    '<button type="button" class="q' + on + '" data-action="uncertain" data-metric="' + m.id + '" aria-pressed="' + !!draft.uncertain[m.id] + '" title="Неточный замер">?</button></span>' + hint + "</label>";
}
function photoTiles() {
  if (!draft.photos.length) return '<p class="cap">Пока пусто. Для сравнения живота достаточно анфаса, профиля и спины.</p>';
  return '<div class="photo-grid" id="photo-list">' + draft.photos.map((p) => {
    const options = POSES.map((pose) => '<option value="' + pose.id + '"' + (p.pose === pose.id ? " selected" : "") + ">" + esc(pose.label) + "</option>").join("");
    return '<figure class="tile"><img src="' + esc(p.dataUrl) + '" alt=""><div class="row"><select class="pose-select" data-photo="' + esc(p.id) + '" aria-label="Стойка">' + options +
      '</select><button type="button" class="linkish" data-action="remove-photo" data-photo="' + esc(p.id) + '">Убрать</button></div></figure>';
  }).join("") + "</div>";
}
function editorHTML() {
  const kinds = ["measure", "photo", "both"].map((k) => '<option value="' + k + '"' + (draft.kind === k ? " selected" : "") + ">" + esc(KIND_LABEL[k]) + "</option>").join("");
  const del = draft.isNew ? "" : '<button type="button" class="btn danger" data-action="delete">Удалить дату</button>';
  return "<h1>" + (draft.isNew ? "Новый замер" : esc(longDate(draft.originalDate))) + "</h1>" +
    '<p class="lede">Пустое поле не считается нулём. Знак вопроса помечает замер, в котором вы не уверены. Фото сжимаются и остаются в этом браузере.</p>' +
    '<form class="editor" id="editor-form">' +
    '<div><label class="field wide"><span class="k">Дата</span><input class="cell" id="draft-date" type="date" value="' + esc(draft.date) + '" required></label>' +
    '<label class="field wide"><span class="k">Что это</span><select class="kind" id="draft-kind">' + kinds + "</select></label>" +
    '<div class="fields">' + METRICS.map(fieldHTML).join("") + "</div>" +
    '<label class="field wide"><span class="k">Заметка</span><textarea class="text" id="draft-note">' + esc(draft.note) + "</textarea></label>" +
    '<div class="editor-actions"><div>' + del + '</div><div class="right"><button type="button" class="btn" data-action="cancel">Отмена</button><button type="submit" class="btn primary">Сохранить</button></div></div></div>' +
    '<div><div class="drop" id="drop"><strong>Добавить фото</strong><span class="hint">Перетащите сюда или нажмите и выберите несколько кадров</span><input id="photo-input" type="file" accept="image/*" multiple hidden></div>' +
    '<div id="photo-mount">' + photoTiles() + "</div></div></form>";
}

function shell(body) {
  return '<main class="sheet"><div class="topbar"><div><div class="brand">Журнал замеров</div><nav>' +
    '<button type="button" data-action="go" data-hash="#/" class="' + (ui.view === "overview" ? "on" : "") + '">Обзор</button>' +
    '<button type="button" data-action="go" data-hash="#/journal" class="' + (ui.view === "journal" ? "on" : "") + '">Журнал</button>' +
    '</nav></div><div class="actions"><span id="status">' + esc(ui.status) + "</span>" +
    '<button type="button" class="btn" data-action="export">Экспорт</button>' +
    '<button type="button" class="btn" data-action="import">Импорт</button>' +
    '<button type="button" class="btn primary" data-action="go" data-hash="#/edit">Новый замер</button>' +
    '<input id="import-file" type="file" accept="application/json,.json" hidden></div></div>' + body + "</main>";
}
function render() {
  const y = window.scrollY;
  const app = document.getElementById("app");
  let body = overviewHTML();
  if (ui.view === "journal") body = journalHTML();
  if (ui.view === "edit") body = editorHTML();
  app.innerHTML = shell(body);
  if (ui.view !== "edit") window.scrollTo(0, y);
}
function syncKind() {
  const kind = document.getElementById("draft-kind");
  if (!draft) return;
  const inferred = inferKind(draft.values, draft.photos);
  if (inferred === "both" || (draft.photos.length && draft.kind === "measure")) draft.kind = inferred;
  else if (!draft.kindTouched) draft.kind = inferred;
  if (kind) kind.value = draft.kind;
}
function refreshPhotos() {
  const mount = document.getElementById("photo-mount");
  if (mount) mount.innerHTML = photoTiles();
  syncKind();
}

function go(hash) {
  if (dirty && !confirm("Есть несохранённые изменения. Уйти без сохранения?")) return;
  dirty = false;
  if (location.hash === hash) route();
  else location.hash = hash;
}
function route() {
  const hash = location.hash || "#/";
  if (hash === "#/journal") {
    ui.view = "journal";
    draft = null;
  } else if (hash === "#/edit") {
    draft = blankDraft();
    dirty = false;
    ui.view = "edit";
  } else if (hash.startsWith("#/edit/")) {
    const date = hash.slice("#/edit/".length);
    const entry = entryByDate(date);
    if (!entry) {
      location.hash = "#/edit";
      return;
    }
    draft = draftFrom(entry);
    dirty = false;
    ui.view = "edit";
  } else {
    ui.view = "overview";
    draft = null;
  }
  render();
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
    setStatus("Нужны файлы изображений, лучше JPEG");
    return;
  }
  setStatus("Сжимаю фото…");
  for (const file of files) {
    try {
      const dataUrl = await compress(file);
      draft.photos.push({
        id: crypto.randomUUID(),
        pose: nextPose(draft.photos),
        name: file.name,
        dataUrl
      });
    } catch (err) {
      setStatus("Не открылся файл " + file.name);
    }
  }
  dirty = true;
  refreshPhotos();
  setStatus("Фото добавлены, сохраните замер");
}
function readDraftFromForm() {
  const date = document.getElementById("draft-date").value;
  const kind = document.getElementById("draft-kind").value;
  const note = document.getElementById("draft-note").value;
  draft.date = date;
  draft.kind = kind;
  draft.note = note;
}
function saveDraft(event) {
  event.preventDefault();
  readDraftFromForm();
  if (!draft.date) {
    setStatus("Нужна дата");
    return;
  }
  const clash = entryByDate(draft.date);
  if (clash && draft.date !== draft.originalDate) {
    setStatus("Замер на эту дату уже есть. Откройте его из журнала.");
    return;
  }
  if (!hasValues(draft.values) && !draft.photos.length && !draft.note.trim()) {
    setStatus("Добавьте хотя бы один обхват, фото или заметку");
    return;
  }
  const entry = {
    date: draft.date,
    kind: draft.kind || inferKind(draft.values, draft.photos),
    note: draft.note.trim(),
    values: draft.values,
    uncertain: draft.uncertain,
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
  persist();
  location.hash = "#/journal";
}
function exportState() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "zamery-backup.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
  setStatus("Файл экспорта скачан");
}
async function importState(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.entries)) throw new Error("format");
    data.entries.forEach(ensure);
    state = data;
    dirty = false;
    await persist();
    setStatus("Журнал импортирован");
    location.hash = "#/";
    route();
  } catch (err) {
    setStatus("Этот файл не похож на экспорт журнала");
  }
}

function onClick(event) {
  const btn = event.target.closest("[data-action]");
  if (!btn) {
    if (event.target.closest("#drop")) document.getElementById("photo-input").click();
    return;
  }
  const action = btn.getAttribute("data-action");
  if (action === "go") go(btn.getAttribute("data-hash"));
  else if (action === "cancel") go("#/journal");
  else if (action === "export") exportState();
  else if (action === "import") document.getElementById("import-file").click();
  else if (action === "uncertain" && draft) {
    const id = btn.getAttribute("data-metric");
    if (draft.uncertain[id]) delete draft.uncertain[id];
    else draft.uncertain[id] = true;
    dirty = true;
    btn.classList.toggle("on", !!draft.uncertain[id]);
    btn.setAttribute("aria-pressed", !!draft.uncertain[id]);
  } else if (action === "remove-photo" && draft) {
    draft.photos = draft.photos.filter((p) => p.id !== btn.getAttribute("data-photo"));
    dirty = true;
    refreshPhotos();
  } else if (action === "delete" && draft && !draft.isNew) {
    if (!confirm("Удалить " + longDate(draft.originalDate) + "?")) return;
    state.entries = state.entries.filter((e) => e.date !== draft.originalDate);
    dirty = false;
    persist();
    location.hash = "#/journal";
  }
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
    syncKind();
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
  } else if (t.id === "draft-kind") {
    draft.kind = t.value;
    draft.kindTouched = true;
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
