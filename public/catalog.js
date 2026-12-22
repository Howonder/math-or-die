function tagsOf161(value){return [...new Set(String(value||'').split(/[,，、;；]/).map(t=>t.trim()).filter(Boolean))]}
function search161(q,term,tag=''){
 const tags=tagsOf161(q.tags);
 if(tag&&!tags.includes(tag))return false;
 const norm=x=>x.normalize('NFKC').toLowerCase().replaceAll('π','pi').replaceAll('−','-');
 const words=norm(term).trim().split(/\s+/),hay=norm([q.id,q.topic,q.text,q.en,q.latex,q.answer,q.generator?.answer,q.generator?.text,q.generator?.en,q.generator?.latex,...tags].join(' '));
 return words.every(w=>hay.includes(w))
}
function tagFilter161(select,bank,title){
 const value=select.value;select.replaceChildren(new Option(title,''));
 for(const tag of [...new Set(bank.flatMap(q=>tagsOf161(q.tags)))].sort((a,b)=>a.localeCompare(b,'zh-CN')))select.add(new Option(tag,tag));
 select.value=value;if(!select.value)select.value=''
}
const $=k=>document.getElementById(k),en=location.search==='?en',t=(a,b)=>en?b:a;
document.documentElement.lang=t('zh-CN','en');
$('lang').textContent=t('English','简体中文');$('lang').href=en?'?zh':'?en';
$('submit').textContent=t('投稿','Submit');$('submit').href='submit.html'+(en?'?en':'');
$('title').textContent=t('公共题库','Question bank');
$('note').textContent=t('含内置题和审核通过的投稿。随机题展示一组固定样例。','Built-in and approved questions. Generators show one example.');
$('query').placeholder=t('搜索题面、公式、答案、标签或编号','Search prompts, formulas, answers, tags or IDs');
$('level').add(new Option(t('全部难度','All levels'),''));
for(let i=1;i<=12;i++)$('level').add(new Option(t('难度 ','Level ')+i,i));
$('more').textContent=t('显示更多','Show more');
let items=[],limit=30;
function add(parent,tag,text){let el=document.createElement(tag);parent.append(el);el.textContent=text;return el}
function render(){
 const matches=items.filter(q=>(!$('level').value||+$('level').value===q.level)&&search161(q,$('query').value,$('tag').value));
 $('total').textContent=matches.length+' / '+items.length;$('rows').replaceChildren();
 for(const q of matches.slice(0,limit)){
  let a=add($('rows'),'article','');
  add(a,'small',q.id+' · L'+q.level+'　'+tagsOf161(q.tags).map(v=>'#'+v).join('  '));
  add(a,'p',(en?q.en:q.text)||q.text||q.en);
  if(q.latex){let f=add(a,'div',q.latex);try{katex.render(q.latex,f,{output:'mathml',trust:false,maxSize:12,maxExpand:300})}catch{f.textContent=q.latex}}
  let d=add(a,'details','');add(d,'summary',t('查看答案','Answer'));add(d,'code',q.answer);
  if(!en&&q.hint)add(d,'p',q.hint)
 }
 $('more').hidden=matches.length<=limit
}
$('query').oninput=$('level').onchange=$('tag').onchange=()=>{limit=30;render()};
$('more').onclick=()=>{limit+=30;render()};
fetch((window.MOD_API||'')+'/api/catalog').then(r=>r.json()).then(data=>{if(!Array.isArray(data.questions))throw Error();items=data.questions;tagFilter161($('tag'),items,t('全部标签','All tags'));render()}).catch(()=>{$('total').textContent=t('加载失败，请刷新','Reload to retry')});
