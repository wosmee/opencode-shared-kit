#!/usr/bin/env node
// =============================================================
//  find-session — поиск сессий и файлов в базе OpenCode.
//
//  Запуск:
//    node find-session.js Черновик            # где упоминается строка
//    node find-session.js --files build.js    # в каких сессиях писался файл
//    node find-session.js --list              # последние сессии
//
//  База: %USERPROFILE%\.local\share\opencode\opencode.db
//  Сообщения сессии лежат в session_message.data (JSON).
// =============================================================
const path=require("path");
const os=require("os");
const fs=require("fs");
let DatabaseSync;
try{ ({DatabaseSync}=require("node:sqlite")); }
catch(e){
  console.log("нужен Node с модулем node:sqlite (Node 22+). Текущая версия: "+process.versions.node);
  process.exit(2);
}

const DB=path.join(os.homedir(),".local","share","opencode","opencode.db");
if(!fs.existsSync(DB)){ console.log("база не найдена: "+DB); process.exit(2); }
const db=new DatabaseSync(DB,{readOnly:true});

const args=process.argv.slice(2);
const mode=args[0]==="--files"?"files":(args[0]==="--list"?"list":"search");
const needle=args[1]||args[0];

if(mode==="list"||!needle){
  const rows=db.prepare(`
    select s.id,s.title,s.directory,s.time_created,
           (select count(*) from session_message m where m.session_id=s.id) msgs
    from session_v2 s order by s.time_created desc limit 20`).all();
  for(const r of rows){
    console.log(r.id+"  msgs="+String(r.msgs).padStart(4)+"  "+(r.title||""));
    console.log("    "+r.directory);
  }
  process.exit(0);
}

if(mode==="files"){
  const rows=db.prepare(`
    select session_id, count(*) n from session_message
    where data like ? group by session_id order by n desc limit 15`).all("%"+needle+"%");
  if(!rows.length){ console.log("файл нигде не упоминается: "+needle); process.exit(0); }
  for(const r of rows){
    const s=db.prepare("select title,directory from session_v2 where id=?").get(r.session_id);
    console.log(r.session_id+"  упоминаний="+r.n);
    console.log("    "+(s&&s.title||"")+"   "+(s&&s.directory||""));
  }
  process.exit(0);
}

const rows=db.prepare(`
  select s.id,s.title,s.directory,
         (select count(*) from session_message m where m.session_id=s.id and m.data like ?) hits,
         (select count(*) from session_message m where m.session_id=s.id) msgs
  from session_v2 s order by s.time_created desc`).all("%"+needle+"%");
let any=false;
for(const r of rows){
  if(!r.hits) continue;
  any=true;
  console.log(r.id+"  hits="+r.hits+"/"+r.msgs+"  "+(r.title||""));
  console.log("    "+r.directory);
}
if(!any) console.log("ничего не найдено: "+needle);
