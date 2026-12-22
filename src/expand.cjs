const {instance16,calc}=require('../rules.cjs'),data=require('./bank.json');
for(const q of data.questions){
 try{const x=instance16(q,()=>0);Object.assign(q,x);calc(x.answer)}
 catch(e){console.error(q.id,q.generator,e);process.exitCode=1}
}
if(!process.exitCode)require('fs').writeFileSync(__dirname+'/bank.json',JSON.stringify(data,null,2));
