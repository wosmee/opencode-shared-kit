#!/usr/bin/env node
// =============================================================
//  deckcheck — статическая проверка собранной колоды bento/slides
//
//  Запуск:
//    node deckcheck.js "E:/bento/deck2/Среднее_врет.bento.html"
//
//  Ловит то, что реально ломало колоды:
//    - незакрытые/неэкранированные данные внутри блока #bento-doc
//    - ссылки наружу (внешние src/href) и абсолютные URL
//    - элементы за границей слайда
//    - дубли id внутри слайда
//    - ассеты, на которые ссылаются элементы, но которых нет в assets
//    - веса шрифта, под которые не объявлено лицо (@font-face) —
//      браузер молча подставит системный шрифт
//    - тексты без speaker notes
//
//  Выход: код 1, если есть ошибки (severity=error).
// =============================================================
const fs = require("fs");

const deckPath = process.argv[2];
if (!deckPath) {
  console.log("использование: node deckcheck.js <путь к *.bento.html>");
  process.exit(2);
}

const errors = [];
const warns = [];
const infos = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);
const info = (m) => infos.push(m);

const html = fs.readFileSync(deckPath, "utf8");

// ---------- 1. блок документа ----------
const m = html.match(/<script type="application\/bento\+json" id="bento-doc">([\s\S]*?)<\/script>/);
if (!m) {
  console.log("ОШИБКА: блок #bento-doc не найден — это не документ bento/slides");
  process.exit(1);
}

// незаэкранированный "<" внутри JSON-строки ломает парсер документа в браузере
const rawBlock = m[1];
if (/<(?![\/])/.test(rawBlock.replace(/\\u003c/g, ""))) {
  const bad = rawBlock.match(/.{0,40}<(?![\/]).{0,40}/);
  warn('в блоке есть неэкранированный "<" — собирайте doc через .replace(/</g,"\\\\u003c"); фрагмент: ' + JSON.stringify(bad && bad[0]));
}

let doc;
try {
  doc = JSON.parse(rawBlock.replace(/\\u003c/g, "<"));
} catch (e) {
  console.log("ОШИБКА: блок #bento-doc не парсится как JSON: " + e.message);
  process.exit(1);
}

// ---------- 2. каркас документа ----------
if (doc.format !== "bento/slides") warn('format = ' + JSON.stringify(doc.format) + ", ожидается \"bento/slides\"");
if (typeof doc.version !== "number") warn("нет version");
if (!doc.size || !doc.size.width || !doc.size.height) err("нет size {width,height} — без него не считается вёрстка");
const W = (doc.size && doc.size.width) || 1280;
const H = (doc.size && doc.size.height) || 720;
if (!Array.isArray(doc.slides) || !doc.slides.length) {
  console.log("ОШИБКА: слайдов нет");
  process.exit(1);
}
if (!doc.theme) warn("нет theme — палитра/шрифт по умолчанию подставится неявно");

// ---------- 3. шрифты: объявленные лица vs используемые веса ----------
const fontAssets = {};
for (const f of doc.fonts || []) {
  if (!f.asset || !f.family) {
    err("в fonts[] запись без family/asset: " + JSON.stringify(f));
    continue;
  }
  if (!doc.assets || !doc.assets[f.asset]) err('fonts[] ссылается на несуществующий ассет "' + f.asset + '"');
  if (!fontAssets[f.family]) fontAssets[f.family] = [];
  fontAssets[f.family].push(f.weight || 400);
}
if (!doc.fonts || !doc.fonts.length) info("шрифты не вшиты — браузер возьмёт системные, у пользователя вид будет другим");

// какие веса запрошены элементами у каждого вшитого семейства
const wanted = {}; // family -> weight -> count
const allTexts = [];
for (const s of doc.slides) {
  for (const e of s.elements || []) {
    if (e.type !== "text") continue;
    allTexts.push(e);
    if (!e.fontFamily) continue;
    const first = String(e.fontFamily).split(",")[0].trim().replace(/^['"]|['"]$/g, "");
    if (!fontAssets[first]) continue;
    const w = e.fontWeight || 400;
    wanted[first] = wanted[first] || {};
    wanted[first][w] = (wanted[first][w] || 0) + 1;
  }
}
for (const fam of Object.keys(wanted)) {
  const declared = fontAssets[fam];
  for (const w of Object.keys(wanted[fam])) {
    if (declared.indexOf(Number(w)) < 0) {
      const nearest = declared.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
      warn(
        fam + ": запрошен вес " + w + " (" + wanted[fam][w] + " элементов), объявлен только " +
        declared.join("/") + " — браузер подставит ближайшее лицо (" + nearest + "). " +
        "Для PDF объявляйте лицо под каждый используемый вес."
      );
    }
  }
}

// ---------- 4. слайды ----------
const ids = new Set();
doc.slides.forEach((s, i) => {
  const tag = "слайд " + (i + 1) + " (" + (s.name || s.id || "без имени") + ")";
  if (s.id && ids.has(s.id)) err(tag + ': повтор id слайда "' + s.id + '"');
  if (s.id) ids.add(s.id);
  if (!Array.isArray(s.elements) || !s.elements.length) warn(tag + ": нет элементов");

  const seen = new Set();
  for (const e of s.elements || []) {
    if (!e.id) err(tag + ": элемент без id — ломает морф и якоря комментариев");
    else if (seen.has(e.id)) err(tag + ': дубль id элемента "' + e.id + '" — выделение и морф ломаются');
    else seen.add(e.id);

    for (const k of ["x", "y", "w", "h"]) {
      if (typeof e[k] !== "number" || Number.isNaN(e[k])) err(tag + " / " + e.id + ": поле " + k + " не число");
    }
    if (typeof e.x === "number" && typeof e.w === "number" &&
        (e.x < -1 || e.y < -1 || e.x + e.w > W + 1 || e.y + e.h > H + 1)) {
      warn(tag + " / " + e.id + ": выходит за холст " + W + "x" + H +
        " (x=" + e.x + " y=" + e.y + " w=" + e.w + " h=" + e.h + ")");
    }
    if (e.type === "image") {
      const src = String(e.src || "");
      if (!src) err(tag + " / " + e.id + ": image без src");
      else if (src.indexOf("asset:") === 0 && !(doc.assets && doc.assets[src.slice(6)])) {
        err(tag + " / " + e.id + ': ссылается на несуществующий ассет "' + src.slice(6) + '"');
      } else if (src.indexOf("data:") !== 0 && src.indexOf("asset:") !== 0) {
        err(tag + " / " + e.id + ": картинка не вшита (не data:/asset:) — на другом устройстве не покажется");
      }
    }
    if (e.type === "table" && !e.fontFamily) {
      warn(tag + " / " + e.id + ": у таблицы не задан fontFamily — уйдёт в системный serif (Times), " +
        "и PDF будет отличаться от презентации");
    }
    if (e.type === "text" && e.html && /["']["']/.test(String(e.html))) {
      info(tag + " / " + e.id + ": в html есть кавычки — проверьте, что они не ломают инлайновые стили");
    }
  }

  if (!s.notes || String(s.notes).length < 20) {
    warn(tag + ": нет speaker notes (или короче 20 символов)");
  }
});

// ---------- 5. самодостаточность файла ----------
const extRefs = [...html.matchAll(/(?:src|href)\s*=\s*["'](https?:\/\/[^"']+|\.\/[^"']+|\/[^"']+)["']/g)]
  .map((x) => x[1])
  .filter((u) => u.indexOf("http") === 0);
if (extRefs.length) err("внешние ссылки: " + JSON.stringify([...new Set(extRefs)].slice(0, 5)));

const scriptSrc = [...html.matchAll(/<script[^>]+src=/g)].length;
if (scriptSrc) err("подключены внешние скрипты (" + scriptSrc + ") — файл не самодостаточен");

const urls = [...new Set([...html.matchAll(/https?:\/\/[a-zA-Z0-9.\-\/]+/g)].map((x) => x[0]))];
if (urls.length) info("абсолютные URL в тексте (для атрибуции это нормально): " + JSON.stringify(urls.slice(0, 5)));

const imgs = [...html.matchAll(/data:image\//g)].length;
const fonts = [...html.matchAll(/data:font\//g)].length;

// ---------- 6. отчёт ----------
console.log("файл:        " + deckPath);
console.log("размер:      " + (html.length / 1048576).toFixed(2) + " MB");
console.log("title:       " + (doc.title || "(нет)"));
console.log("холст:       " + W + "x" + H);
console.log("слайдов:     " + doc.slides.length + "  элементов: " + doc.slides.reduce((n, s) => n + (s.elements || []).length, 0));
console.log("ассеты:      " + Object.keys(doc.assets || {}).length + " (" + imgs + " картинок, " + fonts + " шрифтов вшито)");
console.log("шрифты:      " + (Object.keys(fontAssets).map((f) => f + " " + fontAssets[f].join("/")).join(", ") || "нет"));
console.log("порядок:     " + doc.slides.map((s) => s.name || s.id).join(" → "));
console.log("");
for (const e of errors) console.log("ОШИБКА  " + e);
for (const w of warns) console.log("ПРЕДУПР " + w);
if (!errors.length && !warns.length) console.log("чисто: ошибок и предупреждений нет");
if (infos.length) {
  console.log("");
  for (const i of infos) console.log("инфо    " + i);
}
console.log("");
console.log("итог: ошибок " + errors.length + ", предупреждений " + warns.length);
process.exit(errors.length ? 1 : 0);
