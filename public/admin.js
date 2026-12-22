'use strict';
(()=>{
const $=id=>document.getElementById(id),states={all:'全部在库',active:'启用中',disabled:'已停用',deleted:'回收站'},sources={admin:'管理员',community:'玩家投稿',builtin:'内置'},ops={enable:'启用',disable:'停用',delete:'移至回收站',restore:'恢复为停用',batch:'批量编辑'};
let token='',rev=-1,rows=[],state='all',page=1,selected=new Set(),filtered=[],shown=[],busy=false,dirty=false;
const tags=s=>[...new Set(s.split(/[,，、;；]/).map(v=>v.trim()).filter(Boolean))];
const norm=s=>s.normalize('NFKC').toLowerCase().replaceAll('π','pi').replaceAll('−','-');
function add(parent,type,text='',cls=''){const el=document.createElement(type);el.className=cls;el.textContent=text;parent.append(el);return el}
function button(parent,text,fn,cls){const el=add(parent,'button',text,cls);el.type='button';el.onclick=guard(fn);return el}
function tell(text){$($('modal').open?'notice':'message').textContent=text}
function guard(fn){return async e=>{
 e?.preventDefault();if(busy)return;busy=true;
 try{tell('');await fn(e)}catch(err){tell(err.message||'操作失败，请核对输入和网络连接')}finally{busy=false}
}}
async function api(op,data={}){
 const res=await fetch('/api/admin',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({op,rev,...data})});
 const reply=await res.json().catch(()=>({}));
 if(!res.ok)throw Error(res.status===403?'密钥无效或权限不足':reply.error||'请求失败 '+res.status);
 return reply
}
function modal(title){
 $('heading').textContent=title;$('notice').textContent='';$('body').replaceChildren();dirty=false;
 if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0;return $('body')
}
function close(){
 if(busy||dirty&&!confirm('放弃未保存的修改？'))return;
 dirty=false;$('modal').close();$('body').replaceChildren()
}
$('close').onclick=close;$('modal').oncancel=e=>{e.preventDefault();close()};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
$('exit').onclick=()=>{token='';location.reload()};
$('login').onsubmit=guard(async()=>{token=$('secret').value.trim();$('secret').value='';try{await load()}catch(e){token='';throw e}});
$('refresh').onclick=guard(()=>load());
async function load(){
 const data=await api('list');rev=data.rev;rows=data.rows;
 $('desk').hidden=$('exit').hidden=false;$('login').hidden=true;$('version').textContent='版本 '+rev+' · '+rows.length+' 条记录';
 const last=$('tag').value;$('tag').replaceChildren(new Option('全部标签',''));
 for(const v of [...new Set(rows.flatMap(r=>r.q.tags||[]))].sort((a,b)=>a.localeCompare(b,'zh'))) $('tag').add(new Option(v,v));
 $('tag').value=last;if(!$('tag').value)$('tag').value='';
 selected.clear();render()
}
function reset(){page=1;selected.clear();render()}
for(let i=1;i<=12;i++)$('level').add(new Option('难度 '+i,i));
for(const id of ['query','level','tag','origin','type'])$(id).oninput=reset;
function matches(r){
 const q=r.q;if(state==='all'?r.status==='deleted':r.status!==state)return false;
 if($('origin').value&&r.origin!==$('origin').value||$('level').value&&q.level!==+$('level').value||$('type').value&&$('type').value!==(q.generator?'gen':'fixed')||$('tag').value&&!q.tags?.includes($('tag').value))return false;
 const hay=norm([q.id,q.text,q.en,q.topic,q.latex,q.answer,q.tags,q.generator?.answer,q.generator?.text,q.generator?.spec].join(' '));
 return norm($('query').value).trim().split(/\s+/).every(v=>hay.includes(v))
}
function update(){
 $('count').textContent='匹配 '+filtered.length+' · 已选 '+selected.size;
 $('all').checked=!!shown.length&&shown.every(r=>selected.has(r.q.id));
 $('all').indeterminate=!$('all').checked&&shown.some(r=>selected.has(r.q.id));
 for(const b of document.querySelectorAll('[data-op]')){
  b.hidden=(state==='deleted')!==(b.dataset.op==='restore');b.disabled=!selected.size
 }
}
function render(){
 $('tabs').replaceChildren();
 for(const [k,v] of Object.entries(states)){
  const n=rows.filter(r=>k==='all'?r.status!=='deleted':r.status===k).length;
  button($('tabs'),v+' '+n,()=>{state=k;reset()},state===k?'selected':'')
 }
 filtered=rows.filter(matches);let pages=Math.max(1,Math.ceil(filtered.length/20));page=Math.max(1,Math.min(page,pages));shown=filtered.slice((page-1)*20,page*20);
 const list=$('list');list.replaceChildren();
 if(!shown.length)add(list,'article','没有符合条件的题目');
 for(const r of shown){
  const q=r.q,a=add(list,'article'),c=add(a,'input');c.type='checkbox';c.setAttribute('aria-label','选择 '+q.id);c.checked=selected.has(q.id);c.onchange=()=>{if(c.checked)selected.add(q.id);else selected.delete(q.id);update()};
  const info=add(a,'div');add(info,'div',[q.id,'L'+q.level,sources[r.origin],states[r.status],q.generator?'生成器':'固定题'].join('　·　'),'meta');
  add(info,'p',q.text||q.en);
  if(q.latex)add(info,'div',q.latex);
  const meta=add(info,'div','答案　'+q.answer,'meta');for(const t of q.tags||[])add(meta,'em',t);
  const actions=add(a,'div','','row');
  if(r.status==='deleted'){button(actions,'恢复',()=>act('restore',[q.id]));continue}
  button(actions,'编辑',()=>edit(q));button(actions,'复制为新题',()=>edit(q,true));
  const op=r.status==='active'?'disable':'enable';
  button(actions,ops[op],()=>act(op,[q.id]));button(actions,'删除',()=>act('delete',[q.id]),'danger')
 }
 $('page').textContent=page+' / '+pages;$('prev').disabled=page<=1;$('next').disabled=page>=pages;update()
}
$('prev').onclick=()=>{page--;render();scrollTo(0,0)};$('next').onclick=()=>{page++;render();scrollTo(0,0)};
$('all').onchange=()=>{for(const {q} of shown)if($('all').checked)selected.add(q.id);else selected.delete(q.id);render()};
$('selectMatches').onclick=()=>{selected=new Set(filtered.map(r=>r.q.id));render()};
$('clear').onclick=()=>{selected.clear();render()};
async function write(op,data){
 const result=await api(op,data);
 dirty=false;$('modal').close();$('body').replaceChildren();
 try{await load();tell('已保存为版本 '+result.rev+'，新开局使用最新启用题目。')}catch{tell('版本 '+result.rev+' 已保存，列表未刷新，请点击刷新。')}
}
for(const btn of document.querySelectorAll('[data-op]'))btn.onclick=guard(()=>act(btn.dataset.op,[...selected]));
async function act(op,ids){
 if(!ids.length)return;
 if(op!=='batch'){
  if(confirm('确认对 '+ids.length+' 道题执行「'+ops[op]+'」？'+(op==='restore'?'恢复后须另行启用。':'')))await write(op,{ids});
  return
 }
 const box=modal('批量修改 '+ids.length+' 道题');
 const l=add(add(box,'label','难度'),'select');l.add(new Option('保持不变',''));for(let i=1;i<=12;i++)l.add(new Option(i,i));
 const mode=add(add(box,'label','标签处理'),'select');for(const [k,v] of [['','保持不变'],['append','追加'],['replace','替换全部标签（留空清除）']])mode.add(new Option(v,k));
 const t=add(add(box,'label','标签 · 逗号分隔'),'input');
 button(box,'确认批量修改',async()=>{if(!l.value&&!mode.value)throw Error('请选择难度或标签处理方式');
 if(confirm('将修改 '+ids.length+' 道题，确认保存？'))await write('batch',{ids,level:l.value?+l.value:null,tags:mode.value?tags(t.value):null,append:mode.value==='append'})},'primary')
}
$('new').onclick=()=>edit();
function edit(q={},copy=false){
 const creating=!q.id||copy,box=modal(creating?'新建题目':'编辑 '+q.id);
 box.append($('editor').content.cloneNode(true));const form=$('edit'),f=form.elements;
 const src={...q,...q.generator,...q.source,id:creating?'M'+Date.now():q.id,level:q.level||1,tags:(q.tags||[]).join('，')};
 for(const k of ['id','level','topic','tags','spec','text','en','voice','enVoice','latex','answer','hint','paper','url','basis'])f.namedItem(k).value=src[k]||'';
 f.id.readOnly=!creating;f.random.checked=!!q.generator;
 f.random.onchange=()=>{$('gen').hidden=!f.random.checked};f.random.onchange();
 $('refs').open=q.level>10;f.level.onchange=()=>{if(+f.level.value>10)$('refs').open=true};
 form.oninput=()=>{dirty=true;$('preview').hidden=true};
 function get(){
  const data=Object.fromEntries(new FormData(form));
  const item={id:data.id.trim(),level:+data.level,topic:data.topic,tags:tags(data.tags),hint:data.hint};
  if(data.paper||data.url||data.basis)item.source={paper:data.paper,url:data.url,basis:data.basis};
  const values={};for(let k of ['text','en','latex','voice','enVoice','answer'])values[k]=data[k];
  if(f.random.checked)item.generator={...values,spec:data.spec};else Object.assign(item,values);
  return item
 }
 $('roll').onclick=guard(async()=>{
  if(!form.reportValidity())return;
  const {sample}=await api('preview',{question:get()});const out=$('preview');out.hidden=false;out.replaceChildren();
  add(out,'p',sample.text);add(out,'p',sample.en);
  if(sample.latex)katex.render(sample.latex,add(out,'div'),{trust:false,output:'mathml',maxSize:12,maxExpand:300});
  add(out,'strong','答案　'+sample.answer);add(out,'p','试算只验证当前样例的表达式，题意和解法需人工核对。')
 });
 form.onsubmit=guard(async()=>{
  const question=get();await write(creating?'create':'edit',{id:q.id,question})
 })
}
function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('transfer').onclick=()=>{
 const box=modal('导入与备份');add(box,'p','整库备份包含停用和已删除的题目。请妥善保存，不要提交到公开仓库。');
 const actions=add(box,'div','','row');
 button(actions,'导出启用题 bank.json',()=>download('bank.json',{questions:rows.filter(r=>r.status==='active').map(r=>r.q)}));
 button(actions,'备份所有状态',()=>download('private-backup-v'+rev+'.json',{format:'private-17',rev,rows}));
 add(box,'h3','导入 JSON');add(box,'p','普通题库按编号合并，覆盖同编号题目并保留其启停状态。新题直接启用。私有备份将整体替换题库，旧版本可回滚。');
 const file=add(box,'input');file.type='file';file.accept='.json';
 button(box,'检查并导入',async()=>{
  const f=file.files[0];if(!f)throw Error('请选择 JSON 文件');
  const data=JSON.parse(await f.text());
  if(data.format==='private-17'&&Array.isArray(data.rows)){
   if(confirm('用 '+data.rows.length+' 条备份记录替换当前全部题库？'))await write('backup',{rows:data.rows})
  }else if(Array.isArray(data.questions)){
   const ids=new Set(rows.map(r=>r.q.id)),n=data.questions.filter(q=>ids.has(q.id)).length;
   if(confirm('新增 '+(data.questions.length-n)+' 条，覆盖 '+n+' 条，继续？'))await write('import',{questions:data.questions})
  }else throw Error('文件须含 questions 数组或来自整库备份')
 },'primary')
};
$('history').onclick=guard(async()=>{
 const box=modal('版本记录');add(box,'p','点击查看每次修改前后的数据。还原将新建一个版本，不会清除其后的历史。');
 const list=add(box,'div'),more=button(box,'更多记录',()=>next());let before;
 async function next(){
  const {history}=await api('history',{before});more.hidden=history.length<40;
  for(const h of history){
   before=h.rev;const row=add(list,'section');const a=add(row,'div','','row');
   add(a,'b','v'+h.rev);add(a,'span',new Date(h.created).toLocaleString());add(a,'small',h.action);
   button(a,'查看变更',async()=>{
    if(row.querySelector('pre')){row.querySelector('pre').remove();return}
    const {diff}=await api('inspect',{version:h.rev});add(row,'pre',JSON.stringify(diff,null,2))
   });
   if(h.rev<rev)button(a,'还原此版本',async()=>{if(confirm('用版本 '+h.rev+' 的全部题目及状态替换当前版本？'))await write('rollback',{version:h.rev})},'danger')
  }
 }
 await next()
});
$('globalSettings').onclick=guard(async()=>{
 const data=await api('settings'),{schema,liveKeys}=data;
 const root=modal('全局游戏设置 · v'+data.rev);
 add(root,'p','玩家自定沿用个人偏好。推荐默认值允许玩家调整。强制执行会锁定游戏内相应设置。网页防护不能阻止系统拍摄或客户端篡改。');
 const form=add(root,'form','','policies'),fields={};
 function select(box,items){
  const el=add(box,'select');for(const [id,text] of items)el.add(new Option(text,id));return el
 }
 for(const [k,[label,def,a,b]] of Object.entries(schema)){
  if(k==='photoShield')add(form,'h3','对局中可更新');
  if(k==='gameMode'){
   add(form,'h3','下局生效');
   add(form,'small','强制模式清单会关闭未勾选的模式。推荐时默认选第一个勾选项。经典故事和经典无尽沿用经典出题规则。')
  }
  const row=add(form,'div','','policyRow');row.dataset.key=k;
  const title=add(row,'strong',label),policy=select(row,[['free','玩家自定'],['default','推荐默认值'],['lock','强制执行']]);
  policy.setAttribute('aria-label',label+'策略');
  const cell=add(row,'div','','row'),checks=[];
  let control;
  if(Array.isArray(def)){
   for(const [i,val] of a.entries()){
    const wrap=add(cell,'label'),c=add(wrap,'input');c.type='checkbox';wrap.append(b?.[i]||String(val));checks.push(c)
   }
  }else if(typeof def==='boolean')control=select(cell,[['true','开启'],['false','关闭']]);
  else if(Array.isArray(a))control=select(cell,a.map(n=>[n,n+' 本']));
  else {control=add(cell,'input');control.type='number';control.required=true;control.min=a;control.max=b}
  control?.setAttribute('aria-label',label);
  function lock(){for(const el of cell.querySelectorAll('input,select'))el.disabled=policy.value==='free'}
  policy.onchange=lock;
  fields[k]={
   set({mode,value}){
    policy.value=mode;if(control)control.value=String(value);else checks.forEach((c,i)=>c.checked=value.includes(a[i]));lock()
   },
   get(){
    const value=checks.length?a.filter((v,i)=>checks[i].checked):typeof def==='boolean'?control.value==='true':Number(control.value);
    if(checks.length&&!value.length&&policy.value!=='free')throw Error('请至少选择一项 '+label);
    return {mode:policy.value,value:policy.value==='free'?def:value}
   }
  }
 }
 function put(values){
  for(const [k,[,def,a,b]] of Object.entries(schema)){
   const x=values?.[k],v=x?.value;
   if(!x||!['free','lock','default'].includes(x.mode)||!(Array.isArray(def)?Array.isArray(v)&&v.length&&v.every(y=>a.includes(y)):typeof def==='boolean'?typeof v==='boolean':Array.isArray(a)?a.includes(v):Number.isInteger(v)&&v>=a&&v<=b))throw Error('配置无效 '+k)
  }
  for(const k in fields)fields[k].set(values[k])
 }
 const get=()=>Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.get()]));
 put(data.values);form.oninput=()=>dirty=true;
 const actions=add(form,'div','','row');
 button(actions,'导出当前配置',()=>download('settings-v'+data.rev+'.json',{format:'MOD18',values:get()}));
 const file=add(actions,'input');file.type='file';file.accept='.json';file.hidden=true;
 file.onchange=guard(async()=>{const f=file.files[0];file.value='';if(!f)return;const j=JSON.parse(await f.text());if(j.format!=='MOD18')throw Error('请选择游戏设置备份');put(j.values);dirty=true;tell('备份已载入，发布后生效')});
 button(actions,'导入备份',()=>file.click());
 button(actions,'恢复初始设置',()=>{if(confirm('恢复为玩家自定？发布后生效。')){put(Object.fromEntries(Object.entries(schema).map(([k,s])=>[k,{mode:'free',value:s[1]}])));dirty=true}});
 const history=add(form,'details');add(history,'summary','历史版本与还原');
 const log=add(history,'div');let before;
 async function more(){
  const list=(await api('settingsHistory',{before})).history;
  if(list.length<30){next.hidden=true;list.push({rev:0})}
  for(const h of list){
   before=h.rev;const row=add(log,'section','','row');
   add(row,'span',h.rev?'v'+h.rev+' · '+new Date(h.created).toLocaleString()+' · '+(h.timing==='now'?'即时':'下局'):'v0 · 初始设置');
   const load=async()=> (await api('settingsView',{version:h.rev})).values;
   button(row,'查看',async()=>{if(row.querySelector('pre'))return row.querySelector('pre').remove();add(row,'pre',JSON.stringify(await load(),null,2))});
   button(row,'载入此版本',async()=>{if(dirty&&!confirm('覆盖未发布的修改？'))return;put(await load());dirty=true;history.open=false;tell('已载入 v'+h.rev+'，核对并发布后生效');$('modal').scrollTop=0})
  }
 }
 const next=button(history,'更多记录',more);await more();
 add(form,'p','立即更新会在联网客户端下次检查时应用上半区全部设置，通常在 15 秒内。下半区始终只影响新局。');
 const footer=add(form,'div','','row buttons');
 const timing=select(footer,[['next','全部从下一局开始'],['now','立即更新可用项']]);timing.id='timing';
 const save=add(footer,'button','发布设置','primary');save.id='publishSettings';save.type='submit';
 form.onsubmit=guard(async()=>{
  const values=get();
  if(!confirm(timing.value==='now'?'立即更新在线客户端的可用项，其余下局生效？':'将此配置应用于所有新开局？'))return;
  const result=await api('settingsSave',{version:data.rev,timing:timing.value,values});
  dirty=false;$('modal').close();tell('全局设置 v'+result.rev+' 已发布。'+(result.timing==='now'?'在线客户端将在下次检查时应用即时项。':'下局生效。'))
 })
});
})();
