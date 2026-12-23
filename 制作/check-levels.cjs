/* node check-levels.cjs  难度、资质、按日结算及旧档升级 */
const M=require('./engine.js'),assert=require('node:assert/strict');
const copy=g=>JSON.parse(JSON.stringify(g));
const levels=['easy','normal','hard','real'];
assert.deepEqual(Object.keys(M.difficulties),levels);
assert.equal(M.CAP,200);
assert.deepEqual(M.specials,['悟性','根骨','财运','福缘']);
const starts=levels.map(d=>M.create(2752,0,'沈',d));
assert.deepEqual(starts.map(g=>g.money),[320,240,160,108]);
assert.deepEqual(starts.map(g=>M.balance(g).living),[11,13,15,17]);
for(const [i,x] of starts.entries()){
 const p=M.current(x);
 assert(M.validCalendar(x));
 assert.deepEqual(p.s,M.current(starts[0]).s);
 assert.deepEqual(p.apt,M.current(starts[0]).apt);
 if(i){
  const prev=starts[i-1],q=M.current(prev);
  assert(M.plan(x,p,'study').inc[0]<M.plan(prev,q,'study').inc[0]);
  assert(M.plan(x,p,'trade').cost>M.plan(prev,q,'trade').cost);
  assert(M.nextRank(x,p,0).major>M.nextRank(prev,q,0).major);
 }
 for(let r=0;r<2;r++){
  p.rank[r]=5;
  const step=M.nextRank(x,p,r);
  assert.equal(step.major,[92,122,152,177][i]+3*r);
  assert(step.social<=200&&step.major<=200);
  p.rank[r]=0;
 }
}
{
 const g=copy(starts[0]),saved=copy(g);
 assert(M.setUnit(g,360));
 assert(M.setDifficulty(g,'real'));
 const locked=copy(g);
 for(const d of [7,30,90,360]){
  assert(!M.setUnit(g,d));
  assert(!M.advance(g,'study',0,false,d));
 }
 for(const m of ['civil','military','wealth','family'])assert(!M.bot(g,m,1));
 assert(!M.advance(g,'study',0,true,1));
 assert.deepEqual(g,locked);
 const corrupted=copy(g);corrupted.unit=360;corrupted.resume={left:359};
 assert(!M.validCalendar(corrupted));M.migrate(corrupted);
 assert.deepEqual(g,corrupted);
 assert(M.setDifficulty(g,'normal'));assert.equal(g.unit,360);
 assert.equal(g.money,saved.money);assert.deepEqual(g.people,saved.people);
 const prev=copy(saved);delete prev.difficulty;delete prev.people[0].apt;
 M.migrate(prev);assert.deepEqual(prev,saved);M.migrate(prev);assert.deepEqual(prev,saved);
 prev.people[0].apt[2]=201;assert(!M.validCalendar(prev));
 prev.people[0].apt[2]=199;prev.people[0].s[0]=201;assert(!M.validCalendar(prev));
}
for(const [i,key] of M.keys.slice(0,4).entries()){
 const g=M.create(512,1,'陆','real'),p=M.current(g);
 const begin=copy(p.apt);p.s.fill(138);
 for(let day=0;day<90;day++){
  assert(M.advance(g,key));assert.equal(M.stamp(g),day+1);assert(!g.resume);
 }
 begin[i]+=2;assert.deepEqual(p.apt,begin);
 assert(M.validCalendar(g));
 p.apt[i]=199;p.s.fill(199);p.part=Array(6).fill(0);
 for(let day=0;day<90;day++)assert(M.advance(g,key));
 assert.equal(p.apt[i],200);assert.equal(M.talent(p,i),200);
 assert(p.s.every(v=>v>=195&&v<=200));
 for(let j=0;j<6;j++){
  M.addStat(p,j,5);assert.equal(M.stat(p,j),200);
  M.addStat(p,j,-5);assert.equal(M.stat(p,j),195);
 }
}
{
 const x=M.create(734,1,'苏','normal'),p=M.current(x);
 p.s=[48,47,60,62,40,40];p.apt.fill(0);
 const key=()=>[M.plan(x,p,'study').inc[0],M.plan(x,p,'train').inc[1],M.plan(x,p,'train').inc[2],-M.plan(x,p,'trade').cost,M.proposal(x,p)[1].odds,M.nextRank(x,p,0).odds,M.nextRank(x,p,1).odds];
 const before=key();p.apt.fill(200);
 assert.deepEqual(key().map((n,i)=>n-before[i]),[5,5,5,25,10,10,10]);
 p.s.fill(200);assert(M.proposal(x,p).every(m=>m.odds<=100));assert.equal(M.nextRank(x,p,0).odds,100);
}
console.log('四档门槛、现实模式限制、旧档补全、资质效果与 200 上限通过');
for(const [r,route] of ['civil','military'].entries()){
 const counts=[];
 for(const mode of levels.slice(0,3)){
  let total=0;
  for(let seed=1;seed<=80;seed++){
   const g=M.create(seed,seed%2,'',mode);
   for(let turn=0;!g.end&&turn<160;turn++)assert(M.bot(g,route));
   assert.equal(g.end?.type,'win');assert.equal(g.end.route,r);assert(M.validCalendar(g));
   total+=g.t;
  }
  counts.push(total/80);
 }
 assert(counts[0]<counts[1]&&counts[1]<counts[2]);
 console.log(route,'80 组开局，平均通关季数',counts);
}
// 逐条模拟玩家点击，确保现实模式的两条结局都可在正常规则下达成。
for(const r of [0,1]){
 const g=M.create(397,0,'林','real');
 while(!g.end&&M.stamp(g)<18000){
  const p=M.current(g),step=M.nextRank(g,p,r);
  const action=step.ready?'office':p.s[2]<45||p.s[3]<40?'rest':g.money<step.cost+48?'trade':
    p.s[r]<step.major?(r?'train':'study'):p.s[5]<step.social||g.fame<step.fame?'tour':'rest';
  const now=M.stamp(g);
  assert(M.advance(g,action,r));
  assert.equal(M.stamp(g),now+1);
  if(g.event){
   assert(!g.resume);assert(M.resolve(g,1)||M.resolve(g,0));
   assert.equal(M.stamp(g),now+1);
  }
 }
 assert.equal(g.end?.type,'win');assert.equal(g.end.route,r);assert(M.validCalendar(g));
 console.log('现实 ·',r?'称帝':'拜相',M.stamp(g),'天，全部为单日操作');
}
