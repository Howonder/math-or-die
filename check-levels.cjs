const {makeDeck,calc}=require('./rules.cjs'),bank=require('./src/bank.json').questions,assert=require('node:assert/strict');
for(let mask=1;mask<4096;mask++){
 const allowed=Array.from({length:12},(_,i)=>i+1).filter(k=>mask&(1<<(k-1)));
 if(allowed[0]>10){assert.throws(()=>makeDeck(bank,7,12,true,allowed));continue}const deck=makeDeck(bank,7,12,mask%2===1,allowed);
 assert.equal(deck.length,21);
 const near=allowed.reduce((a,b)=>Math.abs(b-10)<Math.abs(a-10)?b:a);
 assert.equal(new Set(deck.map(q=>q.topic)).size,21);
 for(let i=0;i<21;i++){
  const q=deck[i];assert(allowed.includes(q.level));assert(Number.isFinite(calc(q.answer)));
  if(i%3)assert(q.level>=deck[i-1].level)
 }
}
console.log('PASS all 4095 nonempty grade selections');
