# Формат документа bento/slides

Проверено на живых колодах (10 и 24 слайда). Версия схемы — `version: 1`.
Официальная схема: https://bento.page/schema/slides.json

## Как устроен файл

`.bento.html` — самодостаточная HTML-страница:

1. Head с уведомлениями о лицензиях (MIT + встроенные библиотеки). Не трогать.
2. `<script type="application/bento+json" id="bento-doc">…</script>` — **весь документ** как JSON.
3. Движок (reveal.js, moveable и т.д.) — инлайн, внутри оболочки.

Оболочка `Bento_Slides.bento.html` содержит пустой тег `#bento-doc`; сборщик подменяет его.

## Экранирование

JSON кладётся в HTML внутри `<script>`, поэтому **любой `<` в строках** надо записать как `\u003c`, иначе `</script>` в тексте слайда закроет тег и документ развалится:

```js
const escaped = JSON.stringify(doc).replace(/</g, "\\u003c");
```

При чтении обратно: `JSON.parse(block.replace(/\\u003c/g,"<"))`.

## Каркас документа

```json
{
  "format": "bento/slides",
  "version": 1,
  "docId": "<uuid>",
  "title": "Название презентации",
  "size": { "width": 1280, "height": 720 },
  "modified": "<ISO-8601>",
  "assets": { "<ключ>": "data:image/jpeg;base64,…", "<шрифт>": "data:font/ttf;base64,…" },
  "fonts":  [ { "family": "Literata", "asset": "lit800", "weight": 800 } ],
  "theme":  { "background": "#F7F4EE", "color": "#14202E", "accent": "#B23A2E",
              "fontFamily": "system-ui, …", "chartPalette": ["#B23A2E", "…"] },
  "slides": [ … ]
}
```

Ассеты адресуются из элементов как `"src": "asset:crowd"`. Прямые `data:`-URI тоже работают, но раздувают JSON.

## Слайд

```json
{ "id": "s1", "name": "Титул", "background": "#F7F4EE",
  "transition": "fade", "notes": "что говорить", "elements": [ … ] }
```

- `stateOf` (в некоторых колодах) — слайд-состояние для интерактива. В докладах без интерактива не нужен.
- `notes` — speaker notes. Пустые заметки замечаются при проверке.

## Элемент: текст

```json
{ "id":"big", "type":"text", "x":96,"y":170,"w":620,"h":190,
  "rotation":0, "opacity":1,
  "html":"Среднее<br/>врёт",
  "fontSize":92, "fontFamily":"\"Literata\", Georgia, serif", "fontWeight":800,
  "color":"#14202E", "align":"left", "valign":"top", "lineHeight":1.0,
  "letterSpacing":3.2,
  "role":"title",
  "fx": { "enter":"fade-up", "order":0 } }
```

Оформление задаётся **инлайн**, без CSS-классов. `align` — по горизонтали, `valign` — `top|middle|bottom`.
`role:"title"` помечает заголовок (используется движком и проверками).
Отступы считай от холста 1280×720, безопасное поле — 96 px.

Если в инлайновом стиле семейство содержит двойные кавычки (`"Segoe UI"`), при генерации HTML их надо заменить на одинарные — иначе атрибут `style="…"` закроется раньше времени.

## Элемент: фигура

```json
{ "id":"bar", "type":"shape", "shape":"rect", "x":96,"y":388,"w":96,"h":6,
  "fill":"#B23A2E", "stroke":"none", "strokeWidth":0, "radius":3 }
```

`shape`: `rect` или `ellipse`. `fill`/`stroke` — цвет или `none`. `radius` — скругление.

## Элемент: изображение

```json
{ "id":"photo", "type":"image", "x":760,"y":0,"w":520,"h":720,
  "src":"asset:crowd", "fit":"cover", "radius":0,
  "fx": { "ambient":"kenburns", "ken": { "dir":"drift", "scale":1.07, "duration":26 } } }
```

`fit`: `cover` (обрезает по краям) или `contain` (вписывает целиком).
Для фотографии во весь правый край: `x:760, w:520` при холсте 1280×720.

## Элемент: таблица

```json
{ "id":"tbl", "type":"table", "x":96,"y":262,"w":680,"h":186,
  "columns":[{"w":1.35},{"w":0.85},{"w":0.85},{"w":0.95}],
  "rows":[ {"cells":[{"html":"Дерек Джитер"},{"html":"0,250"},{"html":"0,314"},
                     {"html":"0,310","bold":true,"color":"#B23A2E"}]} ],
  "header":true,
  "style": { "headerBg":"#14202E","headerColor":"#FFFFFF",
             "zebra":"rgba(20,32,46,0.06)","borderColor":"rgba(20,32,46,0.12)",
             "borderWidth":1,"cellPadX":18,"cellPadY":14,"fontSize":19,
             "color":"#3B4A5C","radius":10 } }
```

`columns[].w` — относительные доли ширины, не пиксели. Первая строка при `header:true` — шапка.
`fontFamily` у таблицы не описывается схемой напрямую, но его надо задавать при экспорте в HTML/PDF, иначе таблица уйдёт в системный serif.

## Проверка в браузере

Движок отдаёт объект для валидации:

```js
window.bento.validate()   // { ok, counts:{error,warning,info}, findings:[…] }
window.bento.doc          // текущий документ
```

Типичные `code` в findings: `text-overflow`, `duplicate-id`, `overridden-enter-fx`, `chart-key-ignored`.
