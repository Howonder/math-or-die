'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{question}=require('./manage.cjs');
async function sync(){
 const url=new URL(process.env.BANK_URL);
 assert((url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))&&!url.username&&!url.password&&!url.search&&!url.hash&&/^\/api\/(bank|catalog)\/?$/.test(url.pathname),'Set BANK_URL to the HTTPS /api/catalog endpoint');
 url.pathname='/api/catalog';
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
 assert(response.ok,'Catalog unavailable');
 const {format,rev,count,community,questions}=await response.json();
 assert(format==='math-school-17'&&Number.isSafeInteger(rev)&&rev>=0&&Array.isArray(questions)&&questions.length===count&&count>0&&count<=20000);
 const ids=new Set(questions.map(q=>q.id));
 assert(ids.size===count&&Array.isArray(community)&&community.every(id=>ids.has(id)));
 if(fs.existsSync('published.json'))assert(rev>=JSON.parse(fs.readFileSync('published.json')).rev,'Stale revision');
 for(const q of questions)question(q);
 const selected=new Set(community);
 for(const [name,data] of [['community.json',{questions:questions.filter(q=>selected.has(q.id))}],['published.json',{format,rev,count,community,questions}]]){
  fs.writeFileSync(name+'.tmp',JSON.stringify(data,null,2)+'\n');fs.renameSync(name+'.tmp',name)
 }
 console.log('Active catalog',rev,count)
}
sync().catch(e=>{console.error(e.message);process.exitCode=1});
