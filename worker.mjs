import management from './manage.cjs';
import rules from './rules.cjs';
import bank from './src/bank.json';
const {calc,makeDeck,matchesAnswer,simplest}=rules;
const base=bank.questions;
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

async function handle(route,x,req,env){
 const db=env.DB,token=env.REVIEW_TOKEN;
 const list=async status=>(await db.prepare('SELECT payload FROM questions WHERE status=? ORDER BY rowid DESC').bind(status).all()).results.map(r=>JSON.parse(r.payload));
 const survival=m=>m==='endless'||m==='marathon'||String(m).startsWith('marathon:');
 const scores=async mode=>(await db.prepare(survival(mode)?'SELECT name,ms AS books FROM best WHERE mode=? ORDER BY ms DESC,name':'SELECT name,ms FROM best WHERE mode=? ORDER BY ms,name').bind(mode).all()).results;
 if(route==='health'){
  await db.prepare('SELECT id FROM questions LIMIT 1').first();
  return {ok:true,reviewConfigured:(token||'').length>=32}
 }
 if(route.startsWith('review'))check(token&&token.length>=32&&req.headers.get('Authorization')==='Bearer '+token,403);
 const bankStore=management.manager({
  one:(s,...a)=>db.prepare(s).bind(...a).first(),
  all:async(s,...a)=>(await db.prepare(s).bind(...a).all()).results,
  run:async(s,...a)=>(await db.prepare(s).bind(...a).run()).meta.changes
 },base,list);
 if(route==='settings')return bankStore.policy.read();
 if(route==='admin'){check(token&&token.length>=32&&req.headers.get('Authorization')==='Bearer '+token,403);return bankStore.admin(x)}
 if(route==='catalog'||route==='bank'){
  const {rev,rows}=await bankStore.read();
  const community=rows.filter(r=>r.origin==='community'&&r.status==='active').map(r=>r.q.id);
  const questions=route==='bank'?bankStore.visible(rows.filter(r=>r.origin==='community')):bankStore.visible(rows);
  return {format:'math-school-17',rev,count:questions.length,community,questions}
 }
 if(route==='review')return list('pending');
 if(route==='review/decide'){
  check(['approved','rejected'].includes(x.status));
  let item=await db.prepare("SELECT payload FROM questions WHERE id=? AND status='pending'").bind(x.id).first();check(item,404);
  if(x.status==='approved')return bankStore.approve(clean(x,x.id,true));
  const changes=(await db.prepare("UPDATE questions SET status='rejected' WHERE id=? AND status='pending'").bind(x.id).run()).meta.changes;
  check(changes===1,409);return {ok:true}
 }
 if(route==='submit'){
  const q=clean(x,'C'+crypto.randomUUID(),false);
  await db.prepare("INSERT INTO questions VALUES(?,'pending',?)").bind(q.id,JSON.stringify(q)).run();return {id:q.id}
 }
 if(route==='scores')return scores(x.mode||'school');
 if(route==='start'){
  check(typeof x.name==='string'&&x.name.trim()&&x.name.length<=24&&!/[<>\u0000-\u001f]/.test(x.name));
  check(['school','small','story','marathon','endless'].includes(x.mode));
  await bankStore.policy.enforce(x);
  let id=crypto.randomUUID(),questions=bankStore.visible((await bankStore.read()).rows),deck=null;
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
   await db.batch([db.prepare('DELETE FROM runs WHERE id IN (SELECT id FROM runs WHERE start<? LIMIT 40)').bind(Date.now()-86400000),
   db.prepare('INSERT INTO runs VALUES(?,?,?,?,?)').bind(id,x.name.trim().normalize('NFC'),x.mode,Date.now(),JSON.stringify(deck?.map(q=>[q.id,q.answer])||[]))]);
  }
  return {id,deck,fullBank:true,questions:x.mode.startsWith('marathon')?questions:[]}
 }
 if(route==='finish'){
  const run=await db.prepare('SELECT * FROM runs WHERE id=?').bind(x.id).first();check(run,409);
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
  // Atomic: the upsert can only see an unconsumed run.
  const [,consumed]=await db.batch([
    db.prepare(`INSERT INTO best(mode,name,ms) SELECT mode,name,? FROM runs WHERE id=? ON CONFLICT(mode,name) DO UPDATE SET ms=${infinite?'max':'min'}(best.ms,excluded.ms)`).bind(score,run.id),
    db.prepare('DELETE FROM runs WHERE id=?').bind(run.id)
  ]);
  check(consumed.meta.changes===1,409);
  return scores(run.mode)
 }
 check(false,404)
}
// Local burst guard. It is intentionally not a global abuse quota.
const counters=new Map();let minute=-1;
function guard(key,limit){
 const m=Math.floor(Date.now()/60000);
 if(m!==minute){counters.clear();minute=m}
 const hits=(counters.get(key)||0)+1;
 if(counters.size<12000||counters.has(key))counters.set(key,hits);
 check(hits<=limit,429)
}
async function body(req){
 check(req.headers.get('Content-Type')?.startsWith('application/json'),415);
 const reader=req.body?.getReader();check(reader);
 const data=new Uint8Array(1048576);let len=0;
 while(true){const part=await reader.read();if(part.done)break;
  check(part.value.length+len<=data.length,413);data.set(part.value,len);len+=part.value.length}
 const x=JSON.parse(new TextDecoder().decode(data.subarray(0,len)));
 check(x&&typeof x==='object'&&!Array.isArray(x));return x
}
export default {
 async fetch(req,env){
  const url=new URL(req.url),origin=req.headers.get('Origin');
  if(url.pathname==='/')return Response.redirect(url.origin+'/home.html',302);
  if(!url.pathname.startsWith('/api/'))return new Response('Not found',{status:404});
  const route=url.pathname.slice(5);
  const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  const reply=(v,status=200)=>Response.json(v,{status,headers});
  try{
   if(origin&&origin!==url.origin){
    check(route!=='admin'&&!route.startsWith('review')&&!!env.FRONT_ORIGIN&&origin===env.FRONT_ORIGIN,403);
    headers['Access-Control-Allow-Origin']=origin
   }
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET,POST','Access-Control-Allow-Headers':'Content-Type'}});
   check(req.method===(['health','settings','bank','catalog','scores','review'].includes(route)?'GET':'POST'),405);
   const ip=req.headers.get('CF-Connecting-IP')||'local';
   if(['admin','submit','start','review','review/decide','finish'].includes(route))guard(ip+'|'+route,route==='submit'?30:120);
   const x=req.method==='POST'?await body(req):Object.fromEntries(url.searchParams);
   return reply(await handle(route,x,req,env))
  }catch(e){
   const status=Number.isInteger(e?.code)?e.code:(String(e?.message||'').includes('D1_')?503:400);
   return reply({error:e?.detail||(status===503?'Database unavailable':'Request rejected')},status)
  }
 }
}
