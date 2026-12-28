# Картинки и шрифты: рецепты, которые работают

## Картинки: только Wikimedia Commons и только по API

**Главная ловушка: не выдумывать имена файлов.** Придуманное «File:Foo bar.jpg» выглядит правдоподобно и падает только на скачивании. Ищи через API поиска, тогда имя приходит из ответа.

```
https://commons.wikimedia.org/w/api.php
  ?action=query&format=json
  &generator=search
  &gsrsearch=<filetype:bitmap запрос>&gsrnamespace=6&gsrlimit=25
  &prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=2200
```

- `gsrnamespace=6` — пространство «Файл».
- `iiurlwidth` — просить уменьшенное превью (меньше вес, быстрее).
- Для **API** обязателен `User-Agent` с контактом: `BentoCollegeDeck/1.0 (educational; <почта>)`.
- Для **скачивания файла** этого мало: `upload.wikimedia.org` отдаёт 403 на «голый» UA. Нужен браузерный UA плюс `Referer: https://commons.wikimedia.org/`. Отдельные файлы иногда отвечают 429 — это транзиент, повторить позже или взять другой файл, не менять рецепт.
- `thumb.wikimedia.org` принимает только стандартные ширины (1280/1920); самодельный `.../1200px-...` отвечает 400 «Use thumbnail sizes listed». Бери `ii.thumburl` из ответа API — там уже правильная ширина.

Отбор кандидата:

```js
filter(x => x.ii.width >= 1500 && x.ii.width > x.ii.height * 1.25)   // горизонталь
filter(x => /^(Public domain|CC0|CC BY|CC BY-SA|No restrictions|Attribution)/i.test(x.lic))
```

Что сохранять рядом с картинкой (нужно для слайда «Источники»):

| Поле | Откуда |
|---|---|
| `title` | `page.title` |
| `lic` | `imageinfo[0].extmetadata.LicenseShortName.value` |
| `artist` | `imageinfo[0].extmetadata.Artist.value` (снять HTML) |
| `page` | `https://commons.wikimedia.org/wiki/` + `encodeURIComponent(title.replace(/ /g,"_"))` |

Скачивать `imageinfo[0].url` (без `?utm_...`) с заголовками ниже; при 403/429 пробовать `imageinfo[0].thumburl`. Для `.tif` API отдаёт jpg-превью — это нормально.

```js
const headers = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "Referer": "https://commons.wikimedia.org/"
};
const r = await fetch(String(ii.url).split("?")[0], { headers });
```

Итог сверять по числу записей в `img-meta.json`: если запрошено 10, а записалось 8 — две картинки в колоде не появятся, и слайд «Источники» будет неполным.

### Подготовка кадра в ReportLab-колоде

Для скруглённой белой рамки без letterbox: Pillow cover-crop по пропорции рамки → RGBA-холст с `rounded_rectangle` и белым фоном → `putalpha(mask)` → `c.drawImage(path, x, y, w, h, mask="auto")`. Лёгкая унификация тона: `ImageEnhance.Color(...).enhance(0.9)`, `Contrast(...).enhance(1.03)`, JPEG quality 86. Оригиналы храни в `img\`, подготовленные — в `prepared\`.

### Подготовка кадра (HTML-пайплайн, ffmpeg)

Кроп 3:2 по центру + лёгкая унификация тона (ffmpeg):

```
-vf crop=iw:min(ih\,iw*2/3):0:(ih-min(ih\,iw*2/3))/2,
    scale='min(1800,iw)':-2:flags=lanczos,
    eq=saturation=0.94:contrast=1.04:brightness=0.015
```

`min(W,iw)` — не увеличивать апскейлом. `-q:v 4` — качество JPEG.

## Шрифты: TTF для встраивания

Google Fonts отдаёт **`.woff2`** современным браузерным UA и **`.ttf`** — старому. Практический вывод: запрашивай CSS с UA `curl/8.0` (или Android 2.x), иначе TTF-ссылок в ответе не будет вообще.

```js
https.get("https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,600;7..72,800&display=swap",
          {headers:{"User-Agent":"curl/8.0"}})
```

Проверено: `curl/8.0` и Android 2.x → ссылки `.ttf`; Chrome и Firefox → 14 ссылок `.woff2`.

Дополнительно: файл валиден как TTF, если первые 4 байта — `0x00010000` (`buffer.readUInt32BE(0).toString(16) === "10000"`).

### Почему вес лица критичен

Вшивая одно лицо (например, Literata 800), а запрашивая вес 700, браузер сам подставит ближайшее — 800. Презентация выйдет правильной. Но генератор PDF, который пишет `font-weight: 700` без объявленного лица, отдаёт строки в системный `Times New Roman` — и PDF перестаёт совпадать с HTML.

Поэтому перед экспортом собирай **все используемые веса** по элементам и объявляй `@font-face` под каждый, подставляя ближайший доступный TTF:

```js
for (const [family, weights] of usedWeights) {
  const pool = declared.filter(f => f.family === family);
  for (const w of weights) {
    const pick = pool.reduce((a,b) =>
      Math.abs((b.weight||400)-w) < Math.abs((a.weight||400)-w) ? b : a);
    faces.push(`@font-face{font-family:'${family}';font-weight:${w};
      src:url(${deck.assets[pick.asset]}) format('truetype')}`);
  }
}
```

### Загрузка перед печатью

`@font-face` со `src: url(data:…)` не загружается сам по себе: лицо остаётся `unloaded`, пока что-то не запросит глифы. Chrome в этом состоянии печатает подставленным шрифтом, и в PDF появляется `TimesNewRomanPSMT`.

Перед `Page.printToPDF`:

```js
await ev("document.fonts.ready.then(()=>1)");
await ev("Promise.all([...document.fonts].map(f=>f.load())).then(()=>1)");
// контроль
await ev("document.fonts.check('800 40px Literata')");   // ожидаем true
```

## Проверка готового PDF

```
node -e "const b=require('fs').readFileSync(process.argv[1]);const s=b.toString('latin1');
console.log('pages',(s.match(/\/Type\s*\/Page[^s]/g)||[]).length);
console.log('images',(s.match(/\/Subtype\s*\/Image/g)||[]).length);
console.log('fonts',[...new Set([...s.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+\-]+)/g)].map(m=>m[1]))].join(', '))" "путь.pdf"
```

Признаки нормы: число страниц = числу слайдов; в шрифтах нет `TimesNewRoman*`; число картинок ≈ числу уникальных изображений.

Частичное встраивание (сабсеты) даёт имена вида `BAAAAA+Literata-ExtraBold` — это нормально.
