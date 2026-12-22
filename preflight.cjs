const fs=require('node:fs');
const config=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
if(config.d1_databases[0].database_id==='00000000-0000-0000-0000-000000000000')throw Error('Run npm run setup -- <remote database UUID> first.');
if(!/^REVIEW_TOKEN=[a-f0-9]{64}\s*$/.test(fs.readFileSync('.dev.vars','utf8')))throw Error('Only a 64-digit hex review token is expected in .dev.vars.');
if(process.env.REVIEW_TOKEN)throw Error('Unset the REVIEW_TOKEN environment variable before publishing to prevent overriding the generated key.');
console.log(fs.existsSync('public/index.html')?'Publishing online game, question desk and API.':'Publishing question desk and API only.');
