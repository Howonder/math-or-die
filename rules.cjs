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
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function makeDeck(bank,count=7,level=12,generate=true,enabledLevels=null){
const marathon=false,$=()=>({checked:generate});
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

return draw(count,level,enabledLevels)
}
module.exports={instance16,keys16,calc,makeDeck,simplest,matchesAnswer};
