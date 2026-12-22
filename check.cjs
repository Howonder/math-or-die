// Local-only verification with synthetic entries. Never send these to a public endpoint.
const assert=require('node:assert/strict'),fs=require('node:fs');
const port=8787,token=fs.readFileSync('.dev.vars','utf8').trim().split('=')[1];
const api=async(path,data,admin=false,status=200)=>{
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{headers:{'content-type':'application/json',...admin&&{authorization:'Bearer '+token}},...data&&{method:'POST',body:JSON.stringify(data)}});
 assert.equal(r.status,status,path);return r.json()
};
(async()=>{
const health=await api('health');assert(health.ok&&health.reviewConfigured);
const q={text:'求值',en:'Evaluate',latex:'4+5',level:1,answer:'8',voice:'四加五',enVoice:'Four plus five'};
const {id}=await api('submit',q);
await api('review',null,false,403);
assert(!(await api('bank')).questions.some(r=>r.id===id));
assert((await api('review',null,true)).some(r=>r.id===id));
await api('review/decide',{...q,id,answer:'9',status:'approved'},true);
assert.equal((await api('bank')).questions.find(r=>r.id===id).answer,'9');
const second=await api('submit',q);
await api('review/decide',{...second,status:'rejected'},true);
assert(!(await api('bank')).questions.some(r=>r.id===second.id));
let best=Infinity;
for(const name of ['Ada','Ada','Bo']){
 const run=await api('start',{name,mode:'school',standard:true});
 assert.equal(run.deck.length,21);assert.match(run.deck.slice(0,9).map(q=>q.level).join(''),/^1123361[23]10$/);
 let answers=run.deck.map(q=>[q.id,q.answer]);await api('finish',{id:run.id,answers:[]},false,400);
 const bad=answers.map(([id,a],i)=>[id,i?a:'(2/4)*2*('+a+')']);
 await api('finish',{id:run.id,answers:bad},false,400);
 const unfinished=answers.map(([id,a],i)=>[id,i?a:'('+a+')+0']);
 await api('finish',{id:run.id,answers:unfinished},false,400);
 let rows=await api('finish',{id:run.id,answers});await api('finish',{id:run.id,answers},false,409);
 assert.equal(rows.filter(x=>x.name===name).length,1);let time=rows.find(x=>x.name==='Ada').ms;assert(time<=best);best=time;
}
for(const mode of ['marathon','endless']){
 const unique='E'+Date.now();
 const runs=await Promise.all(['A','B','A'].map(v=>api('start',{name:unique+v,mode})));
 await new Promise(resolve=>setTimeout(resolve,950));
 let list;
 for(const [i,books] of [2,3,1].entries()){
  const entry={id:runs[i].id,books};
  list=await api('finish',entry);await api('finish',entry,false,409)
 }
 const pair=list.filter(r=>r.name.startsWith(unique));
 assert.deepEqual(pair.map(r=>r.books),[3,2]);assert.equal(pair[1].name,unique+'A')
}
{const rules={count:7,level:12,limit:45,chase:0,trigger:'book',interval:22,burst:2,generate:true,enabledLevels:[2,4,11]};
 const req={name:'GradeQA',mode:'school',rules};
 const custom=await api('start',req);
 assert(custom.deck.every(q=>rules.enabledLevels.includes(q.level)));assert.equal(custom.deck[8].level,11);
 await api('start',{...req,rules:{...rules,enabledLevels:[]}},false,400);}
console.log('PASS both endless rankings and replay protection');
console.log('PASS: D1 health, auth, pending, edit, approve, reject, quiz, scores, best time, replay');
})().catch(e=>{console.error(e);process.exitCode=1})
