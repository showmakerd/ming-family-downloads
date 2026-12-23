
/* 在制作目录下执行 node check.cjs 可复测主要结局、传承和托管平衡。 */
const M=require('./engine.js');
const assert=require('node:assert/strict');
function verify(g){
  assert(M.validExtras(g));
  assert(M.current(g).death===null);
  assert(M.byId(g,g.head).death===null);
  assert(g.money>=0||g.end?.type==='loss');
  assert(g.property.every(x=>x>=0&&x<=20));
  assert(g.logs.length<=360);
  for(const p of M.alive(g)){
    assert(p.s.length===6&&p.s.every(n=>Number.isInteger(n)&&n>=0&&n<=M.CAP));
    assert(p.apt.length===4&&p.apt.every(n=>Number.isInteger(n)&&n>=0&&n<=M.CAP));
    assert(p.rank.every(n=>n>=0&&n<=6));
    const spouse=M.spouse(g,p);
    if(spouse)assert.equal(spouse.mate,p.id);
    for(const a of p.parents)assert.equal(M.byId(g,a).gen+1,p.gen);
  }
  M.date(g);
}
for(const [r,mode] of ['civil','military'].entries()){
  const turns=[];
  for(let i=0;i<120;i++){
    const g=M.create(i*7981379,i%2);
    while(!g.end&&g.t<60){
      assert(M.bot(g,mode));verify(g);
    }
    assert.equal(g.end?.type,'win');
    assert.equal(g.end.route,r);
    assert.equal(M.current(g).rank[r],6);
    assert.deepEqual(M.traditions(g).map(n=>[n.route,n.level]),[[r,2],[r,4]]);
    assert.equal(M.advance(g,'rest'),false);
    turns.push(g.t);
  }
  console.log(mode,turns.length,'wins, mean turns',turns.reduce((a,b)=>a+b)/turns.length,'max',Math.max(...turns));
}
for(const mode of ['civil','military','family','wealth']){
  let g=M.create(23242225);
  for(let n=1;n<=1200;n++){
    assert(M.bot(g,mode));
    assert.equal(g.t,n);
    if(g.end){
      assert.equal(g.end.type,'win');g.end=null;g.endless=true;
    }
    if(n%100===0)g=JSON.parse(JSON.stringify(g));
    verify(g);
  }
  assert(g.transfers>0);
  console.log(mode,'300 years, current generation',M.byId(g,g.head).gen,'people',g.people.length);
}
// 官阶首次达成时立即选择，旧档允许手动补选或随次季触发。
for(const r of [0,1]){
  const g=M.create(11);
  g.fame=100;g.money=1000;M.current(g).s.fill(100);
  for(let rank=1;rank<=5;rank++){
    assert(M.advance(g,'office',r));
    assert.equal(M.current(g).rank[r],rank);
    if(rank%2===0){
      assert.equal(g.event.kind,'仕途');assert.equal(g.event.level,rank);
      assert.equal(g.event.route,r);assert(!M.advance(g,'study'));
      assert(M.validExtras(g));assert(M.resolve(g,0));assert(!M.resolve(g,0));
      assert(!M.openOffice(g,r,rank));assert(M.validExtras(g));
    }else assert.equal(g.event,null);
  }
}
for(let bond=1;bond<=8;bond++){
  const g=M.create(1234);
  const r=bond<=4?0:1,lv=((bond-1)%4<2)?2:4;
  const p=M.current(g);
  g.t=16;p.rank[r]=lv;
  delete g.connections;
  assert(M.validExtras(g));
  assert(M.openOffice(g,r,lv));
  const picked=(bond-1)%2,selection=g.event.opts[picked];
  assert.equal(selection.bond,bond);assert(M.eventExtra(g,selection));
  const restored=JSON.parse(JSON.stringify(g));
  assert(M.resolve(g,picked));assert(M.resolve(restored,picked));assert.deepEqual(g,restored);
  const result=M.traditions(g)[0];
  assert.equal(result.founder,p.name);assert.equal(result.route,r);assert.equal(result.level,lv);
  assert(M.eventExtra(g,selection).includes(result.name));
  assert(!M.openOffice(g,r,lv));assert.equal(g.t,16);
  p.s.fill(60);
  const shifted={...g,connections:[]};
  const value=[
    x=>M.plan(x,p,'study').inc[0],
    x=>-M.plan(x,p,'trade').cost,
    x=>M.nextRank(x,p,0).odds,
    x=>M.plan(x,p,'tour').inc[5],
    x=>M.plan(x,p,'train').inc[1],
    x=>M.plan(x,p,'tour').rep,
    x=>M.nextRank(x,p,1).cost,
    x=>M.yieldOf(x,0)
  ][bond-1];
  assert.equal(value(g)-value(shifted),[2,12,8,3,2,3,-25,4][bond-1]);
  assert(!M.validExtras({...g,connections:[...g.connections,...g.connections]}));
  assert(!M.validExtras({...g,connections:[{bond:9,id:1}]}));
  assert(!M.validExtras({...g,connections:[{bond,id:100}]}));
}
{
  const g=M.create(932);
  g.money=0;g.t=17;
  M.current(g).rank[1]=4;delete g.connections;
  assert(M.advance(g,'rest'));assert.equal(g.event.kind,'仕途');
  // 大都督俸禄已调高，模拟支付过家用后，尚差一两才能修校场。
  g.money=-g.event.opts[0].money-1;
  const before=JSON.parse(JSON.stringify(g));
  assert(!M.resolve(g,0));assert.deepEqual(g,before);assert(M.resolve(g,1));
  assert(M.advance(g,'rest'));assert.equal(g.event.level,4);
  assert(M.resolve(g,1));assert.equal(M.pendingOffice(g).length,0);
}
// 配偶的日常志向影响当季选择，婴儿礼物会留下可调整的成长方向。
for(const course of [0,1]){
  const g=M.create(44312,course);
  const p=M.current(g);p.s.fill(100);g.fame=100;
  const independent=M.plan(g,p,'study').inc[0];
  assert(M.advance(g,'love',0));const q=M.spouse(g,p);
  assert(q);assert(M.support(g,p).includes(q.name));assert.equal(M.plan(g,p,'study').inc[0],independent+2);
  // 成婚本身会增加人缘，切换志向前后要以相同的人缘计算收入。
  const income=-M.plan(g,p,'trade').cost;
  q.pref=2;assert.equal(-M.plan(g,p,'trade').cost,income+10);
  q.pref=3;assert.equal(M.plan(g,p,'rest').inc[2],23);
  q.s.fill(100);assert(M.advance(g,'love'));assert(g.expect.length);
  while(!g.people[2]){
    if(g.event)assert(M.resolve(g,1));
    assert(M.advance(g,'rest'));
  }
  const kid=g.people[2],initial=kid.s[course];
  assert.equal(g.event.kind,'宗族');assert(M.validExtras(g));
  const reload=JSON.parse(JSON.stringify(g));
  assert(M.resolve(reload,course));assert(M.resolve(g,course));
  assert.deepEqual(g,reload);assert.equal(kid.pref,course);assert.equal(kid.s[course],initial+6);
  const old=M.plan(g,kid,'train').inc[1];
  p.pref=1;assert.equal(M.plan(g,kid,'train').inc[1],old+2);
  q.pref=1;assert.equal(M.plan(g,kid,'train').inc[1],old+2);
  assert(M.support(g,kid).includes(p.name));
  p.rank[0]=2;assert(M.openOffice(g,0,2));assert(M.resolve(g,0));
  while(M.age(g,kid)<18)assert(M.bot(g,'wealth'));
  assert(M.succession(g,kid.id));
  assert.equal(M.traditions(g)[0].founder,p.name);
  assert.equal(M.plan(g,kid,'study').inc[0]-M.plan({...g,connections:[]},kid,'study').inc[0],2);
  verify(g);
}
// 旧版悬而未决的奇遇不含 kind 与新字段。
{
  const g=M.create(21242);delete g.connections;
  g.t=9;
  const old={label:'饮茶消暑',attr:[0,0,8,7],money:0,fame:0,odds:100,fail:''};
  g.event={id:1,title:'端午竞渡',story:'秦淮河鼓声阵阵。',opts:[old,old]};
  assert(M.validExtras(g));assert(M.resolve(g,1));assert.equal(g.logs[0].kind,'奇遇');
}
{
  const g=M.create(235);
  const p=M.current(g);
  const credit=M.plan(g,p,'trade').cost;
  const odds=M.proposal(g,p)[2].odds;
  p.s[4]=0;p.s[5]=0;
  assert(M.proposal(g,p)[2].odds<odds);
  assert(M.plan(g,p,'trade').cost>credit);
  p.s[0]=60; const rate=M.plan(g,p,'study').inc[0], high=M.nextRank(g,p,0).odds;
  p.s[3]=10;p.s[2]=18;
  assert(M.plan(g,p,'study').inc[0]<rate);
  assert(M.nextRank(g,p,0).odds<high);
  assert(!M.advance(g,'office',0));
  assert.equal(g.t,0);
  g.money=0;
  assert(!M.advance(g,'study'));
  assert(M.advance(g,'rest'));
  assert.equal(g.property[0],0);
  assert(!g.end);
  g.money=0;
  assert(M.advance(g,'rest'));assert.equal(g.end.type,'loss');
  assert(!M.advance(g,'trade'));
}
{
  const g=M.create(558907);
  while(!g.event&&g.t<25)assert(M.advance(g,'study'));
  assert(g.event);
  assert(!M.advance(g,'rest'));
  const load=JSON.parse(JSON.stringify(g));
  assert(M.resolve(load,1)&&M.resolve(g,1));assert.deepEqual(load,g);
  assert(!M.resolve(g,1));
}
{
  const g=M.create(44312);
  while(g.t<8)M.bot(g,'family');
  const kid=M.children(g,M.byId(g,g.head))[0];
  assert(kid&&!M.succession(g,kid.id));
  while(M.age(g,kid)<18)M.bot(g,'wealth');
  assert(M.succession(g,kid.id));
  assert.equal(g.head,kid.id);
  assert.equal(g.focus,kid.id);
  assert(!M.succession(g,1));
  verify(g);
}
console.log('Regression checks passed');

