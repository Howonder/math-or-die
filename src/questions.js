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
