#!/usr/bin/env node
// =============================================================
//  render-pdf-pages — рендер КАЖДОЙ страницы PDF в jpg.
//  Единственная надёжная визуальная проверка ReportLab-колод
//  (deckcheck.js и bento.validate() их не видят).
//
//  Запуск:
//    node render-pdf-pages.js "E:\bento\tesla\Никола_Тесла.pdf" [ещё.pdf ...]
//  Вывод: <TMP_DIR>\pdf-pages\<slug>-<N>.jpg, где slug —
//  ASCII-часть имени файла (кириллица → _, поэтому slug задаётся
//  первым латинским фрагментом или порядком аргумента).
//
//  Зависимости берутся из E:\bento\einstein\tmp-tools\node_modules
//  (pdfjs-dist + @napi-rs/canvas). Если каталога нет — npm install
//  pdfjs-dist @napi-rs/canvas в любой папке на E: и поправь NM ниже.
// =============================================================
const fs = require("fs");
const path = require("path");
const NM = process.env.PDF_TOOLS_NM || "E:/bento/einstein/tmp-tools/node_modules";
const { createCanvas, ImageData } = require(NM + "/@napi-rs/canvas");
globalThis.ImageData = ImageData;
const pdfjs = require(NM + "/pdfjs-dist/legacy/build/pdf.mjs");

const targets = process.argv.slice(2);
if (!targets.length) { console.log("usage: node render-pdf-pages.js <file.pdf> [...]\n"); process.exit(2); }

function slug(p, i) {
  const base = path.basename(p, ".pdf");
  const ascii = base.replace(/[^A-Za-z0-9_-]+/g, "").replace(/^_+|_+$/g, "");
  return ascii || ("deck" + (i + 1));
}

(async () => {
  const outdir = "<TMP_DIR>/pdf-pages";
  fs.mkdirSync(outdir, { recursive: true });
  for (let i = 0; i < targets.length; i++) {
    const pdf = targets[i];
    const data = new Uint8Array(fs.readFileSync(pdf));
    const doc = await pdfjs.getDocument({ data, useSystemFonts: true, isEvalSupported: false }).promise;
    const s = slug(pdf, i);
    const files = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const vp = page.getViewport({ scale: 1.5 });
      const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
      const ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const f = path.join(outdir, s + "-" + n + ".jpg");
      fs.writeFileSync(f, canvas.toBuffer("image/jpeg", 82));
      files.push(f + "  " + fs.statSync(f).size);
    }
    console.log(pdf, "-> pages:", doc.numPages);
    console.log("  " + files.join("\n  "));
    // предупреждение о дублях: одинаковые страницы = битый прогон (грабля 9)
    const crypto = require("crypto");
    const hashes = files.map(x => crypto.createHash("md5").update(fs.readFileSync(x.split("  ")[0])).digest("hex"));
    const uniq = new Set(hashes).size;
    if (uniq < hashes.length) console.log("  !! ВНИМАНИЕ: часть страниц идентична (" + uniq + " из " + hashes.length + ") — проверка глазами будет фиктивной");
  }
})().catch(e => { console.error("FAIL", e.message); process.exit(1); });
