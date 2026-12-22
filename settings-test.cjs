const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{calc,makeDeck}=require('./rules.cjs'),bank=require('./src/bank.json').questions;
const worker=process.argv.includes('--worker'),port=worker?8787:18879,token=worker?require('fs').readFileSync('.dev.vars','utf8').trim().split('=')[1]:'TEST_ONLY_'+require('node:crypto').randomUUID();
const srv=!worker&&spawn(process.execPath,[__dirname+'/server.cjs'],{env:{...process.env,DB:':memory:',PORT:port,REVIEW_TOKEN:token},stdio:['ignore','pipe','inherit']});
const api=async(path,data,admin=false,status=200)=>{
 let r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{headers:{'content-type':'application/json',...admin&&{authorization:'Bearer '+token}},...data&&{method:'POST',body:JSON.stringify(data)}});
 assert.equal(r.status,status,path);return r.json()
};
async function test(){
 try{
 const read=()=>api('settings'),admin=(op,x={},code)=>api('admin',{op,...x},true,code);
 const p=await admin('settings'),values=structuredClone(p.values),version=p.rev;
 const save=(v,timing='now',code=200)=>admin('settingsSave',{version:v,timing,values},code);
 await api('admin',{op:'settingsSave',version,values,timing:'now'},false,403);
 values.limit={mode:'lock',value:-1};await save(version,'now',400);
 values.limit.value=73;values.gameMode={mode:'lock',value:['school']};
 values.enabledLevels={mode:'lock',value:[]};await save(version,'next',400);
 values.enabledLevels.value=Array.from({length:12},(_,i)=>i+1);
 values.photoShield={mode:'lock',value:true};
 const row=await save(version);await save(version,'now',409);
 assert.equal((await read()).live.photoShield.value,true);
 await api('start',{mode:'story',name:'test'},false,409);
 await api('start',{mode:'story',name:'test',policyRev:row.rev},false,403);
 const rules={limit:45,count:7,level:12,enabledLevels:values.enabledLevels.value,interval:22,burst:2,trigger:'book',chase:0,generate:true};
 const run={name:'test',mode:'school',rules,policyRev:row.rev};
 await api('start',run,false,409);rules.limit=73;
 assert.equal((await api('start',run)).deck.length,21);
 values.photoShield.value=false;
 const next=await save(row.rev,'next');
 assert(next.live.photoShield.value&&!next.values.photoShield.value);
 assert.equal((await admin('settingsHistory')).history[0].rev,next.rev);
 const backup=await admin('settingsView',{version});
 await admin('settingsSave',{version:next.rev,values:backup.values,timing:'now'});
 assert.deepEqual((await read()).values,p.values);
 console.log('PASS settings',worker?'D1':'SQLite')
 }finally{if(srv)srv.kill()}
}
if(worker)test();else srv.stdout.once('data',test)
