'use strict';
const $=id=>document.getElementById(id),T=THREE,texOpts={displayMode:true,throwOnError:true,trust:false,maxSize:12,maxExpand:300};
function calc(s,report){
 s=String(s).toLowerCase().replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').trim();
 if(!s||s.length>8192)throw Error('请填写答案');
 let depth16=0;for(const c of s){if(c==='('&&++depth16>96)throw Error('括号过深');if(c===')')depth16--}if((s.match(/\^/g)||[]).length>96||/[+-]{64}/.test(s))throw Error('表达式过深');
 let a=s.match(/\d+\.?\d*|\.\d+|[a-z]+|[^\s]/g),i=0;
 function take(t){if(a[i]===t){i++;return true}return false}
 function atom(){
 let t=a[i++];if(t==='('){let x=sum();if(!take(')'))throw 0;return x}
 if(t==='pi')return Math.PI;if(t==='e')return Math.E;
 if(['sqrt','sin','cos','tan','abs','ln','log','exp'].includes(t)){if(a[i]!=='(')throw 0;return Math[t==='ln'?'log':t==='log'?'log10':t](atom())}
 if(!isFinite(Number(t)))throw 0;return +t}
 function power(){if(take('-'))return -power();if(take('+'))return power();let v=atom();return take('^')?v**power():v}
 function product(){let start=i,v=power();for(;;){if(take('*'))v*=power();else if(take('/')){
  const slash=i-1,b=power();if(!b)throw 0;
  if(report&&!report.unreduced&&Number.isInteger(v)&&Number.isInteger(b)){
   const exact=(n,t)=>{
    if(Number.isSafeInteger(n))return BigInt(n);
    const m=t.match(/^([+-]?\d+)(?:\^(\d+))?$/);
    if(m&&m[1].length<=120&&(!m[2]||+m[2]<=256))return BigInt(m[1])**BigInt(m[2]||1);
    return BigInt(n)
   };
   let top=exact(v,a.slice(start,slash).join('')),bottom=exact(b,a.slice(slash+1,i).join(''));
   let x=top<0n?-top:top,y=bottom<0n?-bottom:bottom;
   while(y){const r=x%y;x=y;y=r}
   if(x>1n){
    report.unreduced=true;
    if(bottom<0n){top=-top;bottom=-bottom}
    const ratio=String(top/x)+(bottom===x?'':'/'+String(bottom/x));
    report.next=a.slice(0,start).join('')+ratio+a.slice(i).join('')
   }
  }
  v/=b
 }else if(i<a.length&&/^[a-z(]/.test(a[i]))v*=power();else return v}}
 function sum(){let v=product();while(i<a.length){if(take('+'))v+=product();else if(take('-'))v-=product();else break}return v}
 let v=sum();if(!Number.isFinite(v)||i!==a.length)throw 0;return v
}
// Normalize references only. Player submissions always keep their original form.
function reduceParts153(s){
 s=String(s);
 // Cancel common factors before expanding large powers beyond the input length.
 const pow=s.match(/^(\d+)\^(\d+)\/(\d+)$/);
 if(pow&&+pow[2]<=256&&+pow[3]>0){
  let base=BigInt(pow[1]),k=+pow[2],den=BigInt(pow[3]),factor=1n;
  while(k>0&&den>1n){
   let x=base,y=den;while(y){let r=x%y;x=y;y=r}
   if(x===1n)break;
   factor*=base/x;den/=x;k--
  }
  if(k<+pow[2]){
   const compact=[den>1n?'1/'+den:'',factor!==1n?String(factor):'',k?base+'^'+k:''].filter(Boolean).join('*')||'1';
   if(compact.length<=8192&&s.length<8193&&Math.abs(calc(compact)-calc(s))<=1e-9*Math.max(1,Math.abs(calc(s))))s=compact
  }
 }
 for(let j=0;j<50;j++){
  const report={},value=calc(s,report);
  if(!report.unreduced)return s;
  if(report.next.length>8192||Math.abs(calc(report.next)-value)>1e-9*Math.max(1,Math.abs(value)))return s;
  s=report.next
 }
 return s
}
// Parse rational references exactly. No evaluation of arbitrary code.
function clean153(s){
 return String(s).toLowerCase().replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s/g,'')
}
function gcd153(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t}return a}
function rational153(s){
 if(!s||s.length>8192||/[^\d.+*/()^-]/.test(s))return null;
 let i=0;
 function rat(a,b=1n){
  if(!b||a.toString().length>400||b.toString().length>400)throw 0;
  let g=gcd153(a,b)*(b<0n?-1n:1n);return [a/g,b/g]
 }
 function pow(){
  if(s[i]==='-'||s[i]==='+'){let neg=s[i++]==='-',[x,y]=pow();return [neg?-x:x,y]}
  let r;
  if(s[i]==='('){i++;r=sum();if(s[i++]!==')')throw 0}
  else{let t=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/)[0];i+=t.length;
   r=rat(BigInt(t.replace('.','')),10n**BigInt((t.split('.')[1]||'').length))}
  if(s[i]==='^'){
   i++;let [k,d]=pow();if(d!==1n||k>256n||k< -256n)throw 0;
   r=k<0n?rat(r[1]**(-k),r[0]**(-k)):rat(r[0]**k,r[1]**k)
  }
  return r
 }
 function prod(){
  let [a,b]=pow();while(s[i]==='*'||s[i]==='/'){
   let div=s[i++]==='/',[x,y]=pow();[a,b]=div?rat(a*y,b*x):rat(a*x,b*y)
  }return [a,b]
 }
 function sum(){
  let [a,b]=prod();while(s[i]==='+'||s[i]==='-'){
   let sub=s[i++]==='-',[x,y]=prod();[a,b]=rat(a*y+(sub?-1n:1n)*b*x,b*y)
  }return [a,b]
 }
 try{const r=sum();return i===s.length?r:null}catch{return null}
}
function simplest(s){
 calc(s);s=clean153(s);
 // Normalize equivalent reference notation before comparing the submitted form.
 s=s.replace(/^(\d+)\^(?:\(1\/2\)|0?\.5)$/,'sqrt($1)').replace(/^e\*e$/,'exp(2)');
 const simpleExponent=s.match(/^exp\(([-+\d*/.()]+)\)$/);
 if(simpleExponent){
  const a=rational153(simpleExponent[1]);
  if(a&&a[1]===1n&&a[0]>=-740n&&a[0]<=709n)s='exp('+a[0]+')'
 }
 const rad=s.match(/^sqrt\(([-+\d*/.()]+)\)$/);
 if(rad){
  const a=rational153(rad[1]);
  if(a&&a[0]>=0n&&a[1]===1n&&a[0]<=100000000n)s='sqrt('+a[0]+')'
 }

 const r=rational153(s);
 if(r){
  const t=String(r[0])+(r[1]===1n?'':'/'+r[1]);
  if(t.length<=8192)return t
 }
 const chosen={
  'pi/(2*sqrt(2))':'pi*sqrt(2)/4','1/2+1/sqrt(3)':'(3+2*sqrt(3))/6',
  '((4+sqrt(13))/6)^2':'(29+8*sqrt(13))/36','ln(1)':'0','ln(e)':'1','exp(0)':'1','exp(1)':'e',
  'sin(0)':'0','cos(0)':'1','sin(pi/2)':'1','cos(pi)':'-1','tan(0)':'0','sin(pi)':'0'
 };
 if(Object.hasOwn(chosen,s))return chosen[s];
 const m=s.match(/^sqrt\((\d+)\)$/);
 if(m&&+m[1]<=100000000){
  let n=+m[1];if(!n)return '0';
  for(let k=Math.floor(Math.sqrt(n));k>1;k--)if(n%(k*k)===0)return n===k*k?String(k):k+'*sqrt('+(n/(k*k))+')'
 }
 return reduceParts153(s)
}
// Compare the form of symbolic answers, preserving operators and grouping.
// Commutative sums/products may be reordered. exp(x) and e^x share a key.
function form153(s){
 const ts=s.match(/\d+\.?\d*|\.\d+|[a-z]+|./g);let i=0;
 function atom(){
  let t=ts[i++];
  if(t==='('){let x=sum();if(ts[i++]!==')')throw 0;return x}
  if(t==='pi'||t==='e'||/^[.\d]/.test(t))return t;
  if(ts[i]!=='(')throw 0;
  let x=atom();return t==='exp'?'pow(e,'+x+')':t+'('+x+')'
 }
 function power(){
  if(ts[i]==='-'||ts[i]==='+'){let sign=ts[i++];return sign+'('+power()+')'}
  let x=atom();if(ts[i]==='^'){i++;return 'pow('+x+','+power()+')'}return x
 }
 function prod(){
  let pos=[],neg=[],sign='';
  function push(t,div){if(t.startsWith('-(')){sign=sign?'':'-';t=t.slice(2,-1)}(div?neg:pos).push(t)}
  push(power(),false);
  while(i<ts.length&&/^[a-z(*/]/.test(ts[i])){
   let op=ts[i];if(op==='*'||op==='/')i++;push(power(),op==='/')
  }
  let p=pos.sort().join('*')+(neg.length?'/'+neg.sort().join('*'):'');
  return sign?'-('+p+')':p
 }
 function sum(){
  const parts=[prod()];while(ts[i]==='+'||ts[i]==='-'){let sign=ts[i++],x=prod();parts.push(sign==='-'?'-('+x+')':x)}
  return parts.length===1?parts[0]:'sum('+parts.sort().join(',')+')'
 }
 const r=sum();if(i!==ts.length)throw 0;return r
}
function matchesAnswer(raw,expected){
 const n=calc(raw),s=clean153(raw),ref=simplest(expected);
 if(s===ref)return true;
 // A single irreducible root or exponential remains exact, even if a custom
 // reference used another notation. Never admit an unfinished argument.
 const root=s.match(/^sqrt\(([1-9]\d{0,7})\)$/);
 const exponent=s.match(/^(?:exp\((-?[1-9]\d{0,2})\)|e\^(-?[1-9]\d{0,2}))$/);
 if((root&&+root[1]>1&&simplest(s)===s)||(exponent&&+(exponent[1]||exponent[2])!==1&&n>1e-300)){
  const v=calc(ref);
  if((/[a-z^]/.test(clean153(expected))||/^[-+]?\d*\.\d{14,}$/.test(clean153(expected)))&&Math.abs(n-v)<=4*Number.EPSILON*Math.abs(n))return true
 }
 const q=rational153(ref);
 if(q){
  if(!/^-?(?:0|[1-9]\d*)?\.\d*[1-9]$/.test(s))return false;
  const p=rational153(s);return !!p&&q[0]===p[0]&&q[1]===p[1]
 }
 if(!/[a-z]/.test(s)||Math.abs(n-calc(ref))>1e-12*Math.max(1,Math.abs(n)))return false;
 try{return form153(s)===form153(ref)}catch{return false}
}
// Change only isolated numeric literals, never operators in expressions such as x^2/4.
function literal16(s){
 const reduce=(a,b,tex)=>{
  if(a.length>150||b.length>150||!BigInt(b))return tex?'\\frac{'+a+'}{'+b+'}':a+'/'+b;
  let x=BigInt(a),y=BigInt(b),u=x,v=y;
  while(v){[u,v]=[v,u%v]}
  x/=u;y/=u;
  return y===1n?String(x):tex?'\\frac{'+x+'}{'+y+'}':x+'/'+y
 };
 return s.replace(/\\(?:d|t)?frac\{(\d+)\}\{(\d+)\}/g,(_,a,b)=>reduce(a,b,true))
 .replace(/(^|[^A-Za-z\d.^_/*])([0-9]+)\/(\d+)(?![A-Za-z\d.^_/*])/gu,(_,p,a,b)=>p+reduce(a,b,false))
 .replace(/(^|[^\d.])(\d+)\.(\d+)(?![\d.])/g,(_,p,a,b)=>{let i=b.length;while(i&&b[i-1]==='0')i--;return p+a+(i?'.'+b.slice(0,i):'')})
}
function prompt16(q){
 const x={...q};for(const k of ['text','en','latex'])if(x[k])x[k]=literal16(x[k]);return x
}
function instance16(q,rng=Math.random){
 if(!q.generator)return prompt16({...q,answer:simplest(q.answer)});
 const g=q.generator,vars=Object.create(null);
 const sub=s=>s.replace(/[a-z]+/gi,x=>Object.hasOwn(vars,x)?'('+vars[x]+')':x);
 const num=s=>{const v=calc(sub(s));if(!Number.isSafeInteger(v))throw Error('变量须为安全整数 '+s);return v};
 for(let line of g.spec.split(/[;\n]/).map(x=>x.trim()).filter(Boolean)){
  const m=/^([a-z]+)\s*=\s*(.+)$/.exec(line);
  if(!m||Object.hasOwn(vars,m[1])||/^(pi|e|sin|cos|exp|ln|sqrt|log|tan|abs)$/.test(m[1]))throw Error(line);
  const [,name,expr]=m,t=expr.split('..'),a=num(t[0]),b=num(t.at(-1));
  if(t.length>2||b<a||b-a>1000000)throw Error(expr);
  vars[name]=a+Math.floor(rng()*(b-a+1))
 }
 const out={...q};delete out.generator;
 for(let k of ['text','en','latex','voice','enVoice'])out[k]=(g[k]||'').replace(/@\{([^{}]+)\}/g,(_,s)=>String(num(s)));
 out.voice||=out.text;out.enVoice||=out.en;
 out.answer=simplest(sub(g.answer.replace(/@\{([^{}]+)\}/g,(_,s)=>String(num(s)))));return prompt16(out)
}
function keys16(q){
 const norm=t=>t.normalize('NFKC').toLowerCase().replace(/[\d.]+/g,'#').replace(/[\s。，,？?！!]/g,'');
 return ['id:'+q.id,'topic:'+(q.topic||q.id),'stem:'+norm((q.text||q.en||'')+'|'+(q.latex||'')+(q.png||''))]
}
function typeset(q,node,opts=texOpts){
 node.replaceChildren();
 if(q.png){let im=document.createElement('img');im.src=q.png;im.alt=q.latex||q.text;im.style.cssText='max-width:100%;max-height:16vh;vertical-align:middle';node.append(im)}
 else katex.render(q.latex,node,opts)
}
function valid(bank){
 if(!Array.isArray(bank)||!bank.length||bank.length>20000)throw Error('题库需有 1–20000 道题');
 let ids=new Set;
 for(let q of bank){
 if(!q||typeof q.id!=='string'||!q.id.match(/^[A-Za-z0-9_-]{1,50}$/)||ids.has(q.id)||![1,2,3,4,5,6,7,8,9,10,11,12].includes(q.level)||(q.hint!=null&&typeof q.hint!=='string')||!['text','latex','voice','answer'].every(k=>typeof q[k]==='string'&&q[k].length<=32768)||!(q.text||q.latex||q.png))throw Error('请检查编号、难度或字段格式');
 ids.add(q.id);try{calc(q.answer);if(q.generator){for(const rand of [()=>0,()=>.999999]){const row=instance16(q,rand);katex.renderToString(row.latex,texOpts);calc(row.answer)}}
 if(q.png){if(typeof q.png!=='string'||q.png.length>700000||!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(q.png))throw 0}else katex.renderToString(q.latex,texOpts)}catch{throw Error(q.id+' 的公式或答案格式无效')}}
 return bank}
const bankKey='math161bank:'+!!window.simpleEdition+':'+(window.questionDefaults?.bankVersion||'1');
let bank=original.questions;
if(window.customBank)try{bank=valid(window.customBank.questions)}catch(e){window.customBank=null;alert('外部题库无效，使用内置题库。'+e.message)}
try{bank=valid(JSON.parse(localStorage[bankKey]))}catch{}
let traditional=false,endless=false,speechId=0,reading=null;
const newRules=$('rulesText').innerHTML;
$('layout').onchange=()=>{
 const old=['story','endless'].includes($('layout').value);
 for(let k of ['mode','level','limit','chaseLimit','count'])$(k).disabled=old;
 $('rulesText').innerHTML=old?'每本三题，答题时暂停追逐。<br>经典规则包含无法答对的乱码题。<br>'+($('layout').value==='story'?'集齐七本，依次抵达四个出口。':'笔记可再生，尽力刷新纪录。'):newRules;
 summary()
};
let arithmetic16=[];
function legacySet(i){
 return Array.from({length:3},(_,j)=>{
 if(!arithmetic16.length)arithmetic16=shuffle(Array.from({length:100},(_,i)=>[Math.floor(i/10),i%10,true]).concat(Array.from({length:10},(_,a)=>Array.from({length:10-a},(_,j)=>[a,a+j,false])).flat()));
 let [a,b,sub]=arithmetic16.pop(),impossible=j===2&&(endless?i===1:i>0);
 return {text:'SOLVE MATH Q'+(j+1),latex:impossible?'▨ 8 ? 3 ± 7 ▧':a+(sub?'-':'+')+b+'=',answer:impossible?'无解':String(sub?a-b:a+b),impossible,words:['p'+(j+1),a,sub?'Minus':'Plus',b,'Equals']}
 })
}
function stopWords(){speechId++;if(reading)reading.pause();reading=null}
function readClassic(q){
 let code=speechId,list=q.words.slice();if(reading&&!reading.paused&&!reading.ended){reading.addEventListener('ended',()=>{if(code===speechId&&asking)readClassic(q)},{once:true});return}
 function next(){if(code!==speechId||!active||!list.length){if(code===speechId)reading=null;return}
 let a=reading=fx('word'+list.shift(),.53);a.addEventListener('ended',next,{once:true})}
 next()
}
function summary(){$('summary').textContent=bank.length+' × Q · 3 / '+('Notebook')}
summary();
function popup(html){watchUnlock=false;document.exitPointerLock?.();$('overlay').hidden=false;$('panel').innerHTML=html;$('panel').scrollTop=0}
function closePanel(){$('overlay').hidden=true}
function help(){popup('<p>WASD · Shift · E · Tab · P · M · F1–F4</p><button id=back>OK</button>');$('back').onclick=closePanel}
$('how').onclick=help;
function save(b){bank=valid(b);summary();try{localStorage[bankKey]=JSON.stringify(bank)}catch{alert('仅在本次有效，请导出备份')}editor()}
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
function editor(){
 popup('<h2>题库 · '+bank.length+' 题</h2><button id=out>导出 JSON</button><button id=load>导入替换</button><button id=reset>恢复内置</button><button id=back>返回</button><input type=file hidden id=file accept=".json"><hr><b>新增题目</b><select id=rank><option>1</option><option>2</option><option>3</option><option>4</option><option value=5>5 · 考研</option><option value=6>6 · 考研以上</option><option value=7>7 · 高阶</option><option value=8>8 · 研究生</option><option value=9>9 · 研究生进阶</option><option value=10>10 · 博士资格考</option></select><input id=txt placeholder="题干文字"><input id=tex placeholder="LaTeX 公式，不加美元符号"><div id=preview style="overflow:auto"></div><small>超出 KaTeX 范围的公式可选用外部排版好的 PNG，优先于公式文本</small><input id=png type=file accept="image/png"><input id=ans placeholder="正确答案，如 pi/2"><input id=say placeholder="朗读稿，建议把公式写成自然语言"><input id=tags161 placeholder="分类标签，用逗号分隔"><button id=add>加入题库</button><div style="position:sticky;top:0;background:white;padding:.45em;z-index:4"><input type=search id=search161 style="width:100%" placeholder="搜索题面、公式、答案、标签或编号"><select id=tag161></select> <small id=hits161></small></div><div id=list></div>');
 $('back').onclick=closePanel;
 $('tex').oninput=()=>{try{katex.render($('tex').value,$('preview'),texOpts)}catch{$('preview').textContent='公式尚未完整'}};
 $('add').onclick=async()=>{try{
 let file=$('png').files[0],png='';
 if(file){if(file.size>500000)throw Error('图片请控制在 500 KB 内');png=await new Promise((resolve,reject)=>{let f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(file)})}
 save([...bank,{png,tags:tagsOf161($('tags161').value),id:'U'+Date.now(),level:+$('rank').value,text:$('txt').value.trim(),latex:$('tex').value.trim(),answer:$('ans').value.trim(),voice:$('say').value.trim()}])}catch(e){alert(e.message)}};
 $('out').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({questions:bank},null,2)],{type:'application/json'}));a.download='bank.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 $('load').onclick=()=>$('file').click();$('file').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>30000000)throw Error('文件过大');let b=valid(JSON.parse(await f.text()).questions);if(confirm('用 '+b.length+' 道题替换当前题库？'))save(b)}catch(e){alert(e.message)}};
 $('reset').onclick=()=>{if(confirm('恢复初始题库？自定义题目将被移除。')){localStorage.removeItem(bankKey);bank=window.customBank?valid(window.customBank.questions):original.questions;summary();editor()}};
 const query=$('search161'),category=$('tag161'),rows=[];
 query.placeholder=tr('搜索题面、公式、答案、标签或编号','Search prompts, formulas, answers, tags or IDs');
 $('tags161').placeholder=tr('分类标签，用逗号分隔','Comma-separated tags');
 tagFilter161(category,bank,tr('全部标签','All tags'));
 function refresh161(){let count=0;for(const [q,d] of rows){d.hidden=!search161(q,query.value,category.value);if(!d.hidden)count++}$('hits161').textContent=count+' / '+rows.length}
 query.oninput=category.onchange=refresh161;
 for(let q of bank.slice().reverse()){
 let d=document.createElement('details'),t=document.createElement('summary');t.textContent='L'+q.level+' · '+q.text+'  ['+q.id+']';d.append(t);let f=document.createElement('div');typeset(q,f);d.append(f,'答案　'+q.answer);if(q.hint)d.append('　'+q.hint);let btn=document.createElement('button');btn.textContent='删除';btn.onclick=()=>{if(bank.length>1&&confirm('删除 '+q.id+'？'))save(bank.filter(x=>x!==q))};d.append(btn);t.textContent+='　'+tagsOf161(q.tags).map(x=>'#'+x).join(' ');$('list').append(d);rows.push([q,d])}
 refresh161();
}
$('edit').onclick=()=>{if(online){window.open('bank.html'+(english?'?en':''),'_blank','noopener');return}editor()};
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// 后台出题配置。mode 可用 book、time、stage、continuous，以 + 组合。
let defaults={mode:'book',interval:22,burst:2};
const names={book:'收集笔记本',time:'间隔出题',stage:'关卡检查点',continuous:'持续出题'};
function validateConfig(c){
 const a=c.mode.split('+');
 if(a.some(v=>!Object.hasOwn(names,v))||new Set(a).size!==a.length||!Number.isInteger(c.interval)||c.interval<1||c.interval>3600||!Number.isInteger(c.burst)||c.burst<2||c.burst>7)throw Error('至少勾选一种方式，间隔 1–3600 秒，每组连续 2–7 题。');
 return {mode:a.join('+'),interval:c.interval,burst:c.burst}
}
try{defaults=validateConfig(window.questionDefaults||JSON.parse($('question-defaults').textContent))}catch{alert('出题配置有误，已恢复为仅收集笔记本。')}
const configKey='mathRules13:'+!!window.simpleEdition+':'+JSON.stringify(window.questionDefaults||defaults);
let config={...defaults},rules,chain,passed;
try{config=validateConfig(JSON.parse(localStorage[configKey]))}catch{}
function showConfig(){
 const a=config.mode.split('+');
 $('mode').textContent=(a.length>1?'混合 · '+a.length+' 种':names[a[0]])+'　⚙';
 $('mode').title=a.map(k=>names[k]).join(' + ')
}
showConfig();
function settings(){
 popup('<h2>出题设置</h2>可多选。每次只显示一道题，完成当前题后再计时。<div id=options></div><label>间隔秒数<input type=number id=seconds style="width:32%" min=1 max=3600></label><label>混合模式每组题数<input type=number id=burst style="width:32%" min=2 max=7></label><p id=ruleHint></p><button id=save>保存设置</button><button id=reset>恢复默认</button><button id=back>取消</button><div id=warn style="color:#a21"></div>');
 const desc={book:'靠近笔记本按 E',time:'开局和每次答题后重新计时',stage:'首次抵达各教室的蓝色检查点',continuous:'单选时从开局连续出到最后一题'};
 for(const k of Object.keys(names))$('options').insertAdjacentHTML('beforeend','<label><span>'+names[k]+'　<small>'+desc[k]+'</small></span><input style="width:20px;height:20px" type=checkbox id="opt_'+k+'"></label>');
 function hint(){let a=selected();$('ruleHint').textContent=(a.includes('continuous')&&a.length>1?'每次由其他已选方式触发一组连续题。':'多种触发条件同时满足时只出一次题。')+' 每本三题。'}
 function selected(){return Object.keys(names).filter(k=>$('opt_'+k).checked)}
 function fill(c){for(let k in names)$('opt_'+k).checked=c.mode.split('+').includes(k);$('seconds').value=c.interval;$('burst').value=c.burst;hint()}
 fill(config);global18?.rulesLock();$('options').onchange=hint;$('reset').onclick=()=>fill(defaults);$('back').onclick=closePanel;
 $('save').onclick=()=>{try{config=validateConfig({mode:selected().join('+'),interval:+$('seconds').value,burst:+$('burst').value})}catch(e){$('warn').textContent=e.message;return}
 if(global18)global18.rules();else try{localStorage[configKey]=JSON.stringify(config)}catch{alert('浏览器无法保存设置，本次会话有效。')}showConfig();closePanel()}
}
$('mode').onclick=settings;
const routeLevels=[1,3,6,5,7,8,9],difficulty=['','小学','基础','中学','大学','考研','考研以上','高阶','研究生','研究生进阶'];
// The same constructors build a reproducible offline bank and fresh in-game variants.
function schedule(book,cap,used,allowed){
 const closest=goal=>allowed.reduce((a,b)=>Math.abs(b-goal)<Math.abs(a-goal)?b:a);
 if(book<3){
  let pattern=[[1,1,2],[3,3,6],[1,Math.random()<.5?2:3,10]][book];
  return pattern.map(closest).sort((a,b)=>a-b)
 }
 const ordinary=allowed.filter(l=>l<=10);
 const levels=shuffle(ordinary.slice()).slice(0,3);
 if(levels.length<3){
  const extras=shuffle(allowed.filter(l=>l>10));
  while(levels.length<3&&extras.length)levels.push(extras.pop());
  while(levels.length<3)levels.push(allowed[Math.floor(Math.random()*allowed.length)])
 }else{
  const r=Math.random(),rare=r<.01?12:r<.05?11:0;
  if(allowed.includes(rare)&&bank.some(q=>q.level===rare&&!used.has('topic:'+(q.topic||q.id))&&q.source?.url&&q.source?.paper))levels[2]=rare
 }
 return levels.sort((a,b)=>a-b)
}
function draw(n,l,enabledLevels,prior=[]){
 const pool=bank.filter(q=>(enabledLevels?enabledLevels.includes(q.level):q.level<=l)&&(q.level<=10||q.source?.paper&&q.source?.url));
 const allowed=[...new Set(pool.map(q=>q.level))].sort((a,b)=>a-b);
 if(!allowed.length)throw Error('No enabled levels');
 const used=new Set(prior.flatMap(keys16)),out=[];
 const list=shuffle(pool.map(q=>[q,keys16(q)]));
 for(let i=0;i<n;i++){
 const book=[];
 for(const goal of schedule(i+prior.length/3,l,used,allowed)){
 let best=Infinity,pick;
 for(const [q,keys] of list){
 const finalSlot=i+prior.length/3===1&&book.length===2&&goal===6;
 const cost=Math.abs(goal-q.level)+(finalSlot&&!q.tags?.includes('考研压轴') ? .25:0);
 if(cost>=best||keys.some(k=>used.has(k)))continue;
 let x=q.generator&&$('generate').checked?instance16(q):prompt16({...q,answer:simplest(q.answer)});
 if(keys16(x).some(k=>used.has(k)))continue;
 best=cost;pick=x;if(!cost)break
 }
 if(!pick)throw Error('可用题型不足 / No unused topics');
 keys16(pick).forEach(k=>used.add(k));book.push(pick)
 }
 out.push(...book.sort((a,b)=>a.level-b.level))
 }
 return out
}
function has(k){return rules.includes(k)}
// A question may be on screen (asking), or left at its notebook (tucked).
// Never start a second question, reroll a deck or reset a clock while away.
function nextBook(){
 return books.filter(b=>!b.done).sort((a,b)=>dist(a.position,p)-dist(b.position,p))[0]
}
function canReachBook(b){
 return !!b&&b.visible&&dist(b.position,p)<(campus?1.23:1.3)&&clear(p,b.position)&&(!campus||doorSight(p,b.position))
}
function trigger(book=null){
 if(!active||paused||esc.open||asking||tucked||chain||round>=deck.length)return;
 held=book||nextBook();if(!held)return;chain=traditional?2:Math.min(deck.length-round,3*(has('continuous')?(mode==='continuous'?7:config.burst):1))-1;
 question(book)
}
function dispatch(dt){
 if(asking||tucked||esc.open||round>=deck.length)return;
 if(chain){if(!held&&!nextBook())return;chain--;if(!held&&round%3===0)held=nextBook();question(null);return}
 if(mode==='continuous'){trigger();return}
 if(has('stage')){
  let i=points.findIndex(([x,z],j)=>!books[j].done&&!passed.has(j)&&dist(p,{x:x+.5,z:z+.5})<=1.8&&clear(p,{x:x+.5,z:z+.5}));
  if(i>=0){passed.add(i);trigger(books[i]);return}
 }
 if(has('time')&&(auto-=dt)<=0)trigger()
}
let render,scene,cam,teacher,books=[],textures={},walls=[],solids=[],cells=[],ready=false;
let N=21,points=[[10,15],[4,16],[16,16],[4,10],[16,10],[4,4],[16,4]],exit={x:10.5,z:19.65};
const miniPoints=points;
function init(){
 if(render){
  scene.traverse(o=>{if(o.material?.map&&!Object.values(textures).includes(o.material.map))o.material.map.dispose();o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
  for(let v of Object.values(textures))v.dispose();
  render.dispose();textures={};walls=[];solids=[];cells=[];cast=[];doors=[];objects=[];exits=[]
 }
 lastMap=campus;ready=false;
 render=new T.WebGLRenderer({canvas:$('view'),antialias:false});scene=new T.Scene();cam=new T.PerspectiveCamera(72,1,.025,24);scene.fog=new T.Fog(0x8d9592,4,27);
 let loader=new T.TextureLoader;
 for(let k in assets)if(!k.startsWith('frown154_')&&assets[k].startsWith('data:image')){
 let m=textures[k]=loader.load(assets[k]);m.colorSpace=T.SRGBColorSpace;m.magFilter=T.NearestFilter;m.wrapS=m.wrapT=T.RepeatWrapping}
 let cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
 function mesh(geo,k,x,y,z,w,h,d,col=0xffffff){let m=new T.Mesh(geo,new T.MeshBasicMaterial({map:textures[k]||null,color:col,alphaTest:.4}));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m}
 function panel(k,x,y,z,w,h,dir=0){let m=mesh(plane,k,x,y,z,w,h,1);m.rotation.y=dir;return m}
 function sprite(k,x,y,z,w,h){let s=new T.Sprite(new T.SpriteMaterial({map:textures[k],alphaTest:.38}));s.position.set(x,y,z);s.scale.set(w,h,1);scene.add(s);return s}
 function block(x,z,w,d){solids.push({x,z,w:w/2,d:d/2})}
 if(campus){makeSchool(mesh,panel,sprite,cube);resize();ready=true;return}
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
 let edge=x===0||z===0||x===20||z===20;
 if(edge||(([7,13].includes(x)&&![4,10,16].includes(z))||([7,13].includes(z)&&![4,10,16].includes(x)))){
 walls.push([x,z]);block(x+.5,z+.5,1,1);mesh(cube,(x===0||x===20)&&z%6<4?'locker':'wall',x+.5,.83,z+.5,1,1.66,1,x===0||x===20?0xd1d7d8:0xffffff)
 }else cells.push([x,z])}
 for(let k of ['floor','ceiling']){textures[k].repeat.set(18,18);panel(k,10.5,k==='floor'?0:1.66,10.5,21,21).rotation.x=k==='floor'?-Math.PI/2:Math.PI/2}
 for(let x of [4.5,10.5,16.5])for(let z of [4.5,10.5,16.5]){
 if(x!==10.5||z===4.5){
 panel('board',x-1.6,.95,z-3.485,1.94,.96);
 panel('poster',x+1.55,.95,z-3.48,.68,1);
 sprite('plant',x-2.85,.48,z-2.85,.63,.96);
 for(let a of [-1.7,1.7])for(let b of [-1,1]){
 let u=x+a,v=z+b;block(u,v+.18,.78,1.04);
 for(let [model,dx,dz,dy] of [['-177138',0,0,.31],['-453584',0,.46,.195]]){
 let m=school.furniture[model],g=new T.BufferGeometry();g.setIndex(m.idx);g.setAttribute('position',new T.Float32BufferAttribute(m.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(m.uv,2));g.computeVertexNormals();
 let c=[],normal=g.attributes.normal;for(let i=0;i<normal.count;i++){let f=normal.getY(i)>.7?1:Math.abs(normal.getX(i))>.6?.64:.8;c.push(f,f,f)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));const obj=mesh(g,'wood',u+dx,dy,v+dz,1.5,1.5,1.5);obj.material.vertexColors=true;obj.material.side=T.DoubleSide;obj.rotation.y=-Math.PI/2
 }
 }
 sprite('globe',x+1.7,.74,z-1,.4,.43)
 }
 }
 let sign=document.createElement('canvas');sign.width=512;sign.height=256;let c=sign.getContext('2d');c.fillStyle='#0d763d';c.fillRect(0,0,512,256);c.fillStyle='white';c.font='bold 126px Arial';c.fillText('EXIT',114,170);
 let gate=panel(null,10.5,.82,19.985,2,1.64,Math.PI);gate.material.map=new T.CanvasTexture(sign);gate.material.map.colorSpace=T.SRGBColorSpace;
 teacher=sprite('wave',11.72,.77,14.96,.85,1.54);
 books=points.map(([x,z],i)=>{
 let b=sprite('book'+i,x+.5,.8,z+.5,.57,.65);
 let page=document.createElement('canvas');page.width=180;page.height=210;let ctx=page.getContext('2d');
 let img=textures['book'+i].image;
 function cover(){ctx.drawImage(img,0,0,180,210);ctx.fillStyle='#fffde8';ctx.fillRect(42,43,113,82);ctx.fillStyle='#142734';ctx.font='bold 28px Arial';ctx.fillText('MATH',57,77);ctx.font='bold 30px Arial';ctx.fillText('x + y',65,111);
 b.material.map=new T.CanvasTexture(page);b.material.map.colorSpace=T.SRGBColorSpace}
 if(img)cover();else{let t=new Image;t.onload=()=>{img=t;cover()};t.src=assets['book'+i]}return b});
 panel('poster',8.6,.92,14.014,.65,.95);
 panel('board',12.15,1.02,14.014,1.65,.84);
 sprite('plant',8.05,.55,14.47,.7,1.1);
 sprite('plant',12.92,.55,14.5,.7,1.1);
 resize();ready=true}
function resize(){if(render){let gl=render.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),sw=ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));cam.far=sw?12:28;if(basic.res==="auto"){render.setPixelRatio(Math.min(1,(sw?480:1200)/innerWidth,(sw?320:800)/innerHeight));render.setSize(innerWidth,innerHeight,false)}else{const [w,h]=basic.res.split("x").map(Number);render.setPixelRatio(1);render.setSize(w,h,false)}cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}}
onresize=resize;
let p,yaw,hp,anger,slow,round,deck,acc,active=false,paused=false,asking=false,remain,auto,mode,elapsed,notice=0,keys={},historyRows=[],target,step,route,nav,look=0;
let sound;
function play(k,vol=.45){sound=fx(k,vol);return sound}
function speak(){
 if(traditional){readClassic(deck[round]);return}
 const q=deck[round],match=/^(\d)([+-])(\d)$/.exec(q.latex);
 if(english&&match){readClassic({words:['p'+(round%3+1),match[1],match[2]==='+'?'Plus':'Minus',match[3],'Equals']});return}
 if(!window.speechSynthesis||!basic.volume)return;
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(english?(q.enVoice||q.en||'Evaluate the expression.'):(q.voice||q.text+' '+q.latex));u.lang=english?'en-US':'zh-CN';u.volume=basic.volume/100;u.pitch=1.15;u.rate=1.02;speechSynthesis.speak(u)
}
$('read').onclick=narration;
function start(){
 stopReaction154();ending=false;arithmetic16=[];
 endless=marathon||$('layout').value==='endless';traditional=$('layout').value==='endless'||$('layout').value==='story';campus=$('layout').value!=='small';points=campus?school.notes.map(([x,z])=>[x-.5,z-.5]):miniPoints;
 try{deck=traditional?Array.from({length:7},(_,i)=>legacySet(i)).flat():(runId&&window.issued?window.issued:draw(marathon?1:+$('count').value,12,readLevels()));deck=deck.map(q=>({...q,draft:''}));if(!ready||campus!==lastMap)init()}catch(e){alert(tr('无法开局。请检查题库和浏览器 WebGL。','Check your question bank and WebGL. ')+e.message);return}
 held=null;tucked=false;last=watchStart=performance.now();finishedMs=0;submitted=false;scorePromise=null;$('resume14').hidden=true;p=campus?at(18.5,40.5):at(10.5,18.4);yaw=0;hp=100;anger=slow=round=acc=elapsed=notice=step=nav=look=0;mode=traditional?'book':config.mode;rules=mode.split('+');chain=0;passed=new Set;auto=config.interval;active=true;asking=paused=false;keys={};historyRows=[];route=[];
 silence();resetHall();
 $('bag').style.setProperty('--frame181','url("'+assets.hudFrame181+'")');
 $('track181').setAttribute('aria-label',tr('体力','Stamina'));
 $('rest181').textContent=tr('你需要休息！','YOU NEED REST!');
 $('prompt').hidden=true;$('cross').hidden=false;hud181();$('hud').classList.toggle('school',campus);hideMap();
 if(campus)teacher.position.set(18.5,.45,39);else teacher.position.set(11.72,.77,14.96);
 music('school',.14);teacher.material.map=textures.wave;if(campus)teacher.scale.x=.5;
 books.forEach((b,i)=>{b.done=false;b.visible=has('book')&&(endless||i<deck.length/3);b.respawn=120});
 $('menu').hidden=$('quiz').hidden=$('overlay').hidden=true;$('hud').hidden=false;welcome153();lock();if(!slim)flash('M　短暂查看地图　·　左键或 E 开门',3)}
$('begin').onclick=()=>{rememberPrefs();start()};
function lock(){if(active&&!paused&&!asking&&!esc.open)try{$('view').requestPointerLock()?.catch(()=>{})}catch{}}
$('view').onclick=lock;
function flash(s,t=3){$('notice').textContent=s;notice=t}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function free(x,z,r=.17){if(campus)return campusFree(x,z,r);return !solids.some(o=>Math.abs(o.x-x)<o.w+r&&Math.abs(o.z-z)<o.d+r)}
function clear(a,b){let n=Math.ceil(dist(a,b)*12);for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.13))return false;return true}
function path(a,b){if(campus)return routeSchool(a,b);
 if(clear(a,b))return [b];
 let near=v=>cells.map(([x,z])=>({x:x+.5,z:z+.5})).sort((i,j)=>dist(i,v)-dist(j,v)).find(i=>clear(i,v)&&free(i.x,i.z,.13));
 let s=near(a),end=near(b);if(!s||!end)return [];
 let queue=[s],seen=new Set([s.x+s.z*N]);
 for(let v of queue){if(dist(v,end)<.1){let r=[b];for(;v;v=v.prev)r.unshift(v);return r}
 for(let [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){let u={x:v.x+x,z:v.z+z,prev:v},k=u.x+N*u.z;if(!seen.has(k)&&free(u.x,u.z,.13)&&clear(v,u)){queue.push(u);seen.add(k)}}}
 return []}
function slapInterval(){
 const a=Math.max(.5,anger,traditional?classicAnger:0)+pressure;
 return Math.max(.19,3/(1+.325*a)-tempAnger)*(slow>0?1.45:1)
}
function chase(dt){
 if(!anger||!active||reaction154)return;
 let t=teacher.position;nav-=dt;step-=dt;slow=Math.max(0,slow-dt);
 if(campus&&stun)return;
 if(nav<=0){
  if(clear(t,p)&&(!campus||doorSight(t,p))){
   route=path(t,at(p.x,p.z));hearingRank=0;hearing=null
  }else if(hearing&&!muted){route=path(t,hearing);hearing=null}
  else if(!route.length){hearingRank=0;route=patrol161(t)}
  nav=.38}
 if(step<=0){step=slapInterval();slapPhase=.2;fx('smack',Math.min(.68,1.5/(1+dist(t,p))))}
 const moveTime=Math.min(dt,slapPhase);
 slapPhase=Math.max(0,slapPhase-dt);
 teacher.material.map=textures[['slap','frame1','hit','frame3','frame4'][Math.min(4,Math.floor(slapPhase*20))]];
 let travel=campus?moveTime*7.5*(traditional?1:1+.1*Math.max(0,anger-1))*(slow?.4:1):dt*(1.02+.19*anger)*(slow?.38:1);
 while(travel>.00001&&route.length){
  const u=route[0],distance=dist(u,t);
  if(campus&&doors.some(o=>(o.lock>0||blockedDoor(o))&&dist(o,t)<.59&&dist(o,u)<distance)){route=[];nav=0;break}
  if(distance<.001){route.shift();continue}
  const amount=Math.min(.055,travel,distance);
  if(campus&&!actorSegment(t,u,amount)){route=[];nav=0;break}
  approach(t,u,amount);travel-=amount;
  if(dist(t,p)<(campus?.36:.46)&&clear(t,p)&&(!campus||doorSight(t,p))){finish(false);return}
 }
 if(dist(t,p)<(campus?.36:.46)&&clear(t,p))finish(false)}
$('paperBg').src=assets.pad;
for(let k of [...'789456123-0C','OK']){
 let btn=document.createElement('button');btn.type='button';let pic=document.createElement('img');pic.alt=k;pic.src=assets['key'+k];btn.append(pic);
 btn.onclick=()=>{if(k==='OK'){submit();return}let f=$('answer');if(k==='C')f.value='';else if(f.value.length<8192)f.setRangeText(k,f.selectionStart,f.selectionEnd,'end');f.focus()};
 $('numpad').append(btn)
}
function fitQuestion(){
 if(!asking)return;
 const d=$('display'), f=$('formula'), w=$('word');
 f.style.fontSize=''; w.style.fontSize='';
 if(!d.clientWidth)return;
 let size=parseFloat(getComputedStyle(f).fontSize),wordSize=parseFloat(getComputedStyle(w).fontSize);
 for(let i=0;i<18;i++){
  let wide=f.scrollWidth>f.clientWidth+1, tall=d.scrollHeight>d.clientHeight+1;
  if(!wide&&!tall)break;
  f.style.fontSize=(size=Math.max(9,size*.92))+'px';
  if(tall)w.style.fontSize=(wordSize=Math.max(9,wordSize*.94))+'px'
 }
}
window.addEventListener('resize',fitQuestion);
function question(book,resume=false){
 if(asking||!active||paused||round>=deck.length||(tucked&&(!resume||!canReachBook(held))))return;
 if(book)held=book;if(!held)held=nextBook();if(!held)return;held.visible=true;tucked=false;$('resume14').hidden=true;$('extraKeys').hidden=true;
 asking=true;hideMap();if((!anger||traditional)&&(round%3===0||resume))music('learn',.11);watchUnlock=false;document.exitPointerLock?.();keys={};let q=deck[round];if(!resume)remain=traditional?0:+$(anger?'chaseLimit':'limit').value; $('clock').textContent=remain?remain+' s':'∞';
 $('quiz').classList.toggle('full',traditional||!anger);$('avatar').src=anger?assets.frown154_71:assets.talk0;$('tutor').src=$('avatar').src;
 $('marks').innerHTML=[0,1,2].map(i=>'<span>'+(i<round%3?'✓':'')+'</span>').join('');
 $('quiz').hidden=false;$('quiz').classList.toggle('chase',!!anger);
 $('number').textContent=(Math.floor(round/3)+1)+' / '+(endless?'∞':deck.length/3);$('qTitle').textContent=english?'SOLVE MATH Q'+(round%3+1)+':':'数学题 '+(round%3+1);$('tutor').hidden=!traditional;

 $('word').textContent=traditional?'':english?(q.en||'Evaluate the expression.'):q.text;$('formula').style.fontSize='';if(q.impossible)$('formula').textContent='8̸9̶×5̷−1̴+7̷≠?';else typeset(q,$('formula'));
 markQuiz();fitQuestion();document.fonts.ready.then(fitQuestion);
 $('answer').value=q.draft||'';$('answer').inputMode=$('noKeys').checked?'none':'text';$('answer').focus();
 $('info').textContent=anger?'方向键移动和转向 · 空格 + E 开门 · Shift 冲刺':'请填最简答案，如 1/3、pi 或 sqrt(2)　·　Enter 提交';if(traditional)$('info').textContent='输入答案后按 Enter　·　经典模式答题时暂停';notice=0;if(!resume&&$('voice').checked)narration()}
// BaldiFeed.controller: Baldi_Frown, 71 keys (1..71 at 60 Hz), speed 0.5.
// The original answer panel stays mounted until the last frown key.
const frames154=Array.from({length:71},(_,i)=>{
 const im=new Image();im.src=assets['frown154_'+(i+1)];im.decode?.().catch(()=>{});return im
});
let reaction154=null;
function stopReaction154(){
 reaction154=null;$('quiz').classList.remove('reacting');$('quiz').inert=false;
 $('answer').readOnly=false
}
function beginReaction154(timeout){
 keys={};stopWords();window.speechSynthesis?.cancel();music(null);fx('hang',.27);
 reaction154={at:performance.now(),timeout,frame:0};
 $('quiz').classList.add('reacting');$('quiz').inert=true;
 $('answer').readOnly=true;$('answer').blur();$('extraKeys').hidden=true;
 $('marks').children[round%3].textContent='✗';
 $('info').textContent=tr(timeout?'时间到':'答错了',timeout?'Time up':'Incorrect');
 drawReaction154(reaction154.at)
}
function drawReaction154(now){
 const state=reaction154;if(!state)return;
 if(!active||ending){stopReaction154();return}
 const t=Math.max(0,(now-state.at)/1000);
 const frame=Math.min(71,Math.max(1,Math.floor(t*30+1e-6)));
 if(frame!==state.frame){$('avatar').src=frames154[frame-1].src;state.frame=frame}
 if(t>=2.4){stopReaction154();last=now;submit(state.timeout,true)}
}
function submit(timeout=false,afterFace=false){
 if(reaction154)return;
 if(paused||!active||(!asking&&!(tucked&&timeout)))return;
 let report={},away=tucked,q=deck[round],v,raw=away?q.draft:$('answer').value;
 if(!timeout&&!q.impossible)try{v=calc(raw,report)}catch{$('info').textContent='格式无效，请检查括号、运算符或除数。';return}
 let ref=q.impossible?0:calc(q.answer),ok=!q.impossible&&!timeout&&matchesAnswer(raw,q.answer);
 if(!ok&&!anger&&!afterFace&&!away){if(esc.open)esc.close();beginReaction154(timeout);return}
 if(!ok&&!anger){stopWords();window.speechSynthesis?.cancel()}
 $('quiz').hidden=true;asking=false;if(!away)keys={};historyRows.push([q,timeout?'超时':raw,ok]);auto=config.interval;
 if(!timeout){q.draft='';$('answer').value=''}
 if(ok||q.impossible){
   round++;tucked=false;$('resume14').hidden=true;
   if(round%3===0){if(held){held.done=true;held.visible=false;held.respawn=120}held=null}
 }
 if(!anger&&(!chain||!ok))music(ok?'school':null,.14);if(traditional&&anger&&!chain)music(null);
 if(ok){acc++;play('yes');if(campus&&round===3&&!anger){objects.find(o=>o.reward).s.visible=true;fx('reward',.26)}if(anger&&!traditional)slow=8;flash(anger?'答对了！减速 8 秒':'答对了！')}
 else{anger++;slow=0;step=anger===1?slapInterval():Math.min(step,slapInterval());nav=0;
 if(traditional){if(!endless&&round%3!==2&&!q.impossible)tempAnger+=.25;else classicAnger++}
 if(!muted&&hearingRank<=7){const soundAt=held?.position||p;hearing=at(soundAt.x,soundAt.z);hearingRank=7}if(anger===1&&!afterFace)fx('hang',.27);
 if(anger===1&&campus){const spawn=teacherSpawn();teacher.position.set(spawn.x,.45,spawn.z);teacher.visible=true;teacher.scale.x=.38;teacher.material.map=textures.slap}
 if(anger===1&&!campus){teacher.position.set(10.5,.77,10.5)}
 if(!q.impossible){
   if(timeout)q.draft=raw;
   remain=traditional?0:+$('chaseLimit').value;
   $('clock').textContent=remain?remain+' s':'∞';
   leaveSheet(away);
   flash((timeout?tr('超时','Time up'):report.unreduced?tr('答错，分数未约分','Incorrect, reduce the fraction'):Math.abs(v-ref)<=1e-9*Math.max(1,Math.abs(ref))?tr('答错，请化至最简','Incorrect, simplify first'):tr('答错','Incorrect'))+' · '+(anger===1?tr('快跑！','Run!'):tr('追逐提速','Chase faster'))+' · Lv.'+anger,3);
   return
 }
 flash('✕',2)}
 if(marathon&&round===deck.length){passed.clear();try{deck.push(...draw(1,12,readLevels(),deck))}catch{finish(true);return}}
 if(traditional&&round%3===0){hp=Math.max(100,hp);if(endless){if(historyRows.slice(-3).every(a=>a[2])&&anger>1){anger--;classicAnger=Math.max(.5,classicAnger-1)}try{localStorage.best12=Math.max(+localStorage.best12||0,round/3)}catch{}deck.push(...legacySet(round/3))}}
 if(round===deck.length){books.forEach(b=>b.visible=false);if(anger)play('end');else music('school',.12)}
 if(!chain)lock()}
$('quiz').onsubmit=e=>{e.preventDefault();submit()};
for(let [label,value] of [['π','pi'],['√','sqrt('],['^','^'],['÷','/'],['×','*'],['−','-'],['(','('],[')',')'],['⌫',''],['清空','']]){
 let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{let a=$('answer');a.focus();if(label==='清空')a.value='';else a.setRangeText(value,Math.max(0,a.selectionStart-(label==='⌫'&&a.selectionStart===a.selectionEnd?1:0)),a.selectionEnd,'end')};$('keys').append(b)}
function home(){stopReaction154();esc.close();tucked=false;held=null;hideMap();$('resume14').hidden=true;silence();active=false;paused=false;window.speechSynthesis?.cancel();sound?.pause();watchUnlock=false;document.exitPointerLock?.();$('quiz').hidden=$('hud').hidden=$('overlay').hidden=true;$('menu').hidden=false;returnTitle()}
let scorePromise=null;
function finish(win){
 if(!active)return;
 if((win||endless)&&online&&runId)scorePromise=request('finish',endless?{id:runId,books:Math.floor(round/3)}:{id:runId,answers:historyRows.filter(x=>x[2]).map(([q,a])=>[q.id,a])}).catch(()=>null);
 conclude(win)
}
function result(win){ending=false;$('cinema').hidden=true;silence();
 popup('<h2>'+(win?(anger?'惊险逃脱！':'满分放学！'):'被 Baldi 抓住了！')+'</h2><p>答对 '+acc+' / '+deck.length+'　·　用时 '+formatTime(finishedMs)+' 　·　追逐等级 '+anger+'</p><div id=log></div><button id=retry>再来一局</button><button id=back>返回菜单</button>');
 for(let [q,a,ok] of historyRows){let div=document.createElement('div');div.textContent=(ok?'✓ ':'✗ ')+(english?(q.en||''):q.text)+'　你的答案 '+a+'　正确答案 '+q.answer;let f=document.createElement('span');if(!q.impossible)typeset(q,f,{...texOpts,displayMode:false});div.append('　',f);if(q.source?.paper){let note=document.createElement('p');note.textContent=q.source.paper+' '+q.source.url+(!english?' '+q.source.basis:'');div.append(note)}
 if(q.hint&&!english){let hint=document.createElement('p');hint.textContent=q.hint;div.append(hint)}$('log').append(div)}
 if(historyRows.length){
 const filter=document.createElement('input');filter.type='search';filter.placeholder=tr('搜索题面、答案或标签','Search questions, answers or tags');filter.style.width='100%';
 $('log').before(filter);filter.oninput=()=>Array.from($('log').children).forEach((d,i)=>{d.hidden=!search161(historyRows[i][0],filter.value)&&!d.textContent.toLowerCase().includes(filter.value.toLowerCase())})
 }
 if(online){let a=document.createElement('a');a.href='submit.html'+(english?'?en':'');a.target='_blank';a.rel='noopener';a.textContent=tr('投稿','Submit a question');$('panel').append(a)}
 if(win&&marathon)$('panel').querySelector('h2').textContent=tr('本局可用题型已全部抽完','No more complete notebooks');if(endless)$('panel').querySelector('p').textContent=tr('本局收集 ','Collected ')+Math.floor(round/3)+tr(' 本笔记',round<6&&round>=3?' notebook':' notebooks');if(win||endless)leaderboard();$('retry').onclick=launch;$('back').onclick=home}
function pause(){if(!active)return;last=performance.now();hideMap();paused=!paused;$('resume14').hidden=paused||!tucked;keys={};if(paused){window.speechSynthesis?.cancel();popup('<h2>课间暂停</h2><p>方向键可在答题时移动。请寻找 EXIT 标志。</p><button id=go>继续</button><button id=again15>重来</button><button id=back>放弃本局</button>');$('go').onclick=pause;$('again15').onclick=$('restart15').onclick;$('back').onclick=home}else{closePanel();if(asking){if(!tucked)$('answer').focus()}else lock()}}
onblur=()=>{keys={};if(active&&!paused&&!reaction154&&!esc.open&&$('escPause').checked)pause()};
onkeydown=e=>{
 if(reaction154){e.preventDefault();return}if(ending&&e.code==="Escape"){result(ending==="win");return}if(!active||e.isComposing)return;
 let k=e.code;
 if(esc.open){if(k==='Escape'){e.preventDefault();if(!e.repeat)resumePanel()}return}
 if(k==='Tab'&&(asking||tucked)&&!paused){e.preventDefault();if(!e.repeat)toggleSheet();return}
 if(k==='Escape'&&!$('escPause').checked){if(!e.repeat)escapePanel();e.preventDefault();return}
 if(k==='Escape'||(k==='KeyP'&&(!asking||tucked||e.altKey||paused))){if(!e.repeat)pause();e.preventDefault();return}
 if(tucked&&!paused&&['Enter','NumpadEnter'].includes(k)){e.preventDefault();return}
 if(paused)return;
 if(!e.repeat&&campus){
 if((!asking&&/^Digit[123]$/.test(k))||/^F[123]$/.test(k)){slot=Number(k.slice(-1))-1;inventory();e.preventDefault();return}
 if(k==='F4'){use();e.preventDefault();return}
 if(k==='Space'&&jumps&&!(traditional&&asking)){if(skip<=0&&!e.repeat)skip=.42;e.preventDefault();return}
 }
 if(!asking&&k==='KeyM'&&!e.repeat)glimpse();
 if(asking&&!traditional&&campus&&keys.Space&&k==='KeyE'){e.preventDefault();let door=aimedDoor();if(door)openDoor(door,true);return}
 if(asking&&(k==='Enter'||k==='NumpadEnter')){e.preventDefault();if(!e.repeat)submit();return}
 if(asking&&!tucked&&document.activeElement!==$('answer')&&e.key.length===1)$('answer').focus();
 if(asking&&!k.startsWith('Arrow')&&!k.startsWith('Shift')&&k!=='Space'&&!(keys.Space&&/^Key[WASD]$/.test(k)))return;
 keys[k]=true;if(k==='Space'||k.startsWith('Arrow')||asking)e.preventDefault();
 if(k==='KeyE'&&!e.repeat){e.preventDefault();interact()}
};
function rightReady(){return active&&campus&&!paused&&!esc.open&&(!asking||anger&&!traditional)&&!reaction154&&!ending}
window.addEventListener('pointerdown',e=>{
 if(e.button!==2||!rightReady())return;
 e.preventDefault();e.stopPropagation();use()
},true);
window.addEventListener('contextmenu',e=>{if(rightReady())e.preventDefault()},true);
$('view').onmousedown=e=>{if(active&&!asking&&!paused&&e.button===0){interact()}};
onwheel=e=>{if(campus&&active&&!asking&&!paused){slot=(slot+(e.deltaY>0?1:2))%3;inventory()}};
onkeyup=e=>keys[e.code]=false;
onmousemove=e=>{if(active&&!paused&&!asking&&(document.pointerLockElement||e.buttons===1)){yaw-=e.movementX*.0026*basic.sense/100;look=Math.max(-.85,Math.min(.85,look-e.movementY*.0026*basic.sense/100))}};
function map(){
 let c=$('map').getContext('2d');if(campus)return hallMap(c);c.fillStyle='#ebead6';c.fillRect(0,0,252,252);c.fillStyle='#364e47';for(let [x,z] of walls)c.fillRect(x*12,z*12,12,12);
 c.fillStyle='#26b561';c.fillRect(112,234,28,16);
 for(let b of books)if(b.visible){c.fillStyle='#e68b09';c.fillRect(b.position.x*12-5,b.position.z*12-5,10,10)}
 if(has('stage')&&round<deck.length){c.strokeStyle='#009ec3';c.lineWidth=3;points.forEach(([x,z],i)=>{if(!passed.has(i)){c.beginPath();c.arc(x*12+6,z*12+6,10,0,7);c.stroke()}})}
 if(tucked&&held){c.strokeStyle='#0bf';c.lineWidth=3;c.beginPath();c.arc(held.position.x*12,held.position.z*12,8,0,7);c.stroke()}
 if(anger){c.fillStyle='#ca2518';c.beginPath();c.arc(teacher.position.x*12,teacher.position.z*12,6,0,7);c.fill()}
 c.save();c.translate(p.x*12,p.z*12);c.rotate(-yaw);c.fillStyle='#154cee';c.beginPath();c.moveTo(0,-10);c.lineTo(-7,7);c.lineTo(0,4);c.lineTo(7,7);c.fill();c.restore()}
function hud181(){
 const done=Math.floor(round/3);
 const count=endless?String(done):done+'/'+(traditional?7:deck.length/3);
 const put=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
 put('score',count+tr(' 笔记本',' Notebooks'));
 const fill=Math.min(100,Math.max(0,hp));
 if(style182.value==='remastered')paint182(fill);
 $('energy').style.transform='scaleX('+fill/100+')';
 const track=$('track181'),n=String(Math.round(fill));
 if(track.getAttribute('aria-valuenow')!==n)track.setAttribute('aria-valuenow',n);
 $('rest181').hidden=hp>0||asking;
 const status=[];
 if(anger)status.push(tr('追逐 Lv.','Chase Lv.')+anger);
 if(slow>0)status.push(tr('减速 ','Slow ')+Math.ceil(slow)+'s');
 if(traditional&&endless){try{status.push(tr('纪录 ','Best ')+(+localStorage.best12||0))}catch{}}
 put('extra181',status.join('  ·  '));$('extra181').hidden=!status.length||asking;
 $('guide').hidden=asking||tucked||round>=deck.length||!has('time');
 if(!$('guide').hidden)put('guide',tr('下题 ','Next ')+Math.ceil(auto)+'s');
 $('notice').hidden=notice<=0;
}

function tick(dt,clockDt=dt){
 if(reaction154)return;
 elapsed+=dt;notice-=dt;
 let down=k=>+!!keys[k],move=0;
 if(asking&&!anger&&(reading||window.speechSynthesis?.speaking)){let k='talk'+[0,5,12,19][Math.floor(elapsed*9)%4];if($('tutor').dataset.frame!==k){$('tutor').dataset.frame=k;$('avatar').src=$('tutor').src=assets[k]}}
 if(!asking||(anger&&!traditional)){
 yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*2.55;
 let f=down('KeyW')-down('KeyS')+down('ArrowUp')-down('ArrowDown'),r=down('KeyD')-down('KeyA'),n=Math.hypot(f,r),run=n&&(keys.ShiftLeft||keys.ShiftRight)&&hp>0;
 if(campus)events(dt,run);
 move=jumps||warp?0:dt*(campus?(run?1.6:1):(run?4.25:2.32))/Math.max(1,n);
 hp=Math.max(0,run?hp-dt*(campus?10:23):hp>=100?hp:Math.min(100,hp+dt*(n?(campus?0:4):14)));
 let x=p.x+move*(Math.cos(yaw)*r-Math.sin(yaw)*f),z=p.z-move*(Math.cos(yaw)*f+Math.sin(yaw)*r);
 if(campus?hallMove(x,p.z):free(x,p.z))p.x=x;if(campus?hallMove(p.x,z):free(p.x,z))p.z=z;
 if(anger){if(!warp)chase(dt)}else teacher.material.map=Math.sin(elapsed*5)>0?textures.wave:textures.hi;
 if(!active)return}
 if(round===deck.length){finale(dt);if(!active)return}
 if(endless&&!asking)for(const [i,b] of books.entries())if(b.done&&dist(b.position,p)>6&&(b.respawn-=dt)<=0){b.visible=has('book');b.done=false;passed.delete(i)}
 for(let b of books)b.position.y=(campus?.5:.8)+Math.sin(elapsed*3)*.055;
 target=tucked&&canReachBook(held)?held:books.find(canReachBook);
 const inProgress=asking||tucked;dispatch(dt);
 if(asking||tucked){if(inProgress&&remain>0){remain-=clockDt;if(remain<=0)submit(true)}$('clock').textContent=remain>0?Math.ceil(remain)+' s':'∞'}
 hud181();if(tucked)updatePending();
 $('prompt').hidden=asking||(!target&&round<deck.length);$('prompt').textContent=round===deck.length?'前往南门 EXIT ↓':'E　打开笔记';
 if(campus){
 let msg=round===deck.length?(anger?'抵达不同出口 '+exited+' / 4':'前往任一绿色出口'):target?'E　打开笔记':nearest?'E　拾取 '+labels[nearest.kind]:machineNear?(pack[slot]===consumable16(machineNear)?tr('右键使用','Right click to use ')+labels[pack[slot]]:tr('请先选中','Select ')+labels[consumable16(machineNear)]):doorNear&&blockedDoor(doorNear)?(traditional?'先完成两本笔记':'先完成两本笔记'):'';
 if(aimedDoor())msg='左键 / E　开门';if(detained&&officeDoor().lock)msg='留堂 '+Math.ceil(detained)+' 秒';if(jumps)msg=tr('空格跳绳 × ','Jump × ')+jumps;
 $('prompt').hidden=!msg||asking;$('prompt').textContent=msg;
 $('ropeImg').hidden=!jumps;if(jumps){$('ropeImg').style.top=(10+65*Math.max(0,1-ropeDue))+'%';let frame=Math.min(15,Math.max(0,Math.floor(16*(1-ropeDue))));if($('ropeImg').dataset.frame!==String(frame)){$('ropeImg').src=assets['cord'+frame];$('ropeImg').dataset.frame=frame}}
 if(asking&&jumps&&!traditional)$('info').textContent='按空格跳绳，还剩 '+jumps+' 次。可用 F4 使用剪刀。'
 }
 if(tucked&&target&&!jumps&&!detained){
   $('prompt').hidden=false;
   $('prompt').textContent=target===held?tr('E / 左键　继续答题','E / Click to resume'):tr('请先回到原笔记本','Return to the original notebook first')
 }
 $('prompt').classList.toggle('forced181',!!(campus&&(detained&&officeDoor().lock||jumps)));
 $('cross').hidden=asking;if(!$('map').hidden)map();scene.fog.color.setHex(anger?0x761619:0x899388);scene.fog.far=anger?14:27;cam.position.set(p.x,campus?.5+Math.sin(skip/.42*Math.PI)*.16:.84,p.z);cam.rotation.set(look,yaw+(keys.Space&&!asking&&!jumps?Math.PI:0),0,'YXZ');drawFrame()}
let fence=null,glRef=null;
function drawFrame(){
 let gl=render.getContext();
 if(glRef!==gl){glRef=gl;fence=null}
 if(fence){if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return;gl.deleteSync(fence);fence=null}
 render.render(scene,cam);
 if(gl.fenceSync){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
}
let campus=false,lastMap,doors=[],exits=[],objects=[],cast=[],blocks=new Map,grid=new Map,walkable=new Set,slot=0,pack=[],detained=0,jumps=0,skip=0,boots=0,muted=0,stun=0,alarm=null,crime=0,exited=0,nearest,doorNear,machineNear,finalTime=0,hearing=null,slapPhase=0;
const at=(x,z)=>({x,z}),key=(x,z)=>Math.floor(x)+64*Math.floor(z);
function makeSchool(mesh,panel,sprite,cube){
 cells=school.cells.map(([x,z])=>[x-.5,z-.5]);walkable=new Set(school.cells.map(a=>key(...a)));
 walls=school.walls;blocks.clear();grid.clear();
 school.halls=school.halls.filter(([x,z])=>walkable.has(key(x,z)));const sets={};
 function part(k,x,y,z,w,h,d,c=0xffffff,angle=0){let id=k+':'+c+':'+(x>>3)+':'+(z>>3);let g=sets[id]??={k,c,ms:[]};g.ms.push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),new T.Vector3(w,h,d)))}
 for(let [x,z] of walls){
  let vertical=Number.isInteger(x),a={x,z,w:vertical?.012:.5,d:vertical?.5:.012};
  for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++)for(let j=Math.floor(z)-1;j<=Math.floor(z)+1;j++){
   let id=key(i,j);if(!blocks.has(id))blocks.set(id,[]);blocks.get(id).push(a)}
  part('wall',x,.5,z,1,1,.024,vertical?0xdadada:0xffffff,vertical?Math.PI/2:0)
 }
 for(let [x,z] of school.cells){
  let id=key(x,z),list=[];grid.set(id,list);
  for(let [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]])if(walkable.has(key(x+dx,z+dz))&&campusFree(x+dx*.5,z+dz*.5,.1))list.push(at(x+dx,z+dz))
 }
 for(let k of ['floor','ceiling']){textures[k].repeat.set(36,42);panel(k,18,k==='floor'?0:1,21,36,42).rotation.x=k==='floor'?-Math.PI/2:Math.PI/2}
 for(let [x,z,a] of school.lockers)part('locker',x,.4,z,.2,.8,.2,0xffffff,a*Math.PI/180);
 furniture.length=0;
 furniture.push(...school.bodies);
 for(const [x,y,z,w,h,depth,angle,tint] of school.fixtures){
  part(tint===2?null:'wood',x,y,z,w,h,depth,[0xffedae,0xb28058,0x424b52,0xd98d67][tint],-angle)
 }
 for(let {k,c,ms} of Object.values(sets)){
  let m=new T.InstancedMesh(cube,new T.MeshBasicMaterial({map:textures[k]||null,color:c}),ms.length);ms.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)
 }
 function slab(k,x,z){let s=mesh(cube,k,x,.495,z,1,.99,.034);if(Number.isInteger(x))s.rotation.y=Math.PI/2;return s}
 doors=school.doorInfo.map(([x,z,closedTex,openTex])=>{
  let s=panel(closedTex,x,.5,z,1,1,Number.isInteger(x)?Math.PI/2:0);
  s.material.side=T.FrontSide;
  const rear=panel(closedTex,x,.5,z,1,1,s.rotation.y+Math.PI);rear.material=s.material;s.material.alphaTest=.48;
  return {x,z,s,closedTex,openTex,swing:closedTex==='SwingDoor0',lock:0,open:0,silent:0}
 });
 exits=school.gates.map(([x,z])=>{let s=slab('swing',x,z);let label=sprite('exit',x+(x===6?.2:x===31?-.2:0),.82,z+(z===41?-.2:z===5?.2:0),.62,.22);return {x:x+(x===6?.42:x===31?-.42:0),z:z+(z===41?-.42:z===5?.42:0),s,label}});
 for(let [x,z] of school.plants)sprite('plant',x,.395,z,.45,.79);
 for(let [x,z] of school.notes){
  let wall=walls.filter(([u,v])=>dist(at(x,z),at(u,v))<3&&clear(at(x,z),at(u+(x-u)*.16,v+(z-v)*.16))).sort((a,b)=>dist(at(...a),at(x,z))-dist(at(...b),at(x,z)))[0];
  if(wall){let [u,v]=wall,vert=Number.isInteger(u),s=mesh(cube,'board',u+(vert?Math.sign(x-u)*.025:0),.58,v+(vert?0:Math.sign(z-v)*.025),1,.55,.012);if(vert)s.rotation.y=Math.PI/2}
 }
 objects=school.items.concat([['Pickup_Teleporter',18.5,33.5]]).map(([kind,x,z])=>({kind,x,z,reward:kind==='Pickup_Quarter'&&z>38,s:sprite(kind,x,.48,z,.24,.24)}));
 for(let kind of ['sodaMachine','barMachine'])for(let [x,z,a] of school[kind]){
 let s=mesh(cube,kind,x,.4,z,.4,.8,.2);s.rotation.y=a*Math.PI/180;objects.push({kind,x,z,s,machine:true})}
 for(let [kind,x,z,w,h,y] of [['phone',7.5,4.5,.37,.62,.5],['tapePlayer',19.1,21.835,.36,.22,.445]]){
 const s=sprite(kind,x,y,z,w,h);objects.push({kind,x,z,s,machine:true})}
 cast=school.npc.map(([kind,x,z])=>({kind,x,z,s:sprite(kind,x,.42,z,kind==='principal'?.29:.53,.84)}));
 teacher=sprite('wave',18.5,.45,39,.5,.9);
 hallKeys161=new Set(school.halls.map(a=>key(...a)));spots161=itemSpots161();
 books=school.notes.map(([x,z],i)=>sprite('book'+i,x,.51,z,.33,.36))
}
function campusFree(x,z,r){let id=key(x,z);return walkable.has(id)&&!(blocks.get(id)||[]).some(o=>Math.abs(o.x-x)<o.w+r&&Math.abs(o.z-z)<o.d+r)}
function teacherSpawn(){
 // A fixed spawn for each lock state, independent of the player's coordinates.
 return doors.some(blockedDoor)?at(18.5,38.5):at(18.5,27.5)
}
function patrol161(t){
 if(!campus){
  for(let [x,z] of shuffle(cells.slice()).slice(0,12)){
   let u=at(x+.5,z+.5);if(!free(u.x,u.z)||dist(t,u)<2)continue;
   let r=path(t,u);if(r.length)return r
  }
  return []
 }
 // Flood only the component reachable under the current door locks.
 const start=at(Math.floor(t.x)+.5,Math.floor(t.z)+.5),queue=[start],seen=new Set([key(start.x,start.z)]),choices=[];
 for(let v of queue){
  if(dist(t,v)>2&&hallKeys161.has(key(v.x,v.z)))choices.push(v);
  for(let u of grid.get(key(v.x,v.z))||[]){
   const k=key(u.x,u.z);if(seen.has(k)||locked(v,u))continue;
   queue.push(u);seen.add(k)
  }
 }
 if(!choices.length)choices.push(...queue.filter(v=>dist(v,t)>.6));
 return choices.length?path(t,choices[Math.floor(Math.random()*choices.length)]):[]
}
let hallKeys161=new Set(),spots161=[];
function itemSpots161(){
 // Verify full paths with the player radius and furniture. Standard doors can
 // be opened; yellow doors are reported separately until two notebooks.
 const queue=[at(18.5,40.5)],seen=new Set(queue.map(v=>key(v.x,v.z)));
 for(const v of queue){
  for(const u of grid.get(key(v.x,v.z))||[]){
   let id=key(u.x,u.z);if(seen.has(id))continue;
   let valid=true;
   for(let j=1;j<=25;j++){
    const x=v.x+(u.x-v.x)*j/25,z=v.z+(u.z-v.z)*j/25;
    if(!free(x,z)||!furnitureClear(x,z)){valid=false;break}
   }
   if(valid){seen.add(id);queue.push(u)}
  }
 }
 return queue.filter(v=>dist(v,queue[0])>1&&free(v.x,v.z,.24)&&furnitureClear(v.x,v.z)
  &&!doors.some(d=>dist(d,v)<1)&&!exits.some(e=>dist(e,v)<1.2)
  &&!school.notes.some(a=>dist(at(...a),v)<1.5)&&!school.plants.some(a=>dist(at(...a),v)<.6)
  &&!objects.some(o=>o.machine&&dist(o,v)<1.35)&&!school.npc.some(([k,x,z])=>dist(v,at(x,z))<.7))
}
function scatter161(){
 const spots=shuffle(spots161.slice()),taken=[];
 const items=objects.filter(o=>!o.machine).sort((a,b)=>Number(b.reward)-Number(a.reward));
 for(const o of items){
  o.s.visible=!o.reward&&!(o.kind==='Pickup_Teleporter'&&traditional);
  const candidates=spots.filter(v=>!taken.some(a=>dist(v,a)<1.6));
  const u=(o.reward&&candidates.find(v=>v.z>=36&&routeSchool(at(18.5,40.5),v).length))||
    (o.kind==='Pickup_Teleporter'&&candidates.find(v=>v.z<34))||candidates[0];
  if(!u)throw Error('No reachable item slot');
  taken.push(u);o.x=u.x;o.z=u.z;o.s.position.set(u.x,.43,u.z)
 }
}
function routeSchool(a,b){
 if(clear(a,b)&&doorSight(a,b))return [{x:b.x,z:b.z}];
 let q=[at(Math.floor(a.x)+.5,Math.floor(a.z)+.5)],seen=new Set([key(a.x,a.z)]);
 for(let v of q){if(key(v.x,v.z)===key(b.x,b.z)){let r=[{x:b.x,z:b.z}];while(v){r.unshift(v);v=v.prev}while(r.length>1&&doorSight(a,r[1])&&clear(a,r[1]))r.shift();return r}
 for(let u of grid.get(key(v.x,v.z))||[]){let id=key(u.x,u.z);if(!seen.has(id)&&!locked(u,v)){seen.add(id);q.push({...u,prev:v})}}}
 return []
}
function locked(a,b){return doors.some(o=>(o.lock>0||blockedDoor(o))&&Math.abs((a.x+b.x)*.5-o.x)<.01&&Math.abs((a.z+b.z)*.5-o.z)<.01)}
function resetHall(){
 classicAnger=tempAnger=angerClock=hearingRank=0;$('buff15').hidden=true;effects.forEach(disposeEffect);effects=[];warp=null;infractions=pressure=ropeDue=0;
 jumps=skip=boots=muted=stun=crime=detained=exited=slot=finalTime=slapPhase=0;nearest=target=machineNear=doorNear=alarm=hearing=null;pack=['','',''];
 $('bag').hidden=!campus;inventory();$('view').style.filter='';$('ropeImg').hidden=true;
 if(!campus)return;
 for(let e of exits){e.used=false;e.s.material.color.set(0xffffff);e.label.visible=true}
 for(let o of objects)if(o.machine)o.s.visible=true;
 for(let d of doors){d.lock=d.silent=d.open=0;syncDoor(d)}
 scatter161();
 for(let n of cast){n.s.visible=false;n.s.position.set(n.x,.42,n.z);n.cd=n.nav=n.mad=0;n.placed=false;n.route=[];n.s.material.map=textures[n.kind];Object.assign(n,{witness:0,guilt:0,show:0,crazy:0,heading:0,recoil:0,rest:0,sound:0,pushed:0,wait:120+Math.random()*60,rounds:0,stare:0,rush:0,zone:undefined,goal:null,found:false,home:false});if(n.kind==='bully')resetBully(n)}
}
function hallMap(c){
 c.fillStyle='#23342e';c.fillRect(0,0,252,252);let m=5.82,U=x=>x*m+29,V=z=>z*m;
 c.fillStyle='#f5efd6';for(let [x,z] of school.cells)c.fillRect(U(x-.5),V(z-.5),m+.5,m+.5);
 c.fillStyle='#26362d';for(let [x,z] of walls){let v=Number.isInteger(x);c.fillRect(U(x)-(v?.65:m/2),V(z)-(v?m/2:.65),v?1.3:m,v?m:1.3)}
 function dot(x,z,color,r){c.fillStyle=color;c.beginPath();c.arc(U(x),V(z),r,0,7);c.fill()}
 for(let e of exits)dot(e.x,e.z,e.used?'#a93833':'#14d76c',4);
 for(let o of doors)dot(o.x,o.z,o.lock>0?'#db3426':'#5196ff',1.45);
 if(has('stage')&&round<deck.length)school.notes.forEach(([x,z],i)=>{if(!passed.has(i))dot(x,z,'#00c5ed',5)});
 for(let b of books)if(b.visible)dot(b.position.x,b.position.z,'#ff9700',3);
 if(tucked&&held){c.strokeStyle='#00bfff';c.lineWidth=2;c.beginPath();c.arc(U(held.position.x),V(held.position.z),6,0,7);c.stroke()}
 if(anger)dot(teacher.position.x,teacher.position.z,'#ed3024',4);
 c.save();c.translate(U(p.x),V(p.z));c.rotate(-yaw);c.fillStyle='#1946ec';c.beginPath();c.moveTo(0,-7);c.lineTo(-5,5);c.lineTo(5,5);c.fill();c.restore()
}
let bg=null,playing=new Set,ending=false,cutStart=0,rare=false,cutPic=0,cutStep=0;
function fx(k,v=.4,loop=false){
 if(k==='smack'&&(!active||!anger||reaction154))return null;
 let a=new Audio(assets[k]);a.tag16=k;a.volume=v*basic.volume/100;a.loop=loop;playing.add(a);a.onended=()=>playing.delete(a);a.play().catch(()=>playing.delete(a));return a
}
function music(k,v=.17){if(bg){bg.pause();playing.delete(bg)}bg=k?fx(k,v,true):null}
function silence(){stopWords();music(null);for(let a of playing){a.pause();a.onended=null;a.removeAttribute("src");a.load()}playing.clear();sound?.pause();window.speechSynthesis?.cancel()}
function conclude(win){stopReaction154();esc.close();
 finishedMs=Math.max(1,Math.round(performance.now()-watchStart));$('resume14').hidden=true;active=false;tucked=false;asking=paused=false;keys={};watchUnlock=false;document.exitPointerLock?.();silence();
 for(let id of ['quiz','hud','overlay'])$(id).hidden=true;
 $('view').style.filter='';ending=win?'win':'caught';cutStart=performance.now();cutStep=0;
 rare=!win&&1+Math.random()*98>=98;cutPic=rare?99:[0,1,2,3,5][Math.round(Math.random()*4)];
 $('cinema').hidden=false;
 if(!win)fx('lose',.42,true);
 cinema(cutStart)
}
function cinema(t){
 let s=(t-cutStart)/1000,cv=$('cinema'),c=cv.getContext('2d'),w=cv.width,h=cv.height;
 c.imageSmoothingEnabled=false;c.fillStyle='#000';c.fillRect(0,0,w,h);
 if(ending==='win'){
  if(s>=2.5)return result(true);
  c.drawImage(textures.win.image,0,0,w,h);return
 }
 if(s<1){
  let scale=h/40;
  c.drawImage(textures.slap.image,w/2-42*scale,h/2-39*scale,106*scale,256*scale);
  return
 }
 if(!cutStep){silence();cutStep=1}
 if(s>=6&&(!rare||s>=11))return result(false);
 let large=rare&&s>=6,zoom=large?5:1;
 if(large&&cutStep===1){cutStep=2;fx('fail',.34,true)}
 c.drawImage(textures['over'+cutPic].image,w*(1-zoom)/2,h*(1-zoom)/2,w*zoom,h*zoom);
 if(large){c.globalCompositeOperation='multiply';c.fillStyle='red';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
}
const labels={Pickup_Teleporter:'传送器',Pickup_BSODA:'喷射汽水',Pickup_Quarter:'硬币',Pickup_EnergyFlavoredZestyBar:'能量棒',Pickup_SafetyScissors:'剪刀',Pickup_AlarmClock:'闹钟',Pickup_Key:'校长钥匙',Pickup_Tape:'录音带',Pickup_BigBoots:'靴子',Pickup_YellowDoorLock:'门锁','Pickup_WD-3D':'润滑剂'};
function inventory(){
 $('bag').replaceChildren();pack.forEach((k,i)=>{let d=document.createElement('div');d.className=i===slot?'selected':'';d.setAttribute('aria-label',(i+1)+' '+(labels[k]||tr('空','Nothing')));
 if(k){let img=document.createElement('img');img.src=assets[k];d.append(img)}$('bag').append(d)});
 let b=document.createElement('b');b.textContent=labels[pack[slot]]||tr('空','Nothing');$('bag').append(b)
}
function pickup(){
 if(!nearest)return;
 let i=pack.indexOf('');if(i<0)i=slot;pack[i]=nearest.kind;nearest.s.visible=false;nearest=null;slot=i;inventory();flash('获得 '+labels[pack[i]],1.5)
}
let classicAnger=0,tempAnger=0,angerClock=0,hearingRank=0,ropeStart=null,effects=[],ropeDue=0,infractions=0,escapeTime=0,warp=null,pressure=0;
const faculty=[[25.5,16.5,6.8,4.8],[27,31,3.8,5.8],[15.5,30.5,4.8,6.8],[11.5,23.5,6.8,4.8],[10.5,35.5,4.8,6.8]];
function officeDoor(){return doors.find(d=>d.x===21&&d.z===23.5)}
function inOffice(){return Math.abs(p.x-19)<1.76&&Math.abs(p.z-23.5)<2.26}
function aim(o,r=1){return dist(o,p)<=r&&forward(o)>.79&&clear(p,at(p.x*.22+o.x*.78,p.z*.22+o.z*.78))}
function placeEffect(k,time){
 const s=new T.Sprite(new T.SpriteMaterial({map:textures[k],alphaTest:.25}));
 const spray=k==='spray';s.scale.setScalar(spray?.82:.25);s.position.set(p.x,spray?.45:.125,p.z);scene.add(s);
 effects.push({s,k,time,dx:-Math.sin(yaw)*2,dz:-Math.cos(yaw)*2})
}
function disposeEffect(o){o.s.removeFromParent();o.s.material.dispose()}
function station16(){return objects.find(o=>o.machine&&aim(o,1.15)&&doorSight(p,o))}
function consumable16(o){return o.kind==='tapePlayer'?'Pickup_Tape':'Pickup_Quarter'}
function use(){
 let k=pack[slot],d=doors.filter(x=>aim(x)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 if(!k||esc.open||reaction154)return;
 const station=station16();
 const wrong=()=>flash(tr('靠近并对准可用的目标','Move closer and aim at the target'),1);
 switch(k){
 case 'Pickup_EnergyFlavoredZestyBar':hp=200;break;
 case 'Pickup_BSODA':fx('soda');crime=1;placeEffect('spray',30);break;
 case 'Pickup_Quarter':
  if(!station||station.kind==='tapePlayer')return wrong();
  if(station.kind!=='phone'){pack[slot]=station.kind==='sodaMachine'?'Pickup_BSODA':'Pickup_EnergyFlavoredZestyBar';inventory();return}
  muted=30;hearingRank=0;hearing=null;route=[];fx('noise');break;
 case 'Pickup_SafetyScissors':{
  if(jumps){jumps=0;cast.find(n=>n.kind==='rope').rest=15;fx('sad')}
  else{let n=cast.find(n=>n.kind==='prize');if(!n?.s.visible||!aim(n.s.position,24)||!doorSight(p,n.s.position))return wrong();n.crazy=15}
  break}
 case 'Pickup_AlarmClock':placeEffect('Pickup_AlarmClock',35);break;
 case 'Pickup_Key':if(!d||d.swing||!d.lock)return wrong();d.lock=0;openDoor(d,true);break;
 case 'Pickup_Tape':if(station?.kind!=='tapePlayer')return wrong();muted=30;hearingRank=0;hearing=null;route=[];station.s.material.map=textures.broadcast;fx('noise');break;
 case 'Pickup_BigBoots':boots=15;break;
 case 'Pickup_YellowDoorLock':if(!d?.swing||dist(p,d)<.18)return wrong();d.lock=15;d.open=0;syncDoor(d);nav=0;break;
 case 'Pickup_WD-3D':if(!d||d.swing)return wrong();d.silent=4;fx('lube');break;
 case 'Pickup_Teleporter':warp={left:12+Math.floor(Math.random()*4),delay:.2,time:.2};break;
 default:return
 }
 pack[slot]='';inventory();flash('使用了'+labels[k],1.2)
}
function actorSegment(t,u,amount){
 const f=Math.min(1,amount/(dist(t,u)||1)),x=t.x+(u.x-t.x)*f,z=t.z+(u.z-t.z)*f;
 return free(x,z,.105)&&!doors.some(d=>doorCollision(d,x,z))
}
function shove(t,dx,dz){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
 for(let i=0;i<n;i++){
  const x=t.x+dx/n,z=t.z+dz/n;
  if(t===p){if(hallMove(x,p.z))p.x=x;if(hallMove(p.x,z))p.z=z}
  else if(actorSegment(t,at(x,z),1)){t.x=x;t.z=z}else break
 }
}
function actorEffects(dt){
 const buff=$('buff15');
 buff.hidden=!boots&&!muted;
 if(!buff.hidden)buff.textContent=[boots?tr('靴子 ','Boots ')+Math.ceil(boots)+'s':'',muted?tr('听觉干扰 ','Noise ')+Math.ceil(muted)+'s':''].filter(Boolean).join('  ·  ');
 if(warp&&(warp.time-=dt)<=0){
  let dest=shuffle(school.cells.slice()).find(([x,z])=>hallMove(x,z));
  if(dest)p=at(...dest);warp.time=warp.delay*=1.1;if(!--warp.left)warp=null
 }
 for(let o of effects){
  const t=o.s.position;o.time-=dt;
  if(o.k==='spray'){
   t.x+=o.dx*dt;t.z+=o.dz*dt;
   if(anger&&dist(t,teacher.position)<.55){shove(teacher.position,o.dx*dt,o.dz*dt);stun=.12;nav=0}
   for(let n of cast)if(n.s.visible&&n.kind!=='bully'&&dist(t,n.s.position)<.55){shove(n.s.position,o.dx*dt,o.dz*dt);n.pushed=.1;n.nav=0}
  }else if(!o.rang&&o.time<=5){o.rang=true;fx('alarm');if(anger&&!muted){hearing=at(t.x,t.z);hearingRank=8;nav=0}}
  if(o.time<=0)disposeEffect(o)
 }
 effects=effects.filter(o=>o.time>0);
 if(!muted)objects.find(o=>o.kind==='tapePlayer').s.material.map=textures.tapePlayer;
 if(jumps&&(ropeDue-=dt)<=0){
  if(skip>.015&&skip<.417){jumps--;ropeDue=1.5;fx('count'+(5-jumps));if(!jumps){cast.find(n=>n.kind==='rope').rest=15;flash(tr('完成跳绳！','Well done!'),1)}}
  else{jumps=5;ropeDue=3;fx('miss');flash(tr('碰绳了，重新跳五次！','Missed! Start over.'),1)}
 }
}
function forward(t){return ((p.x-t.x)*Math.sin(yaw)+(p.z-t.z)*Math.cos(yaw))/(dist(p,t)||1)}
function hallMove(x,z){
 return free(x,z)&&furnitureClear(x,z)&&!doors.some(d=>doorCollision(d,x,z))&&!cast.some(n=>n.kind==='bully'&&n.s.visible&&dist(n.s.position,at(x,z))<.36&&dist(n.s.position,at(x,z))<dist(n.s.position,p))
}
function blockedDoor(d){return d.swing&&round<6&&has('book')&&!has('time')&&!has('stage')}
function approach(t,u,amount){
 let f=Math.min(1,amount/(dist(t,u)||1));
 t.x+=(u.x-t.x)*f;t.z+=(u.z-t.z)*f
}
const furniture=[];
function furnitureClear(x,z){
 for(let o of furniture){
  let a=x-o.x,b=z-o.z;if(Math.abs(a)>1.22||Math.abs(b)>1.22)continue;
  let u=Math.max(0,Math.abs(a*o.u+b*o.v)-o.w),v=Math.max(0,Math.abs(b*o.u-a*o.v)-o.h);
  if(u*u+v*v<.0064)return false
 }
 return true
}
function doorAxes(d,x,z){
 return Number.isInteger(d.x)?[x-d.x,z-d.z]:[z-d.z,x-d.x]
}
function doorCollision(d,x,z){
 const [a,b]=doorAxes(d,x,z);
 if(Math.abs(a)>=.155||Math.abs(b)>.61)return false;
 return blockedDoor(d)||d.lock>0||d.open<=0||Math.abs(b)>(d.swing?.35:.20)
}
function doorSight(a,b){
 return !doors.some(d=>{
  if(d.open>0&&!d.lock&&!blockedDoor(d))return false;
  let [u,v]=doorAxes(d,a.x,a.z),[w,t]=doorAxes(d,b.x,b.z);
  if(u*w>=0)return false;
  return Math.abs(v+(t-v)*u/(u-w))<.5
 })
}
function syncDoor(d){
 let tex=blockedDoor(d)&&d.swing?'SwingDoor0_Locked':d.open>0&&!d.lock?d.openTex:d.closedTex;
 if(d.s.material.map!==textures[tex])d.s.material.map=textures[tex]
}
function openDoor(d,player=false){
 if(d.lock>0||blockedDoor(d))return;
 if(d.open<=0){
  d.hushed=d.silent>0;
  if(!d.hushed&&dist(p,d)<4)fx('open',.24);
  if(player&&!d.hushed&&anger&&!muted&&hearingRank<=1){hearing=at(d.x,d.z);hearingRank=1}
  if(player&&d.silent>0)d.silent--;
 }
 d.open=d.swing?2:3;syncDoor(d)
}
function aimedDoor(){
 return doors.find(d=>!d.swing&&d.open<=0&&dist(p,d)<1.5&&forward(d)>.72&&clear(p,d))
}
function interact(){
 if(asking||paused||!active)return;
 if(tucked&&canReachBook(held)){toggleSheet();return}
 let d=campus&&aimedDoor();
 if(d){if(d.lock||blockedDoor(d))flash('门已锁住',1);else openDoor(d,true);return}
 if(tucked){
   if(campus&&nearest)pickup();
   else if(target)flash(tr('这不是刚才的笔记本','Wrong notebook'),1);
   return
 }
 if(target&&canReachBook(target))trigger(target);else if(campus)pickup()
}
function updateDoors(dt){
 for(let d of doors){
  d.lock=Math.max(0,d.lock-dt);
  let npc=anger&&(dist(teacher.position,d)<.55||cast.some(n=>n.s.visible&&dist(n.s.position,d)<.48));
  let automatic=d.swing&&dist(p,d)<.65;
  if(!d.lock&&!blockedDoor(d)&&(automatic||npc))openDoor(d,automatic);
  else if(d.open>0){
   d.open=Math.max(0,d.open-dt);
   if(d.open===0&&dist(p,d)<.32)d.open=.2;
   if(!d.open&&!d.hushed&&dist(p,d)<4)fx('close',.23)
  }
  syncDoor(d)
 }
}

function resetBully(n){n.cd=60+Math.random()*60;n.placed=false;n.s.visible=false;n.guilt=0}
function walkActor(n,dt,dest,speed){
 const t=n.s.position;
 if((dest&&n.nav<=0)||(!n.route.length&&n.nav<=0)){
  n.nav=.25;
  n.route=dest?path(t,at(dest.x,dest.z)):patrol161(t);
  if(!n.route.length&&dest&&dist(t,dest)>.6)n.route=patrol161(t)
 }
 let u=n.route[0];if(!u)return [0,0];
 if(dist(u,t)<.03){n.route.shift();return [0,0]}
 let x=t.x,z=t.z;
 if(n.kind==='prize'){
  let diff=Math.atan2(u.z-z,u.x-x)-n.heading;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
  if(Math.abs(diff)>.087){n.heading+=Math.sign(diff)*dt*Math.PI/12;return [0,0]}
  n.heading+=diff
 }
 let budget=Math.min(dt*speed,dist(t,u));
 while(budget>1e-7){
  const ds=Math.min(budget,.045);
  if(!actorSegment(t,u,ds)){
   n.route=[];n.nav=0;
   if(n.kind==='prize'){n.heading+=Math.PI;n.recoil=.75;if(n.sound<=0){fx('bang');n.sound=.9}}
   break
  }
  approach(t,u,ds);budget-=ds;
 }
 if(dist(t,u)<.03)n.route.shift();
 return [t.x-x,t.z-z]
}
function events(dt,running){
 updateDoors(dt);
 nearest=objects.find(o=>o.s.visible&&!o.machine&&dist(p,o)<.95&&clear(p,o)&&doorSight(p,o));
 machineNear=station16();doorNear=doors.find(d=>dist(p,d)<1);
 skip=Math.max(0,skip-dt);boots=Math.max(0,boots-dt);crime=Math.max(0,crime-dt);detained=Math.max(0,detained-dt);muted=Math.max(0,muted-dt);stun=Math.max(0,stun-dt);
 actorEffects(dt);if(!anger)return;
 tempAnger=Math.max(0,tempAnger-.02*dt);if(endless){angerClock+=dt;pressure+=dt*(.01+.00025*angerClock)}
 const bully=cast.find(n=>n.kind==='bully');
 const violation=detained&&!inOffice()?'Escaping':crime?'Drinking':faculty.some(([x,z,w,h])=>Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<h/2)?'Faculty':running?'Running':'';
 for(let n of cast){
  let t=n.s.position,k=n.kind;n.cd-=dt;n.nav-=dt;n.rest-=dt;n.pushed-=dt;n.sound-=dt;
  n.s.visible=n.cd<=0;if(!n.s.visible||n.pushed>0)continue;
  let near=dist(p,t),see=clear(t,p)&&doorSight(t,p),dest=null,speed=1;
  if(k==='bully'){
   if(!n.placed){const v=shuffle(school.halls.slice()).find(a=>dist(at(...a),p)>2&&grid.get(key(...a))?.length===2&&!objects.some(o=>o.s.visible&&dist(o,at(...a))<1)&&!doors.some(d=>dist(d,at(...a))<1));if(!v)continue;t.set(v[0],.42,v[1]);n.placed=true;n.age=0;continue}
   n.age+=dt;n.guilt-=dt;if(n.age>=45&&near>=12){resetBully(n);continue}
   if(near<1&&see)n.guilt=10;
   if(near<.46&&see){
    const slots=pack.map((s,i)=>s?i:-1).filter(i=>i>=0);
    if(slots.length){pack[slots[Math.floor(Math.random()*slots.length)]]='';inventory();resetBully(n);fx('steal');flash('被抢走一件道具！')}
    else{if(n.sound<=0){fx('warn');n.sound=5}flash('绕开拦路的恶霸',.6)}
   }continue
  }
  if(k==='principal'){
   if(n.rest>0)continue;
   if(!n.mad){
    n.witness=see&&violation&&!inOffice()?n.witness+dt:0;
    if(n.witness>=.5){n.mad=true;n.witness=0;fx('no'+violation)}
    else if(bully.s.visible&&bully.guilt>0&&clear(t,bully.s.position)&&doorSight(t,bully.s.position)){
     dest=bully.s.position;speed=2;
     if(dist(t,dest)<.5){resetBully(bully);fx('bullying');dest=null}
    }
   }
   if(n.mad){
    dest=p;speed=2.6;
    if(near<.42&&see){
     p=at(19,24);t.set(19,.42,23);n.rest=3;n.route=[];n.mad=false;
     detained=[15,30,45,60,99][Math.min(infractions++,4)];let d=officeDoor();d.open=0;d.lock=detained;syncDoor(d);
     crime=0;fx('sec'+detained);flash(tr('留堂 ','Detention ')+detained+' s');nav=0;continue
    }
   }
  }
  if(k==='rope'){
   n.s.material.map=textures[n.rest>0?'ropeSad':'jump'+Math.floor(elapsed*8)%7];
   if(jumps&&ropeStart&&dist(p,ropeStart)>.11){jumps=0;n.rest=15}
   if(jumps)continue;
   if(see&&near<8&&n.rest<=0){
    if(!n.found){n.found=true;fx('want')}dest=p;speed=2;
    if(near<.4){jumps=5;ropeStart={...p};ropeDue=2;skip=0;fx('jump');continue}
   }else{speed=1.5;n.found=false}
  }
  if(k==='craft'){
   const zone=school.triggers.find(([x,z,w,h])=>Math.abs(p.x-x)<w&&Math.abs(p.z-z)<h);
   if(!n.mad){
    if(zone!==n.zone){n.goal=at(...(zone?zone[4]:n.zone[5]));n.zone=zone;n.nav=0;if(!zone)n.show=3}
    n.show-=dt;dest=n.goal||null;speed=2;
    n.s.visible=n.show>0||(!dest||dist(t,dest)<=2)&&near>=6;
    n.stare=Math.max(0,n.stare+(n.s.visible&&(endless?round>=21:round>=deck.length)&&see&&forward(t)>.70?dt:-dt));
    if(n.stare>=1){n.mad=true;n.s.material.map=textures.angryCraft;n.nav=0;fx('buzz')}
   }
   if(n.mad){
    dest=p;n.rush+=6*dt;speed=n.rush;n.s.visible=true;
    if(near<.42&&see){p=at(18.5,32);teacher.position.set(18.5,.45,27.5);route=[];nav=0;n.cd=Infinity;n.s.visible=false;fx('met');continue}
   }
  }
  if(k==='sweep'){
   if(n.wait>0){n.wait-=dt;if(n.wait<=0){n.rounds=0;fx('sweepIntro')}continue}
   if(!n.route.length&&n.rounds<5){if(n.nav<=0)n.rounds++;}
   else if(!n.route.length||n.home){n.home=true;dest=at(n.x,n.z);if(dist(t,dest)<.15){n.wait=120+60*Math.random();n.home=false;n.route=[];continue}}
   speed=5
  }
  if(k==='prize'){
   n.s.material.map=textures['turn'+((16+Math.round((Math.atan2(p.z-t.z,p.x-t.x)-n.heading)*8/Math.PI))%16+16)%16];
   if(n.crazy>0){n.crazy-=dt;n.heading+=dt*Math.PI;continue}
   if(n.recoil>0){n.recoil-=dt;continue}
   if(see){if(!n.found&&n.sound<=0){fx('prizeCall');n.sound=4}n.found=true;dest=p;speed=10}
   else{n.found=false;speed=.5}
   if(near<.55&&see&&speed>1&&Math.cos(n.heading)*(p.x-t.x)+Math.sin(n.heading)*(p.z-t.z)>near*.8){dest=at(t.x+Math.cos(n.heading)*.75,t.z+Math.sin(n.heading)*.75);n.route=[dest];n.nav=.1}
  }
  const [dx,dz]=walkActor(n,dt,dest,speed);
  if(k==='sweep'||k==='prize'){
   if(k==='sweep'){
    for(const other of cast)if(other!==n&&other.kind!=='bully'&&other.s.visible&&dist(other.s.position,t)<.45){shove(other.s.position,dx,dz);other.nav=0}
    if(dist(teacher.position,t)<.45){shove(teacher.position,dx,dz);nav=0;stun=.1}
   }
   if(Math.min(near,dist(t,p))<.48&&see&&clear(t,p)&&doorSight(t,p)&&!boots&&(dx||dz)&&speed>.5){
    if(n.sound<=0){fx(k==='sweep'?'sweeping':'hug');n.sound=2}
    let before={...p};for(let i=0;i<8;i++)shove(p,dx/8,dz/8);
    if(k==='prize'&&dist(before,p)<.001){fx('bang');n.heading+=Math.PI;n.route=[];n.recoil=.75;t.x-=dx;t.z-=dz}
   }
  }
 }
}
function finale(dt){
 if(!campus){if(dist(exit,p)<1.06)finish(true);return}
 finalTime+=dt;
 let e=exits.find(e=>!e.used&&dist(p,e)<.86&&clear(p,e));if(!e)return;
 if(!anger||exited===3){finish(true);return}
 e.used=true;e.s.material.color.set(0x640909);e.label.visible=false;exited++;
 $('view').style.filter='sepia(.95) saturate(6) hue-rotate(-42deg) brightness(.75)';
 fx('change',.3);music('final'+exited,.26);
 if(exited===3){let current=bg;current.loop=false;current.onended=()=>{if(active&&bg===current)music('final4',.26)}}
 flash('出口封闭！还需抵达 '+(4-exited)+' 个出口',3)
}

const slim=!!window.simpleEdition;
const sourceOptions=window.questionDefaults||JSON.parse($('question-defaults').textContent);
const basePrefs={count:7,level:12,limit:45,chaseLimit:0,voice:true,escPause:false,noClip:true,noKeys:false,generate:true};
const prefsKey='math15levels:'+JSON.stringify(window.mathLevels||[])+':'+JSON.stringify(sourceOptions)+':'+slim;
let prefs={...basePrefs};
for(const k in basePrefs)if(sourceOptions[k]!==undefined)prefs[k]=sourceOptions[k];
try{prefs={...prefs,...JSON.parse(localStorage[prefsKey]||'{}')}}catch{}
const grades=Array.from({length:12},(_,i)=>i+1);
const levelLabels=[
 ['小学','Primary'],['初中','Middle school'],['高中','High school'],['微积分','Calculus'],['考研','Graduate entry'],['考研进阶','Advanced entry'],
 ['数学专业','University'],['研究生','Graduate'],['研究生进阶','Advanced graduate'],['博士资格考','PhD qualifying'],['博士后','Postdoctoral'],['研究级','Research']
];
function normalizeLevels(values){
 if(!Array.isArray(values)||!values.length||values.some(v=>!Number.isInteger(v)||v<1||v>12))throw Error('enabledLevels · 1–12');
 return grades.filter(v=>values.includes(v))
}
function readLevels(){
 return grades.filter(v=>$('grade'+v).checked)
}
function selectLevels(values){
 let valid=normalizeLevels(values);for(let i of grades)$('grade'+i).checked=valid.includes(i);
 refreshGrades()
}
function refreshGrades(){
 const arr=readLevels(),en=document.documentElement.lang==='en';
 $('gradeHint').textContent=arr.length?(en?'Enabled ':'已启用 ')+arr.length+' / 12  ·  Q9 → L'+arr.reduce((a,b)=>Math.abs(b-10)<Math.abs(a-10)?b:a):(en?'Select at least one level.':'请至少启用一个等级。');
 $('begin').disabled=!arr.length;
}
function setupGrades(){
 const en=localStorageSafeLanguage();
 $('gradeTitle').textContent=en?'Allowed levels':'允许出题的难度等级';
 for(let i of grades){
  let row=document.createElement('label'),cb=document.createElement('input');cb.type='checkbox';cb.id='grade'+i;
  cb.onchange=refreshGrades;row.append(cb,document.createTextNode(i+' · '+levelLabels[i-1][+en]));$('gradeGrid').append(row)
 }
 for(let [id,cn,eng,fn] of [
  ['allGrades','全选','All',()=>selectLevels(grades)],['noGrades','全不选','Clear',()=>{grades.forEach(i=>$('grade'+i).checked=false);refreshGrades()}],
  ['flipGrades','反选','Invert',()=>{grades.forEach(i=>$('grade'+i).checked=!$('grade'+i).checked);refreshGrades()}],
  ['exportGrades','导出设置','Export',()=>{if(!readLevels().length)return;const a=document.createElement('a');a.download='difficulty.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({enabledLevels:readLevels()},null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}],
  ['importGrades','导入设置','Import',()=>$('gradeFile').click()]
 ]){const btn=document.createElement('button');btn.id=id;btn.type='button';btn.textContent=en?eng:cn;btn.onclick=fn;$('gradeActions').append(btn)}
 $('gradeFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>16384)throw Error();selectLevels(JSON.parse(await file.text()).enabledLevels)}catch{alert(en?'Invalid enabledLevels array':'请检查 enabledLevels，至少填写一个 1 到 12 的整数。')}finally{e.target.value=''}};
 let fallback=window.mathLevels||sourceOptions.enabledLevels||grades.filter(l=>l<=Number(sourceOptions.level||12));
 try{selectLevels(prefs.enabledLevels||fallback)}catch{
  alert(en?'Invalid enabledLevels. Fix the selection in settings.':'难度设置无效，请在后台至少启用一个等级。');
  selectLevels(grades);$('noGrades').click()
 }
 $('level').value='12'
}
function localStorageSafeLanguage(){try{return localStorage.language14==='en'}catch{return false}}

function applyPrefs(){
 for(let k of ['count','level','limit','chaseLimit']){
  let select=$(k),v=Number(prefs[k]);
  if((k==='limit'||k==='chaseLimit')&&Number.isInteger(v)&&v>0&&v<=86400&&![...select.options].some(o=>+o.value===v))select.add(new Option(v+' 秒',v));
  select.value=String(v);if(!select.value)select.value=String(basePrefs[k])
 }
 for(let k in basePrefs)if(typeof basePrefs[k]==='boolean')$(k).checked=prefs[k]===true
}
function rememberPrefs(){
 if(global18){global18.grades();return}
 if(!readLevels().length)return;
 prefs.enabledLevels=readLevels();
 for(let k in basePrefs)prefs[k]=typeof basePrefs[k]==='boolean'?$(k).checked:+$(k).value;
 try{localStorage[prefsKey]=JSON.stringify(prefs)}catch{alert('本次设置仅在当前页面有效')}
}
applyPrefs();setupGrades();
let hideTimer;
function hideMap(){clearTimeout(hideTimer);$('map').hidden=true}
function glimpse(){
 if(!active||paused||asking)return;
 if(!$('map').hidden){hideMap();return}
 $('map').hidden=false;map();hideTimer=setTimeout(hideMap,3000)
}
function admin(show){
 if(show&&!console18)return;
 if(active||ending||$('menu').hidden)return;
 $('simpleMenu').hidden=show;$('menu').classList.toggle('admin',show);
 if(show){
  refreshGrades();$('layout').value='school';$('layout').onchange();global18?.locks();
  $('begin').textContent='保存并返回标题页';$('begin').onclick=()=>{if(readLevels().length){rememberPrefs();admin(false)}}
 }else closePanel()
}
let player='',marathon=false,held=null,tucked=false,watchStart=0,finishedMs=0,runId='',submitted=false,runMode='',hello=null;
const persisted=(k,d)=>{try{return localStorage[k]||d}catch{return d}},saveOpt=(k,v)=>{try{localStorage[k]=v}catch{}};
let english=persisted('language14','zh')==='en';
const tr=(zh,en)=>english?en:zh;
const online=/^https?:$/.test(location.protocol)&&window.MOD_API!==undefined;
const api=online?String(window.MOD_API).replace(/\/$/,''):'';
async function request(path,data){
 const r=await fetch(api+'/api/'+path,{...data&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)},cache:'no-store',signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error('HTTP '+r.status);return r.json()
}
function showGuide(){
 const pages=english?[
 ['01 · Choose a mode','School and Mini Campus use math notebooks. Solve three questions per book. Complete all books and reach one exit while safe, or four different exits during a chase. Mini Campus has one exit and no inventory or side characters.','Classic Story and Classic Endless use arithmetic and the glitched last question. Submit any answer to that one. Both endless modes rank completed notebooks at capture. Stay over six tiles away for 120 seconds to let a notebook return.'],
 ['02 · Explore','WASD to move, mouse to look, Shift to run, stop to recover, Space to look behind. Click or press E to interact. M shows the map for three seconds. Finish two books to open the yellow doors.','Esc opens Continue / Restart while the world keeps running by default. P pauses, Alt+P during questions. Restart abandons this attempt.'],
 ['03 · Answer','Enter or OK submits. Tab leaves a question. Return to the same notebook and press E to continue. The blue ring on the map marks it. Unsent work survives a timeout. A submitted answer is cleared. The 45-second timer keeps running away from the desk. Wrong answers or timeouts start or accelerate the chase. No time limit during the chase by default.','Use arrows to move and turn during a math chase question. Shift runs, Space + E opens a door. F1–F3 select and F4 uses the item. A correct answer slows the chase for eight seconds.'],
 ['04 · Enter a number','Use explicit multiplication, as in 2*pi and 3*sqrt(5). Finish arithmetic and reduce fractions. Enter 1/2 or 0.5, not 2/4 or 0.50. Enter 8 for 2^3 and 2*sqrt(2) for sqrt(8). Keep exact values like sqrt(2), exp(2) or e^2. No rounded substitutes.','Use pi or π and e. Use ln(2), exp(3), log(7) (base 10) or cos(2) in radians. Evaluate special values first, e.g. sin(pi/2) becomes 1. Type 0.25 for 25%. No units, equals signs or variables. Use 123 ± for the keypad.'],
 ['05 · Your three slots','Use 1–3 or the wheel to select, right-click to use. When full, the selected item is replaced. Bars double stamina. Aim a quarter at a vending machine or payphone. Use tape at the player in the office. Both phone and tape block hearing for 30 seconds, not sight.','An alarm rings after 30 seconds. BSODA pushes characters. Lock yellow doors for 15 seconds, silence four openings of an ordinary door with WD-3D, or unlock a locked office door with the key. Boots resist pushes for 15 seconds. In the math school, the teleporter beyond the yellow doors makes 12 to 15 random jumps.'],
 ['06 · School rules','Avoid running in halls, entering faculty rooms, using soda and escaping detention in sight of the Principal. Watch for the Bully. He takes an item or blocks your path.','Jump with Space just before the rope reaches your feet five times. Scissors cut the rope or disable 1st Prize for 15 seconds. Avoid the sweeping broom and the robot’s charge. After the final notebook avoid staring at Arts and Crafters. Break line of sight and listen for the ruler.']
 ]:[
 ['01 · 选择玩法','数学校园与迷你校园每本三题，全部答对才能收集。和平时收齐笔记后到任一出口，追逐时依次抵达四个不同出口。迷你校园只有一个出口，没有背包与其他校内角色。','经典故事和经典无尽保留算术题与乱码题，乱码题提交任意答案即可。两种无尽模式都按被抓前收齐的笔记本数排名。离已收集的笔记本超过六格，累计 120 秒后该本刷新。'],
 ['02 · 校园探索','WASD 移动，鼠标转向，Shift 跑步，站定恢复体力，空格回头。左键或 E 互动。M 查看三秒地图。先找起点两边的教室，收齐两本再通过黄门。','Esc 打开继续或重来菜单，默认游戏仍在运行。P 真正暂停，答题时按 Alt+P。重来会放弃本局进度。'],
 ['03 · 答题与逃跑','Enter 或 OK 提交，Tab 离开。回到地图蓝圈标记的原笔记本旁按 E 续答。离开后默认 45 秒倒计时继续。超时保留未提交草稿，提交过的答案清空。答错或超时触发追逐或提速。追逐后默认不限时。','追逐中在数学题面用方向键移动和转向，Shift 加速，空格 + E 开门，F1–F3 选道具，F4 使用。答对可减速八秒。'],
 ['04 · 数学公式怎么输入','只填数值或表达式，不写等号、变量和单位。乘法写 2*pi、3*sqrt(5)，须化至最简。2/4 写 1/2 或 0.5，不能写 0.50。2^3 写 8，sqrt(8) 写 2*sqrt(2)。sqrt(2)、exp(2) 和 e^2 已是最简形式，请保留精确值，不能改填近似小数。','常数用 pi、π、e。指数 exp(3)，自然对数 ln(2)，常用对数 log(7)。三角函数用弧度，如 cos(2)。特殊值须求出，如 sin(pi/2) 写 1。25% 写成 0.25。点 123 ± 展开键盘。'],
 ['05 · 三格背包','数字 1–3 或滚轮选物品，右键使用。满背包拾取会替换选中物品。能量棒补至双倍体力。硬币对准饮料机、零食机或公用电话使用。录音带要对准办公室播放机。电话和录音带干扰听觉 30 秒，仍要避开视线。','闹钟放下 30 秒后响铃。喷射汽水的喷雾推动角色。门锁封黄门 15 秒，润滑剂让普通门静音四次，钥匙用于锁住的办公室门。靴子抵抗推挤 15 秒。数学校园黄门后的传送器会连续随机传送 12 至 15 次。'],
 ['06 · 遇到其他角色','在走廊奔跑、闯入教职工区、喷饮料或逃出留堂室时小心校长。恶霸随机拿走一件物品，空手时会挡路。','跳绳快落到脚下时按空格，连续成功五次。剪刀能剪断绳子，也能让一等奖机器人失控 15 秒。注意扫帚和机器人的推挤。集齐笔记后别盯着手工袜子怪。利用墙壁遮挡视线，听戒尺声判断距离。']
 ];
 $('help15').replaceChildren();
 for(const [title,...lines] of pages)for(const [i,line] of [title,...lines].entries()){const e=document.createElement(i?'p':'h3');e.textContent=line;$('help15').append(e)}
 $('guide15').showModal();$('guide15').scrollTop=0
}
$('manual15').onclick=showGuide;$('close15').onclick=()=>$('guide15').close();
const esc=$('esc15');
function escapePanel(){
 if(esc.open){resumePanel();return}
 if(!active||paused||reaction154)return;
 keys={};hideMap();watchUnlock=false;document.exitPointerLock?.();
 $('escTitle').textContent=tr('本局菜单','Game menu');
 $('escHint').textContent=tr('游戏仍在运行，小心身后！','Game still running. Watch your back!');
 $('resume15').textContent=tr('继续','Continue');$('restart15').textContent=tr('重来','Restart');$('exit15').textContent=tr('返回主菜单','Main menu');
 esc.showModal()
}
function resumePanel(){esc.close();if(!active)return;if(asking)$('answer').focus();else lock()}
esc.oncancel=e=>{e.preventDefault();resumePanel()};
$('resume15').onclick=resumePanel;$('restart15').onclick=()=>{stopReaction154();esc.close();active=false;keys={};silence();$('quiz').hidden=$('hud').hidden=true;launch()};
$('exit15').onclick=()=>{esc.close();home()};
// React only to an observed play-state lock that the player released.
// A delayed, programmatic unlock for a notebook must never open the menu.
let watchUnlock=false;
document.addEventListener('pointerlockchange',()=>{
 const lost=watchUnlock;
 watchUnlock=!!document.pointerLockElement&&active&&!asking&&!paused&&!esc.open;
 if(document.pointerLockElement||!lost||!active||asking||paused||esc.open||!document.hasFocus())return;
 if($('escPause').checked)pause();else escapePanel()
});

// Best-effort visual privacy for questions. No system hooks, clipboard writes or user identifiers.
const shield=$('privacy15'),stampLayer=$('stamp15');
let coverUntil=0,coverTimer=0,printing=false,unfocused=false;
const guardInput=$('captureProtection'),nativeGuard=location.protocol==='file:'?window.chrome?.webview:null;
const guardDefault=typeof window.captureProtection==="boolean"?window.captureProtection:sourceOptions.captureProtection!==false;
let guardOn=guardDefault;
const guardKey151='guard151:'+location.pathname;
try{
 const old=JSON.parse(localStorage.getItem(guardKey151));
 if(old?.base===guardDefault&&typeof old.value==='boolean')guardOn=old.value;
 else localStorage.removeItem(guardKey151)
}catch{}
function showGuardState(state){
 const states={
 web:tr('网页失焦遮题已开启，无法限制系统截屏','Web masking enabled. OS capture is unrestricted.'),
 off:tr('防截屏已关闭','Capture protection off'),
 pending:tr('正在等待 Windows 窗口反馈','Waiting for Windows'),
 excluded:tr('Windows 已确认排除捕获','Windows confirmed capture exclusion'),
 monitor:tr('Windows 已确认仅显示器可见','Windows confirmed monitor-only mode'),
 unknown:tr('Windows 已接受设置，未能回读','Windows accepted the setting. Readback unavailable.'),
 failed:tr('Windows 未能确认设置，请检查窗口标题','Windows setting failed. Check the title bar.')
 };
 $('guardStatus').textContent=states[state]||states.failed
}
function syncGuard(){
 guardInput.checked=guardOn;
 document.documentElement.classList.toggle('guard151',guardOn);
 coverUntil=0;unfocused=!document.hasFocus();stampLayer.replaceChildren();coverQuiz();
 showGuardState(nativeGuard?'pending':guardOn?'web':'off');
 if(nativeGuard)try{nativeGuard.postMessage(guardOn?'capture:on':'capture:off')}catch{showGuardState('failed')}
}
nativeGuard?.addEventListener('message',e=>{
 if(typeof e.data==='string'&&e.data.startsWith('capture-state:'))showGuardState(e.data.slice(14))
});
guardInput.onchange=()=>{
 guardOn=guardInput.checked;syncGuard();
 try{localStorage.setItem(guardKey151,JSON.stringify({base:guardDefault,value:guardOn}))}catch{alert(tr('本次设置仅在当前页面有效','This setting only applies to this session.'))}
};
syncGuard();
function coverQuiz(){
 clearTimeout(coverTimer);
 const left=coverUntil-performance.now();
 const hidden=guardOn&&(printing||unfocused||document.hidden||left>0);
 shield.hidden=!hidden;$('quiz').classList.toggle('masked15',hidden);
 if(guardOn&&left>0)coverTimer=setTimeout(coverQuiz,left+25)
}
function delayReveal(ms=600){if(!guardOn)return;coverUntil=Math.max(coverUntil,performance.now()+ms);coverQuiz()}
const photo16=$('photoShield');
photo16.checked=window.photoShieldDefault??sourceOptions.photoShield??false;
const photoKey16=prefsKey+':photo:'+photo16.checked;
try{photo16.checked=JSON.parse(localStorage.getItem(photoKey16))??photo16.checked}catch{}
photo16.onchange=()=>{try{localStorage.setItem(photoKey16,JSON.stringify(photo16.checked))}catch{}};
let global18=null,water18=null,console18=true;
function markQuiz(){
 $('quiz').classList.toggle('scan16',photo16.checked);
 $('display').scrollTop=0;$('formula').scrollLeft=0;
 stampLayer.style.setProperty('display',(water18??guardOn)?'grid':'none','important');
 if(!(water18??guardOn)){stampLayer.replaceChildren();coverQuiz();return}
 shield.textContent=tr('题面已遮挡 · 返回游戏后恢复','Question hidden · Return to the game');
 const code=Array.from(crypto.getRandomValues(new Uint8Array(3)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
 stampLayer.replaceChildren();
 for(let i=0;i<42;i++){const span=document.createElement('span');span.textContent='MOD  '+code;stampLayer.append(span)}
 coverQuiz()
}
addEventListener('blur',()=>{unfocused=true;coverQuiz()});
addEventListener('focus',()=>{unfocused=false;delayReveal(260)});
document.addEventListener('visibilitychange',()=>{unfocused=!document.hasFocus();coverQuiz()});
addEventListener('beforeprint',()=>{printing=true;coverQuiz()});
addEventListener('afterprint',()=>{printing=false;delayReveal()});
function guardKey(e){
 if(!guardOn||!active||!asking)return;
 const k=e.code;
 if(k==='PrintScreen'||e.key==='PrintScreen'||k==='MetaLeft'||k==='MetaRight'||(e.metaKey&&e.shiftKey&&['Digit3','Digit4','Digit5','KeyS'].includes(k))||((e.ctrlKey||e.metaKey)&&['KeyP','KeyS'].includes(k))){
  if(k!=='MetaLeft'&&k!=='MetaRight')e.preventDefault();
  e.stopImmediatePropagation();delayReveal(1600)
 }
}
addEventListener('keydown',guardKey,true);
addEventListener('keyup',guardKey,true);
for(const action of ['copy','cut','dragstart','contextmenu','selectstart'])$('display').addEventListener(action,e=>{if(guardOn)e.preventDefault()});

function makeMenu(){
 document.body.classList.add('slim');document.documentElement.lang=english?'en':'zh-CN';
 let wrap=document.createElement('section');wrap.id='simpleMenu';
 wrap.innerHTML='<img id=titleLogo alt="Baldi’s Basics"><div id=choices><button id=play14>PLAY</button><button id=options14 aria-label="OPTIONS"><img alt="OPTIONS"></button></div>';
 $('menu').append(wrap);$('titleLogo').src=assets.title;
 if(!english){
  $('play14').textContent='开始游戏';$('options14').textContent='设置';$('options14').setAttribute('aria-label','设置');$('manual15').textContent='玩法说明';
  $('choices').classList.add('zh16')
 }else Object.assign(labels,{Pickup_Teleporter:'Teleporter',Pickup_BSODA:'BSODA',Pickup_Quarter:'Quarter',Pickup_EnergyFlavoredZestyBar:'Energy bar',Pickup_SafetyScissors:'Safety scissors',Pickup_AlarmClock:'Alarm clock',Pickup_Key:'Principal’s keys',Pickup_Tape:'Tape',Pickup_BigBoots:'Boots',Pickup_YellowDoorLock:'Door lock','Pickup_WD-3D':'Lubricant'});
 if(english){let pic=$('options14').firstChild;pic.src=assets.Options;
 $('options14').onmouseenter=()=>pic.src=assets.Options_Selected;$('options14').onmouseleave=()=>pic.src=assets.Options;}
 $('play14').onclick=()=>{$('player').value=persisted('player14','');$('nameBox').showModal();$('player').select()};
 $('options14').onclick=basicMenu;
 $('language').value=english?'en':'zh';$('language').onchange=()=>{saveOpt('language14',$('language').value);location.reload()};
 $('gameMode').value=persisted('mode14','school');if(!$('gameMode').value)$('gameMode').value='school';
 $('gameMode').onchange=()=>saveOpt('mode14',$('gameMode').value);
 $('advanced').hidden=slim;$('advanced').onclick=()=>{$('basic').close();admin(true)};
 $('userForm').onsubmit=e=>{e.preventDefault();player=$('player').value.trim().normalize('NFC');if(!player||player.length>24||/[<>\u0000-\u001f]/.test(player))return $('player').focus();
 saveOpt('player14',player);$('nameBox').close();launch()};
 $('back14').onclick=()=>$('nameBox').close();
 $('basicOpen').hidden=true;
 if(online){$('sendLink').hidden=false;$('sendLink').href='submit.html'+(english?'?en':'')}
 admin(false);
 window.addEventListener('keydown',e=>{
 if(console18&&!active&&!ending&&!$('basic').open&&!$('nameBox').open&&e.ctrlKey&&e.shiftKey&&e.code==='F8'&&!e.repeat){
  e.preventDefault();if(!$('overlay').hidden)return closePanel();
  if($('simpleMenu').hidden){if(readLevels().length){rememberPrefs();admin(false)}}else admin(true)
 }},true)
}
async function launch(){
 let policyRev;
 if(online)try{policyRev=await global18.begin()}catch{alert(tr('无法读取全局设置，请检查服务器版本与连接。','Could not load game settings. Check the server version and connection.'));return}
 let mode=$('gameMode').value;
 if(!['story','endless'].includes(mode)&&!readLevels().length){alert(tr('请在后台启用至少一个等级','Enable at least one level in settings'));return}
 marathon=mode==='marathon';$('layout').value=marathon?'school':mode;$('layout').onchange();
 runId='';submitted=false;runMode=mode+(marathon&&readLevels().length!==12?':'+readLevels().join(','):'');finishedMs=0;
 if(online){
  popup(tr('正在连接学校…','Connecting to school…'));
  try{
   const data=await request('start',{name:player,mode,policyRev,rules:{enabledLevels:readLevels(),count:+$('count').value,level:+$('level').value,limit:+$('limit').value,chase:+$('chaseLimit').value,trigger:config.mode,interval:config.interval,burst:config.burst,generate:$('generate').checked},standard:$('count').value==='7'&&$('level').value==='12'&&config.mode==='book'&&$('limit').value==='45'&&$('chaseLimit').value==='0'});
   runId=data.id;window.issued=data.deck||null;
   if(marathon){if(!data.fullBank)throw Error();bank=valid(data.questions)}
  }catch{closePanel();runId='';window.issued=null;alert(tr('开局失败。请刷新以获取最新全局设置，并检查网络与所选等级的题量。','Refresh to load current settings. Check connection and available topics.'));return}
  closePanel()
 }
 start()
}
function formatTime(ms){let s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
async function leaderboard(){
 if(submitted)return;submitted=true;
 const box=document.createElement('section');box.className='standings';$('log').before(box);
 const head=document.createElement('h3');head.textContent=endless?((online?tr('在线','Online '):tr('本地','Local '))+tr('无尽榜 · 笔记本数量','endless · notebooks')):(online?tr('在线最快纪录','Online best times'):tr('本地最快纪录','Local best times'));box.append(head);
 try{
 let rows;
 if(online){
  if(!runId){rows=await request('scores?mode='+encodeURIComponent(runMode));head.textContent+=tr('（本局不计榜）',' (unranked run)')}else{
  rows=await scorePromise;if(!rows)throw Error()}
 }else{
  const key=endless?'endless15:'+runMode+':'+(marathon?[readLevels().join(','),config.mode,$('limit').value,$('chaseLimit').value].join('/'):'classic'):'records14:'+runMode+':'+deck.length+':'+(traditional?'classic':[readLevels().join(','),config.mode,$('limit').value,$('chaseLimit').value].join('/'));
  let all=new Map(JSON.parse(persisted(key,'[]')));
  all.set(player,endless?Math.max(Math.floor(round/3),all.get(player)||0):Math.min(finishedMs,all.get(player)??Infinity));
  try{localStorage[key]=JSON.stringify([...all])}catch{box.append(tr('无法持久保存。','Storage unavailable.'))}
  rows=[...all].map(([name,ms])=>({name,ms,books:ms})).sort((a,b)=>(endless?b.books-a.books:a.ms-b.ms)||a.name.localeCompare(b.name));
 }
 let list=document.createElement('ol');for(const r of rows){let li=document.createElement('li');li.textContent=r.name+'   ·   '+(endless?r.books+tr(' 本',r.books===1?' notebook':' notebooks'):formatTime(r.ms));if(r.name===player)li.style.color='#097344';list.append(li)}box.append(list)
 }catch{box.append(tr('无法登记成绩，请稍后检查网络。','Score not recorded. Please check your connection.'))}
}
function updatePending(){
 const badge=$('resume14'),near=canReachBook(held);
 badge.hidden=paused;badge.disabled=!near;
 badge.textContent=(near?tr('继续答题','Resume'):tr('回到原笔记本','Return to notebook'))+' · Q'+(round%3+1)+' · '+(remain>0?Math.ceil(remain)+' s':'∞');
}
function toggleSheet(){if(reaction154)return;
 if(paused||!active)return;
 if(tucked){
  if(canReachBook(held))question(held,true);
  else flash(tr('请回原笔记本，按 M 可短暂查看标记','Return to your notebook. Press M to locate it.'),2);
  return
 }
 if(!asking||!held)return;
 deck[round].draft=$('answer').value;
 leaveSheet(false)
}
function leaveSheet(alreadyAway){
 if(!alreadyAway){
  $('answer').blur();$('quiz').hidden=true;asking=false;tucked=true;keys={};
  window.speechSynthesis?.cancel();stopWords();music(anger?null:'school',.14);
  lock()
 }
 updatePending()
}
function configureInput(){
 const f=$('answer');
 for(const action of ['copy','cut','paste','drop','dragstart'])f.addEventListener(action,e=>{if($('noClip').checked)e.preventDefault()});
 f.addEventListener('beforeinput',e=>{if($('noKeys').checked&&!(/Paste|Drop/.test(e.inputType)&&!$('noClip').checked)||$('noClip').checked&&/Paste|Drop|Cut/.test(e.inputType))e.preventDefault()});
 f.addEventListener('keydown',e=>{if($('noKeys').checked&&!e.ctrlKey&&!e.metaKey&&(e.key.length===1||['Backspace','Delete'].includes(e.key)))e.preventDefault()});
 $('fold14').onclick=$('resume14').onclick=toggleSheet;
 $('padMore').onclick=()=>$('extraKeys').hidden=!$('extraKeys').hidden;
 for(const key of [...'7894561230.','+','-','*','/','(',')','^','pi','sqrt(','e','ln(','exp(','sin(','cos(','tan(','abs(','log(','⌫','C','OK']){
  const b=document.createElement('button');b.type='button';b.textContent=key;
  b.onclick=()=>{if(key==='OK')return submit();if(key==='C')f.value='';else if(key==='⌫')f.setRangeText('',Math.max(0,f.selectionStart-1),f.selectionEnd,'end');else if(f.value.length+key.length<=8192)f.setRangeText(key,f.selectionStart,f.selectionEnd,'end');f.focus()};
  $('extraKeys').append(b)
 }
}
function narration(){
 const voice=titleTracks[1];
 if(!voice.paused&&!voice.ended&&!voice.error){const current=deck[round];voice.addEventListener('ended',()=>{if(asking&&deck[round]===current)narration()},{once:true});return}
 if(hello&&!hello.paused&&!hello.ended&&!hello.error){const current=deck[round];hello.addEventListener('ended',()=>{if(asking&&deck[round]===current)speak()},{once:true});return}
 speak()
}



















const displayKey='mod-basic-v1', presets=['auto','640x480','960x540','1280x720','1600x900','1920x1080','2560x1440','3840x2160'];
let basic={res:'auto',volume:100,sense:100};
try{
 const prev=JSON.parse(localStorage[displayKey]);
 if(prev && presets.includes(prev.res)&&Number.isInteger(prev.volume)&&prev.volume>=0&&prev.volume<=100&&Number.isInteger(prev.sense)&&prev.sense>=25&&prev.sense<=250)basic=prev
}catch{}
function applyDisplay(){
 const s=$('resolution');
 basic.res=s.value; basic.volume=+$('master').value;titleVolume();playTitle();basic.sense=+$('sense').value;
 $('loud').textContent=basic.volume+'%';$('speed').textContent=basic.sense+'%';
 try{localStorage[displayKey]=JSON.stringify(basic)}catch{}
}
function screenState(){
 const full=!!document.fullscreenElement;
 $('screenMode').textContent=full?'切换为窗口模式':'切换为全屏模式';
 $('state').textContent=full?'全屏':'窗口';
}
function basicMenu(){
 $('resolution').value=basic.res;$('master').value=basic.volume;$('sense').value=basic.sense;
 $('displayError').textContent='';screenState();applyDisplay();$('basic').showModal()
}
for(const v of presets)$('resolution').add(new Option(v==='auto'?'自动适配':v.replace('x',' × '),v));
$('master').oninput=$('sense').oninput=applyDisplay;
$('resolution').onchange=()=>{applyDisplay();resize()};
$('master').onchange=()=>{if(basic.volume>0&&titleTracks[1].paused)play('yes',.28)};
$('screenMode').onclick=async()=>{
 try{
 $('displayError').textContent='';
 if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
 }catch{$('displayError').textContent='浏览器未允许切换全屏。可使用 F11。'}
};
document.addEventListener('fullscreenchange',screenState);
$('basicDone').onclick=()=>$('basic').close();
$('basicOpen').onclick=basicMenu;
// Original MainMenu has two independent, non-looping Play On Awake sources.
const titleTracks=['titleMusic','titleBaldi'].map(k=>new Audio(assets[k]));
let titleOpen=true;
function titleVolume(){for(const a of titleTracks)a.volume=basic.volume/100}
function playTitle(){
 if(!titleOpen||active||!basic.volume)return;
 titleVolume();
 for(const a of titleTracks){
  if(a.ended||!a.paused||a.pending153)continue;
  a.pending153=true;
  a.play().catch(()=>{}).finally(()=>{a.pending153=false})
 }
}
function welcome153(){
 titleOpen=false;
 const voice=titleTracks[1],run=deck;
 const greet=()=>{if(active&&deck===run)hello=play('hello')};
 hello=null;
 if(!voice.paused&&!voice.ended&&!voice.error){
  const next=()=>{voice.removeEventListener('ended',next);voice.removeEventListener('error',next);greet()};
  voice.addEventListener('ended',next);voice.addEventListener('error',next)
 }else greet()
}
function returnTitle(){
 if(!titleOpen){
  titleOpen=true;
  if(titleTracks.every(a=>a.ended||a.paused))for(const a of titleTracks)a.currentTime=0
 }
 playTitle()
}
for(const event of ['pointerdown','keydown','click','touchend'])addEventListener(event,playTitle,true);
playTitle();

// Procedurally drawn dial. All geometry is in a small logical pixel grid.
const dial182=$('dial182'),dc182=dial182.getContext('2d'),style182=$('hudStyle182');
let last182=-1;
function paint182(h){
 const cursor=Math.round(Math.max(0,Math.min(100,h))*1.31);
 if(last182===cursor)return;
 last182=cursor;
 const c=dc182;
 function grad(x1,y1,x2,y2,stops){
  const g=c.createLinearGradient(x1,y1,x2,y2);
  stops.forEach(([t,v])=>g.addColorStop(t,v));return g
 }
 function block(x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 c.clearRect(0,0,187,61);
 block(0,2,187,58,24,grad(0,2,0,60,[[0,'#58ed1a'],[.33,'#00ad03'],[.72,'#005900'],[.9,'#003e00'],[1,'#13b200']]));
 block(2,0,183,52,23,grad(0,0,12,53,[[0,'#078400'],[.18,'#18e300'],[.54,'#00ce05'],[.8,'#009600'],[1,'#005400']]));
 block(17,16,153,30,10,grad(0,16,0,46,[[0,'#004400'],[.52,'#008200'],[1,'#26e000']]));
 block(21,18,145,26,7,'#003e00');
 block(24,20,139,22,5,grad(24,0,163,0,[[0,'#ff1300'],[.23,'#ef7000'],[.57,'#d2c800'],[1,'#31ff00']]));
 c.fillStyle='#080808';c.textAlign='center';c.font='900 13px School, sans-serif';c.strokeStyle='#050505';c.lineWidth=.6;
 c.strokeText('STAMINOMETER',93,15);c.fillText('STAMINOMETER',93,15);
 c.fillStyle='#0010c9';const x=28+cursor;c.beginPath();c.moveTo(x,24);c.lineTo(x+3,31);c.lineTo(x+3,41);c.lineTo(x-3,41);c.lineTo(x-3,31);c.closePath();c.fill();
}
style182.value=persisted('mod-hud182','remastered')==='legacy'?'legacy':'remastered';
style182.onchange=()=>{
 $('hud').classList.toggle('rem182',style182.value==='remastered');
 saveOpt('mod-hud182',style182.value);
};
style182.onchange();
document.fonts.ready.then(()=>{last182=-1});
makeMenu();configureInput();$('publicNote').hidden=!online;localize();
if(english){$('styleTitle182').textContent='HUD';style182.options[0].textContent='Remastered';style182.options[1].textContent='Classic'}
if(online){
 const local={gameMode:$('gameMode').value,enabledLevels:readLevels(),trigger:config.mode.split('+'),interval:config.interval,burst:config.burst,console:true,watermark:guardOn};
 for(const k of [...Object.keys(basePrefs),'photoShield','captureProtection'])local[k]=$(k).type==='checkbox'?$(k).checked:+$(k).value;
 const effective={},edited={},key=k=>'mod18:'+location.pathname+':'+k+':'+(effective[k]?.mode==='default'?JSON.stringify(effective[k].value):'player');
 let current=-1,live=-1,busyStart=false,loaded=false;
 const locked=k=>effective[k]?.mode==='lock';
 function value(k){
  const x=effective[k];
  if(locked(k))return x.value;
  const fallback=x?.mode==='default'?x.value:local[k];
  try{return edited[key(k)]??JSON.parse(persisted(key(k),'null'))??fallback}catch{return fallback}
 }
 function remember(k,v){
  if(!loaded||locked(k))return;
  edited[key(k)]=v;saveOpt(key(k),JSON.stringify(v))
 }
 function toggle(id,text,after){
  const l=document.createElement('label'),c=document.createElement('input');c.id=id;c.type='checkbox';l.append(text,c);$(after).parentElement.after(l);
 }
 toggle('watermark',tr('题面水印','Question watermark'),'photoShield');
 toggle('console',tr('游戏内控制台','In-game console'),'gameMode');
 $('console').parentElement.hidden=true;
 function locks(){
  for(const k of Object.keys(effective))if($(k))$(k).disabled=locked(k);
  if($('opt_book'))global18.rulesLock();
  for(const id of [...grades.map(i=>'grade'+i),'allGrades','noGrades','flipGrades','importGrades','gradeFile'])$(id).disabled=locked('enabledLevels');
  $('gameMode').disabled=locked('gameMode')&&value('gameMode').length===1;
  $('mode').disabled=['trigger','interval','burst'].every(locked);
  $('advanced').disabled=!console18;
 }
 function refreshLive(){
  const before=[guardOn,water18,photo16.checked].join();
  for(const k of ['photoShield','captureProtection','noClip','noKeys','voice','escPause','console','watermark'])$(k).checked=!!value(k);
  $('console').parentElement.hidden=effective.console.mode!=='default';
  console18=$('console').checked;
  if(!console18&&$('simpleMenu').hidden&&!active&&!ending){closePanel();admin(false)}
  guardOn=guardInput.checked;water18=$('watermark').checked;
  if(before!==[guardOn,water18,photo16.checked].join()){
   syncGuard();if(asking){const top=$('display').scrollTop,left=$('formula').scrollLeft;markQuiz();$('display').scrollTop=top;$('formula').scrollLeft=left}
  }
  $('answer').inputMode=$('noKeys').checked?'none':'text';locks()
 }
 function apply(p,force=false){
  if(!Number.isInteger(p.rev)||!p.values||!p.live)throw Error('Invalid settings');
  if(!force&&(active||ending)){
   if(p.liveRev>live){Object.assign(effective,p.live);live=p.liveRev;refreshLive()}
   return
  }
  if(!force&&p.rev<=current)return;
  if(!force&&loaded&&!$('overlay').hidden&&$('simpleMenu').hidden)closePanel();
  current=p.rev;live=p.liveRev;Object.assign(effective,p.values);
  const mode=$('gameMode'),allowed=p.values.gameMode.value;
  for(const opt of mode.options)opt.disabled=opt.hidden=locked('gameMode')&&!allowed.includes(opt.value);
  let preferred=value('gameMode');
  if(locked('gameMode'))preferred=allowed.includes(mode.value)?mode.value:allowed[0];
  mode.value=Array.isArray(preferred)?preferred[0]:preferred;
  if(!mode.value)mode.value='school';
  for(const k of ['count','limit','chaseLimit']){
   const el=$(k),n=value(k);
   if(![...el.options].some(o=>+o.value===n))el.add(new Option(n?n+tr(' 秒',' s'):tr('不限时','Unlimited'),n));
   el.value=String(n)
  }
  selectLevels(value('enabledLevels'));$('generate').checked=value('generate');
  config=validateConfig({mode:value('trigger').join('+'),interval:value('interval'),burst:value('burst')});
  showConfig();refreshLive();loaded=true
 }
 async function pull(start=false){
  if(!start&&(busyStart||document.hidden))return;
  const p=await request('settings');
  if(!start&&(busyStart||p.rev<current))return;
  apply(p,start);return p.rev
 }
 global18={locks,locked,remember,
  async begin(){busyStart=true;try{return await pull(true)}finally{busyStart=false}},
  rules(){remember('trigger',config.mode.split('+'));remember('interval',config.interval);remember('burst',config.burst)},
  grades(){if(readLevels().length)remember('enabledLevels',readLevels())},
  rulesLock(){
   for(const k in names)$('opt_'+k).disabled=locked('trigger');
   $('seconds').disabled=locked('interval');$('burst').disabled=locked('burst');
   $('reset').disabled=['trigger','interval','burst'].some(locked)
  }
 };
 for(const k of [...Object.keys(basePrefs),'photoShield','captureProtection','console','watermark','gameMode']){
  const el=$(k);
  if(['gameMode','photoShield','captureProtection'].includes(k))el.onchange=null;
  el.addEventListener('change',()=>{
   remember(k,el.type==='checkbox'?el.checked:k==='gameMode'?el.value:+el.value);
   if(['photoShield','captureProtection','console','watermark'].includes(k))refreshLive()
  })
 }
 $('gradeGrid').addEventListener('change',global18.grades);
 $('layout').disabled=true;
 const check=()=>pull().catch(()=>{});
 setInterval(check,15000);document.addEventListener('visibilitychange',check);check()
}




let last=performance.now();
function loop(t){drawReaction154(t);let delta=Math.max(0,(t-last)/1000),dt=Math.min(.08,delta);last=t;if(ending)cinema(t);else if(active&&!paused)tick(dt,delta);requestAnimationFrame(loop)}requestAnimationFrame(loop)