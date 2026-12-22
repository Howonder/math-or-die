const by=id=>document.getElementById(id),admin=document.querySelector('[data-review]'),en=location.search==='?en',t=(a,b)=>en?b:a,api=window.MOD_API||'';
document.documentElement.lang=en?'en':'zh-CN';by('lang').href=en?'?zh':'?en';by('lang').textContent=t('English','简体中文');
by('title').textContent=admin?t('题目审核','Review queue'):t('提交一道数学题','Submit a question');
by('note').textContent=admin?t('核验答案、难度、双语题面与朗读稿后再批准。','Verify the solution, level, translations and spoken text before approval.'):t('无需登录或通关。中英文题干任选其一，答案须为实数表达式。请只提交允许公开使用的内容，不要填写个人信息。审核后可能编辑、翻译并公开收录。','No account or game completion needed. Write in either language and give a real-valued answer. Submit only material you allow to be edited, translated and published. Omit personal details.');
let token='';
async function send(route,data){
 const r=await fetch(api+'/api/'+route,{method:data?'POST':'GET',headers:{...data&&{'Content-Type':'application/json'},...token&&{Authorization:'Bearer '+token}},body:data?JSON.stringify(data):undefined});
 if(!r.ok)throw Error('HTTP '+r.status);return r.json()
}
function make(tag,parent,text=''){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
function form(q={}){
 const f=make('form',by('area'));let fields={};
 if(admin){make('small',f,q.id);f.dataset.id=q.id}
 const names={text:t('中文题干','Chinese prompt'),en:t('英文题干','English prompt'),latex:t('公式（可选，LaTeX）','Formula (optional LaTeX)'),answer:t('答案，如 1/3、pi、sqrt(2)','Answer, e.g. 1/3, pi, sqrt(2)'),level:t('建议难度 · 1 小学 — 10 博士资格考','Level · 1 elementary — 10 PhD qualifying exam'),voice:t('中文朗读稿','Chinese narration'),enVoice:t('英语朗读稿','English narration')};
 names.tags=t('分类标签 · 逗号分隔，最多 12 个','Tags · comma separated, up to 12');
 if(admin)names.topic=t('题型标识（同类共用，留空使用编号）','Topic ID (share across variants, blank for new)');
 for(let [k,label] of Object.entries(names)){
  const l=make('label',f,label),el=fields[k]=make(['text','en','voice','enVoice'].includes(k)?'textarea':'input',l);
  el.value=q[k]??(k==='level'?3:'');el.maxLength=k==='topic'?80:k==='answer'?8192:32768;
  if(k==='level'){el.type='number';el.min=1;el.max=10}
  el.required=['answer','level'].includes(k)||!!(admin&&k!=='latex'&&k!=='topic'&&k!=='tags');
 }
 const go=make('button',f,admin?t('批准并加入题库','Approve'):t('提交审核','Submit for review'));
 const state=make('output',f);
 async function decide(status){
  go.disabled=true;
  try{
   const x=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));
   if(status!=='rejected'&&!x.text&&!x.en)throw Error(t('请填写题干','Enter a prompt'));
   if(admin&&status==='approved')katex.renderToString(x.latex,{throwOnError:true,trust:false,maxExpand:300,maxSize:12});
   let r=await send(admin?'review/decide':'submit',{...x,id:q.id,status});
   if(admin){f.remove();by('status').textContent=q.id+' · '+status}
   else{f.reset();fields.level.value=3;state.textContent=t('已收到，待审核。编号 ','Pending review. ID ')+r.id}
  }catch(e){state.textContent=t('请检查内容和连接。','Check the fields and connection. ')+e.message}finally{go.disabled=false}
 }
 f.onsubmit=e=>{e.preventDefault();decide('approved')};
 if(admin){let reject=make('button',f,t('拒绝','Reject'));reject.type='button';reject.className='alt';reject.onclick=()=>decide('rejected')}
}
if(!admin)form();else{
 const filter=make('input',by('area'));filter.type='search';filter.placeholder=t('搜索待审题面、答案、标签或编号','Search pending questions, answers, tags or IDs');
 filter.oninput=()=>document.querySelectorAll('form').forEach(f=>{const hay=[f.dataset.id,...Array.from(f.elements,el=>el.value)].join(' ').toLowerCase();f.hidden=!filter.value.toLowerCase().trim().split(/\s+/).every(w=>hay.includes(w))});
 const auth=make('input',by('area'));auth.type='password';auth.placeholder=t('审核密钥','Review token');
 let btn=make('button',by('area'),t('读取待审题目','Load queue'));
 btn.onclick=async()=>{token=auth.value||token;auth.value='';try{const data=await send('review');document.querySelectorAll('form').forEach(n=>n.remove());data.forEach(form);filter.oninput();by('status').textContent=String(data.length)}catch(e){by('status').textContent=e.message}}
}

const catalog=make('a',document.querySelector('nav'),t('浏览题库','Question bank'));catalog.href='bank.html'+(en?'?en':'');
