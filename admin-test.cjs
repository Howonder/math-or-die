const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{calc,makeDeck}=require('./rules.cjs'),bank=require('./src/bank.json').questions;
const worker=process.argv.includes('--worker'),port=worker?8787:18877,token=worker?require('fs').readFileSync('.dev.vars','utf8').trim().split('=')[1]:'TEST_ONLY_'+require('node:crypto').randomUUID();
const srv=!worker&&spawn(process.execPath,[__dirname+'/server.cjs'],{env:{...process.env,DB:':memory:',PORT:port,REVIEW_TOKEN:token},stdio:['ignore','pipe','inherit']});
const api=async(path,data,admin=false,status=200)=>{
 let r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{headers:{'content-type':'application/json',...admin&&{authorization:'Bearer '+token}},...data&&{method:'POST',body:JSON.stringify(data)}});
 assert.equal(r.status,status,path);return r.json()
};
async function test(){
 try{
 const call=(op,x={},status)=>api('admin',{op,...x},true,status);
 await api('admin',{op:'list'},false,403);
 const initial=await call('list'),id='Q02',ids=[id],read=()=>api('catalog'),start=()=>api('start',{name:'AdminTest',mode:'marathon'});
 let rev=initial.rev;
 const write=async(op,x)=>{assert.equal((await call(op,{rev,...x})).rev,rev+1);rev++};
 const gen=initial.rows.find(r=>r.q.generator).q;
 await call('preview',{question:gen});
 const q=initial.rows.find(r=>r.q.id===id).q;
 await write('edit',{id,question:{...q,hint:'Test'}});
 await call('delete',{ids,rev:rev-1},409);
 assert.equal((await read()).questions.find(v=>v.id===id).hint,'Test');
 await write('disable',{ids});
 assert(!(await start()).questions.some(q=>q.id===id));
 await write('delete',{ids});await write('restore',{ids});
 assert(!(await read()).questions.some(q=>q.id===id));
 await write('enable',{ids});await write('batch',{ids,tags:['test'],level:1});
 assert.deepEqual((await read()).questions.find(v=>v.id===id).tags,['test']);
 const key='M'+Date.now(),newq={...gen,id:key,topic:key};
 await write('create',{question:newq});
 await write('import',{questions:[{...newq,hint:'import'}]});
 assert.equal((await call('inspect',{version:rev})).diff.length,1);
 assert.equal((await call('history')).history[0].rev,rev);
 await write('backup',{rows:initial.rows});
 const entry={text:'求值',en:'Evaluate',latex:'4+5',level:1,answer:'9',voice:'四加五',enVoice:'Four plus five'};
 const sub=await api('submit',entry);
 await api('review/decide',{...entry,id:sub.id,status:'approved'},true);rev++;
 const approved=(await api('bank')).questions.find(v=>v.id===sub.id);
 await write('edit',{id:sub.id,question:{...approved,hint:'Updated'}});
 assert.equal((await api('bank')).questions.find(v=>v.id===sub.id).hint,'Updated');
 await write('delete',{ids:[sub.id,id]});
 assert(!(await api('bank')).questions.some(v=>v.id===sub.id));
 const fs=require('node:fs'),dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'sync-'));
 try{
 const run=require('node:util').promisify(require('node:child_process').execFile);
 for(const file of ['sync.cjs','offline.cjs'])await run(process.execPath,[__dirname+'/'+file],{cwd:dir,env:{...process.env,BANK_URL:'http://127.0.0.1:'+port+'/api/bank'}});
 assert.deepEqual(JSON.parse(fs.readFileSync(dir+'/offline/bank.json')).questions,(await read()).questions);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
 await write('rollback',{version:initial.rev});
 assert.deepEqual((await call('list')).rows,initial.rows);
 console.log('PASS',worker?'D1':'SQLite','admin, versions, approval, sync, rollback')
 }finally{if(srv)srv.kill()}
}
if(worker)test();else srv.stdout.once('data',test);
