const fs=require('node:fs');
const {calc}=require('./rules.cjs');
const questions=fs.existsSync('published.json')?JSON.parse(fs.readFileSync('published.json')).questions:require('./src/bank.json').questions.concat(require('./community.json').questions);
const ids=new Set();
if(questions.length>20000)throw Error('Client limit: 20000 questions');
for(const q of questions){
 if(ids.has(q.id)||!Number.isFinite(calc(q.answer)))throw Error('Invalid question: '+q.id);
 ids.add(q.id)
}
fs.mkdirSync('offline',{recursive:true});
fs.writeFileSync('offline/bank.json',JSON.stringify({questions},null,2)+'\n');
fs.writeFileSync('offline/bank.js','window.customBank='+JSON.stringify({questions}).replaceAll('<','\\u003c')+';\n');
console.log(questions.length,'questions in offline/bank.js')
