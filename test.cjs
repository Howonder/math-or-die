const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{calc,makeDeck}=require('./rules.cjs'),bank=require('./src/bank.json').questions;
const port=18872,token='TEST_ONLY_'+require('node:crypto').randomUUID();
const srv=spawn(process.execPath,[__dirname+'/server.cjs'],{env:{...process.env,DB:':memory:',PORT:port,REVIEW_TOKEN:token},stdio:['ignore','pipe','inherit']});
const api=async(path,data,admin=false,status=200)=>{
 let r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{headers:{'content-type':'application/json',...admin&&{authorization:'Bearer '+token}},...data&&{method:'POST',body:JSON.stringify(data)}});
 assert.equal(r.status,status,path);return r.json()
};
srv.stdout.once('data',async()=>{
try{
 for(let q of bank)assert(Number.isFinite(calc(q.answer)));
 for(let i=0;i<800;i++){
 let d=makeDeck(bank);assert.equal(d.length,21);assert.equal(new Set(d.map(q=>q.id)).size,21);
 assert.match(d.slice(0,9).map(q=>q.level).join(''),/^1123361[23]10$/);assert.equal(d[8].level,10);assert(d[5].tags.includes('考研压轴'));assert(new Set(d.map(q=>q.topic)).size===21);
 for(let j=0;j<21;j++)if(j%3)assert(d[j].level>=d[j-1].level)
 }
 const q={text:'求值',en:'Evaluate',latex:'4+5',level:1,answer:'8',voice:'四加五',enVoice:'Four plus five'};
 const {id}=await api('submit',q);
 await api('review',null,false,403);
 assert.equal((await api('bank')).questions.length,0);
 assert.equal((await api('review',null,true))[0].id,id);
 await api('review/decide',{...q,id,answer:'9',status:'approved'},true);
 assert.equal((await api('bank')).questions[0].answer,'9');
 for(const name of ['Ada','Ada','Bo']){
 const run=await api('start',{name,mode:'school',standard:true});
 let answers=run.deck.map(q=>[q.id,q.answer]);await api('finish',{id:run.id,answers:[]},false,400);
 const bad=answers.map(([id,a],i)=>[id,i?a:'(2/4)*2*('+a+')']);
 await api('finish',{id:run.id,answers:bad},false,400);
 const unfinished=answers.map(([id,a],i)=>[id,i?a:'('+a+')+0']);
 await api('finish',{id:run.id,answers:unfinished},false,400);
 let rows=await api('finish',{id:run.id,answers});await api('finish',{id:run.id,answers},false,409);
 assert.equal(rows.length,name==='Ada'?1:2);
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
console.log('OK: bank, 800 decks, approval, edit, ranking, replay');
}finally{srv.kill()}
})
