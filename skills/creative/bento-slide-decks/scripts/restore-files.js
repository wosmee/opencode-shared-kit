// =============================================================
//  restore-files — восстановление исходников из истории OpenCode.
//
//  Запуск:
//    node restore-files.js <sessionID> [каталог-вывода]
//    node restore-files.js --all [каталог-вывода]     # по всем сессиям
//
//  Идея: в базе OpenCode лежат тела файлов как патчи (Add/Update/Delete).
//  Их надо ПРОИГРАТЬ В ПОРЯДКЕ seq, как это делал бы редактор.
//  Выбор «самого длинного фрагмента» даёт СТАРУЮ версию: у Update в базе
//  хранятся только изменённые строки, а не файл целиком.
//
//  Ничего не перезаписывает: пишет в каталог вывода (по умолчанию
//  %TEMP%\opencode\restored) и печатает карту «файл -> исходный путь».
// =============================================================
const {DatabaseSync}=require("node:sqlite");
const fs=require("fs"),path=require("path");
const os=require("os");
const DB=path.join(os.homedir(),".local","share","opencode","opencode.db");
if(!fs.existsSync(DB)){ console.log("база не найдена: "+DB); process.exit(2); }
const db=new DatabaseSync(DB,{readOnly:true});

const argv=process.argv.slice(2);
const all=argv[0]==="--all";
const SIDs=all
  ? db.prepare("select id from session_v2").all().map(r=>r.id)
  : (argv[0]?[argv[0]]:[]);
if(!SIDs.length){
  console.log("использование: node restore-files.js <sessionID> [каталог]");
  console.log("               node restore-files.js --all [каталог]");
  process.exit(2);
}
const out=argv[1]||path.join(os.tmpdir(),"opencode","restored");
fs.mkdirSync(out,{recursive:true});

function applyHunks(lines,hunks){
  const res=lines.slice();
  let applied=0,failed=0;
  for(const h of hunks){
    const want=h.old.map(l=>l.replace(/\s+$/,""));
    let at=-1;
    for(let i=0;i<=res.length-want.length;i++){
      let ok=true;
      for(let j=0;j<want.length;j++) if(res[i+j].replace(/\s+$/,"")!==want[j]){ ok=false; break; }
      if(ok){ at=i; break; }
    }
    if(at<0){ failed++; continue; }
    res.splice(at,want.length,...h.neu);
    applied++;
  }
  return {res,applied,failed};
}

const files=new Map(); // имя -> {lines, srcPath, log[]}
for(const sid of SIDs){
  const rows=db.prepare("select seq,data from session_message where session_id=? order by seq").all(sid);
  for(const r of rows){
    let d; try{ d=JSON.parse(r.data); }catch(e){ continue; }
    const patches=[];
    (function walk(x){
      if(x&&typeof x==="object"){
        if(typeof x.patchText==="string") patches.push(x.patchText);
        if(x.metadata&&Array.isArray(x.metadata.files))
          for(const f of x.metadata.files) if(typeof f.patch==="string") patches.push(f.patch);
        for(const k of Object.keys(x)) walk(x[k]);
      }
    })(d);
    for(const p of patches){
      const m=p.match(/\*\*\* (Add|Update|Delete) File: ([^\r\n]+)/);
      if(!m) continue;
      const op=m[1], target=m[2].trim();
      const base=path.basename(target);
      if(!/^[A-Za-z0-9._-]{2,60}$/.test(base)) continue;
      // ключ — полный путь: у разных колод одноимённые build.js не должны смешаться
      const key=target.replace(/\\/g,"/").replace(/^[A-Za-z]:/,"").toLowerCase();
      const rec=files.get(key)||{lines:null,srcPath:target,base,log:[]};
      const body=p.split(/\r?\n/);
      if(op==="Add"){
        rec.lines=body.filter(l=>l.startsWith("+")).map(l=>l.slice(1));
        rec.log.push("Add@"+r.seq);
      }else if(op==="Delete"){
        rec.lines=null; rec.log.push("Delete@"+r.seq);
      }else{
        // разбираем хунки
        const hunks=[]; let cur=null;
        for(const line of body){
          if(line.startsWith("@@")){ cur={old:[],neu:[]}; hunks.push(cur); continue; }
          if(!cur) continue;
          if(line.startsWith("*** ")) continue;
          if(line.startsWith("-")) cur.old.push(line.slice(1));
          else if(line.startsWith("+")) cur.neu.push(line.slice(1));
          else if(line.startsWith(" ")){ cur.old.push(line.slice(1)); cur.neu.push(line.slice(1)); }
        }
        if(!rec.lines){ rec.log.push("Update-без-Add@"+r.seq); files.set(key,rec); continue; }
        const {res,applied,failed}=applyHunks(rec.lines,hunks);
        rec.lines=res;
        rec.log.push("Update@"+r.seq+" (+"+applied+"/-"+failed+")");
      }
      rec.srcPath=target;
      files.set(key,rec);
    }
  }
}
const summary=[];
for(const [key,rec] of files){
  if(!rec.lines) continue;
  const text=rec.lines.join("\n");
  // пишем с сохранением структуры пути, чтобы одноимённые файлы не перетирали друг друга
  const rel=rec.srcPath.replace(/\\/g,"/").replace(/^[A-Za-z]:/,"").replace(/^\//,"");
  const dest=path.join(out,rel);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,text,"utf8");
  summary.push({file:rec.base,chars:text.length,src:rec.srcPath,dest,log:rec.log.join(" ")});
}
summary.sort((a,b)=>b.chars-a.chars);
for(const s of summary) console.log(s.file.padEnd(20)+String(s.chars).padStart(7)+"  "+s.log);
if(!summary.length) console.log("в выбранных сессиях записанных файлов не найдено");
console.log("");
console.log("восстановлено файлов: "+summary.length+"  -> "+out);
console.log("карта путей в "+path.join(out,"_map.json"));
fs.writeFileSync(path.join(out,"_map.json"),
  JSON.stringify(summary.map(s=>({file:s.file,src:s.src,dest:s.dest,chars:s.chars,log:s.log})),null,1),"utf8");
