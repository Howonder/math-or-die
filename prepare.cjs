const fs=require('node:fs'),path=require('node:path');
let file=process.argv[2];if(!file)throw Error('Supply the public/index.html from your authorized v1.8.2 online build.');
const html=fs.readFileSync(file,'utf8');
if(!html.includes('dial182')||!html.includes('global18.begin()')||!html.includes('src="config.js"')||!html.includes('window.MOD_API')||!html.includes('api+\'/api/\''))throw Error('Select Online v1.8.2 public/index.html, not the standalone offline edition.');
if(Buffer.byteLength(html)>25*1024*1024)throw Error('Over the single asset size limit');
fs.writeFileSync('public/index.html',html);
console.log('Game copied to public/index.html, ignored by git. Redeploy to publish.');
