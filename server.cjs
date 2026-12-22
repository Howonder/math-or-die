// Node.js 24+, no package installation. Only public/ is web-accessible.
const {DatabaseSync}=require('node:sqlite'), http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {calc,makeDeck,matchesAnswer,simplest}=require('./rules.cjs');
const root=__dirname,db=new DatabaseSync(process.env.DB||path.join(root,'school.sqlite'));
const base=require('./src/bank.json').questions;
const token=process.env.REVIEW_TOKEN,site=process.env.FRONT_ORIGIN;
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS questions(id TEXT PRIMARY KEY,status TEXT NOT NULL,payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,name TEXT,mode TEXT,start INTEGER,expected TEXT);
CREATE TABLE IF NOT EXISTS best(mode TEXT,name TEXT,ms INTEGER,PRIMARY KEY(mode,name));`);
const list=status=>db.prepare('SELECT payload FROM questions WHERE status=? ORDER BY rowid DESC').all(status).map(r=>JSON.parse(r.payload));
const survival=m=>m==='endless'||m==='marathon'||String(m).startsWith('marathon:');
 const scores=mode=>db.prepare(survival(mode)?'SELECT name,ms AS books FROM best WHERE mode=? ORDER BY ms DESC,name':'SELECT name,ms FROM best WHERE mode=? ORDER BY ms,name').all(mode);
function check(ok,code=400){if(!ok)throw Object.assign(Error(),{code})}
function clean(x,id,approve){
 let q={id,level:Number(x.level)};
 check(Number.isInteger(q.level)&&q.level>=1&&q.level<=10);
 for(let k of ['text','en','latex','voice','enVoice','answer']){
  q[k]=String(x[k]??'').trim();
  check(q[k].length<=(k==='answer'?8192:32768)&&!/[<>\u0000-\u0008]/.test(q[k]))
 }
 check((q.text||q.en)&&q.answer);
 if(approve)check(q.text&&q.en&&q.voice&&q.enVoice&&!/[\u3400-\u9fff]/.test(q.en+q.enVoice));
 check(!/\\(html|href|url|includegraphics|def|gdef|newcommand)/i.test(q.latex));
 q.tags=[...new Set(String(x.tags||'').split(/[,，、;；]/).map(s=>s.trim()).filter(Boolean))];
 check(q.tags.length<=12&&q.tags.every(t=>t.length<=40&&!/[<>\x00-\x1f]/.test(t)));
 if(approve){
  q.topic=String(x.topic||id).trim()||id;
  check(q.topic.length<=80&&!/[<>\x00-\x1f]/.test(q.topic));
 }
 q.answer=simplest(q.answer);
 return q
}
db.exec(`
-- Immutable revisions, including the state before the first edit.
CREATE TABLE IF NOT EXISTS bank_versions(
 rev INTEGER PRIMARY KEY, created INTEGER NOT NULL, action TEXT NOT NULL,
 data TEXT NOT NULL, approved_id TEXT, approved_payload TEXT
);
CREATE TRIGGER IF NOT EXISTS bank_accept AFTER INSERT ON bank_versions
 WHEN NEW.approved_id IS NOT NULL
 BEGIN
 UPDATE questions SET status='approved', payload=NEW.approved_payload
 WHERE id=NEW.approved_id AND status='pending';
 END;
CREATE TABLE IF NOT EXISTS game_settings(
 rev INTEGER PRIMARY KEY, created INTEGER NOT NULL, timing TEXT NOT NULL, payload TEXT NOT NULL
);
`);
async function handle(route,x,req){
 if(route.startsWith('review'))check(token&&token.length>=20&&req.headers.authorization==='Bearer '+token,403);
 const bankStore=require('./manage.cjs').manager({
  one:(s,...a)=>db.prepare(s).get(...a),
  all:(s,...a)=>db.prepare(s).all(...a),
  run:(s,...a)=>db.prepare(s).run(...a).changes
 },base,list);
 if(route==='settings')return bankStore.policy.read();
 if(route==='admin'){check(token&&token.length>=20&&req.headers.authorization==='Bearer '+token,403);return bankStore.admin(x)}
 if(route==='catalog'||route==='bank'){
  const {rev,rows}=await bankStore.read();
  const community=rows.filter(r=>r.origin==='community'&&r.status==='active').map(r=>r.q.id);
  const questions=route==='bank'?bankStore.visible(rows.filter(r=>r.origin==='community')):bankStore.visible(rows);
  return {format:'math-school-17',rev,count:questions.length,community,questions}
 }
 if(route==='review')return list('pending');
 if(route==='review/decide'){
  check(['approved','rejected'].includes(x.status));
  let item=db.prepare("SELECT payload FROM questions WHERE id=? AND status='pending'").get(x.id);check(item,404);
  if(x.status==='approved')return bankStore.approve(clean(x,x.id,true));
  const changes=db.prepare("UPDATE questions SET status='rejected' WHERE id=? AND status='pending'").run(x.id).changes;
  check(changes===1,409);return {ok:true}
 }
 if(route==='submit'){
  const q=clean(x,'C'+randomUUID(),false);
  db.prepare("INSERT INTO questions VALUES(?,'pending',?)").run(q.id,JSON.stringify(q));return {id:q.id}
 }
 if(route==='scores')return scores(x.mode||'school');
 if(route==='start'){
  check(typeof x.name==='string'&&x.name.trim()&&x.name.length<=24&&!/[<>\u0000-\u001f]/.test(x.name));
  check(['school','small','story','marathon','endless'].includes(x.mode));
  await bankStore.policy.enforce(x);
  let id=randomUUID(),questions=bankStore.visible((await bankStore.read()).rows),deck=null;
  {
   const enabled=x.rules?.enabledLevels;
   if(enabled!==undefined)check(Array.isArray(enabled)&&enabled.length>0&&enabled.length<=12&&enabled.every((v,i)=>Number.isInteger(v)&&v>=1&&v<=12&&(!i||enabled[i-1]<v)));
   if(x.mode==='marathon'&&enabled&&enabled.length!==12)x.mode+=':'+enabled.join(',');
   if(x.mode!=='story'&&!survival(x.mode)){
    const r=x.rules||{count:7,level:12,limit:45,chase:0,trigger:'book',interval:22,burst:2,generate:true};
    check([3,5,7].includes(r.count)&&[2,3,4,9,10,11,12].includes(r.level)&&[r.limit,r.chase].every(n=>Number.isInteger(n)&&n>=0&&n<=86400));
    check(typeof r.trigger==='string'&&r.trigger.length<32&&r.trigger.split('+').every(v=>['book','time','continuous','stage'].includes(v)));
    check(Number.isInteger(r.interval)&&r.interval>0&&r.interval<=3600&&Number.isInteger(r.burst)&&r.burst>=2&&r.burst<=7&&typeof r.generate==='boolean');
    deck=makeDeck(questions,r.count,r.level,r.generate,enabled);
    if(!((!enabled||enabled.length===12)&&r.count===7&&r.level===12&&r.trigger==='book'&&r.limit===45&&r.chase===0&&r.generate))
     x.mode+=':'+JSON.stringify([r.count,r.level,r.limit,r.chase,r.trigger,r.interval,r.burst,r.generate,enabled]);
   }
   db.prepare('DELETE FROM runs WHERE start<?').run(Date.now()-86400000);
   db.prepare('INSERT INTO runs VALUES(?,?,?,?,?)').run(id,x.name.trim().normalize('NFC'),x.mode,Date.now(),JSON.stringify(deck?.map(q=>[q.id,q.answer])||[]))
  }
  return {id,deck,fullBank:true,questions:x.mode.startsWith('marathon')?questions:[]}
 }
 if(route==='finish'){
  const run=db.prepare('SELECT * FROM runs WHERE id=?').get(x.id);check(run,409);
  const ms=Date.now()-run.start;check(ms>0&&ms<=86400000);
  const infinite=survival(run.mode);
  const score=infinite?x.books:ms;
  if(infinite){
   check(Number.isSafeInteger(score)&&score>=0&&score<=100000&&score<=Math.floor(ms/300));
  }else{
  const expected=JSON.parse(run.expected);
  check(Array.isArray(x.answers)&&x.answers.length<=21);
  if(run.mode!=='story'){
   check(expected.length>=9&&x.answers.length===expected.length);
   expected.forEach(([id,value],i)=>{const [qid,a]=x.answers[i];check(id===qid&&matchesAnswer(a,value))})
  }else check(x.answers.length>=1);
  }
  db.exec('BEGIN IMMEDIATE');
  try{
   db.prepare('DELETE FROM runs WHERE id=?').run(run.id);
   db.prepare(`INSERT INTO best VALUES(?,?,?) ON CONFLICT(mode,name) DO UPDATE SET ms=${infinite?'max':'min'}(best.ms,excluded.ms)`).run(run.mode,run.name,score);
   db.exec('COMMIT')
  }catch(err){db.exec('ROLLBACK');throw err}
  return scores(run.mode)
 }
 check(false,404)
}
const buckets=new Map();
setInterval(()=>buckets.clear(),60000).unref();
http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),origin=req.headers.origin;
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
 function reply(code,v){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v))}
 try{
 if(/^\/api\/(admin|review)/.test(u.pathname)&&origin)check(origin==='https://'+req.headers.host||origin==='http://'+req.headers.host,403);
 if(origin&&site&&origin===site){res.setHeader('Access-Control-Allow-Origin',site);res.setHeader('Vary','Origin')}
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'GET,POST','Access-Control-Allow-Headers':'Authorization,Content-Type'});return res.end()}
 if(!u.pathname.startsWith('/api/')){
  let file=u.pathname==='/'?'index.html':u.pathname.slice(1);
  check(['admin.html','admin.js','admin.css','index.html','bank.html','catalog.js','config.js','levels.js','submit.html','review.html','forms.js','forms.css','katex.js'].includes(file),404);
  let body=fs.readFileSync(path.join(root,'public',file));
  res.writeHead(200,{'Content-Type':({'js':'application/javascript','css':'text/css','html':'text/html'}[file.split('.').pop()])+'; charset=utf-8'});return res.end(body)
 }
 const route=u.pathname.slice(5);
 check(req.method===(['scores','settings','bank','catalog','review'].includes(route)?'GET':'POST'),405);
 let key=req.socket.remoteAddress+':'+route;
 if(route==='submit'||route==='start'||route==='admin'){
  const count=(buckets.get(key)||0)+1;buckets.set(key,count);check(count<=(route==='submit'?30:120),429)
 }
 let x=Object.fromEntries(u.searchParams);
 if(req.method==='POST'){
  check(req.headers['content-type']?.startsWith('application/json'),415);
  let data='';req.setEncoding('utf8');for await(const part of req){data+=part;check(data.length<=1048576,413)}x=JSON.parse(data)
 }
 reply(200,await handle(route,x,req))
 }catch(e){reply(e.code&&Number.isInteger(e.code)?e.code:400,{error:e.detail||'Request rejected'})}
}).listen(Number(process.env.PORT||8787),process.env.HOST||'127.0.0.1',()=>console.log('School ready'))
