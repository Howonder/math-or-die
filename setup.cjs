const fs=require('node:fs'),crypto=require('node:crypto');
const args=process.argv.slice(2);
const file='wrangler.jsonc';
let cfg=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{
 name:'math-school',main:'worker.mjs',compatibility_date:'2025-09-01',workers_dev:true,
 assets:{directory:'./public',run_worker_first:['/api/*']},
 vars:{FRONT_ORIGIN:''},
 d1_databases:[{binding:'DB',database_name:'math-school-db',database_id:'00000000-0000-0000-0000-000000000000'}]
};
for(const arg of args){
 if(/^https:\/\/[\w.-]+\.github\.io\/?$/.test(arg))cfg.vars.FRONT_ORIGIN=new URL(arg).origin;
 else if(/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(arg))cfg.d1_databases[0].database_id=arg;
 else throw Error('Pass the D1 database UUID or https://USERNAME.github.io without the project path');
}
fs.writeFileSync(file,JSON.stringify(cfg,null,2)+'\n');
if(!fs.existsSync('.dev.vars'))fs.writeFileSync('.dev.vars','REVIEW_TOKEN='+crypto.randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600});
console.log('Ready. Keep .dev.vars private. D1:',cfg.d1_databases[0].database_id);
