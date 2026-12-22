const fs=require('node:fs');
const target=new URL(process.argv[2]);
if(target.protocol!=='https:'||target.pathname!=='/'||!target.hostname.endsWith('.workers.dev'))throw Error('Supply the root HTTPS workers.dev URL');
if(!fs.existsSync('public/index.html'))throw Error('First run npm run game -- <path>');
fs.mkdirSync('pages',{recursive:true});
for(const file of ['index.html','levels.js','submit.html','forms.css','forms.js','bank.html','catalog.js','katex.js'])fs.copyFileSync('public/'+file,'pages/'+file);
fs.writeFileSync('pages/config.js','window.MOD_API='+JSON.stringify(target.origin)+';\n');
fs.writeFileSync('pages/.nojekyll','');
