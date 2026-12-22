const r=require('./rules.cjs'),bank=require('./src/bank.json').questions,assert=require('node:assert/strict');
for(const q of bank)for(let i=0;i<(q.generator?120:1);i++){
 const x=r.instance16(q,i===0?()=>0:i===1?()=>.999999:Math.random);
 assert(x.en&&x.text&&!/@\{|\+'/.test(x.en+x.text+x.latex),q.id);
 assert(r.matchesAnswer(x.answer,x.answer),q.id+' '+x.answer)
}
console.log('generator smoke OK')
const example=r.instance16({answer:'1',text:'化简6/8与0.500',latex:'\\frac{12}{18}'});
assert.equal(example.text,'化简3/4与0.5');assert.equal(example.latex,'\\frac{2}{3}');
const expected=[
 [(a,b,c)=>a*b+c,a=>a,(a,b)=>2*a+2*b,(a,b)=>a*b,null,(a,b)=>a+b,(a,b)=>15+b,(a,b,c)=>a*b-c],
 [a=>a,a=>5*a,a=>a,(a,b)=>a/(a+b),a=>a*a,(a,b,c)=>a*b/c],
 [(a,b,c)=>c*(a+(c-1)*b/2),a=>-2*a**3,a=>a*(a-1)/2,a=>2*a,a=>a*a,(a,b)=>a+b,a=>1/Math.E/a],
 [a=>a*a/2,(a,b)=>b**(a+1)/(a+1)],
 [(a,b)=>a*a+b*b,a=>a*a+a],
 [a=>Math.PI/2/a,a=>a/(a-1)**2],
 [null,a=>a*(a+1)/2-1],
 [a=>15*a**3,a=>3/(a*a+2*a)],
 [a=>a*a/6,a=>(2*a/Math.PI)**2],
 [n=>2*n/(n+2),n=>4*n+12,n=>n+1,n=>(n+n**3)/3,n=>4*n*n,n=>2*6**(n-1),n=>9-n,n=>n**4/6,n=>2*n-1,n=>2-2/n**2,n=>n*n+n,n=>n*n/2]
];
const variants=[null,(a,b)=>a+b,a=>a,(a,b)=>a+b,(a,b)=>a-b,(a,b,c)=>a/(c+2)-b/6,null,(a,b)=>a*a/2-b,(a,b)=>a*b*(a+b)**2/3+(a*b)**2/3];
let n=0;
for(const q of bank.filter(x=>x.generator)){
 let [L,F]=q.id.slice(1).split('_').map(Number),ref=q.id.startsWith('V')?variants[L]:expected[L-1][F];
 const ranges=q.generator.spec.split(';').map(x=>x.split('=')[1]).filter(x=>x.includes('..')).map(x=>x.split('..').map(Number));
 function visit(i,args,values){
  if(i<ranges.length){let [a,b]=ranges[i];for(let j=a;j<=b;j++)visit(i+1,[...args,j],[...values,(j-a+.5)/(b-a+1)]);return}
  const item=r.instance16(q,()=>values.shift()??0),v=ref(...args);
  assert(Math.abs(r.calc(item.answer)-v)<1e-10*Math.max(1,Math.abs(v)),q.id+' '+args+' '+item.answer+' vs '+v);n++
 }
 visit(0,[],[])
}
console.log('All parameter combinations checked:',n);
