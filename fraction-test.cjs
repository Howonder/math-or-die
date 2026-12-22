const assert=require('node:assert/strict'),vm=require('vm'),fs=require('node:fs'),c={},r=require('./rules.cjs');
vm.runInNewContext(fs.readFileSync(__dirname+'/src/questions.js','utf8'),c);
for(const [raw,ref] of [['sqrt(4)','2'],['exp(0)','1'],['exp(1)','e'],['exp(1+1)','exp(2)'],['sqrt(1+1)','sqrt(2)'],['sqrt(8)/2','sqrt(2)'],['1.4142135623730951','sqrt(2)'],['2/4','1/2'],['-6/8','-3/4'],['0/7','0'],['2/-4','-1/2'],['(2)/(4)','1/2'],['1+2/4','3/2'],['0/1','0'],['-1/-2','1/2'],['3/1','3'],['1+1','2'],['0.50','1/2'],['2^3','8'],['sqrt(8)','2*sqrt(2)'],['ln(e)','1'],['1/sqrt(2)','sqrt(2)/2'],['1*pi','pi'],['pi+pi','2*pi'],['3.14159265359','pi'],['0.3333333333333333','1/3'],['0.50000000001','1/2'],['sin(pi/2)','1'],['(3-2)*pi','pi'],['(1+2)/(3+4)','3/7'],['2*pi/4','pi/2'],['sqrt(9)','3'],['-0','0'],['9007199254740993','9007199254740992']])assert(!r.matchesAnswer(raw,ref),raw);
for(const [raw,ref] of [['sqrt(2)','sqrt(2)'],['sqrt(2)','2^(1/2)'],['sqrt(2)','sqrt(8)/2'],['exp(2)','exp(2)'],['exp(2)','e^2'],['exp(2)','e*e'],['ln(2)','ln(2)'],['cos(2)','cos(2)'],['sqrt(3)','sqrt(3)'],['exp(-2)','exp(-2)'],['1/2','0.5'],['0.5','1/2'],['-0.125','-1/8'],['3/2','1.5'],['-3/4','-6/8'],['0','0'],['2','2'],['π/2','pi/2'],['sqrt(2)/2','sqrt(2)/2'],['2sqrt(2)','sqrt(8)'],['e^2','exp(2)'],['pi*2','2*pi'],['1/3','1/3']])assert(r.matchesAnswer(raw,ref),raw);
assert.throws(()=>r.matchesAnswer('2/0','1'));
let n=0;
function test(q){const a=r.simplest(q.answer);assert(r.matchesAnswer(a,q.answer)&&r.matchesAnswer(a,a)&&Math.abs(r.calc(a)-r.calc(q.answer))<1e-9*Math.max(1,Math.abs(r.calc(a))),q.answer+' -> '+a);n++}
require('./src/bank.json').questions.forEach(test);
console.log("PASS",n)
