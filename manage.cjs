'use strict';
const {instance16,matchesAnswer,simplest}=require('./rules.cjs');
const katex=require('./public/katex.js');
function ensure(ok,msg='参数无效',code=400){if(!ok)throw Object.assign(new Error(msg),{code,detail:msg})}
function str(v,size=32768){
 if(v==null)return '';
 ensure(typeof v==='string'&&v.length<=size&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v),'字段过长或含控制字符');
 return v.trim()
}
function tags(v=[]){
 ensure(Array.isArray(v),'标签必须为列表');
 const t=[...new Set(v.map(s=>str(s,40)).filter(Boolean))];
 ensure(t.length<=12,'每题最多 12 个标签');return t
}
function fields(v){
 const out={};for(const k of ['text','en','voice','enVoice','latex','answer'])out[k]=str(v[k],k==='answer'?8192:32768);
 ensure(out.text&&out.en&&out.answer,'需要中英文题面和答案');
 ensure(!/\\(?:href|html|includegraphics|url|def|gdef|newcommand)/i.test(out.latex),'公式包含受限命令');
 return out
}
function question(v,preview=false){
 ensure(v&&!v.png,'线上仅支持文字和 LaTeX 题目');
 const id=str(v.id,50);
 ensure(/^[A-Za-z0-9_-]+$/.test(id),'编号限英文、数字、短横线和下划线');
 ensure(Number.isInteger(v.level)&&v.level>=1&&v.level<=12,'难度须为 1–12');
 const q={id,level:v.level,topic:str(v.topic,80)||id,tags:tags(v.tags),hint:str(v.hint)};
 if(v.source)q.source={paper:str(v.source.paper),url:str(v.source.url,2048),basis:str(v.source.basis)};
 if(q.level>10)ensure(q.source?.paper&&/^https?:\/\//i.test(q.source.url),'11–12 级需要论文名称和链接');
 if(v.generator){
  const spec=str(v.generator.spec,2048);ensure(spec&&spec.split(/[;\n]/).length<=64,'检查生成规则，最多 64 行');
  q.generator={spec,...fields(v.generator)}
 }else Object.assign(q,fields(v));
 const sample=rng=>{
  let row;
  try{
   row=instance16(q,rng);fields(row);
   ensure(matchesAnswer(row.answer,row.answer),'无法判定此答案');
   katex.renderToString(row.latex,{trust:false,throwOnError:true,maxSize:12,maxExpand:300})
  }catch(e){ensure(false,id+' 的答案、公式或生成规则无效 '+(e?.message||''))}
  row.voice||=row.text;row.enVoice||=row.en;return row
 };
 const first=sample(()=>0);
 if(q.generator){sample(()=>.999999);for(let i=0;i<5;i++)sample(Math.random)}
 return preview?sample(Math.random):Object.assign(q,first)
}
const visible=rows=>rows.filter(r=>r.status==='active').map(r=>r.q);
function checkRows(rows){
 const counts=new Map(),ids=new Set();
 ensure(rows.length<=20000&&visible(rows).length,'至少保留一道启用题目，最多两万条');
 for(const {q,status} of rows){
  ensure(!ids.has(q.id),'重复编号 '+q.id);ids.add(q.id);
  if(status!=='active')continue;
  const topic=q.topic||q.id;counts.set(topic,1+(counts.get(topic)||0));
  ensure(counts.get(topic)<=3,'同一题型启用数量不能超过三条 '+topic,409)
 }
}
function encode(rows){
 const s=JSON.stringify(rows);ensure(new TextEncoder().encode(s).length<880000,'题库快照超过 880 KB，请先导出备份并扩容',413);return s
}
function manager(sql,base,list){
 async function read(rev){
  let row=await sql.one('SELECT rev,data FROM bank_versions '+(rev==null?'ORDER BY rev DESC LIMIT 1':'WHERE rev=?'),...(rev==null?[]:[rev]));
  if(!row&&rev==null){
   const rows=base.map(q=>({q,status:'active',origin:'builtin'})).concat((await list('approved')).map(q=>({q,status:'active',origin:'community'})));
   await sql.run('INSERT OR IGNORE INTO bank_versions(rev,created,action,data) VALUES(0,?,?,?)',Date.now(),'initial',encode(rows));
   return read()
  }
  ensure(row,'版本不存在',404);return {rev:row.rev,rows:JSON.parse(row.data)}
 }
 async function save(rev,rows,action,approval=null){
  checkRows(rows);
  const changes=await sql.run(`INSERT INTO bank_versions(rev,created,action,data,approved_id,approved_payload)
  SELECT ?,?,?,?,?,? WHERE (SELECT MAX(rev) FROM bank_versions)=?
  AND (? IS NULL OR EXISTS(SELECT 1 FROM questions WHERE id=? AND status='pending'))`,
  rev+1,Date.now(),action,encode(rows),approval?.id||null,approval?JSON.stringify(approval):null,rev,approval?.id||null,approval?.id||null);
  ensure(changes>0,'题库已被其他操作更新，请刷新后重试',409);
  return {ok:true,rev:rev+1}
 }
 async function approve(v){
  const {rev,rows}=await read(),q=question(v);
  rows.push({q,status:'active',origin:'community'});return save(rev,rows,'approve '+q.id,q)
 }
 const policy=policies(sql);
 async function admin(x){
  if(typeof x.op==='string'&&x.op.startsWith('settings'))return policy.run(x);
  const op=x.op;
  if(op==='preview')return {sample:question(x.question,true)};
  if(op==='history')return {history:await sql.all('SELECT rev,action,created FROM bank_versions WHERE rev<? ORDER BY rev DESC LIMIT 40',x.before??Number.MAX_SAFE_INTEGER)};
  if(op==='inspect'){
   ensure(Number.isInteger(x.version));const curr=await read(x.version);
   const prev=x.version?(await read(x.version-1)).rows:[];
   const map=new Map(prev.map(r=>[r.q.id,r])),out=[];
   for(const r of curr.rows){const old=map.get(r.q.id);if(JSON.stringify(old)!==JSON.stringify(r))out.push({before:old,after:r});map.delete(r.q.id)}
   for(const r of map.values())out.push({before:r});return {diff:out}
  }
  let {rev,rows}=await read();
  if(op==='list')return {rev,rows};
  ensure(rev===x.rev,'版本冲突，请保留草稿并刷新题库',409);
  const map=new Map(rows.map(r=>[r.q.id,r]));
  let note=op;
  if(op==='rollback'){
   ensure(Number.isInteger(x.version)&&x.version>=0&&x.version<rev);
   rows=(await read(x.version)).rows;note+=' v'+x.version
  }else if(op==='backup'){
   ensure(Array.isArray(x.rows));rows=x.rows.map(r=>{
    ensure(['active','disabled','deleted'].includes(r.status)&&['builtin','community','admin'].includes(r.origin));
    return {q:question(r.q),status:r.status,origin:r.origin}
   })
  }else if(op==='create'||op==='edit'||op==='import'){
   const input=op==='import'?x.questions:[x.question];ensure(Array.isArray(input)&&input.length);
   const seen=new Set();
   for(const v of input){
    const q=question(v),existing=map.get(q.id);
    ensure(!seen.has(q.id),'导入文件有重复编号 '+q.id);seen.add(q.id);
    if(op==='edit')ensure(x.id===q.id&&existing&&existing.status!=='deleted','不能修改编号或已删除题目');
    if(op==='create')ensure(!existing,'编号已存在，请更换编号或检查回收站',409);
    if(existing){ensure(existing.status!=='deleted','请先恢复回收站中的 '+q.id);existing.q=q}
    else rows.push({q,status:'active',origin:'admin'})
   }
   note+=' '+input.length+' '+[...seen].slice(0,3).join(', ')
  }else{
   ensure(['delete','restore','enable','disable','batch'].includes(op)&&Array.isArray(x.ids)&&x.ids.length);
   for(const id of new Set(x.ids)){
    const r=map.get(id);ensure(r,'编号不存在',404);
    ensure((r.status==='deleted')===(op==='restore'),'回收站中的题目请先恢复');
    if(op==='batch'){
     ensure(x.level!=null||x.tags!=null);
     if(x.level!=null){ensure(Number.isInteger(x.level)&&x.level>=1&&x.level<=12);if(x.level>10)ensure(r.q.source?.paper&&r.q.source?.url,'高阶题缺少论文');r.q.level=x.level}
     if(x.tags!=null)r.q.tags=tags(x.append?[...(r.q.tags||[]),...tags(x.tags)]:x.tags)
    }else r.status=({delete:'deleted',restore:'disabled',enable:'active',disable:'disabled'})[op]
   }
   note+=' '+x.ids.length+' '+x.ids.slice(0,3).join(', ')
  }
  return save(rev,rows,note)
 }
 return {admin,approve,read,visible,policy}
}
module.exports={manager,question};

const modes=['school','marathon','small','story','endless'],levels=Array.from({length:12},(_,i)=>i+1);
const schema={
 photoShield:['移动遮罩',false],captureProtection:['失焦遮题与网页截屏防护',true],watermark:['题面水印',true],
 noClip:['禁止复制、剪切、粘贴',true],noKeys:['禁止键盘输入答案',false],voice:['朗读新题',true],escPause:['Esc 暂停',false],
 console:['允许游戏内控制台',true],gameMode:['开放模式',modes,modes,['数学校园','数学无尽','迷你校园','经典故事','经典无尽']],
 count:['笔记本数量',7,[3,5,7]],limit:['追逐前时限（秒，0 不限）',45,0,86400],chaseLimit:['追逐后时限（秒，0 不限）',0,0,86400],
 enabledLevels:['难度等级',levels,levels],generate:['随机生成变式',true],
 trigger:['出题方式',['book'],['book','time','stage','continuous'],['笔记本','间隔','检查点','持续']],
 interval:['间隔秒数',22,1,3600],burst:['混合连续题数',2,2,7]
};
const liveKeys=Object.keys(schema).slice(0,8);
function settings(v={}){
 ensure(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>Object.hasOwn(schema,k)),'配置字段无效');
 return Object.fromEntries(Object.entries(schema).map(([k,[label,def,a,b]])=>{
  const item=Object.hasOwn(v,k)?v[k]:{mode:'free',value:def};
  ensure(item&&['free','default','lock'].includes(item.mode),'策略无效 '+label);
  let value=item.value;
  if(Array.isArray(def)){
   ensure(Array.isArray(value)&&value.length&&value.length<=a.length&&new Set(value).size===value.length&&value.every(x=>a.includes(x)),'请选择有效的'+label);
   value=a.filter(x=>value.includes(x))
  }else ensure(typeof def==='boolean'?typeof value==='boolean':Array.isArray(a)?a.includes(value):Number.isInteger(value)&&value>=a&&value<=b,'无效的'+label);
  return [k,{mode:item.mode,value}]
 }))
}
function policies(sql){
 const first={rev:0,created:0,timing:'next',values:settings(),liveRev:0,live:{}};
 async function read(n){
  if(n===0)return first;
  const row=await sql.one('SELECT payload FROM game_settings '+(n==null?'ORDER BY rev DESC LIMIT 1':'WHERE rev=?'),...(n==null?[]:[n]));
  ensure(n==null||row,'配置版本不存在',404);return row?JSON.parse(row.payload):first
 }
 async function run(x){
  const prev=await read();
  if(x.op==='settings')return {...prev,schema,liveKeys};
  if(x.op==='settingsHistory'){
   const history=await sql.all('SELECT rev,created,timing FROM game_settings WHERE rev<? ORDER BY rev DESC LIMIT 30',x.before??Number.MAX_SAFE_INTEGER);
   return {history}
  }
  if(x.op==='settingsView'){ensure(Number.isInteger(x.version));return read(x.version)}
  ensure(x.op==='settingsSave'&&['now','next'].includes(x.timing)&&x.values&&Object.keys(x.values).length===Object.keys(schema).length,'请提交完整配置');
  ensure(x.version===prev.rev,'配置已更新，请备份草稿后重新打开',409);
  const rev=prev.rev+1,values=settings(x.values),created=Date.now(),timing=x.timing;
  const live=timing==='now'?Object.fromEntries(liveKeys.map(k=>[k,values[k]])):prev.live;
  const row={rev,created,values,timing,live,liveRev:timing==='now'?rev:prev.liveRev};
  ensure(await sql.run('INSERT INTO game_settings(rev,created,timing,payload) SELECT ?,?,?,? WHERE COALESCE((SELECT MAX(rev) FROM game_settings),0)=?',rev,created,timing,JSON.stringify(row),prev.rev)>0,'配置保存冲突',409);
  return row
 }
 async function enforce(x){
  const p=await read(),v=p.values;
  if(x.policyRev!=null||Object.values(v).some(item=>item.mode==='lock'))ensure(x.policyRev===p.rev,'全局配置已更新，请重新开始',409);
  if(v.gameMode.mode==='lock')ensure(v.gameMode.value.includes(x.mode),'此模式已关闭',403);
  if(['story','endless'].includes(x.mode))return;
  for(const k of ['count','limit','chaseLimit','generate','trigger','interval','burst','enabledLevels']){
   if(v[k].mode!=='lock')continue;
   let expected=v[k].value;
   if(k==='trigger')expected=expected.join('+');
   ensure(JSON.stringify(x.rules?.[k==='chaseLimit'?'chase':k])===JSON.stringify(expected),'开局参数与全服设置不符 '+k,409)
  }
 }
 return {read,run,enforce}
}
